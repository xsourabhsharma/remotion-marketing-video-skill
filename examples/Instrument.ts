type Pen = CanvasRenderingContext2D;
type Point = {x:number; y:number};
type Surface = string | CanvasGradient;
type P = (x:number,y:number,z:number) => Point;
type Camera = {p:P; x:number; y:number; z:number; az:number; tilt:number};
type Stops = [number,string][];
const {sin,cos,sqrt,atan2,acos,abs,max,min,exp,floor,PI} = Math;
const tau=2*PI, rad=147, axle=199, pitch=146, half=511;
const omega=tau/14.75, pinRadius=180, cap=6.5, tip=184;
const release=acos(tip/(pinRadius+cap));
const clamp=(x:number)=>min(1,max(0,x));
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
function smooth(t:number,a:number,b:number){
  const q=clamp((t-a)/(b-a));
  return q*q*(3-2*q);
}
function aim(t:number): Camera {
  const pull=smooth(t,-.55,3.46);
  const sweep=smooth(t,1.3,11.3);
  const fall=smooth(t,9.1,13.7);
  const az=mix(-.49,-.216,pull)+.383*sweep+.091*fall;
  const tilt=mix(.532,.813,pull)-.072*sweep+.162*fall;
  const u=sin(az),v=cos(az),j=sin(tilt),k=cos(tilt);
  const tx=mix(-377,-61,pull)+127*sweep-53*fall;
  const ty=mix(107,157,pull)-16*fall;
  const tz=mix(234,164,pull)-21*fall;
  const distance=mix(957,2321,pull)+324*fall;
  const lens=2720;
  const p:P=(x,y,z)=>{
    const i=x-tx,h=y-ty,w=z-tz;
    const a=i*u+h*v, scale=lens/(distance-a*k-w*j);
    return {x:960+(i*v-h*u)*scale, y:530+(a*j-w*k)*scale};
  };
  return {p,x:tx+distance*u*k,y:ty+distance*v*k,z:tz+distance*j,az,tilt};
}
function tile(w:number,h:number){
  const canvas=document.createElement("canvas");
  canvas.width=w; canvas.height=h;
  const c=canvas.getContext("2d",{willReadFrequently:true});
  if(!c)throw new Error("Unable to create a music box surface");
  return c;
}
function gradient(g:CanvasGradient,stops:Stops){
  for(const [s,v] of stops)g.addColorStop(s,v);
  return g;
}
const linear=(c:Pen,a:Point,b:Point,s:Stops)=>gradient(c.createLinearGradient(a.x,a.y,b.x,b.y),s);
const flat=(c:Pen,x:number,y:number,w:number,h:number,s:Stops)=>gradient(c.createLinearGradient(x,y,w,h),s);
function polygon(c:Pen,path:Point[],color:Surface){
  c.beginPath();
  for(const pt of path)c.lineTo(pt.x,pt.y);
  c.closePath();c.fillStyle=color;c.fill();
}
function line(c:Pen,a:Point,b:Point,width:number,color:Surface){
  c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);
  c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function disk(c:Pen,p:Point,r:number,tone:Surface){
  c.beginPath();c.arc(p.x,p.y,r,0,tau);c.fillStyle=tone;c.fill();
}
function image(c:Pen,tex:HTMLCanvasElement,a:Point,b:Point,d:Point,x=0,y=0,w=tex.width,h=tex.height,extra=0){
  c.save();
  c.transform((b.x-a.x)/w,(b.y-a.y)/w,(d.x-a.x)/h,(d.y-a.y)/h,a.x,a.y);
  c.drawImage(tex,x,y,w,h,-extra,-extra,w+2*extra,h+2*extra);
  c.restore();
}
const brass:Stops=[
  [0,"#2b1b11"],[.022,"#ffdfa4"],[.055,"#ddb263"],[.096,"#85602a"],[.185,"#332613"],
  [.25,"#36210d"],[.38,"#c89248"],[.422,"#fff6c2"],[.447,"#fbe09e"],[.469,"#dfa659"],
  [.55,"#bc7837"],[.61,"#95632b"],[.69,"#543315"],[.73,"#312015"],[.76,"#1a1411"],
  [.84,"#28190c"],[.942,"#7e5732"],[.968,"#e4b469"],[.991,"#79522e"],[1,"#26170a"],
];
const nickel:Stops=[
  [0,"#232534"],[.036,"#cadee5"],[.119,"#5b7182"],[.26,"#283344"],[.329,"#172330"],
  [.42,"#586b7d"],[.46,"#c7d9df"],[.49,"#fffcee"],[.55,"#aebfc5"],[.64,"#4c5860"],
  [.69,"#22232a"],[.8,"#0c0b0b"],[.914,"#353334"],[.968,"#aa9c84"],[1,"#191512"],
];
const ruby:Stops=[[0,"#580900"],[.23,"#c9260b"],[.34,"#ff5a37"],[.38,"#ffdbc4"],[.43,"#fe3920"],
  [.62,"#ce2011"],[.78,"#671006"],[.95,"#8b2613"],[1,"#280600"]];
