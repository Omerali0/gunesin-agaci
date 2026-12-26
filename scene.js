// Güneş'in ağacı: 3D sahne. index.html'deki düğmelere basarak konuşur, kendi başına veri tutmaz.
import * as T from "three";
import {EffectComposer} from "three/addons/postprocessing/EffectComposer.js";
import {RenderPass} from "three/addons/postprocessing/RenderPass.js";
import {UnrealBloomPass} from "three/addons/postprocessing/UnrealBloomPass.js";
import {OutputPass} from "three/addons/postprocessing/OutputPass.js";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";

const $ = s => document.querySelector(s), html = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;
const {sin, cos, PI, min, max, abs, exp, log, sqrt, hypot} = Math, TAU = PI*2;
const clamp = (v,a=0,b=1) => min(b,max(a,v)), mix = (a,b,t) => a+(b-a)*t, smooth = (a,b,x) => {x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
let seed = 11; const rnd = () => (seed = seed*16807 % 2147483647)/2147483647, rr = (a,b) => a+(b-a)*rnd();
const col = h => new T.Color(h), polar = (a,r,y) => new T.Vector3(sin(a)*r,y,cos(a)*r);

// yazılar tuvale çizilmeden önce fontlar insin
try{await Promise.race([Promise.all([document.fonts.load('700 50px Caveat',"ğüşıöç"),document.fonts.load('700 50px DynaPuff',"ğüş")]),new Promise(r=>setTimeout(r,2500))])}catch{}

/* ---------- temel ---------- */
const canvas = $("#gl"), renderer = new T.WebGLRenderer({canvas, antialias:false, powerPreference:"high-performance"});
renderer.toneMapping = T.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
const scene = new T.Scene(), world = new T.Group(), FOV = 30, K = 2*Math.tan(FOV*PI/360);
const camera = new T.PerspectiveCamera(FOV,1,.1,600); scene.add(world);

const mat = (c,o={}) => new T.MeshStandardMaterial({color:c,roughness:.72,...o});
const glow = (c,k=1) => new T.MeshBasicMaterial({color:col(c).multiplyScalar(k)});
const add = (p,g,m,x=0,y=0,z=0) => {const q=new T.Mesh(g,m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;p.add(q);return q};
const group = (p,x=0,y=0,z=0) => {const g=new T.Group();g.position.set(x,y,z);p.add(g);return g};
const sph = (r,d=28) => new T.SphereGeometry(r,d,max(10,d*.7|0)), cyl = (a,b,h,n=24) => new T.CylinderGeometry(a,b,h,n), rbox = (w,h,d,r=.05) => new RoundedBoxGeometry(w,h,d,4,r);
const inst = (p,g,m,list,shadow=true) => {const q=new T.InstancedMesh(g,m,list.length),o=new T.Object3D();list.forEach((e,i)=>{o.position.copy(e.p);o.quaternion.identity();if(e.q?.isQuaternion)o.quaternion.copy(e.q);if(e.e)o.rotation.set(...e.e);o.scale.set(...(Array.isArray(e.s)?e.s:[1,1,1]));o.updateMatrix();q.setMatrixAt(i,o.matrix);if(e.c)q.setColorAt(i,e.c)});q.castShadow=shadow;q.receiveShadow=shadow;q.frustumCulled=false;p.add(q);return q};
const draw = (w,h,f) => {const c=document.createElement("canvas");c.width=w;c.height=h;f(c.getContext("2d"),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t};
const puffT = draw(128,128,(x)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,"#fff");g.addColorStop(.35,"#ffffffa0");g.addColorStop(.7,"#ffffff28");g.addColorStop(1,"#fff0");x.fillStyle=g;x.fillRect(0,0,128,128)});
const heartShape = (()=>{const s=new T.Shape();s.moveTo(0,-1);s.bezierCurveTo(-1.7,.2,-.9,1.35,0,.5);s.bezierCurveTo(.9,1.35,1.7,.2,0,-1);return s})();
const heartGeo = (s,d) => {const g=new T.ExtrudeGeometry(heartShape,{depth:d/s,bevelEnabled:true,bevelSize:.12,bevelThickness:.14,bevelSegments:4,curveSegments:16});g.scale(s,s,s);g.center();return g};

const CRIMSON="#b3142f", GOLD="#ffb52e", TEAL="#38c7b8", LIME="#cfe04f", PINK="#ff8fa0", SNOW="#f4f0fb";
const gold = mat(GOLD,{metalness:.95,roughness:.24}), snowM = mat(SNOW,{roughness:.88}), wood = mat("#6e3a20",{roughness:.9});

/* ---------- gök ---------- */
const skyU = {t:{value:0},dawn:{value:0},night:{value:0}};
const sky = new T.Mesh(new T.SphereGeometry(300,48,32), new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyU,
  vertexShader:`varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float t,dawn,night;varying vec3 d;
  float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  void main(){vec3 v=normalize(d);float y=v.y,a=atan(v.x,v.z);
    vec3 top=vec3(.010,.002,.016),mid=vec3(.050,.004,.026),low=vec3(.30,.016,.040),hor=vec3(.86,.17,.13);
    low=mix(low,vec3(.11,.006,.03),night);hor=mix(hor,vec3(.24,.015,.045),night);
    low*=.55+.45*dawn;hor*=.4+.6*dawn;
    vec3 c=mix(hor,low,smoothstep(-.20,-.02,y));c=mix(c,mid,smoothstep(-.03,.17,y));c=mix(c,top,smoothstep(.12,.7,y));
    c=mix(c,low*.55,smoothstep(-.22,-.6,y));
    vec3 g=v*95.;float r=h31(floor(g));float st=smoothstep(.2,0.,length(fract(g)-.5))*step(.982,r);
    c+=st*smoothstep(-.02,.2,y)*(.55+.45*sin(t*2.+r*900.))*vec3(1.5,1.2,1.);
    float w=sin(a*3.+t*.10)+.6*sin(a*7.-t*.16)+.35*sin(a*13.+t*.21),h=y-(.155+.035*w);
    float band=smoothstep(-.02,.045,h)*exp(-max(h,0.)*8.);
    float ray=.74+.15*sin(a*61.+6.*sin(a*5.+t*.22))+.11*sin(a*137.-4.*sin(a*4.-t*.17));ray*=.45+.55*smoothstep(-.6,.9,sin(a*2.+t*.05)+.5*sin(a*5.-t*.08));
    vec3 au=mix(vec3(0.,.85,.55),vec3(.55,.06,.62),smoothstep(0.,.16,h));
    c+=au*band*ray*.5*(.35+.65*dawn);
    gl_FragColor=vec4(c,1.);}`}));
sky.renderOrder=-10; sky.frustumCulled=false; scene.add(sky);
{ // yansımalar için küçük ortam
  const e=new T.Scene(), g=new T.Mesh(sph(20,32),new T.MeshBasicMaterial({color:"#8c2a38",side:T.BackSide})); e.add(g);
  for(const [x,y,z,s,c,k] of [[6,9,8,4,"#fff1d8",9],[-9,6,4,3,"#ffd9b8",6],[0,12,-6,5,"#ffd070",6],[-8,2,-9,3,"#3fe0cc",3],[9,1,-7,3,"#ff6f8a",3],[0,-10,0,9,"#ffd9d0",.9]]){const m=add(e,sph(s,16),glow(c,k),x,y,z);m.castShadow=false}
  const pm=new T.PMREMGenerator(renderer); scene.environment=pm.fromScene(e,.02).texture; scene.environmentIntensity=.42; pm.dispose();
}
scene.add(new T.HemisphereLight("#d8c4ff","#8a2348",.72));
const key=new T.DirectionalLight("#fff1ea",1.5); key.position.set(-7,13,10); key.castShadow=true; key.shadow.mapSize.set(2048,2048); key.shadow.radius=5; key.shadow.normalBias=.035; key.shadow.bias=-.0004;
Object.assign(key.shadow.camera,{left:-9,right:9,top:10,bottom:-7,near:1,far:36}); scene.add(key);
const rim=new T.DirectionalLight("#5fe3d2",.9); rim.position.set(6,5,-12); scene.add(rim);

