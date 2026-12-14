(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W=960,H=540,$=id=>document.getElementById(id);
  const ARENA={cx:480,cy:270,r:238};
  const ui={health:$('healthFill'),gold:$('goldCount'),cores:$('coreCount'),room:$('roomLabel'),boss:$('bossBar'),bossFill:$('bossFill'),toast:$('toast'),status:$('statusText'),depth:$('footerDepth'),level:$('levelLabel')};
  let state='intro',tick=0,toastTimer=0,soundOn=true,gold=0,cores=0,kills=0,shake=0;
  const dungeonNames=['ASHEN CATACOMBS','HOLLOW RELIQUARY','OBSIDIAN GARDEN','THE SUNKEN HALL','WEEPING CRYPT','EMBER CITADEL','VEIL OF THORNS','CINDER VAULT'];
  const difficulties=[
    {name:'Easy',mult:0.75,enemy:5,gold:35,cores:1,gear:1},
    {name:'Medium',mult:1,enemy:7,gold:60,cores:2,gear:1},
    {name:'Hard',mult:1.35,enemy:9,gold:95,cores:3,gear:2},
    {name:'Extreme',mult:1.8,enemy:11,gold:150,cores:5,gear:3}
  ];
  let powerLevel=1,runGold=0,runCores=0,runKills=0,dungeonIndex=-1,dungeonDeck=[];
  const classes={
    Archer:{icon:'➶',name:'ARCHER',desc:'Medium HP • low defense • high speed • slow, heavy armor-breaking arrows',hp:96,defense:.84,speed:1.12,damage:12,range:190,cooldown:34,dash:12,dashCd:46,color:'#b6d6ff',weapon:'longbow'},
    Gunner:{icon:'⌁',name:'GUNNER',desc:'Low HP • medium defense • high speed • rapid pistols with critical shots',hp:78,defense:.92,speed:1.12,damage:5,range:150,cooldown:10,dash:11,dashCd:50,color:'#ffc680',weapon:'pistols'},
    'Greatsword Knight':{icon:'†',name:'GREATSWORD KNIGHT',desc:'High HP • high defense • slow • extreme close-range cleaves',hp:150,defense:.68,speed:.78,damage:28,range:94,cooldown:46,dash:7,dashCd:66,color:'#d8c5ff',weapon:'greatsword'},
    'Dual-Wielder':{icon:'⚔',name:'DUAL-WIELDER',desc:'Medium HP • low defense • high speed • fast high-damage sword flurries',hp:108,defense:.86,speed:1.14,damage:10,range:72,cooldown:13,dash:13,dashCd:44,color:'#ff9fc7',weapon:'dual'},
    Guardian:{icon:'⬟',name:'GUARDIAN',desc:'High HP • extreme defense • low speed • sword and shield',hp:170,defense:.55,speed:.74,damage:8,range:68,cooldown:26,dash:6,dashCd:72,color:'#86d8ba',weapon:'shield'},
    Assassin:{icon:'◆',name:'ASSASSIN',desc:'Low HP • low defense • extreme speed • dagger, stealth, and poison',hp:68,defense:.88,speed:1.32,damage:4,range:58,cooldown:7,dash:16,dashCd:38,color:'#a4f1dc',weapon:'dagger'},
    'Scythe-Wielder':{icon:'☽',name:'SCYTHE-WIELDER',desc:'Medium HP/defense/speed • fast armor-piercing sweeping attacks',hp:112,defense:.8,speed:1,damage:13,range:112,cooldown:17,dash:10,dashCd:52,color:'#cda0ff',weapon:'scythe'},
    Brawler:{icon:'拳',name:'BRAWLER',desc:'High HP • medium defense/speed • gauntlet punches and steel-boot kicks',hp:138,defense:.76,speed:.98,damage:11,range:64,cooldown:12,dash:12,dashCd:48,color:'#ff9a82',weapon:'fist'},
    Elementalist:{icon:'✧',name:'ELEMENTALIST',desc:'Medium HP/defense/speed • choose two elements for alternating spells',hp:108,defense:.82,speed:1,damage:11,range:155,cooldown:22,dash:10,dashCd:54,color:'#aaddff',weapon:'catalyst'}
  };
  let selectedClass='Archer',playerClass=classes[selectedClass];
  const elements=['Fire','Water','Nature','Earth','Wind','Lightning','Light','Shadow'];
  const elementColors={Fire:'#ff8b72',Water:'#72c9ff',Nature:'#78d89a',Earth:'#c99b68',Wind:'#b8f1df',Lightning:'#f4dc72',Light:'#fff0ad',Shadow:'#b69cff'};
  let selectedElements=['Fire','Lightning'],elementIndex=0;
  let abilityCooldowns=[0,0];
  const keys=Object.create(null),pressed=Object.create(null),touch=Object.create(null);
  let gyroEnabled=false,gyroCalibrated=false,gyroBaseline=null,gyroTilt=null;
  const obstacles=[
    {kind:'rock',x:330,y:205,w:74,h:46},
    {kind:'tree',x:610,y:155,w:50,h:66},
    {kind:'rock',x:650,y:330,w:86,h:52},
    {kind:'tree',x:420,y:355,w:52,h:70},
    {kind:'rock',x:245,y:330,w:58,h:44},
    {kind:'tree',x:565,y:255,w:46,h:62},
    {kind:'rock',x:720,y:205,w:52,h:40}
  ];
  let player,enemies,loot,particles,boss,exit;
  const classPicker=$('classPicker');
  let character={gender:'Wayfarer',hair:'Raven',face:'Still'},equipment={};
  let inventory=[{name:'Iron Shard',icon:'◆',rarity:'COMMON'},{name:'Ashen Thread',icon:'⌁',rarity:'COMMON'}];
  document.querySelectorAll('.menu-tab').forEach(tab=>tab.addEventListener('click',()=>{document.querySelectorAll('.menu-tab,.menu-panel').forEach(el=>el.classList.remove('active'));tab.classList.add('active');$('panel-'+tab.dataset.panel).classList.add('active')}));
  ['gender','hair','face'].forEach(key=>{$(key+'Choice').addEventListener('change',e=>{character[key]=e.target.value;updateCharacterPreview()})});
  function updateCharacterPreview(){const h={Raven:'#332039',Silver:'#d5d8df',Rose:'#9f5f70',Violet:'#8d69b2',Sunlit:'#d8b36a'};const el=$('characterPreview');el.style.setProperty('--hair',h[character.hair]||h.Raven);el.textContent=character.gender==='Feminine'?'♀':character.gender==='Masculine'?'♂':character.gender==='Non-binary'?'◇':'✦'}
  updateCharacterPreview();
  const gearSlotNames=['Headpiece','Gauntlets','Chest piece','Leggings','Boots','Accessory 1','Accessory 2','Accessory 3','Crest 1','Crest 2','Crest 3','Weapon'];
  function renderGear(){const slots=$('gearSlots');slots.innerHTML=gearSlotNames.map(name=>`<button class="gear-slot" data-slot="${name}"><small>${name.toUpperCase()}</small><b>${equipment[name]?.icon||'+'}</b><span>${equipment[name]?.name||'EMPTY'}</span></button>`).join('');$('inventoryGrid').innerHTML=Array.from({length:24},(_,i)=>`<button class="inventory-slot">${inventory[i]?`<b>${inventory[i].icon}</b><small>${inventory[i].name}</small>`:''}</button>`).join('');$('inventoryCount').textContent=inventory.length+' / 24'}
  renderGear();
  function menuStatus(text){$('menuStatus').textContent=text}
  function serializeSave(){return {version:3,selectedClass,selectedElements,character,equipment,inventory,gold,cores,kills,powerLevel,runGold,runCores,runKills,dungeonIndex,dungeonDeck}}
  function applySave(data){if(!data||typeof data!=='object')throw new Error('Invalid save file');if(Array.isArray(data.selectedElements)){const savedElements=data.selectedElements.filter((e,i,a)=>elements.includes(e)&&a.indexOf(e)===i).slice(0,2);selectedElements=[savedElements[0]||'Fire',savedElements[1]||(savedElements[0]==='Lightning'?'Fire':'Lightning')]}if(data.selectedClass&&classes[data.selectedClass])selectClass(data.selectedClass);if(data.character){character={...character,...data.character};['gender','hair','face'].forEach(k=>{if(character[k])$(k+'Choice').value=character[k]});updateCharacterPreview()}if(data.equipment&&typeof data.equipment==='object')equipment=data.equipment;if(Array.isArray(data.inventory))inventory=data.inventory;if(Number.isFinite(data.gold))gold=data.gold;if(Number.isFinite(data.cores))cores=data.cores;if(Number.isFinite(data.kills))kills=data.kills;if(Number.isFinite(data.powerLevel))powerLevel=data.powerLevel;if(Number.isFinite(data.runGold))runGold=Math.max(0,data.runGold);if(Number.isFinite(data.runCores))runCores=Math.max(0,data.runCores);if(Number.isFinite(data.runKills))runKills=Math.max(0,data.runKills);if(Number.isFinite(data.dungeonIndex))dungeonIndex=data.dungeonIndex;if(Array.isArray(data.dungeonDeck)&&data.dungeonDeck.length===4)dungeonDeck=data.dungeonDeck.map((d,i)=>({difficulty:i,name:typeof d?.name==='string'?d.name:dungeonNames[i%dungeonNames.length],power:dungeonPower(difficulties[i])}));renderGear();updateHUD();generateDungeonCards();menuStatus('SAVE RECORD LOADED')}
  $('saveBtn').addEventListener('click',()=>{try{localStorage.setItem('shards-hollow-save',JSON.stringify(serializeSave()));menuStatus('PROGRESS SAVED LOCALLY')}catch(e){menuStatus('SAVE FAILED')}});
  $('loadBtn').addEventListener('click',()=>$('loadFile').click());
  $('loadFile').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{applySave(JSON.parse(await file.text()));}catch(err){menuStatus('COULD NOT LOAD FILE')}e.target.value=''});
  $('exportBtn').addEventListener('click',()=>{const blob=new Blob([JSON.stringify(serializeSave(),null,2)],{type:'application/json'});const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='shards-of-the-hollow-save.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);menuStatus('SAVE EXPORTED')});
  try{const saved=localStorage.getItem('shards-hollow-save');if(saved)applySave(JSON.parse(saved))}catch(e){menuStatus('LOCAL SAVE COULD NOT BE READ')}
  function renderElementPicker(){const box=$('elementOptions');if(!box)return;box.innerHTML=elements.map(el=>`<button type="button" class="element-option ${selectedElements.includes(el)?'selected':''}" data-element="${el}"><b>${el.toUpperCase()}</b></button>`).join('');box.querySelectorAll('[data-element]').forEach(b=>b.addEventListener('click',()=>{const el=b.dataset.element;if(selectedElements.includes(el)){menuStatus('ELEMENT PAIR LOCKED · TWO ELEMENTS REQUIRED')}else{selectedElements[1]=el}renderElementPicker();selectClass('Elementalist');menuStatus(selectedElements.join(' + ').toUpperCase()+' SELECTED')}))}
  renderElementPicker();
  function selectClass(key){selectedClass=key;playerClass=classes[key];$('selectedClassName').textContent=playerClass.name;$('selectedClassDesc').textContent=playerClass.desc;document.querySelectorAll('.class-option').forEach(b=>b.classList.toggle('selected',b.dataset.class===key));$('elementPicker').classList.toggle('hidden',key!=='Elementalist');if(key==='Elementalist')renderElementPicker()}
  Object.keys(classes).forEach(key=>{const c=classes[key],b=document.createElement('button');b.type='button';b.className='class-option';b.dataset.class=key;b.innerHTML=`<span>${c.icon}</span><b>${c.name}</b>`;b.addEventListener('click',()=>selectClass(key));classPicker.appendChild(b)});
  selectClass(selectedClass);
  function resize(){const r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);canvas.width=Math.max(1,Math.round(r.width*d));canvas.height=Math.max(1,Math.round(r.height*d));ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)}
  new ResizeObserver(resize).observe(canvas);resize();
  function makeEnemy(x,y,type,hpScale=1){return{x,y,w:type==='wisp'?28:34,h:type==='wisp'?28:30,type,phase:Math.random()*6,hit:0,alive:true,hp:Math.max(1,Math.round((type==='wisp'?2:1)*hpScale)),vx:0,vy:0}}
  function dungeonHpScale(d){return d.mult*(0.75+powerLevel*.25)}
  function dungeonPower(d){return Math.round(dungeonHpScale(d)*10)}
  function generateDungeonCards(){const list=$('dungeonList');if(!dungeonDeck.length){dungeonDeck=difficulties.map((d,i)=>({difficulty:i,name:dungeonNames[Math.floor(Math.random()*dungeonNames.length)],power:dungeonPower(d)}))}list.innerHTML=dungeonDeck.map((d,i)=>{const difficulty=difficulties[i]||difficulties[0];return `<button class="dungeon-card" data-dungeon="${i}"><span class="dungeon-num">0${i+1}</span><span><b>${d.name}</b><small>${difficulty.name.toUpperCase()} · POWER ${dungeonPower(difficulty)}</small></span><i>ENTER →</i></button>`}).join('');list.querySelectorAll('[data-dungeon]').forEach(b=>b.addEventListener('click',()=>start(Number(b.dataset.dungeon))))}
  generateDungeonCards();
  function reset(difficulty=0){const d=difficulties[difficulty]||difficulties[0];dungeonIndex=difficulty;runGold=0;runCores=0;runKills=0;tick=0;shake=0;const hpScale=d.mult*(0.75+powerLevel*.25);player={x:480,y:430,w:30,h:38,vx:0,vy:0,dashVx:0,dashVy:0,maxHp:playerClass.hp,hp:playerClass.hp,face:1,attack:0,attackCd:0,dash:0,dashCd:0,invuln:0,anim:0,surge:0,fortitude:0,defenseBuff:0,regen:0,stealth:0,smoke:0,regenTick:0};abilityCooldowns=[0,0];elementIndex=0;enemies=[];const slots=[[300,260],[390,145],[610,100],[720,260],[680,420],[285,420],[520,185],[350,500],[750,355],[230,180],[565,350],[430,235]];for(let i=0;i<d.enemy;i++){const s=slots[i%slots.length],jitter=(i%3-1)*18;enemies.push(makeEnemy(Math.max(250,Math.min(710,s[0]+jitter)),Math.max(95,Math.min(445,s[1])),i%3?'slime':'wisp',hpScale))}const bossHp=Math.max(8,Math.round(10*hpScale));boss={x:480,y:90,w:58,h:58,hp:bossHp,max:bossHp,face:-1,attack:0,attackCd:90,alive:true,hitFlash:0};loot=[];particles=[];exit={x:480,y:72};for(let i=0;i<Math.round(8+d.gear*2);i++){let a=i*Math.PI*2/10,r=190+i%2*18;loot.push({x:480+Math.cos(a)*r,y:270+Math.sin(a)*r,type:i%5===0?'core':'gold',bob:Math.random()*6.28,got:false})}updateHUD()}
  function updateHUD(){if(player)ui.health.style.width=Math.max(0,player.hp/player.maxHp*100)+'%';ui.gold.textContent=String(gold).padStart(3,'0');ui.cores.textContent=String(cores).padStart(2,'0');ui.room.innerHTML='01 <em>/ 01</em>';const bossVisible=!!(player&&boss&&boss.alive&&Math.hypot(player.x-boss.x,player.y-boss.y)<210);ui.boss.classList.toggle('active',bossVisible);if(boss&&Number.isFinite(boss.max)&&boss.max>0)ui.bossFill.style.width=(boss.hp/boss.max*100)+'%';else ui.bossFill.style.width='0%';ui.status.textContent='DUNGEON // CIRCULAR ARENA';const dungeonName=dungeonIndex>=0?(dungeonDeck[dungeonIndex]?.name||difficulties[dungeonIndex]?.name||'ASHEN CATACOMBS'):'THE ASHEN CATACOMBS';ui.depth.textContent=dungeonName;ui.level.textContent=dungeonName}
  function showToast(s){ui.toast.textContent=s;ui.toast.classList.add('show');toastTimer=110}
  function finish(win){state=win?'won':'dead';if(win&&dungeonIndex>=0){const d=difficulties[dungeonIndex];const bonusGold=d.gold,bonusCores=d.cores;gold+=bonusGold;cores+=bonusCores;runGold+=bonusGold;runCores+=bonusCores;powerLevel=Math.min(99,powerLevel+.18+d.mult*.12);for(let i=0;i<d.gear;i++){const names=['Ash Blade','Hollow Sigil','Warden Guard','Cinder Ring','Veil Mantle'];inventory.push({name:names[Math.floor(Math.random()*names.length)],icon:'◆',rarity:d.name.toUpperCase()})}inventory=inventory.slice(0,24);renderGear()}$('resultOverlay').classList.remove('hidden');$('resultEmblem').textContent=win?'✦':'☾';$('resultKicker').textContent=win?'RELIC RECOVERED':'RUN ENDED';$('resultTitle').innerHTML=win?'THE HOLLOW<br><span>REMEMBERS</span>':'DARKNESS<br><span>CLAIMS YOU</span>'; $('resultCopy').textContent=win?`Dungeon cleared · +${difficulties[dungeonIndex]?.gear||0} gear · Power ${powerLevel.toFixed(1)}`:'The catacombs keep their secrets. Rise, and try again.';$('resultGold').textContent=runGold;$('resultCores').textContent=runCores;$('resultKills').textContent=runKills}
  function start(difficulty=dungeonIndex>=0?dungeonIndex:0){reset(difficulty);state='playing';$('introOverlay').classList.add('hidden');$('resultOverlay').classList.add('hidden');document.body.classList.remove('paused');showToast(difficulties[difficulty].name.toUpperCase()+' DUNGEON')}
  function togglePause(){if(state==='playing'){state='paused';document.body.classList.add('paused')}else if(state==='paused'){state='playing';document.body.classList.remove('paused')}}
  function regenerateDungeonDeck(){dungeonDeck=difficulties.map((d,i)=>({difficulty:i,name:dungeonNames[Math.floor(Math.random()*dungeonNames.length)],power:dungeonPower(d)}));generateDungeonCards()}
  function chooseNextDungeon(){regenerateDungeonDeck();state='intro';$('resultOverlay').classList.add('hidden');$('introOverlay').classList.remove('hidden');document.body.classList.remove('paused');document.querySelectorAll('.menu-tab,.menu-panel').forEach(el=>el.classList.remove('active'));document.querySelector('[data-panel="play"]').classList.add('active');$('panel-play').classList.add('active');showToast('NEW DUNGEONS GENERATED')}
  function returnToHub(){state='intro';runGold=0;runCores=0;runKills=0;regenerateDungeonDeck();$('resultOverlay').classList.add('hidden');$('introOverlay').classList.remove('hidden');document.body.classList.remove('paused');showToast('RETURNED TO THE HUB')}
  $('againBtn').addEventListener('click',chooseNextDungeon);$('hubBtn').addEventListener('click',returnToHub);$('pauseBtn').addEventListener('click',togglePause);$('soundBtn').addEventListener('click',e=>{soundOn=!soundOn;e.currentTarget.textContent=soundOn?'♫':'♩';showToast(soundOn?'SOUND ON':'SOUND OFF')});
  const keyMap={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',KeyS:'down',ArrowDown:'down',KeyK:'dash',Space:'dash',Digit1:'ability1',Digit2:'ability2'};
  window.addEventListener('keydown',e=>{const a=keyMap[e.code];if(a){e.preventDefault();if(!keys[a])pressed[a]=true;keys[a]=true}if(e.code==='Escape'||e.code==='KeyP'){if(state==='playing'||state==='paused')togglePause()}if(state==='intro'&&e.code==='Enter'&&dungeonDeck.length)start(0)});window.addEventListener('keyup',e=>{let a=keyMap[e.code];if(a)keys[a]=false});
  function orientationAxes(event){let x=event.gamma,y=event.beta;if(!Number.isFinite(x)||!Number.isFinite(y))return null;const angle=((window.screen?.orientation?.angle??window.orientation??0)%360+360)%360;if(angle>=45&&angle<135)[x,y]=[y,-x];else if(angle>=135&&angle<225)[x,y]=[-x,-y];else if(angle>=225&&angle<315)[x,y]=[-y,x];return{x,y}}
  function readOrientation(event){if(!gyroEnabled)return;const axes=orientationAxes(event);if(!axes)return;gyroTilt=axes;if(!gyroCalibrated){gyroBaseline=axes;gyroCalibrated=true;$('gyroStatus').textContent='READY · TILT TO MOVE'}}
  $('gyroBtn').addEventListener('click',async()=>{if(gyroEnabled){if(gyroTilt){gyroBaseline={...gyroTilt};gyroCalibrated=true;$('gyroStatus').textContent='CALIBRATED · TILT TO MOVE'}else $('gyroStatus').textContent='WAITING FOR DEVICE SENSOR…';return}if(!('DeviceOrientationEvent'in window)){$('gyroStatus').textContent='GYRO UNAVAILABLE · USE WASD';return}try{if(typeof DeviceOrientationEvent.requestPermission==='function'){const permission=await DeviceOrientationEvent.requestPermission();if(permission!=='granted')throw new Error('Permission denied')}gyroEnabled=true;window.addEventListener('deviceorientation',readOrientation,{passive:true});$('gyroBtn').textContent='CALIBRATE GYRO';$('gyroStatus').textContent='HOLD STILL TO CALIBRATE…'}catch(error){$('gyroStatus').textContent='GYRO BLOCKED · USE WASD'}});
  document.querySelectorAll('[data-action]').forEach(button=>{const action=button.dataset.action;const down=e=>{e.preventDefault();touch[action]=true;pressed[action]=true};const up=e=>{e.preventDefault();touch[action]=false};button.addEventListener('pointerdown',down);button.addEventListener('pointerup',up);button.addEventListener('pointercancel',up);button.addEventListener('pointerleave',up)});
  function movementVector(){let x=((keys.right||touch.move_right)?1:0)-((keys.left||touch.move_left)?1:0),y=((keys.down||touch.move_down)?1:0)-((keys.up||touch.move_up)?1:0);if(gyroEnabled&&gyroCalibrated&&gyroTilt&&gyroBaseline){const axis=value=>Math.sign(value)*Math.min(1,Math.max(0,(Math.abs(value)-4)/20));x+=axis(gyroTilt.x-gyroBaseline.x);y+=axis(gyroTilt.y-gyroBaseline.y)}const length=Math.hypot(x,y);if(length>1){x/=length;y/=length}return{x,y}}
  function tapped(a){let v=!!pressed[a];pressed[a]=false;return v}
  function rects(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
  function circleContains(x,y,r=ARENA.r){return Math.hypot(x-ARENA.cx,y-ARENA.cy)<=r}
  function lineHitsObstacle(ax,ay,bx,by){const dx=bx-ax,dy=by-ay,len=Math.hypot(dx,dy)||1;for(const o of obstacles){for(let t=0;t<=1;t+=4/len){let x=ax+dx*t,y=ay+dy*t;if(x>=o.x&&x<=o.x+o.w&&y>=o.y&&y<=o.y+o.h)return true}}return false}
  function moveWithCollisions(entity,dx,dy){
    const limit=ARENA.r-10-Math.hypot(entity.w/2,entity.h/2);
    const clampArena=()=>{const cx=entity.x+entity.w/2,cy=entity.y+entity.h/2,dist=Math.hypot(cx-ARENA.cx,cy-ARENA.cy);if(dist>limit){const scale=limit/dist;entity.x=ARENA.cx+(cx-ARENA.cx)*scale-entity.w/2;entity.y=ARENA.cy+(cy-ARENA.cy)*scale-entity.h/2}};
    entity.x+=dx;clampArena();if(obstacles.some(o=>rects(entity,o)))entity.x-=dx;
    entity.y+=dy;clampArena();if(obstacles.some(o=>rects(entity,o)))entity.y-=dy;
    clampArena();
  }
  function burst(x,y,color,n=8){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*5,vy:(Math.random()-.8)*5,life:25+Math.random()*18,color,size:2+Math.random()*3})}
  function hitEnemy(e,damage){if(!e.alive)return;e.hp-=damage;e.hit=12;burst(e.x+e.w/2,e.y+e.h/2,'#e1c4ff',8);if(e.hp<=0){e.alive=false;kills++;runKills++;if(Math.random()<.78)loot.push({x:e.x+e.w/2,y:e.y,type:Math.random()<.17?'core':'gold',bob:0,got:false});showToast('FOE FELLED')}}
  function hitTarget(target,damage,color='#e1c4ff',armorPierce=0){if(target===boss){boss.hp-=Math.max(1,Math.ceil(damage*(1-armorPierce)));boss.hitFlash=10;if(boss.hp<=0){boss.hp=0;boss.alive=false;const d=difficulties[dungeonIndex>=0?dungeonIndex:0];const bossGold=Math.round(60*d.mult),bossCores=Math.max(1,Math.round(d.cores*.75));cores+=bossCores;gold+=bossGold;runCores+=bossCores;runGold+=bossGold;burst(target.x+target.w/2,target.y+target.h/2,color,28);showToast(`WARDEN DEFEATED · +${bossCores} CORES · +${bossGold} GOLD`);updateHUD()}return}hitEnemy(target,Math.max(1,Math.ceil(damage*(1-armorPierce))))}
  function attack(){
    if(player.attackCd>0)return;
    const px=player.x+player.w/2,py=player.y+player.h/2,range=playerClass.range,damage=playerClass.damage*(player.surge>0?1.45:1);
    const targets=[];for(const e of enemies)if(e.alive)targets.push({target:e,d:Math.hypot(e.x+e.w/2-px,e.y+e.h/2-py)});if(boss.alive)targets.push({target:boss,d:Math.hypot(boss.x+boss.w/2-px,boss.y+boss.h/2-py)});targets.sort((a,b)=>a.d-b.d);
    const entry=targets.find(({target,d})=>d<=range+Math.max(target.w,target.h)*.35&&!lineHitsObstacle(px,py,target.x+target.w/2,target.y+target.h/2));
    if(!entry)return;
    let hits=1,hitDamage=damage,armorPierce=0,color=playerClass.color;
    if(selectedClass==='Archer')hitDamage*=1.55;
    if(selectedClass==='Gunner')hitDamage*=Math.random()<.22?2.25:1;
    if(selectedClass==='Greatsword Knight')hitDamage*=1.65;
    if(selectedClass==='Dual-Wielder')hitDamage*=1.12;
    if(selectedClass==='Guardian')hitDamage*=1;
    if(selectedClass==='Assassin')hitDamage*=.72;
    if(selectedClass==='Scythe-Wielder'){hitDamage*=1.18;armorPierce=.35;hits=entry.target===boss?1:2}
    if(selectedClass==='Brawler')hitDamage*=1.08;
    if(selectedClass==='Elementalist'){
      const el=selectedElements[elementIndex%selectedElements.length];elementIndex++;hitDamage*=1.12;color=elementColors[el];
    }
    player.attack=selectedClass==='Greatsword Knight'?22:12;player.attackCd=Math.max(5,Math.round(playerClass.cooldown*(player.surge?0.55:1)));const ex=entry.target.x+entry.target.w/2,ey=entry.target.y+entry.target.h/2;
    burst(ex,ey,color,selectedClass==='Greatsword Knight'?14:7);
    for(let i=0;i<hits;i++)hitTarget(entry.target,hitDamage,color,armorPierce);
    if(selectedClass==='Assassin'&&entry.target.alive){entry.target.poison=180;entry.target.poisonTick=0}
  }
  function useAbility(slot){if(state!=='playing'||abilityCooldowns[slot]>0)return;const cd=abilityCooldowns;const targets=[...enemies.filter(e=>e.alive),...(boss.alive?[boss]:[])];const px=player.x+player.w/2,py=player.y+player.h/2;
    const nearby=targets.filter(t=>Math.hypot(t.x+t.w/2-px,t.y+t.h/2-py)<220);
    if(selectedClass==='Archer'){cd[slot]=slot?260:180;if(slot){player.surge=180;showToast('POWER SHOT · DAMAGE SURGE')}else{player.invuln=70;for(const t of nearby)hitTarget(t,18,'#b6d6ff',.45);showToast('ARMOR-BREAK ARROWS')}}
    else if(selectedClass==='Gunner'){cd[slot]=slot?300:200;for(const t of nearby)hitTarget(t,slot?16:11,'#ffc680',0);showToast(slot?'PISTOL OVERCLOCK':'CRITICAL VOLLEY')}
    else if(selectedClass==='Greatsword Knight'){cd[slot]=slot?330:220;if(slot){player.fortitude=300;showToast('FORTITUDE · DAMAGE RESISTANCE') }else{player.surge=220;for(const t of nearby)hitTarget(t,34,'#d8c5ff',.2);showToast('JUDGMENT CLEAVE')}}
    else if(selectedClass==='Dual-Wielder'){cd[slot]=slot?280:180;player.surge=slot?240:160;for(const t of nearby)for(let i=0;i<3;i++)hitTarget(t,10,'#ff9fc7',0);showToast(slot?'SWORD FLURRY':'TWIN STRIKE')}
    else if(selectedClass==='Guardian'){cd[slot]=slot?420:300;if(slot){player.regen=300;showToast('REGENERATION')}else{player.defenseBuff=300;showToast('SHIELD FORTRESS')}}
    else if(selectedClass==='Assassin'){cd[slot]=slot?300:320;if(slot){player.smoke=240;player.invuln=Math.max(player.invuln,35);for(const t of nearby)hitTarget(t,18,'#a4f1dc',.15);burst(px,py,'#a4f1dc',26);showToast('SMOKE BOMB · POISON CLOUD')}else{player.stealth=240;player.invuln=Math.max(player.invuln,24);showToast('VEIL STEP · STEALTH')}}
    else if(selectedClass==='Scythe-Wielder'){cd[slot]=slot?340:220;for(const t of targets){if(Math.hypot(t.x+t.w/2-px,t.y+t.h/2-py)<190)hitTarget(t,slot?38:24,'#cda0ff',.55)}showToast(slot?'CRITICAL REAP':'WHIRLING ARC')}
    else if(selectedClass==='Brawler'){cd[slot]=slot?300:220;if(slot){player.defenseBuff=260;showToast('IRON GUARD')}else{player.surge=220;for(const t of nearby)hitTarget(t,24,'#ff9a82',0);showToast('POWER COMBO')}}
    else if(selectedClass==='Elementalist'){cd[slot]=slot?320:250;const el=selectedElements[slot]||selectedElements[0];const color=elementColors[el];for(const t of targets){if(Math.hypot(t.x+t.w/2-px,t.y+t.h/2-py)<220)hitTarget(t,el==='Earth'||el==='Light'?30:24,color,el==='Shadow'?.25:0)}showToast(`${el.toUpperCase()} ${slot?'ABILITY II':'ABILITY I'}`)}
  }
  function hurt(dmg,source){if(player.invuln>0)return;let finalDamage=(player.defenseBuff>0||player.fortitude>0)?dmg*.45:dmg;if(player.stealth>0)finalDamage*=.5;finalDamage*=playerClass.defense;player.hp=Math.max(0,player.hp-finalDamage);player.invuln=75;const sourceX=typeof source==='number'?source:(source?.x??player.x);player.vx=player.x<sourceX?-5:5;player.vy=-5;shake=8;burst(player.x+15,player.y+20,'#ff8199',9);if(player.hp<=0)finish(false)}
  function update(){
    if(state!=='playing')return;tick++;const p=player;
    p.anim+=Math.abs(p.vx)+Math.abs(p.vy)*.08+.02;if(p.attackCd>0)p.attackCd--;if(p.attack>0)p.attack--;if(p.invuln>0)p.invuln--;if(p.dashCd>0)p.dashCd--;if(p.dash>0)p.dash--;
    for(const key of ['surge','fortitude','defenseBuff','stealth','smoke'])if(p[key]>0)p[key]--;
    if(p.regen>0){p.regen--;p.regenTick=(p.regenTick||0)+1;if(p.regenTick>=45){p.regenTick=0;p.hp=Math.min(p.maxHp,p.hp+4)}}else p.regenTick=0;
    for(let i=0;i<abilityCooldowns.length;i++)if(abilityCooldowns[i]>0)abilityCooldowns[i]--;
    if(tapped('ability1'))useAbility(0);if(tapped('ability2'))useAbility(1);
    boss.hitFlash=Math.max(0,boss.hitFlash-1);
    let {x:lx,y:ly}=movementVector();
    if(lx||ly){p.face=lx<0?-1:1;p.vx+=lx*.48*playerClass.speed;p.vy+=ly*.48*playerClass.speed}else{p.vx*=.82;p.vy*=.82}
    p.vx=Math.max(-3.7,Math.min(3.7,p.vx));p.vy=Math.max(-3.7,Math.min(3.7,p.vy));
    if(tapped('dash')&&p.dashCd<=0){const dx=lx||(!ly?p.face:0),dy=ly,mag=Math.hypot(dx,dy)||1;p.dash=12;p.dashCd=playerClass.dashCd;p.dashVx=dx/mag*playerClass.dash;p.dashVy=dy/mag*playerClass.dash;p.invuln=Math.max(p.invuln,14);burst(p.x+p.w/2,p.y+p.h/2,playerClass.color,7)}
    moveWithCollisions(p,p.dash>0?p.dashVx:p.vx,p.dash>0?p.dashVy:p.vy);
    attack();
    for(const e of enemies){if(!e.alive)continue;e.phase+=.05;if(e.hit>0)e.hit--;
      if(e.poison>0){e.poison--;e.poisonTick=(e.poisonTick||0)+1;if(e.poisonTick>=30){e.poisonTick=0;hitEnemy(e,3)}}
      let dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy)||1;if(d<170&&!lineHitsObstacle(p.x+p.w/2,p.y+p.h/2,e.x+e.w/2,e.y+e.h/2)){moveWithCollisions(e,dx/d*(e.type==='wisp'?0.65:0.48),dy/d*(e.type==='wisp'?0.65:0.48))}else{e.vx=Math.sin(e.phase)*.25;e.vy=Math.cos(e.phase)*.25;moveWithCollisions(e,e.vx,e.vy)}if(rects(p,e)&&p.invuln<=0)hurt(14,e)}
    if(boss.alive){boss.attackCd--;boss.face=p.x<boss.x?-1:1;let dx=p.x-boss.x,dy=p.y-boss.y,d=Math.hypot(dx,dy)||1;if(d<190){moveWithCollisions(boss,dx/d*.32,dy/d*.32);if(boss.attackCd<=0&&d<95){boss.attack=24;boss.attackCd=110;hurt(22,boss)}}else if(d<260){moveWithCollisions(boss,dx/d*.18,dy/d*.18)}if(boss.attack>0)boss.attack--;if(rects(p,boss)&&p.invuln<=0&&boss.attack===0)hurt(18,boss)}
    for(const item of loot){if(item.got)continue;item.bob+=.08;let box={x:item.x-9,y:item.y-9+Math.sin(item.bob)*4,w:18,h:18};if(rects(p,box)){item.got=true;if(item.type==='core'){cores++;gold+=15;runCores++;runGold+=15;showToast('CORE FOUND · +15 GOLD');burst(item.x,item.y,'#d9b8ff',15)}else{gold+=10;runGold+=10;burst(item.x,item.y,'#ffcf78',5)}}}
    for(const q of particles){q.x+=q.vx;q.y+=q.vy;q.vy+=.12;q.life--}particles=particles.filter(q=>q.life>0);if(shake>0)shake*=.82;
    if(boss.alive===false&&Math.hypot(p.x-exit.x,p.y-exit.y)<38){finish(true)}
    if(toastTimer>0){toastTimer--;if(toastTimer===0)ui.toast.classList.remove('show')}updateHUD();
  }
  function path(points,fill,stroke=null,width=1){ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
  function drawBackground(){
    ctx.fillStyle='#100d18';ctx.fillRect(0,0,W,H);
    const g=ctx.createRadialGradient(ARENA.cx-28,ARENA.cy-48,18,ARENA.cx,ARENA.cy,ARENA.r);
    g.addColorStop(0,'#57445b');g.addColorStop(.64,'#36283d');g.addColorStop(1,'#211828');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(ARENA.cx,ARENA.cy,ARENA.r,0,Math.PI*2);ctx.fill();
    ctx.save();ctx.beginPath();ctx.arc(ARENA.cx,ARENA.cy,ARENA.r-5,0,Math.PI*2);ctx.clip();
    for(let i=0;i<42;i++){
      const a=i*2.399,r=24+(i*47%195),x=ARENA.cx+Math.cos(a)*r,y=ARENA.cy+Math.sin(a)*r;
      ctx.fillStyle=i%3?'#d7c0d00c':'#100d1818';ctx.beginPath();ctx.ellipse(x,y,5+i%8,2+i%4,a,0,Math.PI*2);ctx.fill();
    }
    for(let r=72;r<225;r+=52){ctx.strokeStyle='#e7cce012';ctx.lineWidth=1;ctx.beginPath();ctx.arc(ARENA.cx,ARENA.cy,r,0,Math.PI*2);ctx.stroke()}
    // Cracked flagstones and subtle cavern glow.
    for(let i=0;i<12;i++){const a=i*Math.PI/6;ctx.strokeStyle='#d2b7d00d';ctx.beginPath();ctx.moveTo(ARENA.cx+Math.cos(a)*36,ARENA.cy+Math.sin(a)*36);ctx.lineTo(ARENA.cx+Math.cos(a)*ARENA.r,ARENA.cy+Math.sin(a)*ARENA.r);ctx.stroke()}
    ctx.restore();
    ctx.strokeStyle='#725a78';ctx.lineWidth=14;ctx.beginPath();ctx.arc(ARENA.cx,ARENA.cy,ARENA.r-5,0,Math.PI*2);ctx.stroke();
    ctx.strokeStyle='#c9a9c5';ctx.globalAlpha=.48;ctx.lineWidth=2;ctx.beginPath();ctx.arc(ARENA.cx,ARENA.cy,ARENA.r-12,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
    // Broken stone teeth around the outer rim.
    for(let i=0;i<28;i++){const a=i*Math.PI*2/28,r=ARENA.r+3,x=ARENA.cx+Math.cos(a)*r,y=ARENA.cy+Math.sin(a)*r;ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle=i%2?'#403248':'#58445b';path([[-8,-7],[0,-14],[9,-7],[7,7],[-7,7]],ctx.fillStyle,'#8a6d8d',1);ctx.restore()}
  }
  function drawObstacle(o){
    ctx.save();ctx.translate(o.x,o.y);
    ctx.fillStyle='#100b16aa';ctx.beginPath();ctx.ellipse(o.w/2,o.h*.82,o.w*.62,o.h*.25,0,0,Math.PI*2);ctx.fill();
    if(o.kind==='tree'){
      ctx.fillStyle='#59402f';ctx.fillRect(o.w*.39,o.h*.47,o.w*.22,o.h*.48);
      ctx.fillStyle='#25382e';ctx.beginPath();ctx.arc(o.w*.5,o.h*.34,o.w*.52,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#385340';ctx.beginPath();ctx.arc(o.w*.37,o.h*.31,o.w*.33,0,Math.PI*2);ctx.arc(o.w*.63,o.h*.24,o.w*.3,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#78906a55';ctx.beginPath();ctx.arc(o.w*.37,o.h*.2,o.w*.2,0,Math.PI*2);ctx.fill();
      ctx.fillStyle='#9b7c54';ctx.beginPath();ctx.arc(o.w*.25,o.h*.35,2.2,0,Math.PI*2);ctx.arc(o.w*.66,o.h*.43,1.8,0,Math.PI*2);ctx.fill();
    }else{
      ctx.fillStyle='#62566b';ctx.beginPath();ctx.moveTo(2,o.h*.8);ctx.lineTo(o.w*.09,o.h*.35);ctx.lineTo(o.w*.3,3);ctx.lineTo(o.w*.7,0);ctx.lineTo(o.w*.94,o.h*.29);ctx.lineTo(o.w,o.h*.78);ctx.closePath();ctx.fill();
      ctx.strokeStyle='#a493ac';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(o.w*.3,5);ctx.lineTo(o.w*.18,o.h*.36);ctx.lineTo(o.w*.42,o.h*.57);ctx.stroke();
      ctx.fillStyle='#91849a';ctx.beginPath();ctx.ellipse(o.w*.67,o.h*.28,o.w*.15,3,-.25,0,Math.PI*2);ctx.fill();
    }
    ctx.restore();
  }
  function drawLoot(it){if(it.got)return;const y=it.y+Math.sin(it.bob)*4;ctx.save();ctx.translate(it.x,y);ctx.rotate(tick*.025);ctx.shadowBlur=12;ctx.shadowColor=it.type==='core'?'#d8aaff':'#ffc95c';if(it.type==='core'){path([[-6,0],[0,-9],[7,0],[0,9]],'#c9a1f2','#f1dcff',1);ctx.fillStyle='#f9edff';ctx.fillRect(-1,-5,2,8)}else{ctx.fillStyle='#ffcb6c';ctx.beginPath();ctx.arc(0,0,7,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff0bb';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#a87637';ctx.beginPath();ctx.arc(0,0,3,0,Math.PI*2);ctx.fill()}ctx.restore()}
  function drawHero(){
    const p=player;ctx.save();ctx.translate(p.x+p.w/2,p.y+p.h/2);if(p.invuln>0&&Math.floor(tick/5)%2===0)ctx.globalAlpha=.45;
    const bob=Math.sin(p.anim*.42)*1.3,step=Math.sin(p.anim*.55)*2;
    ctx.fillStyle='#100b16aa';ctx.beginPath();ctx.ellipse(0,15,12,5,0,0,Math.PI*2);ctx.fill();
    // Tiny boots and cloak establish a readable chibi silhouette from above.
    ctx.fillStyle='#21182c';ctx.beginPath();ctx.ellipse(-5+step,12,4,5,-.2,0,Math.PI*2);ctx.ellipse(5-step,12,4,5,.2,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#79569a';ctx.beginPath();ctx.moveTo(-10,-2);ctx.lineTo(-13,10);ctx.lineTo(-7,8);ctx.lineTo(0,13);ctx.lineTo(7,8);ctx.lineTo(13,10);ctx.lineTo(9,-3);ctx.closePath();ctx.fill();ctx.strokeStyle='#c6a4e7';ctx.lineWidth=1.5;ctx.stroke();
    ctx.fillStyle='#d1b3ef';ctx.beginPath();ctx.ellipse(0,1+bob,9,10,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f0d2cf';ctx.beginPath();ctx.ellipse(0,-5+bob,10,10,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#332039';ctx.beginPath();ctx.arc(0,-8+bob,10,Math.PI,Math.PI*2);ctx.lineTo(10,-1+bob);ctx.lineTo(5,-4+bob);ctx.lineTo(1,0+bob);ctx.lineTo(-2,-4+bob);ctx.lineTo(-9,0+bob);ctx.closePath();ctx.fill();
    ctx.fillStyle='#412d4f';ctx.beginPath();ctx.ellipse(-4,-5+bob,2.4,1.5,0,0,Math.PI*2);ctx.ellipse(4,-5+bob,2.4,1.5,0,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#fff0d3';ctx.beginPath();ctx.arc(0,-1+bob,1.1,0,Math.PI*2);ctx.fill();
    // Weapon orientation follows movement and the nearest target.
    let target=null,best=Infinity;for(const e of enemies)if(e.alive){const d=Math.hypot(e.x-p.x,e.y-p.y);if(d<best){best=d;target=e}}if(boss.alive&&Math.hypot(boss.x-p.x,boss.y-p.y)<best)target=boss;
    const angle=target?Math.atan2(target.y-p.y,target.x-p.x):(p.face<0?Math.PI:0);
    ctx.rotate(angle);ctx.strokeStyle='#e8ccff';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(7,2);ctx.lineTo(17,-2);ctx.stroke();ctx.strokeStyle='#9b78c3';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(6,3);ctx.lineTo(10,-1);ctx.stroke();
    if(p.attack>0){ctx.strokeStyle='rgba(228,202,255,.82)';ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(0,0,25,-.68,.68);ctx.stroke()}
    ctx.restore();
  }
  function drawEnemy(e){ctx.save();ctx.translate(e.x+e.w/2,e.y+e.h/2+Math.sin(e.phase)*1.5);if(e.hit>0)ctx.globalAlpha=.55;if(e.poison>0){ctx.strokeStyle='#86e5b5';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,e.type==='wisp'?15:19,0,Math.PI*2);ctx.stroke()}ctx.shadowBlur=12;ctx.shadowColor=e.type==='wisp'?'#bf92ff':'#8cdae1';if(e.type==='wisp'){ctx.fillStyle='#78639a';ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#c7b2dc';ctx.beginPath();ctx.arc(-3,-4,7,Math.PI,Math.PI*1.9);ctx.fill();ctx.fillStyle='#33243f';ctx.beginPath();ctx.arc(-4,-1,2,0,Math.PI*2);ctx.arc(4,-1,2,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f4d8ff';ctx.fillRect(-4,-2,1.5,1.5);ctx.fillRect(4,-2,1.5,1.5)}else{ctx.fillStyle='#6d9ba4';ctx.beginPath();ctx.ellipse(0,2,16,11,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#a6d9d5';ctx.beginPath();ctx.ellipse(-4,-2,9,5,-.2,Math.PI,Math.PI*2);ctx.fill();ctx.fillStyle='#263444';ctx.fillRect(-7,0,3,3);ctx.fillRect(4,0,3,3);ctx.fillStyle='#f2e8c1';ctx.fillRect(-6,0,1.5,1.5);ctx.fillRect(5,0,1.5,1.5)}ctx.restore()}
  function drawBoss(){if(!boss.alive)return;ctx.save();ctx.translate(boss.x+boss.w/2,boss.y+boss.h/2);ctx.shadowBlur=18;ctx.shadowColor='#dd647b';ctx.fillStyle=boss.hitFlash?'#f2c4d2':'#54404f';ctx.beginPath();ctx.ellipse(0,1,25,24,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#d18c9a';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#332533';ctx.beginPath();ctx.moveTo(-20,-8);ctx.lineTo(-27,-22);ctx.lineTo(-11,-17);ctx.lineTo(0,-27);ctx.lineTo(11,-17);ctx.lineTo(27,-22);ctx.lineTo(20,-6);ctx.closePath();ctx.fill();ctx.fillStyle='#ffb6b9';ctx.shadowColor='#ff657c';ctx.shadowBlur=10;ctx.fillRect(-10,-2,6,3);ctx.fillRect(5,-2,6,3);ctx.shadowBlur=0;ctx.fillStyle='#bb7282';ctx.fillRect(-3,6,6,11);if(boss.attack>0){ctx.strokeStyle='#fa91a5';ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,38,-.6,.6);ctx.stroke()}ctx.restore()}
  function drawExit(){ctx.save();ctx.translate(exit.x,exit.y);ctx.shadowColor='#c29aff';ctx.shadowBlur=24;ctx.strokeStyle='#be9ce7';ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(0,0,24,15,0,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#eedaff';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,0,16,9,0,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#f0d7ff';ctx.font='14px serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(boss.alive?'✦':'✧',0,0);ctx.restore()}
  function draw(){
    ctx.clearRect(0,0,W,H);drawBackground();ctx.save();if(shake>1)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
    ctx.save();ctx.beginPath();ctx.arc(ARENA.cx,ARENA.cy,ARENA.r-8,0,Math.PI*2);ctx.clip();
    drawExit();for(const it of loot)drawLoot(it);
    const actors=[...enemies.filter(e=>e.alive),...(boss.alive?[boss]:[]),...(player?[player]:[])].sort((a,b)=>(a.y+a.h)-(b.y+b.h));
    for(const actor of actors){if(actor===player)drawHero();else if(actor===boss)drawBoss();else drawEnemy(actor)}
    for(const o of obstacles)drawObstacle(o);
    for(const q of particles){ctx.globalAlpha=Math.min(1,q.life/15);ctx.fillStyle=q.color;ctx.fillRect(q.x,q.y,q.size,q.size);ctx.globalAlpha=1}
    ctx.restore();ctx.restore();
    if(state==='playing'){ctx.fillStyle='#f0dbff';ctx.globalAlpha=.65;ctx.font='8px DM Mono, monospace';ctx.textAlign='center';ctx.fillText(boss.alive?'AUTO-ATTACK · DEFEAT THE WARDEN':'ARENA CLEARED · REACH THE GATE',W*.5,508);ctx.globalAlpha=1}
  }
  function loop(now){let dt=Math.min(40,now-(loop.last||now));loop.last=now;if(state==='playing')update();else if(toastTimer>0){toastTimer--;if(toastTimer===0)ui.toast.classList.remove('show')}draw();requestAnimationFrame(loop)}
  regenerateDungeonDeck();reset(0);requestAnimationFrame(loop);
})();
