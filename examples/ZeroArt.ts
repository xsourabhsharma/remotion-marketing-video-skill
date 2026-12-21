import {type Caption,type Source,points,clockPairs,verifySource,train,impulse,sampleAt,isPrime,blend,soft,open,move,PI,T,cos,sin} from "./ZeroTime";

type Ctx=CanvasRenderingContext2D;
const paper="#f8f3e6",black="#151615",blue="#123fd4",red="#e73518",teal="#007665",grey="#747165";
type Font="math"|"mono"|"ital"|"sans"|"slab";
const family={math:"'Times New Roman',serif",ital:"Georgia,'Times New Roman',serif",sans:"Arial,Helvetica,sans-serif",slab:"'Arial Black',Arial,sans-serif",mono:"Consolas,'Courier New',monospace"};
function type(c:Ctx,str:string,x:number,y:number,size:number,col=black,font:Font="sans",align:CanvasTextAlign="left",tracking?:number,weight?:number){
  const bold=weight??(font==="slab"?900:font==="sans"?700:font==="mono"?600:400);
  c.font=(font==="ital"?"italic ":"")+bold+" "+size+"px "+family[font];
  c.fillStyle=col;c.textBaseline="middle";c.textAlign=align;
  c.letterSpacing=(tracking??({math:-.025,ital:-.05,sans:-.06,slab:-.074,mono:.02}[font]))*size+"px";
  c.fillText(str,x,y);
}
function center(c:Ctx,s:string,x:number,y:number,n:number,col=black,face:Font="sans"){
  type(c,s,x,y,n,col,face,"center");
}
function label(c:Ctx,s:string,x:number,y:number,col=black,align:CanvasTextAlign="left",size=26){
  type(c,s,x,y,size,col,"mono",align,.023);
}
function pen(c:Ctx,col:string,w:number){
  c.strokeStyle=col;c.lineWidth=w;c.lineJoin="round";c.lineCap="round";c.stroke();
}
function ray(c:Ctx,x:number,y:number,u:number,v:number,col:string,w=2){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);pen(c,col,w);
}
function disk(c:Ctx,x:number,y:number,r:number,col:string){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,T);c.fill();
}
function ring(c:Ctx,x:number,y:number,r:number,col:string,w=1.5,start=0,len=T){
  c.beginPath();c.arc(x,y,r,start,start+len);pen(c,col,w);
}
function panel(c:Ctx,x:number,y:number,w:number,h:number,col:string){
  c.fillStyle=col;c.fillRect(x,y,w,h);
}
function enter(c:Ctx,p:number,by=20){
  c.save();c.globalAlpha*=p;c.translate(0,by*(1-p));
}
function field(c:Ctx,x:number,y:number,w:number,h:number,step:number,col:string){
  for(let i=x;i<=x+w;i+=step)ray(c,i,y,i,y+h,col,1);
  for(let i=y;i<=y+h;i+=step)ray(c,x,i,x+w,i,col,1);
}
function pulse(c:Ctx,x:number,y:number,t:number,n:number,col:string){
  if(t<0)return;
  const p=open(t,0,.65);
  disk(c,x,y,n*(1+.65*sin(PI*p)),col);
  if(t<.65){c.save();c.globalAlpha*=1-p;ring(c,x,y,n+44*p,col,4-3*p);c.restore()}
}
function woven(c:Ctx,x:number,y:number,r:number,d:number,col:string,qty:number){
  c.save();c.translate(x,y);
  for(let i=0;i<qty;i++){
    const t=i/qty,u=t*T;
    c.beginPath();c.ellipse(0,0,r*(.64+.25*cos(u*4+d)),r,d+u*.5,0,T);
    pen(c,col,i%8===0?2.3:.87);
  }
  c.restore();
}

function texture(){
  const el=document.createElement("canvas");
  el.width=420;el.height=420;
  const c=el.getContext("2d");
  if(!c)throw new Error("No pattern context");
  const pixels=c.createImageData(420,420);
  let state=42;
  function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
  for(let i=0;i<pixels.data.length;i+=4){
    pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=random()>.5?255:0;
    pixels.data[i+3]=random()*17;
  }
  c.putImageData(pixels,0,0);
  return el;
}
export function prepare(d:Source){
  verifySource(d);
  const primes=Array.from({length:600},(_,i)=>i+1).filter(isPrime);
  return {d,primes,paper:texture()};
}
type A=ReturnType<typeof prepare>;
function heading(c:Ctx,part:string,title:string,section:string,col=black,accent=red){
  label(c,part,91,66,accent);label(c,title,198,66,col);
  label(c,section,1828,66,col,"right");
  ray(c,91,105,1829,105,col,1.5);
}

