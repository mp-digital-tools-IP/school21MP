// Co-brand wall. Sheet 05, west face of the solid recreation-room partition.
// The original inline SVG is also the source of the solid letters and the light mask.
function installIdentityWall(T, host, uri, onReady){
 const wall=new T.Group();
 wall.name='Стена общей зоны • Школа 21 и Московский Политех';
 const width=(351.02-230.6)/1.345, height=65.35, cx=(1169-2.35)/1.345;
 wall.position.set(cx,0,(351.02+230.6)/2/1.345);
 wall.rotation.y=-Math.PI/2;host.add(wall);
 const size=68.8,lev=38.25,scale=size/862;
 const add=(g,m,x,y,z)=>{const a=new T.Mesh(g,m);a.position.set(x,y,z);wall.add(a);return a};
 const flat=color=>new T.MeshBasicMaterial({color});
 const finish=(color,metalness=.06)=>new T.MeshStandardMaterial({color,roughness:.56,metalness});
 const trim=finish(0x26373e,.34),slot=flat(0x101f25),led=flat(0xf4fffb);
 function bar(x,y,z,w,h,d,m){return add(new T.BoxGeometry(w,h,d),m,x,y,z)}
 // The painted full-height return closes against the wall, including the two ends.
 bar(0,33,.3,width,65.8,.66,trim);
 bar(0,1.3,.65,width,1.65,.42,trim);
 bar(0,2.38,.67,width,.42,.3,slot);
 bar(0,63.85,1.4,width,1.22,2.1,slot);
 bar(0,63.44,2.38,width-.88,.27,.25,led);
 for(const side of [-1,1]){
  const edge=side*(width/2-.31);
  bar(edge,33,.8,.67,65.5,1.18,trim);
  bar(edge-side*.5,32.95,.85,.16,60.9,.12,slot);
 }
 const face=document.createElement('canvas');face.width=2048;face.height=Math.round(2048*height/width);
 const c=face.getContext('2d'),K=face.width/width,H=face.height,W=face.width;
 const fill=c.createLinearGradient(0,0,W,H*.32);
 fill.addColorStop(0,'#2d454e');fill.addColorStop(.58,'#142933');fill.addColorStop(1,'#19363b');
 c.fillStyle=fill;c.fillRect(0,0,W,H);
 const wash=c.createLinearGradient(0,0,0,H);
 for(const [t,col] of [[0,'#e1fff9dc'],[.045,'#9bffed69'],[.14,'#5cf5d724'],[.38,'#63dec708'],[.62,'#00000000'],[.96,'#01152461'],[1,'#010910ef']])wash.addColorStop(t,col);
 c.fillStyle=wash;c.fillRect(0,0,W,H);
 for(const a of [.18,.52,.86]){
  c.save();c.scale(1,1.48);const g=c.createRadialGradient(W*a,H*.02,0,W*a,H*.02,W*.29);
  g.addColorStop(0,'#fffdf740');g.addColorStop(1,'#d7f6ec00');c.fillStyle=g;c.fillRect(0,0,W,H);c.restore();
 }
 const pixels=c.getImageData(0,0,W,H);let r=67;
 for(let i=0;i<pixels.data.length;i+=4){r=r*16807%2147483647;const v=r/2147483647*7-3.5;for(let k=0;k<3;k++)pixels.data[i+k]+=v}
 c.putImageData(pixels,0,0);
 const tex=new T.CanvasTexture(face);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 add(new T.PlaneGeometry(width-.08,height),new T.MeshBasicMaterial({map:tex}),0,height/2+.47,.645);
 const src=new Image();
 src.onload=()=>{
   const px=size*K,py=px*188/862,x=(W-px)/2,y=H-(lev-.47)*K-py/2;
   const stamp=document.createElement('canvas');stamp.width=W;stamp.height=H;
   const ctx=stamp.getContext('2d');ctx.drawImage(src,x,y,px,py);
   ctx.globalCompositeOperation='source-in';ctx.fillStyle='#ccfff2';ctx.fillRect(0,0,W,H);
   c.save();c.globalCompositeOperation='screen';
   for(const [radius,strength] of [[50,.38],[22,.55],[7,.58]]){
    c.globalAlpha=strength;c.filter='blur('+radius+'px)';c.drawImage(stamp,0,0);
   }
   c.restore();tex.needsUpdate=true;onReady();
 };
 // Flatten cubic path contours in the artwork's own coordinates. No text is retyped.
 function rings(d,l,t,k){
  const cmd=d.match(/[MLHVCZ]|-?(?:\d*\.?\d+)(?:e[-+]?\d+)?/g);
  let i=0,x=0,y=0,mode,a;const next=()=>+cmd[i++],result=[];
  const point=(u,v)=>{x=u;y=v;const p=new T.Vector2((l+u*k-431)*scale,(94-t-v*k)*scale);if(!a.length||p.distanceToSquared(a[a.length-1])>1e-10)a.push(p)};
  while(i<cmd.length){
   if(/[A-Z]/.test(cmd[i]))mode=cmd[i++];
   if(mode==='Z'){if(a.length>1&&a[0].distanceToSquared(a.at(-1))<1e-8)a.pop();continue}
   if(mode==='M'){a=[];result.push(a);point(next(),next());mode='L'}
   else if(mode==='L')point(next(),next());
   else if(mode==='H')point(next(),y);
   else if(mode==='V')point(x,next());
   else if(mode==='C'){
    const ax=x,ay=y,bx=next(),by=next(),ex=next(),ey=next(),fx=next(),fy=next();
    const n=Math.min(16,Math.max(4,Math.ceil(Math.sqrt(Math.hypot(ax-fx,ay-fy))*2)));
    for(let j=1;j<=n;j++){const v=j/n,u=1-v;
     point(u*u*u*ax+3*u*u*v*bx+3*u*v*v*ex+v*v*v*fx,u*u*u*ay+3*u*u*v*by+3*u*v*v*ey+v*v*v*fy)}
   }else throw Error('Unsupported logo path '+mode);
  }
  return result.filter(a=>a.length>=3);
 }
 function contains(a,p){
  let inside=false;
  for(let i=0,j=a.length-1;i<a.length;j=i++){
   const u=a[i],v=a[j];if((u.y>p.y)!==(v.y>p.y)&&p.x<(v.x-u.x)*(p.y-u.y)/(v.y-u.y)+u.x)inside=!inside;
  }
  return inside;
 }
 const ends=[],edges=[];
 const tri=(buf,p,q,r,a,b,d)=>buf.push(p.x,p.y,a,q.x,q.y,b,r.x,r.y,d);
 function solid(paths,depth){
  for(const p of paths){
   const parents=paths.filter(o=>o!==p&&contains(o,p[0]));
   if(parents.length%2)continue;
   const holes=paths.filter(o=>o!==p&&contains(p,o[0])&&paths.filter(b=>b!==o&&contains(b,o[0])).length===parents.length+1);
   const triangles=T.ShapeUtils.triangulateShape(p,holes),pts=[p,...holes].flat();
   for(const [a,b,c] of triangles)tri(ends,pts[a],pts[b],pts[c],depth,depth,depth);
   for(const ring of [p,...holes])for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length];tri(edges,a,b,b,0,0,depth);tri(edges,b,a,a,depth,depth,0);
   }
  }
 }
 const doc=new DOMParser().parseFromString(atob(uri.split(',')[1]),'image/svg+xml');
 for(const e of doc.querySelectorAll('path')){
  if(e.hasAttribute('stroke'))continue;
  const s=e.ownerSVGElement,box=s.viewBox.baseVal,f=Math.min(+s.getAttribute('width')/box.width,+s.getAttribute('height')/box.height);
  const x=+s.getAttribute('x')+(+s.getAttribute('width')-box.width*f)/2,y=+s.getAttribute('y')+(+s.getAttribute('height')-box.height*f)/2;
  const loops=rings(e.getAttribute('d'),x,y,f);
  const dot=x>300&&loops[0]?.[0].x<3.6;
  solid(loops,dot?.44:x>300?.83:1.04);
 }
 const milk=flat(0xf7fffe);milk.side=T.DoubleSide;
 const edge=new T.MeshStandardMaterial({color:0x84b9b8,metalness:.26,roughness:.41,emissive:0x143635,side:T.DoubleSide});
 for(const [arr,m] of [[edges,edge],[ends,milk]]){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(arr,3));g.computeVertexNormals();add(g,m,0,lev,.653);
 }
 bar((259-431)*scale,lev,.94,2.8*scale,186*scale,.58,milk);
 wall.userData.faceTriangles=ends.length/9;
 src.src=uri;
}