/* ---------- ada ---------- */
const wob = (a,k=1) => sin(a*3+1)*.5+sin(a*5+2.2)*.32+sin(a*9*k+.4)*.18;
const lathe = (pts,n,f,m) => {const g=new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=hypot(x,z),a=r<.001?0:Math.atan2(x,z),[nr,ny]=f(r,y,a);p.setXYZ(i,sin(a)*nr,ny,cos(a)*nr)}g.computeVertexNormals();return add(world,g,m)};
const ground=mat("#e6ecff",{roughness:.9,side:T.DoubleSide});
lathe([[.001,0],[2,0],[4.5,0],[5.2,.03],[5.9,.12],[6.5,.12],[6.95,-.08],[7.15,-.42],[7,-.75],[6.5,-.8]],120,(r,y,a)=>r<4.6?[r,y]:[r+wob(a)*.34*smooth(4.8,7,r),y+(sin(a*6)+sin(a*11+1))*.05*smooth(4.8,6,r)-max(0,sin(a*17))*.18*(y<-.3?1:0)],ground);
lathe([[6.9,-.55],[6.5,-1.1],[5.5,-1.7],[4.6,-2.4],[3.3,-3.1],[2.2,-4],[1,-4.7],[.001,-5.1]],46,(r,y,a)=>[r*(1+.13*sin(a*7+y*3)+.08*sin(a*13+y*7))+wob(a)*.2*(r/7),y+sin(a*9+y)*.14],mat("#7b3546",{flatShading:true,roughness:.95,side:T.DoubleSide}));
inst(world,new T.ConeGeometry(.07,.7,6),mat("#ffe3e6",{roughness:.15,metalness:.1}),Array.from({length:44},(_,i)=>{const a=i/44*TAU+rr(-.04,.04);return{p:polar(a,6.75+wob(a)*.33,-1.05),e:[PI,0,0],s:[1,rr(.5,1.5),1]}}),false);
const rocks=[];for(let i=0;i<6;i++){const g=group(world);const s=rr(.25,.6);add(g,new T.IcosahedronGeometry(s,0),mat("#8a3f50",{flatShading:true}));const c=add(g,sph(s*.86,14),snowM,0,s*.34,0);c.scale.y=.5;rocks.push({g,a:i/6*TAU+.4,r:rr(10,13),y:rr(-4,-1.2),k:rnd()*6})}

