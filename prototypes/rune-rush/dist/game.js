'use strict';
const $=id=>document.getElementById(id),TAU=Math.PI*2,clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),rand=(a,b)=>a+Math.random()*(b-a),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const canvas=$('arena'),ctx=canvas.getContext('2d',{alpha:false});
const images={};for(const name of ['hero','hero-motion','hero-slash','slime','goblin','wolf','boss','rock','pine','flowers','mushroom','meadow']){const img=new Image;img.src='art/'+name+'.webp';images[name]=img;}
let vw=420,vh=740,scale=1,dpr=1,mode='title',last=performance.now(),toastUntil=0,run=null,keys=new Set(),joystick={x:0,y:0,id:null},shake=0,fieldPointer=null;
const WORLD=1950,HALF=WORLD/2,BOSS_AT=90,RUN_LIMIT=180,WAVE_SECONDS=30,SLASH_MOTION=.34,DODGE_MOTION=.36;
const decorate=[];let seed=1452;function sr(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;}
for(let i=0;i<175;i++){let x=sr()*WORLD-HALF,y=sr()*WORLD-HALF;if(Math.hypot(x,y)<100)continue;let p=sr();decorate.push({x,y,k:p<.22?'pine':p<.46?'rock':p<.76?'flowers':'mushroom',size:p<.22?65+sr()*35:28+sr()*23});}
const UPGRADES=[
 {id:'edge',name:'파쇄검',icon:'✦',color:'#ffd27c',max:5,desc:'기본 피해 +9, 적을 빠르게 베어냅니다.',apply:p=>p.damage+=9},
 {id:'speed',name:'검의 질주',icon:'ϟ',color:'#7ddcff',max:4,desc:'공격 간격 17% 감소.',apply:p=>p.interval*=.83},
 {id:'reach',name:'선풍의 칼날',icon:'◉',color:'#b0e9a4',max:4,desc:'공격 범위 +25, 동시에 맞히는 적 +1.',apply:p=>{p.range+=25;p.targets++}},
 {id:'flame',name:'화염 각인',icon:'♨',color:'#ff9764',max:4,desc:'기본 공격이 폭발하여 주변 적에게 추가 피해.',apply:p=>p.flame++},
 {id:'lightning',name:'연쇄 번개',icon:'ϟ',color:'#c3a5ff',max:4,desc:'공격할 때 가까운 적에게 번개가 연쇄됩니다.',apply:p=>p.lightning++},
 {id:'orbit',name:'수호 룬',icon:'◆',color:'#86edeb',max:3,desc:'몸 주위를 도는 룬이 접근하는 적을 공격합니다.',apply:p=>p.orbit++},
 {id:'vamp',name:'흡혈의 문장',icon:'♥',color:'#ff8496',max:3,desc:'적을 처치할 때 체력 2 회복.',apply:p=>p.leech+=2},
 {id:'health',name:'생명의 축복',icon:'✚',color:'#92e4a2',max:4,desc:'최대 체력 +25, 현재 체력 +25.',apply:p=>{p.maxHp+=25;p.hp=Math.min(p.maxHp,p.hp+25)}},
 {id:'quick',name:'바람 걸음',icon:'»',color:'#a8ddf7',max:3,desc:'이동 속도 +16%, 회피 재사용 대기 감소.',apply:p=>{p.speed*=1.16;p.dashMax=Math.max(1.5,p.dashMax-.5)}},
 {id:'burst',name:'룬의 심장',icon:'✧',color:'#cf9dff',max:4,desc:'룬 폭발 피해 +40, 범위 +22.',apply:p=>{p.burstDamage+=40;p.burstRange+=22}},
 {id:'magnet',name:'보물 사냥꾼',icon:'✥',color:'#ffe7a9',max:3,desc:'경험치·장비 획득 반경 +35, 골드 보너스.',apply:p=>{p.magnet+=35;p.goldBonus+=.25}},
 {id:'crit',name:'약점 간파',icon:'✷',color:'#ffc6a2',max:4,desc:'치명타 확률 +12%. 치명타는 두 배 피해.',apply:p=>p.crit+=.12}
];
function createRun(){return {nextId:1,time:0,spawn:0,eliteAt:30,bossWarning:false,bossSpawned:false,bossDead:false,kills:0,gold:0,loot:0,level:1,xp:0,nextXP:6,upgrades:{},enemies:[],gems:[],effects:[],texts:[],p:{x:0,y:0,hp:120,maxHp:120,speed:232,damage:27,range:120,targets:2,interval:.46,attackCd:.25,dashCd:0,dashMax:2.5,burstCd:0,burstMax:7,burstDamage:92,burstRange:155,magnet:52,crit:.1,flame:0,lightning:0,orbit:0,orbitCd:0,leech:0,goldBonus:1,face:1,lastX:0,lastY:-1,inv:0,dashTime:0,slashTime:0,slashDuration:SLASH_MOTION,slashAngle:0,slashKind:0,nextSlash:0,guardTime:0,pendingStrike:null,dodgeTime:0,dodgeX:0,dodgeY:-1,ghostCd:0},choice:[],currentWave:1,destination:null};}
function resize(){const rect=$('game').getBoundingClientRect();vw=Math.max(1,rect.width);vh=Math.max(1,rect.height);dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(vw*dpr);canvas.height=Math.round(vh*dpr);scale=clamp((vw>vh&&vh<600)?Math.min(vw/440,vh/520):vw/440,.66,vw<=vh?2.65:1.32);}
window.addEventListener('resize',resize);resize();
function fmt(t){let n=Math.max(0,Math.ceil(t));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function show(id,ok){$(id).classList.toggle('hidden',!ok);}
function setMode(m){mode=m;show('titleScreen',m==='title');show('upgradeScreen',m==='upgrade');show('pauseScreen',m==='pause');show('endScreen',m==='end');show('hud',m!=='title');show('controls',m==='playing');show('hint',m==='playing');if(m!=='playing'){fieldPointer=null;resetStick();keys.clear();if(run)run.destination=null;}}
function message(t){$('toast').textContent=t;$('toast').style.opacity=1;toastUntil=performance.now()+1800;}
function resetStick(){joystick={x:0,y:0,id:null};$('stick').style.transform='translate(-50%,-50%)';}
function start(){run=createRun();shake=0;setMode('playing');for(let i=0;i<5;i++)spawnEnemy('slime',false,180+i*20);syncHUD();message('바닥을 터치하거나 조이스틱으로 이동!');}
function toTitle(){run=null;setMode('title');showBest();}
function showBest(){try{const b=JSON.parse(localStorage.getItem('rune-rush-best-v1')||'null');$('best').textContent=b?'최고 기록 · '+b.kills+' 처치 · Lv.'+b.level:'최고 기록에 도전하세요';}catch{}}
function end(win){if(mode==='end')return;setMode('end');const r=run;let best;try{best=JSON.parse(localStorage.getItem('rune-rush-best-v1')||'null');if(!best||r.kills>best.kills)localStorage.setItem('rune-rush-best-v1',JSON.stringify({kills:r.kills,level:r.level}));}catch{}
$('endBadge').textContent=win?'VICTORY':'RUN COMPLETE';$('endTitle').textContent=win?'수호자를 쓰러뜨렸다!':'전투 종료';$('endSubtitle').textContent=win?'룬의 힘이 초원을 되찾았습니다.':'다른 빌드로 다시 도전해 보세요.';$('endStats').innerHTML='<div><b>'+fmt(r.time)+'</b>생존 시간</div><div><b>'+r.kills+'</b>처치 수</div><div><b>Lv. '+r.level+'</b>최종 레벨</div><div><b>'+r.loot+'</b>장비 획득</div>';$('endBuild').textContent=Object.keys(r.upgrades).length?'이번 빌드 · '+UPGRADES.filter(u=>r.upgrades[u.id]).map(u=>u.name+' '+r.upgrades[u.id]).join(' · '):'다음에는 레벨업 능력을 선택해 보세요.';}
function pause(){if(mode==='playing')setMode('pause');else if(mode==='pause')setMode('playing');}
$('startBtn').onclick=start;$('pauseBtn').onclick=pause;$('resumeBtn').onclick=pause;$('quitBtn').onclick=start;$('restartBtn').onclick=start;$('homeBtn').onclick=toTitle;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')pause()});
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','e','escape'].includes(k))e.preventDefault();if(k==='escape'){if(!e.repeat)pause();return}if(mode!=='playing')return;keys.add(k);if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)&&run)run.destination=null;if(!e.repeat){if(k===' ')dash();if(k==='e')burst();}});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
const joy=$('joystick');function joyMove(e){let r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),l=Math.hypot(dx,dy),max=Math.max(28,r.width*.33);if(l>max){dx*=max/l;dy*=max/l}joystick.x=dx/max;joystick.y=dy/max;$('stick').style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px))';}
joy.addEventListener('pointerdown',e=>{if(mode!=='playing'||joystick.id!==null)return;joystick.id=e.pointerId;if(run)run.destination=null;joy.setPointerCapture(e.pointerId);joyMove(e);e.preventDefault()});
joy.addEventListener('pointermove',e=>{if(e.pointerId===joystick.id)joyMove(e)});
joy.addEventListener('pointerup',e=>{if(e.pointerId===joystick.id)resetStick()});joy.addEventListener('pointercancel',resetStick);joy.addEventListener('lostpointercapture',resetStick);
$('dashBtn').addEventListener('pointerdown',e=>{e.preventDefault();dash()});$('burstBtn').addEventListener('pointerdown',e=>{e.preventDefault();burst()});
$('dashBtn').addEventListener('click',()=>dash());$('burstBtn').addEventListener('click',()=>burst());
function setDestinationFromScreen(clientX,clientY){
 if(mode!=='playing'||!run)return;
 let rect=canvas.getBoundingClientRect(),p=run.p;
 run.destination={x:clamp(p.x+(clientX-rect.left-rect.width/2)/scale,-HALF+20,HALF-20),y:clamp(p.y+(clientY-rect.top-rect.height/2)/scale,-HALF+20,HALF-20)};
}
canvas.addEventListener('pointerdown',e=>{if(mode!=='playing'||fieldPointer!==null||e.button!==0)return;fieldPointer=e.pointerId;canvas.setPointerCapture(e.pointerId);setDestinationFromScreen(e.clientX,e.clientY);e.preventDefault()});
canvas.addEventListener('pointermove',e=>{if(e.pointerId===fieldPointer)setDestinationFromScreen(e.clientX,e.clientY)});
function releaseFieldPointer(e){if(e.pointerId===fieldPointer)fieldPointer=null}
canvas.addEventListener('pointerup',releaseFieldPointer);canvas.addEventListener('pointercancel',releaseFieldPointer);canvas.addEventListener('lostpointercapture',releaseFieldPointer);
function input(){let x=joystick.x,y=joystick.y;x+=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);y+=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);let l=Math.hypot(x,y);if(l>.07){if(run)run.destination=null;if(l>1){x/=l;y/=l}return {x,y}}if(run?.destination){let dx=run.destination.x-run.p.x,dy=run.destination.y-run.p.y,n=Math.hypot(dx,dy);if(n>4)return {x:dx/n,y:dy/n};}return {x:0,y:0}}
function effect(kind,x,y,life,opts={}){run.effects.push({kind,x,y,life,max:life,...opts});}
function float(x,y,text,color='#fff3bd'){run.texts.push({x,y,text,color,t:.85,max:.85});}
function dash(){if(mode!=='playing'||!run||run.p.dashCd>0)return;const p=run.p,i=input(),l=Math.hypot(i.x,i.y);if(l>.1){p.lastX=i.x/l;p.lastY=i.y/l}run.destination=null;p.dashCd=p.dashMax;p.dashTime=.22;p.inv=.47;p.dodgeTime=DODGE_MOTION;p.dodgeX=p.lastX;p.dodgeY=p.lastY;p.ghostCd=0;p.slashTime=0;p.guardTime=0;p.pendingStrike=null;run.effects=run.effects.filter(e=>e.kind!=='slash');effect('ring',p.x,p.y,.35,{radius:70,color:'#91f0ff'});for(const e of run.enemies)if(!e.dead&&dist(p,e)<80)hit(e,36,false)}
function burst(){if(mode!=='playing'||!run||run.p.burstCd>0)return;const p=run.p;p.burstCd=p.burstMax;shake=9;effect('blast',p.x,p.y,.55,{radius:p.burstRange,color:'#c4a3ff'});for(const e of run.enemies)if(!e.dead&&dist(p,e)<p.burstRange+e.size/3)hit(e,p.burstDamage,true);message('룬 폭발!')}
const TYPES={slime:{hp:41,spd:76,size:48,damage:10,xp:3},goblin:{hp:66,spd:96,size:53,damage:13,xp:4},wolf:{hp:48,spd:139,size:52,damage:12,xp:4},boss:{hp:1500,spd:105,size:132,damage:32,xp:32}};
function spawnEnemy(kind,elite=false,forceDistance){if(!run||(kind!=='boss'&&run.enemies.length>110))return;const p=run.p,ang=rand(0,TAU),radius=forceDistance??Math.min(Math.max(vw,vh)/scale*.58,440)+rand(15,90);let x=clamp(p.x+Math.cos(ang)*radius,-HALF+30,HALF-30),y=clamp(p.y+Math.sin(ang)*radius,-HALF+30,HALF-30);if(Math.hypot(x-p.x,y-p.y)<145){x=clamp(p.x-Math.cos(ang)*radius,-HALF+30,HALF-30);y=clamp(p.y-Math.sin(ang)*radius,-HALF+30,HALF-30);}
const t=TYPES[kind],difficulty=1+run.time/210,hp=Math.round(t.hp*(kind==='boss'?1:difficulty)*(elite?3.7:1));run.enemies.push({id:run.nextId++,x,y,kind,elite,hp,maxHp:hp,speed:t.spd*(elite?.92:1),size:t.size*(elite?1.34:1),damage:t.damage*(elite?1.5:1),xp:t.xp*(elite?3:1),face:1,attackCd:rand(.3,.9),hit:0,dead:false,boss:kind==='boss',special:1.5,wind:0,pattern:0,enraged:false,attackX:0,attackY:0,attackRadius:0});
}
function hit(e,dmg,bonus=false){if(e.dead)return;e.hp-=dmg;e.hit=.16;float(e.x,e.y-e.size*.62,Math.round(dmg),bonus?'#d8b6ff':'#fff2b1');if(e.hp<=0){e.dead=true;run.kills++;let p=run.p;run.gold+=Math.round((e.elite?18:e.boss?100:2)*p.goldBonus);if(p.leech)p.hp=Math.min(p.maxHp,p.hp+p.leech);run.gems.push({x:e.x,y:e.y,kind:'xp',value:e.xp,t:0});effect('death',e.x,e.y,.35,{radius:e.size/2,color:e.elite?'#ffd582':'#adf1d0'});if(e.elite||Math.random()<.038)run.gems.push({x:e.x+rand(-18,18),y:e.y+rand(-18,18),kind:'gear',value:1,t:0,tier:Math.random()<.26?'gold':'purple'});if(e.boss){run.bossDead=true;effect('blast',e.x,e.y,.75,{radius:185,color:'#ffd67b'});message('수호자 격파!');}}}
function attackTargets(p){return run.enemies.filter(e=>!e.dead&&dist(p,e)<p.range+e.size*.2).sort((a,b)=>dist(p,a)-dist(p,b));}
function automaticAttack(){
 const p=run.p;if(p.dodgeTime>0||p.pendingStrike)return;
 const near=attackTargets(p);if(!near.length){p.attackCd=.10;return;}
 p.attackCd=p.interval;const first=near[0],ang=Math.atan2(first.y-p.y,first.x-p.x);
 p.face=Math.cos(ang)<0?-1:1;p.slashKind=p.nextSlash;p.nextSlash=1-p.nextSlash;
 p.slashDuration=Math.min(SLASH_MOTION,p.interval*.94);p.slashTime=p.slashDuration;p.slashAngle=ang;p.guardTime=p.slashDuration+.45;
 p.pendingStrike={remaining:p.slashDuration*.40};
 effect('slash',p.x,p.y,p.slashDuration,{face:p.face,up:p.slashKind===1,radius:p.range,color:'#ffda7b'});
}
function advanceStrike(dt){
 const p=run.p;if(!p.pendingStrike)return;p.pendingStrike.remaining-=dt;
 if(p.pendingStrike.remaining>0)return;p.pendingStrike=null;if(p.dodgeTime>0)return;
 const near=attackTargets(p);if(!near.length)return;const first=near[0];
 for(const e of near.slice(0,p.targets)){const critical=Math.random()<p.crit;hit(e,p.damage*(critical?2:1),critical);effect('impact',e.x,e.y-e.size*.45,.13,{radius:18,color:'#fff2b1'});if(p.flame){effect('blast',e.x,e.y,.25,{radius:44+8*p.flame,color:'#ffa55d'});for(const other of run.enemies)if(!other.dead&&other.id!==e.id&&dist(e,other)<44+p.flame*8)hit(other,8*p.flame,true);}}
if(p.lightning){let from=first;let seen=new Set([first.id]);for(let i=0;i<p.lightning+1;i++){const e=run.enemies.filter(e=>!e.dead&&!seen.has(e.id)&&dist(from,e)<145).sort((a,b)=>dist(from,a)-dist(from,b))[0];if(!e)break;seen.add(e.id);effect('bolt',from.x,from.y,.21,{x2:e.x,y2:e.y,color:'#baaaff'});hit(e,p.damage*.42+7*p.lightning,true);from=e;}}}
function openUpgrade(){const r=run;if(mode!=='playing')return;r.xp-=r.nextXP;r.level++;r.nextXP=Math.round(7+r.level*3.4+r.level*r.level*.22);r.p.hp=Math.min(r.p.maxHp,r.p.hp+9);const pool=UPGRADES.filter(u=>(r.upgrades[u.id]||0)<u.max);if(!pool.length){r.p.damage+=5;return;}const choices=[];while(choices.length<3&&pool.length){let u=pool.splice(Math.floor(Math.random()*pool.length),1)[0];choices.push(u)}r.choice=choices;const area=$('options');area.replaceChildren();for(const u of choices){const b=document.createElement('button');b.className='choice';b.innerHTML='<span class="choiceIcon" style="color:'+u.color+'">'+u.icon+'</span><span><strong>'+u.name+'</strong><span class="desc">'+u.desc+'</span></span><span class="rank">Lv. '+((r.upgrades[u.id]||0)+1)+'</span>';b.onclick=()=>choose(u.id);area.append(b)}setMode('upgrade');syncHUD();}
function choose(id){if(mode!=='upgrade')return;let u=run.choice.find(x=>x.id===id);if(!u)return;run.upgrades[u.id]=(run.upgrades[u.id]||0)+1;u.apply(run.p);run.choice=[];setMode('playing');syncHUD();message(u.name+' 획득!');}
function getLoot(g){const p=run.p;if(g.kind==='xp'){run.xp+=g.value;return;}run.loot++;if(g.tier==='gold'){p.damage+=12;p.maxHp+=12;p.hp=Math.min(p.maxHp,p.hp+22);message('전설 룬의 검 · 공격력 +12');effect('ring',p.x,p.y,.5,{radius:80,color:'#ffd475'});}else{p.damage+=5;p.hp=Math.min(p.maxHp,p.hp+12);message('희귀 룬 장비 · 공격력 +5');effect('ring',p.x,p.y,.4,{radius:65,color:'#c3a1ff'});}}
function tick(dt){
 let r=run,p=r.p;r.time+=dt;r.currentWave=Math.min(6,Math.floor(r.time/WAVE_SECONDS)+1);shake=Math.max(0,shake-dt*38);
 p.slashTime=Math.max(0,p.slashTime-dt);p.guardTime=Math.max(0,p.guardTime-dt);p.dodgeTime=Math.max(0,p.dodgeTime-dt);p.ghostCd-=dt;if(p.dashTime>0&&p.ghostCd<=0){p.ghostCd=.045;effect('ghost',p.x,p.y,.2,{pose:heroPose(p),face:p.face,color:'#91f0ff'});}p.attackCd-=dt;p.dashCd=Math.max(0,p.dashCd-dt);p.burstCd=Math.max(0,p.burstCd-dt);p.inv=Math.max(0,p.inv-dt);p.dashTime=Math.max(0,p.dashTime-dt);let i=input(),l=Math.hypot(i.x,i.y);
 if(l>.08){p.lastX=i.x/l;p.lastY=i.y/l;if(Math.abs(i.x)>.1)p.face=i.x<0?-1:1}
 let vx=p.dashTime>0?p.dodgeX*730:i.x*p.speed,vy=p.dashTime>0?p.dodgeY*730:i.y*p.speed;
 if(r.destination&&p.dashTime<=0&&dist(p,r.destination)<=p.speed*dt+4){p.x=r.destination.x;p.y=r.destination.y;r.destination=null;}else{p.x=clamp(p.x+vx*dt,-HALF+20,HALF-20);p.y=clamp(p.y+vy*dt,-HALF+20,HALF-20);}
 advanceStrike(dt);if(p.attackCd<=0)automaticAttack();
 if(p.orbit){p.orbitCd-=dt;if(p.orbitCd<=0){p.orbitCd=.60;for(const e of r.enemies)if(!e.dead&&dist(p,e)<70+p.orbit*10)hit(e,9*p.orbit,true)}}
 r.spawn-=dt;if(r.spawn<=0&&!r.bossDead){const t=r.time;const n=t<15?1:t<40?2:t<75?3:4;r.spawn=Math.max(.62,1.55-t/135);for(let k=0;k<n;k++){let pick=Math.random(),kind=t<15?'slime':pick<.38?'slime':pick<.75?'goblin':'wolf';spawnEnemy(kind);}}
 if(r.time>=r.eliteAt&&!r.bossSpawned){r.eliteAt+=30;spawnEnemy('goblin',true,225);message('정예 몬스터 등장! 장비를 노리세요.');}
 if(r.time>=BOSS_AT-10&&!r.bossWarning){r.bossWarning=true;message('경고! 10초 후 수호자가 등장합니다.');}
 if(r.time>=BOSS_AT&&!r.bossSpawned){r.bossSpawned=true;spawnEnemy('boss',false,255);for(let k=0;k<3;k++)spawnEnemy('wolf',false,200+k*18);shake=11;message('위험! 룬 수호자 엔트 등장!');}
 const active=r.enemies.filter(e=>!e.dead);
 for(let j=0;j<active.length;j++){const e=active[j];e.hit=Math.max(0,e.hit-dt);e.attackCd-=dt;let dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;const reach=e.size*.22+18;e.face=dx<0?-1:1;
 if(e.boss){
   if(!e.enraged&&(e.hp<=e.maxHp*.45||r.time>=BOSS_AT+45)){e.enraged=true;e.speed=150;e.damage=40;shake=10;for(let k=0;k<3;k++)spawnEnemy('wolf',false,185+k*20);message('광폭화! 공격이 더 빨라집니다.');}
   if(e.wind>0){e.wind-=dt;if(e.wind<=0){const impact={x:e.attackX,y:e.attackY};effect('blast',impact.x,impact.y,.5,{radius:e.attackRadius,color:'#ff6959'});shake=9;if(dist(p,impact)<e.attackRadius&&p.inv<=0){p.hp-=e.damage;p.inv=.9;float(p.x,p.y-35,'-'+e.damage,'#ff897b');}e.special=e.enraged?1.8:3.1;}}
   else{e.special-=dt;if(e.special<=0&&d<340){const targeted=e.pattern++%2===0;e.attackX=targeted?p.x:e.x;e.attackY=targeted?p.y:e.y;e.attackRadius=targeted?(e.enraged?108:94):(e.enraged?160:140);e.wind=e.enraged?.78:1.05;effect('warning',e.attackX,e.attackY,e.wind,{radius:e.attackRadius,color:'#ff745f'});}}
 }
 if(d>reach&&e.wind<=0){let dxn=dx/d,dyn=dy/d;let sepX=0,sepY=0;for(let k=Math.max(0,j-18);k<Math.min(active.length,j+19);k++){let o=active[k];if(o===e)continue;let sx=e.x-o.x,sy=e.y-o.y,sd=Math.hypot(sx,sy);if(sd>0&&sd<27){sepX+=sx/sd*.38;sepY+=sy/sd*.38;}}
 e.x=clamp(e.x+(dxn+sepX)*e.speed*dt,-HALF,HALF);e.y=clamp(e.y+(dyn+sepY)*e.speed*dt,-HALF,HALF);}
 if(d<reach+2&&e.attackCd<=0&&e.wind<=0){e.attackCd=e.boss?(e.enraged?1.0:1.4):1.25;if(p.inv<=0){let damage=Math.round(e.damage);p.hp-=damage;p.inv=.55;shake=5;float(p.x,p.y-45,'-'+damage,'#ff897b');effect('ring',p.x,p.y,.22,{radius:32,color:'#ff6658'});}}
 }
 for(const g of r.gems){g.t+=dt;if(g.used)continue;let d=dist(p,g);let pull=g.kind==='gear'?p.magnet+22:p.magnet;if(d<pull){let speed=260+(pull-d)*3;if(d<17){g.used=true;getLoot(g)}else{g.x+=(p.x-g.x)/d*Math.min(speed*dt,d);g.y+=(p.y-g.y)/d*Math.min(speed*dt,d)}}}
 r.gems=r.gems.filter(g=>!g.used&&(g.kind==='gear'||g.t<70));r.enemies=r.enemies.filter(e=>!e.dead);r.effects=r.effects.filter(e=>(e.life-=dt)>0);r.texts=r.texts.filter(t=>{t.y-=dt*30;return(t.t-=dt)>0});
 if(p.hp<=0){p.hp=0;syncHUD();end(false);return}if(r.bossDead){syncHUD();end(true);return}if(r.time>=RUN_LIMIT){end(false);return}if(r.xp>=r.nextXP){openUpgrade();}
}
let lastHud='',lastBuild='';function syncHUD(){if(!run)return;const r=run,p=r.p;const time=fmt((r.bossSpawned?RUN_LIMIT:BOSS_AT)-r.time),boss=r.enemies.find(e=>e.boss);$('game').classList.toggle('danger',p.hp/p.maxHp<.3||!!boss?.enraged);$('game').classList.toggle('boss-active',!!boss);$('timer').classList.toggle('urgent',r.bossSpawned||r.time>=BOSS_AT-10);$('lv').textContent='Lv. '+r.level;$('hpFill').style.width=(p.hp/p.maxHp*100)+'%';$('hpText').textContent=Math.ceil(Math.max(0,p.hp))+' / '+p.maxHp;$('xpFill').style.width=clamp(r.xp/r.nextXP*100,0,100)+'%';$('timer').textContent=time;$('timer').previousElementSibling.textContent=r.bossSpawned?'남은 시간':'보스까지';$('wave').textContent='웨이브 '+r.currentWave+' / 6';$('kills').textContent=r.kills;$('gold').textContent=r.gold;$('dps').textContent='공격력 '+Math.round(p.damage);$('dashCd').textContent=p.dashCd>0?p.dashCd.toFixed(1)+'초':'준비';$('burstCd').textContent=p.burstCd>0?p.burstCd.toFixed(1)+'초':'준비';$('dashBtn').classList.toggle('cooldown',p.dashCd>0);$('burstBtn').classList.toggle('cooldown',p.burstCd>0);show('bossbar',!!boss);if(boss){$('bossName').textContent=boss.enraged?'광폭화 · 룬 수호자 엔트':'룬 수호자 엔트';$('bossFill').style.width=boss.hp/boss.maxHp*100+'%';$('bossHpText').textContent=Math.round(boss.hp)+' / '+boss.maxHp;}
 const sig=JSON.stringify(r.upgrades);if(sig!==lastBuild){lastBuild=sig;$('buildbar').innerHTML=UPGRADES.filter(u=>r.upgrades[u.id]).map(u=>'<span class="buff" style="color:'+u.color+'"><span class="buffIcon">'+u.icon+'</span><span class="buffName"> '+u.name+'</span><span class="buffRank"> '+r.upgrades[u.id]+'</span></span>').join('');}}