function prologue(c:Ctx,a:A,t:number){
  const zoom=move(t,-.47,1.33),split=move(t,3.9,5.89);
  panel(c,0,0,1920,1080,black);
  const cx=960+333*zoom-333*split,cy=441;
  const side=(1.3-.56*zoom)*(1+.03*split);
  const redshift=open(t,5.46,5.97);
  const layer=Array.from({length:224},(_,i)=>{
    const angle=(i/224)*T+t*.32;
    const z=cos(angle*3+.8*t);
    const jitter=1+.051*z;
    const x=342*side*cos(angle)*jitter;
    const y=464*side*sin(angle)*jitter;
    return {x,y,theta:angle,z,i};
  }).sort((a,b)=>a.z-b.z);
  for(const {x,y,theta,z,i} of layer){
    c.save();c.translate(cx+x,cy+y);c.rotate(theta+PI/2+t*.07);
    const w=9+7*(z+1);
    c.fillStyle=i%6===0?red:i%3===0?"#826541":paper;
    c.globalAlpha=.48+.25*z;
    c.fillRect(-w*.33,0,w*.66,(36+87*zoom)*(1+z*.49));
    c.restore();
  }
  c.save();c.translate(cx,cy);c.scale(side,side);
  for(let i=0;i<37;i++){
    const r=i/36;
    c.beginPath();c.ellipse(0,0,162+153*r,348+108*r,.11*sin(t*1.6+i*.09),0,T);
    pen(c,i%3?paper:red,i%5===0?4.3:1.45);
  }
  c.restore();
  for(let i=0;i<66;i++){
    const u=i*T/66+t*.13;
    c.save();c.translate(cx+cos(u)*407*side,cy+sin(u)*539*side);
    c.rotate(u+T*.25);center(c,String(a.primes[i]),0,0,16+8*side,i%5===0?red:paper,"mono");c.restore();
  }
  enter(c,open(t,.5,1.16)*(1-move(t,3.8,5)));
  type(c,"What can",136,356,151,paper);
  type(c,"zero",137,503,189,red,"ital");
  type(c,"tell us?",134,674,152,paper);c.restore();
  if(redshift>0){
    enter(c,redshift);
    center(c,"Where?",363,441,123,paper,"ital");center(c,"How many?",1575,441,96,paper,"ital");
    label(c,"I     RIEMANN",372,604,"#e9967e","center");
    label(c,"II    BIRCH & SWINNERTON-DYER",1575,604,"#e9967e","center",23);
    c.restore();
  }
  if(t>7.2)for(let j=0;j<21;j++)panel(c,j*92,0,93,1082*move(t,7.28+j*.014,7.74+j*.014),paper);
}
function primeSheet(c:Ctx,a:A,t:number){
  const shift=move(t,10.95,12.76),leave=move(t,15.38,16.09);
  heading(c,"01","THE PRIMES","2   3   5   7   11   13   ...");
  const cells=Array.from({length:120},(_,i)=>i+1);
  const dim=soft(t,8.25,9.43);
  for(const n of cells){
    const i=n-1,r=Math.floor(i/20),j=i%20;
    const q=open(t,7.8+.036*j+.048*r,8.58+.036*j+.048*r);
    const prime=isPrime(n),id=a.primes.indexOf(n);
    if(!q)continue;
    const fade=prime?1-dim*.08:1-.89*dim;
    const full=prime&&id<12;
    const slot=133+(n-2)*47;
    const x=blend(135+j*86.5,full?slot:1890,shift);
    const y=blend(231+102*r,full?591:1040,shift);
    const k=soft(t,10.68+.004*n,11.45+.004*n);
    if(!full&&shift>.98)continue;
    c.save();c.globalAlpha=q*fade*(full?1:1-k);
    c.translate(x,y+(1-q)*135);
    const vx=(.7+q*.3)*(1-.30*shift);
    c.scale(vx,vx);
    if(prime){
      const hit=soft(t,9.33+.37*Math.min(3,id)+.02*id,9.52+.37*Math.min(3,id)+.02*id);
      if(hit)disk(c,0,0,32*hit,id%2&&shift>.95?blue:red);
      center(c,String(n),0,1,38,hit>.55?paper:black,"mono");
    }else center(c,String(n),0,1,36,black,"mono");
    c.restore();
  }
  if(shift>.7){
    enter(c,soft(t,11.93,12.93));
    type(c,"The space",107,249,124,black);type(c,"between primes.",106,384,143,red,"ital");
    for(let i=0;i<11;i++){
      const p=a.primes[i],next=a.primes[i+1];
      const x=133+(p-2)*47,x2=133+(next-2)*47;
      const v=soft(t,12.33+i*.132,12.78+i*.132);
      const h=20+(next-p)*19;
      c.beginPath();c.moveTo(x,639);c.bezierCurveTo(x,639+v*h,x2,639+v*h,x2,639);pen(c,black,2.8);
      if(v>.6)center(c,String(next-p),(x+x2)/2,674+.75*h,34,blue,"mono");
    }
    c.restore();
  }
  if(leave)disk(c,960,490,1320*leave,blue);
}

