import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';

const canvas=document.querySelector('#view');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.05;

const scene=new THREE.Scene();
scene.background=new THREE.Color('#aebbc7');
scene.fog=new THREE.Fog('#aebbc7',9,22);
const camera=new THREE.PerspectiveCamera(32,innerWidth/innerHeight,.1,100);
camera.position.set(3.3,2.35,6.8);
const controls=new OrbitControls(camera,renderer.domElement);
controls.target.set(0,1.02,0); controls.enableDamping=true; controls.minDistance=3.1; controls.maxDistance=10;
controls.maxPolarAngle=Math.PI*.88;

scene.add(new THREE.HemisphereLight(0xdceaff,0x55483d,2.0));
const key=new THREE.DirectionalLight(0xffe2c4,3.2); key.position.set(-3,6,4); key.castShadow=true;
key.shadow.mapSize.set(2048,2048); key.shadow.camera.left=-4;key.shadow.camera.right=4;key.shadow.camera.top=5;key.shadow.camera.bottom=-3;scene.add(key);
const fill=new THREE.DirectionalLight(0xc5ddff,1.35);fill.position.set(4,3,-4);scene.add(fill);
const rim=new THREE.DirectionalLight(0xffffff,2.1);rim.position.set(0,4,-5);scene.add(rim);

const mat=(color,rough=.7,metal=0)=>new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal});
const skin=new THREE.MeshPhysicalMaterial({color:'#bd896c',roughness:.56,metalness:0, clearcoat:.04, clearcoatRoughness:.7});
const skinLight=new THREE.MeshStandardMaterial({color:'#c99578',roughness:.58});
const skinShadow=new THREE.MeshStandardMaterial({color:'#8d5e4c',roughness:.7});
const shirt=mat('#283c50',.82), shirtLight=mat('#344d63',.8), pants=mat('#252a31',.9), shoe=mat('#171b20',.72), sole=mat('#b4b4ad',.8);
const hair=mat('#211b18',.88), eyeWhite=mat('#e7e3da',.32), iris=mat('#55402d',.3), pupil=mat('#171311',.22), lip=mat('#925e55',.65);
const group=new THREE.Group();scene.add(group);

function ell(parent,material,pos,scale,seg=32){
 const m=new THREE.Mesh(new THREE.SphereGeometry(1,seg,Math.max(16,seg>>1)),material);
 m.position.set(...pos);m.scale.set(...scale);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;
}
function capsule(parent,material,a,b,r1,r2=r1,radial=20){
 const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A);
 const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r2,r1,d.length(),radial,1),material);
 mesh.position.copy(A.clone().add(B).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
 mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
 ell(parent,material,a,[r1,r1,r1],radial);ell(parent,material,b,[r2,r2,r2],radial);return mesh;
}
// Smooth tapered organic loft: cross sections are elliptical, giving limbs and torso a continuous silhouette.
function loft(parent,material,sections,segments=32){
 const verts=[],inds=[];
 for(const s of sections){for(let j=0;j<segments;j++){const t=j/segments*Math.PI*2;verts.push(s.x+Math.cos(t)*s.rx,s.y,s.z+Math.sin(t)*s.rz);}}
 for(let i=0;i<sections.length-1;i++)for(let j=0;j<segments;j++){
  const a=i*segments+j,b=i*segments+(j+1)%segments,c=(i+1)*segments+(j+1)%segments,d=(i+1)*segments+j;
  inds.push(a,b,d,b,c,d);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(inds);g.computeVertexNormals();
 const mesh=new THREE.Mesh(g,material);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
function curveTube(parent,points,r,material){
 const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
 const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,32,r,8,false),material);mesh.castShadow=true;parent.add(mesh);return mesh;
}

