// Generate the README keyboard from the very same key assignments as the SF2 builder.
const fs = require("node:fs");
const vm = require("node:vm");
const source = ["battery-settings","hi-lo-kit","strike-marks","midi"]
    .map(name=>fs.readFileSync("web/js/"+name+".js","utf8")).join("\n");
const {kits, marks, names} = vm.runInNewContext(source+
    "\n({kits:[fixedKitEntries(false),fixedKitEntries(true)],marks:COMPOUND_STRIKES,names:MIDI_STROKES})");
const svg=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1216 2120" font-family="Arial,sans-serif">',
    '<rect width="100%" height="100%" fill="#f6f7f4"/>'];
function label(x,y,text,size=16,color="#18362e",anchor="start"){
    svg.push(`<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}">${text}</text>`);
}
const pitch="C C# D D# E F F# G G# A A# B".split(" ");
function keyboard(y,first,last,keys){
    let x=32;
    const positions=[];
    for(let n=first;n<=last;n++){
        const black=pitch[n%12].includes("#");
        positions.push({n,x:black?x-24:x,black});
        if(!black)x+=72;
    }
    for(const key of positions.sort((a,b)=>Number(a.black)-Number(b.black))){
        const {x,n,black}=key,w=black?48:72,h=black?65:105;
        const fill=black?"#172820":"#ffffff";
        svg.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${fill}" stroke="#82918c"/>`);
        if(keys.has(n))label(x+w/2,y+h-12,n,16,black?"#fff":"#146652","middle");
        if(n%12===0 || n===21)label(x+36,y+125,pitch[n%12]+(Math.floor(n/12)-1),14,"#52645e","middle");
    }
    const mapped=[...keys].filter(([n])=>n>=first && n<=last);
    mapped.forEach(([n,name],i)=>{
        const x=36+Math.floor(i/5)*230,top=y+153+(i%5)*22;
        label(x,top,n,16,"#11745f");
        label(x+40,top,name,name.length>22?13:16);
    });
}
function describe({key,file,offset}){
    if(file.startsWith("hilo/"))return names[key];
    const name=file.split(".")[0].replace("-resonant"," (ring)");
    if (!marks[file]) return name;
    return offset==null ? name+" (whole recording)" :
        name+" (strike "+(marks[file][0].indexOf(Math.round(offset*1000))+1)+")";
}
label(32,38,"Reusable SoundFonts    /    MIDI key map",26);
label(32,69,"Middle C = 60.  Compound keys play the whole recording or one numbered strike.  (ring) = resonant take.  Blank keys are unused.",18);
for(const [i,entries] of kits.entries()){
    const y=i?970:110;
    label(32,y,i?"Hi + Lo    /    kit strokes":"Tabalchi Studio    /    recordings and individual strikes",22);
    const keys=new Map(entries.map(e=>[e.key,describe(e)]));
    if(i){
        keyboard(y+16,21,47,keys);
        label(32,y+300,"Hi + Lo    /    Studio fallback keys",22);
        keyboard(y+316,64,83,keys);
        keyboard(y+580,84,107,keys);
        label(32,y+860,"C8 ends the standard 88-key piano. Use octave shift or the piano roll for higher notes.",18);
        keyboard(y+878,108,124,keys);
    }else{
        keyboard(y+16,36,59,keys);
        keyboard(y+280,60,83,keys);
        keyboard(y+544,84,95,keys);
    }
}
svg.push("</svg>");
fs.writeFileSync("docs/keyboard-map.svg",svg.join("\n")+"\n");
