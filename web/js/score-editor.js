"use strict";

function openScoreFields(score) {
    if (!score || typeof score !== "object" || Array.isArray(score) ||
        (score.components != null && (typeof score.components !== "object" || Array.isArray(score.components)))) {
        throw Error("Invalid composition");
    }
    const root = document.getElementById("scoreFields");
    const expansion = ALLOWED_TYPES.slice(0, 5);
    const family = type => expansion.includes(type) ? "theme" :
        type.includes("Chakradar") ? "ending" : type.includes("Tihai") ? "content" : "optional";
    const saved = new Map();
    score.components ??= {};
    const commit = () => {
        editor.value = JSON.stringify(score, null, 2);
        if (playbackState.isPlaying) stopBolPlayback();
        scheduleAnalysis();
    };
    function node(tag, parent, text) {
        const el = document.createElement(tag);
        if (text != null) el.textContent = text;
        parent.append(el);
        return el;
    }
    function field(parent, label, obj, key, options, kind = "input") {
        const wrap = node("label", parent, label);
        const el = node(options ? "select" : kind, wrap);
        if (options) for (const v of new Set([...options, obj[key]].filter(v => typeof v === "string"))) {
            el.add(new Option(v,v));
        }
        const value = obj[key];
        el.value = typeof value === "object" ? JSON.stringify(value) : value ?? "";
        el.addEventListener("input", () => {
            let v = el.value;
            if (key === "speed" || key === "jati") {
                if (/^\d+(\.\d+)?$/.test(v)) v = Number(v);
                else if (v.trim().startsWith("{")) {
                    try { v = JSON.parse(v); } catch { /* Keep incomplete edits visible to validation. */ }
                }
            }
            obj[key] = v;
            commit();
        });
        return el;
    }
    function command(parent, text, action) {
        const b = node("button",parent,text);
        b.type = "button";
        b.onclick = action;
    }
    function draw() {
        root.replaceChildren();
        const meta = node("div", root); meta.className = "field-grid";
        field(meta,"Name",score,"name");
        const oldFamily = family(score.type || "");
        const type = field(meta,"Composition type",score,"type",ALLOWED_TYPES);
        type.onchange = () => {
            const newFamily = family(score.type);
            if (newFamily !== oldFamily) {
                const previous = score.components;
                saved.set(oldFamily, previous);
                const content = previous.content ?? previous.mainTheme?.bhari ?? "";
                score.components = saved.get(newFamily) ?? (newFamily === "theme" ?
                    {mainTheme:{bhari:content,khali:"Infer"},paltas:[],tihai:previous.tihai || ""} :
                    newFamily === "ending" ? {content,tihai:previous.tihai || ""} : {content});
            }
            commit(); draw();
        };
        field(meta,"Taal",score,"taal",[...NOTATION_TAALS.keys()]);
        field(meta,"Tempo (BPM, class or ranges)",score,"speed");
        field(meta,"Jati (name, count or ranges)",score,"jati");
        field(meta,"Playing style",score,"playingStyle");
        field(meta,"Notation",score,"display",ALLOWED_DISPLAYS);
        for(const [key,label] of [["thekaBefore","Theka cycles before"],["thekaAfter","Theka cycles after"]]){
            const wrap=node("label",meta,label);
            const count=node("input",wrap);
            count.type="number";count.min="0";count.max="32";count.step="1";
            count.value=score[key]??0;
            count.oninput=()=>{
                score[key]=count.value===""?0:count.valueAsNumber;
                commit();
            };
        }
        const parts = score.components;
        function section(title) {
            const el = node("fieldset",root); node("legend",el,title); return el;
        }
        function phrases(el, part) {
            field(el,"Bhari",part,"bhari",null,"textarea");
            field(el,"Khali",part,"khali",null,"textarea");
        }
        if (oldFamily === "theme") {
            parts.mainTheme ??= {bhari:"",khali:"Infer"};
            parts.paltas ??= [];
            phrases(section("Main theme"),parts.mainTheme);
            parts.paltas.forEach((part,i) => {
                const el = section("Palta "+(i+1)); phrases(el,part);
                command(el,"Remove palta",()=>{parts.paltas.splice(i,1);commit();draw();});
            });
            command(root,"Add palta",()=>{parts.paltas.push({bhari:"",khali:"Infer"});commit();draw();});
        } else field(root,"Composition bols",parts,"content",null,"textarea");
        if (oldFamily === "optional") {
            const label = node("label",root);
            const check = node("input",label); check.type="checkbox"; check.checked="tihai" in parts;
            label.append("Include tihai");
            check.onchange=()=>{if(check.checked) parts.tihai=""; else delete parts.tihai; commit();draw();};
        }
        if (oldFamily === "theme" || oldFamily === "ending" || (oldFamily === "optional" && "tihai" in parts))
            field(root,"Tihai",parts,"tihai",null,"textarea");
    }
    draw();
}