function drumSkin(random:()=>number){
  const w=1785,h=1624;
  const c=tile(w,h),pixels=c.createImageData(w,h);
  const d=pixels.data;
  const a=new Float32Array(28),e=new Float32Array(28);
  for(let i=0;i<28;i++){
    const q=(i-14)/14;
    a[i]=q<-.6?-53:q<-.27?51:q<.1?26:q<.69?-18:-44;
    e[i]=q<-.76?-44:q<-.42?36:q<.18?23:q<.8?-17:-29;
  }
  const cut=new Float32Array(w);
  for(let x=0;x<w;x++)cut[x]=random()*15+3.5*sin(x*1.7);
  for(let y=0;y<h;y++){
    const dark=1.8*sin(y*.166);
    for(let x=0;x<w;x++){
      const i=4*(x+y*w);
      const band=abs(x%255-127);
      const cross=a[(x+y)%28]+e[(x-y+1680)%28];
      const grain=(random()-.5)*32+(random()-.5)*18;
      const patina=4*sin(.12*x+sin(y*.1))+4*sin(.036*y+x*.03);
      let q=117+grain+cut[x]+patina+dark;
      if(band>35&&band<112)q+=.82*cross;
      if(band===111||band===36||band===30||band===116)q+=93;
      if(band===33||band===34||band===114||band===115)q-=81;
      if(band>=119)q=(band===119||band===124?215:band<124?81:39)+grain;
      if(band<=30)q+=sin(x*.54)*5+8;
      d[i]=q+.9;d[i+1]=q;d[i+2]=q-2;d[i+3]=255;
    }
  }
  c.putImageData(pixels,0,0);
  for(let i=0;i<850;i++){
    const x=random()*w,y=random()*h;
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+random()*9,y+8,x+random()*3,y+1+random()**3*95);
    c.lineWidth=random()*1.6+.16;c.strokeStyle=i%3?"#32200c40":"#ffefb944";c.stroke();
  }
  return c.canvas;
}
function brushed(random:()=>number,w:number,h:number){
  const c=tile(w,h);
  const raster=c.createImageData(w,h);
  const b=raster.data;
  for(let x=0;x<w;x++){
    const stripe=(random()-.5)*28;
    for(let y=0;y<h;y++){
      const i=(x+y*w)*4;
      const l=128+stripe+41*(random()-.5);
      b[i]=b[i+1]=b[i+2]=l;b[i+3]=255;
    }
  }
  c.putImageData(raster,0,0);
  for(let i=0;i<w*2;i++){
    const x=random()*w,y=random()*h;
    line(c,{x,y},{x:x+random()*1.7,y:y+random()**2*h*.42},.4+random(),i%3?"#2b221739":"#eedcbc47");
  }
  return c.canvas;
}

