'use strict';
const $=id=>document.getElementById(id),TAU=Math.PI*2,clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),rand=(a,b)=>a+Math.random()*(b-a),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const canvas=$('arena'),ctx=canvas.getContext('2d',{alpha:false});
const images={};for(const name of ['hero','hero-motion','hero-slash','hero-walk','slime','goblin','wolf','boss','rock','pine','flowers','mushroom','meadow','forest','ruins','sanctum','weapon-0','weapon-1','weapon-2','weapon-3']){const img=new Image;img.src='art/'+name+'.webp'+(name==='hero-slash'||name==='hero-walk'?'?v=12':'');images[name]=img;}
let vw=420,vh=740,scale=1,dpr=1,mode='title',last=performance.now(),toastUntil=0,run=null,keys=new Set(),joystick={x:0,y:0,id:null},shake=0,fieldPointer=null,thunderAim=null;
const WORLD=1950,HALF=WORLD/2,BOSS_AT=90,RUN_LIMIT=180,WAVE_SECONDS=30,SLASH_MOTION=.23,SLASH_HIT_PHASE=.24,DODGE_MOTION=.36;
const REGIONS=[
 {name:'푸른 초원',art:'meadow',base:'#627a3b',shade:'rgba(27,41,20,.13)'},
 {name:'깊은 숲',art:'forest',base:'#294c38',shade:'rgba(7,31,23,.14)'},
 {name:'고대 유적',art:'ruins',base:'#5c6556',shade:'rgba(19,26,23,.12)'},
 {name:'룬의 성역',art:'sanctum',base:'#343150',shade:'rgba(18,8,38,.08)'}
];
const SKILLS={
 spin:{name:'회전 검기',cd:5,base:70,scale:1.45,range:158,color:'#ffdc83'},
 wave:{name:'검기 파동',cd:4,base:60,scale:1.30,range:245,color:'#89f5ed'},
 thunder:{name:'천뢰 낙검',cd:10,base:145,scale:2.0,range:122,color:'#d9b2ff'}
};
const WEAPONS=[
 {id:0,name:'철검',rarity:'기본',color:'#f1d49c',attack:0,speed:1,crit:0,range:0},
 {id:1,name:'서리결 검',color:'#8cf6ff',attack:7,speed:.94,crit:.02,range:22},
 {id:2,name:'천뢰 검',color:'#d9b2ff',attack:6,speed:.83,crit:.07,range:7},
 {id:3,name:'홍염 대검',color:'#ffad6a',attack:15,speed:1.06,crit:.04,range:12}
];
function newSkills(){return Object.fromEntries(Object.keys(SKILLS).map(k=>[k,{cd:0,power:1,cdMult:1,rangeMult:1}]));}
function effectiveDamage(p){return p.damage+p.weapon.attack;}
function effectiveInterval(p){return Math.max(.10,p.interval*p.weapon.speed);}
function effectiveRange(p){return p.range+p.weapon.range;}
function effectiveCrit(p){return Math.min(.90,p.crit+p.weapon.crit);}
function skillInfo(p,id){const d=SKILLS[id],v=p.skills[id];return {damage:Math.round((d.base+effectiveDamage(p)*d.scale)*v.power),cd:Math.max(1,d.cd*v.cdMult),range:(d.range+p.weapon.range*.35)*v.rangeMult,color:d.color};}
function skillPowerUpgrade(key,name,icon,color){return {id:key+'Power',name,icon,color,max:3,skill:true,desc:SKILLS[key].name+' 피해 +25%, 범위 +8%.',apply:p=>{p.skills[key].power+=.25;p.skills[key].rangeMult+=.08}};}
function skillCooldownUpgrade(key,name,icon,color){return {id:key+'Cd',name,icon,color,max:3,skill:true,desc:SKILLS[key].name+' 재사용 대기 15% 감소.',apply:p=>{p.skills[key].cdMult*=.85;p.skills[key].cd=Math.min(p.skills[key].cd,skillInfo(p,key).cd)}};}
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
 {id:'quick',name:'바람 걸음',icon:'»',color:'#a8ddf7',max:3,skill:true,desc:'이동 속도 +16%, 경공 재사용 대기 감소.',apply:p=>{p.speed*=1.16;p.dashMax=Math.max(1.5,p.dashMax-.5)}},
 skillPowerUpgrade('spin','회전 검기 · 파쇄','◉','#ffdb83'),
 skillCooldownUpgrade('spin','회전 검기 · 질주','◉','#ffdb83'),
 skillPowerUpgrade('wave','검기 파동 · 증폭','≋','#89f5ed'),
 skillCooldownUpgrade('wave','검기 파동 · 연발','≋','#89f5ed'),
 skillPowerUpgrade('thunder','천뢰 낙검 · 뇌신','ϟ','#d9b2ff'),
 skillCooldownUpgrade('thunder','천뢰 낙검 · 속전','ϟ','#d9b2ff'),
 {id:'magnet',name:'보물 사냥꾼',icon:'✥',color:'#ffe7a9',max:3,desc:'경험치·장비 획득 반경 +35, 골드 보너스.',apply:p=>{p.magnet+=35;p.goldBonus+=.25}},
 {id:'crit',name:'약점 간파',icon:'✷',color:'#ffc6a2',max:4,desc:'치명타 확률 +12%. 치명타는 두 배 피해.',apply:p=>p.crit+=.12}
];
function createRun(){return {nextId:1,time:0,spawn:0,eliteAt:30,bossWarning:false,bossSpawned:false,bossDead:false,kills:0,gold:0,loot:0,dropCount:0,pendingItem:null,pendingResolveAt:null,combo:0,comboTimer:0,bestCombo:0,region:0,regionTimer:1.8,pendingCasts:[],level:1,xp:0,nextXP:6,upgrades:{},enemies:[],gems:[],effects:[],texts:[],p:{x:0,y:0,hp:120,maxHp:120,speed:232,damage:27,range:120,targets:2,interval:.46,attackCd:.25,dashCd:0,dashMax:2.5,skills:newSkills(),weapon:{...WEAPONS[0]},magnet:52,crit:.1,flame:0,lightning:0,orbit:0,orbitCd:0,leech:0,goldBonus:1,face:1,lastX:0,lastY:-1,inv:0,dashTime:0,slashTime:0,slashDuration:SLASH_MOTION,slashAngle:0,slashKind:0,nextSlash:0,skillPoseTime:0,skillPoseKind:0,guardTime:0,walkPhase:0,moving:false,pendingStrike:null,dodgeTime:0,dodgeX:0,dodgeY:-1,ghostCd:0},choice:[],currentWave:1,destination:null};}
function resize(){const rect=$('game').getBoundingClientRect();vw=Math.max(1,rect.width);vh=Math.max(1,rect.height);dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(vw*dpr);canvas.height=Math.round(vh*dpr);scale=clamp((vw>vh&&vh<600)?Math.min(vw/440,vh/520):vw/440,.66,vw<=vh?2.65:1.32);}
window.addEventListener('resize',resize);resize();
function fmt(t){let n=Math.max(0,Math.ceil(t));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function show(id,ok){$(id).classList.toggle('hidden',!ok);}
function setMode(m){mode=m;show('titleScreen',m==='title');show('upgradeScreen',m==='upgrade');show('pauseScreen',m==='pause');show('endScreen',m==='end');show('hud',m!=='title');show('controls',m==='playing');show('hint',m==='playing');if(m!=='playing'){fieldPointer=null;thunderAim=null;resetStick();keys.clear();if(run)run.destination=null;}show('weaponCard',m==='playing'&&!!run?.pendingItem);show('comboPanel',m==='playing'&&!!run&&run.combo>=2);show('regionBanner',m==='playing'&&!!run&&run.regionTimer>0);}
function message(t){$('toast').textContent=t;$('toast').style.opacity=1;toastUntil=performance.now()+1800;}
function resetStick(){joystick={x:0,y:0,id:null};$('stick').style.transform='translate(-50%,-50%)';}
function start(){run=createRun();shake=0;thunderAim=null;lastBuild='';setMode('playing');for(let i=0;i<5;i++)spawnEnemy('slime',false,180+i*20);syncHUD();message('광역 검기 · 파동 · 천뢰 · 경공');}
function toTitle(){run=null;setMode('title');showBest();}
function showBest(){try{const b=JSON.parse(localStorage.getItem('rune-rush-best-v1')||'null');$('best').textContent=b?'최고 기록 · '+b.kills+' 처치 · Lv.'+b.level:'최고 기록에 도전하세요';}catch{}}
function end(win){if(mode==='end')return;setMode('end');const r=run;let best;try{best=JSON.parse(localStorage.getItem('rune-rush-best-v1')||'null');if(!best||r.kills>best.kills)localStorage.setItem('rune-rush-best-v1',JSON.stringify({kills:r.kills,level:r.level}));}catch{}
$('endBadge').textContent=win?'VICTORY':'RUN COMPLETE';$('endTitle').textContent=win?'수호자를 쓰러뜨렸다!':'전투 종료';$('endSubtitle').textContent=win?'룬의 성역을 되찾았습니다.':'다른 빌드로 다시 도전해 보세요.';$('endStats').innerHTML='<div><b>'+fmt(r.time)+'</b>생존 시간</div><div><b>'+r.kills+'</b>처치 수</div><div><b>Lv. '+r.level+'</b>최종 레벨</div><div><b>'+r.bestCombo+'</b>최고 콤보</div>';$('endBuild').textContent=Object.keys(r.upgrades).length?'이번 빌드 · '+UPGRADES.filter(u=>r.upgrades[u.id]).map(u=>u.name+' '+r.upgrades[u.id]).join(' · '):'다음에는 레벨업 능력을 선택해 보세요.';$('endBuild').textContent+=' · 무기 '+r.p.weapon.name+' · 획득 '+r.loot+'개';}
function pause(){if(mode==='playing')setMode('pause');else if(mode==='pause')setMode('playing');}
$('startBtn').onclick=start;$('pauseBtn').onclick=pause;$('resumeBtn').onclick=pause;$('quitBtn').onclick=start;$('restartBtn').onclick=start;$('homeBtn').onclick=toTitle;
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='playing')pause()});
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','e','1','2','3','escape'].includes(k))e.preventDefault();if(k==='escape'){if(!e.repeat)pause();return}if(mode!=='playing')return;keys.add(k);if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)&&run)run.destination=null;if(!e.repeat){if(k===' ')dash();if(k==='1'||k==='e')castSkill('spin');if(k==='2')castSkill('wave');if(k==='3')castSkill('thunder');}});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
const joy=$('joystick');function joyMove(e){let r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),l=Math.hypot(dx,dy),max=Math.max(28,r.width*.33);if(l>max){dx*=max/l;dy*=max/l}joystick.x=dx/max;joystick.y=dy/max;$('stick').style.transform='translate(calc(-50% + '+dx+'px),calc(-50% + '+dy+'px))';}
joy.addEventListener('pointerdown',e=>{if(mode!=='playing'||joystick.id!==null)return;joystick.id=e.pointerId;if(run)run.destination=null;joy.setPointerCapture(e.pointerId);joyMove(e);e.preventDefault()});
joy.addEventListener('pointermove',e=>{if(e.pointerId===joystick.id)joyMove(e)});
joy.addEventListener('pointerup',e=>{if(e.pointerId===joystick.id)resetStick()});joy.addEventListener('pointercancel',resetStick);joy.addEventListener('lostpointercapture',resetStick);
function bindSkill(id,action){const b=$(id+'Btn');b.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();action();});b.addEventListener('click',e=>{if(e.detail===0)action();});}
bindSkill('dash',dash);bindSkill('spin',()=>castSkill('spin'));bindSkill('wave',()=>castSkill('wave'));
const thunderButton=$('thunderBtn');
thunderButton.addEventListener('pointerdown',e=>{if(mode!=='playing'||!run||run.p.skills.thunder.cd>0||thunderAim||e.button!==0)return;thunderAim={id:e.pointerId,x:e.clientX,y:e.clientY,point:null};thunderButton.setPointerCapture(e.pointerId);e.preventDefault();});
thunderButton.addEventListener('pointermove',e=>{if(thunderAim?.id===e.pointerId&&Math.hypot(e.clientX-thunderAim.x,e.clientY-thunderAim.y)>12)thunderAim.point=limitPoint(screenPoint(e.clientX,e.clientY),run.p,340);});
thunderButton.addEventListener('pointerup',e=>{if(thunderAim?.id!==e.pointerId)return;const point=thunderAim.point?limitPoint(screenPoint(e.clientX,e.clientY),run.p,340):null;thunderAim=null;castSkill('thunder',point);e.preventDefault();});
thunderButton.addEventListener('pointercancel',()=>{thunderAim=null});thunderButton.addEventListener('lostpointercapture',()=>{thunderAim=null});
thunderButton.addEventListener('click',e=>{if(e.detail===0)castSkill('thunder')});
function screenPoint(clientX,clientY){const rect=canvas.getBoundingClientRect(),p=run.p;return {x:clamp(p.x+(clientX-rect.left-rect.width/2)/scale,-HALF+20,HALF-20),y:clamp(p.y+(clientY-rect.top-rect.height/2)/scale,-HALF+20,HALF-20)};}
function limitPoint(point,p,max){const dx=point.x-p.x,dy=point.y-p.y,d=Math.hypot(dx,dy),f=d>max?max/d:1;return {x:clamp(p.x+dx*f,-HALF+20,HALF-20),y:clamp(p.y+dy*f,-HALF+20,HALF-20)};}
function setDestinationFromScreen(clientX,clientY){
 if(mode!=='playing'||!run)return;
 run.destination=screenPoint(clientX,clientY);
}
canvas.addEventListener('pointerdown',e=>{if(mode!=='playing'||fieldPointer!==null||e.button!==0)return;fieldPointer=e.pointerId;canvas.setPointerCapture(e.pointerId);setDestinationFromScreen(e.clientX,e.clientY);e.preventDefault()});
canvas.addEventListener('pointermove',e=>{if(e.pointerId===fieldPointer)setDestinationFromScreen(e.clientX,e.clientY)});
function releaseFieldPointer(e){if(e.pointerId===fieldPointer)fieldPointer=null}
canvas.addEventListener('pointerup',releaseFieldPointer);canvas.addEventListener('pointercancel',releaseFieldPointer);canvas.addEventListener('lostpointercapture',releaseFieldPointer);
function input(){let x=joystick.x,y=joystick.y;x+=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0);y+=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0);let l=Math.hypot(x,y);if(l>.07){if(run)run.destination=null;if(l>1){x/=l;y/=l}return {x,y}}if(run?.destination){let dx=run.destination.x-run.p.x,dy=run.destination.y-run.p.y,n=Math.hypot(dx,dy);if(n>4)return {x:dx/n,y:dy/n};}return {x:0,y:0}}
function effect(kind,x,y,life,opts={}){run.effects.push({kind,x,y,life,max:life,...opts});}
function float(x,y,text,color='#fff3bd',size=18){run.texts.push({x:x+rand(-8,8),y,text,color,size,t:.72,max:.72});if(run.texts.length>100)run.texts.shift();}
function dash(){if(mode!=='playing'||!run||run.p.dashCd>0)return;const p=run.p,i=input(),l=Math.hypot(i.x,i.y);if(l>.1){p.lastX=i.x/l;p.lastY=i.y/l}run.destination=null;p.dashCd=p.dashMax;p.dashTime=.22;p.inv=.47;p.dodgeTime=DODGE_MOTION;p.dodgeX=p.lastX;p.dodgeY=p.lastY;p.ghostCd=0;p.slashTime=0;p.skillPoseTime=0;p.guardTime=0;p.pendingStrike=null;run.effects=run.effects.filter(e=>e.kind!=='slash');effect('ring',p.x,p.y,.35,{radius:70,color:'#91f0ff'});for(const e of run.enemies)if(!e.dead&&dist(p,e)<80)hit(e,36,false)}
function skillDirection(p){const move=input();if(Math.hypot(move.x,move.y)>.1)return Math.atan2(move.y,move.x);const target=run.enemies.filter(e=>!e.dead).sort((a,b)=>dist(p,a)-dist(p,b))[0];return target?Math.atan2(target.y-p.y,target.x-p.x):Math.atan2(p.lastY,p.lastX);}
function thunderTarget(p,radius){let candidates=run.enemies.filter(e=>!e.dead&&dist(p,e)<=340);if(!candidates.length){const a=skillDirection(p);return limitPoint({x:p.x+Math.cos(a)*145,y:p.y+Math.sin(a)*145},p,340);}if(run.bossSpawned){const boss=candidates.find(e=>e.boss);if(boss)return {x:boss.x,y:boss.y};}let best=candidates[0],score=-1;for(const e of candidates){let n=candidates.filter(o=>dist(e,o)<radius+o.size*.15).length;if(n>score||(n===score&&dist(p,e)<dist(p,best))){best=e;score=n;}}return {x:best.x,y:best.y};}
function skillHit(e,damage,color){if(e.dead)return;hit(e,damage,true,color);if(!e.dead&&!e.boss){const p=run.p,d=dist(p,e)||1;e.x=clamp(e.x+(e.x-p.x)/d*13,-HALF,HALF);e.y=clamp(e.y+(e.y-p.y)/d*13,-HALF,HALF);}}
function castSkill(id,point=null){if(mode!=='playing'||!run||!SKILLS[id]||run.p.skills[id].cd>0)return false;const p=run.p,data=skillInfo(p,id);p.skills[id].cd=data.cd;p.skillPoseTime=id==='thunder'?.37:.24;p.skillPoseKind=id==='thunder'?2:id==='wave'?1:0;
 const col=p.weapon.id?p.weapon.color:data.color;
 if(id==='spin'){effect('spin',p.x,p.y,.42,{radius:data.range,color:col});shake=Math.max(shake,4);for(const e of run.enemies)if(!e.dead&&dist(p,e)<=data.range+e.size*.2)skillHit(e,data.damage,col);}
 else if(id==='wave'){const angle=skillDirection(p);p.face=Math.cos(angle)<0?-1:1;effect('wave',p.x,p.y,.36,{angle,radius:data.range,color:col});for(const e of run.enemies){const a=Math.atan2(e.y-p.y,e.x-p.x),delta=Math.atan2(Math.sin(a-angle),Math.cos(a-angle));if(!e.dead&&dist(p,e)<=data.range+e.size*.2&&Math.abs(delta)<=Math.PI/3)skillHit(e,data.damage,col);}}
 else{const target=limitPoint(point??thunderTarget(p,data.range),p,340);run.pendingCasts.push({...target,remaining:.23,radius:data.range,damage:data.damage,color:'#d9b2ff'});effect('thunderMark',target.x,target.y,.23,{radius:data.range,color:'#d9b2ff'});}
 message(SKILLS[id].name+'!');return true;
}
function advanceCasts(dt){const r=run;for(const c of r.pendingCasts){c.remaining-=dt;if(c.remaining>0)continue;effect('thunder',c.x,c.y,.45,{radius:c.radius,color:c.color});shake=Math.max(shake,7);for(const e of r.enemies)if(!e.dead&&dist(c,e)<=c.radius+e.size*.2)skillHit(e,c.damage,c.color);}r.pendingCasts=r.pendingCasts.filter(c=>c.remaining>0);}
const TYPES={slime:{hp:41,spd:76,size:48,damage:10,xp:3},goblin:{hp:66,spd:96,size:53,damage:13,xp:4},wolf:{hp:48,spd:139,size:52,damage:12,xp:4},boss:{hp:2400,spd:105,size:132,damage:32,xp:32}};
function spawnEnemy(kind,elite=false,forceDistance){if(!run||(kind!=='boss'&&run.enemies.length>110))return;const p=run.p,ang=rand(0,TAU),radius=forceDistance??Math.min(Math.max(vw,vh)/scale*.58,440)+rand(15,90);let x=clamp(p.x+Math.cos(ang)*radius,-HALF+30,HALF-30),y=clamp(p.y+Math.sin(ang)*radius,-HALF+30,HALF-30);if(Math.hypot(x-p.x,y-p.y)<145){x=clamp(p.x-Math.cos(ang)*radius,-HALF+30,HALF-30);y=clamp(p.y-Math.sin(ang)*radius,-HALF+30,HALF-30);}
const t=TYPES[kind],difficulty=1+run.time/210,hp=Math.round(t.hp*(kind==='boss'?1:difficulty)*(elite?3.7:1));run.enemies.push({id:run.nextId++,x,y,kind,elite,hp,maxHp:hp,speed:t.spd*(elite?.92:1),size:t.size*(elite?1.34:1),damage:t.damage*(elite?1.5:1),xp:t.xp*(elite?3:1),face:1,attackCd:rand(.3,.9),hit:0,dead:false,boss:kind==='boss',special:1.5,wind:0,pattern:0,enraged:false,attackX:0,attackY:0,attackRadius:0});
}
function rollWeapon(){const id=1+Math.floor(Math.random()*3),base=WEAPONS[id],t=run.time,r=Math.random(),rank=r<(t>=60?.25:.10)?2:r<.55?1:0;const rarity=['희귀','영웅','전설'][rank];return {...base,rarity,name:(rank===2?'전설의 ':rank===1?'각성한 ':'')+base.name,attack:base.attack+rank*5,crit:base.crit+rank*.025,range:base.range+rank*5,speed:Math.max(.65,base.speed-rank*.025),rank};}
function maybeDrop(e){const r=run;if(e.boss||r.dropCount>=5)return;if((r.dropCount===0&&r.kills>=8)||e.elite||Math.random()<.033){r.dropCount++;r.gems.push({x:e.x+rand(-15,15),y:e.y+rand(-15,15),kind:'gear',weapon:rollWeapon(),t:0});}}
function addCombo(){const r=run;r.combo=r.comboTimer>0?r.combo+1:1;r.comboTimer=3;r.bestCombo=Math.max(r.bestCombo,r.combo);if([10,30,50,100,150].includes(r.combo))message(r.combo+' COMBO!');}
function hit(e,dmg,bonus=false,color=null){if(e.dead)return;e.hp-=dmg;e.hit=.16;float(e.x,e.y-e.size*.62,Math.round(dmg),color||(bonus?'#ffce84':'#fff2c0'),bonus?28:18);
 if(e.hp<=0){e.dead=true;run.kills++;addCombo();let p=run.p;run.gold+=Math.round((e.elite?18:e.boss?100:2)*p.goldBonus);if(p.leech)p.hp=Math.min(p.maxHp,p.hp+p.leech);run.gems.push({x:e.x,y:e.y,kind:'xp',value:e.xp,t:0});effect('death',e.x,e.y,.35,{radius:e.size/2,color:e.elite?'#ffd582':'#adf1d0'});maybeDrop(e);if(e.boss){run.bossDead=true;effect('blast',e.x,e.y,.75,{radius:185,color:'#ffd67b'});message('수호자 격파!');}}}
