"use strict";
(() => {
    const form = document.getElementById("bolConverter");
    const mode = form.querySelector("select"), file = form.querySelector("input");
    const status = form.querySelector("output"), result = form.querySelector("pre");
    const button = form.querySelector("button");
    const limit = 2000;

    function detect(buffer) {
        const x = buffer.getChannelData(0), rate = buffer.sampleRate;
        const hop = Math.max(1, Math.round(rate * .005));
        const flux = [];
        let previous = 0, previousHigh = 0, loudest = 0;
        for (let i = 0; i < x.length; i += hop) {
            let power = 0, high = 0;
            for (let j = i; j < Math.min(i + hop, x.length); j++) {
                power += x[j] ** 2;
                high += (x[j] - (x[j - 1] || 0)) ** 2;
            }
            const rms = Math.sqrt(power / hop), hf = Math.sqrt(high / hop);
            flux.push(Math.max(0, rms - previous) + 2 * Math.max(0, hf - previousHigh));
            previous = .65 * previous + .35 * rms;
            previousHigh = .65 * previousHigh + .35 * hf;
            loudest = Math.max(loudest, flux.at(-1));
        }
        const hits = [];
        for (let i = 0; i < flux.length; i++) {
            if (flux[i] < Math.max(.0004, loudest * .055)) continue;
            const last = hits.at(-1);
            if (last !== undefined && i - last < 11) {
                if (flux[i] > flux[last]) hits[hits.length - 1] = i;
            } else hits.push(i);
        }
        if (hits.length > limit) throw Error("Too many attacks; analyze a shorter excerpt.");
        return hits.map(i => i * hop / rate);
    }

    // Compare attack and sustain spectra separately; normalize out recording level.
    function signature(buffer, time) {
        const x = buffer.getChannelData(0), rate = buffer.sampleRate;
        const vector = [];
        for (const delay of [0, .028]) {
            const start = Math.round((time + delay) * rate), count = Math.round(rate * .025);
            const bands = [];
            for (const hz of [90,140,210,320,480,720,1050,1500,2200,3300,4700]) {
                const k = 2 * Math.cos(2 * Math.PI * hz / rate);
                let a = 0, b = 0;
                for (let i = 0; i < count; i++) {
                    const v = (x[start + i] || 0) + k * a - b;
                    b = a; a = v;
                }
                bands.push(Math.log(Math.max(1e-6, a*a + b*b - k*a*b)));
            }
            const mean = bands.reduce((a,b) => a+b) / bands.length;
            vector.push(...bands.map(v => v - mean));
        }
        const norm = Math.hypot(...vector) || 1;
        return vector.map(v => v / norm);
    }
    let bank;
    async function references() {
        if (bank) return bank;
        const groups = new Map();
        for (const [bol, name] of Object.entries(BOL_AUDIO_MAP)) {
            if (bol === "s" || !name || Object.hasOwn(KIT_STROKES, bol)) continue;
            const buffer = await getCachedAudioBuffer(name);
            const marks = COMPOUND_STRIKES[name]?.[0] ?? [STRIKE_MARKS[name]?.[0] ?? 0];
            marks.slice(0,BOL_SYLLABLES[bol]).forEach((ms,i) => {
                const key = name + ":" + i;
                if (!groups.has(key)) groups.set(key, {labels:[], vector:signature(buffer,ms/1000)});
                groups.get(key).labels.push(marks.length === 1 ? bol : bol + ":" + (i+1));
            });
        }
        bank = [...groups.values()];
        return bank;
    }
    // Sequence alignment allows missing and extra attacks, and a recording that ends early.
    function follow(events, expected) {
        const n = events.length, m = expected.length, width = m + 1;
        const trace = new Uint8Array((n+1)*width);
        let prev = Float64Array.from({length:width}, (_,j) => j*.7);
        for (let i=1; i<=n; i++) {
            const row = new Float64Array(width); row[0]=i*.7;
            for (let j=1; j<=m; j++) {
                const ev=events[i-1], note=expected[j-1];
                const score=ev.scores.get(note.label) ?? 0;
                const ratio=i>1 && j>1 ? (ev.t-events[i-2].t)/(note.t-expected[j-2].t) : 1;
                const match=prev[j-1]+1-score+.16*Math.min(2,Math.abs(Math.log(ratio)));
                const extra=prev[j]+.7, missing=row[j-1]+.7;
                row[j]=Math.min(match,extra,missing);
                trace[i*width+j]=row[j]===match?1:row[j]===extra?2:3;
            }
            prev=row;
        }
        let j=1;
        for(let k=2;k<=m;k++) if(prev[k]<prev[j]) j=k;
        const remaining=m-j, lines=[];
        for(let i=n;i||j;) {
            const step=!i?3:!j?2:trace[i*width+j];
            if(step===3) { const s=expected[--j]; lines.push("   --    beat "+s.beat+"  "+s.label+"  (missing?)"); }
            else {
                const e=events[--i], stamp=e.t.toFixed(3)+" s";
                if(step===2) lines.push(stamp+"  extra?  "+e.guess);
                else {const s=expected[--j]; lines.push(stamp+"  beat "+s.beat+"  "+s.label+(e.guess.split("/").includes(s.label)?"":"  (check)"));}
            }
        }
        return lines.reverse().concat(remaining?[remaining+" trailing score strikes not followed."]:[]).join("\n");
    }
    form.onchange=()=>{status.textContent="";result.textContent="";};
    form.onsubmit=async event=>{
        event.preventDefault();
        const recording=file.files[0];
        if(!recording) return;
        mode.disabled=file.disabled=button.disabled=true;
        result.textContent="";status.textContent="Analyzing locally...";
        try {
            const expected=[];
            if(mode.value==="score") {
                for(const t of buildPlaybackPlan(scoreSource()).tokens) {
                    if(t.normalized==="s") continue;
                    const count=t.naturalSyllables;
                    for(let i=0;i<count;i++) expected.push({beat:t.beatNumber,t:t.startSec+i*t.durationSec/count,
                        label:t.normalized+(count>1?":"+ (i+1):"")});
                    if(expected.length>limit) throw Error("Use a shorter score excerpt.");
                }
                if(!expected.length) throw Error("No scored attacks to follow.");
            }
            if(recording.size>48*1024*1024) throw Error("Choose a recording smaller than 48 MB.");
            const audio=await getDecodeContext().decodeAudioData(await recording.arrayBuffer());
            if(audio.duration>180) throw Error("Choose an excerpt of three minutes or less.");
            const times=detect(audio);
            if(!times.length) throw Error("No distinct attacks detected.");
            const refs=await references();
            const events=times.map(t=>{
                const sig=signature(audio,t),scores=new Map();
                const ranked=refs.map(r=>{
                    const similarity=r.vector.reduce((sum,v,i)=>sum+v*sig[i],0);
                    for(const label of r.labels) scores.set(label,similarity);
                    return {r,similarity};
                }).sort((a,b)=>b.similarity-a.similarity);
                return {t,scores,guess:ranked[0].r.labels.join("/"), uncertain:ranked[0].similarity-ranked[1].similarity<.08};
            });
            result.textContent=expected.length?follow(events,expected):events.map(e=>e.guess.split("/")[0]).join(" ");
            status.textContent=events.length+" detected attacks · "+(expected.length?"Score alignment":
                "Copy into Bols · "+events.filter(e=>e.uncertain || e.guess.includes("/")).length+" uncertain · beat divisions not inferred");
        } catch(error) {status.textContent=error.message || "Could not analyze this recording.";}
        finally {mode.disabled=file.disabled=button.disabled=false;}
    };
})();
