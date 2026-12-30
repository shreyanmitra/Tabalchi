"use strict";

// Reserve a second key when a repeat would otherwise cut off a ringing note.
function scoreInstrument(hits) {
    const zones=[], notes=[], voices=new Map();
    const keys=Array.from({length:128},(_,i)=>(36+i)%128);
    for (const h of [...hits].sort((a,b)=>a.start-b.start)) {
        const signature=JSON.stringify([h.file,h.offset,h.length,h.level,h.releaseDb,
            h.releaseDb ? h.slot : null,h.accent,h.battery],(_,v)=>typeof v==="number"?+v.toFixed(7):v);
        if (!voices.has(signature)) voices.set(signature,[]);
        const pool=voices.get(signature);
        let zone=pool.find(z=>z.until<=h.start+1e-7);
        if (!zone) {
            if (zones.length===128) throw Error("More than 128 different stroke sounds. Split the score or choose Full kit.");
            zone={key:keys[zones.length],hit:h,signature};
            pool.push(zone);
            zones.push(zone);
        }
        zone.until=h.start+h.length;
        notes.push({note:zone.key,time:h.start,length:h.length,velocity:127});
    }
    if (!notes.length) throw Error("No playable strikes.");
    let hash=2166136261;
    for (const z of zones) for (const ch of z.signature) hash=Math.imul(hash^ch.charCodeAt(0),16777619);
    return {zones,notes,id:(hash>>>0).toString(16)};
}

async function renderScoreFont({zones,id}) {
    const rate=44100, samples=[], headers=[], bags=[], gens=[];
    const u=n=>new Uint8Array([n,n>>8]);
    const d=n=>new Uint8Array([n,n>>8,n>>16,n>>24]);
    const zero=n=>new Uint8Array(n);
    const text=(s,n=s.length)=>Uint8Array.from({length:n},(_,i)=>s.charCodeAt(i)||0);
    const cat=(...parts)=>new Blob(parts);
    const chunk=(tag,...parts)=>{
        const data=cat(...parts);
        return cat(text(tag),d(data.size),data,zero(data.size%2));
    };
    const list=(tag,...parts)=>chunk("LIST",text(tag),...parts);
    const gen=(op,value)=>cat(u(op),u(value));
    const title="Tabalchi "+id;
    let cursor=0;
    // Bake the actual attack, release, choke and pan. Use one global gain so
    // accents and the relative volumes of simultaneous layers survive PCM16.
    const buffers=[];
    let peak=1;
    for (const {hit} of zones) {
        const ctx=new OfflineAudioContext(2,Math.max(48,Math.ceil(hit.length*rate)),rate);
        scheduleStroke(ctx,{...hit,start:0},ctx.destination);
        const buffer=await ctx.startRendering();
        buffers.push(buffer);
        for (let c=0;c<2;c++) for (const x of buffer.getChannelData(c)) peak=Math.max(peak,Math.abs(x));
    }
    for (const [index,{key,hit}] of zones.entries()) {
        const buffer=buffers[index];
        for (let c=0;c<2;c++) {
            const pcm=Int16Array.from(buffer.getChannelData(c),x=>Math.round(x*32767/peak));
            const end=cursor+pcm.length, i=headers.length;
            samples.push(pcm,zero(92));
            const name=key+(c?"R ":"L ")+hit.file.split("/").pop();
            headers.push(cat(text(name,20),d(cursor),d(end),d(cursor+8),d(end-8),d(rate),
                u(key),u(i^1),u(c?2:4)));
            cursor=end+46;
            bags.push(cat(u(gens.length),u(0)));
            gens.push(gen(43,key*257),gen(17,c?500:-500),gen(34,-32768),gen(38,-12000),gen(53,i));
        }
    }
    const preset=(name,bag)=>cat(text(name,20),zero(4),u(bag),zero(12));
    const info=list("INFO",chunk("ifil",u(2),u(1)),chunk("isng",text("EMU8000",8)),
        chunk("INAM",text(title,title.length+2-title.length%2)));
    const pdta=list("pdta",chunk("phdr",preset(title,0),preset("EOP",1)),
        chunk("pbag",zero(4),u(1),u(0)),chunk("pmod",zero(10)),chunk("pgen",gen(41,0),zero(4)),
        chunk("inst",text(title,20),u(0),text("EOI",20),u(headers.length)),
        chunk("ibag",...bags,u(gens.length),u(0)),chunk("imod",zero(10)),
        chunk("igen",...gens,zero(4)),chunk("shdr",...headers,text("EOS",20),zero(26)));
    return chunk("RIFF",text("sfbk"),info,list("sdta",chunk("smpl",...samples)),pdta);
}
