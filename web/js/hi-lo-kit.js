const KIT_STROKES = {
    "hiflick": "hilo/tabla comp mus hi samples/flick.wav",
    "hike": "hilo/tabla comp mus hi samples/ke 3.wav",
    "naaccent": "hilo/tabla comp mus hi samples/na accent.wav",
    "naclosed": "hilo/tabla comp mus hi samples/na closed.wav",
    "naopen": "hilo/tabla comp mus hi samples/na open.wav",
    "hina": "hilo/tabla comp mus hi samples/na.wav",
    "hine": "hilo/tabla comp mus hi samples/ne.wav",
    "tealternate": "hilo/tabla comp mus hi samples/te 3.wav",
    "hite": "hilo/tabla comp mus hi samples/te.wav",
    "hithun": "hilo/tabla comp mus hi samples/thun.wav",
    "tialternate": "hilo/tabla comp mus hi samples/ti 2.wav",
    "hiti": "hilo/tabla comp mus hi samples/ti.wav",
    "tinalternate": "hilo/tabla comp mus hi samples/tin 2.wav",
    "hitin": "hilo/tabla comp mus hi samples/tin.wav",
    "vhoop": "hilo/tabla comp mus lo samples/Hi Vhoop.wav",
    "byhaopen": "hilo/tabla comp mus lo samples/byha open.wav",
    "loflick": "hilo/tabla comp mus lo samples/flick.wav",
    "geattack": "hilo/tabla comp mus lo samples/ge open attack.wav",
    "geopen": "hilo/tabla comp mus lo samples/ge open.wav",
    "gequick": "hilo/tabla comp mus lo samples/ge quick.wav",
    "gesofthigh": "hilo/tabla comp mus lo samples/ge soft open hi.wav",
    "gesoft": "hilo/tabla comp mus lo samples/ge soft open.wav",
    "gestaccato": "hilo/tabla comp mus lo samples/ge stacatto.wav",
    "gubend": "hilo/tabla comp mus lo samples/gu bend up.wav",
    "loke": "hilo/tabla comp mus lo samples/ke 3.wav"
};

// Default cell per sample, using the first populated matching cell in each Battery preset.
const BATTERY_SLOT_MAPS = {};
const BATTERY_SAMPLE_SETTINGS = {};
for (const [side,cells] of Object.entries(BATTERY_PRESETS)) {
    const strokes = Object.fromEntries(Object.entries(KIT_STROKES).map(([stroke,path])=>[path,stroke]));
    BATTERY_SLOT_MAPS[side] = {};
    for (const cell of cells) {
        const path = `hilo/tabla comp mus ${side} samples/${cell.file}`;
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
        ti:"hi/ti", te:"hi/te", tet:"hi/te", tit:"hi/ti", ne:"hi/ne", di:"hi/thun",
    re:"lo/ge soft open", ra:"lo/ge soft open", ge:"lo/ge soft open hi", ga:"lo/ge quick",
    ghet:"lo/ge soft open hi", gat:"lo/ge soft open hi", kat:"lo/ke 3", ghen:"lo/ge open",
        ke:"lo/ke 3", ki:"lo/ke 3", ka:"lo/ke 3"
    };
// Each item is a new attack. The second hand of dhere is a treble stroke,
// not the low soft-open sample used by standalone re.
const parts = {
    tete:["te","te"], tere:["te","re"], teretere:["te","re","te","re"],
    terekite:["te","re","ki","te"], nagetete:["na","ge","te","te"],
    dhete:["dhet","te"], dhere:["dhet","ti"], dheredhere:["dhet","ti","dhet","ti"],
    kitetaka:["ki","te","ta","ka"], gadigene:["ge","thun","ge","ne"]
};
const pairedHands = {
    dhet:["te","ge"], dhe:["te","ge"], kre:["te","kat"], kran:["na","ke"]
};
function hiloLayers(bol, variant=0) {
    if (bol==="gran") bol="dhin";
    if (Object.hasOwn(pairedHands,bol)) return pairedHands[bol].map(hand=>singles[hand]);
    const bass = ["ge quick","ge soft open hi","ge soft open","ge stacatto","gu bend up","Hi Vhoop"][variant];
    if (bol === "dha" || bol === "dhin") return [bol === "dha" ? "hi/na" : "hi/tin 2","lo/"+bass];
    return singles[bol] ? [bol === "tin" && variant === 2 ? "hi/tin" : singles[bol]] : [];
}
function hiloSequence(bol, offset, count, variant=0) {
    const sequence=parts[bol] || [bol];
    const notes=offset==null ? sequence : sequence.slice(offset,offset+count);
    const layers=notes.map(note=>hiloLayers(note,variant));
    return layers.every(pair=>pair.length) ? layers : [];
}
function hiloDescription(bol,offset,count,variant) {
    if (bol==="ghen") return "geopen+++";
    return hiloSequence(bol,offset,count,variant).map(pair=>pair.join(" + ")).join(" then ");
}
async function scheduleHiLoKit(clips, load) {
    const hits = [], fallback = scheduleBolStrikes(clips);
    let cursor = 0;
    for (const [i, clip] of clips.entries()) {
        const end = clip.start + clip.duration;
        const original = [];
        while (cursor < fallback.length && fallback[cursor].start < end - 1e-8) original.push(fallback[cursor++]);
        if (clip.bol === "s") continue;
        const notes=hiloSequence(clip.bol,clip.strokeOffset,clip.strokeCount,clip.variant);
        if (!notes.length) {
            if (BATTERY_SAMPLE_SETTINGS[clip.file]) for (const hit of original) hit.battery=BATTERY_SAMPLE_SETTINGS[clip.file];
            hits.push(...original);
            continue;
        }
        const slot = clip.duration / notes.length;
        for (const [j, layers] of notes.entries()) {
            for (const layer of layers) {
                const [side, name] = layer.split("/");
                const file = `hilo/tabla comp mus ${side} samples/${name}.wav`;
                const buffer = await load(file);
                hits.push({buffer, file, offset:0, start:clip.start + j*slot, length:buffer.duration,
                    hand:side === "lo" ? "B" : "R", slot, releaseDb:0,
                    accent:Math.min(6,(clip.accent || 0)+(clip.bol==="ghen" ? 3 : 0)), level:layers.length > 1 ? .7 : 1,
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
