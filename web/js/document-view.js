"use strict";
(() => {
    const toggle=document.getElementById("documentView");
    const bar=document.getElementById("documentBar");
    const panel=document.querySelector("#composition .playback-panel");
    const track=panel.querySelector("#playbackTrack");
    const kit=panel.querySelector("#tablaKit").closest("label");
    const exportAudio=panel.querySelector("#btnExportAudio");
    const loop=panel.querySelector("#loopPlayback");
    const tools=document.createElement("div");
    tools.id="notationTools";
    tools.setAttribute("role","group");
    tools.setAttribute("aria-label","Score editing");
    const transport=document.createElement("div");
    transport.className="transport";
    tools.append(transport);
    const playIcon=btnPlayPause.querySelector(".icon-play");
    const stopIcon=panel.querySelector("#btnStop svg");
    function syncTransport(){
        for(const [i,button] of [...transport.children].entries()){
            const active=playbackState.isPlaying && loop.checked===Boolean(i);
            button.disabled=btnPlayPause.disabled;
            button.setAttribute("aria-pressed",String(active));
            const label=active?"Stop":i?"Play with loop":"Play";
            button.title=label;
            button.replaceChildren((active?stopIcon:playIcon).cloneNode(true),label);
        }
    }
    for(const repeat of [false,true]){
        const button=document.createElement("button");
        button.type="button";
        button.onclick=()=>{
            if(playbackState.isPlaying && loop.checked===repeat){
                stopBolPlayback();
            }else{
                loop.checked=repeat;
                loop.dispatchEvent(new Event("change"));
                if(!playbackState.isPlaying)btnPlayPause.click();
            }
            syncTransport();
        };
        transport.append(button);
    }
    new MutationObserver(syncTransport).observe(btnPlayPause,{attributes:true,attributeFilter:["class","disabled"]});
    function icon(name){
        const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
        svg.setAttribute("class","tool-icon");
        svg.setAttribute("aria-hidden","true");
        const use=document.createElementNS(svg.namespaceURI,"use");
        use.setAttribute("href","#tool-"+name);
        svg.append(use);
        return svg;
    }
    let field;
    const fields=document.getElementById("scoreFields");
    fields.addEventListener("focusin",e=>{
        if(e.target.matches("textarea"))field=e.target;
    });
    function edit(symbol) {
        const t=entryMode.value==="fields" ?
            (field?.isConnected ? field : fields.querySelector("textarea")) : editor;
        if(!t)return;
        t.focus();
        if(symbol==="↶" || symbol==="↷"){
            document.execCommand(symbol==="↶"?"undo":"redo");
            return;
        }
        const a=t.selectionStart,b=t.selectionEnd,selected=t.value.slice(a,b);
        const prefix=t.value.slice(0,a),suffix=t.value.slice(b);
        let text=symbol;
        if(symbol==="[ ]")text="["+selected+"]";
        if(symbol==="+" || symbol==="~")text=symbol==="+"?selected+"+":"~"+selected;
        if(symbol==="@0.5")text="@0.5 "+selected;
        if(["|","s","=","[ ]","@0.5"].includes(symbol)){
            if(prefix && !/[\s"[]$/.test(prefix))text=" "+text;
            if(!/^[\s"\]]/.test(suffix) && !text.endsWith(" "))text+=" ";
        }
        // Native insertion keeps the change on the textarea's undo stack.
        if(!document.execCommand("insertText",false,text)){
            t.setRangeText(text,a,b,"end");
            t.dispatchEvent(new Event("input",{bubbles:true}));
        }
        if(symbol==="[ ]"&&!selected){
            const pos=a+text.indexOf("[")+1;
            t.setSelectionRange(pos,pos);
        }
    }
    for(const [symbol,title] of [
        ["↶","Undo"],["↷","Redo"],["|","Beat division"],["[ ]","Subdivide selected bols"],
        ["-","Compound subdivision"],["- | -","Split compound at cursor"],
        ["=","Tie previous strike"],["s","Rest"],["@0.5","Half matra"],
        ["+","Accent"],["~","Mark for checking"]
    ]){
        const button=document.createElement("button");
        button.type="button";
        if(symbol==="↶" || symbol==="↷")button.append(icon(symbol==="↶"?"undo-2":"redo-2"));
        else button.textContent=symbol;
        button.title=title;
        button.setAttribute("aria-label",title);
        button.onmousedown=e=>e.preventDefault();
        button.onclick=()=>edit(symbol);
        tools.append(button);
    }
    const side=document.querySelector(".workspace > .side");
    const workspace=side.parentElement;
    const panels=[...side.children];
    const shortcuts=document.createElement("div");
    shortcuts.className="panel-tools";
    tools.append(shortcuts);
    const close=document.createElement("button");
    close.type="button";
    close.className="close-tool";
    close.title="Close panel";
    close.setAttribute("aria-label",close.title);
    close.append(icon("x"));
    let active=null, previous=[];
    function showPanel(target){
        active=target;
        close.remove();
        side.hidden=!target;
        panels.forEach((item,i)=>{
            item.hidden=item!==target;
            shortcuts.children[i].setAttribute("aria-expanded",String(item===target));
        });
        if(target){
            if(target.matches("details"))target.open=true;
            target.querySelector(".card-header").append(close);
            side.scrollTop=0;
        }
    }
    close.onclick=event=>{
        event.preventDefault();
        shortcuts.children[panels.indexOf(active)].focus();
        showPanel(null);
    };
    bar.addEventListener("keydown",event=>{
        if(active && event.key==="Escape" && !event.defaultPrevented)close.click();
    });
    const icons=["lightbulb","piano","notebook-tabs","audio-lines","book-open"];
    panels.forEach((item,i)=>{
        const button=document.createElement("button");
        button.type="button";
        button.title=item.querySelector("h3").textContent.trim();
        button.setAttribute("aria-label",button.title);
        item.id ||= "editor-panel-"+i;
        button.setAttribute("aria-controls",item.id);
        button.append(icon(icons[i]));
        if(item.contains(diagnosticList)){
            const badge=document.createElement("span");
            badge.className="suggestion-count";
            badge.setAttribute("aria-hidden","true");
            button.append(badge);
            function updateCount(){
                const count=latestDiagnostics.length;
                badge.hidden=!count;
                badge.textContent=count>99?"99+":String(count);
                button.title=count ? "Suggestions ("+count+")" : "Suggestions";
                button.setAttribute("aria-label",button.title);
            }
            new MutationObserver(updateCount).observe(diagnosticList,{childList:true});
            updateCount();
        }
        button.onclick=()=>showPanel(active===item?null:item);
        shortcuts.append(button);
        item.querySelector("summary.card-header")?.addEventListener("click",event=>{
            if(active===item)event.preventDefault();
        });
    });
    document.querySelector(".studio-nav").addEventListener("click",event=>{
        const link=event.target.closest("a");
        if(!link || !bar.contains(side))return;
        const target=panels.find(item=>item.contains(document.getElementById(link.hash.slice(1))));
        if(target)showPanel(target);
    });
    const article=workspace.querySelector("#composition");
    const actions=article.querySelector(".card-header .controls");
    const pdf=document.getElementById("notationPdf");
    const pdfStatus=document.getElementById("notationPdfStatus");
    const ribbon=document.createElement("div");
    ribbon.className="document-settings";
    const fileRow=document.createElement("div");
    fileRow.className="document-files";
    const kitSelect=kit.querySelector("select");

    // Keep the original selects as the source of truth, including their change handlers.
    function picker(label,options,current,choose,narrow=false){
        const box=document.createElement("div");
        box.className="doc-picker"+(narrow?" doc-tempo":"");
        const input=document.createElement("input");
        input.setAttribute("role","combobox");
        input.setAttribute("aria-label",label);
        input.placeholder=label;
        input.autocomplete="off";
        if(narrow)input.inputMode="numeric";
        const arrow=document.createElement("button");
        arrow.type="button";
        arrow.title=label;
        arrow.setAttribute("aria-label","Show "+label);
        arrow.tabIndex=-1;
        const menu=document.createElement("div");
        menu.id="choices-"+label.replaceAll(" ","-");
        menu.setAttribute("role","listbox");
        input.setAttribute("aria-controls",menu.id);
        box.append(input,arrow,menu);
        ribbon.append(box);
        let index=-1,items=[];
        function closeMenu(){
            index=-1;
            items=[];
            menu.hidden=true;
            input.value=current();
            input.setAttribute("aria-expanded","false");
            input.removeAttribute("aria-activedescendant");
        }
        function commit(value){
            if(options().includes(value) || (narrow && /^\d+$/.test(value) && +value>=1 && +value<=400))choose(value);
            closeMenu();
        }
        function highlight(i){
            index=i;
            for(const [j,row] of [...menu.children].entries())row.setAttribute("aria-selected",String(i===j));
            const row=menu.children[i];
            if(row){
                input.setAttribute("aria-activedescendant",row.id);
                row.scrollIntoView({block:"nearest"});
            }
        }
        function open(query=""){
            const normalize=s=>s.toLowerCase().replace(/[^a-z0-9]/g,"");
            items=options().filter(s=>normalize(s).includes(normalize(query)));
            index=-1;
            menu.replaceChildren();
            items.forEach((value,i)=>{
                const row=document.createElement("div");
                row.id=menu.id+"-"+i;
                row.setAttribute("role","option");
                row.textContent=value;
                row.onmousedown=e=>e.preventDefault();
                row.onclick=()=>commit(value);
                menu.append(row);
            });
            if(!items.length)menu.textContent=narrow?"1 to 400 BPM":"No matches";
            menu.hidden=false;
            input.setAttribute("aria-expanded","true");
            input.removeAttribute("aria-activedescendant");
        }
        input.onfocus=()=>input.select();
        input.onclick=()=>{if(menu.hidden){input.select();open();}};
        arrow.onmousedown=e=>e.preventDefault();
        arrow.onclick=()=>{
            input.focus();
            input.select();
            if(menu.hidden)open();else closeMenu();
        };
        input.oninput=()=>open(input.value);
        input.onblur=()=>narrow?commit(input.value):closeMenu();
        input.onkeydown=e=>{
            if(e.key==="Escape"){closeMenu();e.stopPropagation();}
            if(e.key==="Enter"){
                e.preventDefault();
                if(menu.hidden){open();return;}
                commit(items[index]??(narrow?input.value:items[0]));
            }
            if(["ArrowDown","ArrowUp"].includes(e.key)){
                e.preventDefault();
                if(menu.hidden)open();
                if(items.length)highlight(index<0?(e.key==="ArrowDown"?0:items.length-1):
                    (index+(e.key==="ArrowDown"?1:-1)+items.length)%items.length);
            }
        };
        return {box,refresh:closeMenu};
    }
    const taalPicker=picker("Load theka",()=>Object.keys(STORED_THEKAS).sort(),()=>loadedTaal||"",name=>{
        thekaSearch.value="";
        filterThekas();
        thekaSelect.value=name;
        thekaSelect.dispatchEvent(new Event("change"));
    });
    const bpmPicker=picker("BPM",()=>Array.from(bolTempo.list.options,o=>o.value),()=>bolTempo.value,value=>{
        if(value!==bolTempo.value){
            bolTempo.value=value;
            bolTempo.dispatchEvent(new Event("input",{bubbles:true}));
        }
    },true);
    const kitPicker=picker("Tabla kit",()=>Array.from(kitSelect.options,o=>o.text),()=>kitSelect.selectedOptions[0].text,name=>{
        kitSelect.selectedIndex=Array.from(kitSelect.options).findIndex(o=>o.text===name);
        kitSelect.dispatchEvent(new Event("change",{bubbles:true}));
    });
    kitPicker.box.classList.add("doc-kit");
    function refreshRibbon(){
        taalPicker.box.hidden=bpmPicker.box.hidden=entryMode.value!=="bols";
        for(const picker of [taalPicker,bpmPicker,kitPicker])picker.refresh();
    }
    entryMode.addEventListener("change",refreshRibbon);
    const shell=workspace.closest(".shell");
    const brand=document.getElementById("sidebarToggle");
    const compact=matchMedia("(max-width:850px)");
    function expandNav(open){
        brand.setAttribute("aria-expanded",String(open));
        brand.title=open?"Collapse navigation":"Expand navigation";
        brand.setAttribute("aria-label",brand.title);
    }
    const storageKey="tabalchi.sidebarExpanded";
    let preference=null;
    try { preference=localStorage.getItem(storageKey); } catch {}
    const restoreNav=()=>expandNav(preference===null ? !compact.matches : preference==="true");
    restoreNav();
    brand.onclick=()=>{
        const open=brand.getAttribute("aria-expanded")!=="true";
        expandNav(open);
        preference=String(open);
        try {localStorage.setItem(storageKey,preference);} catch {}
    };
    compact.addEventListener("change",restoreNav);
    document.getElementById("studioNav").addEventListener("click",event=>{
        if(compact.matches && event.target.closest("a"))expandNav(false);
    });
    function setView(on){
        shell.classList.toggle("document-layout",on);
        brand.disabled=!on;
        toggle.replaceChildren(icon(on?"bug":"file-text"),on?"Debug view":"Document view");
        article.classList.toggle("document",on);
        if(on){
            previous=panels.map(item=>item.open);
            fileRow.append(actions,pdfStatus);
            actions.append(exportAudio,pdf);
            bar.append(fileRow,ribbon,tools,side);
            refreshRibbon();
            workspace.querySelector(".score-panes").append(track);
            syncTransport();
            showPanel(null);
        }
        else {
            active=null;
            close.remove();
            side.hidden=false;
            panels.forEach((item,i)=>{
                item.hidden=false;
                if(item.matches("details"))item.open=previous[i];
            });
            workspace.append(side);
            article.querySelector(".card-header").append(actions);
            document.getElementById("notationPreview").after(pdf,pdfStatus);
            fileRow.remove();
            ribbon.remove();
            panel.querySelector(".controls").append(exportAudio);
            panel.querySelector(".playback-meta").after(track);
            tools.remove();
        }
    }
    toggle.onclick=()=>setView(!article.classList.contains("document"));
    setView(true);
})();
