// پناهگاه، درمانگاه، وسایل و آسمان
const mesh=(g,m,x,y,z,ry=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=o.receiveShadow=true;scene.add(o);return o};
const canvas=new THREE.MeshStandardMaterial({map:tex('hessian_230_diff_2k.jpg',3,true),color:0x6f735a,roughness:1,side:THREE.DoubleSide});
const beamV=box(.26,2.75,.26,true),glow=new THREE.MeshBasicMaterial({color:0xffb45a});
function lantern(x,y,z){mesh(new THREE.BoxGeometry(.14,.24,.14),glow,x,y,z).castShadow=false;
 const l=new THREE.PointLight(0xff9a3c,1.4,8,2);l.position.set(x,y-.2,z);scene.add(l)}
function roofBags(x,y,z,n){for(let i=0;i<n;i++)mesh(bagGeo,burlap,x,y,z+(i-(n-1)/2)*.55,Math.PI/2)}
// پناهگاه (خانه‌ی 3,10)
{const X=3*C,Z=10*C,e=X-1.5;
 for(const s of [-1.25,1.25])mesh(beamV,wood,e,1.37,Z+s);
 mesh(box(.34,.34,3.1),wood,e,2.55,Z);
 mesh(ribbed(3.3,3.1),iron,X,2.72,Z).rotation.x=-Math.PI/2;
 roofBags(e+.1,2.86,Z,5);lantern(X+.8,2.25,Z)}
// درمانگاه صحرایی (خانه‌های 14 و 15، ردیف 4 و 5)
{const X=14.5*C,Z=4.5*C;
 const tarp=new THREE.PlaneGeometry(6.2,6.2,8,8),q=tarp.attributes.position;
 for(let i=0;i<q.count;i++)q.setZ(i,-.22*Math.cos(q.getX(i)*.5)*Math.cos(q.getY(i)*.5));
 tarp.computeVertexNormals();mesh(tarp,canvas,X,2.95,Z).rotation.x=-Math.PI/2;
 for(const a of [-2.85,0,2.85])for(const b of [-2.85,2.85])mesh(beamV,wood,X+a,1.37,Z+b);
 for(const b of [-1.9,0,1.9]){mesh(box(1.9,.12,.75),canvas,X-1.7,.55,Z+b);
  for(const s of [-.4,.4])mesh(box(2.2,.07,.07),wood,X-1.7,.6,Z+b+s);
  for(const s of [-.8,.8])mesh(box(.08,.5,.7),wood,X-1.7+s,.27,Z+b)}
 lantern(X-1,2.35,Z)}
// وسایل پراکنده با instancing
const solids=[],crates=[],barrels=[],wires=[],d=new THREE.Object3D();
function put(list,x,y,z,ry){d.position.set(x,y,z);d.rotation.set(0,ry,0);d.updateMatrix();list.push(d.matrix.clone())}
const special=(x,z)=>(x===3&&z===10)||(x>=14&&x<=15&&z>=4&&z<=5);
L.map.forEach((row,z)=>[...row].forEach((ch,x)=>{
 if(ch==='#')return;
 const sides=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>wall(x+a,z+b));
 sides.forEach(([a,b])=>{if(ch!=='F'&&!special(x,z)&&hash(x*3+a,z*5+b)<.55)put(wires,x*C+a*2.45,TOP+.42,z*C+b*2.45,a?Math.PI/2:0)});
 if(ch!==' '||special(x,z)||!sides.length||hash(x*5,z*9)>.4)return;
 const [a,b]=sides[0],px=x*C+a*1.05,pz=z*C+b*1.05;
 if(hash(x,z*7)<.5){put(barrels,px,.5,pz,0);solids.push([px,pz,.34])}
 else{put(crates,px,.27,pz,hash(x,z)*.5);put(crates,px,.79,pz,-.3);solids.push([px,pz,.4])}
}));
for(let i=0;i<3;i++){const x=14*C-.6,z=4*C-1+i*.6;put(crates,x+3.3,.27,z,.1*i)}
solids.push([14*C+2.7,4*C-.4,.7]);
const coil=new THREE.Curve();coil.getPoint=(t,v=new THREE.Vector3())=>v.set(t*3-1.5,Math.sin(t*44)*.24,Math.cos(t*44)*.24);
for(const [g,m,list] of [[box(.75,.5,.5),wood,crates],[new THREE.CylinderGeometry(.32,.32,1,12),iron,barrels],[new THREE.TubeGeometry(coil,150,.014,3),new THREE.MeshStandardMaterial({color:0x2e2a26,metalness:.6,roughness:.6}),wires]]){
 const im=new THREE.InstancedMesh(g,m,list.length);list.forEach((mx,i)=>im.setMatrixAt(i,mx));im.frustumCulled=false;im.castShadow=im.receiveShadow=true;scene.add(im)}
const baseFree=free;
free=(x,z)=>baseFree(x,z)&&solids.every(([a,b,r])=>Math.hypot(x-a,z-b)>r+.3);
// آسمان ابری
{const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d');
 g.fillStyle='#8a8478';g.fillRect(0,0,512,256);
 for(let i=0;i<260;i++){g.fillStyle=i%2?'#5f5d5822':'#c2beb41c';g.beginPath();g.ellipse(Math.random()*512,Math.random()*100,20+Math.random()*50,6+Math.random()*16,0,0,7);g.fill()}
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;
 const sky=new THREE.Mesh(new THREE.SphereGeometry(60,24,12),new THREE.MeshBasicMaterial({map:t,side:THREE.BackSide,fog:false}));
 sky.frustumCulled=false;sky.onBeforeRender=()=>{sky.position.copy(cam.position);sky.updateMatrixWorld()};scene.add(sky)}
renderer.shadowMap.needsUpdate=true;