// Static lighting layers use plan coordinates. One map supplies the whole campus,
// including broad furniture shadows and the narrow contact at each skirting board.
function roomLighting(T) {
 const W=2304,H=1100;
 const newLayer=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c.getContext('2d')};
 const ao=newLayer(),ink=newLayer(),lightMap=new T.CanvasTexture(ao.canvas);
 lightMap.flipY=false;lightMap.anisotropy=4;
 let ready=false;
 function bake(batches,plants){
  if(ready)return;
  ready=true;ao.fillStyle='white';ao.fillRect(0,0,W,H);
  const items=Array.from(batches.values()).flat();
  const layer=(test,blur,opacity)=>{
   ink.clearRect(0,0,W,H);
   for(const [m] of items){
    const e=m.elements,x=e[12],z=e[14],y=e[13],width=Math.hypot(e[0],e[2]),depth=Math.hypot(e[8],e[10]),h=e[5];
    if(!test(y-h/2,h,width,depth))continue;
    ink.setTransform(e[0]*2,e[2]*2,e[8]*2,e[10]*2,x*2,z*2);
    ink.fillRect(-.5,-.5,1,1);
   }
   ink.resetTransform();
   for(const [x,z] of plants){ink.beginPath();ink.arc(x*2,z*2,9,0,Math.PI*2);ink.fill()}
   ao.globalAlpha=opacity;ao.filter='blur('+blur+'px)';ao.drawImage(ink.canvas,0,0);
  };
  layer((b,h,w,d)=>b<20&&b+h>2.9&&(h>7||Math.min(w,d)>4),12,.39);
  layer((b,h)=>b<2&&b+h>1,3.8,.46);
  layer((b,h)=>b<.9&&h>.65,1.1,.58);
  lightMap.needsUpdate=true;
 }
 function shade(mat){
  mat.onBeforeCompile=shader=>{
   shader.uniforms.contactMap={value:lightMap};
   shader.vertexShader='varying vec3 campusPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',[
     'vec4 localCoord = vec4(transformed,1.0);','#ifdef USE_INSTANCING','localCoord = instanceMatrix * localCoord;','#endif',
     'campusPoint=(modelMatrix*localCoord).xyz;','#include <project_vertex>'
   ].join('\n'));
   shader.fragmentShader='varying vec3 campusPoint;\nuniform sampler2D contactMap;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',[
    'vec3 cp=campusPoint;',
    'float floorDist=max(cp.y-0.42,0.0);',
    'float ledge=min(abs(cp.z-130.0),abs(cp.z-514.0));',
    'float windowLight=exp(-ledge*0.018);',
    'float skylight=smoothstep(0.0,28.0,cp.y);',
    'float occlusion=texture2D(contactMap,cp.xz/vec2(1152.,550.)).r;',
    'float falloff=exp(-floorDist*0.49);',
    'float lower=mix(1.,occlusion,falloff*.97)*(1.-.29*exp(-floorDist*.115));',
    'float joint=.99-.32*exp(-abs(65.-cp.y)*.265);',
    'float sconces=pow(.5+.5*cos((cp.x-146.)*.1467),3.)*exp(-abs(cp.z-322.)*.031);',
    'float wash=.85+.16*skylight+.22*sconces+.09*exp(-abs(cp.y-37.)*.08);',
    'vec3 whiteBalance=vec3(1.,.992,.978)+windowLight*vec3(.39,.46,.54);',
    'outgoingLight*=whiteBalance*lower*joint*wash;',
    '#include <opaque_fragment>'
   ].join('\n'));
  };
  return mat;
 }
 return {bake,shade};
}
// A rounded pad, a curved shell and a separate mesh insert replace the box seat.
function upholstery(T){
 function pad(w,h,d,r){
  const s=new T.Shape(),u=w/2-r,v=d/2-r;
  s.moveTo(-u,-d/2);s.lineTo(u,-d/2);s.quadraticCurveTo(w/2,-d/2,w/2,-v);s.lineTo(w/2,v);
  s.quadraticCurveTo(w/2,d/2,u,d/2);s.lineTo(-u,d/2);s.quadraticCurveTo(-w/2,d/2,-w/2,v);s.lineTo(-w/2,-v);s.quadraticCurveTo(-w/2,-d/2,-u,-d/2);
  const g=new T.ExtrudeGeometry(s,{depth:h-.58,bevelSegments:2,steps:1,bevelSize:.28,bevelThickness:.29,curveSegments:3});
  g.rotateX(-Math.PI/2);g.center();g.scale(1/(w+.56),1/h,1/(d+.56));return g;
 }
 function back(inset){
  const g=new T.BoxGeometry(1,1,1,1,8,12),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const v=p.getY(i)+.5,u=p.getZ(i)*2,edge=Math.abs(u),round=Math.pow(edge,5);
   const z=.5*u*(.96+.05*Math.sin(v*Math.PI)-.043*v-.055*Math.pow(Math.abs(v-.5)*2,6));
   const y=v-.5-(v>.5?.082:-.12)*round*Math.pow(Math.abs(2*v-1),5);
   const x=p.getX(i)+(edge*edge*.95-.82*v+.54*Math.sin(v*Math.PI))*(inset?5:1);
   p.setXYZ(i,x,y,z);
  }
  g.computeVertexNormals();return g;
 }
 const mesh=back(true),fabric=document.createElement('canvas');fabric.width=fabric.height=64;
 const c=fabric.getContext('2d');c.fillStyle='#8c969d';c.fillRect(0,0,64,64);c.fillStyle='#e7e8e4';
 for(let i=0;i<64;i+=4){c.fillRect(i,0,1.2,64);c.fillRect(0,i,64,1.2)}
 const map=new T.CanvasTexture(fabric);map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(6,7);
 return {cushion:pad(9.7,1.65,9.3,1.66),slim:pad(5.5,.75,1.07,.47),shell:back(false),mesh,
  textile:new T.MeshStandardMaterial({map,roughness:.98}),bulb:new T.SphereGeometry(.5,14,9)};
}


