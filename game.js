addEventListener('error',e=>{const m=document.getElementById('msg');if(m)m.textContent='خطا: '+e.message});
const C=3,TOP=2.2,$=id=>document.getElementById(id),L=LEVELS[0];
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.3));document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x8a8478);scene.fog=new THREE.FogExp2(0x8a8478,.042);
const cam=new THREE.PerspectiveCamera(72,1,.1,80);cam.rotation.order='YXZ';
renderer.outputEncoding=THREE.sRGBEncoding;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
scene.add(new THREE.HemisphereLight(0xcfd8e6,0x6a5238,.65),new THREE.AmbientLight(0xffffff,.18));
const sun=new THREE.DirectionalLight(0xffe8c8,1.35);sun.position.set(8,24,14);sun.target.position.set(27,0,20);
sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0005;sun.shadow.normalBias=.05;
Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,near:1,far:100});scene.add(sun,sun.target);
const H=L.map.length,W=L.map[0].length;
const at=(x,z)=>(x<0||z<0||x>=W||z>=H)?'#':L.map[z][x];
const wall=(x,z)=>at(x,z)==='#';
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5;return s-Math.floor(s)};
function noise(x,z){const i=Math.floor(x),j=Math.floor(z);let a=x-i,b=z-j;a*=a*(3-2*a);b*=b*(3-2*b);
 const l=(p,q,t)=>p+(q-p)*t;return l(l(hash(i,j),hash(i+1,j),a),l(hash(i,j+1),hash(i+1,j+1),a),b)}
const loader=new THREE.TextureLoader();let missing='';
function tex(file,rx=1,srgb){const t=loader.load('./textures/'+file,undefined,undefined,()=>missing=file);
 t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,rx);t.anisotropy=4;if(srgb)t.encoding=THREE.sRGBEncoding;return t}
const pbr=(name,metal=0)=>new THREE.MeshStandardMaterial({map:tex(name+'-Color.jpg',1,true),normalMap:tex(name+'-NormalGL.jpg'),roughnessMap:tex(name+'-Roughness.jpg'),roughness:1,metalness:metal});
// محدوده‌ی باز جلوی سکوهای تیر
const views=[];L.map.forEach((r,z)=>[...r].forEach((c,x)=>{if(c==='F')for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])if(!wall(x-a,z-b)&&wall(x+a,z+b))views.push([x,z,a,b])}));
const open=(x,z)=>views.some(([i,j,a,b])=>{const u=(x-i*C)*a+(z-j*C)*b,v=Math.abs((x-i*C)*b-(z-j*C)*a);return u>1.4&&v<1.5+(u-1.5)*.8});
// زمین و دیوارها
function dist(x,z){const cx=Math.round(x/C),cz=Math.round(z/C);let d=9;
 for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if(!wall(cx+i,cz+j))
  d=Math.min(d,Math.hypot(Math.max(Math.abs(x-(cx+i)*C)-1.5,0),Math.max(Math.abs(z-(cz+j)*C)-1.5,0)));
 return d}
function ground(x,z){const d=dist(x,z),n=noise(x*1.7,z*1.7),big=noise(x*.45,z*.45);
 let t=Math.min(Math.max((d-.05)/.45,0),1);
 let y=t*(TOP+(big-.5)*.16)+(n-.5)*(d>.6?.1:.04);
 if(d>0&&open(x,z))y=Math.min(y,.85+(big-.5)*.3);return y}
let geo=new THREE.PlaneGeometry((W+12)*C,(H+12)*C,(W+12)*6,(H+12)*6);geo.rotateX(-Math.PI/2);geo.translate((W-1)*C/2,0,(H-1)*C/2);
const p=geo.attributes.position,col=[];
for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),d=dist(x,z),big=noise(x*.45,z*.45),n=noise(x*1.7,z*1.7);
 p.setY(i,ground(x,z));const v=(d===0?.3+big*.2:.5)*(.85+n*.3);col.push(v,v*.88,v*.76)}
geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();
geo=geo.toNonIndexed();
{const q=geo.attributes.position,uv=geo.attributes.uv,a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),f=new THREE.Vector3();
 for(let i=0;i<q.count;i+=3){a.fromBufferAttribute(q,i);b.fromBufferAttribute(q,i+1);c.fromBufferAttribute(q,i+2);f.subVectors(b,a).cross(c.clone().sub(a)).normalize();
  [a,b,c].forEach((v,j)=>{if(Math.abs(f.y)>.6)uv.setXY(i+j,v.x/2.5,v.z/2.5);else if(Math.abs(f.x)>Math.abs(f.z))uv.setXY(i+j,v.z/2.5,v.y/2.5);else uv.setXY(i+j,v.x/2.5,v.y/2.5)})}}