// Ten individually illustrated frames, each aligned to the ground contact.
const MOTION_CELLS=[
 [0,0,380,470,188,426],[380,0,356,470,194,426],
 [736,0,304,470,154,426],[1040,0,360,470,164,426],
 [1400,0,374,470,188,426],
 [0,470,380,417,184,368],[380,470,356,417,184,368],
 [736,470,304,417,150,368],[1040,470,360,417,184,368],
 [1400,470,374,417,170,368]
];
// Dedicated down/up combo art. The previous atlas is still used for the approved roll.
const SLASH_UNIT=355;
const SLASH_CELLS=[
 [0,0,345,456,206,437],[345,0,363,456,195,437],
 [708,0,364,456,166,437],[1072,0,332,456,158,437],
 [1404,0,370,456,186,437],
 [0,456,345,431,190,421],[345,456,364,431,183,421],
 [709,456,349,431,173,421],[1058,456,340,431,160,421],
 [1398,456,376,431,204,421]
];
function heroPose(p){
 if(p.dodgeTime>0){const t=clamp(1-p.dodgeTime/DODGE_MOTION,0,1);return {frame:t<.13?5:t<.33?6:t<.57?7:t<.80?8:9,face:Math.abs(p.dodgeX)>.12?Math.sign(p.dodgeX):p.face};}
 if(p.slashTime>0){const t=clamp(1-p.slashTime/(p.slashDuration||SLASH_MOTION),0,1),dir=Math.cos(p.slashAngle),frame=t<.18?0:t<.37?1:t<.59?2:t<.83?3:4;return {set:'attack',frame:p.slashKind*5+frame,face:Math.abs(dir)>.1?Math.sign(dir):p.face};}
 if(p.guardTime>0){return {set:'attack',frame:p.slashKind===1?9:4,face:p.face};}
 return {frame:0,face:p.face};
}
function sprite(name,x,y,height,face=1,alpha=1,pose=null){
 if(name==='hero'&&pose){let attack=pose.set==='attack',atlas=images[attack?'hero-slash':'hero-motion'],cells=attack?SLASH_CELLS:MOTION_CELLS,index=pose.frame,unit=attack?SLASH_UNIT:355;
 if(attack&&(!atlas?.complete||!atlas.naturalWidth)){attack=false;atlas=images['hero-motion'];cells=MOTION_CELLS;index=pose.frame<5?pose.frame:4-(pose.frame-5);unit=355;}
 if(atlas?.complete&&atlas.naturalWidth){const [sx,sy,sw,sh,ax,ay]=cells[index],k=height/unit;ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.scale(pose.face,1);ctx.drawImage(atlas,sx,sy,sw,sh,-ax*k,-ay*k,sw*k,sh*k);ctx.restore();return;}}
 const im=images[name];if(!im?.complete||!im.naturalWidth){ctx.fillStyle=name==='hero'?'#f6d798':'#91b36a';ctx.beginPath();ctx.arc(x,y-height*.35,height*.35,0,TAU);ctx.fill();return;}const width=height*im.naturalWidth/im.naturalHeight;ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.scale(face,1);ctx.drawImage(im,-width/2,-height,width,height);ctx.restore();
}
function shadow(x,y,w,h){ctx.fillStyle='rgba(17,27,15,.38)';ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,TAU);ctx.fill()}
function bar(x,y,w,ratio,color){ctx.fillStyle='#20241c';ctx.fillRect(x-w/2,y,w,5);ctx.fillStyle=color;ctx.fillRect(x-w/2+1,y+1,(w-2)*clamp(ratio,0,1),3)}
function draw(){
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#526f32';ctx.fillRect(0,0,vw,vh);let p=run?.p??{x:0,y:0};let sx=shake>0?rand(-shake,shake):0,sy=shake>0?rand(-shake,shake):0;ctx.save();ctx.translate(vw/2+sx,vh/2+sy);ctx.scale(scale,scale);ctx.translate(-p.x,-p.y);
 let w=vw/scale,h=vh/scale,im=images.meadow,tx=430,ty=645;
 if(im.complete&&im.naturalWidth){for(let iy=Math.floor((p.y-h/2-20)/ty);iy<=Math.ceil((p.y+h/2+20)/ty);iy++){for(let ix=Math.floor((p.x-w/2-20)/tx);ix<=Math.ceil((p.x+w/2+20)/tx);ix++){ctx.save();ctx.translate(ix*tx,iy*ty);if(ix%2!==0){ctx.translate(tx,0);ctx.scale(-1,1)}if(iy%2!==0){ctx.translate(0,ty);ctx.scale(1,-1)}ctx.drawImage(im,0,0,tx+.6,ty+.6);ctx.restore();}}ctx.fillStyle='rgba(27,41,20,.16)';ctx.fillRect(p.x-w/2-15,p.y-h/2-15,w+30,h+30);}
 ctx.strokeStyle='#b6ba7750';ctx.lineWidth=9;ctx.strokeRect(-HALF,-HALF,WORLD,WORLD);
 for(const o of decorate)if(Math.abs(o.x-p.x)<w/2+100&&Math.abs(o.y-p.y)<h/2+120){shadow(o.x,o.y,o.size*.23,5);sprite(o.k,o.x,o.y,o.size,1,.91);}
 if(run){
   const r=run;
   if(r.destination&&mode==='playing'){
     const d=r.destination,pulse=.6+.4*Math.sin(r.time*7);ctx.save();ctx.strokeStyle='#b7f7e0';ctx.lineWidth=2.5;ctx.globalAlpha=.65+pulse*.25;ctx.setLineDash([5,7]);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(d.x,d.y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='rgba(104,255,214,.18)';ctx.beginPath();ctx.ellipse(d.x,d.y,14+3*pulse,9+2*pulse,0,0,TAU);ctx.fill();ctx.stroke();ctx.restore();
   }
   for(const g of r.gems){if(Math.abs(g.x-p.x)>w/2+25||Math.abs(g.y-p.y)>h/2+25)continue;ctx.save();ctx.translate(g.x,g.y);let bob=Math.sin(g.t*5)*2.5;ctx.translate(0,bob);if(g.kind==='xp'){ctx.fillStyle='#4bdaff';ctx.shadowColor='#4addff';ctx.shadowBlur=11;ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,0);ctx.lineTo(0,7);ctx.lineTo(-5,0);ctx.closePath();ctx.fill();ctx.fillStyle='#c3f7ff';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(3,0);ctx.lineTo(0,5);ctx.closePath();ctx.fill();}else{const col=g.tier==='gold'?'#ffd178':'#bb8cff';let grad=ctx.createLinearGradient(0,0,0,-85);grad.addColorStop(0,col+'bb');grad.addColorStop(1,col+'00');ctx.fillStyle=grad;ctx.fillRect(-4,-85,8,85);ctx.fillStyle=col;ctx.shadowColor=col;ctx.shadowBlur=15;ctx.fillRect(-7,-7,14,14);ctx.strokeStyle='#fff5c2';ctx.strokeRect(-7,-7,14,14);}ctx.restore();}
   for(const fx of r.effects)if(fx.kind==='ghost'){const f=fx.life/fx.max;ctx.save();ctx.strokeStyle='#a6f2ff';ctx.globalAlpha=f*.35;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(fx.x,fx.y,19+10*(1-f),7,0,0,TAU);ctx.stroke();ctx.restore();}
   const actors=r.enemies.map(e=>({...e,isHero:false})).concat([{...p,size:82,isHero:true}]).sort((a,b)=>a.y-b.y);
   for(const e of actors){if(!e.isHero&&(Math.abs(e.x-p.x)>w/2+150||Math.abs(e.y-p.y)>h/2+180))continue;let y=e.y,move=e.isHero?Math.hypot(input().x,input().y)>.05:true,bob=mode==='playing'&&move&&(!e.isHero||(!p.dodgeTime&&!p.slashTime))?Math.sin(r.time*(e.isHero?17:9)+e.x*.05)*2.6:0;shadow(e.x,y,e.size*.24,e.size*.09);if(e.elite){ctx.strokeStyle='#ffd779';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(e.x,y,e.size*.28,e.size*.11,0,0,TAU);ctx.stroke();}if(e.enraged){ctx.strokeStyle='#ff713d';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(e.x,y,e.size*.35,e.size*.14,0,0,TAU);ctx.stroke();}
   let alpha=e.isHero&&p.inv>0&&p.dodgeTime<=0&&Math.sin(r.time*36)>.3?.55:1;sprite(e.isHero?'hero':e.kind,e.x,y+bob,e.size,e.face,alpha,e.isHero?heroPose(p):null);if(!e.isHero&&(e.hp<e.maxHp||e.elite||e.boss))bar(e.x,y-e.size-7,e.size*.83,e.hp/e.maxHp,e.boss?'#ef6858':e.elite?'#ffd16e':'#ff8270');if(e.isHero){ctx.strokeStyle='#f6d594a0';ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(p.x,p.y+3,23,8,0,0,TAU);ctx.stroke();}}
   if(p.orbit){for(let i=0;i<p.orbit;i++){let a=r.time*3.1+i*TAU/p.orbit,x=p.x+Math.cos(a)*(62+p.orbit*3),y=p.y+Math.sin(a)*(62+p.orbit*3);ctx.save();ctx.shadowColor='#72f6e3';ctx.shadowBlur=13;ctx.fillStyle='#a4ffe9';ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x+6,y);ctx.lineTo(x,y+8);ctx.lineTo(x-6,y);ctx.closePath();ctx.fill();ctx.restore();}}
   for(const e of r.effects){if(e.kind==='ghost')continue;let f=e.life/e.max;ctx.save();ctx.globalAlpha=Math.min(1,f*1.4);ctx.strokeStyle=e.color;ctx.fillStyle=e.color;ctx.lineCap='round';if(e.kind==='slash'){
 const t=clamp(1-p.slashTime/p.slashDuration,0,1);if((!images['hero-slash']?.complete||!images['hero-slash'].naturalWidth)&&p.slashTime>0&&t>=.27&&t<=.86){const q=clamp((t-.27)/.40,0,1),end=e.up?1.22-q*2.64:-1.42+q*2.64,start=e.up?Math.min(1.28,end+.98):Math.max(-1.48,end-.98),radius=Math.min(64,e.radius*.52);ctx.translate(p.x+(e.face||1)*8,p.y-41);ctx.scale(e.face||1,1);ctx.globalAlpha=Math.min(.85,(1-t)*2.8);ctx.shadowColor=e.color;ctx.shadowBlur=10;ctx.lineWidth=5*(1-q)+2;ctx.beginPath();ctx.ellipse(0,0,radius,radius*.95,0,start,end,e.up);ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle='#fff8c6';ctx.lineWidth=1.8;ctx.beginPath();ctx.ellipse(0,0,radius,radius*.95,0,start,end,e.up);ctx.stroke();}
 }else if(e.kind==='impact'){const r=e.radius*(1.15-f*.55);ctx.lineWidth=2.5*f+1;ctx.beginPath();for(let k=0;k<5;k++){const a=k*TAU/5;ctx.moveTo(e.x+Math.cos(a)*r*.25,e.y+Math.sin(a)*r*.25);ctx.lineTo(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r);}ctx.stroke();}else if(e.kind==='bolt'){ctx.shadowColor=e.color;ctx.shadowBlur=12;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(e.x,e.y-18);let dx=e.x2-e.x,dy=e.y2-e.y;for(let j=1;j<=5;j++){let k=j/5;ctx.lineTo(e.x+dx*k+(j!==5?Math.sin(j*24)*8:0),e.y+dy*k-18);}ctx.stroke();}else if(e.kind==='warning'){ctx.globalAlpha=.5+.35*Math.sin(f*20);ctx.strokeStyle='#ff7964';ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.x,e.y,e.radius,0,TAU);ctx.stroke();ctx.fillStyle='#ff391133';ctx.fill();ctx.globalAlpha=.38;ctx.beginPath();ctx.arc(e.x,e.y,e.radius*(1-f),0,TAU);ctx.fillStyle='#ff634a';ctx.fill();}else{ctx.shadowColor=e.color;ctx.shadowBlur=12;let radius=e.radius*(.35+.65*(1-f));ctx.lineWidth=e.kind==='blast'?12*f+2:4*f+1;ctx.beginPath();ctx.arc(e.x,e.y,radius,0,TAU);ctx.stroke();if(e.kind==='blast'){ctx.globalAlpha=f*.17;ctx.fill();}}ctx.restore();}
   ctx.font='bold 15px system-ui';ctx.textAlign='center';for(const t of r.texts){ctx.globalAlpha=Math.min(1,t.t*3);ctx.lineWidth=3;ctx.strokeStyle='#152015';ctx.strokeText(t.text,t.x,t.y);ctx.fillStyle=t.color;ctx.fillText(t.text,t.x,t.y);}ctx.globalAlpha=1;
 }else{sprite('slime',-105,55,83,1,.85);sprite('goblin',111,-40,90,-1,.85)}
 ctx.restore();
}
function frame(now){let elapsed=Math.min(.4,Math.max(0,(now-last)/1000));last=now;if(mode==='playing'){while(elapsed>0&&mode==='playing'){const dt=Math.min(.035,elapsed);tick(dt);elapsed-=dt;}syncHUD();}draw();if(toastUntil&&now>=toastUntil){$('toast').style.opacity=0;toastUntil=0}requestAnimationFrame(frame);}
showBest();setMode('title');requestAnimationFrame(frame);
