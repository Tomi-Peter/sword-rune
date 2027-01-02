'use strict';
const $=id=>document.getElementById(id),TAU=Math.PI*2,clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),rand=(a,b)=>a+Math.random()*(b-a),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const canvas=$('arena'),ctx=canvas.getContext('2d',{alpha:false});
const images={};for(const name of ['hero','hero-motion','hero-slash','hero-walk','hero-slash-body','hero-walk-body','hero-roll-body','slime','goblin','wolf','boss','rock','pine','flowers','mushroom','meadow','forest','ruins','sanctum','weapon-0','weapon-1','weapon-2','weapon-3','fx-spin-cut','fx-wave','fx-thunder','fx-dash','stage-actors','stage-terrain','class-gear']){const img=new Image;img.src='art/'+name+'.webp'+(name.endsWith('-body')?'?v=14':name==='hero-slash'||name==='hero-walk'?'?v=12':'');images[name]=img;}
let vw=420,vh=740,scale=1,dpr=1,mode='title',last=performance.now(),toastUntil=0,run=null,keys=new Set(),joystick={x:0,y:0,id:null},shake=0,fieldPointer=null,thunderAim=null,selectedClass='sword';
const FIELD_CHUNK=650,BOSS_AT=90,RUN_LIMIT=180,WAVE_SECONDS=30,SLASH_MOTION=.23,SLASH_HIT_PHASE=.24,DODGE_MOTION=.36,SPIN_MOTION=.48,AUTO_CHOICE_SECONDS=2,MIN_LEVEL_GAP=8;
const REGIONS=[
 {name:'고요한 숲',art:'meadow',base:'#627a3b',shade:'rgba(27,41,20,.13)',mobs:['slime','goblin','wolf'],boss:'룬 수호자 엔트',bossArt:'boss'},
 {name:'깊은 숲',art:'forest',base:'#294c38',shade:'rgba(7,31,23,.14)',mobs:['wolf','goblin','golem'],boss:'가시뿔 숲의 군주',bossArt:'stag'},
 {name:'고대 유적',art:'ruins',base:'#5c6556',shade:'rgba(19,26,23,.12)',mobs:['golem','wisp','goblin'],boss:'고대 석상 수호자',bossArt:'sentinel'},
 {name:'룬의 성역',art:'sanctum',base:'#343150',shade:'rgba(18,8,38,.08)',mobs:['wisp','golem','wolf'],boss:'심연의 룬 기사',bossArt:'runeknight'},
 {name:'황혼 협곡',art:'stage-terrain',tile:0,base:'#86533d',shade:'rgba(50,20,12,.11)',mobs:['drake','wolf','golem'],boss:'황혼의 화염룡',bossArt:'wyvern'},
 {name:'새벽의 등대',art:'stage-terrain',tile:1,base:'#667f8b',shade:'rgba(12,39,62,.08)',mobs:['golem','wisp','drake'],boss:'새벽의 빛 수호자',bossArt:'dawn'}
];
const CLASSES={
 sword:{name:'검사',art:'hero',hp:120,damage:27,range:36,interval:.46,speed:232,desc:'근접 검격 · 회전 검기 · 검기 파동 · 천뢰 낙검 · 경공'},
 mage:{name:'마법사',art:'mage',hp:95,damage:25,range:210,interval:.66,speed:220,desc:'원거리 마력탄 · 서리 결계 · 화염구 · 번개 폭풍 · 점멸'},
 archer:{name:'궁수',art:'archer',hp:105,damage:22,range:245,interval:.45,speed:248,desc:'빠른 화살 · 화살 난사 · 관통 사격 · 화살비 · 후방 도약'}
};
// Atlas cell coordinates are rendered without changing the original sword/rune files.
const ACTOR_CELLS={mage:[0,0],archer:[1,0],golem:[2,0],wisp:[3,0],drake:[0,1],spirit:[1,1],stag:[2,1],sentinel:[3,1],runeknight:[0,2],wyvern:[1,2],dawn:[2,2],potion:[3,2]};
const META_KEY='rune-rush-meta-v1',BEST_KEY='rune-rush-best-v1';
const META_UPGRADES=[{id:'attack',name:'공격력',desc:'+3 / 단계',baseCost:70},{id:'health',name:'최대 체력',desc:'+10 / 단계',baseCost:60},{id:'speed',name:'이동 속도',desc:'+5 / 단계',baseCost:80}];
function loadMeta(){try{const q=JSON.parse(localStorage.getItem(META_KEY)||'{}');return {gold:Math.max(0,Math.floor(Number(q.gold)||0)),attack:clamp(Math.floor(Number(q.attack)||0),0,15),health:clamp(Math.floor(Number(q.health)||0),0,15),speed:clamp(Math.floor(Number(q.speed)||0),0,15)}}catch{return {gold:0,attack:0,health:0,speed:0}}}
let meta=loadMeta();
function saveMeta(){try{localStorage.setItem(META_KEY,JSON.stringify(meta));return true}catch{return false}}
function stageProgress(r){return (r.cycle-1)*6+r.stage;}
function stageLabel(r){return r.cycle+'회차 · '+r.stage+'/6 · '+REGIONS[r.region].name;}
function stageScale(r){return 1+(r.stage-1)*.24+(r.cycle-1)*1.50;}
function bossScale(r){return 1+(r.stage-1)*.38+(r.cycle-1)*2.35;}
function stageMob(r){const list=REGIONS[r.region].mobs,t=r.time,q=Math.random();return list[t<15?0:t<30?(q<.65?0:1):t<60?(q<.25?0:q<.7?1:2):(q<.15?0:q<.55?1:2)];}
const SKILLS={
 spin:{name:'회전 검기',cd:5,base:70,scale:1.45,range:84,color:'#ffdc83'},
 wave:{name:'검기 파동',cd:4,base:60,scale:1.30,range:245,color:'#89f5ed'},
 thunder:{name:'천뢰 낙검',cd:10,base:145,scale:2.0,range:92,color:'#d9b2ff'}
};
// Stable slot IDs preserve the existing controls, while class kits have independent behavior.
const CLASS_SKILLS={
 sword:{...SKILLS,dash:{name:'경공',cd:2.5,color:'#a5ddff',desc:'앞으로 구르며 회피'}},
 mage:{
  spin:{name:'서리 결계',cd:5.5,base:58,scale:1.10,range:106,color:'#91e8ff',desc:'주변에 서리 결계 · 이동 둔화',kind:'frost'},
  wave:{name:'화염구',cd:3.7,base:69,scale:1.55,range:258,area:65,color:'#ff9965',desc:'날아가 충돌한 지점에서 폭발',kind:'fireball'},
  thunder:{name:'번개 폭풍',cd:10,base:49,scale:.74,range:102,hits:3,color:'#d4b0ff',desc:'지정 영역에 세 번 번개',kind:'storm'},
  dash:{name:'점멸',cd:4.0,color:'#9ac9ff',desc:'이동 방향으로 순간이동'}
 },
 archer:{
  spin:{name:'화살 난사',cd:4.8,base:24,scale:.58,range:238,hits:2,color:'#9be1a1',desc:'전방 부채꼴 다섯 발',kind:'fan'},
  wave:{name:'관통 사격',cd:4,base:75,scale:1.55,range:315,color:'#ffdb8a',desc:'직선으로 여러 적 관통',kind:'pierce'},
  thunder:{name:'화살비',cd:9,base:38,scale:.69,range:105,hits:3,color:'#7ef1cb',desc:'지정 범위에 화살 세 차례',kind:'rain'},
  dash:{name:'후방 도약',cd:3.0,color:'#aff3a7',desc:'가까운 적 반대 방향으로 도약'}
 }
};
function classSkills(p){return CLASS_SKILLS[p?.classId]??CLASS_SKILLS.sword;}
function skillBase(p,id){return classSkills(p)[id];}
const WEAPONS=[
 {id:0,name:'철검',rarity:'기본',color:'#f1d49c',attack:0,speed:1,crit:0,range:0},
 {id:1,name:'서리결 검',color:'#8cf6ff',attack:7,speed:.94,crit:.02,range:22},
 {id:2,name:'천뢰 검',color:'#d9b2ff',attack:6,speed:.83,crit:.07,range:7},
 {id:3,name:'홍염 대검',color:'#ffad6a',attack:15,speed:1.06,crit:.04,range:12}
];
const CLASS_WEAPONS={
 sword:WEAPONS,
 mage:[
 {id:0,name:'참나무 지팡이',rarity:'기본',color:'#f1d49c',attack:0,speed:1,crit:0,range:0},
 {id:1,name:'서리 지팡이',color:'#8cf6ff',attack:8,speed:.94,crit:.02,range:20},
 {id:2,name:'천뢰 지팡이',color:'#d9b2ff',attack:8,speed:.83,crit:.05,range:8},
 {id:3,name:'홍염 지팡이',color:'#ffad6a',attack:17,speed:1.08,crit:.04,range:10}],
 archer:[
 {id:0,name:'훈련용 활',rarity:'기본',color:'#f1d49c',attack:0,speed:1,crit:0,range:0},
 {id:1,name:'서리 장궁',color:'#8cf6ff',attack:7,speed:.96,crit:.025,range:30},
 {id:2,name:'폭풍 활',color:'#d9b2ff',attack:6,speed:.80,crit:.075,range:12},
 {id:3,name:'홍염 장궁',color:'#ffad6a',attack:13,speed:1.02,crit:.05,range:18}]
};
function weaponForClass(classId,id){return {...(CLASS_WEAPONS[classId]??WEAPONS)[id],classId};}
function newSkills(){return Object.fromEntries(Object.keys(SKILLS).map(k=>[k,{cd:0,power:1,cdMult:1,rangeMult:1}]));}
function effectiveDamage(p){return p.damage+p.weapon.attack;}
function effectiveInterval(p){return Math.max(.10,p.interval*p.weapon.speed);}
function effectiveRange(p){return p.classId&&p.classId!=='sword'?Math.min(300,p.range+Math.round(p.weapon.range*.55)):Math.min(60,p.range+Math.round(p.weapon.range*.20));}
function bladeScale(p){if(!p)return 1;return p.classId==='mage'||p?.classId==='archer'?1:effectiveRange(p)/36;}
function bodyRadius(e){return Math.max(8,e.size*.25);}
function distanceToSegment(x,y,ax,ay,bx,by){const vx=bx-ax,vy=by-ay,t=clamp(((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy||1),0,1);return Math.hypot(x-ax-t*vx,y-ay-t*vy);}
function bladeContact(p,e,face,kind=p.nextSlash){if(dist(p,e)>effectiveRange(p)+bodyRadius(e))return false;const x=e.x-p.x,y=e.y-p.y-e.size*.40,r=bodyRadius(e);for(const frame of [kind*5,kind*5+1,kind*5+2,kind*5+3,kind*5+4]){const b=spinBladeGeometry({frame,face},p.weapon,82,bladeScale(p));if(distanceToSegment(x,y,b.hx,b.hy,b.hx+b.dx,b.hy+b.dy)<=r)return true;}return false;}
function effectiveCrit(p){return Math.min(.90,p.crit+p.weapon.crit);}
function skillInfo(p,id){const d=skillBase(p,id),v=p.skills[id];return {name:d.name,kind:d.kind,damage:Math.round((d.base+effectiveDamage(p)*d.scale)*v.power),cd:Math.max(1,d.cd*v.cdMult),range:(d.range+p.weapon.range*.35)*v.rangeMult,area:d.area?d.area*v.rangeMult:undefined,hits:d.hits||1,color:d.color};}
function skillPowerUpgrade(key,name,icon,color){return {id:key+'Power',name,icon,color,max:3,skill:true,desc:SKILLS[key].name+' 피해 +25%, 범위 +8%.',apply:p=>{p.skills[key].power+=.25;p.skills[key].rangeMult+=.08}};}
function skillCooldownUpgrade(key,name,icon,color){return {id:key+'Cd',name,icon,color,max:3,skill:true,desc:SKILLS[key].name+' 재사용 대기 15% 감소.',apply:p=>{p.skills[key].cdMult*=.85;p.skills[key].cd=Math.min(p.skills[key].cd,skillInfo(p,key).cd)}};}
// Generate only nearby terrain cells. Returning to a cell restores identical scenery.
const sceneryCache=new Map();
function sceneryChunk(cx,cy){const key=cx+','+cy;if(sceneryCache.has(key))return sceneryCache.get(key);let seed=(Math.imul(cx,73856093)^Math.imul(cy,19349663)^1452)>>>0;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};const items=[];
 for(let i=0;i<19;i++){const x=(cx+random())*FIELD_CHUNK,y=(cy+random())*FIELD_CHUNK,q=random(),size=q<.22?65+random()*35:28+random()*23;if(Math.hypot(x,y)>100)items.push({x,y,k:q<.22?'pine':q<.46?'rock':q<.76?'flowers':'mushroom',size,order:i});}
 sceneryCache.set(key,items);if(sceneryCache.size>64)sceneryCache.delete(sceneryCache.keys().next().value);return items;}