const sky="#94bffb",lemon="#ffdf6c",salmon="#ff7852";
function factor(c:Ctx,x:number,y:number,n:number,k:number,p:number){
  c.save();c.translate(x,y+(1-p)*87);c.globalAlpha*=p;
  center(c,"1",0,-67,k,paper,"math");
  ray(c,-127,0,127,0,paper,3.25);
  center(c,"1 − "+n,-11,74,k,paper,"math");
  type(c,"−s",69,36,k*.57,lemon,"ital");
  c.restore();
}
function encoding(c:Ctx,t:number){
  panel(c,0,0,1920,1080,blue);
  heading(c,"02","THE ZETA FUNCTION","INPUT    s",paper,lemon);
  const l=move(t,19.23,20);
  c.save();
  c.beginPath();c.rect(0,106,1920,798);c.clip();c.translate(0,-788*l);
  const a=1+(.25*(1-open(t,16,16.75)));
  enter(c,open(t,15.84,16.55));
  type(c,"A piece for",100,245,106,paper);
  type(c,"every prime.",631,239,118,lemon,"ital");
  c.save();c.translate(255,528);c.scale(a,a);center(c,"ζ(s)",0,0,197,paper,"ital");c.restore();
  center(c,"=",502,528,137,paper,"math");
  c.restore();
  for(let j=0;j<3;j++){
    const x=759+363*j, reveal=open(t,16.48+j*.41,17.15+j*.41);
    factor(c,x,523,[2,3,5][j],94,reveal);
    if(reveal>.9)center(c,"×",x+182,522,63,lemon,"math");
  }
  enter(c,open(t,17.63,18.32));
  center(c,"...",1784,503,94,paper,"math");
  label(c,"EULER PRODUCT    /    Re(s) > 1",105,800,paper,"left",31);c.restore();
  c.restore();
  if(l){c.save();c.translate(0,924*(1-l));trace(c,t,0);c.restore()}
}
function trace(c:Ctx,t:number,h:number){
  const v=open(t,19.4,20.27);
  const beam=move(t,27.77,28.58);
  panel(c,190,239,553,538,"#092cad");
  field(c,190,239,552,538,46,"#2048d1");
  ray(c,190,239,190,777,sky);ray(c,743,239,743,777,sky);
  ray(c,190,777,743,777,paper);
  ray(c,466.5,239,466.5,777,beam?lemon:sky,2+4*beam);
  for(let i=0;i<5;i++){
    const pos=777-121*i;
    ray(c,174,pos,190,pos,paper);
    label(c,i===0?"0":i*10+"i",157,pos,paper,"right",24);
  }
  center(c,"0",190,825,39,paper,"math");center(c,"1",743,825,39,paper,"math");
  const beat=t>=24&&t<30.7?1-open(t%1,0,.68):0;
  center(c,"½",466,828,64+beat*29,lemon,"math");
  if(beat>0){c.save();c.globalAlpha=beat;ring(c,466,828,77-32*beat,lemon,4);c.restore()}
  type(c,"Input",185,168,54,paper);
  type(c,"Output",1038,168,54,paper);
  type(c,"ζ(s)",1767,165,58,lemon,"ital","right");
  type(c,beam>.8?"Re(s) = ½":"s",744,168,beam>.8?43:55,lemon,"ital","right");
  ray(c,815,514,948,514,paper,3);
  ray(c,922,490,948,514,paper,3);ray(c,922,538,948,514,paper,3);
  const y=777-h*12.1;
  disk(c,466.5,y,14*v,lemon);
  if(t>=20&&t<24){
    enter(c,soft(t,20,20.61));
    label(c,"½ + "+h.toFixed(2)+"i",490,y-36,paper,"left",25);
    c.restore();
  }
}
function zeta(c:Ctx,a:A,t:number){
  panel(c,0,0,1920,1080,blue);
  const h=train(a.d.heights,t);
  heading(c,"02","THE ZETA FUNCTION",t<24?"FIND A ZERO":"SEVEN ZEROS",paper,lemon);
  trace(c,t,h);
  const ox=1310,oy=508,s=146;
  c.save();
  c.beginPath();c.rect(1038,229,758,566);c.clip();
  field(c,ox-2*s,oy-2*s,5.4*s,4*s,s/2,"#3861da");
  ray(c,1022,oy,1810,oy,sky,1.5);ray(c,ox,191,ox,839,sky,1.5);
  c.restore();
  ring(c,ox,oy,16,paper,2.4);
  const [x,y]=sampleAt(a.d.samples,h);
  const point=[ox+x*s,oy-y*s];
  const start=Math.max(0,h-3.8);
  for(const [range,col,w] of [[0,"#86b5ff",3.3],[start,paper,7.6]] as const){
    c.beginPath();
    for(const [z,u,v] of a.d.samples){
      if(z>h)break;
      if(z<range)continue;
      c.lineTo(ox+u*s,oy-v*s);
    }
    c.lineTo(point[0],point[1]);pen(c,col,w);
  }
  const count=a.d.heights.filter((_,i)=>impulse(i)<=t).length;
  for(const [i,u] of a.d.heights.entries()){
    const age=t-impulse(i);
    if(age<0)continue;
    const py=777-12.1*u;
    pulse(c,466.5,py,age,11,lemon);
    enter(c,open(age,0,.26),-4);
    label(c,"½ + "+u.toFixed(3)+"i",i%2?503:430,py,paper,i%2?"left":"right",29);c.restore();
    if(age<.84){
      const p=open(age,0,.84);
      c.save();c.globalAlpha=1-p;
      for(let j=0;j<4;j++)ring(c,ox,oy,17+(168+47*j)*p,lemon,5-j);c.restore();
    }
  }
  disk(c,point[0],point[1],16,lemon);
  ring(c,point[0],point[1],23,lemon,2.5);
  const atZero=Math.hypot(x,y)<.000003;
  if(atZero){
    enter(c,1,0);center(c,"ζ(s) = 0",1416,837,57,lemon,"ital");c.restore();
  }else{
    label(c,"DISTANCE TO ZERO    "+Math.hypot(x,y).toFixed(3),1416,837,paper,"center",29);
  }
  if(count>0){
    center(c,String(count),882,389,89,lemon,"math");
    label(c,"OF 7",882,455,sky,"center",21);
  }
  if(t>31.36){
    const k=move(t,31.36,32);
    panel(c,466,0,1458*k,1080,paper);
    panel(c,466-467*k,0,467*k+1,1080,paper);
    for(const u of a.d.heights)disk(c,466,777-12.1*u,12,red);
  }
}
function riemann(c:Ctx,a:A,t:number){
  const push=move(t,35.38,36.14),yank=move(t,39.35,40);
  heading(c,"03","THE RIEMANN HYPOTHESIS","THE REAL PART");
  field(c,178,142,576,695,48,"#ddd7cc");
  ray(c,178,142,178,837,grey);ray(c,754,142,754,837,grey);
  ray(c,466,145,466,837,black,2.45);
  for(let j=0;j<3;j++)center(c,["0","½","1"][j],178+j*288,870,46,j===1?red:black,"math");
  for(const [i,u] of a.d.heights.entries()){
    const y=777-12.1*u;
    const q=open(t,31.73+.116*i,32.5+.116*i);
    if(q>0){
      enter(c,q,0);ray(c,466-118*q,y,466+118*q,y,"#bdb7a9",1.5);c.restore();
      ring(c,466,y,14+q*(4.5+3*sin(t*3-i)),red,1.2);
    }
    disk(c,466,y,13,red);
  }
  c.save();c.beginPath();c.rect(812,125,1090,756);c.clip();
  c.translate(0,-744*push);
  enter(c,open(t,31.84,32.65));
  type(c,"Re(s) = ½",888,313,199,blue,"math");c.restore();
  enter(c,open(t,32.58,33.36));
  type(c,"For every",893,529,131,black);
  type(c,"nontrivial zero.",897,669,123,black,"ital");
  c.restore();
  c.translate(0,744);
  label(c,"20 NOVEMBER 2026",902,245,red,"left",39);
  type(c,"A proof",889,398,162);
  type(c,"announcement.",893,546,116,blue,"ital");
  type(c,"Levent Alpöge",898,721,66);
  c.restore();
  if(yank)disk(c,466,480,1678*yank,black);
}


