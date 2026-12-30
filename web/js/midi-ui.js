"use strict";

(() => {
    const profile=document.getElementById("midiMap");
    const statusLine=document.getElementById("midiStatus");
    const download=document.getElementById("samplerDownload");
    const instrumentFiles={
        studio:["sampler/tabalchi-studio.sf2","Download Studio SoundFont"],
        hiLo:["sampler/hi-lo.sf2","Download Hi + Lo SoundFont"]
    };
    const instrument=document.getElementById("instrumentMode");
    async function exportPair(font) {
        const mode=profile.value;
        const plan=buildPlaybackPlan(scoreSource());
        if(plan.missingAudio.length)throw Error("Unmapped bols: "+plan.missingAudio.join(", "));
        statusLine.textContent="Preparing matching instrument...";
        const {hits,scheduledEnd}=await prepareStrokeHits(plan,new Map(occurrenceOverrides()),mode==="studio"?"studio":"hilo");
        const pair=scoreInstrument(hits);
        const name=(mode==="studio"?"tabalchi-studio-":"hi-lo-")+pair.id;
        if(font)saveFile(await renderScoreFont(pair),name+".sf2");
        else saveMidi(writeTablaMidi(pair.notes,0,plan.tokens[0].beatSpeed,scheduledEnd),name+".mid");
        statusLine.textContent="Use both files ending in "+pair.id+" together. "+pair.notes.length+" notes at "+plan.tokens[0].beatSpeed+" BPM.";
    }
    download.onclick=()=>{
        if(instrument.value==="score")return exportPair(true).catch(e=>statusLine.textContent=e.message);
        const [path]=instrumentFiles[profile.value];
        const link=document.createElement("a");
        link.href=path;
        link.download=path.split("/").pop();
        link.click();
    };
    function updateProfile(){
        const mode=profile.value;
        download.textContent=instrument.value==="score"?"Download matching SoundFont":instrumentFiles[mode][1];
        statusLine.textContent="";
    }
    profile.addEventListener("change",updateProfile);
    instrument.addEventListener("change",updateProfile);
    function followPlaybackKit(){
        profile.value=tablaKit.value==="hilo"?"hiLo":"studio";
        updateProfile();
    }
    tablaKit.addEventListener("change",followPlaybackKit);
    followPlaybackKit();
    function saveMidi(data,name) {
        saveFile(new Blob([data],{type:"audio/midi"}),name);
    }
    function saveFile(blob,name) {
        const url=URL.createObjectURL(blob);
        const link=document.createElement("a");link.href=url;link.download=name;link.click();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
    }
    document.getElementById("btnExportMidi").onclick=async()=>{
        try {
            if(instrument.value==="score")return await exportPair(false);
            const mode=profile.value, label=profile.selectedOptions[0].textContent;
            const plan=buildPlaybackPlan(scoreSource());
            if(plan.missingAudio.length)throw Error("Unmapped bols: "+plan.missingAudio.join(", "));
            const hiLo=mode==="hiLo";
            const {hits,scheduledEnd}=await prepareStrokeHits(plan,new Map(occurrenceOverrides()),hiLo?"hilo":"studio");
            const notes=fixedKitNotes(hits,hiLo);
            if(!notes.length)throw Error("No playable strikes.");
            saveMidi(writeTablaMidi(notes,0,plan.tokens[0].beatSpeed,scheduledEnd),hiLo?"hi-lo.mid":"tabalchi-studio.mid");
            statusLine.textContent=label+" · "+notes.length+" notes · "+plan.tokens[0].beatSpeed+" BPM";
        }catch(e){statusLine.textContent="MIDI export failed: "+e.message;}
    };
})();
