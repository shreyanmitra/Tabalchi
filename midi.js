"use strict";

const MIDI_STROKES = {
    21:"vhoop",22:"loflick",23:"geattack",24:"geopen",25:"gequick",26:"gesofthigh",
    27:"gesoft",28:"gestaccato",29:"gubend",30:"loke",31:"naopen",32:"hina",33:"hine",
    36:"tealternate",37:"hite",38:"hithun",39:"tialternate",40:"hiti",41:"tinalternate",42:"hitin",
    43:"hiflick",44:"hike",45:"naaccent",46:"naclosed",47:"byhaopen"
};

// Note numbers from the two BatteryPatch 3.3 presets. Duplicate cells share a sample.
const STUDIO_MIDI_FILES = ["Dha","Dhin","Na","Ta","Tin","Ge","Ke","Te","Ne","Di","Thun","Ghen","Dhet","Dheredhere","Dhete","Kre","Kran","Tere","Tete","Terekite","Gadigene","Nagetete","Kitetaka","Teretere"];
const STUDIO_MIDI_SAMPLES = STUDIO_MIDI_FILES.concat("Kat").map(name=>name+".m4a")
    .concat(["Dha","Dhin","Ge","Na"].map(name=>name+"-resonant.wav"));
const MIDI_MAPS = {
    tabalchi:MIDI_STROKES,
    ...BATTERY_SLOT_MAPS
};

function readTablaMidi(buffer) {
    const v = new DataView(buffer);
    const tag = i => v.getUint32(i);
    if (tag(0)!==0x4d546864 || tag(4)<6 || v.getUint16(8)>1) throw Error("Expected a format 0 or 1 MIDI file.");
    const division=v.getUint16(12);
    if (!division || division&0x8000) throw Error("Expected a beat-based MIDI file.");
    const events=[];
    let p=8+tag(4);
    for(let i=0;i<v.getUint16(10);i++){
        if(tag(p)!==0x4d54726b) throw Error("Invalid MIDI track.");
        const end=p+8+tag(p+4);
        if(end>v.byteLength) throw Error("Truncated MIDI track.");
        p+=8;
        const byte=()=>{if(p>=end) throw Error("Truncated MIDI event.");return v.getUint8(p++);};
        const vlq=()=>{let n=0;for(let j=0;j<4;j++){const b=byte();n=n*128+(b&127);if(b<128)return n;}throw Error("Invalid MIDI length.");};
        let tick=0,running=0;
        while(p<end){
            tick+=vlq();
            let status=byte();
            if(status<128){p--;status=running;}
            if(status===255){
                const type=byte(),len=vlq();
                if(type===81&&len===3) events.push({tick,tempo:byte()*65536+byte()*256+byte()});
                else p+=len;
            }else if(status===240||status===247){const len=vlq();p+=len;}
            else if(status>=128&&status<240){
                running=status;
                const note=byte(),kind=status>>4;
                const velocity=kind===12||kind===13?0:byte();
                if(kind===9&&velocity) events.push({tick,note,velocity});
            }else throw Error("Unsupported MIDI event.");
            if(p>end)throw Error("Truncated MIDI event.");
        }
    }
    let tick=0,time=0,tempo=500000;
    return events.sort((a,b)=>a.tick-b.tick).flatMap(e=>{
        time+=(e.tick-tick)*tempo/division/1e6;tick=e.tick;
        if(e.tempo){tempo=e.tempo;return [];}
        return [{...e,time}];
    });
}

function writeTablaMidi(hits, channel=9) {
    const track=[];
    const pushDelta=n=>{
        const bytes=[n&127];
        while((n=Math.floor(n/128))) bytes.unshift((n&127)|128);
        track.push(...bytes);
    };
    let prev=0;
    const next=new Map();
    const events=[...hits].sort((a,b)=>b.time-a.time).flatMap(({note,time,velocity,length=.05})=>{
        const tick=Math.round(time*960);
        const end=Math.min(next.get(note) ?? Infinity,tick+Math.max(1,Math.round(length*960)));
        next.set(note,tick);
        if(end<=tick)return [];
        return [{tick,data:[0x90|channel,note,velocity]},{tick:end,off:true,data:[0x80|channel,note,0]}];
    });
    for(const e of events.sort((a,b)=>a.tick-b.tick||Number(!!b.off)-Number(!!a.off))){
        pushDelta(e.tick-prev);track.push(...e.data);prev=e.tick;
    }
    track.push(0,255,47,0);
    const n=track.length;
    return Uint8Array.from([77,84,104,100,0,0,0,6,0,0,0,1,1,224,77,84,114,107,n>>>24,n>>>16,n>>>8,n,...track]);
}
