const C=3,$=id=>document.getElementById(id),L=LEVELS[0];
const renderer=new THREE.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));document.body.prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color(0x8b8a80);scene.fog=new THREE.Fog(0x8b8a80,6,32);
const cam=new THREE.PerspectiveCamera(72,1,.1,100);cam.rotation.order='YXZ';
scene.add(new THREE.HemisphereLight(0xdde0e8,0x3a2c1c,.85));
const sun=new THREE.DirectionalLight(0xffe2b0,.7);sun.position.set(4,8,2);scene.add(sun);
function tex(base,planks){
 const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');
 g.fillStyle=base;g.fillRect(0,0,256,256);
 for(let i=0;i<2600;i++){g.fillStyle=Math.random()<.5?'#0003':'#fff1';g.fillRect(Math.random()*256,Math.random()*256,2+Math.random()*5,2+Math.random()*3)}
 if(planks)for(let x=0;x<256;x+=64){g.fillStyle='#4a3420';g.fillRect(x+8,0,18,256);g.fillStyle='#0006';g.fillRect(x+26,0,4,256)}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t;
}
const mat=t=>new THREE.MeshLambertMaterial({map:t});
const H=L.map.length,W=L.map[0].length;
const wall=(x,z)=>x<0||z<0||x>=W||z>=H||L.map[z][x]==='#';
const ft=tex('#5a4a35');ft.repeat.set(W*2,H*2);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(W*C,H*C),mat(ft));
floor.rotation.x=-Math.PI/2;floor.position.set((W-1)*C/2,0,(H-1)*C/2);scene.add(floor);
const box=new THREE.BoxGeometry(C,2.3,C),wm=mat(tex('#6e5638',true));
const bag=new THREE.SphereGeometry(.5,8,6),bm=mat(tex('#9a8a62'));
const pos={x:0,z:0},end={x:0,z:0},start={x:0,z:0};
L.map.forEach((row,z)=>[...row].forEach((ch,x)=>{
 if(ch==='S'){start.x=x*C;start.z=z*C}
 if(ch==='E'){end.x=x*C;end.z=z*C}
 if(ch!=='#')return;
 const sides=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>!wall(x+a,z+b));
 if(!sides.length)return;
 const m=new THREE.Mesh(box,wm);m.position.set(x*C,1.15,z*C);scene.add(m);
 sides.forEach(([a,b])=>{for(let i=-1;i<=1;i++){
  const s=new THREE.Mesh(bag,bm);s.scale.set(a?.6:1,.42,b?.6:1);
  s.position.set(x*C+a*1.35+(b?i:0),2.4,z*C+b*1.35+(a?i:0));scene.add(s)}});
}));
const flag=new THREE.Mesh(new THREE.BoxGeometry(.9,.55,.05),new THREE.MeshBasicMaterial({color:0xc0392b}));
const pole=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,3),new THREE.MeshLambertMaterial({color:0x222222}));
flag.position.set(end.x+.45,2.6,end.z);pole.position.set(end.x,1.5,end.z);scene.add(flag,pole);
let yaw,pitch,playing=false,time=0,jx=0,jy=0,joyId=null,lookId=null,lx=0,ly=0;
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
 $('menu').hidden=true;playing=true;
};
function resize(){renderer.setSize(innerWidth,innerHeight);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
let last=0,bob=0;
renderer.setAnimationLoop(now=>{
 const dt=Math.min((now-last)/1000,.05);last=now;
 if(playing&&innerWidth>innerHeight){
  time+=dt;const s=3.6*dt,sin=Math.sin(yaw),cos=Math.cos(yaw);
  const dx=(sin*jy+cos*jx)*s,dz=(cos*jy-sin*jx)*s;
  if(free(pos.x+dx,pos.z))pos.x+=dx;
  if(free(pos.x,pos.z+dz))pos.z+=dz;
  bob+=Math.hypot(jx,jy)*dt*9;
  const dist=Math.hypot(end.x-pos.x,end.z-pos.z);
  $('hud').innerHTML=`${L.name}<br>فاصله تا پرچم: ${Math.round(dist).toLocaleString('fa-IR')} متر`;
  if(dist<1.2){playing=false;stopJoy();$('title').textContent='به پرچم رسیدی';
   $('msg').textContent=`زمان: ${Math.round(time).toLocaleString('fa-IR')} ثانیه`;
   $('start').textContent='دوباره بازی کن';$('menu').hidden=false;reset()}
 }
 cam.position.set(pos.x,1.65+Math.sin(bob)*.04,pos.z);cam.rotation.set(pitch,yaw,0);
 renderer.render(scene,cam);
});
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