function screwHead(random:()=>number,slot:number){
  const c=tile(212,212);
  const pix=c.createImageData(212,212);
  for(let y=0;y<212;y++)for(let x=0;x<212;x++){
    const px=(x-106)/100,py=(y-106)/100;
    const r=sqrt(px*px+py*py);
    if(r>1)continue;
    const i=4*(x+y*212);
    const a=atan2(py,px);
    const streak=.19*sin(a*2-.6)+.24*sin(4*a-1.4)+.17*cos(a*5+.2);
    const edge=clamp((r-.86)*8);
    const face=(126+streak*113+59*cos(a*2+.8)+36*cos(a*2-.9)*r);
    const rim=105+128*cos(a+2.1);
    let l=mix(face,rim,edge)+cos(r*212)*6+(random()-.5)*29;
    const gap=py*cos(slot)-px*sin(slot);
    if(abs(gap)<.134&&r<.988)l=gap<-.105?193:gap>.088?61:13+3*sin(x);
    pix.data[i]=l*.91+5;pix.data[i+1]=l;pix.data[i+2]=l*1.04+4;pix.data[i+3]=255;
  }
  c.putImageData(pix,0,0);
  const capFace=tile(326,326);
  const g=capFace;
  const at={x:163,y:163};
  const shade=gradient(g.createRadialGradient(169,172,74,169,172,155),[[0,"#060302ed"],[.78,"#040100bd"],[1,"#0c030000"]]);
  disk(g,at,158,shade);
  disk(g,at,139,flat(g,49,49,279,279,[[0,"#47351c"],[.4,"#100b06"],[1,"#ffe09b"]]));
  disk(g,at,127,"#17120e");
  disk(g,at,120,flat(g,49,49,279,279,[[0,"#fbe3ac"],[.31,"#a28952"],[.49,"#fff0bb"],
    [.65,"#a78042"],[.79,"#55351c"],[1,"#d59e4d"]]));
  disk(g,at,106,"#100b07");
  g.drawImage(c.canvas,57,51);
  return capFace.canvas;
}
export function prepareBox(){
  let seed=2015;
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  const skin=drumSkin(random);
  const heads=Array.from({length:9},(_,i)=>screwHead(random,-1.4+((i+2)*.707%1)*2.95));
  const backdrop=tile(1920,1080);
  const mist=gradient(backdrop.createRadialGradient(860,443,179,860,443,1001),[
    [0,"#15130f"],[.4,"#100f0e"],[.67,"#080910"],[.917,"#030408"],[1,"#000001"]]);
  backdrop.fillStyle=mist;backdrop.fillRect(0,0,1920,1080);
  const metal=brushed(random,246,862);
  const deck=tile(1180,142);
  deck.fillStyle=flat(deck,0,0,1180,0,[[0,"#211b1b"],[.067,"#62421e"],[.25,"#daad5d"],
    [.323,"#d6a965"],[.538,"#7c572b"],[.66,"#9d753a"],[.867,"#68421d"],[1,"#241913"]]);
  deck.fillRect(0,0,1180,142);
  deck.globalCompositeOperation="overlay";
  deck.drawImage(brushed(random,1180,142),0,0);
  deck.globalCompositeOperation="source-over";
  return {heads,skin,deck:deck.canvas,strip:tile(1785,808),
    backdrop:backdrop.canvas,tine:temper(metal),reflection:polish()};
}
type Box=ReturnType<typeof prepareBox>;

// A pin lifts the underside of a tongue until its rounded crown clears the end.
function spring(dt:number){
  const a=release+omega*dt;
  if(dt<=0){
    if(a<-.05)return 0;
    const d=tip-pinRadius*cos(a);
    return max(0,pinRadius*sin(a)+sqrt(max(0,cap*cap-d*d)));
  }
  return (pinRadius+cap)*sin(release)*exp(-5.1*dt);
}
function lift(i:number,t:number){
  const dt=t-3-i;
  return dt<=0?spring(dt):spring(dt)*cos(tau*(5.7+i*.41)*dt);
}