function attackTargets(p){return run.enemies.filter(e=>!e.dead&&dist(p,e)<effectiveRange(p)+e.size*.2).sort((a,b)=>dist(p,a)-dist(p,b));}
function automaticAttack(){
 const p=run.p;if(p.dodgeTime>0||p.pendingStrike)return;
 const near=attackTargets(p);if(!near.length){p.attackCd=.10;return;}
 p.attackCd=effectiveInterval(p);const first=near[0],ang=Math.atan2(first.y-p.y,first.x-p.x);
 p.face=Math.cos(ang)<0?-1:1;p.slashKind=p.nextSlash;p.nextSlash=1-p.nextSlash;
 p.slashDuration=Math.min(SLASH_MOTION,effectiveInterval(p)*.94);p.slashTime=p.slashDuration;p.slashAngle=ang;p.guardTime=0;
 p.pendingStrike={remaining:p.slashDuration*SLASH_HIT_PHASE};
 effect('slash',p.x,p.y,p.slashDuration,{face:p.face,up:p.slashKind===1,radius:effectiveRange(p),color:p.weapon.color});
}
function advanceStrike(dt){
 const p=run.p;if(!p.pendingStrike)return;p.pendingStrike.remaining-=dt;
 if(p.pendingStrike.remaining>0)return;p.pendingStrike=null;if(p.dodgeTime>0)return;
 const near=attackTargets(p);if(!near.length)return;const first=near[0];
 for(const e of near.slice(0,p.targets)){const critical=Math.random()<effectiveCrit(p);hit(e,effectiveDamage(p)*(critical?2:1),critical,critical?p.weapon.color:null);effect('impact',e.x,e.y-e.size*.45,.10,{radius:21,color:'#fff2b1'});if(p.flame){effect('blast',e.x,e.y,.25,{radius:44+8*p.flame,color:'#ffa55d'});for(const other of run.enemies)if(!other.dead&&other.id!==e.id&&dist(e,other)<44+p.flame*8)hit(other,8*p.flame,true);}}
if(p.lightning){let from=first;let seen=new Set([first.id]);for(let i=0;i<p.lightning+1;i++){const e=run.enemies.filter(e=>!e.dead&&!seen.has(e.id)&&dist(from,e)<145).sort((a,b)=>dist(from,a)-dist(from,b))[0];if(!e)break;seen.add(e.id);effect('bolt',from.x,from.y,.21,{x2:e.x,y2:e.y,color:'#baaaff'});hit(e,effectiveDamage(p)*.42+7*p.lightning,true);from=e;}}}
function openUpgrade(){const r=run;if(mode!=='playing')return;r.xp-=r.nextXP;r.level++;r.nextXP=Math.round(7+r.level*3.4+r.level*r.level*.22);r.p.hp=Math.min(r.p.maxHp,r.p.hp+9);const pool=UPGRADES.filter(u=>(r.upgrades[u.id]||0)<u.max);if(!pool.length){r.p.damage+=5;return;}const choices=[];const skillPool=pool.filter(u=>u.skill);if(skillPool.length){const u=skillPool[Math.floor(Math.random()*skillPool.length)];choices.push(u);pool.splice(pool.indexOf(u),1);}while(choices.length<3&&pool.length){let u=pool.splice(Math.floor(Math.random()*pool.length),1)[0];choices.push(u)}r.choice=choices;const area=$('options');area.replaceChildren();for(const u of choices){const b=document.createElement('button');b.className='choice';b.innerHTML='<span class="choiceIcon" style="color:'+u.color+'">'+u.icon+'</span><span><strong>'+u.name+'</strong><span class="desc">'+u.desc+'</span></span><span class="rank">Lv. '+((r.upgrades[u.id]||0)+1)+'</span>';b.onclick=()=>choose(u.id);area.append(b)}setMode('upgrade');syncHUD();}
function choose(id){if(mode!=='upgrade')return;let u=run.choice.find(x=>x.id===id);if(!u)return;run.upgrades[u.id]=(run.upgrades[u.id]||0)+1;u.apply(run.p);run.choice=[];setMode('playing');if(run.pendingItem)showWeaponCard();syncHUD();message(u.name+' 획득!');}
function setWeaponIcon(id,w){const el=$(id);el.style.backgroundImage='url("art/weapon-'+w.id+'.webp")';el.style.filter='drop-shadow(0 0 4px '+w.color+')';}
// Compare expected basic-attack DPS (damage, attack interval and crit), with a modest range bonus.
function weaponScore(p,w){const q={...p,weapon:w};return effectiveDamage(q)*(1+effectiveCrit(q))/effectiveInterval(q)*Math.pow(effectiveRange(q)/Math.max(1,p.range),.25);}
function weaponGain(p,w){return weaponScore(p,w)/weaponScore(p,p.weapon)-1;}
function isBetterWeapon(){return !!run?.pendingItem&&weaponGain(run.p,run.pendingItem)>.01;}
function syncWeaponCountdown(){const r=run;if(!r?.pendingItem)return;const better=isBetterWeapon(),seconds=Math.max(1,Math.ceil(r.pendingResolveAt-r.time-1e-7)),label=seconds+(better?'초 후 자동 장착':'초 후 닫기');const el=$('lootCountdown');if(el.textContent!==label)el.textContent=label;el.classList.toggle('autoEquip',better);}
function dismissPending(){if(mode!=='playing'||!run?.pendingItem)return false;run.pendingItem=null;run.pendingResolveAt=null;showWeaponCard();return true;}
function advanceWeapon(){if(mode!=='playing'||!run?.pendingItem)return;if(run.time+1e-7>=run.pendingResolveAt){if(isBetterWeapon())equipPending();else dismissPending();return;}syncWeaponCountdown();}
function showWeaponCard(){const r=run,w=r?.pendingItem;if(!w){show('weaponCard',false);return;}const old=r.p.weapon;setWeaponIcon('lootIcon',w);$('lootRarity').textContent=w.rarity+' 무기';$('lootRarity').style.color=w.color;$('lootName').textContent=w.name;$('weaponCard').style.borderColor=w.color;
 const stats=[['공격',w.attack-old.attack,''],['속도',Math.round(100/w.speed-100/old.speed),'%'],['치명',Math.round((effectiveCrit({...r.p,weapon:w})-effectiveCrit(r.p))*100),'%p'],['범위',w.range-old.range,'']];
 $('lootStats').innerHTML=stats.map(([name,delta,suffix])=>'<span>'+name+' <b class="'+(delta>0?'better':delta<0?'worse':'')+'">'+(delta>0?'+':'')+delta+suffix+'</b></span>').join('');syncWeaponCountdown();show('weaponCard',mode==='playing');}