const mud=pbr('Ground109');mud.vertexColors=true;mud.roughness=.7;
const terrain=new THREE.Mesh(geo,mud);terrain.castShadow=terrain.receiveShadow=true;scene.add(terrain);

const lists={panel:[],tin:[],post:[],slat:[],bag:[],step:[],puddle:[]},o=new THREE.Object3D();
function add(name,x,y,z,ry,sx=1,sy=1,sz=1,rx=0,rz=0){o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ');o.scale.set(sx,sy,sz);o.updateMatrix();lists[name].push(o.matrix.clone())}
const shed=(x,z)=>z===7&&x>=5&&x<=7;
const start={x:0,z:0},end={x:0,z:0};
L.map.forEach((row,z)=>[...row].forEach((ch,x)=>{
 if(ch==='#')return;const X=x*C,Z=z*C;
 if(ch==='S'){start.x=X;start.z=Z}
 if(ch==='E'){end.x=X;end.z=Z}
 if(ch==='F')add('step',X,.25,Z,0);
 else{const alongX=!wall(x-1,z)||!wall(x+1,z);
  for(let i=0;i<7;i++){const u=-1.29+i*.43;
   add('slat',X+(alongX?u:0),.07,Z+(alongX?0:u),(alongX?Math.PI/2:0)+(hash(X,Z+i)-.5)*.14)}
  for(let i=0;i<2;i++){const s=.35+hash(x+i,z)*.45;add('puddle',X+(hash(x,z+i)-.5)*2,.04+i*.002,Z+(hash(x+i*3,z)-.5)*2,hash(x,z)*6,s*1.6,1,s)}}
 [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>{
  if(!wall(x+a,z+b)||views.some(v=>v[0]===x&&v[1]===z&&v[2]===a&&v[3]===b))return;
  const ry=Math.atan2(-a,-b),at2=(u,d)=>[X+a*(1.5+d)+b*u,Z+b*(1.5+d)+a*u];
  const put=(name,u,y,d,...r)=>{const [px,pz]=at2(u,d);add(name,px,y,pz,...r)};
  put(shed(x,z)?'tin':'panel',0,1.1,.1,ry);
  for(const u of [-1.48,0,1.48])put('post',u,1.15,0,ry);
  for(let layer=0;layer<2;layer++)for(let i=0;i<6-layer;i++){
   const [px,pz]=at2(-1.3+i*.52+layer*.26,.62);
   if(!open(px,pz)&&dist(px,pz)>.55)add('bag',px,ground(px,pz)+.1+layer*.23,pz,ry+(hash(px,pz)-.5)*.18)}
 });
}));
const wood=pbr('WoodSiding006'),iron=pbr('CorrugatedSteel009',.6);iron.side=THREE.DoubleSide;wood.color.set(0xb4a89c);iron.color.set(0xa89484);
const burlap=new THREE.MeshStandardMaterial({map:tex('hessian_230_diff_2k.jpg',1.5,true),color:0x9c8c70,roughness:.95,metalness:0});
const water=new THREE.MeshStandardMaterial({color:0x2a1f14,roughness:.08,metalness:.35,transparent:true,opacity:.88});
function fit(g,size,turn){const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  let s=x,t=y;if(Math.abs(n.getX(i))>.7){s=z}else if(Math.abs(n.getY(i))>.7){t=z}
  u.setXY(i,(turn?t:s)/size,(turn?s:t)/size)}return g}
const box=(x,y,z,turn)=>fit(new THREE.BoxGeometry(x,y,z),1.6,turn);
const ribbed=(w,h)=>{const g=new THREE.PlaneGeometry(w,h,Math.round(w*20),1),q=g.attributes.position;
 for(let i=0;i<q.count;i++)q.setZ(i,Math.sin(q.getX(i)*22)*.035);fit(g,1.4);g.computeVertexNormals();return g};
const puddle=new THREE.CircleGeometry(1,14);{const q=puddle.attributes.position;for(let i=1;i<q.count;i++){const k=.7+hash(i%14,3)*.45;q.setXY(i,q.getX(i)*k,q.getY(i)*k)}}puddle.rotateX(-Math.PI/2);
const bagGeo=new THREE.SphereGeometry(1,16,10),bp=bagGeo.attributes.position,soft=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e);
for(let i=0;i<bp.count;i++)bp.setXYZ(i,soft(bp.getX(i),.3)*.29,soft(bp.getY(i),.6)*.13,soft(bp.getZ(i),.4)*.23);
bagGeo.computeVertexNormals();
for(const [name,g,m] of [['panel',box(3.2,2.2,.08),wood],['tin',ribbed(3.2,2.2),iron],['post',box(.18,2.4,.18,true),wood],['slat',box(1.5,.07,.34),wood],['step',box(2.7,.5,2.7),wood],['bag',bagGeo,burlap],['puddle',puddle,water]]){
 const im=new THREE.InstancedMesh(g,m,lists[name].length);lists[name].forEach((mx,i)=>im.setMatrixAt(i,mx));im.frustumCulled=false;im.castShadow=name!=='puddle';im.receiveShadow=true;scene.add(im)}