function onWheel(p:P,x:number,a:number,r:number){
  return p(x,r*cos(a),axle+r*sin(a));
}
function polish(){
  const g=tile(1785,938),h=g.canvas.height,w=g.canvas.width;
  const flare=.396;
  const light=flat(g,0,0,0,h,[
    [0,"#362419"],[.011,"#695539"],[.024,"#ecd199"],[.057,"#edc080"],[.103,"#926334"],
    [.157,"#4b331d"],[.18,"#331f14"],[.205,"#1b1511"],[.246,"#342614"],[.265,"#584523"],
    [flare-.036,"#ac7d3d"],[flare-.015,"#ecc17b"],[flare,"#ffdda1"],[flare+.024,"#fff3cb"],
    [flare+.031,"#e7bd7d"],[flare+.037,"#dbaf67"],[flare+.065,"#b98136"],
    [flare+.16,"#a66f2a"],[.63,"#66421c"],[.68,"#372212"],[.726,"#251b12"],
    [.767,"#191514"],[.823,"#493722"],[.86,"#936231"],[.9,"#c58842"],
    [.96,"#442619"],[1,"#1c1210"]]);
  g.fillStyle=light;g.fillRect(0,0,w,h);
  const glow=.31;
  g.fillStyle=flat(g,0,0,w,0,[
    [0,"#090709ac"],[.024,"#3522093c"],[glow,"#5c340900"],[glow+.2,"#33190045"],
    [.736,"#25140610"],[.957,"#24130833"],[1,"#0d0807ca"]]);
  g.fillRect(0,0,w,h);
  const q=glow*w;
  g.globalCompositeOperation="screen";
  const patch=gradient(g.createRadialGradient(q,h*.43,0,q,h*.43,500),[
    [0,"#ffc26f70"],[.5,"#dfa3532e"],[1,"#93493300"]]);
  g.fillStyle=patch;g.fillRect(0,0,w,h);
  const r=.786;
  g.fillStyle=flat(g,0,0,w,0,[[0,"#1c242800"],[r-.14,"#121d2500"],[r,"#a7cfe731"],
    [r+.032,"#ebf8ff32"],[r+.084,"#364a6614"],[1,"#13152600"]]);
  g.fillRect(0,0,w,h);
  g.globalCompositeOperation="source-over";
  for(let i=0;i<=7;i++){
    const x=i*255;
    const seam=flat(g,x-14,0,x+14,0,[[0,"#36180d00"],[.27,"#24130695"],
      [.39,"#ffdd9b5e"],[.425,"#1c0e06b8"],[.52,"#110d09e7"],[.57,"#ffdfa6a8"],[.68,"#25170a75"],[1,"#29170000"]]);
    g.fillStyle=seam;g.fillRect(x-14,0,28,h);
  }
  for(let i=0;i<7;i++){
    const x=127.5+i*255;
    const shadow=gradient(g.createRadialGradient(x,h*.851,8,x,h*.851,105),[
      [0,"#090806d4"],[.57,"#140d098b"],[1,"#130b0600"]]);
    g.fillStyle=shadow;g.fillRect(x-110,h*.851-110,220,220);
  }
  return g.canvas;
}
function tintDrum(b:Box,v:Camera,t:number){
  const g=b.strip;
  const theta=atan2(v.z-axle,v.y);
  const topAngle=theta+acos(rad/Math.hypot(v.z-axle,v.y));
  const offset=(omega*t-topAngle)/tau;
  const yy=floor((offset-floor(offset))*b.skin.height);
  g.drawImage(b.reflection,0,-floor(65-46*sin(v.az*2.4+t*.12)));
  g.globalCompositeOperation="overlay";
  g.drawImage(b.skin,0,-yy);
  if(yy+808>b.skin.height)g.drawImage(b.skin,0,b.skin.height-yy);
  g.globalCompositeOperation="source-over";
}
function barrel(c:Pen,b:Box,v:Camera,t:number){
  tintDrum(b,v,t);
  const p=v.p;
  const alpha=atan2(v.z-axle,v.y),cutoff=acos(rad/Math.hypot(v.z-axle,v.y));
  const n=27;
  for(let j=0;j<n;j++){
    const a=alpha+cutoff*(1-2*j/n),d=alpha+cutoff*(1-2*(j+1)/n);
    const count=7;
    const span=2*half/count;
    for(let i=0;i<count;i++){
      const x=-half+i*span;
      const tl=onWheel(p,x,a,rad),tr=onWheel(p,x+span,a,rad);
      const bl=onWheel(p,x,d,rad),br=onWheel(p,x+span,d,rad);
      const delta={x:br.x-bl.x-tr.x+tl.x,y:br.y-bl.y-tr.y+tl.y};
      const a0={x:tl.x-delta.x*.25,y:tl.y-delta.y*.25};
      const b0={x:tr.x+delta.x*.25,y:tr.y+delta.y*.25};
      const d0={x:bl.x+delta.x*.25,y:bl.y+delta.y*.25};
      image(c,b.strip.canvas,a0,b0,d0,1785*i/count,808*j/n,1785/count,808/n,.65);
    }
  }
}
function circle3(c:Pen,p:P,x:number,r:number,color:Surface,stroke=0){
  c.beginPath();
  for(let n=0;n<64;n++){
    const q=onWheel(p,x,n*tau/64,r);
    c.lineTo(q.x,q.y);
  }
  c.closePath();
  if(stroke){c.lineWidth=stroke;c.strokeStyle=color;c.stroke()}
  else{c.fillStyle=color;c.fill()}
}
function collar(c:Pen,v:Camera,left:number,right:number,r:number,tones:Stops=brass){
  const p=v.p;
  const hi=atan2(v.z-axle,v.y),cut=acos(r/Math.hypot(v.z-axle,v.y));
  const top=hi+cut,bottom=hi-cut;
  const x=(left+right)*.5;
  const start=onWheel(p,x,top,r),end=onWheel(p,x,bottom,r);
  const a=onWheel(p,left,top,r),b=onWheel(p,right,top,r);
  const slope=(b.y-a.y)/(b.x-a.x);
  const k=(end.y-start.y-(end.x-start.x)*slope)/(1+slope*slope);
  const side=linear(c,start,{x:start.x-slope*k,y:start.y+k},tones);
  const edge:Point[]=[];
  for(let n=0;n<=28;n++)edge.push(onWheel(p,left,mix(top,bottom,n/28),r));
  for(let n=0;n<=28;n++)edge.push(onWheel(p,right,mix(bottom,top,n/28),r));
  polygon(c,edge,side);
  const capX=v.x<left?left:v.x>right?right:null;
  if(capX!==null){
    if(right-left>=9||r<140){
      circle3(c,p,capX,r,linear(c,start,end,[[0,"#eed29a"],[.16,"#926036"],[.46,"#4a301d"],
        [.53,"#98652b"],[.87,"#4e371f"],[1,"#1a120d"]]));
      circle3(c,p,capX,r*.975,"#ebc080",.85);
    }
  }
}
function gear(c:Pen,v:Camera,x:number,t:number){
  const p=v.p;
  collar(c,v,x-20,x+20,162);
  const teeth=60;
  const alpha=atan2(v.z-axle,v.y);
  for(let j=0;j<teeth;j++){
    const th=j*tau/teeth+omega*t+.037;
    if(cos(th-alpha)<-.2)continue;
    const left=x-19,right=x+19;
    const a=th-.032,k=th+.032;
    const q=(X:number,h:number,r:number)=>onWheel(p,X,h,r);
    const tl=q(left,a,174),tr=q(right,a,174),bl=q(left,k,174),br=q(right,k,174);
    const shade=.5+.5*cos(2*(th-alpha)-.9);
    polygon(c,[tl,tr,q(right,a-.013,161),q(left,a-.013,161)],"#322310");
    polygon(c,[bl,br,q(right,k+.013,161),q(left,k+.013,161)],"#583312");
    const end=v.x<x?left:right;
    polygon(c,[q(end,k+.013,160),q(end,a-.013,160),q(end,a,174),q(end,k,174)],"#85632f");
    polygon(c,[tl,tr,br,bl],linear(c,tl,bl,[[0,"#fff0bd"],[.20,"#b68842"],
      [.29,"rgb("+floor(74+shade*158)+","+floor(49+shade*140)+","+floor(25+shade*84)+")"],[1,"#6c451f"]]));
  }
}
function endPiece(c:Pen,v:Camera,sign:number,t:number){
  const band=(from:number,to:number,r:number,s=brass)=>collar(c,v,sign<0?-to:from,sign<0?-from:to,r,s);
  const spans:[number,number,number,Stops][]=[
    [509,521,153,brass],[521,526,154,nickel],[526,537,153,brass],
    [537,544,150,ruby],[544,553,153,brass],[553,566,127,brass],
    [566,571,125,nickel],[571,609,sign<0?162:113,brass],[609,628,93,brass],
    [628,654,69,nickel],[654,677,72,brass],[677,734,44,nickel],
  ];
  if(v.x*sign<560)spans.reverse();
  for(const [left,right,r,s] of spans){
    if(left===571&&sign<0)gear(c,v,-590,t);
    else band(left,right,r,s);
  }
  const p=v.p;
  for(const z of [526,553,565,610,626,652,680]){
    const r=z===526?153:z===553?129:z===565?125:z===610?94:z===626?90:z===652?71:46;
    const a=atan2(v.z-axle,v.y);
    c.beginPath();
    for(let j=0;j<=32;j++){
      const angle=a+(j-16)*.087;
      const xy=onWheel(p,z*sign,angle,r);
      c.lineTo(xy.x,xy.y);
    }
    c.lineWidth=1;c.strokeStyle="#1b1209cc";c.stroke();
  }
  for(let i=0;i<30;i++){
    const angle=t*omega+i*tau/30;
    const angleView=atan2(v.z-axle,v.y);
    if(cos(angle-angleView)<.11)continue;
    const len=i%5===0?16:8;
    line(c,onWheel(p,sign*549,angle,153.6),onWheel(p,sign*(549-len),angle,153.6),1.9,"#24140b");
  }
}