// An intentionally non-specific, defocused exterior provides daylight and parallax.
// No floor or particular skyline is inferred from this background.
function daylitWindows(T,host,box,paint){
 let seed=5946;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 const daylight=paint(3072,432,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#a1cbe2');g.addColorStop(.52,'#e7f2f7');g.addColorStop(.67,'#fffdf3');g.addColorStop(1,'#bccdc2');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  for(let i=0;i<54;i++){
   const x=rnd()*w,y=201+rnd()*94,b=55+rnd()*165;
   c.fillStyle=['#d7dce0','#d3dbdc','#c5ced4','#e4dfd6','#d7dde0'][i%5];
   c.fillRect(x,y,b,h-y);
   c.fillStyle='#b9c9d0';c.fillRect(x,y,5+b,.9);
   for(let j=7;j<b-10;j+=13)for(let k=y+8;k<h;k+=14){c.fillStyle=rnd()>.28?'#b4c6cf':'#f3ede3';c.fillRect(x+j,k,7,9)}
  }
  for(let i=0;i<123;i++){
   const x=rnd()*w,y=270+rnd()*158;
   for(let j=0;j<90;j++){
    c.fillStyle=['#91a597','#9aad93','#abbda1','#bdc6a9','#92aa96','#c4cba7'][Math.floor(rnd()*6)];
    c.beginPath();c.arc(x+(rnd()-.5)*95,y+(rnd()-.5)*64,3+rnd()*16,0,Math.PI*2);c.fill();
   }
  }
  c.filter='blur(3px)';c.drawImage(c.canvas,0,0);c.filter='none';
  c.fillStyle='#eef7fa47';c.fillRect(0,0,w,h);
 });
 daylight.side=T.DoubleSide;
 for(const [x,z,r,length] of [[523,98,0,954],[523,546,Math.PI,954],[60,323,Math.PI/2,505]]){
  const pane=new T.Mesh(new T.PlaneGeometry(length+190,135),daylight);
  pane.position.set(x,39,z);pane.rotation.y=r;host.add(pane);
 }
 const sheen=paint(512,256,(c,w,h)=>{
  const g=c.createLinearGradient(0,0,w,h);
  for(const [i,t] of [[0,.23],[.28,.07],[.29,.17],[.4,.15],[.41,.03],[.84,.05],[1,.2]])g.addColorStop(i,'rgba(249,252,255,'+t+')');
  c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#fff4';c.fillRect(0,0,w,3);
 });
 sheen.transparent=true;sheen.depthWrite=false;sheen.side=T.DoubleSide;
 for(const z of [130,514]){
  const dir=z===130?1:-1;
  box(523,17.92,z+dir*1.6,856,.76,5.25,0xe3e6e1);
  box(523,17.38,z+dir*3.35,856,.32,.55,0x69757a);
  box(523,57.55,z,856,.9,2,0x737e83);
  box(523,56.9,z+dir*.82,856,.28,.7,0xb4bbbd);
  for(let j=0;j<12;j++){
   const px=95+856/12*(j+.5);
   box(px,37.42,z,.99,39.14,1.97,0x748385);
   box(px+.32,37.42,z+dir*1.02,.37,39.14,.2,0xdbe0de);
   const glazing=new T.Mesh(new T.PlaneGeometry(71.3,46),sheen);
   glazing.position.set(px,41,z-dir*.59);host.add(glazing);
  }
  for(let j=0;j<=12;j++)box(95+j*856/12,41,z+dir*1.7,1.06,46,.45,0xdcdfda);
 }
 const west=new T.Mesh(new T.PlaneGeometry(383,49),sheen);
 west.rotation.y=Math.PI/2;west.position.set(94,40.5,322);host.add(west);
}
function plantings(T,host,plants){
 let seed=7228;const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 const positions=[],colors=[];
 const v=(x,y,z)=>new T.Vector3(x,y,z),tri=(a,b,c,tint)=>{
  positions.push(...a.toArray(),...b.toArray(),...c.toArray());
  colors.push(...tint.toArray(),...tint.toArray(),...tint.toArray());
 };
 const stone=new T.MeshStandardMaterial({color:0xe5e6db,roughness:.89}),soil=new T.MeshStandardMaterial({color:0x312c29});
 for(const [x,z,factor=1] of plants){
  const add=(g,m,y)=>{const a=new T.Mesh(g,m);a.position.set(x,y,z);host.add(a);a.castShadow=true;a.receiveShadow=true};
  add(new T.CylinderGeometry(5.58,4.52,10.66,36),stone,5.78);
  add(new T.CylinderGeometry(5.23,5.23,.1,36),soil,11.13);
  add(new T.CylinderGeometry(4.4,4.38,.54,32),soil,.62);
  for(let n=0;n<41;n++){
   const angle=n*2.39996+rnd()*.23,reach=(4.5+rnd()*8.7)*factor,delta=4+(1-n/45)*18*factor+rnd()*5;
   const dir=v(Math.sin(angle),0,Math.cos(angle)),side=v(-dir.z,0,dir.x);
   const shade=new T.Color([0x47754f,0x5d8851,0x699954,0x245942,0x38694c,0x407447][n%6]);
   const width=.68+rnd()*1.23;
   let old;
   for(let i=0;i<=10;i++){
    const t=i/10,base=v(x,10.66+delta*t+Math.sin(t*Math.PI)*reach*.44,z).addScaledVector(dir,.3+reach*Math.pow(t,1.82));
    const a=width*Math.pow(Math.sin(Math.PI*t),.75)*(.53+t);
    const cross=[base.clone().addScaledVector(side,-a),base.clone().add(v(0,.41*a,0)),base.clone().addScaledVector(side,a)];
    if(old)for(let j=0;j<2;j++){
     const tint=shade.clone().multiplyScalar((j?1.13:.76)*(.5+t*.67));
     tri(old[j],old[j+1],cross[j],tint);tri(cross[j],old[j+1],cross[j+1],tint);
    }
    old=cross;
   }
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
 const leaves=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.73}));leaves.castShadow=true;host.add(leaves);
}
