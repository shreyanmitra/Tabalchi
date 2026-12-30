// Milliseconds from decoded file start: estimated onset, strongest 2 ms RMS window.
// Onset: two consecutive windows above 8% of peak RMS. S is a rest.
const STRIKE_MARKS = {
    "Dha.m4a": [64,70],
    "Dheredhere.m4a": [132,912],
    "Dhet.m4a": [80,92],
    "Dhete.m4a": [80,362],
    "Dhin.m4a": [48,74],
    "Di.m4a": [4,44],
    "Gadigene.m4a": [118,1114],
    "Ge.m4a": [110,138],
    "Ghen.m4a": [58,102],
    "Kat.m4a": [128,138],
    "Ke.m4a": [174,184],
    "Kitetaka.m4a": [188,676],
    "Kran.m4a": [56,104],
    "Kre.m4a": [6,46],
    "Na.m4a": [10,66],
    "Nagetete.m4a": [118,898],
    "Ne.m4a": [120,134],
    "S.m4a": [0,136],
    "Ta.m4a": [76,104],
    "Te.m4a": [14,98],
    "Tere.m4a": [108,332],
    "Terekite.m4a": [110,480],
    "Teretere.m4a": [74,92],
    "Tete.m4a": [108,332],
    "Thun.m4a": [0,110],
    "Tin.m4a": [0,8],
};

// Approximate attack boundaries (ms), and the hand whose next touch damps the tail.
// B = bass, R = treble, X = both. Lowercase denotes a short, closed stroke.
const COMPOUND_STRIKES = {
    "Tete.m4a": [[108, 323], "rr"],
    "Tere.m4a": [[108, 323], "rr"],
    "Dhete.m4a": [[80, 343], "Xr"],
    "Dheredhere.m4a": [[132, 398, 660, 892], "XrXr"],
    "Gadigene.m4a": [[118, 420, 660, 1090], "BrBr"],
    "Nagetete.m4a": [[118, 390, 636, 893], "RBrr"],
    "Kitetaka.m4a": [[188, 439, 665, 924], "brRb"],
    "Terekite.m4a": [[110, 472, 780, 1062], "rrbr"],
    "Teretere.m4a": [[74, 272, 513, 729], "rrrr"]
};

function resonanceSample(file, slot) {
    if (file === "Ge.m4a" || (slot >= 0.18 && ["Dha.m4a", "Na.m4a", "Dhin.m4a"].includes(file))) {
        return file.replace(".m4a", "-resonant.wav");
    }
    return file;
}

function scheduleBolStrikes(clips) {
    const hits = [];
    for (const [index, clip] of clips.entries()) {
        const {file, bol, start, duration, buffer} = clip;
        if (bol === "s") continue;
        const singleHand = file.startsWith("lockett/") ? (file.includes(" lo samples/") || bol === "hike" ? "B" : "R") :
            /^(ge|ga|ghet|gat|ghen)$/.test(bol) ? "B" :
            /^(ke|ki|ka|kat)$/.test(bol) ? "b" :
            /^(dha|dhin|gran|dhet|dhe)$/.test(bol) ? "X" :
            /^(tin|thun|na|ta)$/.test(bol) ? "R" : "r";
        const [marks, hands] = COMPOUND_STRIKES[file] ??
            [[file === "Te.m4a" ? 87 : file === "Na.m4a" ? 55 : STRIKE_MARKS[file]?.[0] ?? 0], singleHand];
        const first=clip.strokeOffset ?? 0;
        const count = clip.strokeOffset != null ? clip.strokeCount : bol === "dhere" ? 2 : marks.length;
        for (let i = 0; i < count; i++) {
            const offset = marks[first+i] / 1000;
            const available = (marks[first+i+1] === undefined ? buffer.duration : marks[first+i+1] / 1000 - 0.003) - offset;
            const hand = hands[first+i];
            const length = hand === hand.toLowerCase() ? Math.min(available, 0.16, duration / count + 0.018) : available;
            const slot = duration / count;
            const fast = Math.min(1, Math.max(0, (0.21 - slot) / 0.07));
            const afterDhin = bol === "na" && clips[index - 1]?.bol === "dhin";
            const nextBol = clips[index + 1]?.bol;
            let releaseDb = fast * (bol === "dhin" ? 7 : bol === "ne" ? 6 : 0);
            // Negative values sustain the late resonance; positive values damp it.
            if (bol === "na") releaseDb = afterDhin ? 3 - 5 * fast : 3;
            if (bol === "ge") {
                releaseDb = nextBol === "dhin" || nextBol === "dha" ? 8 :
                    nextBol === "ne" ? -7 + 3 * fast : -3;
            }
            if (length > 0) hits.push({buffer, file, tokenIndex:clip.tokenIndex, offset, start: start + i * slot, length, hand, slot, releaseDb, accent:clip.accent});
        }
    }
    const next = {B: Infinity, R: Infinity};
    for (let i = hits.length - 1; i >= 0; i--) {
        const h = hits[i], hand = h.hand.toUpperCase();
        const contact = hand === "X" ? Math.min(next.B, next.R) : next[hand];
        h.length = Math.min(h.length, contact - h.start + 0.035);
        if (hand !== "R") next.B = h.start;
        if (hand !== "B") next.R = h.start;
    }
    return hits;
}