/* ---------- ağaç ---------- */
const Y0=1.15,H=5.55,TOP=Y0+H; const R = y => 2.4*Math.pow(clamp(1-(y-Y0)/H),.92)+.1;
const tree = group(world); add(tree,cyl(.26,.4,1.8,14),wood,0,.75,0);
add(tree,cyl(.95,.78,.62,36),mat(CRIMSON,{roughness:.35}),0,.31,0); add(tree,new T.TorusGeometry(.95,.06,10,48),gold,0,.62,0).rotation.x=PI/2;
{ const tufts=[],caps=[],L=27,up=new T.Vector3(0,1,0),d=new T.Vector3(),dark=col("#0b4a33"),lite=col("#37a566"),ice=col("#e9fff2");
  for(let l=0;l<L;l++){const t=l/(L-1),y=Y0+t*(H-.1),rad=R(y),nb=Math.round(7+(1-t)*15);
    for(let b=0;b<nb;b++){const a=b/nb*TAU+l*2.4+rr(-.12,.12),len=rad*rr(.86,1.1),n=max(2,Math.round(len*3.1)),sl=mix(-.34,.75,Math.pow(t,3));
      for(let s=0;s<=n;s++){const u=.24+.76*s/n,p=polar(a,len*u,y+sl*len*u*.7+.16*len*u*u);
        for(const k of s===n?[0,.55,-.55]:[.75,-.75,.1]){d.set(sin(a+k),sl*.6+rr(-.05,.42),cos(a+k)).normalize();const w=rnd()<.2*u+(s===n?.16:0);
          tufts.push({p:p.clone(),q:new T.Quaternion().setFromUnitVectors(up,d),s:[rr(.8,1.25),rr(.75,1.2)*(1-t*.25),rr(.8,1.25)],c:dark.clone().lerp(lite,clamp(u*.85+rr(-.2,.25))).lerp(ice,w?.7:0)})}
        if(s===n&&rnd()<.5)caps.push({p:p.clone().add(new T.Vector3(0,.05,0)),s:[rr(.12,.2),.06,rr(.12,.2)],e:[0,a,0]})}}}
  const g=new T.ConeGeometry(.062,.42,5,1,true);g.translate(0,.19,0);
  inst(tree,g,mat("#fff",{roughness:.82,side:T.DoubleSide}),tufts);inst(tree,sph(1,10),snowM,caps);
  add(tree,new T.ConeGeometry(1.75,H*.96,24),mat("#07301f",{roughness:1}),0,Y0+H*.47,0);
}
const PH=[[.3,4.45],[1.8,3.55],[3.35,2.65],[5.83,1.9]], SL=[[-.62,3.35],[.62,2.7],[.12,1.72],[1.18,1.75],[2.62,1.9],[3.0,3.85],[4.7,2.9]];
const far=(a,y,k)=>[...PH,...SL].every(([b,v])=>hypot(abs(((a-b+PI)%TAU+TAU)%TAU-PI)*R(y),y-v-.1)>k);
{ const L=[],cap=[],cs=["#d5213f",GOLD,"#25b3a4","#ff7d92","#f2f2f2"].map(col);
  for(let i=0;i<220&&L.length<62;i++){const y=rr(1.3,6),a=rnd()*TAU;if(!far(a,y,.58))continue;const s=rr(.11,.19)*(y>5?.75:1),p=polar(a,R(y)+.1,y-.08);if(L.some(o=>o.p.distanceTo(p)<.42))continue;L.push({p,s:[s,s,s],c:cs[L.length%5]});cap.push({p:p.clone().add(new T.Vector3(0,s,0)),s:[s,s,s]})}
  inst(tree,sph(1,24),mat("#fff",{metalness:.85,roughness:.16}),L);inst(tree,cyl(.28,.28,.4,10),gold,cap,false);
}
{ // altın kurdele
  const n=520,v=[],ix=[];for(let i=0;i<=n;i++){const t=i/n,y=1.45+t*4.95,a=-t*TAU*5.5+.9,r=R(y)+.1+.05*sin(t*260);for(const s of[-.06,.06]){const p=polar(a,r+s*.35,y+s-.05*sin(t*130));v.push(p.x,p.y,p.z)}if(i<n){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();add(tree,g,mat("#ffbf45",{metalness:.9,roughness:.3,side:T.DoubleSide}));
}
const bulbs=Array.from({length:210},(_,i)=>{const t=i/209,y=1.22+t*5.2,a=t*TAU*9.3;return{p:polar(a,R(y)+.13,y+.06*sin(i*1.9)),t,h:col(["#ffd23f","#46f0dc","#ff6b86","#fff2d0","#d8f04a"][i%5]),k:rnd()*6,c:col("#000")}});
const bulbM=inst(tree,sph(.066,10),new T.MeshBasicMaterial(),bulbs,false);

/* ---------- Güneş ---------- */
const sun=group(world,0,TOP+.72,0),SUN=sun.position.clone(),face=group(sun);
{ const tx=draw(1024,512,(x,w,h)=>{x.fillStyle="#ffc42a";x.fillRect(0,0,w,h);x.translate(256,262);x.strokeStyle="#7a2d0c";x.lineWidth=13;x.lineCap="round";
    x.beginPath();x.arc(-44,-6,21,PI*1.12,PI*1.88);x.stroke();x.beginPath();x.arc(44,-6,21,PI*1.12,PI*1.88);x.stroke();x.beginPath();x.arc(0,16,34,PI*.14,PI*.86);x.stroke();
    x.fillStyle="#ff7a5c";for(const s of[-76,76]){x.beginPath();x.ellipse(s,24,18,14,0,0,7);x.fill()}});
  add(face,sph(.52,40),new T.MeshBasicMaterial({map:tx,color:col("#fff").multiplyScalar(1.3)})).castShadow=false}
const rays=group(face);for(let i=0;i<14;i++){const a=i/14*TAU,l=i%2?.3:.46,m=add(rays,new T.ConeGeometry(.115,l,12),glow("#ffa617",1.7),sin(a)*(.6+l/2),cos(a)*(.6+l/2),0);m.rotation.z=-a;m.scale.z=.6;m.castShadow=false}
const flare=(s,c,o,map=puffT)=>{const q=new T.Sprite(new T.SpriteMaterial({map,color:c,transparent:true,opacity:o,blending:T.AdditiveBlending,depthWrite:false}));q.scale.set(s,s,1);return q};
const starT=draw(512,512,x=>{x.translate(256,256);for(let i=0;i<18;i++){x.rotate(TAU/18);const l=i%2?250:165,g=x.createLinearGradient(0,0,0,l);g.addColorStop(0,"#ffffff90");g.addColorStop(1,"#fff0");x.fillStyle=g;x.beginPath();x.moveTo(-3,0);x.lineTo(-17,l);x.lineTo(17,l);x.lineTo(3,0);x.fill()}});
const halo=flare(6.4,"#ff9a3d",.5),burst=flare(8.5,"#ffb84d",.0,starT);sun.add(halo,burst);
const sunL=new T.PointLight("#ffb84a",13,26,2);sunL.position.set(0,1.3,0);sun.add(sunL);

/* ---------- fotoğraflı süsler ---------- */
const load=u=>new Promise((ok,no)=>new T.TextureLoader().load(u,t=>{t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;ok(t)},undefined,no));
const IDS=[...document.querySelectorAll("#photos img")].map(i=>i.getAttribute("src").replace("foto","sus")), RIM=[GOLD,"#ff6f88","#2fd0bf","#cfe04f"];
const picks=[],proxy=(g,p,o)=>{const m=new T.Mesh(g,new T.MeshBasicMaterial());m.visible=false;p.add(m);Object.assign(m.userData,o);picks.push(m);return m};
const photos=PH.map(([a,y],i)=>{const g=group(tree);g.position.copy(polar(a,R(y)+.52,y+.62));g.rotation.y=a;const b=group(g,0,-.62,0),m=mat(RIM[i],{metalness:.9,roughness:.2});
  const back=new T.SphereGeometry(.47,40,24,PI,PI);add(b,back,m);add(b,new T.TorusGeometry(.455,.034,14,64),m);
  const cg=new T.CircleGeometry(.445,56),p=cg.attributes.position;for(let k=0;k<p.count;k++)p.setZ(k,.02);const pic=add(b,cg,new T.MeshBasicMaterial({color:"#ececec"}));pic.castShadow=false;
  const gl=add(b,new T.SphereGeometry(.47,40,24,0,PI),new T.MeshPhysicalMaterial({color:"#000",transparent:true,opacity:.42,roughness:.02,clearcoat:.4,specularIntensity:.6,depthWrite:false,blending:T.AdditiveBlending}));gl.castShadow=false;
  add(b,cyl(.085,.085,.13,16),gold,0,.5,0);add(g,cyl(.008,.008,.2,6),gold,0,.02,0);
  proxy(sph(.52,12),b,{act:()=>$(`.ball[data-photo="${i}"]`).click(),obj:b});return{g,b,pic,a,y,r:R(y)+.52,k:i*1.7}});

/* ---------- not kâğıtları ---------- */
const tagC=SL.map(()=>{const c=document.createElement("canvas");c.width=300;c.height=390;return c});
const paintTag=(i,n)=>{const c=tagC[i],x=c.getContext("2d");x.clearRect(0,0,300,390);x.fillStyle=n?n.color:"#fffaf2";x.beginPath();x.moveTo(70,6);x.lineTo(230,6);x.lineTo(294,76);x.lineTo(294,366);x.quadraticCurveTo(294,384,276,384);x.lineTo(24,384);x.quadraticCurveTo(6,384,6,366);x.lineTo(6,76);x.closePath();x.fill();
  x.lineWidth=5;x.strokeStyle="#3d0a1722";x.stroke();x.fillStyle="#a5142f";x.beginPath();x.arc(150,48,23,0,7);x.fill();x.fillStyle="#0d3a2a";x.beginPath();x.arc(150,48,13,0,7);x.fill();x.textAlign="center";
  if(!n){x.fillStyle="#a5142f";x.font='700 150px DynaPuff,sans-serif';x.fillText("+",150,235);x.fillStyle="#3d0a17";x.font='700 76px Caveat,cursive';x.fillText("yaz",150,330)}
  else{x.fillStyle="#3d0a17";x.font='700 50px Caveat,cursive';let l="",y=126,k=0;const put=s=>{if(k<6){x.fillText(k===5?s.replace(/.{2}$/,"…"):s,150,y+k*46);k++}};
    for(let w of n.text.split(/\s+/)){while(x.measureText(w).width>260&&w.length>1){let q=w.length;while(q>1&&x.measureText(w.slice(0,q)).width>260)q--;if(l){put(l);l=""}put(w.slice(0,q));w=w.slice(q)}
      if(l&&x.measureText(l+" "+w).width>260){put(l);l=w}else l=l?l+" "+w:w}if(l)put(l)}};
const tags=SL.map(([a,y],i)=>{const g=group(tree);g.position.copy(polar(a,R(y)+.36,y+.38));g.rotation.y=a;const b=group(g),t=new T.CanvasTexture(tagC[i]);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;
  const pg=new T.PlaneGeometry(.6,.78,8,8),p=pg.attributes.position;for(let k=0;k<p.count;k++)p.setZ(k,.05*Math.pow(p.getX(k)/.3,2)+.03*p.getY(k));pg.computeVertexNormals();
  const m=add(b,pg,new T.MeshStandardMaterial({map:t,alphaTest:.5,side:T.DoubleSide,roughness:.85,emissive:"#fff",emissiveMap:t,emissiveIntensity:.32}),0,-.4,.05);
  add(b,cyl(.01,.01,.24,6),gold,0,.04,.04);proxy(new T.BoxGeometry(.64,.84,.2),b,{act:()=>$(`.tag[data-slot="${i}"]`).click(),obj:b}).position.y=-.4;return{g,b,t,a,y,k:i*1.3,drop:0}});
const blocker=proxy(new T.ConeGeometry(2.1,H,20),tree,{});blocker.position.y=Y0+H/2;

/* ---------- kutular ---------- */
const stripes=draw(64,256,(x)=>["#1c6b46","#fff3e2","#6b3a22","#fff3e2","#1c6b46","#fff3e2","#6b3a22","#fff3e2"].forEach((c,i)=>{x.fillStyle=c;x.fillRect(0,i*32,64,33)}));
const gifts=[[-1.45,2.35,1.15,.85,{map:stripes,color:"#fff"},CRIMSON,.25],[.05,2.85,.88,.92,{color:"#27b7a8"},GOLD,-.12],[1.6,2.3,1.05,.72,{color:LIME},"#e0284a",-.4]].map(([x,z,w,h,m,r,ry],i)=>{
  const g=group(world,x,0,z);g.rotation.y=ry;const bm=mat("#fff",{roughness:.5,...m}),rm=mat(r,{roughness:.3,metalness:r===GOLD?.7:.1});add(g,rbox(w,h,w),bm,0,h/2,0);add(g,rbox(w*1.012,h,w*.17,.02),rm,0,h/2,0);add(g,rbox(w*.17,h,w*1.012,.02),rm,0,h/2,0);
  const hinge=group(g,0,h,-w*.53),lid=group(hinge,0,0,w*.53),lh=h*.25;add(lid,rbox(w*1.08,lh,w*1.08),mat("#fff",{roughness:.5,color:m.map?"#fff3e2":m.color}),0,lh/2-.03,0);add(lid,rbox(w*1.095,lh*1.02,w*.17,.02),rm,0,lh/2-.03,0);add(lid,rbox(w*.17,lh*1.02,w*1.095,.02),rm,0,lh/2-.03,0);
  for(const s of[-1,1])for(const k of[0,1]){const b=add(lid,new T.TorusGeometry(w*.15,w*.045,10,24),rm,s*w*.14*(k?.25:1),lh+w*.1,k?s*w*.14:0);b.rotation.set(0,k?PI/2:0,s*.5);b.scale.set(1.15,.8,1.5)}add(lid,sph(w*.075,16),rm,0,lh+w*.05,0);
  const gl=flare(w*3,"#ffd36b",0);gl.position.y=h+.2;g.add(gl);proxy(new T.BoxGeometry(w*1.15,h*1.6,w*1.15),g,{act:()=>$(`.gift[data-gift="${i}"]`).click(),obj:g}).position.y=h*.7;return{g,hinge,gl,h,o:0,to:0}});

/* ---------- tren ---------- */
const TR=4.02;for(const r of[TR-.17,TR+.17]){const m=add(world,new T.TorusGeometry(r,.025,8,120),mat("#b98a5a",{metalness:.8,roughness:.35}),0,.06,0);m.rotation.x=PI/2}
inst(world,rbox(.1,.04,.52,.015),wood,Array.from({length:76},(_,i)=>({p:polar(i/76*TAU,TR,.03),e:[0,i/76*TAU,0]})));
const wheels=(g,xs)=>{for(const x of xs)for(const z of[-.2,.2]){const w=add(g,cyl(.1,.1,.05,18),gold,x,.17,z);w.rotation.x=PI/2}};
const cars=[0,1,2,3].map(i=>{const g=group(world);if(!i){const red=mat(CRIMSON,{roughness:.3}),gr=mat("#125a41",{roughness:.3});add(g,rbox(.86,.12,.4,.04),gr,0,.24,0);const b=add(g,cyl(.17,.17,.5,22),red,.15,.46,0);b.rotation.z=PI/2;const n=add(g,cyl(.175,.175,.05,22),gold,.41,.46,0);n.rotation.z=PI/2;add(g,rbox(.32,.46,.4,.04),red,-.25,.52,0);add(g,rbox(.42,.07,.5,.03),snowM,-.25,.78,0);add(g,cyl(.075,.05,.2,14),gold,.28,.7,0);add(g,sph(.06,14),glow("#fff0b0",2.4),.46,.46,0);add(g,rbox(.02,.16,.24,.005),glow("#ffc65c",1.4),-.415,.6,0);wheels(g,[-.26,.02,.28])}
  else{add(g,rbox(.7,.26,.42,.05),mat([0,"#27b7a8",LIME,PINK][i],{roughness:.35}),0,.36,0);wheels(g,[-.2,.2]);if(i===1){const h=add(g,heartGeo(.16,.09),mat("#e3203f",{roughness:.2}),0,.68,0);g.userData.h=h}else if(i===2){for(const[x,z,c,s]of[[-.15,0,GOLD,.14],[.13,.06,"#e0284a",.13],[.02,-.08,TEAL,.13]])add(g,sph(s,18),mat(c,{metalness:.8,roughness:.2}),x,.54,z)}else{add(g,rbox(.3,.26,.28,.03),mat("#fff3e2"),0,.6,0);add(g,rbox(.31,.27,.07,.01),mat(CRIMSON),0,.6,0)}}
  return g});
const puffs=Array.from({length:14},(_,i)=>{const s=new T.Sprite(new T.SpriteMaterial({map:puffT,color:"#ffe9e2",transparent:true,opacity:0,depthWrite:false}));world.add(s);return{s,l:i/14,v:new T.Vector3(),chim:i>7}});
proxy(new T.BoxGeometry(1.2,1.1,.8),cars[0],{act:()=>{train.boost=3},obj:cars[0]});const train={a:.6,boost:0};

/* ---------- kardan adamlar ---------- */
const couple=[];const dot=mat("#2a0a12",{roughness:.3});
{ const base=(x,z,ry,s)=>{const g=group(world,x,0,z);g.rotation.y=ry;g.scale.setScalar(s);const b=group(g);add(b,sph(.55),snowM,0,.46,0);const h=group(b,0,1.2,0);add(h,sph(.37),snowM);for(const y of[.5,.7])add(b,sph(.035,10),dot,0,y,.545-abs(y-.5)*.2);
    for(const s of[-1,1]){add(h,sph(.05,12),mat("#ff9c8a"),s*.22,-.06,.275).scale.z=.4}const n=add(h,new T.ConeGeometry(.045,.24,12),mat("#ff8a2b"),0,-.02,.45);n.rotation.x=PI/2;
    const sm=add(h,new T.TorusGeometry(.09,.014,8,18,PI*.8),dot,0,-.11,.335);sm.rotation.z=PI*1.1;couple.push({g,b,h});return[b,h]};
  const scarf=(b,cs)=>{const n=cs.length*3;for(let i=0;i<n;i++){const m=add(b,new T.TorusGeometry(.33,.085,12,8,TAU/n*1.04),mat(cs[i%cs.length],{roughness:1}),0,.93,0);m.rotation.set(PI/2,0,i*TAU/n)}for(let i=0;i<5;i++)add(b,rbox(.17,.11,.07,.02),mat(cs[i%cs.length],{roughness:1}),.2,.84-i*.1,.42+.02*i)};
  const[b1,h1]=base(-5.75,1.55,-.55,1.0);scarf(b1,["#1c6b46","#fff3e2","#6b3a22"]);
  inst(h1,sph(1,12),mat("#4a2618",{roughness:.95}),Array.from({length:88},()=>{for(;;){const v=new T.Vector3(rr(-1,1),rr(-1,1),rr(-1,1)).normalize();if((v.z>.35&&v.y<.62)||v.y<-.75)continue;const s=rr(.07,.13);return{p:v.multiplyScalar(v.y<-.1?.4:.37).add(new T.Vector3(0,v.y<-.05?-.06:.02,0)),s:[s,s,s]}}}));
  for(const s of[-1,1])add(h1,rbox(.21,.1,.03,.02),mat("#2b2015",{roughness:.08,metalness:.4}),s*.125,.07,.36);add(h1,cyl(.008,.008,.12,6),gold,0,.09,.38).rotation.z=PI/2;const tg=add(h1,cyl(.035,.035,.015,14),mat("#18a566"),0,.05,.4);tg.rotation.x=PI/2;
  const[b2,h2]=base(-4.42,2.25,-.6,1.1);scarf(b2,[CRIMSON]);for(const s of[-1,1])add(h2,sph(.04,12),dot,s*.13,.07,.335);
  const cap=mat("#143a30",{roughness:.8});add(h2,new T.SphereGeometry(.392,28,14,0,TAU,0,PI*.42),cap,0,.03,-.01);const br=add(h2,cyl(.24,.24,.03,28),cap,0,.16,.3);br.scale.z=1.1;br.rotation.x=.12;add(h2,rbox(.14,.05,.02,.008),mat("#fff"),0,.27,.31).rotation.x=-.65;
  for(const s of[-1,1]){const m=add(h2,sph(.075,12),mat("#33201a",{roughness:.9}),s*.065,-.085,.345);m.scale.set(1.15,.42,.5);m.rotation.z=-s*.25}
}
const love=add(world,heartGeo(.24,.14),new T.MeshStandardMaterial({color:"#e8213f",roughness:.2,emissive:"#e8213f",emissiveIntensity:.7}),-5.12,2.3,1.95);love.castShadow=false;
proxy(new T.BoxGeometry(2.9,2.6,1.9),world,{act:()=>$("#pair").click(),obj:love}).position.set(-5.1,1.2,1.9);

/* ---------- taş ev, begonvil, çamlar ---------- */
{ const g=group(world,-4.75,0,-2.75);g.rotation.y=.78;const wall=mat("#f7e6d6",{roughness:.95}),blue=mat("#1f66bd",{roughness:.5}),lit=glow("#ffbe55",1.5);
  add(g,rbox(2,1.45,1.45,.03),wall,0,.7,0);for(let i=0;i<16;i++)add(g,rbox(rr(.14,.26),.08,.03,.01),mat("#dcbfa8"),rr(-.9,.9),rr(.15,1.3),.72);
  const rf=(w,h,d)=>{const s=new T.Shape();s.moveTo(-w,0);s.lineTo(0,h);s.lineTo(w,0);const e=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:3});e.translate(0,0,-d/2);e.rotateY(PI/2);return e};
  add(g,rf(.92,.82,2.15),mat("#a4483a"),0,1.4,0);add(g,rf(.86,.84,2.05),snowM,0,1.52,0);add(g,rbox(.3,.7,.3,.02),wall,.55,2.1,-.25);add(g,rbox(.38,.12,.38,.05),snowM,.55,2.48,-.25);
  for(const x of[-.62,.62]){add(g,rbox(.32,.42,.04,.01),lit,x,.85,.72);add(g,rbox(.03,.42,.05,.005),wall,x,.85,.73);add(g,rbox(.32,.03,.05,.005),wall,x,.85,.73);for(const s of[-1,1])add(g,rbox(.13,.48,.05,.015),blue,x+s*.235,.85,.74)}
  add(g,rbox(.4,.8,.06,.03),blue,0,.42,.73);add(g,sph(.03,10),gold,.12,.42,.78);add(g,rbox(.03,.42,.32,.01),lit,1.005,.85,0);
  const lf=[],fl=[];for(let i=0;i<150;i++){const t=rnd(),p=new T.Vector3(mix(-1.05,-.3,t*t)+rr(-.1,.1),mix(.1,1.5,Math.pow(rnd(),.7)),.76+rr(-.05,.16));(i%3?fl:lf).push({p,s:i%3?[.055,.055,.04].map(v=>v*rr(.8,1.3)):[.13,.13,.07]})}
  inst(g,sph(1,8),mat("#2a7a4d"),lf);inst(g,new T.IcosahedronGeometry(1,0),mat("#fff",{emissive:"#ffdfe6",emissiveIntensity:.25}),fl);
  const wl=new T.PointLight("#ffae4a",5,4.5,1.8);wl.position.set(0,1,1.5);g.add(wl);
  const cy=(x,z,s)=>{const m=add(world,sph(.36,14),mat("#14553c",{roughness:.95}),x,1.5*s,z);m.scale.set(s,4.2*s,s)};cy(-3.05,-4.75,1.05);cy(-2.4,-5.1,.8);
}
for(const[a,r,s]of[[1.1,6.05,.95],[1.42,6.2,.7],[2.3,5.95,1.15],[2.62,6.2,.8],[2.95,5.7,.65],[.82,6.3,.55]]){const p=polar(a,r,0),g=group(world,p.x,0,p.z);g.scale.setScalar(s);add(g,cyl(.1,.13,.4,8),wood,0,.2,0);[[.72,.95,.7],[.56,.85,1.2],[.38,.75,1.65]].forEach(([w,h,y])=>{add(g,new T.ConeGeometry(w,h,14),mat("#1d6e4b",{roughness:.95}),0,y,0);add(g,new T.ConeGeometry(w*.62,h*.6,14),snowM,0,y+h*.215,0)})}

