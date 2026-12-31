"use strict";
(() => {
    const get=id=>document.getElementById(id);
    const dialog=get("studioTour"), card=get("tourCard"), focus=get("tourFocus");
    const seenKey="tabalchi.documentTourSeen";
    const stops=[
        ["#entryMode","Welcome to Tabalchi","Start with Bols to type a rhythm. Composition fields and Composition JSON give you more control over a structured piece."],
        ["#editor","Write your first beat","Separate bols with spaces and beats with a bar. In dha | tin na, dha gets one beat and tin and na share the next. Type a few letters to see matching bols."],
        [".document-settings","Choose the sound and speed","Load a theka to replace the editor contents with a stored rhythm. Choose a preset or type a tempo up to 400 BPM. KIT switches between Studio and Hi + Lo."],
        ["#notationTools > button[title='Subdivide selected bols']","Shape the rhythm","Select bols and use [ ] to group them. The nearby symbols add accents, rests and ties. Hover over a symbol to see its name."],
        [".transport","Listen once or loop","Play runs through the score once. Play with loop repeats it from the next beat. Use the active button to stop."],
        ["#playbackTrack","Follow the strokes","The preview highlights each bol as it plays. Hover over a bol to see its recording and choose an available variation for that occurrence."],
        [".panel-tools button:first-child","Check your score","The lightbulb badge counts suggestions. Open it to review issues and apply available fixes."],
        [".panel-tools button:last-child","Explore the reference","Open Quick Rules for syntax examples, or browse Available bols and kit strokes to hear samples and insert them in Bols mode."],
        [".panel-tools button:nth-child(3)","Read the notation","Preview your score in Bhatkande or Paluskar notation. Choose the style in Composition fields or JSON. Download PDF opens the print dialog."],
        [".panel-tools button:nth-child(4)","Transcribe a recording","Follow my Score compares your recording with the editor. Transcribe an unknown solo estimates the bols without a score."],
        [".panel-tools button:nth-child(2)","Take your score into a DAW","Export MIDI for editable notes and load the matching SoundFont for tabla sounds. A reusable kit works across compositions."],
        [".document-files .controls","Save your work","Export .tabla to keep an editable composition or Export audio for the sound you hear here. Replay this tour anytime from the sidebar."]
    ];
    let steps,index,origin,restoreNav;
    function position(){
        if(!dialog.open)return;
        const target=steps[index][0];
        target.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
        let r=target.getBoundingClientRect();
        const w=dialog.clientWidth, h=dialog.clientHeight;
        const cw=card.offsetWidth,ch=card.offsetHeight;
        // On phones, reserve space below a tall target before placing the card.
        if(r.bottom+ch+26>h && r.top<ch+26 && r.left<cw+26 && w-r.right<cw+26){
            window.scrollBy({top:Math.max(0,Math.min(r.top-12,r.bottom+ch+30-h)),behavior:"instant"});
            r=target.getBoundingClientRect();
        }
        let x=Math.max(12,Math.min(w-cw-12,r.left+(r.width-cw)/2));
        let y=r.bottom+14;
        if(y+ch>h-12){
            if(r.top>=ch+26)y=r.top-ch-14;
            else {
                y=(h-ch)/2;
                if(r.left>=cw+26)x=r.left-cw-14;
                else if(w-r.right>=cw+26)x=r.right+14;
                else y=r.top<h-r.bottom?h-ch-12:12;
            }
        }
        Object.assign(focus.style,{top:r.top-4+"px",left:r.left-4+"px",width:r.width+8+"px",height:r.height+8+"px"});
        Object.assign(card.style,{left:x+"px",top:y+"px"});
    }
    function show(i){
        index=i;
        const [,title,description]=steps[i];
        get("tourProgress").textContent="Studio tour · "+(i+1)+" / "+steps.length;
        get("tourTitle").textContent=title;
        get("tourText").textContent=description;
        get("tourBack").disabled=i===0;
        get("tourNext").textContent=i===steps.length-1?"Finish":"Next";
        card.scrollTop=0;
        position();
    }
    function start(){
        if(dialog.open || !get("composition").classList.contains("document"))return;
        origin=window.scrollY;
        const nav=get("studioNav");
        restoreNav=matchMedia("(max-width:850px)").matches && nav.offsetWidth>0;
        if(restoreNav)nav.style.display="none";
        steps=stops.map(([selector,title,description])=>{
            const target=document.querySelector(selector);
            if(selector==="#editor" && entryMode.value!=="bols")
                return [document.querySelector(".score-source"),"Edit your composition","Change your composition here. The live preview updates as you edit."];
            if(selector===".document-settings" && entryMode.value!=="bols")
                return [target,"Choose your kit","Switch between Studio and Hi + Lo here. Set the tempo in your composition."];
            return [target,title,description];
        }).filter(([target])=>target?.offsetWidth);
        dialog.showModal();
        show(0);
        try {localStorage.setItem(seenKey,"1");} catch {}
    }
    get("tourNext").onclick=()=>index+1===steps.length?dialog.close():show(index+1);
    get("tourBack").onclick=()=>show(index-1);
    get("tourSkip").onclick=()=>dialog.close();
    dialog.onclose=()=>{
        if(restoreNav)get("studioNav").style.removeProperty("display");
        window.scrollTo({top:origin,behavior:"instant"});
    };
    dialog.onkeydown=e=>{
        if(e.key==="ArrowRight")get("tourNext").click();
        if(e.key==="ArrowLeft")get("tourBack").click();
    };
    window.addEventListener("resize",position);
    get("startTour").onclick=start;
    let seen=false;
    try {seen=localStorage.getItem(seenKey)==="1";} catch {}
    if(!seen)start();
})();
