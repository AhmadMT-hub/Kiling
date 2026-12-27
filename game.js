const C=3,TOP=2.2,$=id=>document.getElementById(id),L=LEVELS[0];
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.3));document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x8a8478);scene.fog=new THREE.FogExp2(0x8a8478,.065);
const cam=new THREE.PerspectiveCamera(72,1,.1,80);cam.rotation.order='YXZ';
scene.add(new THREE.HemisphereLight(0xd5dae3,0x3a2c1c,.95));
const sun=new THREE.DirectionalLight(0xe8dcc8,.55);sun.position.set(5,8,3);scene.add(sun);
const H=L.map.length,W=L.map[0].length;
const at=(x,z)=>(x<0||z<0||x>=W||z>=H)?'#':L.map[z][x];
const wall=(x,z)=>at(x,z)==='#';
const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5;return s-Math.floor(s)};
function noise(x,z){const i=Math.floor(x),j=Math.floor(z);let a=x-i,b=z-j;a*=a*(3-2*a);b*=b*(3-2*b);
 const l=(p,q,t)=>p+(q-p)*t;return l(l(hash(i,j),hash(i+1,j),a),l(hash(i,j+1),hash(i+1,j+1),a),b)}
function tex(base,dots,kind){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
 g.fillStyle=base;g.fillRect(0,0,256,256);
 for(let i=0;i<3500;i++){g.fillStyle=dots[i%dots.length];const x=Math.random()*256,y=Math.random()*256,r=1+Math.random()*(i<80?18:4);
  g.beginPath();g.ellipse(x,y,kind==='wood'?1:r,kind==='wood'?r*5:r*.7,0,0,7);g.fill()}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
const std=(t,rough,metal=0)=>new THREE.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:.05,roughness:rough,metalness:metal});

// زمین و دیوارها: یک سطح پیوسته و فرسوده
function dist(x,z){const cx=Math.round(x/C),cz=Math.round(z/C);let d=9;
 for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)if(!wall(cx+i,cz+j))
  d=Math.min(d,Math.hypot(Math.max(Math.abs(x-(cx+i)*C)-1.5,0),Math.max(Math.abs(z-(cz+j)*C)-1.5,0)));
 return d}
const geo=new THREE.PlaneGeometry(W*C,H*C,W*8,H*8);geo.rotateX(-Math.PI/2);geo.translate((W-1)*C/2,0,(H-1)*C/2);
const p=geo.attributes.position,uv=geo.attributes.uv,col=[],k=new THREE.Color();
for(let i=0;i<p.count;i++){
 const x=p.getX(i),z=p.getZ(i),d=dist(x,z),n=noise(x*1.7,z*1.7),big=noise(x*.45,z*.45);
 let t=Math.min(Math.max((d+(n-.5)*.3)/.65,0),1);t*=t*(3-2*t);
 const y=t*(TOP+(big-.5)*.5)+(n-.5)*(d>0?.22:.09);
 p.setXYZ(i,x+(d>0?(noise(z*2.3,x)-.5)*.25:0),y,z+(d>0?(noise(x*2.3,z)-.5)*.25:0));
 uv.setXY(i,(x+y*.9)/4,(z+y*.9)/4);
 k.set(d===0?(big>.52?0x6a5a4a:0xa89478):y>TOP-.3?0xa8a088:0xcbb494).multiplyScalar(.8+n*.4);col.push(k.r,k.g,k.b)}
geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();
const mud=std(tex('#7d6248',['#4d3a2988','#a0855f66','#2e231944','#8c7a6255']),1);mud.vertexColors=true;mud.bumpScale=.12;
mud.roughnessMap=tex('#c8c8c8',['#505050','#f0f0f0','#909090']);
scene.add(new THREE.Mesh(geo,mud));

