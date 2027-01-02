const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const nodes=new Map();function node(){return {classList:{toggle(){}},style:{},textContent:'',innerHTML:'',children:[],previousElementSibling:{},addEventListener(){},replaceChildren(){this.children=[]},append(v){this.children.push(v)},getBoundingClientRect(){return {width:390,height:844,left:0,top:0}},getContext(){return {}},setPointerCapture(){}}}
const c={document:{getElementById(id){if(!nodes.has(id))nodes.set(id,node());return nodes.get(id)},addEventListener(){},createElement(){return node()}},window:{addEventListener(){}},Image:class{},localStorage:{getItem(){return null},setItem(){}},devicePixelRatio:1,performance:{now:()=>0},requestAnimationFrame(){},console,Math};
vm.createContext(c);vm.runInContext(fs.readFileSync('dist/game.js','utf8'),c);
const test=(name,code)=>{assert.equal(vm.runInContext(code,c),true,name);console.log('PASS',name)};
test('run start', 'start(); mode==="playing"&&run.enemies.length===5&&run.p.hp===120');
test('kill and XP create', 'let e=run.enemies[0];hit(e,999);e.dead&&run.kills===1&&run.gems.length>=1');
test('loot pickup buffs', 'let power=run.p.damage;getLoot({kind:"gear",tier:"purple"});run.loot===1&&run.p.damage===power+5');
test('upgrade pause and choice', 'run.xp=run.nextXP;openUpgrade();let pick=run.choice[0];choose(pick.id);mode==="playing"&&run.level===2&&run.upgrades[pick.id]===1');
test('dash and burst', 'dash();burst();run.p.dashCd>0&&run.p.inv>0&&run.p.burstCd>0');
test('boss spawn at 90 seconds', 'run.time=89.98;run.eliteAt=999;run.spawn=999;tick(.035);run.bossSpawned&&run.enemies.some(x=>x.boss)');
test('boss victory ends run', 'hit(run.enemies.find(x=>x.boss),99999);tick(.03);mode==="end"&&run.bossDead');
test('restart clears old run', 'start();run.level===1&&run.kills===0&&run.loot===0&&run.time===0');
test('player defeat', 'run.p.hp=0;tick(.01);mode==="end"');
test('faster base speed and attack interval','start();run.p.speed===232&&run.p.interval===.46&&run.p.burstMax===7');
test('field tap creates target','setDestinationFromScreen(300,422);run.destination.x>0&&Math.abs(run.destination.y)<1');
test('tap movement arrives and stops','run.enemies=[];run.spawn=999;let target={...run.destination};for(let j=0;j<40;j++)tick(.035);run.destination===null&&Math.abs(run.p.x-target.x)<.1&&Math.abs(run.p.y-target.y)<.1');
test('keyboard overrides target','setDestinationFromScreen(300,600);keys.add("a");tick(.035);keys.clear();run.destination===null');
test('dash cancels target','setDestinationFromScreen(300,500);dash();run.destination===null');

test('boss warning at 80s', 'start();run.time=79.98;run.spawn=999;run.eliteAt=999;tick(.035);run.bossWarning&&!run.bossSpawned');
test('boss spawns once with pressure', 'run.time=89.98;tick(.035);tick(.035);run.enemies.filter(e=>e.boss).length===1&&run.enemies.filter(e=>e.kind==="wolf").length===3');
test('boss telegraphs target and can be dodged', 'let b=run.enemies.find(e=>e.boss);run.enemies=[b];b.x=run.p.x+190;b.y=run.p.y;b.special=0;tick(.035);let h=run.p.hp;let ax=b.attackX,ay=b.attackY;run.p.x=ax-200;run.p.y=ay;for(let k=0;k<32;k++)tick(.035);run.p.hp===h&&b.wind<=0');
test('boss enrages under 45 percent', 'b.hp=b.maxHp*.44;tick(.035);b.enraged&&b.speed===150&&b.damage===40');
test('three minute deadline', 'start();run.time=179.98;run.bossSpawned=true;run.spawn=999;run.eliteAt=999;tick(.035);mode==="end"');
test('mobile viewport camera scale', 'let rectBefore=$("game").getBoundingClientRect;$("game").getBoundingClientRect=()=>({width:360,height:674,left:0,top:0});resize();let okPortrait=vw===360&&vh===674&&Math.abs(scale-360/440)<.001;$("game").getBoundingClientRect=()=>({width:844,height:390,left:0,top:0});resize();let okLandscape=Math.abs(scale-.75)<.001;$("game").getBoundingClientRect=rectBefore;resize();okPortrait&&okLandscape');
test('mobile controls reset on pause', 'start();fieldPointer=2;joystick.id=3;joystick.x=1;setDestinationFromScreen(280,310);pause();fieldPointer===null&&joystick.id===null&&joystick.x===0&&run.destination===null');