/* ---------- bulutlar ve fenerler ---------- */
const clouds=Array.from({length:62},(_,i)=>{const inn=i<22,s=new T.Sprite(new T.SpriteMaterial({map:puffT,color:inn?"#ffc3b4":["#ff9f88","#ffb79c","#e8657a"][i%3],transparent:true,opacity:0,depthWrite:false,fog:false})),k=inn?rr(3,5):rr(13,30);s.scale.set(k*1.5,k*.72,1);world.add(s);return{s,inn,a:rnd()*TAU,r:inn?rr(2.5,6.4):rr(17,72),y:inn?rr(-4.7,-3):rr(-15,-6.5),v:rr(.004,.014),o:inn?.42:.5}});
const lgeo=(()=>{const g=new T.CylinderGeometry(.3,.2,.62,12,3,false),p=g.attributes.position,c=[];for(let i=0;i<p.count;i++){const t=clamp((p.getY(i)+.31)/.62),q=col("#ffb62e").multiplyScalar(1.45).lerp(col("#e8452a").multiplyScalar(.9),Math.pow(t,.6));c.push(q.r,q.g,q.b)}g.setAttribute("color",new T.Float32BufferAttribute(c,3));return g})();
const lanM=new T.MeshBasicMaterial({vertexColors:true}),lans=Array.from({length:96},()=>({a:rnd()*TAU,r:rr(12,46),y:rr(-12,30),v:rr(.25,.6),s:rr(.7,1.5),k:rnd()*6,p:new T.Vector3()})),lanI=inst(world,lgeo,lanM,lans,false),obj=new T.Object3D();
const wish=Array.from({length:4},()=>{const g=group(world);const m=add(g,lgeo,lanM);m.castShadow=false;g.add(flare(2.6,"#ff9a3d",.5));const h=add(g,heartGeo(.11,.03),glow("#ff3d5e",1.6),0,0,.29);h.castShadow=false;g.visible=false;return{g,t:-1,o:new T.Vector3()}});