function sceneryNear(p,w,h){const out=[];for(let cy=Math.floor((p.y-h/2-120)/FIELD_CHUNK);cy<=Math.floor((p.y+h/2+120)/FIELD_CHUNK);cy++)for(let cx=Math.floor((p.x-w/2-120)/FIELD_CHUNK);cx<=Math.floor((p.x+w/2+120)/FIELD_CHUNK);cx++)for(const o of sceneryChunk(cx,cy)){if(Math.abs(o.x-p.x)<w/2+100&&Math.abs(o.y-p.y)<h/2+120)out.push(o);}return out;}
const UPGRADES=[
 {id:'edge',name:'파쇄검',icon:'✦',color:'#ffd27c',max:5,desc:'기본 피해 +9, 적을 빠르게 베어냅니다.',apply:p=>p.damage+=9},
 {id:'speed',name:'검의 질주',icon:'ϟ',color:'#7ddcff',max:4,desc:'공격 간격 17% 감소.',apply:p=>p.interval*=.83},
 {id:'reach',name:'선풍의 칼날',icon:'◉',color:'#b0e9a4',max:4,desc:'공격 범위 +8, 동시 타격 적 +1.',apply:p=>{p.range+=8;p.targets++}},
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
function upgradesFor(p){if(!p||p.classId==='sword')return UPGRADES;const mage=p.classId==='mage',kit=classSkills(p);return UPGRADES.map(u=>{
 for(const key of Object.keys(SKILLS)){if(u.id===key+'Power')return {...u,name:kit[key].name+' · 증폭',desc:kit[key].name+' 피해 +25%, 범위 +8%.',color:kit[key].color};if(u.id===key+'Cd')return {...u,name:kit[key].name+' · 속전',desc:kit[key].name+' 재사용 대기 15% 감소.',color:kit[key].color};}
 if(u.id==='edge')return {...u,name:mage?'마력 증폭':'강궁 연마',desc:'기본 공격 피해 +9.'};
 if(u.id==='speed')return {...u,name:mage?'마력 순환':'연사 훈련'};
 if(u.id==='reach')return {...u,name:mage?'마력 확장':'사거리 확장'};
 if(u.id==='quick')return {...u,name:mage?'마력 이동':'민첩한 발놀림',desc:'이동 속도 +16%, '+kit.dash.name+' 재사용 대기 감소.'};
 return u;});}
function createRun(){const job=CLASSES[selectedClass]??CLASSES.sword;return {stage:1,cycle:1,elapsed:0,clearCount:0,clearStarted:false,bossLoot:false,bossLootDeadline:null,rewardChoices:[],banked:false,hitFlash:0,bossIntro:0,nextPotionAt:18,projectiles:[],skillShots:[],nextId:1,time:0,spawn:0,eliteAt:30,bossWarning:false,bossSpawned:false,bossDead:false,kills:0,gold:0,loot:0,dropCount:0,pendingItem:null,pendingResolveAt:null,combo:0,comboTimer:0,bestCombo:0,region:0,regionTimer:1.8,pendingCasts:[],level:1,xp:0,nextXP:18,nextUpgradeAt:MIN_LEVEL_GAP,upgrades:{},enemies:[],gems:[],effects:[],texts:[],p:{classId:selectedClass,x:0,y:0,hp:job.hp+meta.health*10,maxHp:job.hp+meta.health*10,speed:job.speed+meta.speed*5,damage:job.damage+meta.attack*3,range:job.range,targets:2,interval:job.interval,attackCd:.25,dashCd:0,dashMax:CLASS_SKILLS[selectedClass].dash.cd,dashSpeed:730,skills:newSkills(),weapon:weaponForClass(selectedClass,0),magnet:52,crit:.1,flame:0,lightning:0,orbit:0,orbitCd:0,leech:0,goldBonus:1,face:1,lastX:0,lastY:-1,inv:0,dashTime:0,slashTime:0,slashDuration:SLASH_MOTION,slashAngle:0,slashKind:0,nextSlash:0,skillPoseTime:0,skillPoseKind:0,spinFace:1,guardTime:0,walkPhase:0,moving:false,pendingStrike:null,dodgeTime:0,dodgeX:0,dodgeY:-1,ghostCd:0},choice:[],upgradeDeadline:null,recommendedId:null,currentWave:1,destination:null};}
function resize(){const rect=$('game').getBoundingClientRect();vw=Math.max(1,rect.width);vh=Math.max(1,rect.height);dpr=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(vw*dpr);canvas.height=Math.round(vh*dpr);scale=clamp((vw>vh&&vh<600)?Math.min(vw/440,vh/520):vw/440,.66,vw<=vh?2.65:1.32);}
window.addEventListener('resize',resize);resize();
if(typeof ResizeObserver!=='undefined'){const hudObserver=new ResizeObserver(()=>{const hud=$('hud'),game=$('game');if(!hud.classList.contains('hidden'))game.style.setProperty('--hud-bottom',(hud.getBoundingClientRect().bottom-game.getBoundingClientRect().top)+'px');});hudObserver.observe($('hud'));}
function fmt(t){let n=Math.max(0,Math.ceil(t));return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');}
function show(id,ok){$(id).classList.toggle('hidden',!ok);}
function setMode(m){mode=m;show('titleScreen',m==='title');show('upgradeScreen',m==='upgrade'||m==='reward');show('pauseScreen',m==='pause');show('endScreen',m==='end');show('hud',m!=='title');show('controls',m==='playing');show('hint',m==='playing');if(m!=='playing'){fieldPointer=null;thunderAim=null;resetStick();keys.clear();if(run)run.destination=null;}show('weaponCard',(m==='playing'||m==='stageLoot')&&!!run?.pendingItem);show('comboPanel',m==='playing'&&!!run&&run.combo>=2);show('regionBanner',m==='playing'&&!!run&&run.regionTimer>0);show('clearBanner',m==='stageLoot');show('bossAlert',m==='playing'&&!!run&&run.bossIntro>0);if(m==='pause')renderPause();}
function message(t){$('toast').textContent=t;$('toast').style.opacity=1;toastUntil=performance.now()+1800;}
function resetStick(){joystick={x:0,y:0,id:null};$('stick').style.transform='translate(-50%,-50%)';}
function selectClass(id){if(!CLASSES[id]||mode!=='title')return;selectedClass=id;for(const k of Object.keys(CLASSES)){$('class-'+k).classList.toggle('selected',k===id);$('class-'+k).setAttribute?.('aria-pressed',String(k===id));}$('classDesc').textContent=CLASSES[id].desc;$('titleHero').className='heroBig classPreview '+(id==='sword'?'swordPreview':id==='mage'?'magePreview':'archerPreview');}
function start(){run=createRun();syncSkillLabels(run.p);shake=0;thunderAim=null;lastBuild='';setMode('playing');seedStage();syncHUD();}
function seedStage(){const r=run;for(let i=0;i<5;i++)spawnEnemy(REGIONS[r.region].mobs[0],false,180+i*20);}
function toTitle(){run=null;shake=0;$('hitFlash').style.opacity=0;$('game').classList.toggle('danger',false);$('game').classList.toggle('boss-active',false);setMode('title');showBest();selectClass(selectedClass);}
function readBest(){try{return JSON.parse(localStorage.getItem(BEST_KEY)||'null')}catch{return null}}
function bestLabel(b){return b?(b.cycle||1)+'회차 '+(b.stage||1)+'스테이지 · '+b.kills+' 처치':'기록 없음';}
function showBest(){$('best').textContent='최고 기록 · '+bestLabel(readBest());$('walletTitle').textContent='보유 골드 '+meta.gold;}
function end(win=false,reason=''){if(mode==='end')return;const r=run;setMode('end');let best=readBest(),candidate={stage:r.stage,cycle:r.cycle,kills:r.kills,level:r.level};if(!best||stageProgress(candidate)>stageProgress({stage:best.stage||1,cycle:best.cycle||1})||(stageProgress(candidate)===stageProgress({stage:best.stage||1,cycle:best.cycle||1})&&candidate.kills>best.kills)){best=candidate;try{localStorage.setItem(BEST_KEY,JSON.stringify(best))}catch{}}
 if(!r.banked){r.banked=true;meta.gold+=r.gold;saveMeta();}
 $('endBadge').textContent='RUN COMPLETE';$('endTitle').textContent=reason==='quit'?'도전 종료':r.p.hp<=0?'전투에서 쓰러졌습니다':'시간 초과';$('endSubtitle').textContent=stageLabel(r)+' · 최고 기록 '+bestLabel(best);
 $('endStats').innerHTML='<div><b>'+r.cycle+'회차 '+r.stage+'/6</b>도달 스테이지</div><div><b>'+r.kills+'</b>처치 수</div><div><b>Lv. '+r.level+'</b>최종 레벨</div><div><b>'+r.gold+'</b>획득 골드</div><div><b>'+fmt(r.elapsed)+'</b>생존 시간</div><div><b>'+r.bestCombo+'</b>최고 콤보</div>';
 $('endBuild').textContent=buildLabel(r);renderMeta();
}
function metaPrice(u){return u.baseCost*(meta[u.id]+1);}
function buyMeta(id){if(mode!=='end')return false;const u=META_UPGRADES.find(x=>x.id===id);if(!u||meta[id]>=15||meta.gold<metaPrice(u))return false;meta.gold-=metaPrice(u);meta[id]++;saveMeta();renderMeta();return true;}
function renderMeta(){$('wallet').textContent=meta.gold+' 골드';const a=$('metaOptions');a.replaceChildren();for(const u of META_UPGRADES){const b=document.createElement('button');b.className='metaBuy';b.disabled=meta[u.id]>=15||meta.gold<metaPrice(u);b.textContent=u.name+' Lv.'+meta[u.id]+' · '+u.desc+' · '+(meta[u.id]>=15?'MAX':metaPrice(u)+'G');b.onclick=()=>buyMeta(u.id);a.append(b);}}
function buildLabel(r){return CLASSES[r.p.classId].name+' · Lv.'+r.level+' · '+r.p.weapon.name+' · '+[...upgradesFor(r.p),...EXTRA_REWARDS].filter(u=>r.upgrades[u.id]).map(u=>u.name+' '+r.upgrades[u.id]).join(' · ');}
function renderPause(){$('pauseStage').textContent=stageLabel(run);$('pauseBuild').textContent=buildLabel(run);}
function pause(){if(mode==='playing')setMode('pause');else if(mode==='pause')setMode('playing');}
$('startBtn').onclick=start;$('pauseBtn').onclick=pause;$('resumeBtn').onclick=pause;$('quitBtn').onclick=()=>end(false,'quit');$('restartBtn').onclick=start;$('homeBtn').onclick=toTitle;
for(const id of Object.keys(CLASSES))$('class-'+id).onclick=()=>selectClass(id);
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
function screenPoint(clientX,clientY){const rect=canvas.getBoundingClientRect(),p=run.p;return {x:p.x+(clientX-rect.left-rect.width/2)/scale,y:p.y+(clientY-rect.top-rect.height/2)/scale};}
function limitPoint(point,p,max){const dx=point.x-p.x,dy=point.y-p.y,d=Math.hypot(dx,dy),f=d>max?max/d:1;return {x:p.x+dx*f,y:p.y+dy*f};}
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
function syncSkillLabels(p){const kit=classSkills(p),actions=$('skillActions');actions.setAttribute?.('data-job',p.classId);for(const id of ['spin','wave','thunder','dash']){$(id+'Label').textContent=kit[id].name;$(id+'Btn').setAttribute?.('aria-label',kit[id].name);$(id+'Btn').setAttribute?.('title',kit[id].desc||kit[id].name);show(id+'SwordArt',p.classId==='sword');show(id+'ClassArt',p.classId!=='sword');} $('desktopControls').textContent='WASD / 터치 · 1 '+kit.spin.name+' · 2 '+kit.wave.name+' · 3 '+kit.thunder.name+' · Space '+kit.dash.name;}
function dash(){if(mode!=='playing'||!run||run.p.dashCd>0)return false;const p=run.p,i=input(),l=Math.hypot(i.x,i.y);if(l>.1){p.lastX=i.x/l;p.lastY=i.y/l}run.destination=null;p.dashCd=p.dashMax;p.dashTime=.22;p.dashSpeed=730;p.inv=.47;p.dodgeTime=DODGE_MOTION;p.dodgeX=p.lastX;p.dodgeY=p.lastY;p.ghostCd=0;p.slashTime=0;p.skillPoseTime=0;p.guardTime=0;p.pendingStrike=null;for(const e of run.effects)if(e.kind==='spin')e.cancelled=true;run.effects=run.effects.filter(e=>e.kind!=='slash');
 if(p.classId==='mage'){p.dashTime=0;p.dodgeTime=.22;p.inv=.36;const x=p.x,y=p.y;p.x+=p.lastX*155;p.y+=p.lastY*155;effect('blinkPortal',x,y,.42,{radius:37,color:'#9bd0ff'});effect('blinkPortal',p.x,p.y,.42,{radius:37,color:'#abbdff'});message('점멸!');return true;}
 if(p.classId==='archer'){const foe=run.enemies.filter(e=>!e.dead).sort((a,b)=>dist(p,a)-dist(p,b))[0];const a=foe?Math.atan2(p.y-foe.y,p.x-foe.x):Math.atan2(-p.lastY,-p.lastX);p.dodgeX=Math.cos(a);p.dodgeY=Math.sin(a);p.dashTime=.25;p.dashSpeed=660;p.inv=.42;p.dodgeTime=.31;effect('backstep',p.x,p.y,.42,{radius:70,angle:a,color:'#a6f2a1'});message('후방 도약!');return true;}
 effect('dashBurst',p.x,p.y,.32,{radius:125,angle:Math.atan2(p.dodgeY,p.dodgeX),color:'#91f0ff'});return true;
}
function skillDirection(p){const move=input();if(Math.hypot(move.x,move.y)>.1)return Math.atan2(move.y,move.x);const target=run.enemies.filter(e=>!e.dead).sort((a,b)=>dist(p,a)-dist(p,b))[0];return target?Math.atan2(target.y-p.y,target.x-p.x):Math.atan2(p.lastY,p.lastX);}
function thunderTarget(p,radius){let candidates=run.enemies.filter(e=>!e.dead&&dist(p,e)<=340);if(!candidates.length){const a=skillDirection(p);return limitPoint({x:p.x+Math.cos(a)*145,y:p.y+Math.sin(a)*145},p,340);}if(run.bossSpawned){const boss=candidates.find(e=>e.boss);if(boss)return {x:boss.x,y:boss.y};}let best=candidates[0],score=-1;for(const e of candidates){let n=candidates.filter(o=>dist(e,o)<radius+o.size*.15).length;if(n>score||(n===score&&dist(p,e)<dist(p,best))){best=e;score=n;}}return {x:best.x,y:best.y};}
function skillHit(e,damage,color){if(e.dead)return;if(run.effects.filter(f=>f.kind==='skillImpact').length<12)effect('skillImpact',e.x,e.y-e.size*.28,.38,{radius:Math.max(27,e.size*.58),color});hit(e,damage,false,color);if(!e.dead&&!e.boss){const p=run.p,d=dist(p,e)||1;e.x+=(e.x-p.x)/d*13;e.y+=(e.y-p.y)/d*13;}}
function castSkill(id,point=null){if(mode!=='playing'||!run||!SKILLS[id]||run.p.skills[id].cd>0)return false;const p=run.p,data=skillInfo(p,id);if(p.classId!=='sword')return castClassSkill(id,point,p,data);if(id==='spin'&&p.dodgeTime>0)return false;for(const e of run.effects)if(e.kind==='spin')e.cancelled=true;p.pendingStrike=null;p.slashTime=0;p.skills[id].cd=data.cd;p.skillPoseTime=id==='spin'?SPIN_MOTION:id==='thunder'?.37:.24;if(id==='spin')p.spinFace=p.face||1;p.skillPoseKind=id==='thunder'?2:id==='wave'?1:0;
 const col=id==='spin'?'#ffbd55':id==='wave'?'#53f2ee':'#d9b2ff';
 if(id==='spin'){effect('spin',p.x,p.y,SPIN_MOTION,{radius:data.range,color:col,face:p.spinFace,damage:data.damage,elapsed:0,hitIds:new Set()});shake=Math.max(shake,2);}
 else if(id==='wave'){const angle=skillDirection(p);p.face=Math.cos(angle)<0?-1:1;effect('wave',p.x,p.y,.43,{angle,radius:data.range,color:col,damage:data.damage,travel:0,hitIds:new Set()});}
 else{const target=limitPoint(point??thunderTarget(p,data.range),p,340);run.pendingCasts.push({...target,remaining:.23,radius:data.range,damage:data.damage,color:'#d9b2ff'});effect('thunderMark',target.x,target.y,.23,{radius:data.range,color:'#d9b2ff'});}
 message(SKILLS[id].name+'!');return true;
}
function classSkillHit(e,damage,color,slow=0){if(e.dead)return;hit(e,damage,false,color);if(!e.dead&&slow)e.slow=Math.max(e.slow||0,e.boss?slow*.42:slow);if(run.effects.filter(f=>f.kind==='skillImpact').length<12)effect('skillImpact',e.x,e.y-e.size*.28,.30,{radius:Math.max(20,e.size*.44),color});}
function launchClassShot(p,angle,d,kind,opts={}){run.skillShots.push({kind,x:p.x,y:p.y,ox:p.x,oy:p.y,dx:Math.cos(angle),dy:Math.sin(angle),left:d.range,range:d.range,speed:kind==='fireball'?430:kind==='pierce'?970:710,damage:d.damage,area:d.area,color:d.color,ids:new Set(),width:kind==='pierce'?9:kind==='fireball'?10:4,pierces:kind==='pierce'?6:1,...opts});}
function castClassSkill(id,point,p,d){if(p.dodgeTime>0)return false;p.skills[id].cd=d.cd;p.pendingStrike=null;p.slashTime=0;p.skillPoseTime=.30;p.skillPoseKind=1;const kind=d.kind;
 if(kind==='frost'){effect('frostMark',p.x,p.y,.20,{radius:d.range,color:d.color});run.pendingCasts.push({type:'frost',x:p.x,y:p.y,remaining:.20,radius:d.range,damage:d.damage,color:d.color});}
 else if(kind==='fireball'||kind==='fan'||kind==='pierce'){const a=skillDirection(p);p.face=Math.cos(a)<0?-1:1;if(kind==='fan'){const group=new Map();for(const offset of [-.48,-.24,0,.24,.48])launchClassShot(p,a+offset,d,'fan',{group});}else launchClassShot(p,a,d,kind);}
 else if(kind==='storm'||kind==='rain'){const target=limitPoint(point??thunderTarget(p,d.range),p,340);effect(kind+'Mark',target.x,target.y,1.20,{radius:d.range,color:d.color});for(const t of [.25,.65,1.05])run.pendingCasts.push({...target,type:kind,remaining:t,radius:d.range,damage:d.damage,color:d.color});}
 message(d.name+'!');return true;
}
function classImpact(c){const kind=c.type;effect(kind,c.x,c.y,kind==='frost'?.65:kind==='storm'?.44:.40,{radius:c.radius,color:c.color});if(kind==='storm')shake=Math.max(shake,3);for(const e of run.enemies)if(!e.dead&&dist(c,e)<=c.radius)classSkillHit(e,c.damage,c.color,kind==='frost'?2.2:0);}
function fireImpact(q,x,y){const c={x,y,radius:q.area||65,damage:q.damage,color:q.color,type:'fireBurst'};classImpact(c);shake=Math.max(shake,3);}
function advanceClassShots(dt){const r=run;for(const q of r.skillShots){if(q.left<=0||r.bossDead)continue;const n=Math.min(q.left,q.speed*dt),x=q.x+q.dx*n,y=q.y+q.dy*n;const candidates=r.enemies.filter(e=>!e.dead&&!q.ids.has(e.id)&&(!q.group||(q.group.get(e.id)||0)<2)&&Math.hypot(e.x-q.ox,e.y-q.oy)<=q.range&&((e.x-q.ox)*q.dx+(e.y-q.oy)*q.dy)>=0&&distanceToSegment(e.x,e.y,q.x,q.y,x,y)<=e.size*.17+q.width).map(e=>({e,t:clamp(((e.x-q.x)*q.dx+(e.y-q.y)*q.dy),0,n)})).sort((a,b)=>a.t-b.t);
  if(q.kind==='fireball'){if(candidates.length){const a=candidates[0];fireImpact(q,q.x+q.dx*a.t,q.y+q.dy*a.t);q.left=0;continue;}q.x=x;q.y=y;q.left-=n;if(q.left<=1e-7){fireImpact(q,x,y);q.left=0;}continue;}
  for(const a of candidates){const e=a.e;if(q.group&&(q.group.get(e.id)||0)>=2)continue;q.ids.add(e.id);if(q.group)q.group.set(e.id,(q.group.get(e.id)||0)+1);classSkillHit(e,q.damage,q.color);if(--q.pierces<=0){q.left=0;break;}}
  if(q.left>0){q.x=x;q.y=y;q.left-=n;}
 }r.skillShots=r.skillShots.filter(q=>q.left>1e-7);}
function waveGeometry(radius,progress){const t=clamp(progress,0,1),width=Math.min(100,radius*.40),height=68+42*t,front=24+(radius-24)*t;return {front,width,height,center:front-width*.50};}
function advanceSpinCast(e,dt){const p=run.p;if(e.cancelled||p.skillPoseKind!==0||p.dodgeTime>0){e.cancelled=true;return;}const old=e.elapsed;e.elapsed=Math.min(e.max,e.elapsed+dt);const face=e.face||1;
 for(const [time,direction] of [[SPIN_MOTION*.22,face],[SPIN_MOTION*.72,-face]])if(old<time&&e.elapsed+1e-8>=time){for(const foe of run.enemies){if(foe.dead||e.hitIds.has(foe.id)||dist(p,foe)>e.radius||(foe.x-p.x)*direction< -foe.size*.14)continue;e.hitIds.add(foe.id);skillHit(foe,e.damage,e.color);}}
}
function advanceWaveCast(e,dt){if(e.travel>=1)return;const prev=waveGeometry(e.radius,e.travel);e.travel=clamp(e.travel+dt/e.max,0,1);const next=waveGeometry(e.radius,e.travel),c=Math.cos(e.angle),s=Math.sin(e.angle);
 for(const foe of run.enemies){if(foe.dead||e.hitIds.has(foe.id))continue;const dx=foe.x-e.x,dy=foe.y-e.y,forward=dx*c+dy*s,lateral=Math.abs(-dx*s+dy*c),body=0,half=next.height*.43;if(forward<0||forward>e.radius+body||lateral>half+body)continue;const curve=Math.pow(clamp(lateral/half,0,1),2)*next.width*.38;if(forward>=Math.max(0,prev.front-prev.width*.45-curve-body)&&forward<=next.front-curve+body){e.hitIds.add(foe.id);skillHit(foe,e.damage,e.color);}}
}
function advanceCasts(dt){const r=run;advanceClassShots(dt);for(const e of r.effects.slice()){if(e.kind==='spin')advanceSpinCast(e,dt);else if(e.kind==='wave')advanceWaveCast(e,dt);}for(const c of r.pendingCasts){c.remaining-=dt;if(c.remaining>0)continue;if(c.type){classImpact(c);continue;}effect('thunder',c.x,c.y,.56,{radius:c.radius,color:c.color});shake=Math.max(shake,7);for(const e of r.enemies)if(!e.dead&&dist(c,e)<=c.radius)skillHit(e,c.damage,c.color);}r.pendingCasts=r.pendingCasts.filter(c=>c.remaining>0);}
const TYPES={slime:{hp:41,spd:76,size:48,damage:10,xp:3},goblin:{hp:66,spd:96,size:53,damage:13,xp:4},wolf:{hp:48,spd:139,size:52,damage:12,xp:4},golem:{hp:83,spd:70,size:56,damage:16,xp:5},wisp:{hp:54,spd:125,size:46,damage:13,xp:5},drake:{hp:80,spd:115,size:58,damage:16,xp:5},spirit:{hp:70,spd:118,size:53,damage:17,xp:5},boss:{hp:2400,spd:105,size:132,damage:32,xp:32}};
function spawnEnemy(kind,elite=false,forceDistance){if(!run||(kind!=='boss'&&run.enemies.length>110))return;const p=run.p,ang=rand(0,TAU),radius=forceDistance??Math.min(Math.max(vw,vh)/scale*.58,440)+rand(15,90);let x=p.x+Math.cos(ang)*radius,y=p.y+Math.sin(ang)*radius;
const t=TYPES[kind],difficulty=(1+run.time/210)*stageScale(run),hp=Math.round(t.hp*(kind==='boss'?bossScale(run):difficulty)*(elite?3.7:1));run.enemies.push({id:run.nextId++,x,y,kind,elite,hp,maxHp:hp,speed:t.spd*(elite?.92:1),size:t.size*(elite?1.34:1),damage:Math.round(t.damage*stageScale(run)*(elite?1.5:1)),xp:t.xp*(elite?3:1),face:1,attackCd:rand(.3,.9),hit:0,slow:0,dead:false,boss:kind==='boss',art:kind==='boss'?REGIONS[run.region].bossArt:kind,name:kind==='boss'?REGIONS[run.region].boss:kind,special:1.5,wind:0,pattern:0,enraged:false,attackX:0,attackY:0,attackRadius:0});
}
function rollWeapon(boss=false){const id=1+Math.floor(Math.random()*3),base=weaponForClass(run.p.classId,id),t=run.time,q=Math.random(),rank=boss?2:q<(t>=60?.25:.10)?2:q<.55?1:0;const rarity=['희귀','영웅','전설'][rank],tier=stageProgress(run)-1;return {...base,rarity,name:(rank===2?'전설의 ':rank===1?'각성한 ':'')+base.name,attack:base.attack+rank*5+tier*4,crit:base.crit+rank*.025,range:base.range+rank*5,speed:Math.max(.65,base.speed-rank*.025),rank};}
function maybeDrop(e){const r=run;if(e.boss||e.gearDropped)return;if(e.elite||(r.dropCount<5&&((r.dropCount===0&&r.kills>=8)||Math.random()<.033))){e.gearDropped=true;r.dropCount++;r.gems.push({x:e.x+rand(-15,15),y:e.y+rand(-15,15),kind:'gear',weapon:rollWeapon(),t:0});}}
function dropPotion(x,y){if(run.gems.filter(g=>g.kind==='potion'&&!g.used).length>=3)return false;run.gems.push({x,y,kind:'potion',value:Math.max(24,Math.round(run.p.maxHp*.24)),t:0});return true;}
function potionChance(p){return p.hp/p.maxHp<.30?.16:p.hp/p.maxHp<.55?.09:.022;}
function addCombo(){const r=run;r.combo=r.comboTimer>0?r.combo+1:1;r.comboTimer=3;r.bestCombo=Math.max(r.bestCombo,r.combo);if([10,30,50,100,150].includes(r.combo))message(r.combo+' COMBO!');}
function hit(e,dmg,bonus=false,color=null){if(e.dead)return;e.hp-=dmg;e.hit=.16;float(e.x,e.y-e.size*.62,Math.round(dmg),color||(bonus?'#ffce84':'#fff2c0'),bonus?31:15);
 if(e.hp<=0){e.dead=true;run.kills++;addCombo();let p=run.p;run.gold+=Math.round((e.elite?18:e.boss?100:2)*p.goldBonus);if(p.leech)p.hp=Math.min(p.maxHp,p.hp+p.leech);run.gems.push({x:e.x,y:e.y,kind:'xp',value:e.xp,t:0});effect('death',e.x,e.y,.35,{radius:e.size/2,color:e.elite?'#ffd582':'#adf1d0'});maybeDrop(e);if(!e.boss&&Math.random()<potionChance(p))dropPotion(e.x,e.y);if(e.boss){run.bossDead=true;effect('blast',e.x,e.y,.75,{radius:185,color:'#ffd67b'});message('수호자 격파!');}}}
function attackTargets(p){const ranged=p.classId!=='sword';return run.enemies.filter(e=>!e.dead&&(ranged?dist(p,e)<=effectiveRange(p):(bladeContact(p,e,e.x<p.x?-1:1,0)||bladeContact(p,e,e.x<p.x?-1:1,1)))).sort((a,b)=>dist(p,a)-dist(p,b));}
function automaticAttack(){
 const p=run.p;if(p.dodgeTime>0||p.skillPoseTime>0||p.pendingStrike||run.bossDead)return;
 const near=attackTargets(p);if(!near.length){p.attackCd=.10;return;}
 p.attackCd=effectiveInterval(p);const first=near[0],ang=Math.atan2(first.y-p.y,first.x-p.x);
 p.face=Math.cos(ang)<0?-1:1;p.slashKind=p.classId==='sword'&&!bladeContact(p,first,p.face,p.nextSlash)?1-p.nextSlash:p.nextSlash;p.nextSlash=1-p.slashKind;
 p.slashDuration=Math.min(SLASH_MOTION,effectiveInterval(p)*.94);p.slashTime=p.slashDuration;p.slashAngle=ang;p.guardTime=0;
 p.pendingStrike={remaining:p.slashDuration*SLASH_HIT_PHASE};
 if(p.classId==='sword')effect('slash',p.x,p.y,p.slashDuration,{face:p.face,up:p.slashKind===1,radius:effectiveRange(p),color:p.weapon.color});
}
function basicImpact(e,p){
 const critical=Math.random()<effectiveCrit(p);hit(e,effectiveDamage(p)*(critical?2:1),critical,critical?p.weapon.color:null);effect('impact',e.x,e.y-e.size*.45,.10,{radius:21,color:'#fff2b1'});
 if(p.flame){const radius=44+p.flame*8;effect('blast',e.x,e.y,.25,{radius,color:'#ffa55d'});for(const other of run.enemies)if(!other.dead&&other.id!==e.id&&dist(e,other)<=radius)hit(other,8*p.flame,false,'#ffa55d');}
 if(p.lightning){let from=e;const seen=new Set([e.id]);for(let i=0;i<p.lightning+1;i++){const next=run.enemies.filter(o=>!o.dead&&!seen.has(o.id)&&dist(from,o)<=120).sort((a,b)=>dist(from,a)-dist(from,b))[0];if(!next)break;seen.add(next.id);effect('bolt',from.x,from.y,.21,{x2:next.x,y2:next.y,color:'#baaaff'});hit(next,effectiveDamage(p)*.42+7*p.lightning,false,'#baaaff');from=next;}}
}
function advanceStrike(dt){
 const p=run.p;if(!p.pendingStrike)return;p.pendingStrike.remaining-=dt;
 if(p.pendingStrike.remaining>0)return;p.pendingStrike=null;if(p.dodgeTime>0||run.bossDead)return;
 if(p.classId!=='sword'){const targets=attackTargets(p).slice(0,p.targets);for(const e of targets){const a=Math.atan2(e.y-p.y,e.x-p.x),speed=p.classId==='mage'?520:690;run.projectiles.push({x:p.x,y:p.y,dx:Math.cos(a),dy:Math.sin(a),speed,left:effectiveRange(p),classId:p.classId});}return;}
 const face=Math.cos(p.slashAngle)<0?-1:1,near=run.enemies.filter(e=>!e.dead&&(e.x-p.x)*face>=-bodyRadius(e)*.35&&bladeContact(p,e,face,p.slashKind)).sort((a,b)=>dist(p,a)-dist(p,b));
 for(const e of near.slice(0,p.targets))basicImpact(e,p);
}
function advanceProjectiles(dt){const p=run.p;for(const q of run.projectiles){if(q.left<=0)continue;const n=Math.min(q.left,q.speed*dt),x=q.x+q.dx*n,y=q.y+q.dy*n;const targets=run.enemies.filter(e=>!e.dead&&distanceToSegment(e.x,e.y,q.x,q.y,x,y)<=e.size*.19).sort((a,b)=>dist(q,a)-dist(q,b));if(targets.length){basicImpact(targets[0],p);q.left=0;}else{q.x=x;q.y=y;q.left-=n;}}run.projectiles=run.projectiles.filter(q=>q.left>0);}
// Estimate the value of each *offered* upgrade for the current build and encounter.
// Apply upgrades to an isolated copy so recommendations never mutate the active character.
function combatEstimate(p,boss){
 const damage=effectiveDamage(p),interval=effectiveInterval(p),range=effectiveRange(p),crit=effectiveCrit(p);
 const coverage=boss?1:1+Math.min(3,p.targets-1)*.42;
 let value=damage*(1+crit)/interval*coverage*Math.pow(range/120,boss?.08:.35);
 if(p.flame)value+=8*p.flame/interval*(boss?.20:1.6);
 if(p.lightning)value+=(damage*.42+7*p.lightning)/interval*(boss?.30:Math.min(2.6,p.lightning+1)*.72);
 if(p.orbit)value+=9*p.orbit/.60*(boss?.7:1.4);
 for(const id of Object.keys(SKILLS)){const v=skillInfo(p,id);value+=.65*v.damage*v.hits/v.cd*(boss?1:1.65*Math.pow(v.range/skillBase(p,id).range,.45));}
 return value;
}
function upgradeUtility(u,r){
 const p=r.p,q={...p,weapon:{...p.weapon},skills:Object.fromEntries(Object.entries(p.skills).map(([k,v])=>[k,{...v}]))};
 u.apply(q);
 const boss=r.bossSpawned||r.time>=BOSS_AT-15,remaining=clamp((RUN_LIMIT-r.time)/RUN_LIMIT,0,1),hpRatio=p.hp/p.maxHp,missing=1-hpRatio;
 const oldValue=combatEstimate(p,boss),newValue=combatEstimate(q,boss);
 let score=(newValue-oldValue)/Math.max(1,oldValue);
 // Immediate survival matters more at low health, especially near the boss.
 const healed=Math.min(p.maxHp-p.hp,Math.max(0,q.hp-p.hp))/p.maxHp;
 score+=healed*(.35+2.2*missing)+(q.maxHp-p.maxHp)/p.maxHp*(.23+.17*missing);
 if(u.id==='health'&&hpRatio<=.30)score+=.40;
 score+=(q.leech-p.leech)*(.018+.055*missing)*(boss?.55:1);
 score+=(q.speed/p.speed-1)*(.40+.20*missing)+(p.dashMax-q.dashMax)/p.dashMax*(.23+.24*missing);
 score+=(q.magnet-p.magnet)/35*.105*remaining*(boss?.45:1);
 return score;
}
function recommendUpgrade(r,choices=r.choice){return choices.reduce((best,u)=>!best||upgradeUtility(u,r)>upgradeUtility(best,r)?u:best,null);}
function advanceUpgrade(now){
 if(mode!=='upgrade'||!run?.choice.length||run.upgradeDeadline===null)return false;
 if(now>=run.upgradeDeadline){const u=run.choice.find(u=>u.id===run.recommendedId)??recommendUpgrade(run);if(u){choose(u.id);return true;}return false;}
 const chosen=run.choice.find(u=>u.id===run.recommendedId),seconds=Math.max(1,Math.ceil((run.upgradeDeadline-now)/1000));
 const label=seconds+'초 후 자동 선택 · '+(chosen?.name??'');const el=$('upgradeCountdown');if(el.textContent!==label)el.textContent=label;return false;
}
function openUpgrade(){const r=run;if(mode!=='playing')return;$('upgradeTitle').textContent='새로운 힘을 선택하세요';$('upgradeEyebrow').textContent='LEVEL UP';r.xp-=r.nextXP;r.level++;r.nextXP=Math.round(14+r.level*4.5+r.level*r.level*.24);r.nextUpgradeAt=r.time+MIN_LEVEL_GAP;r.p.hp=Math.min(r.p.maxHp,r.p.hp+9);const pool=upgradesFor(r.p).filter(u=>(r.upgrades[u.id]||0)<u.max);while(pool.length<3){for(const u of EXTRA_REWARDS)if(!pool.some(x=>x.id===u.id))pool.push(u);}const choices=[];const skillPool=pool.filter(u=>u.skill);if(skillPool.length){const u=skillPool[Math.floor(Math.random()*skillPool.length)];choices.push(u);pool.splice(pool.indexOf(u),1);}while(choices.length<3&&pool.length){let u=pool.splice(Math.floor(Math.random()*pool.length),1)[0];choices.push(u)}
 r.choice=choices;r.recommendedId=recommendUpgrade(r,choices)?.id??null;r.upgradeDeadline=performance.now()+AUTO_CHOICE_SECONDS*1000;
 const area=$('options');area.replaceChildren();for(const u of choices){const b=document.createElement('button');b.className='choice'+(u.id===r.recommendedId?' autoChoice':'');b.innerHTML='<span class="choiceIcon" style="color:'+u.color+'">'+u.icon+'</span><span><strong>'+u.name+'</strong><span class="desc">'+u.desc+'</span></span><span class="rank">Lv. '+((r.upgrades[u.id]||0)+1)+'</span>';b.onclick=()=>choose(u.id);area.append(b)}setMode('upgrade');advanceUpgrade(performance.now());syncHUD();}
function choose(id){if(mode==='reward'){const u=run.rewardChoices.find(x=>x.id===id);if(!u)return;applyReward(u);return;}if(mode!=='upgrade')return;let u=run.choice.find(x=>x.id===id);if(!u)return;run.upgrades[u.id]=(run.upgrades[u.id]||0)+1;u.apply(run.p);run.choice=[];run.upgradeDeadline=null;run.recommendedId=null;setMode('playing');if(run.pendingItem)showWeaponCard();syncHUD();message(u.name+' 획득!');}
const EXTRA_REWARDS=[{id:'masterEdge',name:'무공 연마',icon:'✦',color:'#ffd27c',desc:'공격력 +6',max:Infinity,apply:p=>p.damage+=6},{id:'masterHealth',name:'회복의 가호',icon:'♥',color:'#92e4a2',desc:'최대 체력 +12 및 체력 +30',max:Infinity,apply:p=>{p.maxHp+=12;p.hp=Math.min(p.maxHp,p.hp+30)}},{id:'masterSkill',name:'룬 심화',icon:'◆',color:'#c7aaff',desc:'광역 스킬 피해 +12%',max:Infinity,apply:p=>Object.values(p.skills).forEach(s=>s.power+=.12)}];
function startStageClear(){const r=run;if(r.clearStarted)return;r.clearStarted=true;r.clearCount++;r.p.pendingStrike=null;r.pendingCasts=[];r.projectiles=[];r.skillShots=[];r.effects=[];if(r.pendingItem){if(isBetterWeapon())r.p.weapon=r.pendingItem;r.pendingItem=null;r.pendingResolveAt=null;}r.pendingItem=rollWeapon(true);r.loot++;r.bossLoot=true;r.pendingResolveAt=r.time+AUTO_CHOICE_SECONDS;r.bossLootDeadline=performance.now()+AUTO_CHOICE_SECONDS*1000;$('clearText').textContent=stageLabel(r)+' 정복!';setMode('stageLoot');showWeaponCard();syncHUD();}
function finishLoot(){showWeaponCard();if(run.bossLoot){run.bossLoot=false;run.bossLootDeadline=null;openClearReward();}}
function advanceStageLoot(now){if(mode!=='stageLoot'||!run?.bossLoot)return false;if(now>=run.bossLootDeadline){if(isBetterWeapon())equipPending();else dismissPending();return true;}syncWeaponCountdown(now);return false;}
function openClearReward(){const r=run;r.rewardChoices=[...EXTRA_REWARDS];$('upgradeEyebrow').textContent='STAGE CLEAR';$('upgradeTitle').textContent='클리어 보상 선택';$('upgradeCountdown').textContent='하나를 선택하면 다음 스테이지로 이동합니다.';const a=$('options');a.replaceChildren();for(const u of r.rewardChoices){const b=document.createElement('button');b.className='choice';b.innerHTML='<span class="choiceIcon" style="color:'+u.color+'">'+u.icon+'</span><span><strong>'+u.name+'</strong><span class="desc">'+u.desc+'</span></span>';b.onclick=()=>choose(u.id);a.append(b);}setMode('reward');}
function applyReward(u){const r=run;if(mode!=='reward'||!r.rewardChoices.some(x=>x.id===u.id))return false;r.upgrades[u.id]=(r.upgrades[u.id]||0)+1;u.apply(r.p);r.rewardChoices=[];nextStage();return true;}
function nextStage(){const r=run,p=r.p;const gap=Math.max(0,r.nextUpgradeAt-r.time);if(r.stage===6){r.stage=1;r.cycle++;}else r.stage++;Object.assign(r,{region:r.stage-1,time:0,spawn:.35,eliteAt:30,bossWarning:false,bossSpawned:false,bossDead:false,clearStarted:false,bossLoot:false,bossLootDeadline:null,pendingItem:null,pendingResolveAt:null,dropCount:0,nextPotionAt:18,regionTimer:2.5,bossIntro:0,currentWave:1,hitFlash:0,combo:0,comboTimer:0,nextUpgradeAt:gap,enemies:[],gems:[],effects:[],texts:[],projectiles:[],skillShots:[],pendingCasts:[],destination:null});Object.assign(p,{x:0,y:0,inv:1,attackCd:.25,slashTime:0,pendingStrike:null,skillPoseTime:0,dashTime:0,dodgeTime:0,moving:false});shake=0;setMode('playing');seedStage();syncHUD();}
function gearClass(w){return w.classId||'sword';}
function setWeaponIcon(id,w){const el=$(id),job=gearClass(w);el.style.backgroundImage=job==='sword'?'url("art/weapon-'+w.id+'.webp")':'url("art/class-gear.webp")';el.style.backgroundSize=job==='sword'?'contain':'400% 200%';el.style.backgroundPosition=job==='sword'?'center':(w.id/3*100)+'% '+(job==='mage'?'0%':'100%');el.style.filter='drop-shadow(0 0 4px '+w.color+')';}
function drawGearIcon(w,x,y,size){const job=gearClass(w),im=images[job==='sword'?'weapon-'+w.id:'class-gear'];if(!im?.complete||!im.naturalWidth)return false;if(job==='sword')ctx.drawImage(im,x,y,size,size);else{const sw=im.naturalWidth/4,sh=im.naturalHeight/2,ratio=Math.min(size/sw,size/sh),dw=sw*ratio,dh=sh*ratio;ctx.drawImage(im,w.id*sw,(job==='mage'?0:1)*sh,sw,sh,x+(size-dw)/2,y+(size-dh)/2,dw,dh);}return true;}
// Compare expected basic-attack DPS (damage, attack interval and crit), with a modest range bonus.
function weaponScore(p,w){const q={...p,weapon:w};return effectiveDamage(q)*(1+effectiveCrit(q))/effectiveInterval(q)*Math.pow(effectiveRange(q)/Math.max(1,p.range),.25);}
function weaponGain(p,w){return weaponScore(p,w)/weaponScore(p,p.weapon)-1;}
function isBetterWeapon(){return !!run?.pendingItem&&weaponGain(run.p,run.pendingItem)>.01;}
function syncWeaponCountdown(now=performance.now()){const r=run;if(!r?.pendingItem)return;const better=isBetterWeapon(),seconds=Math.max(1,Math.ceil(r.bossLoot?(r.bossLootDeadline-now)/1000:r.pendingResolveAt-r.time-1e-7)),label=seconds+(better?'초 후 자동 장착':'초 후 닫기');const el=$('lootCountdown');if(el.textContent!==label)el.textContent=label;el.classList.toggle('autoEquip',better);}
function dismissPending(){if(!['playing','stageLoot'].includes(mode)||!run?.pendingItem)return false;run.pendingItem=null;run.pendingResolveAt=null;finishLoot();return true;}
function advanceWeapon(){if(mode!=='playing'||!run?.pendingItem)return;if(run.time+1e-7>=run.pendingResolveAt){if(isBetterWeapon())equipPending();else dismissPending();return;}syncWeaponCountdown();}
function showWeaponCard(){const r=run,w=r?.pendingItem;if(!w){show('weaponCard',false);return;}const old=r.p.weapon;setWeaponIcon('lootIcon',w);$('lootRarity').textContent=w.rarity+' '+(gearClass(w)==='mage'?'지팡이':gearClass(w)==='archer'?'활':'무기');$('lootRarity').style.color=w.color;$('lootName').textContent=w.name;$('weaponCard').style.borderColor=w.color;
 const stats=[['공격',w.attack-old.attack,''],['속도',Math.round(100/w.speed-100/old.speed),'%'],['치명',Math.round((effectiveCrit({...r.p,weapon:w})-effectiveCrit(r.p))*100),'%p'],['범위',effectiveRange({...r.p,weapon:w})-effectiveRange(r.p),'']];
 $('lootStats').innerHTML=stats.map(([name,delta,suffix])=>'<span>'+name+' <b class="'+(delta>0?'better':delta<0?'worse':'')+'">'+(delta>0?'+':'')+delta+suffix+'</b></span>').join('');syncWeaponCountdown();show('weaponCard',mode==='playing'||mode==='stageLoot');}
function equipPending(){if(!['playing','stageLoot'].includes(mode)||!run?.pendingItem)return false;const w=run.pendingItem;run.pendingItem=null;run.pendingResolveAt=null;run.p.weapon=w;finishLoot();message(w.name+' 장착!');effect('ring',run.p.x,run.p.y,.5,{radius:85,color:w.color});syncHUD();return true;}
function dismantlePending(){if(!['playing','stageLoot'].includes(mode)||!run?.pendingItem)return false;const w=run.pendingItem;run.pendingItem=null;run.pendingResolveAt=null;run.gold+=8+(w.rank||0)*4;run.xp+=3+(w.rank||0)*2;finishLoot();message('무기 분해 · 경험치 획득');syncHUD();return true;}
$('equipBtn').onclick=equipPending;$('dismantleBtn').onclick=dismantlePending;
function getLoot(g){if(g.kind==='xp'){run.xp+=g.value;return true;}if(g.kind==='potion'){const p=run.p,amount=Math.min(p.maxHp-p.hp,g.value);if(amount<=0)return false;p.hp+=amount;float(p.x,p.y-50,'+'+Math.round(amount),'#9bffae',21);effect('ring',p.x,p.y,.4,{radius:42,color:'#72f5a8'});message('회복 물약 · +'+Math.round(amount));return true;}if(run.pendingItem)return false;run.loot++;run.pendingItem=g.weapon&&gearClass(g.weapon)===run.p.classId?g.weapon:rollWeapon();run.pendingResolveAt=run.time+AUTO_CHOICE_SECONDS;showWeaponCard();return true;}
function tick(dt){
 let r=run,p=r.p;r.time+=dt;r.elapsed+=dt;r.hitFlash=Math.max(0,r.hitFlash-dt);r.bossIntro=Math.max(0,r.bossIntro-dt);advanceWeapon();r.currentWave=Math.min(6,Math.floor(r.time/WAVE_SECONDS)+1);r.regionTimer=Math.max(0,r.regionTimer-dt);r.comboTimer=Math.max(0,r.comboTimer-dt);if(r.comboTimer===0)r.combo=0;shake=Math.max(0,shake-dt*38);
 p.slashTime=Math.max(0,p.slashTime-dt);const prevSkillPose=p.skillPoseTime;p.skillPoseTime=Math.max(0,p.skillPoseTime-dt);if(p.classId==='sword'&&p.skillPoseKind===0&&p.dodgeTime<=0){if(prevSkillPose>SPIN_MOTION*.78&&p.skillPoseTime<=SPIN_MOTION*.78)shake=Math.max(shake,5.5);if(prevSkillPose>SPIN_MOTION*.28&&p.skillPoseTime<=SPIN_MOTION*.28)shake=Math.max(shake,4.0);}p.guardTime=Math.max(0,p.guardTime-dt);p.dodgeTime=Math.max(0,p.dodgeTime-dt);p.ghostCd-=dt;if(p.dashTime>0&&p.ghostCd<=0){p.ghostCd=.045;effect('ghost',p.x,p.y,.2,{pose:heroPose(p),face:p.face,color:'#91f0ff'});}p.attackCd-=dt;p.dashCd=Math.max(0,p.dashCd-dt);for(const v of Object.values(p.skills))v.cd=Math.max(0,v.cd-dt);p.inv=Math.max(0,p.inv-dt);p.dashTime=Math.max(0,p.dashTime-dt);let i=input(),l=Math.hypot(i.x,i.y);
 if(l>.08){p.lastX=i.x/l;p.lastY=i.y/l;if(Math.abs(i.x)>.1)p.face=i.x<0?-1:1}
 const prevX=p.x,prevY=p.y;let vx=p.dashTime>0?p.dodgeX*p.dashSpeed:i.x*p.speed,vy=p.dashTime>0?p.dodgeY*p.dashSpeed:i.y*p.speed;
 if(r.destination&&p.dashTime<=0&&dist(p,r.destination)<=p.speed*dt+4){p.x=r.destination.x;p.y=r.destination.y;r.destination=null;}else{p.x+=vx*dt;p.y+=vy*dt;}
 const traveled=Math.hypot(p.x-prevX,p.y-prevY);p.moving=p.dashTime<=0&&p.dodgeTime<=0&&traveled>.08;if(p.moving)p.walkPhase=(p.walkPhase+traveled/112)%1;else p.walkPhase=0;
 advanceCasts(dt);advanceStrike(dt);advanceProjectiles(dt);if(r.bossDead){startStageClear();return;}if(p.attackCd<=0)automaticAttack();
 if(p.orbit){p.orbitCd-=dt;if(p.orbitCd<=0){p.orbitCd=.60;for(const e of r.enemies)if(!e.dead&&Array.from({length:p.orbit},(_,j)=>{const a=r.time*3.1+j*TAU/p.orbit,d=62+p.orbit*3;return dist(e,{x:p.x+Math.cos(a)*d,y:p.y+Math.sin(a)*d})<=e.size*.20+9}).some(Boolean))hit(e,9*p.orbit,false,'#a4ffe9')}}
 // Remove only distant ordinary enemies, outside the visible area. Preserve boss state and HP.
 const offscreen=Math.hypot(vw/scale,vh/scale)/2+230,farLimit=Math.max(1450,offscreen+600);
 r.enemies=r.enemies.filter(e=>e.boss||dist(p,e)<farLimit);
 const distantBoss=r.enemies.find(e=>e.boss&&!e.dead&&e.wind<=0&&dist(p,e)>farLimit);
 if(distantBoss){const a=Math.atan2(distantBoss.y-p.y,distantBoss.x-p.x);distantBoss.x=p.x+Math.cos(a)*offscreen;distantBoss.y=p.y+Math.sin(a)*offscreen;distantBoss.special=Math.max(distantBoss.special,.8);}
 r.spawn-=dt;if(r.spawn<=0&&!r.bossDead){const t=r.time;const n=t<15?2:t<30?3:t<60?4:t<90?5:6;r.spawn=Math.max(.62,1.40-t/220);for(let k=0;k<n;k++)spawnEnemy(stageMob(r));}
 if(r.time>=r.eliteAt&&!r.bossSpawned){r.eliteAt+=30;spawnEnemy(REGIONS[r.region].mobs[1],true,225);message('정예 몬스터 등장! 장비를 노리세요.');}
 if(r.time>=BOSS_AT-10&&!r.bossWarning&&!r.bossSpawned){r.bossWarning=true;message('경고! 10초 후 '+REGIONS[r.region].boss+' 등장!');}
 if(r.time>=BOSS_AT&&!r.bossSpawned){r.bossSpawned=true;spawnEnemy('boss',false,255);for(let k=0;k<3;k++)spawnEnemy(REGIONS[r.region].mobs[2],false,200+k*18);shake=11;r.bossIntro=2.4;$('toast').style.opacity=0;toastUntil=0;}
 if(r.time>=r.nextPotionAt){r.nextPotionAt=r.time+(p.hp/p.maxHp<.5?12:25);const a=rand(0,TAU),d=rand(75,150);dropPotion(p.x+Math.cos(a)*d,p.y+Math.sin(a)*d);}
 const active=r.enemies.filter(e=>!e.dead);
 for(let j=0;j<active.length;j++){const e=active[j];e.hit=Math.max(0,e.hit-dt);e.slow=Math.max(0,(e.slow||0)-dt);e.attackCd-=dt;let dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;const reach=e.size*.20+13;e.face=dx<0?-1:1;
 if(e.boss){
   if(!e.enraged&&(e.hp<=e.maxHp*.45||r.time>=BOSS_AT+45)){e.enraged=true;e.speed=150;e.damage=Math.round(40*stageScale(r));shake=10;for(let k=0;k<3;k++)spawnEnemy(REGIONS[r.region].mobs[2],false,185+k*20);message('광폭화! 공격이 더 빨라집니다.');}
   if(e.wind>0){e.wind-=dt;if(e.wind<=0){const impact={x:e.attackX,y:e.attackY};effect('blast',impact.x,impact.y,.5,{radius:e.attackRadius,color:'#ff6959'});shake=9;if(dist(p,impact)<e.attackRadius&&p.inv<=0){hurtPlayer(e.damage);}e.special=e.enraged?1.8:3.1;}}
   else{e.special-=dt;if(e.special<=0&&d<340){const targeted=e.pattern++%2===0;e.attackX=targeted?p.x:e.x;e.attackY=targeted?p.y:e.y;e.attackRadius=targeted?(e.enraged?108:94):(e.enraged?160:140);e.wind=e.enraged?.78:1.05;effect('warning',e.attackX,e.attackY,e.wind,{radius:e.attackRadius,color:'#ff745f'});}}
 }
 if(d>reach&&e.wind<=0){let dxn=dx/d,dyn=dy/d;let sepX=0,sepY=0;for(let k=Math.max(0,j-18);k<Math.min(active.length,j+19);k++){let o=active[k];if(o===e)continue;let sx=e.x-o.x,sy=e.y-o.y,sd=Math.hypot(sx,sy);if(sd>0&&sd<27){sepX+=sx/sd*.38;sepY+=sy/sd*.38;}}
 const speed=e.speed*(e.slow>0?(e.boss?.72:.28):1);e.x+=(dxn+sepX)*speed*dt;e.y+=(dyn+sepY)*speed*dt;}
 if(d<reach+2&&e.attackCd<=0&&e.wind<=0){e.attackCd=e.boss?(e.enraged?1.0:1.4):1.25;if(p.inv<=0){hurtPlayer(Math.round(e.damage));}}
 }
 for(const g of r.gems){g.t+=dt;if(g.used||(g.kind==='gear'&&r.pendingItem))continue;let d=dist(p,g);let pull=g.kind==='gear'?p.magnet+22:p.magnet;if(d<pull&&(g.kind!=='potion'||p.hp<p.maxHp)){let speed=260+(pull-d)*3;if(d<17){g.used=getLoot(g)}else{g.x+=(p.x-g.x)/d*Math.min(speed*dt,d);g.y+=(p.y-g.y)/d*Math.min(speed*dt,d)}}}
 r.gems=r.gems.filter(g=>!g.used&&(g.kind==='gear'||g.t<70));r.enemies=r.enemies.filter(e=>!e.dead);r.effects=r.effects.filter(e=>(e.life-=dt)>0);r.texts=r.texts.filter(t=>{t.y-=dt*30;return(t.t-=dt)>0});
 if(p.hp<=0){p.hp=0;syncHUD();end(false);return}if(r.bossDead){startStageClear();return}if(r.time>=RUN_LIMIT){end(false);return}if(r.xp>=r.nextXP&&r.time+1e-7>=r.nextUpgradeAt){openUpgrade();}
}
function hurtPlayer(damage){const p=run.p;if(p.inv>0)return false;p.hp=Math.max(0,p.hp-damage);p.inv=.40;shake=Math.max(shake,7);run.hitFlash=.18;float(p.x,p.y-45,'-'+Math.round(damage),'#ff897b',20);effect('ring',p.x,p.y,.22,{radius:32,color:'#ff6658'});return true;}
let lastHud='',lastBuild='';function syncHUD(){if(!run)return;const r=run,p=r.p;const time=fmt((r.bossSpawned?RUN_LIMIT:BOSS_AT)-r.time),boss=r.enemies.find(e=>e.boss);$('game').classList.toggle('danger',p.hp/p.maxHp<.3||!!boss?.enraged);$('game').classList.toggle('boss-active',!!boss);$('timer').classList.toggle('urgent',r.bossSpawned||r.time>=BOSS_AT-10);$('lv').textContent='Lv. '+r.level;$('hpFill').style.width=(p.hp/p.maxHp*100)+'%';$('hpText').textContent=Math.ceil(Math.max(0,p.hp))+' / '+p.maxHp;$('xpFill').style.width=clamp(r.xp/r.nextXP*100,0,100)+'%';$('timer').textContent=time;$('timer').previousElementSibling.textContent=r.bossSpawned?'남은 시간':'보스까지';$('wave').textContent='S'+r.stage+' · '+r.cycle+'회차';$('stageName').textContent=REGIONS[r.region].name+' · 웨이브 '+r.currentWave+'/6';$('heroPortrait').className='portrait '+(p.classId==='sword'?'swordPreview':p.classId==='mage'?'magePreview':'archerPreview');$('heroJob').textContent=CLASSES[p.classId].name;$('hitFlash').style.opacity=String(r.hitFlash/.18*.65);show('bossAlert',mode==='playing'&&r.bossIntro>0);$('bossAlertName').textContent=REGIONS[r.region].boss;$('kills').textContent=r.kills;$('gold').textContent=r.gold;$('dps').textContent='공격력 '+Math.round(effectiveDamage(p));
 for(const id of [...Object.keys(SKILLS),'dash']){const cd=id==='dash'?p.dashCd:p.skills[id].cd,max=id==='dash'?p.dashMax:skillInfo(p,id).cd;$(id+'Cd').textContent=cd>0?cd.toFixed(1)+'s':'준비';const btn=$(id+'Btn');btn.classList.toggle('cooldown',cd>0);if(btn.lastElementChild)btn.lastElementChild.style.background='conic-gradient(var(--skill-glow) '+(360*(1-clamp(cd/max,0,1)))+'deg, #09101999 0deg)';}
 $('equippedName').textContent=p.weapon.name;setWeaponIcon('equippedIcon',p.weapon);
 $('comboNum').textContent=r.combo;$('comboFill').style.transform='scaleX('+r.comboTimer/3+')';$('comboPanel').classList.toggle('hot',r.combo>=30);show('comboPanel',mode==='playing'&&r.combo>=2);
 $('regionName').textContent=REGIONS[r.region].name;$('regionWave').textContent=r.cycle+'회차 · STAGE '+r.stage+' / 6';show('regionBanner',mode==='playing'&&r.regionTimer>0);show('bossbar',!!boss);if(boss){$('bossName').textContent=(boss.enraged?'광폭화 · ':'')+boss.name;$('bossFill').style.width=boss.hp/boss.maxHp*100+'%';$('bossHpText').textContent=Math.max(0,Math.ceil(boss.hp)).toLocaleString('ko-KR')+' / '+boss.maxHp.toLocaleString('ko-KR');}
 const sig=JSON.stringify(r.upgrades);if(sig!==lastBuild){lastBuild=sig;$('buildbar').innerHTML=[...upgradesFor(p),...EXTRA_REWARDS].filter(u=>r.upgrades[u.id]).slice(0,7).map(u=>'<span class="buff" style="color:'+u.color+'"><span class="buffIcon">'+u.icon+'</span><span class="buffName"> '+u.name+'</span><span class="buffRank"> '+r.upgrades[u.id]+'</span></span>').join('');}}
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
 if(p.skillPoseTime>0&&p.skillPoseKind===0)return spinPoseAt(1-p.skillPoseTime/SPIN_MOTION,p.spinFace||p.face||1);
 if(p.skillPoseTime>0){let f=p.skillPoseKind===2?(p.skillPoseTime>.14?9:p.skillPoseTime>.07?7:8):(p.skillPoseTime>.14?2:p.skillPoseTime>.06?3:4)+p.skillPoseKind*5;return {set:'attack',frame:f,face:p.face};}
 if(p.slashTime>0){const t=clamp(1-p.slashTime/(p.slashDuration||SLASH_MOTION),0,1),dir=Math.cos(p.slashAngle),frame=t<.085?0:t<.20?1:t<.42?2:t<.70?3:4;return {set:'attack',frame:p.slashKind*5+frame,face:Math.abs(dir)>.1?Math.sign(dir):p.face};}
 if(p.moving)return {set:'walk',frame:1+Math.min(3,Math.floor(p.walkPhase*4)),face:p.face};
 return {set:'walk',frame:5,face:p.face};
}
// Separate, reusable weapon sprites. Each pose records the actual clenched-hand anchor and blade direction.
const SLASH_GRIPS=[
 [174,152,47,66],[530,145,420,34],[942,275,1051,359],[1296,302,1391,399],[1612,310,1716,402],
 [204,744,311,830],[572,701,688,652],[945,607,1047,495],[1285,620,1380,533],[1570,624,1455,529]
];
const WALK_UNIT=470;
const WALK_CELLS=[
 [0,0,512,512,267,484],[512,0,512,512,244,480],[1024,0,512,512,237,478],
 [0,512,512,512,268,478],[512,512,512,512,249,478],[1024,512,512,512,250,478]
];
const WALK_BODY_CELLS=[
 [0,0,512,512,267,484],[512,0,512,512,232,480],[1024,0,512,512,221,478],
 [0,512,512,512,268,478],[512,512,512,512,230,478],[1024,512,512,512,227,478]
];
const WALK_GRIPS=[
 [210,311,130,453],[685,312,825,405],[1200,311,1339,410],
 [242,820,375,922],[706,812,835,917],[1188,816,1305,927]
];
const ROLL_GRIPS=[
 [224,307,340,415],[543,123,449,27],[976,201,963,30],[1284,313,1378,427],[1610,314,1725,417],
 [170,742,286,717],[552,748,642,816],[936,738,827,678],[1187,748,1294,716],[1565,735,1675,705]
];
// Exact 224px equipment art: hand pivot and sword tip for the iron, frost, thunder, and flame swords.
const WEAPON_ART_GEOMETRY=[
 [64,171,188,16,1],[64,170,193,15,1.04],[63,172,186,16,1.04],[64,175,188,15,1.18]
];
function drawHeldWeapon(atlas,cell,k,grip,weapon){
 const im=images['weapon-'+weapon.id],meta=WEAPON_ART_GEOMETRY[weapon.id];if(!grip||!meta||!im?.complete||!im.naturalWidth)return;
 const [sx,sy,sw,sh,ax,ay]=cell,[gx,gy,tx,ty]=grip,[ix,iy,itx,ity,size]=meta;
 const x=(gx-sx-ax)*k,y=(gy-sy-ay)*k;
 const vx=tx-gx,vy=ty-gy,ivx=itx-ix,ivy=ity-iy;
 const ratio=Math.hypot(vx,vy)*k*size*bladeScale(run?.p)/Math.hypot(ivx,ivy);
 ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(vy,vx)-Math.atan2(ivy,ivx));ctx.scale(ratio,ratio);
 ctx.drawImage(im,-ix,-iy,224,224);ctx.restore();
 // The intact clenched glove is drawn over the handle, not the blade or body.
 ctx.save();ctx.beginPath();ctx.ellipse(x,y,16*k,18*k,0,0,TAU);ctx.clip();
 ctx.drawImage(atlas,sx,sy,sw,sh,-ax*k,-ay*k,sw*k,sh*k);ctx.restore();
}
function sprite(name,x,y,height,face=1,alpha=1,pose=null){
 if(ACTOR_CELLS[name]){const im=images['stage-actors'];if(im?.complete&&im.naturalWidth){const [col,row]=ACTOR_CELLS[name],sw=im.naturalWidth/4,sh=im.naturalHeight/3,ratio=height/sh,width=sw*ratio;ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.scale(face,1);ctx.drawImage(im,col*sw,row*sh,sw,sh,-width/2,-height,width,height);ctx.restore();return;}}

 if(name==='hero'&&pose){const attack=pose.set==='attack',walk=pose.set==='walk',weapon=run?.p.weapon??WEAPONS[0],weaponImage=images['weapon-'+weapon.id];
 const clean=images[attack?'hero-slash-body':walk?'hero-walk-body':'hero-roll-body'];
 const useClean=clean?.complete&&clean.naturalWidth&&weaponImage?.complete&&weaponImage.naturalWidth;
 let atlas=useClean?clean:images[attack?'hero-slash':walk?'hero-walk':'hero-motion'],cells=attack?SLASH_CELLS:walk?(useClean?WALK_BODY_CELLS:WALK_CELLS):MOTION_CELLS,index=pose.frame,unit=attack?SLASH_UNIT:walk?WALK_UNIT:355;
 if(attack&&(!atlas?.complete||!atlas.naturalWidth)){atlas=images['hero-motion'];cells=MOTION_CELLS;index=pose.frame<5?pose.frame:4-(pose.frame-5);unit=355;}
 if(atlas?.complete&&atlas.naturalWidth){const cell=cells[index],[sx,sy,sw,sh,ax,ay]=cell,k=height/unit;ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.scale(pose.face,1);ctx.drawImage(atlas,sx,sy,sw,sh,-ax*k,-ay*k,sw*k,sh*k);if(useClean)drawHeldWeapon(atlas,cell,k,(attack?SLASH_GRIPS:walk?WALK_GRIPS:ROLL_GRIPS)[index],weapon);ctx.restore();return;}}
 const im=images[name];if(!im?.complete||!im.naturalWidth){ctx.fillStyle=name==='hero'?'#f6d798':'#91b36a';ctx.beginPath();ctx.arc(x,y-height*.35,height*.35,0,TAU);ctx.fill();return;}const width=height*im.naturalWidth/im.naturalHeight;ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);ctx.scale(face,1);ctx.drawImage(im,-width/2,-height,width,height);ctx.restore();
}
function shadow(x,y,w,h){ctx.fillStyle='rgba(17,27,15,.38)';ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,TAU);ctx.fill()}
function bar(x,y,w,ratio,color){ctx.fillStyle='#20241c';ctx.fillRect(x-w/2,y,w,5);ctx.fillStyle=color;ctx.fillRect(x-w/2+1,y+1,(w-2)*clamp(ratio,0,1),3)}
function drawTerrain(region,p,w,h,alpha=1){const data=REGIONS[region],im=images[data.art],tx=430,ty=data.tile!==undefined?430:645;ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle=data.base;ctx.fillRect(p.x-w/2-25,p.y-h/2-25,w+50,h+50);
 if(im?.complete&&im.naturalWidth){for(let iy=Math.floor((p.y-h/2-20)/ty);iy<=Math.ceil((p.y+h/2+20)/ty);iy++){for(let ix=Math.floor((p.x-w/2-20)/tx);ix<=Math.ceil((p.x+w/2+20)/tx);ix++){ctx.save();ctx.translate(ix*tx,iy*ty);if(ix%2!==0){ctx.translate(tx,0);ctx.scale(-1,1)}if(iy%2!==0){ctx.translate(0,ty);ctx.scale(1,-1)}if(data.tile!==undefined){const tw=im.naturalWidth/2,th=im.naturalHeight;ctx.drawImage(im,data.tile*tw,0,tw,th,-.5,-.5,tx+1,ty+1);}else ctx.drawImage(im,-.5,-.5,tx+1,ty+1);ctx.restore();}}ctx.fillStyle=data.shade;ctx.fillRect(p.x-w/2-15,p.y-h/2-15,w+30,h+30);}ctx.restore();
}
// V17: layered painted spell sprites, additive highlights and solid debris. All animation is visual.
const SKILL_FX={spin:['#ff912a','#fff2a4'],wave:['#25d9dc','#dbffff'],thunder:['#aa4dff','#fff0ff'],dashBurst:['#41c8ff','#dffcff']};
function fxGlow(x,y,r,col,alpha,flatten=1){ctx.save();ctx.translate(x,y);ctx.scale(1,flatten);ctx.globalAlpha=clamp(alpha,0,1);const g=ctx.createRadialGradient(0,0,0,0,0,Math.max(1,r));g.addColorStop(0,col+'e0');g.addColorStop(.32,col+'88');g.addColorStop(.70,col+'33');g.addColorStop(1,col+'00');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,Math.max(1,r),0,TAU);ctx.fill();ctx.restore();}
function fxPaint(name,x,y,w,h,angle,alpha,blend='source-over'){const im=images['fx-'+name];if(!im?.complete||!im.naturalWidth)return false;ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.globalAlpha=clamp(alpha,0,1);ctx.globalCompositeOperation=blend;ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore();return true;}
function fxDebris(n,r,t,f,col,core,minAngle=0,span=TAU,lift=0){ctx.save();for(let k=0;k<n;k++){const seed=.5+.5*Math.sin(k*19.37+2.1),a=minAngle+(k+.34*Math.sin(k*23))*span/n,d=r*(.13+.96*t)*(.45+.65*seed),x=Math.cos(a)*d,y=Math.sin(a)*d-lift*Math.sin(Math.PI*t)*seed,s=(3.0+seed*7)*(.55+.65*f);ctx.save();ctx.translate(x,y);ctx.rotate(a+t*(2+seed));ctx.globalAlpha=clamp(f*1.55,0,1);ctx.fillStyle=k%3?col:core;ctx.beginPath();ctx.moveTo(s*1.55,0);ctx.lineTo(-s*.52,s*.64);ctx.lineTo(-s*.86,-s*.30);ctx.closePath();ctx.fill();ctx.fillStyle=core;ctx.globalAlpha*=.70;ctx.beginPath();ctx.moveTo(s*1.20,0);ctx.lineTo(-s*.40,s*.30);ctx.lineTo(-s*.42,-s*.21);ctx.closePath();ctx.fill();ctx.restore();}ctx.restore();}
function fxPuffs(n,r,t,f,col,core,angle=0,span=TAU){for(let k=0;k<n;k++){const a=angle+(k+.3*Math.sin(k*12))*span/n,d=r*(.22+.63*t),s=r*(.12+.15*t)*(.7+.3*Math.sin(k*5+2));fxGlow(Math.cos(a)*d,Math.sin(a)*d,s,k%3?col:core,f*.44,.68);}}
function fxBlast(x,y,r,t,f,col,core){fxGlow(x,y,r*(.35+.8*t),col,f*.72,.75);fxGlow(x,y-4,r*.46*(.5+t),core,f*.78,.82);}
const PAINTED_SKILL_KINDS=new Set(['spin','wave','thunderMark','thunder','dashBurst','skillImpact']);
function visualSkillRadius(e){return e.kind==='thunderMark'?e.radius:Math.min(e.radius*.72,Math.min(vw,vh)/scale*.31);}
// Two successive opposing cuts reuse the existing, hand-anchored sword animation.
function spinPoseAt(phase,face){phase=clamp(phase,0,.9999);const second=phase>=.5,local=(phase*2)%1,frame=Math.min(4,Math.floor(local*5));return {set:'attack',frame:frame+(second?5:0),face:second?-face:face};}
function spinBladeGeometry(pose,weapon,height=82,extension=bladeScale(run?.p)){const [sx,sy,sw,sh,ax,ay]=SLASH_CELLS[pose.frame],[gx,gy,tx,ty]=SLASH_GRIPS[pose.frame],k=height/SLASH_UNIT,weaponScale=WEAPON_ART_GEOMETRY[weapon.id][4]*extension;return {hx:(gx-sx-ax)*k*pose.face,hy:(gy-sy-ay)*k,dx:(tx-gx)*k*pose.face*weaponScale,dy:(ty-gy)*k*weaponScale};}
function drawSpinBladeTrail(e){const p=run?.p;if(!p||e.cancelled||p.dodgeTime>0||p.skillPoseTime<=0||p.skillPoseKind!==0)return;const phase=clamp(1-p.skillPoseTime/SPIN_MOTION,0,.9999),local=(phase*2)%1,side=p.spinFace||p.face||1,pose=spinPoseAt(phase,side),b=spinBladeGeometry(pose,p.weapon),angle=Math.atan2(b.dy,b.dx),len=Math.hypot(b.dx,b.dy);
 // Wind-up, very short power cut, then quickly dissipate. No full circle or constant halo.
 const power=clamp((local-.09)/.18,0,1)*clamp((1-local)/.23,0,1);if(power<.025)return;
 const size=Math.min(144,Math.max(100,e.radius*1.32)),width=size*(.84+.16*power),height=width*.88;
 ctx.save();ctx.translate(p.x+b.hx,p.y+b.hy);const art=images['fx-spin-cut'];
 if(art?.complete&&art.naturalWidth){
   // The painted crescent's bright interior at 73% x, 50% y sits exactly on the equipped sword tip.
   ctx.save();ctx.translate(b.dx,b.dy);ctx.rotate(angle-side*.18);ctx.scale(1,side);ctx.globalAlpha=power*.91;ctx.drawImage(art,-width*.73,-height*.50,width,height);ctx.restore();
   // Restrained trailing slice, moving in the same direction as the blade rather than orbiting.
   if(local>.32&&local<.78){ctx.save();ctx.translate(b.dx,b.dy);ctx.rotate(angle-side*.43);ctx.scale(1,side);ctx.globalAlpha=power*.19;ctx.globalCompositeOperation='lighter';ctx.drawImage(art,-width*.69,-height*.49,width*.93,height*.94);ctx.restore();}
 }else{
   // Filled, tapered cutting blade until the texture is loaded; still attached to the exact tip.
   ctx.save();ctx.translate(b.dx,b.dy);ctx.rotate(angle-side*.12);ctx.scale(1,side);const g=ctx.createLinearGradient(-30,-30,24,8);g.addColorStop(0,'#e67a2400');g.addColorStop(.38,'#e8792dcc');g.addColorStop(.88,'#ffcf5b');g.addColorStop(1,'#fff9da');ctx.globalAlpha=power*.86;ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-38,-42);ctx.lineTo(9,-20);ctx.lineTo(27,-3);ctx.lineTo(15,17);ctx.lineTo(-40,39);ctx.lineTo(-5,11);ctx.lineTo(-2,-8);ctx.closePath();ctx.fill();ctx.restore();
 }
 // Blade-contact flash and angular embers move outwards from the sword tip, never a ring around the hero.
 fxGlow(b.dx,b.dy,15,'#ffca6a',power*.55,.80);
 const follow=(local-.12)/.88;
 for(let j=0;j<9;j++){const seed=.5+.5*Math.sin(j*21.7),a=angle-side*(.1+seed*1.65),d=9+follow*(20+38*seed),x=b.dx+Math.cos(a)*d,y=b.dy+Math.sin(a)*d,s=(1.8+seed*4)*(.55+.45*power);ctx.globalAlpha=power*(.36+.64*seed);ctx.fillStyle=j%3?'#ffd15d':'#fff8d8';ctx.beginPath();ctx.moveTo(x+Math.cos(a)*s*2.5,y+Math.sin(a)*s*2.5);ctx.lineTo(x-Math.sin(a)*s*.65,y+Math.cos(a)*s*.65);ctx.lineTo(x-Math.cos(a)*s,y-Math.sin(a)*s);ctx.closePath();ctx.fill();}
 ctx.restore();
}
function drawSkillEffect(e,f){if(e.kind==='spin'){if(run?.p.classId==='sword')drawSpinBladeTrail(e);else if(!e.cancelled){ctx.translate(run.p.x,run.p.y);const a=(e.elapsed/e.max)*TAU;ctx.rotate(a);fxPaint('spin-cut',e.radius*.35,0,e.radius*1.3,e.radius*1.3,0,f);ctx.strokeStyle='#ffdd92';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,e.radius,-1.3,1.3);ctx.stroke();}return;}f=clamp(f,0,1);const t=1-f,r=e.kind==='thunder'||e.kind==='thunderMark'?e.radius:visualSkillRadius(e),q=1-Math.pow(1-t,3),alpha=Math.min(.78,1.25*f);ctx.translate(e.x,e.y);const [col,core]=SKILL_FX[e.kind==='thunderMark'?'thunder':e.kind];
 if(e.kind==='wave'){
   ctx.rotate(e.angle);const g=waveGeometry(e.radius,e.travel||0),a=Math.min(.9,Math.max(.26,f*1.65));
   fxGlow(g.center,0,g.width*.52,col,a*.24,.7);
   fxPaint('wave',g.center,0,g.width,g.height,0,a,'source-over');
   fxPaint('wave',g.center-g.width*.13,0,g.width*.87,g.height*.88,0,a*.24,'lighter');
   ctx.save();ctx.translate(g.center,0);fxDebris(7,g.width*.40,t,f*.65,col,core,-Math.PI/3,2*Math.PI/3,0);ctx.restore();
 }
 else if(e.kind==='thunderMark'){
   fxGlow(0,0,r,col,.14,.85);fxPuffs(4,r*.8,t,.28,col,core,t*2.2);
   ctx.save();ctx.globalAlpha=.52;ctx.strokeStyle=core;ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,0,r,r,0,0,TAU);ctx.stroke();ctx.restore();
 }
 else if(e.kind==='thunder'){
   // Flash and pillar are anchored at the target; then the cloud expands and falls away.
   const height=r*2.55,width=r*(1.40+.36*q);
   fxBlast(0,0,r,t,f*.65,col,core);fxPuffs(7,r,t,f*.68,col,core);
   fxPaint('thunder',0,-height*.40,width,height,0,alpha,'source-over');
   fxPaint('thunder',0,-height*.39,width*.82,height,0,alpha*.24,'lighter');
   fxDebris(17,r,t,f*.75,col,core,0,TAU,39);
 }
 else if(e.kind==='dashBurst'){
   ctx.rotate(e.angle);const x=r*(.25+.35*t);
   fxGlow(x-26,0,42,col,f*.27,.55);
   fxPaint('dash',x-29,0,r*1.8,r*.70,0,alpha,'source-over');
   fxPaint('dash',x-32,0,r*1.8,r*.65,0,alpha*.20,'lighter');
   fxDebris(9,r*.78,t,f*.72,col,core,Math.PI*.70,Math.PI*.60,12);
 }
}
function drawSkillImpact(e,f){const t=1-f,core='#fff9e6';ctx.translate(e.x,e.y-12);fxBlast(0,0,e.radius*.65,t,f*.65,e.color,core);fxDebris(5,e.radius*.70,t,f*.7,e.color,core,0,TAU,12);}
const CLASS_FX=new Set(['frostMark','frost','fireBurst','stormMark','storm','rainMark','rain','blinkPortal','backstep']);
function drawArrow(x,y,angle,length,color,pierce=false){ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.shadowColor=color;ctx.shadowBlur=pierce?8:3;ctx.fillStyle=pierce?'#fff4b7':color;ctx.beginPath();ctx.moveTo(length*.36,0);ctx.lineTo(length*.10,-4);ctx.lineTo(length*.14,-1.2);ctx.lineTo(-length*.60,-1.2);ctx.lineTo(-length*.60,1.2);ctx.lineTo(length*.14,1.2);ctx.lineTo(length*.10,4);ctx.closePath();ctx.fill();ctx.fillStyle=pierce?'#ffcf60':'#79d99c';ctx.beginPath();ctx.moveTo(-length*.42,0);ctx.lineTo(-length*.67,-5);ctx.lineTo(-length*.49,-4);ctx.lineTo(-length*.30,0);ctx.lineTo(-length*.49,4);ctx.lineTo(-length*.67,5);ctx.closePath();ctx.fill();ctx.restore();}
function drawClassShot(q){const a=Math.atan2(q.dy,q.dx);if(q.kind==='fireball'){ctx.save();ctx.translate(q.x,q.y-23);ctx.rotate(a);fxGlow(-9,0,25,'#fa6e24',.80,.68);fxGlow(0,0,17,'#ffb14c',.88,.90);const g=ctx.createLinearGradient(-35,0,9,0);g.addColorStop(0,'#ff3b1300');g.addColorStop(.6,'#ff7127');g.addColorStop(1,'#fff1a0');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-38,0);ctx.lineTo(-10,-8);ctx.lineTo(5,-9);ctx.lineTo(12,0);ctx.lineTo(5,9);ctx.lineTo(-10,8);ctx.closePath();ctx.fill();ctx.fillStyle='#fff7c9';ctx.beginPath();ctx.arc(3,0,6,0,TAU);ctx.fill();ctx.restore();}else{if(q.kind==='pierce'){ctx.save();ctx.translate(q.x,q.y-19);ctx.rotate(a);fxGlow(-20,0,35,'#ffba39',.65,.24);ctx.restore();}drawArrow(q.x,q.y-19,a,q.kind==='pierce'?55:30,q.color,q.kind==='pierce');}}
function drawClassFx(e,f){const t=1-f,r=e.radius,c=e.color;ctx.save();ctx.translate(e.x,e.y);
 if(e.kind.endsWith('Mark')){ctx.globalAlpha=.75;fxGlow(0,0,r,c,.19);ctx.strokeStyle=c;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();for(let i=0;i<12;i++){const a=i*TAU/12+t*.55;ctx.fillStyle=c;ctx.save();ctx.translate(Math.cos(a)*r*.91,Math.sin(a)*r*.91);ctx.rotate(a);ctx.fillRect(-2,-7,4,14);ctx.restore();}}
 else if(e.kind==='frost'){fxGlow(0,0,r,c,f*.55);ctx.strokeStyle='#e7faff';ctx.globalAlpha=f*.8;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();for(let i=0;i<12;i++){const a=i*TAU/12,d=r*(.35+.53*(.5+.5*Math.sin(i*7.3)));ctx.save();ctx.translate(Math.cos(a)*d,Math.sin(a)*d);ctx.rotate(a);ctx.fillStyle=i%2?'#9cddff':'#e4faff';ctx.beginPath();ctx.moveTo(0,-18*(.45+.55*f));ctx.lineTo(8,6);ctx.lineTo(-9,6);ctx.closePath();ctx.fill();ctx.restore();}fxDebris(11,r*.88,t,f,c,'#ffffff');}
 else if(e.kind==='fireBurst'){fxGlow(0,0,r,'#ff652a',f*.78);fxGlow(0,-5,r*.52,'#ffd77b',f*.87,.75);ctx.globalAlpha=f*.83;ctx.strokeStyle='#ffbb64';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,r,0,TAU);ctx.stroke();fxDebris(16,r*.85,t,f,'#ff8a3c','#fff2b8',0,TAU,26);}
 else if(e.kind==='storm'){fxGlow(0,0,r,c,f*.45);for(let i=0;i<4;i++){const a=i*TAU/4+.7,d=r*(i? .55:0),x=Math.cos(a)*d,y=Math.sin(a)*d;ctx.globalAlpha=f;ctx.strokeStyle='#b47aff';ctx.lineWidth=9*f+1;ctx.beginPath();ctx.moveTo(x-16,y-105);ctx.lineTo(x+8,y-74);ctx.lineTo(x-9,y-43);ctx.lineTo(x,y);ctx.stroke();ctx.strokeStyle='#fff0ff';ctx.lineWidth=2.5;ctx.stroke();fxGlow(x,y,19,c,f*.8,.65);}fxDebris(10,r*.85,t,f,c,'#f6e7ff',0,TAU,12);}
 else if(e.kind==='rain'){fxGlow(0,0,r,c,.20*f);for(let i=0;i<13;i++){const a=i*2.39996,d=r*.88*Math.sqrt((i+.5)/13),x=Math.cos(a)*d,y=Math.sin(a)*d;ctx.globalAlpha=f;drawArrow(x-30*f,y-64*f,1.14,29,'#baf5cc');if(f<.5){ctx.strokeStyle='#ddffe6';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,6,0,TAU);ctx.stroke();}}}
 else if(e.kind==='blinkPortal'){fxGlow(0,-10,r,c,f*.75,.75);ctx.globalAlpha=f;ctx.strokeStyle='#b8e8ff';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(0,-13,r*.7,r*.96,0,0,TAU);ctx.stroke();fxDebris(7,r,t,f,c,'#e3faff');}
 else if(e.kind==='backstep'){ctx.rotate(e.angle);fxGlow(24,0,r*.6,c,f*.6,.40);for(let i=0;i<5;i++){ctx.globalAlpha=f*(1-i*.12);ctx.fillStyle='#c0ffbd';ctx.beginPath();ctx.moveTo(40+t*25-i*14,-5-i*2);ctx.lineTo(1-i*13,-14-i*1.5);ctx.lineTo(12-i*13,7+i*4);ctx.closePath();ctx.fill();}}
 ctx.restore();}