test('wide portrait webview camera', 'let initialRect=$("game").getBoundingClientRect;$("game").getBoundingClientRect=()=>({width:980,height:1830,left:0,top:0});resize();let wideOK=Math.abs(scale-980/440)<.001;$("game").getBoundingClientRect=initialRect;resize();wideOK');

test('downward chop selects five frames', 'start();run.enemies=[];run.spawn=999;spawnEnemy("slime",false,50);let foe=run.enemies[0];foe.x=run.p.x+60;foe.y=run.p.y;foe.hp=999;run.p.crit=0;automaticAttack();let attackFrames=[0,.25,.45,.7,.9].map(t=>{run.p.slashTime=run.p.slashDuration*(1-t);return heroPose(run.p).frame});attackFrames.join(",")==="0,1,2,3,4"&&heroPose(run.p).set==="attack"&&heroPose(run.p).face===1');
test('damage occurs once at contact, not windup', 'let hpBefore=foe.hp;advanceStrike(run.p.slashDuration*.39);let noEarly=foe.hp===hpBefore;advanceStrike(run.p.slashDuration*.02);let impact=foe.hp===hpBefore-run.p.damage;advanceStrike(1);noEarly&&impact&&foe.hp===hpBefore-run.p.damage');
test('upward slash alternates with downward', 'automaticAttack();let upFrames=[0,.25,.45,.7,.9].map(t=>{run.p.slashTime=run.p.slashDuration*(1-t);return heroPose(run.p).frame});upFrames.join(",")==="5,6,7,8,9"&&run.effects.at(-1).up&&run.p.nextSlash===0');
test('attack faces left without rotation', 'run.p.slashAngle=Math.PI;heroPose(run.p).face===-1&&!("angle" in heroPose(run.p))');
test('fast attack retains full chop sequence', 'advanceStrike(1);run.p.interval=.2;automaticAttack();run.p.slashDuration<.2&&run.p.slashDuration>0&&run.p.pendingStrike.remaining<run.p.slashDuration');
test('dodge cancels pending attack, retains V8 roll', 'keys.add("d");dash();keys.clear();run.p.pendingStrike===null&&heroPose(run.p).frame===5&&heroPose(run.p).set===undefined');
test('dodge selects five frames including inverted roll', 'start();run.enemies=[];run.spawn=999;keys.add("d");dash();keys.clear();tick(.035);let ghost=run.effects.some(e=>e.kind==="ghost");let dodgeFrames=[0,.24,.45,.68,.92].map(t=>{run.p.dodgeTime=DODGE_MOTION*(1-t);return heroPose(run.p).frame});ghost&&dodgeFrames.join(",")==="5,6,7,8,9"&&heroPose(run.p).face===1&&!("angle" in heroPose(run.p))');
test('motion returns to ready frame', 'run.enemies=[];run.spawn=999;for(let k=0;k<15;k++)tick(.035);run.p.dodgeTime===0&&run.p.slashTime===0&&heroPose(run.p).frame===0');
test('V8 dodge atlas cells unchanged and in bounds', 'MOTION_CELLS.length===10&&MOTION_CELLS.every(([x,y,w,h,ax,ay])=>x>=0&&y>=0&&x+w<=1774&&y+h<=887&&ax>=0&&ax<=w&&ay>=0&&ay<=h)');

test('all ten combo atlas cells are in bounds', 'SLASH_CELLS.length===10&&SLASH_CELLS.every(([x,y,w,h,ax,ay])=>x>=0&&y>=0&&x+w<=1774&&y+h<=887&&ax>=0&&ax<=w&&ay>=0&&ay<=h)');
test('hero renderer selects dedicated attack and original roll atlases', 'let calls=[];Object.assign(ctx,{save(){},restore(){},translate(){},scale(){},drawImage(...args){calls.push(args)},rotate(){throw new Error("unexpected rotating hero")}});Object.assign(images["hero-slash"],{complete:true,naturalWidth:1774});Object.assign(images["hero-motion"],{complete:true,naturalWidth:1774});sprite("hero",0,0,82,1,1,{set:"attack",frame:7,face:1});sprite("hero",0,0,82,1,1,{frame:7,face:1});calls[0][0]===images["hero-slash"]&&calls[1][0]===images["hero-motion"]&&calls[0][1]===SLASH_CELLS[7][0]&&calls[1][1]===MOTION_CELLS[7][0]');
