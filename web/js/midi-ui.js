"use strict";

(() => {
    const profile=document.getElementById("midiMap");
    const statusLine=document.getElementById("midiStatus");
    const download=document.getElementById("samplerDownload");
    const instrumentFiles={
        studio:["sampler/tabalchi-studio.sf2","Download Studio SoundFont"],
        pete:["sampler/pete-hi-lo.sf2","Download Pete Hi + Lo SoundFont"]
    };
    download.onclick=()=>{
        const [path]=instrumentFiles[profile.value];
        const link=document.createElement("a");
        link.href=path;
        link.download=path.split("/").pop();
        link.click();
    };
    function updateProfile(){
        const mode=profile.value;
        download.textContent=instrumentFiles[mode][1];
        document.getElementById("midiDescription").textContent={
            studio:"Load the Studio SoundFont in your sampler to hear the Tabalchi Studio recordings.",
            pete:"Load the Pete Hi + Lo SoundFont for Pete’s recordings and Studio fallback strokes."
        }[mode];
    }
    profile.addEventListener("change",updateProfile);
    updateProfile();
    function saveMidi(data,name) {
        const url=URL.createObjectURL(new Blob([data],{type:"audio/midi"}));
        const link=document.createElement("a");link.href=url;link.download=name;link.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
    document.getElementById("btnExportMidi").onclick=async()=>{
        try {
            const mode=profile.value, label=profile.selectedOptions[0].textContent;
            const byStroke={};
            for(const [note,stroke] of Object.entries(MIDI_MAPS[mode==="pete"?"tabalchi":mode] || {})) byStroke[stroke] ??= Number(note);
            const byFile=Object.fromEntries(Object.entries(KIT_STROKES).map(([stroke,file])=>[file,byStroke[stroke]]));
            const plan=buildPlaybackPlan(scoreSource()), overrides=new Map(occurrenceOverrides()),hits=[];
            if(mode==="studio" || mode==="pete"){
                const {hits:scheduled}=await prepareStrokeHits(plan,overrides,mode==="studio"?"studio":"lockett");
                const seen=new Set();
                let skipped=0;
                for(const hit of scheduled){
                    let note, length=hit.length;
                    if(mode==="studio" || byFile[hit.file]==null){
                        if(seen.has(hit.tokenIndex))continue;
                        seen.add(hit.tokenIndex);
                        const key=STUDIO_MIDI_SAMPLES.indexOf(resonanceSample(hit.file,plan.tokens[hit.tokenIndex]?.durationSec ?? hit.slot));
                        if(key>=0)note=(mode==="studio"?36:64)+key;
                        const token=plan.tokens[hit.tokenIndex];
                        if(token?.naturalSyllables>1)length=Math.max(length,token.durationSec);
                    }else note=byFile[hit.file];
                    if(note==null){skipped++;continue;}
                    hits.push({note,time:hit.start,length,velocity:Math.min(127,88+5*(hit.accent||0))});
                }
                if(!hits.length)throw Error("No score strokes match "+label+".");
                saveMidi(writeTablaMidi(hits,0),(mode==="studio"?"tabalchi-studio":"pete-hi-lo")+".mid");
                statusLine.textContent="MIDI exported ("+label+"): "+hits.length+" notes, "+skipped+" unmapped.";
                return;
            }
            let skipped=0;
            for(const t of plan.tokens){
                if(t.normalized==="s")continue;
                if(mode==="studio"){
                    const index=STUDIO_MIDI_SAMPLES.indexOf(resonanceSample(t.fileName,t.durationSec));
                    if(index<0)skipped++;
                    else hits.push({note:36+index,time:t.startSec,velocity:Math.min(127,88+5*(t.rawText.match(/\++$/)?.[0].length||0))});
                    continue;
                }
                const override=tablaKit.value==="lockett"?overrides.get(t.tokenIndex):undefined;
                const variant=typeof override==="number"?override:Number(t.rawText.match(/(\d)\+*$/)?.[1]||0);
                const bol=t.normalized;
                const explicit=typeof override==="string"?override:bol;
                const sequence=KIT_STROKES[explicit]?[explicit]:parts[bol]||[bol];
                for(const [i,stroke] of sequence.entries()){
                    const notes=KIT_STROKES[stroke]?[byStroke[stroke]]:lockettLayers(stroke,variant).map(layer=>{
                        const [side,name]=layer.split("/");
                        return byFile["lockett/tabla comp mus "+side+" samples/"+name+".wav"];
                    });
                    if(!notes.length || notes.some(n=>n==null))skipped++;
                    for(const note of notes)if(note!=null)hits.push({note,time:t.startSec+i*t.durationSec/sequence.length,
                        velocity:Math.min(127,88+5*(t.rawText.match(/\++$/)?.[0].length||0))});
                }
            }
            if(!hits.length)throw Error("No score strokes match "+label+".");
            const name={studio:"tabalchi-studio",pete:"pete-hi-lo",tabalchi:"tabalchi"}[mode] || "pete-battery-"+mode;
            saveMidi(writeTablaMidi(hits,mode==="studio"||mode==="pete"?0:9),name+".mid");
            statusLine.textContent="MIDI exported ("+label+"): "+hits.length+" notes, "+skipped+" strokes not fully mapped to this profile.";
        }catch(e){statusLine.textContent="MIDI export failed: "+e.message;}
    };
})();