/* ---------- kar, kalpler, altın toz ---------- */
const PT={t:{value:0},px:{value:1},globe:{value:0},spin:{value:0},lift:{value:0},on:{value:0}};
const points=(n,vs,fs,blend)=>{const g=new T.BufferGeometry(),p=[],r=[];for(let i=0;i<n;i++){p.push(rnd(),rnd(),rnd());r.push(rnd(),rnd(),rnd(),rnd())}g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("r",new T.Float32BufferAttribute(r,4));
  const m=new T.Points(g,new T.ShaderMaterial({uniforms:PT,transparent:true,depthWrite:false,blending:blend||T.NormalBlending,vertexShader:`uniform float t,px,globe,spin,lift,on;attribute vec4 r;varying float a;varying vec3 c;${vs}`,fragmentShader:`varying float a;varying vec3 c;${fs}`}));m.frustumCulled=false;m.renderOrder=5;scene.add(m);return m};
const DISC=`void main(){float d=length(gl_PointCoord-.5);float k=smoothstep(.5,.12,d)*a;if(k<.01)discard;gl_FragColor=vec4(c,k);}`;
points(innerWidth<700?2600:4200,`void main(){vec3 b=mix(vec3(36.,24.,36.),vec3(19.,19.,19.),globe),p=(position-.5)*b;p.y=mod(p.y-t*(.45+r.x*.75)+lift*(r.y-.2)*5.,b.y)-b.y*.5+mix(3.5,2.4,globe);
  p.x+=sin(t*.55+r.z*6.3)*.55;p.z+=cos(t*.45+r.w*6.3)*.55;float s=spin*(.35+r.y);p.xz=mat2(cos(s),-sin(s),sin(s),cos(s))*p.xz;
  a=(.45+.55*r.w)*mix(1.,1.-smoothstep(8.5,9.1,length(p-vec3(0.,2.4,0.))),globe);if(p.y<0.&&length(p.xz)<6.9)a=0.;c=vec3(.98,.93,.93);
  vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=clamp(px*(.035+.06*r.x)*(1.+globe*.5)/-m.z,0.,px*.016);a*=smoothstep(2.6,5.2,-m.z);}`,DISC);