// Shoes and lower body
for(const s of [-1,1]){
 ell(group,shoe,[s*.145,.105,.075],[.145,.105,.27]);
 ell(group,sole,[s*.145,.035,.075],[.15,.035,.275]);
 // trouser legs with knee/calf shaping
 loft(group,pants,[
 {x:s*.145,y:.22,z:0,rx:.105,rz:.115},{x:s*.15,y:.42,z:0,rx:.105,rz:.11},
 {x:s*.155,y:.62,z:0,rx:.125,rz:.13},{x:s*.15,y:.82,z:0,rx:.145,rz:.15},
 {x:s*.145,y:1.0,z:0,rx:.15,rz:.15}
 ]);
 ell(group,pants,[s*.15,.82,0],[.15,.17,.15]);
 // subtle seam on outer leg
 curveTube(group,[[s*.255,.28,.005],[s*.27,.55,.005],[s*.29,.82,.005],[s*.29,.98,.005]],.006,mat('#41464b'));
}
// Pelvis and torso
ell(group,pants,[0,1.04,0],[.32,.22,.2]);
loft(group,shirt,[
{x:0,y:1.02,z:0,rx:.29,rz:.18},{x:0,y:1.16,z:0,rx:.34,rz:.205},
{x:0,y:1.38,z:0,rx:.31,rz:.19},{x:0,y:1.58,z:0,rx:.37,rz:.205},
{x:0,y:1.76,z:0,rx:.43,rz:.19},{x:0,y:1.88,z:0,rx:.34,rz:.16},
{x:0,y:1.94,z:0,rx:.17,rz:.13}
],48);
ell(group,shirtLight,[0,1.72,.012],[.34,.18,.19]);
// collar and neck
ell(group,skin,[0,1.98,0],[.105,.16,.105]);
ell(group,shirt,[0,1.91,0],[.19,.07,.16]);
// arms relaxed at sides
for(const s of [-1,1]){
 const shoulder=[s*.405,1.76,0], upper=[s*.49,1.48,.015], elbow=[s*.53,1.25,.035], wrist=[s*.55,1.04,.05];
 ell(group,shirtLight,shoulder,[.155,.17,.16]);
 capsule(group,shirtLight,shoulder,upper,.12,.095);
 ell(group,shirt,[s*.51,1.47,.015],[.105,.12,.11]);
 capsule(group,shirt,upper,elbow,.092,.078);
 // cuff
 capsule(group,shirtLight,elbow,wrist,.078,.062);
 ell(group,skin,[s*.55,.99,.055],[.075,.105,.055]);
 // hand palm and fingers
 ell(group,skin,[s*.56,.91,.07],[.073,.105,.043]);
 for(let f=0;f<4;f++){
   const x=s*(.515+f*.03);
   capsule(group,skin,[x,.89,.075],[x+s*.006,.81-(f===1||f===2?.025:0),.08],.014,.011,12);
 }
 capsule(group,skin,[s*.50,.94,.08],[s*.47,.87,.095],.018,.014,12);
}
// Head, jaw, cheeks and ears
ell(group,skin,[0,2.22,0],[.19,.265,.17],48);
ell(group,skin,[0,2.105,.045],[.15,.13,.145],40); // jaw
ell(group,skinLight,[0,2.255,.11],[.165,.17,.09],40);
for(const s of [-1,1]){
 ell(group,skin,[s*.19,2.22,0],[.045,.085,.045]);
 ell(group,skinShadow,[s*.203,2.22,.015],[.012,.045,.022]);
 // cheek planes
 ell(group,skinLight,[s*.105,2.19,.105],[.075,.075,.065]);
 // brows
 const brow=ell(group,hair,[s*.083,2.315,.145],[.072,.018,.025]);brow.rotation.z=s*.12;
 // eye socket and eye
 ell(group,skinShadow,[s*.078,2.275,.151],[.066,.039,.022]);
 ell(group,eyeWhite,[s*.078,2.276,.166],[.052,.025,.015]);
 ell(group,iris,[s*.078,2.275,.18],[.019,.02,.008],24);
 ell(group,pupil,[s*.078,2.275,.187],[.009,.013,.005],20);
 ell(group,eyeWhite,[s*.071,2.284,.192],[.005,.005,.003],12);
 // upper eyelid crease
 curveTube(group,[[s*.025,2.285,.171],[s*.078,2.305,.176],[s*.13,2.285,.17]],.006,skinShadow);
}
// Nose bridge and tip, nostrils
ell(group,skinLight,[0,2.235,.165],[.035,.105,.055]);
ell(group,skin,[0,2.18,.205],[.045,.035,.045]);
for(const s of [-1,1])ell(group,skinShadow,[s*.027,2.17,.218],[.012,.009,.009],16);
// Mouth: restrained natural lips
curveTube(group,[[-.065,2.105,.174],[-.03,2.111,.19],[0,2.105,.194],[.03,2.111,.19],[.065,2.105,.174]],.009,lip);
curveTube(group,[[-.055,2.097,.178],[0,2.091,.19],[.055,2.097,.178]],.007,skinShadow);
// Hair cap and swept textured locks
ell(group,hair,[0,2.405,-.005],[.195,.105,.175],40);
ell(group,hair,[0,2.365,.105],[.185,.075,.11],36);
for(let i=0;i<9;i++){
 const x=-.15+i*.037;
 const z=.11+Math.sin(i*.7)*.018;
 const lock=ell(group,hair,[x,2.435+Math.sin(i*.55)*.018,z],[.028,.075,.045],20);
 lock.rotation.z=(i-4)*-.11;
}
for(const s of [-1,1]){
 ell(group,hair,[s*.17,2.34,.015],[.035,.09,.07],24);
 // subtle sideburn
 ell(group,hair,[s*.17,2.27,.035],[.025,.075,.04],20);
}
// Shirt details: placket, buttons, seams, pocket
curveTube(group,[[0,1.88,.17],[0,1.68,.205],[0,1.43,.198],[0,1.2,.19]],.009,shirtLight);
for(let y=1.75;y>1.22;y-=.12)ell(group,mat('#b6b8b5',.35),[0,y,.205],[.009,.009,.006],12);
const pocket=ell(group,shirtLight,[.22,1.57,.174],[.09,.105,.018]);pocket.rotation.z=-.08;
curveTube(group,[[.13,1.66,.19],[.22,1.66,.19],[.30,1.65,.18]],.006,shirt);
 // Ground
const ground=new THREE.Mesh(new THREE.PlaneGeometry(200,200),mat('#7e8990',.95));ground.rotation.x=-Math.PI/2;ground.position.y=-.005;ground.receiveShadow=true;scene.add(ground);
const platform=new THREE.Mesh(new THREE.CylinderGeometry(.72,.78,.08,64),mat('#343d45',.65));platform.position.y=.015;platform.receiveShadow=true;platform.castShadow=true;scene.add(platform);
const grid=new THREE.GridHelper(20,40,'#75818a','#89949b');grid.position.y=.058;scene.add(grid);

function resize(){camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);}
addEventListener('resize',resize);
function animate(){requestAnimationFrame(animate);controls.update();renderer.render(scene,camera);}
animate();
