// Rebuild the web player's extended samples from the original bank with Node and FFmpeg.
const fs = require("node:fs");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const root = path.resolve(__dirname, "../recordings");
const rate = 44100;
for (const name of ["Dha", "Ge", "Na", "Dhin"]) {
    const raw = execFileSync("ffmpeg", ["-v", "error", "-i", path.join(root, name + ".m4a"),
        "-ac", "1", "-ar", String(rate), "-f", "f32le", "pipe:1"]);
    const samples = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
    const blend = Math.round(rate * 0.02);
    const end = samples.length - Math.round(rate * 0.006);
    let lag = 0, best = Infinity;
    // Match the final oscillations before overlapping a section of the original decay.
    for (let d = Math.round(rate * 0.025); d <= rate * 0.06; d++) {
        let error = 0;
        for (let i = end - blend; i < end; i += 2) error += (samples[i] - samples[i - d]) ** 2;
        if (error < best) { best = error; lag = d; }
    }
    const out = new Float32Array(end + Math.round(rate * 0.32));
    out.set(samples.subarray(0, end));
    for (let i = end - blend; i < out.length; i++) {
        const phase = (i - end + blend) % lag;
        const mix = Math.min(1, phase / blend);
        const a = samples[end - blend - lag + phase];
        const b = phase < blend ? samples[end - blend + phase] : a;
        const decay = Math.exp(-Math.max(0, i - end) / (rate * ({Ge: 0.16, Dhin: 0.14, Na: 0.12, Dha: 0.09}[name])));
        out[i] = ((1 - mix) * b + mix * a) * decay * Math.min(1, (out.length - i) / blend);
    }
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "f32le", "-ar", String(rate),
        "-ac", "1", "-i", "pipe:0", path.join(root, name + "-resonant.wav")],
        {input: Buffer.from(out.buffer)});
}