// سقف سوله
const roof=new THREE.Mesh(ribbed(9.4,3.5),iron);roof.rotation.x=-Math.PI/2;roof.position.set(6*C,2.75,7*C);roof.castShadow=true;scene.add(roof);
const beam=box(.18,2.8,.18,true);for(const x of [-4.6,0,4.6])for(const z of [-1.4,1.4]){const m=new THREE.Mesh(beam,wood);m.position.set(6*C+x,1.4,7*C+z);scene.add(m)}
const flag=new THREE.Mesh(new THREE.BoxGeometry(1.5,.9,.06),new THREE.MeshBasicMaterial({color:0xd4251a,fog:false}));
const pole=new THREE.Mesh(new THREE.CylinderGeometry(.06,.06,5.5),new THREE.MeshLambertMaterial({color:0x222222}));
flag.position.set(end.x+.75,5,end.z);pole.position.set(end.x,2.75,end.z);scene.add(flag,pole);

// کنترل‌ها
let yaw,pitch,eye=1.65,playing=false,time=0,jx=0,jy=0,joyId=null,lookId=null,lx=0,ly=0,last=0,bob=0;
const pos={x:0,z:0};
function reset(){pos.x=start.x;pos.z=start.z;yaw=-Math.PI/2;pitch=0;time=0}
reset();
const joy=$('joy'),knob=$('knob');
function moveJoy(e){const r=joy.getBoundingClientRect();let x=(e.clientX-r.left-65)/45,y=(e.clientY-r.top-65)/45;const d=Math.hypot(x,y);if(d>1){x/=d;y/=d}jx=x;jy=y;knob.style.transform=`translate(${x*45}px,${y*45}px)`}
function stopJoy(){joyId=null;jx=jy=0;knob.style.transform=''}
joy.onpointerdown=e=>{joyId=e.pointerId;joy.setPointerCapture(joyId);moveJoy(e)};
joy.onpointermove=e=>{if(e.pointerId===joyId)moveJoy(e)};
joy.onpointerup=joy.onpointercancel=stopJoy;
const cv=renderer.domElement;
cv.onpointerdown=e=>{if(e.clientX>innerWidth/2&&lookId===null){lookId=e.pointerId;lx=e.clientX;ly=e.clientY;cv.setPointerCapture(lookId)}};
cv.onpointermove=e=>{if(e.pointerId!==lookId)return;yaw-=(e.clientX-lx)*.006;pitch=Math.max(-.8,Math.min(.8,pitch-(e.clientY-ly)*.004));lx=e.clientX;ly=e.clientY};
cv.onpointerup=cv.onpointercancel=e=>{if(e.pointerId===lookId)lookId=null};
function free(x,z){const r=.4;return [[r,r],[r,-r],[-r,r],[-r,-r]].every(([a,b])=>!wall(Math.round((x+a)/C),Math.round((z+b)/C)))}
$('start').onclick=async()=>{
 try{await document.documentElement.requestFullscreen();await screen.orientation.lock('landscape')}catch(e){}
 $('menu').hidden=true;playing=true};
function resize(){renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const fa=n=>Math.round(n).toLocaleString('fa-IR');
renderer.setAnimationLoop(now=>{
 const dt=Math.min((now-last)/1000,.05);last=now;
 if(playing&&innerWidth>innerHeight){
  time+=dt;const s=3.6*dt,sin=Math.sin(yaw),cos=Math.cos(yaw);
  const dx=(sin*jy+cos*jx)*s,dz=(cos*jy-sin*jx)*s;
  if(free(pos.x+dx,pos.z))pos.x+=dx;
  if(free(pos.x,pos.z+dz))pos.z+=dz;
  bob+=Math.hypot(jx,jy)*dt*9;
  const d=Math.hypot(end.x-pos.x,end.z-pos.z);
  $('hud').textContent=missing?`بافت پیدا نشد: ${missing}`:`نسخه ۶ | ${L.name} | فاصله تا پرچم: ${fa(d)} متر`;
  if(d<1.2){playing=false;stopJoy();$('title').textContent='به پرچم رسیدی';$('msg').textContent=`زمان: ${fa(time)} ثانیه`;
   $('start').textContent='دوباره بازی کن';$('menu').hidden=false;reset()}
 }
 const up=at(Math.round(pos.x/C),Math.round(pos.z/C))==='F';
 eye+=((up?2.45:1.65)-eye)*Math.min(dt*8,1);
 cam.position.set(pos.x,eye+Math.sin(bob)*.04,pos.z);cam.rotation.set(pitch,yaw,0);
 renderer.render(scene,cam);
});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