function equipPending(){if(mode!=='playing'||!run?.pendingItem)return false;const w=run.pendingItem;run.pendingItem=null;run.pendingResolveAt=null;run.p.weapon=w;showWeaponCard();message(w.name+' 장착!');effect('ring',run.p.x,run.p.y,.5,{radius:85,color:w.color});syncHUD();return true;}
function dismantlePending(){if(mode!=='playing'||!run?.pendingItem)return false;const w=run.pendingItem;run.pendingItem=null;run.pendingResolveAt=null;run.gold+=8+(w.rank||0)*4;run.xp+=3+(w.rank||0)*2;showWeaponCard();message('무기 분해 · 경험치 획득');syncHUD();return true;}
$('equipBtn').onclick=equipPending;$('dismantleBtn').onclick=dismantlePending;
function getLoot(g){if(g.kind==='xp'){run.xp+=g.value;return true;}if(run.pendingItem)return false;run.loot++;run.pendingItem=g.weapon??rollWeapon();run.pendingResolveAt=run.time+3;showWeaponCard();return true;}
function tick(dt){
 let r=run,p=r.p;r.time+=dt;advanceWeapon();r.currentWave=Math.min(6,Math.floor(r.time/WAVE_SECONDS)+1);const nextRegion=Math.min(3,r.currentWave-1);if(r.region!==nextRegion){r.region=nextRegion;r.regionTimer=2;}r.regionTimer=Math.max(0,r.regionTimer-dt);r.comboTimer=Math.max(0,r.comboTimer-dt);if(r.comboTimer===0)r.combo=0;shake=Math.max(0,shake-dt*38);
 p.slashTime=Math.max(0,p.slashTime-dt);p.skillPoseTime=Math.max(0,p.skillPoseTime-dt);p.guardTime=Math.max(0,p.guardTime-dt);p.dodgeTime=Math.max(0,p.dodgeTime-dt);p.ghostCd-=dt;if(p.dashTime>0&&p.ghostCd<=0){p.ghostCd=.045;effect('ghost',p.x,p.y,.2,{pose:heroPose(p),face:p.face,color:'#91f0ff'});}p.attackCd-=dt;p.dashCd=Math.max(0,p.dashCd-dt);for(const v of Object.values(p.skills))v.cd=Math.max(0,v.cd-dt);p.inv=Math.max(0,p.inv-dt);p.dashTime=Math.max(0,p.dashTime-dt);let i=input(),l=Math.hypot(i.x,i.y);
 if(l>.08){p.lastX=i.x/l;p.lastY=i.y/l;if(Math.abs(i.x)>.1)p.face=i.x<0?-1:1}
 const prevX=p.x,prevY=p.y;let vx=p.dashTime>0?p.dodgeX*730:i.x*p.speed,vy=p.dashTime>0?p.dodgeY*730:i.y*p.speed;
 if(r.destination&&p.dashTime<=0&&dist(p,r.destination)<=p.speed*dt+4){p.x=r.destination.x;p.y=r.destination.y;r.destination=null;}else{p.x=clamp(p.x+vx*dt,-HALF+20,HALF-20);p.y=clamp(p.y+vy*dt,-HALF+20,HALF-20);}
 const traveled=Math.hypot(p.x-prevX,p.y-prevY);p.moving=p.dashTime<=0&&p.dodgeTime<=0&&traveled>.08;if(p.moving)p.walkPhase=(p.walkPhase+traveled/112)%1;else p.walkPhase=0;
 advanceCasts(dt);advanceStrike(dt);if(p.attackCd<=0)automaticAttack();
 if(p.orbit){p.orbitCd-=dt;if(p.orbitCd<=0){p.orbitCd=.60;for(const e of r.enemies)if(!e.dead&&dist(p,e)<70+p.orbit*10)hit(e,9*p.orbit,true)}}
 r.spawn-=dt;if(r.spawn<=0&&!r.bossDead){const t=r.time;const n=t<15?2:t<30?3:t<60?4:t<90?5:6;r.spawn=Math.max(.62,1.40-t/220);for(let k=0;k<n;k++){let pick=Math.random(),kind=t<15?'slime':t<30?(pick<.65?'slime':'goblin'):t<60?(pick<.22?'slime':pick<.62?'goblin':'wolf'):(pick<.12?'slime':pick<.55?'goblin':'wolf');spawnEnemy(kind);}}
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
 for(const g of r.gems){g.t+=dt;if(g.used||(g.kind==='gear'&&r.pendingItem))continue;let d=dist(p,g);let pull=g.kind==='gear'?p.magnet+22:p.magnet;if(d<pull){let speed=260+(pull-d)*3;if(d<17){g.used=getLoot(g)}else{g.x+=(p.x-g.x)/d*Math.min(speed*dt,d);g.y+=(p.y-g.y)/d*Math.min(speed*dt,d)}}}
 r.gems=r.gems.filter(g=>!g.used&&(g.kind==='gear'||g.t<70));r.enemies=r.enemies.filter(e=>!e.dead);r.effects=r.effects.filter(e=>(e.life-=dt)>0);r.texts=r.texts.filter(t=>{t.y-=dt*30;return(t.t-=dt)>0});
 if(p.hp<=0){p.hp=0;syncHUD();end(false);return}if(r.bossDead){syncHUD();end(true);return}if(r.time>=RUN_LIMIT){end(false);return}if(r.xp>=r.nextXP){openUpgrade();}
}
let lastHud='',lastBuild='';function syncHUD(){if(!run)return;const r=run,p=r.p;const time=fmt((r.bossSpawned?RUN_LIMIT:BOSS_AT)-r.time),boss=r.enemies.find(e=>e.boss);$('game').classList.toggle('danger',p.hp/p.maxHp<.3||!!boss?.enraged);$('game').classList.toggle('boss-active',!!boss);$('timer').classList.toggle('urgent',r.bossSpawned||r.time>=BOSS_AT-10);$('lv').textContent='Lv. '+r.level;$('hpFill').style.width=(p.hp/p.maxHp*100)+'%';$('hpText').textContent=Math.ceil(Math.max(0,p.hp))+' / '+p.maxHp;$('xpFill').style.width=clamp(r.xp/r.nextXP*100,0,100)+'%';$('timer').textContent=time;$('timer').previousElementSibling.textContent=r.bossSpawned?'남은 시간':'보스까지';$('wave').textContent=r.currentWave+'/6 · '+REGIONS[r.region].name;$('kills').textContent=r.kills;$('gold').textContent=r.gold;$('dps').textContent='공격력 '+Math.round(effectiveDamage(p));
 for(const id of [...Object.keys(SKILLS),'dash']){const cd=id==='dash'?p.dashCd:p.skills[id].cd,max=id==='dash'?p.dashMax:skillInfo(p,id).cd;$(id+'Cd').textContent=cd>0?cd.toFixed(1)+'s':'준비';const btn=$(id+'Btn');btn.classList.toggle('cooldown',cd>0);if(btn.lastElementChild)btn.lastElementChild.style.transform='scaleX('+clamp(cd/max,0,1)+')';}
 $('equippedName').textContent=p.weapon.name;setWeaponIcon('equippedIcon',p.weapon);
 $('comboNum').textContent=r.combo;$('comboFill').style.transform='scaleX('+r.comboTimer/3+')';$('comboPanel').classList.toggle('hot',r.combo>=30);show('comboPanel',mode==='playing'&&r.combo>=2);
 $('regionName').textContent=REGIONS[r.region].name;$('regionWave').textContent='WAVE '+r.currentWave+' / 6';show('regionBanner',mode==='playing'&&r.regionTimer>0);show('bossbar',!!boss);if(boss){$('bossName').textContent=boss.enraged?'광폭화 · 룬 수호자 엔트':'룬 수호자 엔트';$('bossFill').style.width=boss.hp/boss.maxHp*100+'%';$('bossHpText').textContent=Math.round(boss.hp)+' / '+boss.maxHp;}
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
const SLASH_UNIT=405;
const SLASH_CELLS=[
 [0,0,356,462,203,428],[356,0,341,462,198,426],
 [697,0,375,462,195,428],[1072,0,340,462,153,426],
 [1412,0,362,462,177,426],
 [0,462,356,425,191,410],[356,462,355,425,170,410],
 [711,462,347,425,203,410],[1058,462,354,425,192,410],
 [1412,462,362,425,192,410]
];
function heroPose(p){
 if(p.dodgeTime>0){const t=clamp(1-p.dodgeTime/DODGE_MOTION,0,1);return {frame:t<.13?5:t<.33?6:t<.57?7:t<.80?8:9,face:Math.abs(p.dodgeX)>.12?Math.sign(p.dodgeX):p.face};}
 if(p.skillPoseTime>0){let f=p.skillPoseKind===2?(p.skillPoseTime>.14?9:p.skillPoseTime>.07?7:8):(p.skillPoseTime>.14?2:p.skillPoseTime>.06?3:4)+p.skillPoseKind*5;return {set:'attack',frame:f,face:p.face};}
 if(p.slashTime>0){const t=clamp(1-p.slashTime/(p.slashDuration||SLASH_MOTION),0,1),dir=Math.cos(p.slashAngle),frame=t<.085?0:t<.20?1:t<.42?2:t<.70?3:4;return {set:'attack',frame:p.slashKind*5+frame,face:Math.abs(dir)>.1?Math.sign(dir):p.face};}
 if(p.moving)return {set:'walk',frame:1+Math.min(3,Math.floor(p.walkPhase*4)),face:p.face};
 return {set:'walk',frame:5,face:p.face};
}
const BLADE_POINTS=[
 [154,134,47,66],[511,127,420,34],[958,289,1051,359],[1311,313,1391,399],[1633,325,1716,402],
 [223,760,311,830],[591,702,688,652],[966,584,1047,495],[1301,595,1380,533],[1548,602,1455,529]
];
// Walk atlas: natural ready stance, four alternating foot contacts and gathered-foot recovery.
const WALK_UNIT=470;
const WALK_CELLS=[
 [0,0,512,512,267,484],[512,0,512,512,244,480],[1024,0,512,512,237,478],
 [0,512,512,512,268,478],[512,512,512,512,249,478],[1024,512,512,512,250,478]
];
const WALK_BLADES=[
 [208,328,130,453],[748,328,882,415],[1237,326,1354,434],
 [264,838,398,924],[762,838,867,930],[1231,834,1344,934]
];
function drawEquippedBlade(frame,sx,sy,ax,ay,k,weapon,points=BLADE_POINTS){
 if(!weapon||weapon.id===0)return;const b=points[frame];if(!b)return;
 const x0=(b[0]-sx-ax)*k,y0=(b[1]-sy-ay)*k,x1=(b[2]-sx-ax)*k,y1=(b[3]-sy-ay)*k,dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len,width=(weapon.id===3?5.7:weapon.id===2?4.0:3.6);
 ctx.save();ctx.shadowColor=weapon.color;ctx.shadowBlur=6;ctx.globalAlpha=.90;
 ctx.fillStyle=weapon.id===3?'#a92f29':weapon.id===2?'#553280':'#2d8fac';ctx.strokeStyle=weapon.color;ctx.lineWidth=1.25;
 ctx.beginPath();ctx.moveTo(x0+nx*width,y0+ny*width);ctx.lineTo(x0+dx*.67+nx*width*.76,y0+dy*.67+ny*width*.76);ctx.lineTo(x1,y1);ctx.lineTo(x0+dx*.67-nx*width*.76,y0+dy*.67-ny*width*.76);ctx.lineTo(x0-nx*width,y0-ny*width);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.shadowBlur=0;ctx.strokeStyle='#f9f5ff';ctx.globalAlpha=.8;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();ctx.restore();
}
function sprite(name,x,y,height,face=1,alpha=1,pose=null){
 if(name==='hero'&&pose){let attack=pose.set==='attack',walk=pose.set==='walk',atlas=images[attack?'hero-slash':walk?'hero-walk':'hero-motion'],cells=attack?SLASH_CELLS:walk?WALK_CELLS:MOTION_CELLS,index=pose.frame,unit=attack?SLASH_UNIT:walk?WALK_UNIT:355;
 if(attack&&(!atlas?.complete||!atlas.naturalWidth)){attack=false;atlas=images['hero-motion'];cells=MOTION_CELLS;index=pose.frame<5?pose.frame:4-(pose.frame-5);unit=355;}
 if(atlas?.complete&&atlas.naturalWidth){const [sx,sy,sw,sh,ax,ay]=cells[index],k=height/unit;ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.scale(pose.face,1);ctx.drawImage(atlas,sx,sy,sw,sh,-ax*k,-ay*k,sw*k,sh*k);if(attack||walk)drawEquippedBlade(index,sx,sy,ax,ay,k,run?.p.weapon,walk?WALK_BLADES:BLADE_POINTS);ctx.restore();return;}}
 const im=images[name];if(!im?.complete||!im.naturalWidth){ctx.fillStyle=name==='hero'?'#f6d798':'#91b36a';ctx.beginPath();ctx.arc(x,y-height*.35,height*.35,0,TAU);ctx.fill();return;}const width=height*im.naturalWidth/im.naturalHeight;ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.scale(face,1);ctx.drawImage(im,-width/2,-height,width,height);ctx.restore();
}
function shadow(x,y,w,h){ctx.fillStyle='rgba(17,27,15,.38)';ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,TAU);ctx.fill()}
function bar(x,y,w,ratio,color){ctx.fillStyle='#20241c';ctx.fillRect(x-w/2,y,w,5);ctx.fillStyle=color;ctx.fillRect(x-w/2+1,y+1,(w-2)*clamp(ratio,0,1),3)}
function drawTerrain(region,p,w,h,alpha=1){const data=REGIONS[region],im=images[data.art],tx=430,ty=645;ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=data.base;ctx.fillRect(p.x-w/2-25,p.y-h/2-25,w+50,h+50);
 if(im?.complete&&im.naturalWidth){for(let iy=Math.floor((p.y-h/2-20)/ty);iy<=Math.ceil((p.y+h/2+20)/ty);iy++){for(let ix=Math.floor((p.x-w/2-20)/tx);ix<=Math.ceil((p.x+w/2+20)/tx);ix++){ctx.save();ctx.translate(ix*tx,iy*ty);if(ix%2!==0){ctx.translate(tx,0);ctx.scale(-1,1)}if(iy%2!==0){ctx.translate(0,ty);ctx.scale(1,-1)}ctx.drawImage(im,0,0,tx+.6,ty+.6);ctx.restore();}}ctx.fillStyle=data.shade;ctx.fillRect(p.x-w/2-15,p.y-h/2-15,w+30,h+30);}ctx.restore();
}
function drawSkillEffect(e,f){const t=1-f,r=e.radius,q=Math.min(1,t*2.8);ctx.translate(e.x,e.y);
 if(e.kind==='spin'){let rr=r*(.24+.76*q);ctx.shadowBlur=18;ctx.shadowColor=e.color;ctx.lineWidth=12*f+3;for(let k=0;k<3;k++){ctx.beginPath();const a=k*TAU/3+t*5;ctx.arc(0,0,rr,a,a+1.55);ctx.stroke();}ctx.strokeStyle='#fff8d4';ctx.lineWidth=2.8;ctx.beginPath();ctx.arc(0,0,rr,0,TAU);ctx.stroke();ctx.globalAlpha=.13*f;ctx.fillStyle=e.color;ctx.fill();}
 else if(e.kind==='wave'){ctx.rotate(e.angle);const rr=r*(.18+.82*q);ctx.shadowBlur=15;ctx.shadowColor=e.color;ctx.globalAlpha=.16*f;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,rr,-Math.PI/3,Math.PI/3);ctx.closePath();ctx.fill();ctx.globalAlpha=Math.min(1,f*1.8);ctx.lineWidth=10*f+2;ctx.beginPath();ctx.arc(0,0,rr,-Math.PI/3,Math.PI/3);ctx.stroke();ctx.strokeStyle='#e9fff5';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,rr-3,-Math.PI/3,Math.PI/3);ctx.stroke();}
 else if(e.kind==='thunderMark'){ctx.globalAlpha=.25;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.fill();ctx.globalAlpha=.85;ctx.setLineDash([7,5]);ctx.lineWidth=2.5;ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(0,0,r*.25,.1,TAU);ctx.stroke();}
 else if(e.kind==='thunder'){ctx.shadowBlur=22;ctx.shadowColor='#d9b2ff';ctx.globalAlpha=Math.min(1,f*2);for(let k=0;k<4;k++){let x=(k-1.5)*r*.37;ctx.strokeStyle=k===1?'#fff8ff':e.color;ctx.lineWidth=k===1?7*f+2:3*f+1;ctx.beginPath();ctx.moveTo(x*.6,-210);ctx.lineTo(x-11,-155);ctx.lineTo(x+7,-103);ctx.lineTo(x-12,-49);ctx.lineTo(x,0);ctx.stroke();}ctx.globalAlpha=.55*f;ctx.strokeStyle='#f4deff';ctx.lineWidth=7*f+2;ctx.beginPath();ctx.arc(0,0,r*(.25+.75*q),0,TAU);ctx.stroke();ctx.globalAlpha=.14*f;ctx.fillStyle=e.color;ctx.fill();}
}
function draw(){
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#526f32';ctx.fillRect(0,0,vw,vh);let p=run?.p??{x:0,y:0};let sx=shake>0?rand(-shake,shake):0,sy=shake>0?rand(-shake,shake):0;ctx.save();ctx.translate(vw/2+sx,vh/2+sy);ctx.scale(scale,scale);ctx.translate(-p.x,-p.y);
 let w=vw/scale,h=vh/scale,region=run?.region??0;const blend=region>0?1-clamp(((run?.regionTimer??0)-1.25)/.75,0,1):1;
 if(blend<1)drawTerrain(region-1,p,w,h,1);drawTerrain(region,p,w,h,blend);
 ctx.strokeStyle=region===3?'#a393ff55':'#b6ba7750';ctx.lineWidth=9;ctx.strokeRect(-HALF,-HALF,WORLD,WORLD);
 for(let j=0;j<decorate.length;j++){const o=decorate[j];if(Math.abs(o.x-p.x)>=w/2+100||Math.abs(o.y-p.y)>=h/2+120)continue;if(region===3&&j%3!==0)continue;let kind=region===0?o.k:region===1?(o.k==='flowers'?'pine':o.k):region===2?(o.k==='pine'||o.k==='mushroom'?'rock':o.k):'rock';shadow(o.x,o.y,o.size*.23,5);sprite(kind,o.x,o.y,o.size,1,region===3?.62:.91);}
 if(run){
   const r=run;
   if(thunderAim?.point&&mode==='playing'){const a=thunderAim.point,rad=skillInfo(p,'thunder').range;ctx.save();ctx.fillStyle='#c9a0ff33';ctx.strokeStyle='#e9c9ff';ctx.lineWidth=2.5;ctx.setLineDash([7,5]);ctx.beginPath();ctx.arc(a.x,a.y,rad,0,TAU);ctx.fill();ctx.stroke();ctx.restore();}
   if(r.destination&&mode==='playing'){
     const d=r.destination,pulse=.6+.4*Math.sin(r.time*7);ctx.save();ctx.strokeStyle='#b7f7e0';ctx.lineWidth=2.5;ctx.globalAlpha=.65+pulse*.25;ctx.setLineDash([5,7]);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(d.x,d.y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='rgba(104,255,214,.18)';ctx.beginPath();ctx.ellipse(d.x,d.y,14+3*pulse,9+2*pulse,0,0,TAU);ctx.fill();ctx.stroke();ctx.restore();
   }
   for(const g of r.gems){if(Math.abs(g.x-p.x)>w/2+25||Math.abs(g.y-p.y)>h/2+25)continue;ctx.save();ctx.translate(g.x,g.y);let bob=Math.sin(g.t*5)*2.5;ctx.translate(0,bob);if(g.kind==='xp'){ctx.fillStyle='#4bdaff';ctx.shadowColor='#4addff';ctx.shadowBlur=11;ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,0);ctx.lineTo(0,7);ctx.lineTo(-5,0);ctx.closePath();ctx.fill();ctx.fillStyle='#c3f7ff';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(3,0);ctx.lineTo(0,5);ctx.closePath();ctx.fill();}else{const col=g.weapon.color;let grad=ctx.createLinearGradient(0,0,0,-75);grad.addColorStop(0,col+'bb');grad.addColorStop(1,col+'00');ctx.fillStyle=grad;ctx.fillRect(-3,-75,6,75);ctx.shadowColor=col;ctx.shadowBlur=10;ctx.fillStyle='#14222d';ctx.beginPath();ctx.arc(0,-7,17,0,TAU);ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=2;ctx.stroke();const wi=images['weapon-'+g.weapon.id];if(wi?.complete&&wi.naturalWidth)ctx.drawImage(wi,-15,-22,30,30);else{ctx.fillStyle=col;ctx.fillRect(-5,-14,10,14);}}ctx.restore();}
   for(const fx of r.effects)if(fx.kind==='ghost'){const f=fx.life/fx.max;ctx.save();ctx.strokeStyle='#a6f2ff';ctx.globalAlpha=f*.35;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(fx.x,fx.y,19+10*(1-f),7,0,0,TAU);ctx.stroke();ctx.restore();}
   const actors=r.enemies.map(e=>({...e,isHero:false})).concat([{...p,size:82,isHero:true}]).sort((a,b)=>a.y-b.y);
   for(const e of actors){if(!e.isHero&&(Math.abs(e.x-p.x)>w/2+150||Math.abs(e.y-p.y)>h/2+180))continue;let y=e.y,bob=mode==='playing'&&!e.isHero?Math.sin(r.time*9+e.x*.05)*2.6:0;shadow(e.x,y,e.size*.24,e.size*.09);if(e.elite){ctx.strokeStyle='#ffd779';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(e.x,y,e.size*.28,e.size*.11,0,0,TAU);ctx.stroke();}if(e.enraged){ctx.strokeStyle='#ff713d';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(e.x,y,e.size*.35,e.size*.14,0,0,TAU);ctx.stroke();}
   let alpha=e.isHero&&p.inv>0&&p.dodgeTime<=0&&Math.sin(r.time*36)>.3?.55:1;sprite(e.isHero?'hero':e.kind,e.x,y+bob,e.size,e.face,alpha,e.isHero?heroPose(p):null);if(!e.isHero&&(e.hp<e.maxHp||e.elite||e.boss))bar(e.x,y-e.size-7,e.size*.83,e.hp/e.maxHp,e.boss?'#ef6858':e.elite?'#ffd16e':'#ff8270');if(e.isHero){ctx.strokeStyle='#f6d594a0';ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(p.x,p.y+3,23,8,0,0,TAU);ctx.stroke();}}
   if(p.orbit){for(let i=0;i<p.orbit;i++){let a=r.time*3.1+i*TAU/p.orbit,x=p.x+Math.cos(a)*(62+p.orbit*3),y=p.y+Math.sin(a)*(62+p.orbit*3);ctx.save();ctx.shadowColor='#72f6e3';ctx.shadowBlur=13;ctx.fillStyle='#a4ffe9';ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x+6,y);ctx.lineTo(x,y+8);ctx.lineTo(x-6,y);ctx.closePath();ctx.fill();ctx.restore();}}
   for(const e of r.effects){if(e.kind==='ghost')continue;let f=e.life/e.max;ctx.save();ctx.globalAlpha=Math.min(1,f*1.4);ctx.strokeStyle=e.color;ctx.fillStyle=e.color;ctx.lineCap='round';if(['spin','wave','thunderMark','thunder'].includes(e.kind)){drawSkillEffect(e,f);}else if(e.kind==='slash'){
 const t=clamp(1-p.slashTime/p.slashDuration,0,1);if((!images['hero-slash']?.complete||!images['hero-slash'].naturalWidth)&&p.slashTime>0&&t>=.10&&t<=.76){const q=clamp((t-.10)/.36,0,1),end=e.up?1.22-q*2.64:-1.42+q*2.64,start=e.up?Math.min(1.28,end+.98):Math.max(-1.48,end-.98),radius=Math.min(64,e.radius*.52);ctx.translate(p.x+(e.face||1)*8,p.y-41);ctx.scale(e.face||1,1);ctx.globalAlpha=Math.min(.85,(1-t)*2.8);ctx.shadowColor=e.color;ctx.shadowBlur=10;ctx.lineWidth=5*(1-q)+2;ctx.beginPath();ctx.ellipse(0,0,radius,radius*.95,0,start,end,e.up);ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle='#fff8c6';ctx.lineWidth=1.8;ctx.beginPath();ctx.ellipse(0,0,radius,radius*.95,0,start,end,e.up);ctx.stroke();}
 }else if(e.kind==='impact'){const r=e.radius*(1.15-f*.55);ctx.lineWidth=2.5*f+1;ctx.beginPath();for(let k=0;k<5;k++){const a=k*TAU/5;ctx.moveTo(e.x+Math.cos(a)*r*.25,e.y+Math.sin(a)*r*.25);ctx.lineTo(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r);}ctx.stroke();}else if(e.kind==='bolt'){ctx.shadowColor=e.color;ctx.shadowBlur=12;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(e.x,e.y-18);let dx=e.x2-e.x,dy=e.y2-e.y;for(let j=1;j<=5;j++){let k=j/5;ctx.lineTo(e.x+dx*k+(j!==5?Math.sin(j*24)*8:0),e.y+dy*k-18);}ctx.stroke();}else if(e.kind==='warning'){ctx.globalAlpha=.5+.35*Math.sin(f*20);ctx.strokeStyle='#ff7964';ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.x,e.y,e.radius,0,TAU);ctx.stroke();ctx.fillStyle='#ff391133';ctx.fill();ctx.globalAlpha=.38;ctx.beginPath();ctx.arc(e.x,e.y,e.radius*(1-f),0,TAU);ctx.fillStyle='#ff634a';ctx.fill();}else{ctx.shadowColor=e.color;ctx.shadowBlur=12;let radius=e.radius*(.35+.65*(1-f));ctx.lineWidth=e.kind==='blast'?12*f+2:4*f+1;ctx.beginPath();ctx.arc(e.x,e.y,radius,0,TAU);ctx.stroke();if(e.kind==='blast'){ctx.globalAlpha=f*.17;ctx.fill();}}ctx.restore();}
   ctx.textAlign='center';for(const t of r.texts){ctx.font='900 '+(t.size||18)+'px system-ui';ctx.globalAlpha=Math.min(1,t.t*4);ctx.lineWidth=t.size>=24?4:3;ctx.strokeStyle='#152015';ctx.strokeText(t.text,t.x,t.y);ctx.fillStyle=t.color;ctx.fillText(t.text,t.x,t.y);}ctx.globalAlpha=1;
 }else{sprite('slime',-105,55,83,1,.85);sprite('goblin',111,-40,90,-1,.85)}
 ctx.restore();
}
function frame(now){let elapsed=Math.min(.4,Math.max(0,(now-last)/1000));last=now;if(mode==='playing'){while(elapsed>0&&mode==='playing'){const dt=Math.min(.035,elapsed);tick(dt);elapsed-=dt;}syncHUD();}draw();if(toastUntil&&now>=toastUntil){$('toast').style.opacity=0;toastUntil=0}requestAnimationFrame(frame);}
showBest();setMode('title');requestAnimationFrame(frame);