const roots=[-1.1071598716887676,.26959443640544456,.8375654352833231];
function curvePoint(r:number,loop:boolean){
  const [a,b,d]=roots;
  const x=loop?blend(a,b,(1-cos(T*r))/2):d+(2.2-d)*(r*2-1)**2;
  const y=-.5+(r<.5?1:-1)*Math.sqrt(Math.max(0,x*x*x-x+.25));
  return [x,y];
}
function curve(c:Ctx,t:number){
  const wide=move(t,40.74,43.44),swivel=move(t,52.54,53.54),out=move(t,55.48,56);
  panel(c,0,0,1920,1080,black);
  const X=1312-140*swivel,Y=408-219*swivel;
  const scale=(1.6-.6*wide)*253+541*swivel;
  const x=(u:number)=>X+u*scale,y=(v:number)=>Y-v*scale;
  const ink="#3e3e39";
  c.save();
  c.beginPath();c.rect(803,137,1049,751);c.clip();
  for(let j=-12;j<=12;j++){
    const col=j%4===0?"#777569":ink;
    ray(c,x(j/4),125,x(j/4),903,col);
    ray(c,800,y(j/4),1860,y(j/4),col);
  }
  ray(c,800,Y,1880,Y,paper,1.8);ray(c,X,124,X,896,paper,1.8);
  for(const loop of [true,false]){
    const q=soft(t,loop?40.46:41.48,loop?42.44:43.54);
    if(!q)continue;
    c.beginPath();
    for(let i=0;i<=Math.ceil(580*q);i++){
      const [u,v]=curvePoint(Math.min(q,i/580),loop);
      c.lineTo(x(u),y(v));
    }
    pen(c,loop?lemon:salmon,6+4*swivel);
    if(q<1){
      const [u,v]=curvePoint(q,loop);
      disk(c,x(u),y(v),12,paper);
    }
  }
  if(t<48){
    const p=soft(t,43.64,44.53)*(1-soft(t,47.54,48));
    for(let j=0;j<68;j++){
      const u=((j%34+t*2.3)/34)%1;
      const [a,b]=curvePoint(u,j<34);
      disk(c,x(a),y(b),p*(j%3===0?8:4),paper);
    }
  }
  for(const [i,[a,b]] of points.entries()){
    const k=t-48.5-i;
    if(k<0)continue;
    disk(c,x(a),y(b),23,black);
    ring(c,x(a),y(b),22,paper,2);
    pulse(c,x(a),y(b),k,16,i===5?salmon:sky);
    if(i<5&&swivel<.03){
      const u=x(a)+(i===4?-38:37);
      label(c,"("+a+", "+b+")",u,y(b)-33,paper,i===4?"right":"left",24);
    }
  }
  if(swivel>0){
    enter(c,swivel,0);
    const r=x(.25),s=y(-.375);
    c.setLineDash([7,9]);
    ray(c,r,Y,r,s,paper,3);ray(c,X,s,r,s,paper,3);
    c.setLineDash([]);
    center(c,"¼",r,Y-22,50,lemon,"math");
    type(c,"−⅜",X-24,s,54,lemon,"math","right");
    ring(c,r,s,38+10*sin(4*t),salmon,2.8);
    c.restore();
  }
  c.restore();
  heading(c,"04","AN ELLIPTIC CURVE","BIRCH AND SWINNERTON-DYER",paper,salmon);
  const remove=move(t,43.25,44.47),more=move(t,47.26,48.36);
  enter(c,open(t,40,40.88)*(1-soft(t,43.4,43.86)));
  type(c,"Take a",102,370,151,paper);
  type(c,"curve.",94,542,204,lemon,"ital");c.restore();
  if(remove){
    enter(c,soft(t,43.86,44.36));
    center(c,"y² + y = x³ − x",423,417-154*more,102,paper,"math");
    c.restore();
  }
  if(remove&&!more){
    enter(c,open(t,44.21,45.09)*(1-soft(t,47.05,47.38)));
    label(c,"ONE EQUATION, MANY SOLUTIONS",419,578,lemon,"center",29);
    c.restore();
  }
  enter(c,more*(1-soft(t,52.24,52.85)));
  type(c,"Rational",99,480,126,sky);
  type(c,"points.",102,620,152,paper,"ital");c.restore();
  if(swivel){
    enter(c,soft(t,52.89,53.44));
    type(c,"x  =  ¼",155,433,108,lemon,"math");
    type(c,"y  =  −⅜",153,561,108,lemon,"math");
    c.restore();
    enter(c,open(t,53.8,54.56));
    ray(c,105,681,707,681,"#86837b",1.6);
    type(c,"−15/64  =  −15/64",114,752,69,paper,"math");c.restore();
  }
  if(out)disk(c,x(.25),y(-.375),1670*out,paper);
  if(t>=53.5){
    const age=open(t,53.5,54.12);
    const px=blend(x(.25),1071,move(t,55.36,56)),py=blend(y(-.375),572,move(t,55.36,56));
    if(out)disk(c,px,py,18,red);
    type(c,"P",px+48,py-47,64*age,out>.56?red:paper,"ital");
  }
}