(() => {
    const preview = new Audio();
    let generation = 0, url;
    async function audition(name) {
        const id = ++generation;
        preview.pause();
        if (url) { URL.revokeObjectURL(url); url = null; }
        if (name === "s") return;
        const plan = buildPlaybackPlan(JSON.stringify({components:{content:name},speed:Number(bolTempo.value)||60,jati:4}));
        const mix = await renderPlaybackMix(plan);
        if (id !== generation) return;
        preview.src = url = URL.createObjectURL(mix.audioBlob);
        preview.volume = playbackAudio.volume;
        preview.muted = playbackAudio.muted;
        await preview.play();
    }
    function insert(name) {
        const {value,selectionStart:a,selectionEnd:b} = editor;
        const left = a && !/[\s|\[~]/.test(value[a-1]) ? " " : "";
        const right = b < value.length && !/[\s|\]+]/.test(value[b]) ? " " : "";
        editor.setRangeText(left+name+right,a,b,"end");
        editor.focus({preventScroll:true});
        editor.dispatchEvent(new Event("input",{bubbles:true}));
    }
    const groups = {
        bolNames:Object.keys(BOL_AUDIO_MAP).filter(n=>!Object.hasOwn(KIT_STROKES,n)).sort(),
        kitNames:Object.keys(KIT_STROKES).sort()
    };
    const variations = {
        dha:["dha1","dha2","dha3","dha4","dha5"], dhin:["dhin1","dhin2","dhin3","dhin4","dhin5"],
        tin:["tin2"], ge:["geopen","geattack","gequick","gesofthigh","gesoft","gestaccato"],
        na:["naaccent","naclosed","naopen","hina"], ke:["hike","loke"],
        ti:["hiti","tialternate"], te:["hite","tealternate"]
    };
    function strokeButton(name) {
            const b = document.createElement("button"); b.type="button";
            b.textContent=name==="s"?"s (rest)":name;
            b.title="Audition "+name+"; insert at cursor in Bols mode";
            b.onclick=()=>{
                if(entryMode.value==="bols") insert(name);
                audition(name).catch(e=>{if(e.name!=="AbortError") statusLine.textContent="Preview failed: "+e.message;});
            };
            return b;
    }
    function drawPalette() {
        for (const [key,names] of Object.entries(groups)) {
            const parent = document.getElementById(key);
            parent.classList.add("stroke-list");
            parent.replaceChildren();
            for (const name of names) {
                const b = strokeButton(name);
                if(key !== "bolNames") {
                    parent.append(b);
                    continue;
                }
                const group = document.createElement("span"), choices = document.createElement("span");
                group.className = "stroke-family";
                choices.className = "stroke-choices";
                const pete = tablaKit.value === "lockett";
                const recording = (parts[name] || [name]).map(n=>lockettLayers(n).join(" + ")).join(" then ");
                const label = document.createElement("strong");
                label.style.flexBasis="100%";
                label.textContent = name==="s" ? "Rest (silent)" : pete && recording ?
                    "Pete default: "+recording : (pete?"Tabalchi Studio fallback: ":"Studio default: ")+BOL_AUDIO_MAP[name];
                choices.append(label);
                b.setAttribute("aria-label",name+": "+label.textContent);
                if (pete) for (const v of variations[name] || []) {
                    const option = strokeButton(v);
                    option.textContent = v+" · "+(KIT_STROKES[v]?.split("/").pop() || lockettLayers(name,Number(v.slice(-1))).join(" + "));
                    choices.append(option);
                }
                const toggle = document.createElement("button");
                toggle.type = "button";
                toggle.textContent = "▾";
                toggle.title = "Show recording for " + name;
                toggle.setAttribute("aria-label",toggle.title);
                toggle.setAttribute("aria-expanded","false");
                toggle.onclick = () => {
                    const open = !group.classList.contains("is-open");
                    closePickers();
                    group.classList.toggle("is-open",open);
                    toggle.setAttribute("aria-expanded",String(open));
                };
                group.append(b,toggle,choices);
                parent.append(group);
            }
        }
    }
    function closePickers() {
        document.querySelectorAll(".stroke-family.is-open").forEach(group=>{
            group.classList.remove("is-open");
            group.querySelector("[aria-expanded]").setAttribute("aria-expanded","false");
        });
    }
    document.addEventListener("click",e=>{ if (!e.target.closest(".stroke-family")) closePickers(); });
    document.addEventListener("keydown",e=>{ if (e.key === "Escape") closePickers(); });
    tablaKit.addEventListener("change",drawPalette);
    drawPalette();
    const menu = document.getElementById("bolSuggestions");
    let active = 0;
    function closeMenu() {
        menu.hidden = true;
        editor.removeAttribute("aria-activedescendant");
    }
    function token() {
        const pos = editor.selectionStart;
        if (entryMode.value !== "bols" || pos !== editor.selectionEnd) return;
        const prefix = editor.value.slice(0,pos).match(/[a-z][a-z0-9]*$/i)?.[0];
        if (prefix) return {prefix:prefix.toLowerCase(), start:pos-prefix.length,
            end:pos+(editor.value.slice(pos).match(/^[a-z0-9]*/i)[0].length)};
    }
    function choose(name) {
        const t = token();
        if (!t) return closeMenu();
        editor.setRangeText(name,t.start,t.end,"end");
        editor.dispatchEvent(new Event("input",{bubbles:true}));
        closeMenu();
    }
    function highlight(i) {
        active = i;
        Array.from(menu.children).forEach((el,n)=>el.setAttribute("aria-selected",String(n===i)));
        editor.setAttribute("aria-activedescendant",menu.children[i].id);
        menu.children[i].scrollIntoView({block:"nearest"});
    }
    function suggest() {
        closeMenu();
        const t = token();
        if (!t || document.activeElement !== editor) return;
        const names = [...new Set([...groups.bolNames,...groups.kitNames,
            ...(tablaKit.value==="lockett"?Object.values(variations).flat():[])])];
        const matches = names.filter(n=>n.startsWith(t.prefix)).sort();
        if (!matches.length || (matches.length===1 && matches[0]===t.prefix)) return;
        menu.replaceChildren(...matches.map((name,i)=>{
            const el=document.createElement("div");
            el.id="bol-option-"+i; el.setAttribute("role","option"); el.textContent=name;
            el.onmousedown=e=>e.preventDefault();
            el.onclick=()=>choose(name);
            return el;
        }));
        const style = getComputedStyle(editor);
        const mirror = document.createElement("div");
        Object.assign(mirror.style,{position:"absolute",visibility:"hidden",pointerEvents:"none",
            boxSizing:"content-box",width:editor.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)+"px",
            font:style.font,lineHeight:style.lineHeight,letterSpacing:style.letterSpacing,
            padding:style.padding,whiteSpace:"pre-wrap",overflowWrap:"break-word",tabSize:style.tabSize});
        mirror.textContent=editor.value.slice(0,editor.selectionStart);
        const caret=document.createElement("span");
        caret.textContent=editor.value.slice(editor.selectionStart)||"\u200b";
        mirror.append(caret);
        editor.parentElement.append(mirror);
        const rect=caret.getClientRects()[0], origin=mirror.getBoundingClientRect();
        const x=rect.left-origin.left-editor.scrollLeft+editor.clientLeft;
        const y=rect.bottom-origin.top-editor.scrollTop+editor.clientTop;
        mirror.remove();
        menu.hidden=false;
        menu.style.left=Math.max(0,Math.min(x,editor.clientWidth-menu.offsetWidth))+"px";
        menu.style.top=Math.max(0,Math.min(y,editor.clientHeight))+"px";
        highlight(0);
    }
    editor.setAttribute("aria-controls",menu.id);
    editor.setAttribute("aria-autocomplete","list");
    editor.addEventListener("input",suggest);
    editor.addEventListener("blur",closeMenu);
    editor.addEventListener("scroll",closeMenu);
    editor.addEventListener("click",closeMenu);
    editor.addEventListener("keydown",e=>{
        if(menu.hidden || e.isComposing) return;
        const n=menu.children.length;
        if(e.key==="ArrowDown" || e.key==="ArrowUp") highlight((active+n+(e.key==="ArrowDown"?1:-1))%n);
        else if(e.key==="Tab" && !e.shiftKey || e.key==="Enter") choose(menu.children[active].textContent);
        else { closeMenu(); return; }
        e.preventDefault();
    });
})();