function plate(c:Pen,p:P,x0:number,x1:number,y0:number,y1:number,z:number,d:number,h:number,
  top:Surface,side:Surface){
  const loop=(z:number)=>{
    const q=(x:number,y:number)=>p(x,y,z);
    return [q(x0+h,y0),q(x1-h,y0),q(x1,y0+h),q(x1,y1-h),
      q(x1-h,y1),q(x0+h,y1),q(x0,y1-h),q(x0,y0+h)];
  };
  const a=loop(z),b=loop(z-d);
  for(let i=0;i<8;i++){
    const k=(i+1)%8;
    polygon(c,[a[i],a[k],b[k],b[i]],side);
  }
  polygon(c,a,top);
  line(c,a[0],a[1],1.45,"#fff1cc75");
  line(c,a[4],a[5],2,"#ffdc9271");
  line(c,a[6],a[7],1.5,"#fff3d982");
}
function screw(c:Pen,b:Box,p:P,x:number,y:number,z:number,r:number,i:number){
  const q=r*1.63;
  image(c,b.heads[i%9],p(x-q,y-q,z+1),p(x+q,y-q,z+1),p(x-q,y+q,z+1));
}
function foundation(c:Pen,b:Box,v:Camera){
  const p=v.p;
  plate(c,p,-733,733,-248,609,41,43,64,"#07090b","#030406");
  plate(c,p,-716,716,-229,591,45,3,52,"#101115","#1c0c03");
  plate(c,p,-621,621,188,546,67,13,21,"#241c11","#231509");
  plate(c,p,-602,602,202,553,72,4,18,"#0e0f12","#0a0c10");
  for(let i=0;i<7;i++){
    const x=pitch*(i-3);
    plate(c,p,x-59,x+59,218,484,75,3,19,"#07090d","#0d1015");
  }
  for(const s of [-1,1]){
    const x=s*663;
    const metal=linear(c,p(x-40,77,105),p(x+17,243,105),[[0,"#211309"],[.26,"#191206"],
      [.44,"#3e2f17"],[.7,"#74502c"],[.89,"#a98146"],[1,"#67411f"]]);
    const riser=linear(c,p(x-48,125,163),p(x+48,125,163),[[0,"#38210e"],[.121,"#926637"],[.2,"#58381e"],
      [.76,"#24180f"],[.86,"#775126"],[1,"#4a2f13"]]);
    plate(c,p,x-58,x+58,-143,251,105,58,18,metal,"#24170c");
    plate(c,p,x-48,x+48,-104,125,202,107,17,"#6f502f",riser);
    plate(c,p,x-46,x+46,-87,98,239,37,16,metal,riser);
    screw(c,b,p,x,181,106,25,s+4);
    screw(c,b,p,x,417,48,21,s+7);
  }
}
function bridge(c:Pen,b:Box,v:Camera){
  const p=v.p;
  const a=p(0,566,231),r=p(514,566,231),dz=p(0,566,158).y-a.y;
  const front=linear(c,a,{x:a.x-dz*(r.y-a.y)/(r.x-a.x),y:a.y+dz},
    [[0,"#45280c"],[.042,"#9b6d2f"],[.099,"#513817"],[.16,"#23150c"],[.8,"#160e0a"],[1,"#080908"]]);
  plate(c,p,-575,575,459,566,231,73,18,"#432f19",front);
  c.save();
  c.beginPath();
  for(const point of [p(-557,460,231),p(557,460,231),p(557,565,231),p(-557,565,231)]){
    c.lineTo(point.x,point.y);
  }
  c.closePath();
  c.clip();
  image(c,b.deck,p(-580,451,231),p(580,451,231),p(-580,577,231),0,0,1180,142,5);
  c.restore();
  for(const [y,w,a] of [[463,2,"#f7e6ad"],[469,1.7,"#251103"],[472,1.45,"#f9cc78"],
    [553,2.7,"#3e200d"],[556,1.9,"#deb477"],[563,2.8,"#d3ae6c"]] as const){
    line(c,p(-555,y,232),p(555,y,232),w,a);
  }
  for(let i=0;i<7;i++)screw(c,b,p,(i-3)*pitch,513,232,24,i);
  for(const s of [-1,1]){
    const x=s*534;
    screw(c,b,p,x,512,232,12,s+7);
    const w=s*486;
    line(c,p(w,482,232),p(w,541,232),5.7,"#2e1609");
    line(c,p(w,483,233),p(w,540,233),3.4,"#ad0f08");
    line(c,p(w+.84,484,234),p(w+.84,541,234),1,"#ff8165");
  }
}
function temper(tex:HTMLCanvasElement){
  const pen=tile(200,862);
  const sheen=.463;
  const burn=linear(pen,{x:0,y:0},{x:200,y:0},[
    [0,"#111521"],[.03,"#d2e7f1"],[.054,"#7d8d99"],[.12,"#445966"],
    [.21,"#536979"],[.47,"#8196a6"],[.734,"#82939b"],[.91,"#b5c5cd"],
    [.959,"#b8c6c6"],[.98,"#3c4851"],[1,"#12151c"]]);
  pen.fillStyle=burn;pen.fillRect(0,0,200,862);
  const shine=flat(pen,0,0,-71,862,[[0,"#f6d79491"],[.047,"#82562760"],
    [.128,"#111827a9"],[sheen*.8,"#15203482"],[sheen,"#d6edfe32"],[sheen+.052,"#fffff6ac"],
    [sheen+.14,"#ecedec2d"],[sheen+.256,"#050d1c68"],[.89,"#000711ad"],[1,"#000101e3"]]);
  pen.fillStyle=shine;pen.fillRect(0,0,200,862);
  pen.globalCompositeOperation="overlay";
  pen.drawImage(tex,0,0);
  pen.globalCompositeOperation="source-over";
  return pen.canvas;
}
function tongue(c:Pen,b:Box,v:Camera,i:number,t:number){
  const dt=t-i-3;
  const z=lift(i,t);
  const pulse=dt<0?0:exp(-dt*5.7);
  const p=v.p,x=(i-3)*pitch;
  const shift=151+103*sin(2*v.az+.47*i+.5*t)+1.43*z;
  const stations=[];
  const width=42+.89*i;
  const bend=(q:number)=>z*q*q*(3-q)*.5;
  for(let j=0;j<=10;j++){
    const q=1-j*.1;
    const rise=208+bend(q);
    const y=tip+(466-tip)*j*.1;
    const side=width+2.5*smooth(j,5,10);
    stations.push({l:p(x-side,y,rise),r:p(x+side,y,rise),b:p(x-side,y,rise-9),e:p(x+side,y,rise-9)});
  }
  const reverse=stations.slice().reverse();
  polygon(c,[...stations.map(s=>s.b),...reverse.map(s=>s.l)],"#29313b");
  polygon(c,[...stations.map(s=>s.e),...reverse.map(s=>s.r)],"#101826");
  const start=stations[0];
  const end=stations[10];
  c.save();
  c.beginPath();
  for(const row of stations)c.lineTo(row.l.x,row.l.y);
  for(let j=10;j>=0;j--)c.lineTo(stations[j].r.x,stations[j].r.y);
  c.closePath();
  c.clip();
  const near={x:(start.l.x+start.r.x)/2,y:(start.l.y+start.r.y)/2};
  const far={x:(end.l.x+end.r.x)/2,y:(end.l.y+end.r.y)/2};
  const sx=(end.r.x-end.l.x)*.51,sy=(end.r.y-end.l.y)*.51;
  image(c,b.tine,{x:near.x-sx,y:near.y-sy},{x:near.x+sx,y:near.y+sy},{x:far.x-sx,y:far.y-sy},0,shift,200,544,.86);
  if(pulse>.028){
    const center=dt*2;
    const at=(q:number)=>({x:mix(near.x,far.x,q),y:mix(near.y,far.y,q)});
    c.globalAlpha=pulse;
    c.fillStyle=linear(c,at(center-.28),at(center+.28),[[0,"#fff9c400"],[.5,"#ffefbcfb"],[1,"#ffc66300"]]);
    c.fillRect(0,0,1920,1080);
  }
  c.restore();
  for(const side of ["l","r"] as const){
    c.beginPath();
    for(const s of stations)c.lineTo(s[side].x,s[side].y);
    c.lineWidth=side==="l"?1.6:1.2;c.strokeStyle=side==="l"?"#e7e3cccc":"#a9b5c3bf";c.stroke();
  }
  polygon(c,[start.b,start.l,start.r,start.e],linear(c,start.l,start.r,nickel));
  line(c,start.l,start.r,2.3+1.7*pulse,"#ffeab6");
  const h=208+bend(.937);
  const edge=(n:number,a:number,z:number)=>p(x+n,tip+a,z);
  polygon(c,[edge(-width+3,10,h),edge(width-3,10,h),edge(width-3,17,h),edge(-width+3,17,h)],"#200e0c");
  polygon(c,[edge(-width+4,11,h+.5),edge(width-4,11,h+.5),edge(width-4,16,h+.5),edge(-width+4,16,h+.5)],
    linear(c,start.l,start.r,ruby));
}