function arrow(c:Ctx,x:number,y:number,u:number,v:number,color:string,width:number){
  const a=Math.atan2(v-y,u-x);
  ray(c,x,y,u,v,color,width);
  for(const d of [-.63,.63])ray(c,u,v,u-16*cos(a+d),v-16*sin(a+d),color,width);
}
function lattice(c:Ctx,x:number,y:number,t:number,born:number,second:boolean,z:number){
  const d=65*z;
  const col=second?blue:red;
  for(let j=second?-3:0;j<=(second?3:0);j++){
    const q=open(t,born+.065*Math.abs(j),born+.81+.065*Math.abs(j));
    ray(c,x-5.6*d*q,y+j*d,x+5.6*d*q,y+j*d,j?"#adaca3":black,j?1.45:3.1);
  }
  for(let i=-5;i<=5;i++){
    const q=open(t,born+.055*Math.abs(i),born+.8+.055*Math.abs(i));
    if(second)ray(c,x+i*d,y-3.55*d*q,x+i*d,y+3.55*d*q,i?"#adaca3":black,i?1.45:3.1);
    for(let j=second?-3:0;j<=(second?3:0);j++){
      const distance=Math.abs(i)+Math.abs(j);
      const beat=t-born-.101*distance;
      if(beat>0)pulse(c,x+i*d,y+j*d,beat,(distance?10:15)*z,distance?col:black);
    }
  }
  if(t>born+.8){
    const k=soft(t,born+.8,born+1.29);
    arrow(c,x,y,x+2*d*k,y,col,7);
    if(second)arrow(c,x,y,x,y-2*d*k,teal,7);
    disk(c,x,y,12*z,black);
  }
}
function rank(c:Ctx,t:number){
  const reveal=move(t,57.56,58.46);
  const two=move(t,60.44,61.82);
  heading(c,"05","RANK","A PICTURE OF ADDITION");
  const xx=960-491*two;
  enter(c,open(t,55.96,56.64)*(1-soft(t,57.55,58.01)),30);
  center(c,"P + P + P + ...",960,276,157,red,"math");
  c.restore();
  enter(c,reveal*soft(t,58.02,58.35)*(1-soft(t,60.22,60.69)),30);
  center(c,"How many directions?",959,241,118,black,"ital");
  c.restore();
  const cy=572-94*two;
  lattice(c,xx,cy,t,56.4,false,1.71-.71*two);
  if(t<60.6){
    const fade=1-soft(t,60,60.57);
    const start=56.35;
    enter(c,fade,0);
    const k=1+soft(t,start+.65,start+1.24)+soft(t,start+1.43,start+2.02);
    const r=960+k*111;
    disk(c,r,cy-61*Math.abs(sin(PI*k)),18,red);
    type(c,Math.round(k)===1?"P":Math.round(k)+"P",r+29,cy-64,56,red,"ital");
    c.restore();
  }
  if(!two){
    enter(c,open(t,56.5,57.08)*(1-soft(t,60,60.55)));
    for(let n=-3;n<=3;n++)center(c,n===0?"0":n===1?"P":n===-1?"−P":String(n).replace("-","−")+"P",xx+n*111,661,42,black,"math");
    c.restore();
  }
  enter(c,open(t,59.61,60.42),0);
  center(c,"Rank 1",xx,798,92,red);
  c.restore();
  if(two){
    ray(c,960,479-324*two,960,479+354*two,black,1.5);
    enter(c,two);
    lattice(c,1452,cy,t,61.12,true,1);
    center(c,"Rank 2",1452,798,92,blue);
    label(c,"THE FIRST CURVE",469,177,grey,"center",30);
    label(c,"A DIFFERENT CURVE",1452,177,grey,"center",30);c.restore();
  }
  const close=move(t,63.54,64);
  if(close)panel(c,0,0,1920,1080*close,blue);
}
function clocks(c:Ctx,t:number){
  panel(c,0,0,1920,1080,blue);
  heading(c,"06","COUNTING SOLUTIONS",t<72?"A FIVE-HOUR CLOCK":"FROM COUNTS TO A FUNCTION",paper,lemon);
  const intoGrid=move(t,67.37,68.46),exit=move(t,71.55,72.41);
  const angle=(h:number)=>h*T/5-T/4;
  const cx=503,cy=489;
  const count=(p:number)=>{let value=0;for(let j=0;j<7;j++)value+=open(p,64.34+.35*j,64.5+.35*j);return value};
  const value=count(t);
  if(intoGrid<1){
    enter(c,1-intoGrid,0);
    c.translate(cx,cy);
    for(let j=0;j<100;j++){
      const a=angle(j/20);
      const v=j%20===0?25:8;
      ray(c,cos(a)*(303-v),sin(a)*(303-v),cos(a)*303,sin(a)*303,paper,j%20===0?5:1.2);
    }
    ring(c,0,0,236,sky,8,-PI/2,T*Math.min(1,value/5));
    if(value>=5)ring(c,0,0,208,lemon,8,-PI/2,T*(value-5)/5);
    const a=angle(value);
    arrow(c,0,0,270*cos(a),270*sin(a),lemon,9);disk(c,0,0,20,paper);
    c.restore();
    enter(c,1-soft(t,67.34,67.93));
    type(c,"7 steps.",965,329,140,paper);
    const v=open(t,66.59,67.13);
    enter(c,v);
    type(c,"Land on 2.",955,507,151,lemon,"ital");c.restore();
    label(c,Math.round(value)+" ≡ "+Math.round(value)%5+"  (mod 5)",981,709,paper,"left",52);c.restore();
  }
  if(exit<1){
    const gx=(j:number)=>294+j*114,gy=(j:number)=>688-j*114;
    enter(c,1-exit,0);
    for(let i=0;i<5;i++){
      const x=cx+cos(angle(i))*354,y=cy+sin(angle(i))*354;
      center(c,String(i),blend(x,gx(i),intoGrid),blend(y,787,intoGrid),65-17*intoGrid,i===2?lemon:paper);
      enter(c,intoGrid,0);
      center(c,String(i),blend(x,202,intoGrid),blend(y,gy(i),intoGrid),48,i===2?lemon:paper);
      c.restore();
    }
    enter(c,intoGrid,0);
    for(let j=0;j<5;j++){
      for(let i=0;i<5;i++){
        const delay=.026*(i+j);
        const u=open(t,67.92+delay,68.49+delay);
        const r=gx(i),s=gy(j);
        disk(c,r,s,46*u,"#0a31b4");
        ring(c,r,s,46*u,"#5582e8",2);
      }
    }
    type(c,"x",871,783,60,lemon,"ital");type(c,"y",180,145,61,lemon,"ital");
    c.restore();
    for(const [j,[x,y]] of clockPairs.entries()){
      const age=t-(68.6+.25*j);
      if(age<0)break;
      const u=gx(x),v=gy(y);
      pulse(c,u,v,age,31,lemon);
      center(c,"✓",u,v+2,31,black,"sans");
    }
    enter(c,open(t,67.96,68.56)*(1-soft(t,71.58,71.93)));
    type(c,"y² + y ≡ x³ − x",970,281,99,paper,"math");
    label(c,"MODULO 5",981,405,sky,"left",38);
    const found=clockPairs.filter((_,i)=>t>=68.6+.25*i).length;
    type(c,found+(found===1?" pair":" pairs"),963,612,148,lemon);
    type(c,"out of 25",979,749,84,paper,"ital");
    c.restore();c.restore();
  }
  if(exit){
    enter(c,exit,0);
    for(let j=0;j<5;j++){
      const prime=[2,3,5,7,11][j];
      const x=257+j*351,y=309,r=115;
      const q=open(t,72.06+j*.13,72.60+j*.13);
      enter(c,q,46);
      ring(c,x,y,r,paper,2.7);
      for(let k=0;k<prime;k++){
        const a=k*T/prime-T/4;
        disk(c,x+r*cos(a),y+r*sin(a),10,lemon);
      }
      center(c,String(prime),x,y-19,92,paper,"math");
      label(c,[4,6,7,8,16][j]+" PAIRS",x,y+54,lemon,"center",26);
      c.restore();
      const z=soft(t,72.5+j*.12,73.15+j*.12);
      c.beginPath();c.moveTo(x,y+r+17);c.bezierCurveTo(x,440+118*z,960+(x-960)*(1-z),441+92*z,blend(x,960,z),443+143*z);pen(c,sky,2.6);
      disk(c,blend(x,960,z),443+143*z,7,lemon);
    }
    enter(c,open(t,73.24,73.95));
    center(c,"L(E, s)",960,738,189,lemon,"ital");c.restore();c.restore();
  }
}

