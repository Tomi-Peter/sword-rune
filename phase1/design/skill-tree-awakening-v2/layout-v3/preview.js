(() => {
 const root=document.getElementById("sr-v3"),tree=root.querySelector(".v3-tree"),canvas=root.querySelector(".v3-canvas"),edges=root.querySelector(".v3-edges"),nodesEl=root.querySelector(".v3-nodes");
 const nodes=JSON.parse(document.getElementById("v3-data").textContent),byId=new Map(nodes.map(n=>[n.id,n]));
 const atlas={heavy:"burst",whirl:"rush",p_blade:"strike",p_guardstance:"guard",p_runeedge:"rune",p_vital:"fort",p_warriorheart:"origin",awn_atk:"blade",awn_def:"warden",awn_reso:"arcane"};
 const positions={origin:[0,0],strike:[25,0],guard:[50,0],rune:[75,0],rush:[100,0],fort:[0,100],burst:[25,100],blade:[50,100],warden:[75,100],arcane:[100,100]};
 const url="https://raw.githubusercontent.com/Tomi-Peter/sword-rune/083b3f0d704e13c3028e586cbd903a1bcd359567/phase1/design/skill-tree-awakening-v2/skill-icons-atlas.png";
 const levels={heavy:1,whirl:1,heal:1};let selected="heavy",sp=8,atlasLoaded=false;
 const $=s=>root.querySelector(s);const rank=n=>levels[n.id]??0,max=n=>n.max??3;
 const missing=n=>n.kind==="awaken"||n.id==="dawnblade"||n.prereqs.some(id=>!levels[id]);
 const kind=n=>n.kind==="active"?"액티브":n.kind==="passive"?"패시브":"각성";
 let pmap=new Map();
 function renderNodes(){
   nodesEl.replaceChildren();
   for(const n of nodes){
     const b=document.createElement("button");b.type="button";b.className="v3-node "+n.kind;b.dataset.id=n.id;
     const box=document.createElement("span");box.className="v3-icon-box";
     const art=document.createElement("span");art.className="v3-art";art.textContent=n.glyph;
     if(atlasLoaded&&atlas[n.id]){const p=positions[atlas[n.id]];art.textContent="";art.style.backgroundImage='url("'+url+'")';art.style.backgroundPosition=p[0]+"% "+p[1]+"%";}
     const badge=document.createElement("span");badge.className="v3-rank";box.append(art,badge);
     const label=document.createElement("span");label.className="v3-name";label.textContent=n.name;b.append(box,label);
     b.addEventListener("click",()=>{selected=n.id;update();ensureVisible(n.id)});nodesEl.append(b);
   }
 }
 function layout(){
   const w=canvas.clientWidth,normalPitch=82,awakenPitch=94;
   const total=12*normalPitch+2*awakenPitch+58;
   canvas.style.height=total+"px";
   const columnPitch=Math.min(105,Math.max(64,(w-96)/2));
   pmap=new Map();
   for(const n of nodes){
     const y=n.row<12 ? total-18-(n.row+1)*normalPitch : (13-n.row)*awakenPitch+22;
     pmap.set(n.id,{x:w/2+n.col*columnPitch,y:y,center:y+(n.kind==="awaken"?29:24)});
   }
   for(const b of nodesEl.children){const p=pmap.get(b.dataset.id);b.style.left=p.x+"px";b.style.top=p.y+"px";}
   $(".v3-awaken-zone").style.top="3px";
   $(".v3-normal-zone").style.top=(pmap.get("dawnblade").y-20)+"px";
   drawEdges();
 }
 function drawEdges(){
   edges.replaceChildren();
   for(const n of nodes) for(const id of n.prereqs){
     const a=pmap.get(id),b=pmap.get(n.id);if(!a||!b)continue;
     const d=document.createElement("span");d.className="v3-edge"+(levels[id]?" met":"")+(selected===n.id?" highlight":"");
     d.style.left=a.x+"px";d.style.top=a.center+"px";d.style.width=Math.hypot(b.x-a.x,b.center-a.center)+"px";d.style.transform="rotate("+Math.atan2(b.center-a.center,b.x-a.x)+"rad)";edges.append(d);
   }
 }
 function update(){
   for(const b of nodesEl.children){
      const n=byId.get(b.dataset.id);b.classList.remove("learned","locked","available");b.classList.add(rank(n)>0?"learned":missing(n)?"locked":"available");
      b.setAttribute("aria-pressed",String(n.id===selected));b.setAttribute("aria-label",n.name+", "+kind(n)+", "+rank(n)+"/"+max(n));
      b.querySelector(".v3-rank").textContent=rank(n)+"/"+max(n);
   }
   const n=byId.get(selected);$(".v3-sp").textContent="SP "+sp+"/8";$(".v3-detail-name").textContent=n.name;
   $(".v3-meta").textContent=kind(n)+" · "+rank(n)+"/"+max(n)+(n.kind==="active"?" · MP "+n.mp+" · 쿨 "+n.cooldown+"초":n.kind==="awaken"?" · Lv."+n.unlockLevel+" 해금":" · 상시 적용");
   $(".v3-effect").textContent=(n.kind==="awaken"?"캐릭터 Lv."+n.unlockLevel+"부터 각성 가능":n.desc);
   const met=n.prereqs.filter(id=>levels[id]>0).length,total=n.prereqs.length;
   $(".v3-prereq-trigger span").textContent=n.kind==="awaken"?"해금 조건 ▴":total?"조건 "+met+"/"+total+" ▴":"선행 없음";
   $(".v3-prereq-trigger").disabled=!total&&n.kind!=="awaken";
   $(".v3-invest").disabled=(missing(n)&&!rank(n))||rank(n)>=max(n)||sp<(n.cost??1);
   $(".v3-invest").textContent=rank(n)>=max(n)?"최대 레벨":n.kind==="awaken"?"Lv."+n.unlockLevel+" 필요":missing(n)&&!rank(n)?"선행 스킬 필요":sp<1?"SP 부족":"강화 · 1 SP";
   drawEdges();
 }
 function ensureVisible(id){const b=nodesEl.querySelector('[data-id="'+id+'"]');if(!b)return;const a=b.getBoundingClientRect(),t=tree.getBoundingClientRect();if(a.top<t.top+4||a.bottom>t.bottom-4)tree.scrollTop+=a.top-t.top-(t.height-a.height)/2;}
 function popup(){
   const n=byId.get(selected),list=$(".v3-pop-list");list.replaceChildren();
   for(const id of n.prereqs){
     const pre=byId.get(id),btn=document.createElement("button");btn.className="v3-pre-row";btn.type="button";const name=document.createElement("span"),lv=document.createElement("span");name.textContent=(levels[id]?"✓ ":"🔒 ")+kind(pre)+" · "+pre.name;lv.textContent=(levels[id]??0)+"/1";btn.append(name,lv);btn.onclick=()=>{selected=id;closePopup();update();ensureVisible(id)};list.append(btn);
   }
   if(n.kind==="awaken"||n.id==="dawnblade"){const p=document.createElement("div");p.className="v3-pre-row";p.textContent=n.kind==="awaken"?"캐릭터 Lv."+n.unlockLevel+" 필요 (예시 Lv.3)":"1차 전직 필요";list.append(p);}
   $(".v3-pop-title").textContent=n.name+" · 선행/해금 조건";$(".v3-overlay").hidden=false;$(".v3-prereq-trigger").setAttribute("aria-expanded","true");$(".v3-pop-close").focus();
 }
 function closePopup(){$(".v3-overlay").hidden=true;$(".v3-prereq-trigger").setAttribute("aria-expanded","false");$(".v3-prereq-trigger").focus();}
 $(".v3-prereq-trigger").addEventListener("click",popup);$(".v3-pop-close").addEventListener("click",closePopup);
 $(".v3-overlay").addEventListener("click",e=>{if(e.target===$(".v3-overlay"))closePopup()});
 root.addEventListener("keydown",e=>{if(e.key==="Escape"&&!$(".v3-overlay").hidden)closePopup()});
 $(".v3-invest").addEventListener("click",()=>{const n=byId.get(selected);if(!$(".v3-invest").disabled){levels[n.id]=rank(n)+1;sp--;update();}});
 $(".v3-reset").addEventListener("click",()=>{for(const k of Object.keys(levels))delete levels[k];levels.heavy=1;levels.whirl=1;levels.heal=1;sp=8;selected="heavy";update();ensureVisible(selected)});
 renderNodes();layout();update();tree.scrollTop=tree.scrollHeight;
 new ResizeObserver(()=>{layout()}).observe(tree);
 const img=new Image();img.onload=()=>{atlasLoaded=true;renderNodes();layout();update()};img.src=url;
})();