function pin(c:Pen,v:Camera,i:number,t:number){
  const x=pitch*(i-3),p=v.p,a=release+omega*(t-3-i);
  const C=cos(a),S=sin(a);
  const at=(u:number,d:number,w:number)=>p(x+u,C*d-S*w,axle+S*d+C*w);
  const top=onWheel(p,x,a,pinRadius);
  const eye=atan2(v.z-axle,v.y);
  const toward=cos(a-eye);
  const ring=(d:number,r:number)=>{
    const q=[];
    for(let j=0;j<24;j++)q.push(at(r*cos(j*tau/24),d,r*sin(j*tau/24)));
    return q;
  };
  const peg=(d1:number,d2:number,r:number,s:Stops)=>{
    const h=ring(d1,r),k=ring(d2,r);
    const a0=at(0,d1,0),b0=at(0,d2,0);
    const rot=atan2(b0.y-a0.y,b0.x-a0.x);
    const spread=Math.hypot(h[0].x-a0.x,h[0].y-a0.y);
    const axis={x:spread*sin(rot),y:-spread*cos(rot)};
    const center={x:(a0.x+b0.x)*.5,y:(a0.y+b0.y)*.5};
    const tint=linear(c,{x:center.x-axis.x,y:center.y-axis.y},{x:center.x+axis.x,y:center.y+axis.y},s);
    polygon(c,[{x:a0.x-axis.x,y:a0.y-axis.y},{x:a0.x+axis.x,y:a0.y+axis.y},
      {x:b0.x+axis.x,y:b0.y+axis.y},{x:b0.x-axis.x,y:b0.y-axis.y}],tint);
    if(toward>.05)polygon(c,k,linear(c,k[0],k[12],brass));
  };
  const base=at(0,rad,0);
  const r=Math.hypot(at(cap,180,0).x-top.x,at(cap,180,0).y-top.y);
  if(toward>.07){
    c.save();
    c.translate(base.x,base.y);
    const shadow=gradient(c.createRadialGradient(0,0,0,0,0,r*5),[[0,"#080300cb"],[.32,"#0b0302b1"],[1,"#1a110500"]]);
    c.scale(1,max(.17,toward));
    disk(c,{x:0,y:0},r*5,shadow);
    c.restore();
    polygon(c,ring(rad,14),"#372209");
  }
  peg(rad-.5,rad+4,12,brass);
  peg(rad+3,pinRadius-1,cap,nickel);
  const ball=gradient(c.createRadialGradient(top.x-r*.3,top.y-r*.4,.05,top.x,top.y,r),[
    [0,"#fffdeb"],[.24,"#e6e9d9"],[.54,"#9fa9a6"],[.64,"#655d4c"],[.78,"#292425"],[.9,"#121217"],[1,"#edc185"]]);
  disk(c,top,r,ball);
}

export function musicBox(c:Pen,b:ReturnType<typeof prepareBox>,time:number):Point[]{
  const t=max(0,min(13,time)),v=aim(t),p=v.p;
  c.save();
  c.drawImage(b.backdrop,0,0);
  foundation(c,b,v);
  const alpha=atan2(v.z-axle,v.y);
  const angle=(i:number)=>cos(release+omega*(t-3-i)-alpha);
  for(let i=0;i<7;i++)if(angle(i)<.09&&angle(i)>-.67)pin(c,v,i,t);
  const near=v.x>0?1:-1;
  endPiece(c,v,-near,t);
  if(abs(v.x)<half)endPiece(c,v,near,t);
  barrel(c,b,v,t);
  if(abs(v.x)>=half)endPiece(c,v,near,t);
  for(let i=0;i<7;i++)if(angle(i)>=.09)pin(c,v,i,t);
  const contacts=[];
  for(let i=0;i<7;i++){
    const x=(i-3)*pitch;
    tongue(c,b,v,i,t);
    contacts.push(p(x,tip,208+lift(i,t)));
  }
  bridge(c,b,v);
  c.restore();
  return contacts;
}
