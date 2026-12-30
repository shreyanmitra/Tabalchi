const fs=require("node:fs");
const vm=require("node:vm");
const {execFileSync}=require("node:child_process");
const read=path=>fs.readFileSync("web/js/"+path,"utf8");
const presets=read("battery-settings.js")+"\n"+read("lockett-kit.js");
const {kits,marks,onsets}=vm.runInNewContext(presets+"\n"+read("strike-marks.js")+"\n"+read("midi.js")+
    "({kits:[fixedKitEntries(false),fixedKitEntries(true)],marks:COMPOUND_STRIKES,onsets:STRIKE_MARKS})");
const decoded=new Map();
const settings=vm.runInNewContext(presets+"\nBATTERY_SAMPLE_SETTINGS");
const bytes=(n,size=2)=>{const b=Buffer.alloc(size);b.writeUIntLE(n,0,size);return b;};
const u32=n=>bytes(n,4);
const join=(...b)=>Buffer.concat(b);
const str=s=>Buffer.from(s,"ascii");
const fixed=(s,n)=>{const b=Buffer.alloc(n);b.write(s,"ascii");return b;};
const chunk=(id,data)=>join(str(id),u32(data.length),data,Buffer.alloc(data.length%2));
const list=(id,...items)=>chunk("LIST",join(str(id),...items));
const preset=(name,bag)=>join(fixed(name,20),bytes(0),bytes(0),bytes(bag),Buffer.alloc(12));
const inst=(name,bag)=>join(fixed(name,20),bytes(bag));
const gen=(id,amount)=>join(bytes(id),bytes(amount));
const sh=(name,a,b,key)=>join(fixed(name,20),u32(a),u32(b),u32(a+8),u32(b-8),
    u32(44100),Buffer.from([key,0]),bytes(0),bytes(1));
function build(title,output,entries) {
let cursor=0;
const pcm=[],headers=[],generators=[],bags=[];
entries.sort((a,b)=>a.key-b.key);
for (const [i,{key,file,offset}] of entries.entries()) {
    if(!decoded.has(file))decoded.set(file,execFileSync("ffmpeg",["-v","error","-i","recordings/"+file,"-ac","1","-ar","44100","-f","s16le","-"]));
    const original=file.replace("-resonant.wav",".m4a");
    const start=offset ?? (original==="Te.m4a"?87:original==="Na.m4a"?55:onsets[original]?.[0]??0)/1000;
    const next=offset==null?null:marks[file][0].find(ms=>ms>offset*1000+.1);
    const audio=decoded.get(file).subarray(2*Math.round(start*44100),next?2*Math.round((next-3)*44.1):undefined);
    if(audio.length<96)throw Error("Invalid slice "+file);
    const end=cursor+audio.length/2;
    pcm.push(audio,Buffer.alloc(92));
    headers.push(sh(file.split("/").pop().replace(/\.[^.]+$/,""),cursor,end,key));
    cursor=end+46;
    const cell=settings[file];
    const tc=ms=>Math.round(ms?1200*Math.log2(ms/1000):-12000)&65535;
    bags.push(join(bytes(generators.length),bytes(0)));
    generators.push(gen(43,key*257));
    if(cell){
        generators.push(gen(17,Math.round(cell.pan*500)&65535));
        if(cell.attack!=null)generators.push(gen(34,tc(cell.attack)),gen(35,tc(cell.hold)),
            gen(36,tc(cell.decay)),gen(37,19));
    }
    generators.push(gen(38,tc(30)),gen(53,i));
}
bags.push(join(bytes(generators.length),bytes(0)));
headers.push(join(fixed("EOS",20),Buffer.alloc(26)));
const info=list("INFO",chunk("ifil",join(bytes(2),bytes(1))),chunk("isng",str("EMU8000\0")),
    chunk("INAM",fixed(title,title.length+2-title.length%2)));
const sdta=list("sdta",chunk("smpl",join(...pcm)));
const pdta=list("pdta",chunk("phdr",join(preset(title,0),preset("EOP",1))),
    chunk("pbag",join(bytes(0),bytes(0),bytes(1),bytes(0))),chunk("pmod",Buffer.alloc(10)),
    chunk("pgen",join(gen(41,0),gen(0,0))),chunk("inst",join(inst(title,0),inst("EOI",entries.length))),
    chunk("ibag",join(...bags)),chunk("imod",Buffer.alloc(10)),chunk("igen",join(...generators,gen(0,0))),
    chunk("shdr",join(...headers)));
fs.mkdirSync("sampler",{recursive:true});
fs.writeFileSync("sampler/"+output+".sf2",chunk("RIFF",join(str("sfbk"),info,sdta,pdta)));
console.log("Built "+title+" SoundFont with "+entries.length+" mapped samples.");
}
build("Tabalchi Studio","tabalchi-studio",kits[0]);
build("Pete Hi + Lo","pete-hi-lo",kits[1]);