// سازه‌ها با instancing
const lists={plank:[],post:[],slat:[],bag:[],metal:[],step:[]},o=new THREE.Object3D();
function add(name,x,y,z,ry,sx=1,sy=1,sz=1,rx=0,rz=0){o.position.set(x,y,z);o.rotation.set(rx,ry,rz,'YXZ');o.scale.set(sx,sy,sz);o.updateMatrix();lists[name].push(o.matrix.clone())}
const start={x:0,z:0},end={x:0,z:0};
L.map.forEach((row,z)=>[...row].forEach((ch,x)=>{
 if(ch==='#')return;const X=x*C,Z=z*C;
 if(ch==='S'){start.x=X;start.z=Z}
 if(ch==='E'){end.x=X;end.z=Z}
 if(ch==='F')add('step',X,.25,Z,0);
 else{const alongX=!wall(x-1,z)||!wall(x+1,z);
  for(let i=0;i<7;i++){const u=-1.29+i*.43,sink=hash(X+i,Z)<.15?.05:0;
   add('slat',X+(alongX?u:0),.08-sink,Z+(alongX?0:u),(alongX?Math.PI/2:0)+(hash(X,Z+i)-.5)*.22,1,1,1,0,sink*2)}}
 [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b],s)=>{
  if(!wall(x+a,z+b))return;
  const ry=Math.atan2(-a,-b),kind=hash(x*7+s,z*3),R=(i)=>hash(x+i*.37+s,z+i*.71);
  const put=(name,u,y,d,...r)=>add(name,X+a*(1.5+d)+b*u,y,Z+b*(1.5+d)+a*u,...r);
  if(kind<.4)for(let i=0;i<9;i++)put('plank',-1.33+i*.333,.95+R(i)*.12,.25,ry,1,.9+R(i+9)*.15,1,-.1,(R(i)-.5)*.08);
  else if(kind<.65)put('metal',0,1,.28,ry,1,1,1,-.14,(R(1)-.5)*.1);
  if(kind<.8)for(const u of [-1.45,1.45])put('post',u,1.15,.14,ry,1,1,1,-.08,(R(u)-.5)*.1);
  if(at(x,z)!=='F')for(let i=0;i<8;i++){const hi=i>4;
   put('bag',hi?-.9+(i-5)*.9:-1.2+i*.6,TOP+(hi?.3:.08),.75+R(i)*.15,ry+(R(i+3)-.5)*.6,.8+R(i+5)*.3,.7+R(i+7)*.3,1,(R(i+2)-.5)*.3,(R(i+4)-.5)*.3)}
 });
}));
const wood=std(tex('#5b4632',['#2f221755','#7a634833','#1a120b44'],'wood'),.9);
const iron=std(tex('#57504a',['#7a3f1f99','#4a281599','#2b262266','#8a5a3055']),.55,.45);
const burlap=std(tex('#8f805c',['#5e523866','#b0a07844','#3d352455']),1);
const sheet=new THREE.PlaneGeometry(2.8,1.9,56,1),sp=sheet.attributes.position;
for(let i=0;i<sp.count;i++)sp.setZ(i,Math.sin(sp.getX(i)*22)*.045);
sheet.computeVertexNormals();iron.side=THREE.DoubleSide;
const bagGeo=new THREE.SphereGeometry(.4,10,7);bagGeo.scale(1,.55,.65);
for(const [name,g,m] of [['plank',new THREE.BoxGeometry(.3,1.9,.07),wood],['post',new THREE.BoxGeometry(.18,2.4,.18),wood],['slat',new THREE.BoxGeometry(1.5,.07,.3),wood],['step',new THREE.BoxGeometry(2.7,.5,2.7),wood],['bag',bagGeo,burlap],['metal',sheet,iron]]){
 const im=new THREE.InstancedMesh(g,m,lists[name].length);lists[name].forEach((mx,i)=>im.setMatrixAt(i,mx));im.frustumCulled=false;scene.add(im)}
const flag=new THREE.Mesh(new THREE.BoxGeometry(.9,.55,.05),new THREE.MeshBasicMaterial({color:0x9e2b20}));
const pole=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,3),new THREE.MeshLambertMaterial({color:0x222222}));
flag.position.set(end.x+.45,2.7,end.z);pole.position.set(end.x,1.6,end.z);scene.add(flag,pole);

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
  $('hud').textContent=`${L.name} | فاصله تا پرچم: ${fa(d)} متر`;
  if(d<1.2){playing=false;stopJoy();$('title').textContent='به پرچم رسیدی';$('msg').textContent=`زمان: ${fa(time)} ثانیه`;
   $('start').textContent='دوباره بازی کن';$('menu').hidden=false;reset()}
 }
 const up=at(Math.round(pos.x/C),Math.round(pos.z/C))==='F';
 eye+=((up?2.45:1.65)-eye)*Math.min(dt*8,1);
 cam.position.set(pos.x,eye+Math.sin(bob)*.04,pos.z);cam.rotation.set(pitch,yaw,0);
 renderer.render(scene,cam);
});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