const heartsP=points(460,`void main(){vec3 p=(position-.5)*vec3(20.,15.,20.);p.y=mod(p.y-t*(.9+r.x),15.)-1.5;p.x+=sin(t+r.z*6.3)*.4;a=on*step(r.y,.98);c=r.w<.3?vec3(1.3,.75,.12):r.w<.6?vec3(1.25,.09,.17):r.w<.85?vec3(1.2,.36,.45):vec3(1.,.93,.93);
  vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(px*(.2+.2*r.x)/-m.z,px*.05)*on;}`,`void main(){vec2 q=(gl_PointCoord-vec2(.5,.46))*vec2(2.7,-2.7);float h=pow(dot(q,q)-1.,3.)-q.x*q.x*q.y*q.y*q.y;if(h>0.||a<.02)discard;gl_FragColor=vec4(c,a);}`);
points(620,`uniform float dawnK;void main(){float y=mod(position.y*6.6+t*(.12+.2*r.x),6.6),rad=2.5*pow(max(0.,1.-y/6.9),.9)+.35+.5*r.y*r.y,an=position.x*6.283+t*(.18+.12*r.z)+y*.9;vec3 p=vec3(sin(an)*rad,y+.7,cos(an)*rad);
  a=(.35+.65*sin(t*3.+r.w*40.)*sin(t*1.7+r.z*20.))*smoothstep(0.,.8,y);a=max(a,0.);c=vec3(1.9,1.15,.35);vec4 m=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(px*(.035+.05*r.x)/-m.z,px*.02);a*=smoothstep(2.6,5.2,-m.z);}`.replace("uniform float dawnK;",""),DISC,T.AdditiveBlending);
const conf=Array.from({length:110},()=>({p:new T.Vector3(0,-50,0),v:new T.Vector3(),l:0,q:[0,0,0],w:[0,0,0],c:col([GOLD,"#ff4d6b",TEAL,"#fff",LIME][rnd()*5|0]),s:[1,1,1]})),confI=inst(world,heartGeo(.075,.02),mat("#fff",{roughness:.4,emissive:"#fff",emissiveIntensity:.12}),conf,false);
const pop=(o,n=55)=>{let k=0;for(const c of conf)if(c.l<=0&&k++<n){c.p.copy(o);c.v.set(rr(-1.6,1.6),rr(3.2,6.4),rr(-1.6,1.6));c.l=rr(1.6,2.8);c.q=[rnd()*6,rnd()*6,rnd()*6];c.w=[rr(-6,6),rr(-6,6),rr(-4,4)]}};

/* ---------- kar küresi ---------- */
const GC=new T.Vector3(0,2.4,0),GR=9.4,glassU={o:{value:0}},glass=new T.Mesh(sph(GR,80),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:glassU,
  vertexShader:`varying vec3 n,v,q;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);q=n;gl_Position=projectionMatrix*m;}`,
  fragmentShader:`uniform float o;varying vec3 n,v,q;void main(){float f=pow(1.-max(dot(normalize(n),v),0.),2.6);vec3 N=normalize(q);
    float w=smoothstep(.10,.0,abs(length(N.xy-vec2(-.18,.14))-.60))*smoothstep(.1,.75,dot(normalize(N.xy+1e-4),normalize(vec2(-.75,.65))))*smoothstep(.0,.3,N.z);
    float w2=smoothstep(.09,.0,length((N.xy-vec2(.52,-.52))*mat2(.7,.7,-.7,.7)*vec2(.45,1.2)));
    vec3 c=mix(vec3(1.,.55,.5),vec3(.75,1.,.95),f);gl_FragColor=vec4(c*(f*1.15)+vec3(1.)*(w*.55+w2*.3),(f*.75+w*.42+w2*.25+.025)*o);}`}));
glass.position.copy(GC);glass.renderOrder=8;world.add(glass);
const base=group(world);
{ const red=mat("#9c1029",{roughness:.22,metalness:.15}),g=(p,m)=>add(base,new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),96),m);
  g([[6.5,-5.35],[6.9,-5.15],[6.9,-4.95],[6.5,-4.62],[5.2,-4.55]],gold);g([[7.75,-7.7],[7.3,-7],[6.75,-6],[6.45,-5.3]],red);g([[.01,-8.4],[8.1,-8.4],[8.25,-8.1],[8.15,-7.75],[7.7,-7.6]],gold);
  const d=add(base,new T.CircleGeometry(6.3,64),snowM,0,-4.5,0);d.rotation.x=-PI/2;
  const t=draw(1024,256,(x,w,h)=>{const q=x.createLinearGradient(0,0,0,h);q.addColorStop(0,"#ffe08a");q.addColorStop(.5,"#ffc64a");q.addColorStop(1,"#d9911f");x.fillStyle=q;x.beginPath();x.roundRect(8,8,w-16,h-16,110);x.fill();x.lineWidth=9;x.strokeStyle="#8a4a10";x.beginPath();x.roundRect(28,28,w-56,h-56,92);x.stroke();x.fillStyle="#6b0d20";x.font='700 124px DynaPuff,"Trebuchet MS",sans-serif';x.textAlign="center";x.textBaseline="middle";x.fillText("Güneş ve ben",w/2,h/2+8)});
  const pg=new T.CylinderGeometry(7.28,7.62,1.5,40,1,true,-.42,.84),pl=add(base,pg,new T.MeshStandardMaterial({map:t,transparent:true,alphaTest:.4,metalness:.35,roughness:.35,emissive:"#fff",emissiveMap:t,emissiveIntensity:.18}),0,-6.55,0);pl.castShadow=false;
}
const globeHit=proxy(sph(GR,20),world,{globe:true,act:()=>shake()});globeHit.position.copy(GC);

/* ---------- görüntü ---------- */
let W,H2,level=0,composer,bloom;
const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:4});composer=new EffectComposer(renderer,rt);composer.addPass(new RenderPass(scene,camera));bloom=new UnrealBloomPass(new T.Vector2(256,256),.5,.65,1.0);{const m=bloom.materialHighPassFilter,a='vec4 texel = texture2D( tDiffuse, vUv );';if(m.fragmentShader.includes(a)){m.fragmentShader=m.fragmentShader.replace(a,a+' texel=clamp(texel,vec4(0.),vec4(3.));');m.needsUpdate=true}}composer.addPass(bloom);composer.addPass(new OutputPass());

/* ---------- kamera yolu ---------- */
let yaw=-.02,yawV=0,yawTo=null,peek=0,stops=[],path=0,shakeA=0,spinV=0,liftV=0,hover=null,open3d=false;
const lis=[...document.querySelectorAll("#photos li")],EL=[$("#agac"),...lis,$("#kure"),$("#notlar"),$("footer")];
const nearest=(a,to)=>a+TAU*Math.round((to-a)/TAU);
const keysFor=()=>{const A=W/H2,tall=W<=680,b=nearest(PH[0][0],yaw)-PH[0][0],o=[];
  o.push(tall?{a:yaw,r:max(15.6/K,6.4/(K*A)),y:6.6,lr:0,ly:3.75,sx:0,sy:-.185,g:0,n:0}:{a:yaw,r:max(10.6/K,11/(K*A)),y:5.7,lr:0,ly:3.75,sx:.2,sy:0,g:0,n:0});
  photos.forEach((p,i)=>{const d=tall?.94/.8/(K*A):max(.94/.56/K,.94/.42/(K*A));o.push({a:b+p.a+peek,r:p.r+d,y:p.y+.12,lr:p.r,ly:p.y,sx:tall?0:(i%2?-.2:.2),sy:tall?.12:0,g:0,n:.45})});
  const e=b+PH[3][0]+1.15+turn;
  o.push(tall?{a:e,r:19.6/(K*A),y:8,lr:0,ly:1.7,sx:0,sy:.22,g:1,n:1}:{a:e,r:max(21/.8/K,19/.46/(K*A)),y:7.5,lr:0,ly:1.15,sx:-.22,sy:0,g:1,n:1});
  o.push({a:e+.7,r:tall?26:19,y:1.6,lr:0,ly:6.6,sx:0,sy:0,g:0,n:1});
  o.push({...o[0],a:b+TAU+PH[0][0]+turn,r:o[0].r*(tall?1:1.22),sx:0,sy:tall?-.185:-.13,g:0,n:.25});return o};