function factored(c:Ctx,t:number,y:number,power:string,emphasis:boolean){
  const bright=emphasis?red:blue;
  type(c,"L(E, s)",265,y,141,black,"ital");
  center(c,"=",724,y,142,black,"math");
  type(c,"(s − 1)",847,y,141,emphasis?black:blue,"math");
  type(c,power,1211,y-67,90,bright,"ital");
  type(c,"g(s)",1359,y,142,emphasis?blue:black,"ital");
  if(t<76){
    const u=open(t,68.45,69.21);
    ray(c,889,y+101,889+271*u,y+101,red,5);
  }
}
function localModel(c:Ctx,x:number,p:number,degree:number){
  enter(c,p,46);
  const sign=degree===1?red:blue;
  const py=531;
  field(c,x-310,245,620,482,62,"#dfd8c6");
  ray(c,x-326,py,x+326,py,black,2.2);ray(c,x,242,x,756,black,1.8);
  type(c,"s",x+342,py+1,46,black,"ital");type(c,"1",x+33,py+50,38,black,"math");
  c.beginPath();
  for(let i=0;i<=190*p;i++){
    const u=(i/95-1);
    c.lineTo(x+294*u,py-(degree===1?188:244)*u**degree);
  }
  pen(c,sign,8.4);
  disk(c,x,py,14,sign);
  for(let i=0;i<degree;i++)ring(c,x,py,23+11*i,sign,2.1);
  center(c,degree===1?"s − 1":"(s − 1)²",x,177,78,sign,"math");
  center(c,degree===1?"Simple zero":"Double zero",x,823,75);
  c.restore();
}
function order(c:Ctx,t:number){
  if(t<72){
    heading(c,"07","VANISHING AT ONE","g(1) ≠ 0");
    enter(c,open(t,67.9,68.55));
    factored(c,t,360,"r",false);
    c.restore();
    enter(c,open(t,69,69.73));
    center(c,"How many factors?",963,610,126,black,"ital");
    c.restore();
    enter(c,open(t,69.74,70.5));
    center(c,"(s − 1) (s − 1) ... (s − 1)",960,773,80,blue,"math");c.restore();
  }else if(t<76){
    heading(c,"07","TWO MODEL GRAPHS","AT s = 1");
    localModel(c,484,open(t,71.89,72.58),1);
    localModel(c,1436,open(t,73.41,74.09),2);
    ray(c,960,169,960,833,"#a8a090",1.5);
    if(t>75.48){
      const u=move(t,75.48,76);
      panel(c,960*(1-u),0,1920*u,1080,black);
    }
  }else{
    panel(c,0,0,1920,1080,black);
    heading(c,"08","BIRCH AND SWINNERTON-DYER","THE RANK PREDICTION",paper,lemon);
    const p=move(t,77.58,78.79);
    const m=open(t,75.82,76.5);
    enter(c,m);
    center(c,"Directions",483,269,103,paper,"ital");
    center(c,"Factors",1459,269,103,paper,"ital");
    c.restore();
    const xx=484,xx2=1440;
    for(let j=-2;j<=2;j++){
      const a=open(t,76.05+.085*Math.abs(j),76.76+.085*Math.abs(j));
      ray(c,xx-227*a,468+j*61,xx+227*a,468+j*61,"#524f46",1.6);
      for(let i=-3;i<=3;i++)disk(c,xx+i*61,468+j*61,8*a,sky);
    }
    if(m>.75){
      arrow(c,xx,468,xx+122,468,lemon,6);
      arrow(c,xx,468,xx,468-122,lemon,6);
      disk(c,xx,468,11,paper);
    }
    enter(c,open(t,76.19,77));
    center(c,"(s − 1) (s − 1)",xx2,463,97,lemon,"math");c.restore();
    enter(c,open(t,76.68,77.56),0);
    center(c,"2",xx+292*p,728,179,lemon);
    center(c,"2",xx2-292*p,728,179,lemon);c.restore();
    enter(c,p,0);center(c,"=",960,728,175,paper,"math");
    type(c,"rank",xx+45,731,71,paper,"ital","right");
    type(c,"order",xx2-45,731,71,paper,"ital");
    c.restore();
  }
}
function preprint(c:Ctx,t:number){
  const p=move(t,83.72,84.63);
  heading(c,"09","OPENAI PREPRINT","19 DECEMBER 2026");
  if(p<1){
    enter(c,1-soft(t,83.72,84.17),-60);
    center(c,"Rank = order at one",960,269,137,blue);
    center(c,"For elliptic curves over the rationals",961,429,82,black,"ital");
    const s=open(t,80.55,81.44);
    ray(c,240,538,240+1440*s,538,black,1.95);
    enter(c,s);
    label(c,"RANK",429,609,grey,"center",28);label(c,"ORDER",1488,609,grey,"center",28);
    for(let i=0;i<2;i++){
      const n=String(i+1),y=694+i*118;
      center(c,n,429,y,94,red);center(c,n,1488,y,94,red);
      center(c,["y² + y = x³ − x","y² + y = x³ + x² − 2x"][i],960,y,68,black,"math");
    }
    c.restore();c.restore();
  }
  if(p){
    enter(c,open(t,84.18,84.64),60);
    center(c,"What remains?",960,237,125,black,"ital");
    factored(c,t,477,"r",true);
    const v=soft(t,84.5,85.34);
    c.save();c.translate(1482,481);c.rotate(-.11);
    c.beginPath();c.ellipse(0,0,194,112,0,0,v*(T+.24));pen(c,blue,4);c.restore();
    center(c,"The first nonzero coefficient, g(1)",959,726,82,blue);
    c.restore();
  }
}
function finale(c:Ctx,a:A,t:number){
  const p=move(t,91.09,92.48);
  panel(c,0,0,1920,1080,black);
  const turn=(t-88)*.17;
  const xx=960-p*503;
  const by=478;
  const z=1-.16*p;
  c.save();c.translate(xx,by);c.scale(z,z);
  woven(c,0,0,385,turn,"#ab8057",98);
  disk(c,0,0,236,black);
  ray(c,0,-220,0,216,paper,2);
  for(const [i,u] of a.d.heights.entries()){
    const y=236-u*10.4;
    pulse(c,0,y,t-88.03-.23*i,9,lemon);
  }
  c.restore();
  enter(c,1-soft(t,91.07,91.61),0);
  type(c,"Where?",87,463,135,paper,"ital");
  center(c,"Re(s) = ½",1582,465,109,lemon,"math");c.restore();
  if(p){
    const x2=1920-xx;
    enter(c,p,0);
    c.save();c.translate(x2,by);c.scale(z,z);
    woven(c,0,0,385,-turn,"#4f7ec9",98);
    disk(c,0,0,233,black);
    center(c,"(s − 1)",-20,6,100,paper,"math");center(c,"r",125,-42,87,lemon,"ital");
    c.restore();
    enter(c,open(t,91.99,92.52));
    for(const [x,txt,answer] of [[xx,"Where?","Re(s) = ½"],[x2,"How many?","r = rank"]] as const){
      panel(c,x-370,52,740,104,black);
      center(c,txt,x,103,91,paper,"ital");
      center(c,answer,x,842,74,lemon,"math");
    }
    c.restore();c.restore();
  }
}
function caption(c:Ctx,t:number,cues:Caption[]){
  if(!cues.length)return;
  panel(c,0,908,1920,172,"#111210");
  const cue=cues.find(q=>q.from<=t&&t<q.to);
  if(!cue)return;
  const lines=cue.text.split("\n");
  for(const [i,line] of lines.entries())type(c,line,960,994+(i-(lines.length-1)/2)*66,60,"#fffef7","sans","center",-.024,600);
}
export function paintZero(c:Ctx,a:A,frame:number,cues:Caption[]){
  const t=frame/30;
  c.save();
  c.setTransform(1,0,0,1,0,0);
  panel(c,0,0,1920,1080,paper);
  if(t<8)prologue(c,a,t);
  else if(t<16)primeSheet(c,a,t);
  else if(t<20)encoding(c,t);
  else if(t<32)zeta(c,a,t);
  else if(t<40)riemann(c,a,t);
  else if(t<56)curve(c,t);
  else if(t<64)rank(c,t);
  else if(t<76)clocks(c,t);
  else if(t<88)order(c,t-8);
  else if(t<96)preprint(c,t-8);
  else finale(c,a,t-8);
  const pat=c.createPattern(a.paper,"repeat");
  if(pat){c.fillStyle=pat;c.fillRect(0,0,1920,1080)}
  caption(c,frame,cues);
  c.restore();
}
