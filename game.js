import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const crops = [
  { id: 'cenoura', name: 'Cenoura', emoji: '🥕', color: 0xf28d35, tint: '#fff0df', rows: 3, cols: 4, qty: 12 },
  { id: 'alface', name: 'Alface', emoji: '🥬', color: 0x78a94e, tint: '#eaf3df', rows: 2, cols: 5, qty: 10 },
  { id: 'tomate', name: 'Tomate', emoji: '🍅', color: 0xe45a4e, tint: '#fae8e4', rows: 4, cols: 3, qty: 12 },
  { id: 'milho', name: 'Milho', emoji: '🌽', color: 0xe7bd43, tint: '#f8f0d7', rows: 3, cols: 3, qty: 9 },
  { id: 'batata', name: 'Batata', emoji: '🥔', color: 0xc49b67, tint: '#f1e9dc', rows: 2, cols: 4, qty: 8 },
].map(c => ({ ...c, state: 'waiting' }));
let selected = crops[0];
let held = false;
let delivered = 0;
let toastTimer;
const sceneRoot = document.querySelector('#scene');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#cfe2b7');
scene.fog = new THREE.Fog('#cfe2b7', 30, 65);
const camera = new THREE.PerspectiveCamera(36, 1, .1, 120);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
sceneRoot.appendChild(renderer.domElement);
const hemi = new THREE.HemisphereLight('#fff8df', '#8ca96b', 2.15); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff3cf', 3.1); sun.position.set(-11, 23, 12); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -24; sun.shadow.camera.right = 24; sun.shadow.camera.top = 24; sun.shadow.camera.bottom = -24; sun.shadow.bias = -.0004; scene.add(sun);
const mat = (color, roughness=.88) => new THREE.MeshStandardMaterial({ color, roughness });
const mats = {
  grass: mat('#a8c97e'), lightGrass: mat('#b8d28d'), darkGrass: mat('#8eaf69'), soil: mat('#8f6947'), soilLight: mat('#aa815b'), wood: mat('#a76d42'), woodDark: mat('#805035'), cream: mat('#f4e3ba'), roof: mat('#c9664a'), leaf: mat('#57894d'), leaf2: mat('#82a958'), stone: mat('#d4cda9'), water: new THREE.MeshStandardMaterial({color:'#78c3ce',roughness:.26,metalness:.1}),
};
function mesh(geometry, material, parent=scene, x=0,y=0,z=0, cast=true, receive=true){const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=cast;m.receiveShadow=receive;parent.add(m);return m}
function box(parent,x,y,z,w,h,d,material,cast=true){return mesh(new THREE.BoxGeometry(w,h,d),material,parent,x,y,z,cast)}
function cylinder(parent,x,y,z,rt,rb,h,material,segments=8){return mesh(new THREE.CylinderGeometry(rt,rb,h,segments),material,parent,x,y,z)}
function sphere(parent,x,y,z,r,material,segments=10){return mesh(new THREE.SphereGeometry(r,segments,7),material,parent,x,y,z)}
const ground = mesh(new THREE.PlaneGeometry(45,34),mats.grass,scene,0,-.12,0,false); ground.rotation.x=-Math.PI/2;
// A soft patchwork lawn and a pale looping farm path.
for(let i=0;i<30;i++){const x=-20+(i%6)*8.1,z=-14+Math.floor(i/6)*5.5;const patch=mesh(new THREE.CircleGeometry(4.8,24),i%2?mats.grass:mats.lightGrass,scene,x,-.105,z,false);patch.rotation.x=-Math.PI/2;patch.scale.set(1.05,.72,1)}
const pathMat=mat('#ded8b4');
function path(x,z,w,d){const p=mesh(new THREE.PlaneGeometry(w,d),pathMat,scene,x,-.075,z,false);p.rotation.x=-Math.PI/2;return p}
path(0,-6,32,3.2);path(0,2,3.2,15);path(-8,0,3,14);path(10,0,3,14);path(0,9,24,2.4);
// Fence perimeter with a welcoming open gate.
function fencePost(x,z){box(scene,x,.47,z,.22,.94,.22,mats.woodDark)}
for(let x=-18;x<=18;x+=2.2){if(Math.abs(x)>1.9){fencePost(x,-13);fencePost(x,13)} if(x< -3 || x>3){box(scene,x,.42,-13,.12,.12,.12,mats.cream,false);box(scene,x,.76,-13,.12,.12,.12,mats.cream,false);box(scene,x,.42,13,.12,.12,.12,mats.cream,false);box(scene,x,.76,13,.12,.12,.12,mats.cream,false)}}
for(let z=-13;z<=13;z+=2.2){fencePost(-18,z);fencePost(18,z);if(z%4<1){box(scene,-18,.42,z,.12,.12,.12,mats.cream,false);box(scene,-18,.76,z,.12,.12,.12,mats.cream,false);box(scene,18,.42,z,.12,.12,.12,mats.cream,false);box(scene,18,.76,z,.12,.12,.12,mats.cream,false)}}
// Cute low-poly trees around the boundary.
function tree(x,z,s=1){const trunk=cylinder(scene,x,.65*s,z,.17*s,.23*s,1.3*s,mats.wood,7);sphere(scene,x,.95*s,z,.82*s,mat('#72965b'),9);sphere(scene,x-.34*s,1.22*s,z+.12*s,.58*s,mat('#8cab68'),9);sphere(scene,x+.34*s,1.18*s,z-.15*s,.57*s,mat('#648c55'),9);return trunk}
[[-16,-10,1.1],[-13,-11,.8],[-17,-4,.8],[-15,7,1],[-12,11,.8],[-8,-11,.75],[15,-11,.85],[17,-7,1],[16,8,.95],[13,11,.8],[5,-11,.8],[8,11,.85]].forEach(t=>tree(...t));
function makeBuilding(x,z,kind){const g=new THREE.Group();scene.add(g);g.position.set(x,0,z);const store=kind==='store';const width=store?5:6, depth=4;
box(g,0,1.15,0,width,2.3,depth,mats.cream);box(g,0,.98,depth/2+.035,width*.36,1.95,.12,mats.woodDark);box(g,0,.83,depth/2+.11,width*.3,1.65,.08,mats.wood);box(g,-width*.28,1.48,depth/2+.09,.72,.68,.1,mat('#acd3cb'));box(g,width*.28,1.48,depth/2+.09,.72,.68,.1,mat('#acd3cb'));
for(const side of [-1,1]){const r=mesh(new THREE.BoxGeometry(width*.59,.2,depth+.48),mats.roof,g,side*(width*.23),2.65,0);r.rotation.z=-side*.52}
// Cream gable ends neatly close the two roof slopes.
for(const zz of [-depth/2-.035,depth/2+.035]){const shape=new THREE.Shape();shape.moveTo(-width/2,0);shape.lineTo(width/2,0);shape.lineTo(0,1.42);shape.closePath();const gable=mesh(new THREE.ShapeGeometry(shape),mats.cream,g,0,2.28,zz,false);if(zz<0)gable.rotation.y=Math.PI}
// Chimney, steps and crates
box(g,width*.28,2.95,-.7,.45,.95,.45,mats.woodDark);
box(g,0,.16,depth/2+.32,1.6,.28,.7,mats.stone);
if(store){for(let i=0;i<3;i++){box(g,-1.45+i*1.35,.55,depth/2+.48,.85,.85,.78,i===0?mat('#aebd70'):i===1?mat('#d7b85c'):mat('#ca8555'));sphere(g,-1.45+i*1.35,.99,depth/2+.48,.27,mat(['#79a456','#e7bd43','#e16f52'][i]),8)}}
return g}
makeBuilding(-10,-5,'store');makeBuilding(10,-5,'barn');
// Signboards on the buildings.
function sign(x,z,text,color){const g=new THREE.Group();scene.add(g);g.position.set(x,3.3,z);box(g,0,0,0,3.15,.62,.15,mat(color));const c=document.createElement('canvas');c.width=512;c.height=100;const ctx=c.getContext('2d');ctx.fillStyle='#fff9e8';ctx.font='bold 47px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,51);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const p=mesh(new THREE.PlaneGeometry(3,.52),new THREE.MeshBasicMaterial({map:tex,transparent:true}),g,0,0,.09,false);return g}
sign(-10,-2.62,'SEMENTES','#6e8951');sign(10,-2.62,'ENTREGA','#ba7950');
// Five numbered soil beds, each with a little crop marker.
const plots=[];
const plotZ=[2.5,5.1,7.7,10.3,12.9];
const plotColors=['#e58d42','#78a94e','#e45a4e','#dbb33e','#ad895e'];
function makePlot(c,i){const z=plotZ[i],x=0;const g=new THREE.Group();scene.add(g);g.position.set(x,0,z);box(g,0,.07,0,8.5,.14,2.15,mats.woodDark);box(g,0,.16,0,8.22,.16,1.9,mats.soil);
for(let row=0;row<3;row++){const line=mesh(new THREE.BoxGeometry(7.5,.07,.29),mats.soilLight,g,0,.26,(row-1)*.52,false);}
// Initial sprouts and decorative markers
for(let n=0;n<5;n++){const xx=-3.2+n*1.6;const stem=cylinder(g,xx,.48,0,.035,.035,.42,mats.leaf,5);const leaf=sphere(g,xx-.16,.48,.05,.15,mats.leaf2,7);leaf.scale.set(1.5,.65,.6)}
const pole=box(g,-4.32,.93,-.7,.09,1.6,.09,mats.woodDark);box(g,-4.2,1.38,-.7,.63,.4,.1,mat(plotColors[i]));
const cEl=document.createElement('canvas');cEl.width=128;cEl.height=128;const ctx=cEl.getContext('2d');ctx.fillStyle='#fffaf0';ctx.font='bold 68px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(i+1),64,65);const tex=new THREE.CanvasTexture(cEl);tex.colorSpace=THREE.SRGBColorSpace;mesh(new THREE.PlaneGeometry(.48,.32),new THREE.MeshBasicMaterial({map:tex,transparent:true}),scene,x-4.2,1.39,z-.63,false).rotation.y=0;
const marker=sphere(scene,4.52,.46,z,.13,mat(plotColors[i]),9);plots.push({g,z,marker,crops:[]});}
crops.forEach((c,i)=>makePlot(c,i));
// Water pump, barrel, flowers, stepping stones and distant clouds.
cylinder(scene,-5,.55,10,.42,.42,1.1,mat('#74a7a5'),12);cylinder(scene,-5,1.2,10,.32,.36,.25,mat('#527d78'),12);box(scene,-5,1.65,10,.13,.8,.13,mats.woodDark);box(scene,-4.72,1.95,10,.65,.12,.12,mats.woodDark);
function flower(x,z,petal){cylinder(scene,x,.1,z,.1,.1,.2,mats.leaf,6);sphere(scene,x,.32,z,.11,mat('#edc45c'),7);for(let n=0;n<5;n++){const a=n*Math.PI*2/5;sphere(scene,x+Math.cos(a)*.17,.32,z+Math.sin(a)*.17,.105,mat(petal),7)}}
for(const p of [[-13,1,'#e99085'],[-12,8,'#e4ad55'],[13,2,'#d58ca1'],[14,7,'#eee0a1'],[-5,-10,'#fff0c3'],[5,-10,'#df8a7a'],[-15,10,'#e9c96b'],[15,-1,'#eea9b1']])flower(...p);
// Tiny birds as distant chevrons in the sky.
for(let j=0;j<4;j++){const bird=new THREE.Group();scene.add(bird);bird.position.set(-9+j*5,7,-13);for(let s of [-1,1]){const wing=mesh(new THREE.BoxGeometry(.4,.05,.08),mat('#f8f5e9'),bird,s*.18,0,0,false);wing.rotation.z=s*.35}}
// Player character: stylized farmer with walk bob and a visible cap.
const player=new THREE.Group();scene.add(player);player.position.set(-7,0,1.5);
const body=new THREE.Group();player.add(body);
const skin=mat('#e9b985'), shirt=mat('#638a57'), pants=mat('#536b83'), capMat=mat('#d7864c'), bootMat=mat('#574b3e');
sphere(body,0,1.63,0,.37,skin,12);sphere(body,0,1.98,0,.37,capMat,10);box(body,0,2.04,.05,.68,.11,.5,capMat);box(body,0,1.13,0,.57,.72,.43,shirt);
const armL=box(body,-.4,1.17,0,.2,.68,.22,shirt),armR=box(body,.4,1.17,0,.2,.68,.22,shirt);armL.rotation.z=-.1;armR.rotation.z=.1;
const legL=box(body,-.17,.56,0,.23,.55,.28,pants),legR=box(body,.17,.56,0,.23,.55,.28,pants);box(body,-.17,.25,.07,.3,.16,.42,bootMat);box(body,.17,.25,.07,.3,.16,.42,bootMat);
// A little bandana and face details.
box(body,0,1.49,.31,.52,.11,.12,mat('#e8d071'));sphere(body,-.12,1.66,.32,.035,mat('#453b32'),7);sphere(body,.12,1.66,.32,.035,mat('#453b32'),7);
// Interaction beacon glows above relevant location.
const beacon=new THREE.Group();scene.add(beacon);const ring=mesh(new THREE.TorusGeometry(.45,.065,8,24),mat('#f2ce67'),beacon,0,2.7,0,false);ring.rotation.x=Math.PI/2;const beam=mesh(new THREE.ConeGeometry(.15,.55,8),new THREE.MeshBasicMaterial({color:'#fff4bb',transparent:true,opacity:.85}),beacon,0,2.28,0,false);const beaconDot=sphere(beacon,0,3.12,0,.17,mat('#f5ce61'),9);beacon.visible=false;
// Clickable world spots and plants.
const plantMeshes=[];
function makePlants(c,index){const plot=plots[index];plot.crops=[];const rows=c.rows,cols=c.cols;const spacingX=Math.min(6.7/(cols-1||1),1.25),spacingZ=Math.min(.92/(rows-1||1),.43);for(let r=0;r<rows;r++)for(let col=0;col<cols;col++){const g=new THREE.Group();g.position.set(-(cols-1)*spacingX/2+col*spacingX,.28,plot.z-(rows-1)*spacingZ/2+r*spacingZ);scene.add(g);const leaf1=sphere(g,-.1,.23,0,.19,mat(c.id==='alface'?'#77a953':'#63934e'),8);leaf1.scale.set(1.3,.55,.8);const leaf2=sphere(g,.1,.3,0,.17,mat(c.id==='alface'?'#8ebc60':'#82a853'),8);leaf2.scale.set(1.1,.55,.75);const fruit=sphere(g,0,.49,.04,c.id==='batata'?.17:.15,mat(c.id==='batata'?'#bd9863':`#${c.color.toString(16)}`),9);if(c.id==='cenoura'){fruit.scale.set(.55,1.8,.55);fruit.rotation.z=-.23}if(c.id==='milho')fruit.scale.set(.75,1.4,.75);if(c.id==='alface')fruit.scale.set(1.6,.6,1.25);if(c.id==='tomate'){sphere(g,.1,.68,0,.065,mat('#54834a'),7)}g.visible=false;plot.crops.push(g);plantMeshes.push(g)}plot.marker.material.color.set(c.color)}
function resize(){const w=sceneRoot.clientWidth,h=sceneRoot.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();camera.position.set(20,25,27);camera.lookAt(0,0,0)}window.addEventListener('resize',resize);resize();
// UI and mission state.
const listEl=document.querySelector('#crop-list'), missionTitle=document.querySelector('#mission-title'), missionBody=document.querySelector('#mission-body');
function statusText(c){return c.state==='waiting'?'NOVO':c.state==='seed'?'SEMENTES':c.state==='planted'?'PLANTADO':c.state==='watered'?'REGADO':c.state==='ready'?'COLHER':c.state==='harvested'?'ENTREGAR':'FEITO'}
function renderUI(){listEl.innerHTML='';for(const c of crops){const i=crops.indexOf(c),el=document.createElement('button');el.className=`crop-card ${selected===c?'active':''} ${c.state==='done'?'done':''}`;el.style.setProperty('--tint',c.tint);el.innerHTML=`<span class="crop-icon">${c.emoji}</span><span class="crop-meta"><span class="crop-name">${c.name}</span><span class="crop-goal">${c.rows} × ${c.cols} = ${c.qty} unidades</span></span><span class="crop-status">${c.state==='done'?'✓ FEITO':statusText(c)}</span>`;el.onclick=()=>selectCrop(c);listEl.append(el)}
document.querySelector('#progress-count').innerHTML=`${delivered} <small>/ 5</small>`;document.querySelector('#progress-fill').style.width=`${delivered*20}%`;
missionTitle.textContent=selected.state==='done'?'PEDIDO CONCLUÍDO':selected.name.toUpperCase();const c=selected;const messages={waiting:`Vá ao <b>armazém de sementes</b> e pressione <b>E</b> para começar.`,seed:`Plante <span class="math">${c.rows} × ${c.cols} ${c.name.toLowerCase()}s</span> na horta.`,planted:`Muito bem! Agora <b>regue a plantação</b> com E.`,watered:`A plantação está crescendo... <b>espere um pouquinho</b>!`,ready:`Está na hora! Vá até a horta e <b>colha ${c.qty} ${c.name.toLowerCase()}s</b>.`,harvested:`Leve <b>${c.qty} ${c.name.toLowerCase()}s</b> ao celeiro e pressione E.`,done:`Pedido entregue! Escolha outro cultivo para continuar.`,};missionBody.innerHTML=messages[c.state];
if(delivered===5){document.querySelector('#victory').hidden=false}}
function selectCrop(c){if(c.state==='done'){toast('Esse pedido já foi entregue! Escolha outro 🌻');return}selected=c;held=['seed','planted','watered','ready','harvested'].includes(c.state);renderUI();setBeacon();toast(`${c.emoji} Pedido: ${c.rows} × ${c.cols} ${c.name.toLowerCase()}s!`)}
function toast(text){const el=document.querySelector('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2500)}
crops.forEach((c,i)=>{const card=document.createElement('span');card.dataset.index=i});
function currentPlot(){return plots[crops.indexOf(selected)]}
function distanceTo(x,z){return Math.hypot(player.position.x-x,player.position.z-z)}
function zone(){if(distanceTo(-10,-3.3)<3)return 'seed';if(distanceTo(10,-3.3)<3)return 'barn';if(Math.abs(player.position.x)<5.4&&Math.abs(player.position.z-currentPlot().z)<2.1)return 'plot';return ''}
function setBeacon(){const z=zone();if(z==='seed'){beacon.position.set(-10,0,-3.3);beacon.visible=selected.state==='waiting'}else if(z==='barn'){beacon.position.set(10,0,-3.3);beacon.visible=selected.state==='harvested'}else if(z==='plot'){beacon.position.set(0,0,currentPlot().z);beacon.visible=['seed','planted','ready'].includes(selected.state)}else beacon.visible=false}
function interact(){const z=zone(),c=selected;if(z==='seed'&&c.state==='waiting'){c.state='seed';held=true;toast(`Sementes de ${c.name.toLowerCase()} na mochila! Plante ${c.rows} × ${c.cols}.`)}else if(z==='plot'&&c.state==='seed'){makePlants(c,crops.indexOf(c));c.state='planted';toast(`Plantou ${c.rows} fileiras de ${c.cols}: ${c.qty} ${c.name.toLowerCase()}s!`)}else if(z==='plot'&&c.state==='planted'){c.state='watered';toast('Chuaá! Plantação regada. Vai crescer rapidinho! 💧');setTimeout(()=>{if(c.state==='watered'){c.state='ready';toast(`${c.emoji} ${c.name} pronta para colher!`);renderUI();setBeacon()}},4200)}else if(z==='plot'&&c.state==='ready'){const plot=currentPlot();plot.crops.forEach((p,i)=>{p.visible=true;p.scale.setScalar(1);p.userData.grow=true});c.state='harvested';toast(`Colheu ${c.rows} × ${c.cols} = ${c.qty} ${c.name.toLowerCase()}s! Leve ao celeiro.`)}else if(z==='barn'&&c.state==='harvested'){c.state='done';held=false;delivered++;toast(`${c.qty} ${c.name.toLowerCase()}s entregues! Muito bem! 🎉`);if(delivered<5){const next=crops.find(a=>a.state==='waiting');if(next)selected=next}}else if(z==='seed'&&c.state!=='waiting'){toast('Você já pegou as sementes deste pedido. Vá até a horta!')}else if(z==='barn'&&c.state!=='harvested'){toast('Ainda não há colheita para entregar.')}else if(z==='plot'&&c.state==='watered'){toast('Regado! Espere a plantação crescer um pouquinho.')}else if(z==='plot'&&c.state==='harvested'){toast('Colheita feita! Agora leve ao celeiro.')}else if(!z){toast('Chegue perto do armazém, horta ou celeiro para interagir.')}renderUI();setBeacon()}
document.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault();if(e.key.toLowerCase()==='e'&&!e.repeat)interact();if(e.key.toLowerCase()==='w'||e.key==='ArrowUp')keys.up=true;if(e.key.toLowerCase()==='s'||e.key==='ArrowDown')keys.down=true;if(e.key.toLowerCase()==='a'||e.key==='ArrowLeft')keys.left=true;if(e.key.toLowerCase()==='d'||e.key==='ArrowRight')keys.right=true});document.addEventListener('keyup',e=>{if(e.key.toLowerCase()==='w'||e.key==='ArrowUp')keys.up=false;if(e.key.toLowerCase()==='s'||e.key==='ArrowDown')keys.down=false;if(e.key.toLowerCase()==='a'||e.key==='ArrowLeft')keys.left=false;if(e.key.toLowerCase()==='d'||e.key==='ArrowRight')keys.right=false});
const keys={up:false,down:false,left:false,right:false};let target=null;
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();renderer.domElement.addEventListener('pointerdown',e=>{const rect=renderer.domElement.getBoundingClientRect();pointer.x=(e.clientX-rect.left)/rect.width*2-1;pointer.y=-(e.clientY-rect.top)/rect.height*2+1;raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObject(ground)[0];if(hit){target=new THREE.Vector3(hit.point.x,0,hit.point.z)}});
// HUD buttons and help.
document.querySelector('#help-button').onclick=()=>document.querySelector('#help-modal').hidden=false;document.querySelector('#modal-close').onclick=()=>document.querySelector('#help-modal').hidden=true;document.querySelector('#got-it').onclick=()=>document.querySelector('#help-modal').hidden=true;document.querySelector('#help-modal').addEventListener('click',e=>{if(e.target.id==='help-modal')e.currentTarget.hidden=true});document.querySelector('#play-again').onclick=()=>location.reload();let soundOn=true;document.querySelector('#sound-toggle').onclick=e=>{soundOn=!soundOn;e.currentTarget.innerHTML=soundOn?'♫ <span>Som</span>':'♪ <span>Mudo</span>';toast(soundOn?'Som ligado':'Som desligado')};
renderUI();setBeacon();
let last=performance.now(),walk=0;
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.05);last=now;let dx=(keys.right?1:0)-(keys.left?1:0),dz=(keys.down?1:0)-(keys.up?1:0);if(target){const vx=target.x-player.position.x,vz=target.z-player.position.z,dist=Math.hypot(vx,vz);if(dist>.35){dx=vx/dist;dz=vz/dist}else target=null}const len=Math.hypot(dx,dz);if(len){dx/=len;dz/=len;const speed=5.1;player.position.x=THREE.MathUtils.clamp(player.position.x+dx*speed*dt,-16.7,16.7);player.position.z=THREE.MathUtils.clamp(player.position.z+dz*speed*dt,-11.5,11.5);player.rotation.y=Math.atan2(dx,dz);walk+=dt*10;body.position.y=Math.abs(Math.sin(walk))*.07;legL.rotation.x=Math.sin(walk)*.38;legR.rotation.x=-Math.sin(walk)*.38;armL.rotation.x=-Math.sin(walk)*.3;armR.rotation.x=Math.sin(walk)*.3}else{body.position.y=THREE.MathUtils.damp(body.position.y,0,9,dt);legL.rotation.x=THREE.MathUtils.damp(legL.rotation.x,0,9,dt);legR.rotation.x=THREE.MathUtils.damp(legR.rotation.x,0,9,dt);armL.rotation.x=THREE.MathUtils.damp(armL.rotation.x,0,9,dt);armR.rotation.x=THREE.MathUtils.damp(armR.rotation.x,0,9,dt)}
const z=zone();setBeacon();if(beacon.visible){beacon.position.y=.12+Math.sin(now*.004)*.08;beaconDot.scale.setScalar(1+Math.sin(now*.006)*.1)}for(const p of plantMeshes){if(p.userData.grow){const s=Math.min(1,p.scale.x+dt*1.3);p.scale.setScalar(s);if(s>=1)p.userData.grow=false}}renderer.render(scene,camera)}requestAnimationFrame(animate);