function draw(){
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#526f32';ctx.fillRect(0,0,vw,vh);let p=run?.p??{x:0,y:0};let sx=shake>0?rand(-shake,shake):0,sy=shake>0?rand(-shake,shake):0;ctx.save();ctx.translate(vw/2+sx,vh/2+sy);ctx.scale(scale,scale);ctx.translate(-p.x,-p.y);
 let w=vw/scale,h=vh/scale,region=run?.region??0;const blend=1;
 if(blend<1)drawTerrain(region-1,p,w,h,1);drawTerrain(region,p,w,h,blend);
 for(const o of sceneryNear(p,w,h)){if(region>=3&&o.order%3!==0)continue;let kind=region>=4?(o.k==='rock'?'rock':o.k==='flowers'?'flowers':'rock'):region===0?o.k:region===1?(o.k==='flowers'?'pine':o.k):region===2?(o.k==='pine'||o.k==='mushroom'?'rock':o.k):'rock';shadow(o.x,o.y,o.size*.23,5);sprite(kind,o.x,o.y,o.size,1,region===3?.62:.91);}
 if(run){
   const r=run;
   if(thunderAim?.point&&mode==='playing'){const a=thunderAim.point,rad=skillInfo(p,'thunder').range;ctx.save();ctx.fillStyle=skillInfo(p,'thunder').color+'33';ctx.strokeStyle=skillInfo(p,'thunder').color;ctx.lineWidth=2.5;ctx.setLineDash([7,5]);ctx.beginPath();ctx.arc(a.x,a.y,rad,0,TAU);ctx.fill();ctx.stroke();ctx.restore();}
   // V18: paint spell layers on the ground before pickups, characters and their health bars.
   for(const e of r.effects){if(!PAINTED_SKILL_KINDS.has(e.kind)&&!CLASS_FX.has(e.kind))continue;if(Math.abs(e.x-p.x)>w/2+e.radius*2||Math.abs(e.y-p.y)>h/2+e.radius*3)continue;let f=e.life/e.max;ctx.save();if(CLASS_FX.has(e.kind))drawClassFx(e,f);else if(e.kind==='skillImpact')drawSkillImpact(e,f);else drawSkillEffect(e,f);ctx.restore();}
   for(const g of r.gems){if(Math.abs(g.x-p.x)>w/2+25||Math.abs(g.y-p.y)>h/2+25)continue;ctx.save();ctx.translate(g.x,g.y);let bob=Math.sin(g.t*5)*2.5;ctx.translate(0,bob);if(g.kind==='xp'){ctx.fillStyle='#4bdaff';ctx.shadowColor='#4addff';ctx.shadowBlur=11;ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,0);ctx.lineTo(0,7);ctx.lineTo(-5,0);ctx.closePath();ctx.fill();ctx.fillStyle='#c3f7ff';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(3,0);ctx.lineTo(0,5);ctx.closePath();ctx.fill();}else if(g.kind==='potion'){ctx.shadowColor='#ff657e';ctx.shadowBlur=10;const im=images['stage-actors'];if(im?.complete&&im.naturalWidth)sprite('potion',0,5,38,1,1);else{ctx.fillStyle='#ff617b';ctx.fillRect(-7,-17,14,20);ctx.fillStyle='#ffd68b';ctx.fillRect(-4,-22,8,6);}ctx.fillStyle='#fff5e1';ctx.fillRect(-1,-9,3,10);ctx.fillRect(-5,-5,11,3);}else{const col=g.weapon.color;let grad=ctx.createLinearGradient(0,0,0,-75);grad.addColorStop(0,col+'bb');grad.addColorStop(1,col+'00');ctx.fillStyle=grad;ctx.fillRect(-3,-75,6,75);ctx.shadowColor=col;ctx.shadowBlur=10;ctx.fillStyle='#14222d';ctx.beginPath();ctx.arc(0,-7,17,0,TAU);ctx.fill();ctx.strokeStyle=col;ctx.lineWidth=2;ctx.stroke();if(!drawGearIcon(g.weapon,-15,-22,30)){ctx.fillStyle=col;ctx.fillRect(-5,-14,10,14);}}ctx.restore();}
   for(const fx of r.effects)if(fx.kind==='ghost'){const f=fx.life/fx.max;ctx.save();ctx.strokeStyle='#a6f2ff';ctx.globalAlpha=f*.35;ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(fx.x,fx.y,19+10*(1-f),7,0,0,TAU);ctx.stroke();ctx.restore();}
   for(const q of r.projectiles){ctx.save();ctx.translate(q.x,q.y-18);ctx.rotate(Math.atan2(q.dy,q.dx));if(q.classId==='mage'){ctx.shadowColor=p.weapon.id?p.weapon.color:'#bb9bff';ctx.shadowBlur=14;ctx.fillStyle=p.weapon.id?p.weapon.color:'#e9d4ff';ctx.beginPath();ctx.arc(0,0,6,0,TAU);ctx.fill();}else{ctx.strokeStyle='#ffedb6';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(-17,0);ctx.lineTo(5,0);ctx.stroke();ctx.fillStyle='#ffedb6';ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(1,-4);ctx.lineTo(1,4);ctx.closePath();ctx.fill();}ctx.restore();}
   for(const q of r.skillShots)drawClassShot(q);
   const actors=r.enemies.filter(e=>!e.dead).map(e=>({...e,isHero:false})).concat([{...p,size:82,isHero:true}]).sort((a,b)=>a.y-b.y);
   for(const e of actors){if(!e.isHero&&(Math.abs(e.x-p.x)>w/2+150||Math.abs(e.y-p.y)>h/2+180))continue;let y=e.y,bob=mode==='playing'&&!e.isHero?Math.sin(r.time*9+e.x*.05)*2.6:0;shadow(e.x,y,e.size*.24,e.size*.09);if(e.slow>0){ctx.strokeStyle='#a7ecff';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(e.x,y,e.size*.28,e.size*.10,0,0,TAU);ctx.stroke();}if(e.elite){ctx.strokeStyle='#ffd779';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(e.x,y,e.size*.28,e.size*.11,0,0,TAU);ctx.stroke();}if(e.enraged){ctx.strokeStyle='#ff713d';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(e.x,y,e.size*.35,e.size*.14,0,0,TAU);ctx.stroke();}
   let alpha=e.isHero&&p.inv>0&&p.dodgeTime<=0&&Math.sin(r.time*36)>.3?.55:1;sprite(e.isHero?CLASSES[p.classId].art:(e.art||e.kind),e.x,y+bob+(e.isHero&&p.classId!=='sword'&&p.moving?Math.sin(p.walkPhase*TAU)*3:0),e.size,e.face,alpha,e.isHero&&p.classId==='sword'?heroPose(p):null);if(!e.isHero&&(e.hp<e.maxHp||e.elite||e.boss))bar(e.x,y-e.size-7,e.size*.83,e.hp/e.maxHp,e.boss?'#ef6858':e.elite?'#ffd16e':'#ff8270');if(e.isHero){ctx.strokeStyle='#f6d594a0';ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(p.x,p.y+3,23,8,0,0,TAU);ctx.stroke();}}
   if(p.orbit){for(let i=0;i<p.orbit;i++){let a=r.time*3.1+i*TAU/p.orbit,x=p.x+Math.cos(a)*(62+p.orbit*3),y=p.y+Math.sin(a)*(62+p.orbit*3);ctx.save();ctx.shadowColor='#72f6e3';ctx.shadowBlur=13;ctx.fillStyle='#a4ffe9';ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x+6,y);ctx.lineTo(x,y+8);ctx.lineTo(x-6,y);ctx.closePath();ctx.fill();ctx.restore();}}
   for(const e of r.effects){if(e.kind==='ghost'||PAINTED_SKILL_KINDS.has(e.kind)||CLASS_FX.has(e.kind))continue;let f=e.life/e.max;ctx.save();ctx.globalAlpha=Math.min(1,f*1.4);ctx.strokeStyle=e.color;ctx.fillStyle=e.color;ctx.lineCap='round';if(e.kind==='slash'){
 const t=clamp(1-p.slashTime/p.slashDuration,0,1);if((!images['hero-slash']?.complete||!images['hero-slash'].naturalWidth)&&p.slashTime>0&&t>=.10&&t<=.76){const q=clamp((t-.10)/.36,0,1),end=e.up?1.22-q*2.64:-1.42+q*2.64,start=e.up?Math.min(1.28,end+.98):Math.max(-1.48,end-.98),radius=Math.min(64,e.radius*.52);ctx.translate(p.x+(e.face||1)*8,p.y-41);ctx.scale(e.face||1,1);ctx.globalAlpha=Math.min(.85,(1-t)*2.8);ctx.shadowColor=e.color;ctx.shadowBlur=10;ctx.lineWidth=5*(1-q)+2;ctx.beginPath();ctx.ellipse(0,0,radius,radius*.95,0,start,end,e.up);ctx.stroke();ctx.shadowBlur=0;ctx.strokeStyle='#fff8c6';ctx.lineWidth=1.8;ctx.beginPath();ctx.ellipse(0,0,radius,radius*.95,0,start,end,e.up);ctx.stroke();}
 }else if(e.kind==='impact'){const r=e.radius*(1.15-f*.55);ctx.lineWidth=2.5*f+1;ctx.beginPath();for(let k=0;k<5;k++){const a=k*TAU/5;ctx.moveTo(e.x+Math.cos(a)*r*.25,e.y+Math.sin(a)*r*.25);ctx.lineTo(e.x+Math.cos(a)*r,e.y+Math.sin(a)*r);}ctx.stroke();}else if(e.kind==='bolt'){ctx.shadowColor=e.color;ctx.shadowBlur=12;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(e.x,e.y-18);let dx=e.x2-e.x,dy=e.y2-e.y;for(let j=1;j<=5;j++){let k=j/5;ctx.lineTo(e.x+dx*k+(j!==5?Math.sin(j*24)*8:0),e.y+dy*k-18);}ctx.stroke();}else if(e.kind==='warning'){ctx.globalAlpha=.5+.35*Math.sin(f*20);ctx.strokeStyle='#ff7964';ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.x,e.y,e.radius,0,TAU);ctx.stroke();ctx.fillStyle='#ff391133';ctx.fill();ctx.globalAlpha=.38;ctx.beginPath();ctx.arc(e.x,e.y,e.radius*(1-f),0,TAU);ctx.fillStyle='#ff634a';ctx.fill();}else{ctx.shadowColor=e.color;ctx.shadowBlur=12;let radius=e.radius*(.35+.65*(1-f));ctx.lineWidth=e.kind==='blast'?12*f+2:4*f+1;ctx.beginPath();ctx.arc(e.x,e.y,radius,0,TAU);ctx.stroke();if(e.kind==='blast'){ctx.globalAlpha=f*.17;ctx.fill();}}ctx.restore();}
   ctx.textAlign='center';for(const t of r.texts){ctx.font='900 '+(t.size||18)+'px system-ui';ctx.globalAlpha=Math.min(1,t.t*4);ctx.lineWidth=t.size>=24?4:3;ctx.strokeStyle='#152015';ctx.strokeText(t.text,t.x,t.y);ctx.fillStyle=t.color;ctx.fillText(t.text,t.x,t.y);}ctx.globalAlpha=1;
 }else{sprite('slime',-105,55,83,1,.85);sprite('goblin',111,-40,90,-1,.85)}
 ctx.restore();
}
function frame(now){let elapsed=Math.min(.4,Math.max(0,(now-last)/1000));last=now;if(mode==='stageLoot'){advanceStageLoot(now);}else if(mode==='upgrade'){advanceUpgrade(now);}else if(mode==='playing'){while(elapsed>0&&mode==='playing'){const dt=Math.min(.035,elapsed);tick(dt);elapsed-=dt;}syncHUD();}draw();if(toastUntil&&now>=toastUntil){$('toast').style.opacity=0;toastUntil=0}requestAnimationFrame(frame);}
showBest();setMode('title');selectClass(selectedClass);requestAnimationFrame(frame);
