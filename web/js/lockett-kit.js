const KIT_STROKES = {
    "hiflick": "lockett/tabla comp mus hi samples/flick.wav",
    "hike": "lockett/tabla comp mus hi samples/ke 3.wav",
    "naaccent": "lockett/tabla comp mus hi samples/na accent.wav",
    "naclosed": "lockett/tabla comp mus hi samples/na closed.wav",
    "naopen": "lockett/tabla comp mus hi samples/na open.wav",
    "hina": "lockett/tabla comp mus hi samples/na.wav",
    "hine": "lockett/tabla comp mus hi samples/ne.wav",
    "tealternate": "lockett/tabla comp mus hi samples/te 3.wav",
    "hite": "lockett/tabla comp mus hi samples/te.wav",
    "hithun": "lockett/tabla comp mus hi samples/thun.wav",
    "tialternate": "lockett/tabla comp mus hi samples/ti 2.wav",
    "hiti": "lockett/tabla comp mus hi samples/ti.wav",
    "tinalternate": "lockett/tabla comp mus hi samples/tin 2.wav",
    "hitin": "lockett/tabla comp mus hi samples/tin.wav",
    "vhoop": "lockett/tabla comp mus lo samples/Hi Vhoop.wav",
    "byhaopen": "lockett/tabla comp mus lo samples/byha open.wav",
    "loflick": "lockett/tabla comp mus lo samples/flick.wav",
    "geattack": "lockett/tabla comp mus lo samples/ge open attack.wav",
    "geopen": "lockett/tabla comp mus lo samples/ge open.wav",
    "gequick": "lockett/tabla comp mus lo samples/ge quick.wav",
    "gesofthigh": "lockett/tabla comp mus lo samples/ge soft open hi.wav",
    "gesoft": "lockett/tabla comp mus lo samples/ge soft open.wav",
    "gestaccato": "lockett/tabla comp mus lo samples/ge stacatto.wav",
    "gubend": "lockett/tabla comp mus lo samples/gu bend up.wav",
    "loke": "lockett/tabla comp mus lo samples/ke 3.wav"
};

// Default cell per sample, using the first populated matching cell in each Battery preset.
const BATTERY_SLOT_MAPS = {};
const BATTERY_SAMPLE_SETTINGS = {};
for (const [side,cells] of Object.entries(BATTERY_PRESETS)) {
    const strokes = Object.fromEntries(Object.entries(KIT_STROKES).map(([stroke,path])=>[path,stroke]));
    BATTERY_SLOT_MAPS[side] = {};
    for (const cell of cells) {
        const path = `lockett/tabla comp mus ${side} samples/${cell.file}`;
        if (!strokes[path]) continue;
        BATTERY_SLOT_MAPS[side][cell.note] = strokes[path];
        BATTERY_SAMPLE_SETTINGS[path] ??= {...cell,pan:2*cell.pan-1,group:cell.group?`${side}:${cell.group}`:0,
            attack:cell.status & 32 ? cell.attack : undefined};
    }
}

function applyBatteryChokes(hits) {
    const next = new Map();
    for(let i=hits.length-1;i>=0;i--){
        const hit=hits[i], group=hit.battery?.group;
        if(!group)continue;
        const contact=next.get(group);
        if(contact>hit.start)hit.length=Math.min(hit.length,contact-hit.start+.022);
        next.set(group,hit.start);
    }
}

// Unmapped gestures retain the Studio sample.
const singles = {
        na:"hi/na open", ta:"hi/na", tin:"hi/tin 2", thun:"hi/thun",
        ti:"hi/ti", te:"hi/te", tet:"hi/te", tit:"hi/ti", ne:"hi/ne",
        re:"lo/ge soft open", ra:"lo/ge soft open", ge:"lo/ge soft open hi", ga:"lo/ge quick",
        ke:"lo/ke 3", ki:"lo/ke 3", ka:"lo/ke 3"
    };
    const parts = {tete:["te","te"], tere:["te","re"], teretere:["te","re","te","re"],
        terekite:["te","re","ki","te"], nagetete:["na","ge","te","te"]};
function lockettLayers(bol, variant=0) {
    const bass = ["ge quick","ge soft open hi","ge soft open","ge stacatto","gu bend up","Hi Vhoop"][variant];
    if (bol === "dha" || bol === "dhin") return [bol === "dha" ? "hi/na" : "hi/tin 2","lo/"+bass];
    return singles[bol] ? [bol === "tin" && variant === 2 ? "hi/tin" : singles[bol]] : [];
}
async function scheduleLockettKit(clips, load) {
    const hits = [], fallback = scheduleBolStrikes(clips);
    let cursor = 0;
    for (const [i, clip] of clips.entries()) {
        const end = clip.start + clip.duration;
        const original = [];
        while (cursor < fallback.length && fallback[cursor].start < end - 1e-8) original.push(fallback[cursor++]);
        if (clip.bol === "s") continue;
        const sequence = parts[clip.bol] || [clip.bol];
        const notes = clip.strokeOffset == null ? sequence : sequence.slice(clip.strokeOffset,clip.strokeOffset+clip.strokeCount);
        if (!singles[notes[0]] && !["dha","dhin"].includes(clip.bol)) {
            if (BATTERY_SAMPLE_SETTINGS[clip.file]) for (const hit of original) hit.battery=BATTERY_SAMPLE_SETTINGS[clip.file];
            hits.push(...original);
            continue;
        }
        const slot = clip.duration / notes.length;
        for (const [j, bol] of notes.entries()) {
            const layers = lockettLayers(bol,clip.variant || 0);
            for (const layer of layers) {
                const [side, name] = layer.split("/");
                const file = `lockett/tabla comp mus ${side} samples/${name}.wav`;
                const buffer = await load(file);
                hits.push({buffer, file, offset:0, start:clip.start + j*slot, length:buffer.duration,
                    hand:side === "lo" ? "B" : "R", slot, releaseDb:0, accent:clip.accent, level:layers.length > 1 ? .7 : 1,
                    battery:BATTERY_SAMPLE_SETTINGS[file]});
            }
        }
    }
    const next = {B:Infinity,R:Infinity};
    for (let i=hits.length-1;i>=0;i--) {
        const h=hits[i], hand=h.hand.toUpperCase();
        if(h.battery)continue;
        const contact=hand==="X"?Math.min(next.R,next.B):next[hand];
        h.length=Math.min(h.length,contact-h.start+.022);
        if(hand!=="R") next.B=h.start;
        if(hand!=="B") next.R=h.start;
    }
    applyBatteryChokes(hits);
    return hits;
}