let turn=0;
const measure=()=>{const sy=scrollY;stops=EL.map(e=>{const q=e.getBoundingClientRect(),t=q.top+sy;return q.height>H2*1.02?[t,t+q.height-H2]:[t-(H2-q.height)/2,t-(H2-q.height)/2]});stops[0]=[0,max(0,min(stops[0][1],stops[0][0]))]};
const where=()=>{const s=scrollY;for(let i=0;i<stops.length;i++){if(s<=stops[i][1])return i===0||s>=stops[i][0]?i:i-1+clamp((s-stops[i-1][1])/max(1,stops[i][0]-stops[i-1][1]))}return stops.length-1};
const st={g:0,n:0},look=new T.Vector3();
const rig=(dt,t)=>{const k=keysFor(),to=where();path=calm?to:path+(to-path)*(1-exp(-dt*4.6));const i=min(k.length-1,Math.floor(path)),j=min(k.length-1,i+1),f0=path-i,f=f0*f0*(3-2*f0),A=k[i],B=k[j],L=n=>mix(A[n],B[n],f);
  const a=L("a"),bump=i>=1&&i<4?sin(PI*f)*2.6:0,intro=1-introE;let r=exp(mix(log(A.r),log(B.r),f))+bump;r*=1+intro*.55;
  camera.position.copy(polar(a-intro*1.1,r,L("y")+intro*5));look.copy(polar(a,L("lr"),L("ly")));
  if(!calm)camera.position.y+=sin(t*.5)*.0035*r;
  if(shakeA>.001){camera.position.x+=sin(t*47)*shakeA*1.5;camera.position.y+=cos(t*39)*shakeA}
  camera.up.set(sin(t*31)*shakeA*.09,1,0).normalize();camera.lookAt(look);camera.setViewOffset(W,H2,-L("sx")*W,L("sy")*H2,W,H2);
  st.g=smooth(.45,1,L("g"));st.n=L("n")};
const resize=()=>{W=innerWidth;H2=innerHeight;const d=min(devicePixelRatio||1,2,sqrt(2.1e6/(W*H2)))*[1,.75,.6][level];camera.aspect=W/H2;camera.updateProjectionMatrix();renderer.setPixelRatio(d);renderer.setSize(W,H2,false);composer.setPixelRatio(d);composer.setSize(W,H2);PT.px.value=H2*d/K;measure()};
new ResizeObserver(()=>measure()).observe(document.body);addEventListener("resize",()=>{if(innerWidth!==W||abs(innerHeight-H2)>90||innerWidth>900)resize()});

/* ---------- dokunma ---------- */
const ray=new T.Raycaster(),ndc=new T.Vector2();let down=null;
const free=e=>!e.target.closest("a,button,input,textarea,label,dialog,#toast");
const hit=e=>{ndc.set(e.clientX/W*2-1,1-e.clientY/H2*2);ray.setFromCamera(ndc,camera);const inG=st.g>.6;const h=ray.intersectObjects(picks.filter(p=>!!p.userData.globe===inG),false)[0];return h?.object.userData.act?h.object.userData:null};
addEventListener("pointerdown",e=>{if(!free(e)||e.button)return;down={x:e.clientX,y:e.clientY,l:e.clientX,m:0};yawTo=null});
addEventListener("pointermove",e=>{if(down){const d=e.clientX-down.l;down.l=e.clientX;down.m=max(down.m,hypot(e.clientX-down.x,e.clientY-down.y));if(down.m>6){const k=d/W*(W<700?3.4:4.6),i=Math.round(path);if(i===0){yaw-=k;yawV=-k*40}else if(i>=5){turn-=k;yawV=-k*40}else peek=clamp(peek-k*.35,-.5,.5);html.classList.add("drag")}}
  else if(e.pointerType==="mouse"){const h=free(e)?hit(e):null;hover=h?.obj||null;document.body.style.cursor=h?"pointer":""}});
const up=e=>{html.classList.remove("drag");if(down&&down.m<=6&&e.type==="pointerup"&&free(e)){const h=hit(e);if(h){h.act();e.preventDefault()}}down=null};
addEventListener("pointerup",up);addEventListener("pointercancel",up);
$("#tree").addEventListener("focusin",e=>{const b=e.target,p=b.dataset.photo,s=b.dataset.slot,g=b.dataset.gift;const o=p!=null?photos[p]:s!=null?tags[s]:null;if(!b.matches(":focus-visible"))return;scrollTo({top:0});yawTo=nearest(o?o.a:0,yaw);hover=o?o.b:g!=null?gifts[g].g:sun});$("#tree").addEventListener("focusout",()=>hover=null);

let heartsT=0,flash=0;
const hearts=()=>{heartsT=8;flash=1};
const shake=()=>{shakeA=.6;spinV=7;liftV=5};
const hearts3d=window.hearts3d={hearts,shake};
document.addEventListener("click",e=>{const g=e.target.closest?.("[data-gift]");if(!g)return;const i=+g.dataset.gift,q=gifts[i];q.to=1;setTimeout(()=>{pop(q.g.position.clone().add(new T.Vector3(0,q.h+.2,0)))},180);$("#gift").addEventListener("close",()=>q.to=0,{once:true})});
const refreshTags=()=>{const d=window.treeNotes||[];tags.forEach((t,i)=>{paintTag(i,d[i]);t.t.needsUpdate=true;if(d[i]?.fresh){t.drop=1;yawTo=nearest(t.a,yaw);const w=wish.find(x=>x.t<0)||wish[0];w.t=0;w.o.copy(polar(t.a,t.g.position.length()?R(t.y)+.8:2,t.y+.3));w.a=t.a}})};
document.addEventListener("treenotes",refreshTags);

