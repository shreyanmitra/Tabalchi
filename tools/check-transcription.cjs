const fs = require("node:fs");
const vm = require("node:vm");
const {execFileSync} = require("node:child_process");
const read = path => fs.readFileSync(path, "utf8");
const src = read("web/js/bol-converter.js");
const rate = 12000;
function decode(path, start, end) {
    const data = execFileSync("ffmpeg", ["-v","error", ...(start == null ? [] : ["-ss",String(start),"-t",String(end-start)]),
        "-i",path,"-ac","1","-ar",String(rate),"-f","f32le","-"], {maxBuffer:8e6});
    return {sampleRate:rate,getChannelData:()=>new Float32Array(data.buffer,data.byteOffset,data.length/4)};
}
const context = {getCachedAudioBuffer: async name => decode("recordings/"+name)};
const html = read("index.html");
const declarations = ["BOL_AUDIO_MAP","BOL_SYLLABLES"].map(name => html.match(new RegExp("const "+name+" = \\{[\\s\\S]*?\\};"))[0]);
vm.runInNewContext(read("web/js/battery-settings.js")+"\n"+read("web/js/lockett-kit.js")+"\n"+read("web/js/strike-marks.js")+"\n"+declarations.join("\n")+
    "\nconst limit=2000;\n"+src.slice(src.indexOf("    function detect"),src.indexOf("    form.onchange"))+
    "\nObject.assign(api,{detect,signature,references,follow,BOL_SYLLABLES});",{...context,api:context});
const theme = JSON.parse(read("template.tabla")).components.mainTheme.bhari;
const notes = theme.split("|").flatMap((beat,b)=>beat.trim().split(/\s+/).flatMap(bol=>{
    const count=context.BOL_SYLLABLES[bol]||1;
    return Array.from({length:count},(_,i)=>({beat:b+1,label:count>1?bol+":"+(i+1):bol}));
}));
(async()=>{
    const refs=await context.references();
    const report=[];
    for(const [bpm,start,end] of [[64,0,23.08],[108,23.08,37.824]]) {
        const clip=decode(process.argv[2],start,end);
        const events=context.detect(clip).map(t=>{
            const sig=context.signature(clip,t),scores=new Map();
            const ranked=refs.map(r=>{
                const similarity=r.vector.reduce((sum,v,i)=>sum+v*sig[i],0);
                r.labels.forEach(label=>scores.set(label,similarity));
                return [similarity,r.labels.join("/")];
            }).sort((a,b)=>b[0]-a[0]);
            return {t,scores,guess:ranked[0][1]};
        });
        const expected=[...notes,...notes].map((n,i)=>({...n,beat:n.beat+(i>=notes.length?12:0),t:i*60/bpm/4}));
        const follow=context.follow(events,expected);
        const byTime=new Map(events.map(e=>[e.t.toFixed(3),e.guess]));
        const comparison=follow.split("\n").map(line=>{
            const stamp=line.trim().split(/\s+/)[0];
            return byTime.has(stamp) ? line+" | Unknown solo: "+byTime.get(stamp) : line;
        });
        console.log(JSON.stringify({bpm,themeStrikes:notes.length,events:events.map(({t,guess})=>({t,guess})),
            expected,follow,comparison}));
        report.push(bpm+" BPM (timestamps relative to "+start+" s)\n"+comparison.join("\n"));
    }
    if(process.argv[3]) fs.writeFileSync(process.argv[3],report.join("\n\n"));
})();
