(() => {
 const root=document.getElementById('sr-growth-preview'), tree=root.querySelector('#sr-tree'), nodesEl=root.querySelector('#sr-nodes'), linesEl=root.querySelector('#sr-lines');
 if(!root||!tree||!nodesEl) return;
 const skills=[
 {id:'origin',x:50,y:84,name:'전사의 의지',icon:'swords',type:'기본 특성',max:1,desc:'모든 성장의 시작점입니다.',effect:'공격력 +5%'},
 {id:'strike',x:18,y:61,name:'예리한 칼날',icon:'sword',type:'검술 · 공격',max:2,pre:'origin',desc:'검의 날을 더욱 날카롭게 다듬습니다.',effect:'단계당 공격력 +8%'},
 {id:'guard',x:50,y:61,name:'철벽',icon:'shield',type:'수호 · 방어',max:2,pre:'origin',desc:'적의 공격을 견딜 수 있는 방어 태세를 익힙니다.',effect:'단계당 방어력 +10%'},
 {id:'rune',x:82,y:61,name:'룬 각인',icon:'sparkles',type:'룬 · 주문',max:2,pre:'origin',desc:'무기에 룬의 힘을 새깁니다.',effect:'단계당 룬 피해 +10%'},
 {id:'rush',x:15,y:38,name:'연속 베기',icon:'zap',type:'검술 · 공격',max:1,pre:'strike',desc:'검을 빠르게 휘둘러 연속으로 공격합니다.',effect:'공격 속도 +12%'},
 {id:'fort',x:50,y:38,name:'불굴의 힘',icon:'heart-pulse',type:'수호 · 방어',max:1,pre:'guard',desc:'전투 중 버틸 수 있는 생명력을 강화합니다.',effect:'최대 HP +15%'},
 {id:'burst',x:85,y:38,name:'룬 폭발',icon:'flame',type:'룬 · 주문',max:1,pre:'rune',desc:'저장한 룬 에너지를 폭발시킵니다.',effect:'룬 피해 +20%'},
 {id:'blade',x:18,y:12,name:'검의 경지',icon:'axe',type:'검술 · 각성',max:1,pre:'rush',desc:'검술의 한계를 넘어 강력한 일격을 가합니다.',effect:'치명타 피해 +30%'},
 {id:'warden',x:50,y:12,name:'강철 수호',icon:'shield-check',type:'수호 · 각성',max:1,pre:'fort',desc:'위기 상황에서 자신을 지키는 수호막을 생성합니다.',effect:'HP 30% 이하 시 보호막 발동'},
 {id:'arcane',x:82,y:12,name:'고대의 룬',icon:'wand-sparkles',type:'룬 · 각성',max:1,pre:'burst',desc:'오래된 룬의 진정한 힘을 해방합니다.',effect:'룬 재사용 대기시간 -20%'}
 ];
 const activeIds=new Set(['rush','burst','blade','arcane']);
 let selected='strike',points=3; const levels={origin:1};
 const $=id=>root.querySelector('#sr-'+id);
 const level=id=>levels[id]||0, find=id=>skills.find(s=>s.id===id);
 const glyphs={'swords':'⚔','sword':'†','shield':'⛨','sparkles':'✧','zap':'ϟ','heart-pulse':'♥','flame':'♨','axe':'⚒','shield-check':'⛨','wand-sparkles':'✦'};
 const ready=s=>!s.pre||level(s.pre)>0;
 function icons(){}
 function makeNodes(){
   skills.forEach(s=>{
     const b=document.createElement('button');b.type='button';b.className='sr-node cursor-interaction';b.style.left=s.x+'%';b.style.top=s.y+'%';
     b.dataset.id=s.id;b.dataset.kind=activeIds.has(s.id)?'active':'passive';b.dataset.tier=s.type.includes('각성')?'awakening':s.id==='origin'?'origin':'standard';b.innerHTML='<span class="sr-medal"><span class="sr-art" data-skill="'+s.id+'" aria-hidden="true"></span></span><span class="sr-level"></span><span class="sr-node-label">'+s.name+'</span>';
     b.addEventListener('click',()=>{selected=s.id;update();});nodesEl.appendChild(b);
   });
 }
 function drawLines(){
   linesEl.innerHTML='';const w=tree.clientWidth,h=tree.clientHeight;
   skills.filter(s=>s.pre).forEach(s=>{
     const p=find(s.pre),x1=w*p.x/100,y1=h*p.y/100,x2=w*s.x/100,y2=h*s.y/100;
     const d=document.createElement('div');d.className='sr-line'+(level(s.id)>0?' path-done':ready(s)?' path-ready':'');
     d.style.left=x1+'px';d.style.top=y1+'px';d.style.width=Math.hypot(x2-x1,y2-y1)+'px';d.style.transform='rotate('+Math.atan2(y2-y1,x2-x1)+'rad)';linesEl.appendChild(d);
   });
 }
 function update(){
   $('points').textContent=points;$('count').textContent=skills.filter(s=>level(s.id)>0).length+' / '+skills.length+' 개방';
   for(const b of nodesEl.children){
      const s=find(b.dataset.id),state=level(s.id)>0?'learned':ready(s)?'available':'locked';
      b.className='sr-node cursor-interaction '+state+(selected===s.id?' selected':'');
      b.setAttribute('aria-pressed',selected===s.id);b.setAttribute('aria-label',s.name+', '+(activeIds.has(s.id)?'액티브':'패시브')+', '+level(s.id)+'/'+s.max+' '+(state==='learned'?'습득':state==='available'?'습득 가능':'잠김'));
      b.querySelector('.sr-level').textContent=level(s.id)+'/'+s.max;
   }
   const s=find(selected),l=level(s.id),can=ready(s)&&points>0&&l<s.max;
   $('type').textContent=s.type+' · '+(activeIds.has(s.id)?'액티브':'패시브');$('name').textContent=s.name;
   $('detail-icon').innerHTML='<span class="sr-art" data-skill="'+s.id+'" aria-hidden="true"></span>';
   $('status').textContent=l===s.max?'최대 레벨':!ready(s)?'잠김':l>0?'Lv. '+l:'습득 가능';
   $('desc').textContent=s.desc;$('effect').textContent=s.effect;
   $('learn').disabled=!can;$('learn').textContent=l===s.max?'습득 완료':!ready(s)?'잠겨 있음':points===0?'포인트 부족':l?'강화하기 · 1 포인트':'습득하기 · 1 포인트';
   $('req').textContent=!ready(s)?'선행 특성: '+find(s.pre).name+' Lv. 1 필요':l===s.max?'모든 레벨을 습득했습니다.':'레벨 '+l+' / '+s.max;
   drawLines();icons();
 }
 $('learn').addEventListener('click',()=>{const s=find(selected);if(ready(s)&&points>0&&level(s.id)<s.max){levels[s.id]=level(s.id)+1;points--;update();}});
 makeNodes();update();new ResizeObserver(drawLines).observe(tree);
})();