/* ---------- döngü ---------- */
let time=0,last=0,introE=calm?1:0,litT=calm?9:-1,start=0,slow=0,frames=0;
const A0=new T.Vector3(-12,-3,7),A1=new T.Vector3(-10,12,8),tmp=new T.Vector3(),cc=col("#000");
const frame=now=>{requestAnimationFrame(frame);const raw=(now-last)/1000;last=now;if(document.hidden)return;const dt=min(.05,max(.001,raw)),mv=calm?0:dt;time+=mv;start+=dt;const t=time;
  // giriş: Güneş ufuktan ağacın tepesine çıkar
  if(!calm)introE=1-Math.pow(1-clamp((start-.2)/4.4),3);
  const sp=calm?1:smooth(.5,3.4,start);if(sp<1){const u=1-sp;sun.position.set(0,0,0).addScaledVector(A0,u*u).addScaledVector(A1,2*u*sp).addScaledVector(SUN,sp*sp)}else{sun.position.copy(SUN);if(litT<0){litT=0;flash=1.4;pop(SUN,45);html.classList.add("lit")}}
  if(litT>=0)litT+=dt;const wave=litT<0?-1:litT/1.7;skyU.dawn.value=mix(sp*.45,1,clamp(litT/2.2));skyU.night.value=st.n;skyU.t.value=t;PT.t.value=t;
  if(!down){yawV*=exp(-dt*2.4);if(path<.5)yaw+=yawV*dt+(litT>5&&yawTo==null&&!calm&&!document.querySelector("dialog[open]")?-.06*dt:0);else if(path>4.4)turn+=yawV*dt+(calm?0:.07*dt);peek*=exp(-dt*3)}
  if(yawTo!=null){yaw+=(yawTo-yaw)*(1-exp(-dt*3));if(abs(yawTo-yaw)<.01&&!document.querySelector("dialog[open]"))setTimeout(()=>yawTo=null,2500)}
  rig(dt,t);sky.position.copy(camera.position);
  shakeA*=exp(-dt*2.6);spinV*=exp(-dt*.75);liftV*=exp(-dt*.6);PT.spin.value+=spinV*mv;PT.lift.value+=liftV*mv;PT.globe.value=st.g;glassU.o.value=st.g;glass.visible=st.g>.01;base.visible=st.g>.01;base.rotation.y=Math.atan2(camera.position.x,camera.position.z);
  if(base.visible)base.position.y=-(1-st.g)*7;
  heartsT=max(0,heartsT-dt);PT.on.value=smooth(0,1.2,heartsT)*(calm?1:1);heartsP.visible=heartsT>0;flash*=exp(-dt*1.6);
  // Güneş
  face.lookAt(camera.position);rays.rotation.z-=mv*.35;const br=1+sin(t*2)*.025+(litT>=0&&litT<.8?sin(litT*4*PI)*.16*(1-litT/.8):0)+(hover===sun?.1:0);face.scale.setScalar(br);
  burst.material.opacity=clamp(litT/1.5)*.34+flash*.3;burst.material.rotation=t*.06;burst.scale.setScalar(8.5+sin(t*1.3)*.5+flash*5);halo.material.opacity=.36+flash*.35;sunL.intensity=13+flash*22;
  // ışıklar yukarıdan aşağı yanar
  bulbs.forEach((b,i)=>{const on=clamp((wave-(1-b.t))*7),tw=.55+.45*sin(t*2.6+b.k)*sin(t*1.1+b.k*3);bulbM.setColorAt(i,cc.copy(b.h).multiplyScalar(mix(.07,1.4+2.4*tw*tw+flash,on)))});bulbM.instanceColor.needsUpdate=true;
  // sallanma
  for(const p of photos){const h=hover===p.b?1.14:1;p.b.scale.setScalar(p.b.scale.x+(h-p.b.scale.x)*.18);p.g.rotation.z=sin(t*1.1+p.k)*.05;p.g.rotation.x=cos(t*.9+p.k)*.03}
  for(const p of tags){const h=hover===p.b?1.18:1;p.b.scale.setScalar(p.b.scale.x+(h-p.b.scale.x)*.18);p.drop=max(0,p.drop-dt*.8);const d=p.drop;p.b.position.y=d*d*3;p.g.rotation.z=sin(t*1.4+p.k)*.085+sin(d*14)*d*.5;p.b.rotation.y=sin(t*.8+p.k)*.14+d*d*9}
  let moved=false;for(const g of gifts){const o=g.o;g.o+=(g.to-g.o)*(1-exp(-dt*5));if(abs(o-g.o)>.0005)moved=true;const e=g.o+sin(min(1,g.o)*PI)*.18;g.hinge.rotation.x=-e*1.75;g.gl.material.opacity=g.o*.75;const h=hover===g.g?1:0;g.g.rotation.z=h*sin(t*13)*.03;g.g.scale.y=1+h*.03}
  if(moved||(frames%7===0&&!level))renderer.shadowMap.needsUpdate=true;
  // tren
  train.boost*=exp(-dt*.5);train.a+=mv*(.2+train.boost*.25);cars.forEach((c,i)=>{const a=train.a-i*.236;c.position.copy(polar(a,TR,.02+abs(sin(t*9+i))*.008));c.rotation.y=a});if(cars[1].userData.h)cars[1].userData.h.rotation.y=t*1.5;
  for(const p of puffs){p.l+=mv*(p.chim?.22:.42);if(p.l>1||!p.i){p.l=p.i?0:p.l;p.i=1;if(p.chim)p.v.set(-4.95,2.62,-3.25);else{p.v.copy(polar(train.a+.07,TR,.88))}}const l=p.l;p.s.position.set(p.v.x+l*.35,p.v.y+l*1.35,p.v.z);p.s.scale.setScalar(.22+l*.75);p.s.material.opacity=sin(PI*clamp(l*1.05))*.5*(path<1?1-smooth(.3,.8,path):smooth(4.4,4.9,path))}
  couple.forEach((c,i)=>{c.b.rotation.z=sin(t*1.5+i*1.8)*.05;c.h.rotation.z=sin(t*1.5+i*1.8+.5)*.09;c.h.rotation.y=sin(t*.7+i)*.18+(i?-.28:.28)});
  const bt=1+Math.pow(max(0,sin(t*4.4)),8)*.24+(hover===love?.25:0);love.scale.setScalar(bt);love.rotation.y=sin(t*.9)*.6-.5;love.position.y=2.2+sin(t*1.3)*.09;
  rocks.forEach(r=>{r.g.position.copy(polar(r.a+t*.02,r.r,r.y+sin(t*.6+r.k)*.25));r.g.rotation.y=t*.15+r.k;r.g.visible=st.g<.5});
  for(const c of clouds){c.a+=c.v*mv;c.s.position.copy(polar(c.a,c.r,c.y));c.s.material.opacity=c.o*(c.inn?mix(1,.75,st.g):(1-st.g)*(1-st.n*.45))*(.45+.55*skyU.dawn.value)}
  lans.forEach((l,i)=>{l.y+=l.v*mv;if(l.y>34)l.y=-13;obj.position.copy(polar(l.a+sin(t*.1+l.k)*.05,l.r,l.y));obj.rotation.set(sin(t*.6+l.k)*.09,l.k,cos(t*.5+l.k)*.09);obj.scale.setScalar(l.s);obj.updateMatrix();lanI.setMatrixAt(i,obj.matrix)});lanI.instanceMatrix.needsUpdate=true;
  for(const w of wish)if(w.t>=0){w.t+=dt;const u=w.t/11;w.g.visible=u<1;if(u>=1)w.t=-1;w.g.position.copy(w.o).add(tmp.copy(polar(w.a,u*5,u*u*9+u*5)));w.g.scale.setScalar(clamp(w.t*1.6)*1.05*(1-smooth(.85,1,u)));w.g.rotation.y=w.a+sin(t*.8)*.3}
  let live=false;conf.forEach((c,i)=>{if(c.l>0||c.p.y>-40){c.l-=dt;c.v.y-=7.5*dt;c.v.multiplyScalar(1-.9*dt);c.p.addScaledVector(c.v,dt);if(c.l<=0)c.p.y=-50;obj.position.copy(c.p);obj.rotation.set(c.q[0]+=c.w[0]*dt,c.q[1]+=c.w[1]*dt,c.q[2]+=c.w[2]*dt);obj.scale.setScalar(clamp(c.l*2));obj.updateMatrix();confI.setMatrixAt(i,obj.matrix);live=true}});if(live)confI.instanceMatrix.needsUpdate=true;
  tree.rotation.z=sin(t*.7)*.004;bloom.strength=.46+flash*.35;
  if(level<2)composer.render();else renderer.render(scene,camera);
  // yavaş cihazda kaliteyi düşür
  frames++;if(start>6&&raw<.25&&level<2){slow+=((raw>.034?1:0)-slow)*.02;if(slow>.6){level++;slow=0;resize()}}
};

const tex=await Promise.all(IDS.map(load));tex.forEach((t,i)=>{photos[i].pic.material.map=t;photos[i].pic.material.needsUpdate=true});
refreshTags();resize();path=where();if(path>.5){introE=1;start=9}renderer.shadowMap.needsUpdate=true;rig(.001,0);await renderer.compileAsync(scene,camera);base.visible=glass.visible=false;if(introE<1)sun.position.copy(A0);composer.render();
last=performance.now();requestAnimationFrame(n=>{last=n;frame(n);html.classList.add("ready")});
export default true;
