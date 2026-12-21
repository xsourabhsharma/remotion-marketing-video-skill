import {prepareBox,musicBox} from "./Instrument";
import {type Source,sampleAt,train,verifySource} from "./ZeroTime";
type C=CanvasRenderingContext2D;
type XY={x:number;y:number};
type Bead=XY&{z:number;w:number};
const W=1920,H=1080,B=Math.PI,T=B*2,{sin,cos,exp,abs,sqrt,floor,min,max}=Math;
const clip=(x:number)=>min(1,max(0,x));
const mix=(a:number,b:number,p:number)=>a+(b-a)*p;
const d=(t:number,a:number,b:number)=>clip((t-a)/(b-a));
const soft=(t:number,a:number,b:number)=>{const p=d(t,a,b);return p*p*(3-2*p)};
const flow=(t:number,a:number,b:number)=>{const p=d(t,a,b);return p**3/(p**3+(1-p)**3)};
const fast=(t:number,a:number,b:number)=>1-(1-d(t,a,b))**3;
const dark="#05090f",iv="#fff3d9",gold="#ffd08a",copper="#ff7852",mint="#c6f3fa";
function rand(i:number){const s=sin(i*127.1+329.61)*43758.5453123;return s-floor(s)}
function tile(x:number,y:number=x){
  const el=document.createElement("canvas");
  el.width=x;el.height=y;
  const c=el.getContext("2d",{willReadFrequently:true});
  if(!c)throw new Error("No canvas context");
  return c;
}
function tint(c:C,c1:string,c2:string,x:number,y:number,r:number){
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,c1);g.addColorStop(1,c2);return g;
}
type Paint=string|CanvasGradient;
function plate(c:C,fill:Paint,x=0,y=0,w=W,h=H){
  c.fillStyle=fill;c.fillRect(x,y,w,h);
}
function ball(c:C,x:number,y:number,r:number,p:Paint){
  if(r<.01)return;
  c.beginPath();c.arc(x,y,r,0,T);c.fillStyle=p;c.fill();
}
function draw(c:C,p:Paint,w=1){
  c.strokeStyle=p;c.lineWidth=w;c.lineCap="round";c.lineJoin="round";c.stroke();
}
function line(c:C,x:number,y:number,u:number,v:number,p:Paint,w=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);draw(c,p,w);
}
function circle(c:C,x:number,y:number,r:number,p:Paint,w=1){
  c.beginPath();c.arc(x,y,r,0,T);draw(c,p,w);
}
function alpha(c:C,p:number,x=0,y=0){
  c.save();c.globalAlpha*=clip(p);c.translate(x,y);
}
function lamp(col:string,bright:string){
  const c=tile(256);
  const g=c.createRadialGradient(128,128,0,128,128,128);
  for(const [v,color] of [[0,"#fffce6"],[.028,bright],[.098,col+"a2"],[.28,col+"43"],[.59,col+"16"],[1,col+"00"]] as const)g.addColorStop(v,color);
  plate(c,g);return c.canvas;
}
function lume(c:C,img:HTMLCanvasElement,x:number,y:number,r:number,amp:number,ratio=1){
  if(amp<.002||r<=0)return;
  alpha(c,amp);c.globalCompositeOperation="lighter";
  c.drawImage(img,x-r,y-r*ratio,2*r,2*r*ratio);c.restore();
}
type Face="title"|"italic"|"small"|"label"|"digits";
function print(c:C,text:string,x:number,y:number,n:number,color=iv,face:Face="title",align:CanvasTextAlign="center",spacing?:number){
  const font=face==="label"?"600 "+n+"px Arial, sans-serif":face==="digits"?"500 "+n+"px Consolas, monospace":(face==="italic"?"italic ":"")+"400 "+n+"px "+(face==="small"?"Georgia,serif":"'Times New Roman',serif");
  c.font=font;c.textAlign=align;c.textBaseline="middle";
  c.letterSpacing=(spacing??(face==="label"?.135:face==="digits"?.02:face==="small"?-.011:-.039))*n+"px";
  c.fillStyle=color;c.fillText(text,x,y);
}
function brushed(c:C,x:number,y:number,r:number){
  const g=c.createConicGradient(-.7,x,y);
  const list=["#543321","#bb9757","#f2d697","#fee5ac","#89603a","#51321f","#ab772d","#ffdc8d","#ffedb2","#a3874c","#66492c","#231710","#987447","#bd905d","#ffdaa5","#8f5b38","#543321"];
  list.forEach((p,i)=>g.addColorStop(i/(list.length-1),p));
  circle(c,x,y,r-86,g,167);
}
function makeDial(){
  const c=tile(1660);
  c.translate(830,830);
  brushed(c,0,0,799);
  for(let i=0;i<800;i++)circle(c,0,0,631+rand(i)*166,i%5?"#24160e1f":"#fce9a51d",.15+rand(i+23)*.55);
  const face=c.createConicGradient(.48,0,0);
  ["#231f19","#423427","#13120e","#2b2011","#100f0e","#37322a","#231f19"].forEach((f,i)=>face.addColorStop(i/6,f));
  circle(c,0,0,701,face,64);
  for(const n of [625,631,636,666,669,733,737,785,796,800]){
    circle(c,0,0,n,"#16100b",3.8);
    circle(c,0,0,n-1.85,"#efc16d",1.9);
  }
  for(let i=0;i<720;i++){
    const a=i/720*T;
    const h=i%12===0?39:i%6===0?24:11;
    line(c,780*cos(a),780*sin(a),(780-h)*cos(a),(780-h)*sin(a),"#28160b",i%12?1.65:4);
    if(i%2===0)line(c,645*cos(a),645*sin(a),658*cos(a),658*sin(a),"#09111b77",1.5);
    if(i%60===0){
      c.save();c.rotate(a);print(c,String((i/60+3)%12||12).padStart(2,"0"),0,-700,37,gold,"digits");c.restore();
    }
    if(i%10===0){
      ball(c,707*cos(a),707*sin(a),4,i%30?gold:iv);
    }
  }
  return c.canvas;
}
function grain(){
  const g=tile(543);const p=g.createImageData(543,543);
  let q=1771;
  for(let i=0;i<p.data.length;i+=4){
    q=(Math.imul(q,1664525)+1013904223)>>>0;
    p.data[i]=p.data[i+1]=p.data[i+2]=q%2?255:0;p.data[i+3]=(q>>19)&15;
  }g.putImageData(p,0,0);return g.canvas;
}
export function setup(d:Source,heights:number[]){
  verifySource(d);
  if(heights.length!==1024||heights.some((v,i)=>!(v>0)||!Number.isFinite(v)||i>0&&heights[i-1]>=v)||d.heights.some((h,i)=>abs(h-heights[i])>.000001))throw new Error("The input must list the first 1024 positive heights");
  return {d,heights,box:prepareBox(),amber:lamp("#fd913d","#ffe8a2"),ice:lamp("#64bbef","#def8ff"),dial:makeDial(),film:grain(),mask:tile(W,H),echo:tile(320,180),haze:tile(160,90)};
}
type Resources=ReturnType<typeof setup>;
function vignette(c:C,x:number,y:number,p:number,glow=false){
  alpha(c,p);
  const g=c.createRadialGradient(x,y,280,x,y,1145);
  g.addColorStop(0,"#00000000");g.addColorStop(.64,"#01040a27");g.addColorStop(1,"#010308e8");plate(c,g);
  if(glow)plate(c,tint(c,"#ffe6b218","#1a1b1f00",380,70,1130));
  c.restore();
}
function pool(c:C,from:number,to:number,top=false){
  const g=c.createLinearGradient(0,from,0,to);
  g.addColorStop(0,"#01040500");g.addColorStop(.62,"#030608ad");g.addColorStop(1,top?"#030607ce":"#020307fa");
  plate(c,g,0,min(from,to),1920,abs(from-to));
}
function air(c:C,a:Resources,t:number,power:number){
  c.save();c.globalCompositeOperation="lighter";
  for(let i=0;i<216;i++){
    const u=rand(i+23),speed=.2+.9*u;
    const x=(rand(i+69)*2300+t*speed*5+18*sin(t*.22+i))%2110-92;
    const y=(3333+rand(i+49)*1280-t*6*speed+34*sin(i*724.2+t*.23))%1280-118;
    const e=power*(.52+.48*sin(i*1.24+t*.8))*(i%12?.66:.28);
    const r=i%11?.32+speed**4*2.2:14*speed;
    c.globalAlpha=e;
    if(i%12===0)c.drawImage(a.amber,x-40,y-40,80,80);
    else ball(c,x,y,r,i%7?"#ffa862ad":"#aeb7dc85");
  }
  c.restore();
}
function halo(c:C,a:Resources,x:number,y:number,age:number,key:number){
  if(age<0||age>1.33)return;
  const u=fast(age,0,1.13),kick=exp(-age*4.1);
  lume(c,a.amber,x,y,380,.84*kick);lume(c,a.amber,x,y,904,1.1*kick,.056);
  lume(c,a.amber,x,y,134,kick,.52);
  for(let j=0;j<24;j++){
    const theta=(.04+rand(key*1024+j)*.92)*B;
    const speed=rand(j*7+key)*132+59;
    const px=x+u*cos(theta)*speed,py=y-u*sin(theta)*speed+29*age**2;
    alpha(c,clip(1-age*1.32));
    const k=1+7*kick;
    line(c,px,py,px-k*cos(theta),py+k*sin(theta),j%3?gold:iv,rand(j)*1.83+.63);c.restore();
  }
}
function front(c:C,a:Resources,t:number,end:boolean){
  const tm=end?11.28+(t-32.23)*.46:t;
  const p=musicBox(c,a.box,tm);
  vignette(c,1010,452,.67,true);
  air(c,a,t,.8);
  if(end){
    pool(c,427,1080);
    const q=fast(t,32.38,33.3);
    alpha(c,q,0,(1-q)*59);
    print(c,"A Music Box for Riemann",960,851,117);
    print(c,"SEVEN NOTES     /     ONE LINE",960,967,27,gold,"label");c.restore();return;
  }
  for(let i=0;i<7;i++){
    const age=t-(3+i);
    if(age<0)continue;
    const {x,y}=p[i];
    halo(c,a,x,y,age,i);
    const kick=exp(-age*4.7);
    for(let j=0;j<3;j++){
      alpha(c,kick*.68);
      c.translate(x,y);c.scale(1,.42);
      circle(c,0,0,(52+j*84)*fast(age,0,.57),iv,1.8);c.restore();
    }
  }
  for(const [i,pt] of p.entries()){
    if(t<2.3||pt.x<0||pt.x>1920)continue;
    const k=fast(t,2.42+i*.058,2.98+i*.058)*(1-soft(t,9.54,10.22));
    const active=t-3>=i;
    if(active)lume(c,a.amber,pt.x,pt.y,70,.31*k);
  }
  pool(c,565,1080);
  if(t<2.9){
    const q=fast(t,-.19,.61)*(1-soft(t,2.48,2.89));
    alpha(c,q,0,46*(1-q));
    print(c,"What does zero sound like?",960,892,127,iv,"italic");c.restore();
  }
  if(t>2.69&&t<10.72){
    const q=fast(t,2.75,3.26)*(1-soft(t,9.97,10.53));
    const zero=min(6,floor(t-3));
    alpha(c,q,0,24*(1-q));
    print(c,"One note for each of seven zeta zeros.",960,839,76,iv,"small");
    for(let i=0;i<7;i++){
      const x=960+(i-3)*239,bright=i<=zero,hot=i===zero;
      const y=951-(hot?12*exp(-3.7*max(0,t-3-i)):0);
      const val=a.heights[i].toFixed(3);
      if(hot)lume(c,a.amber,x,y,180,.39,.26);
      print(c,val,x,y,hot?52:39,bright?hot?iv:gold:"#93908b","digits");
      if(hot)line(c,x-81,y+39,x+81,y+39,copper,2);
    }
    c.restore();
  }
}


function sky(c:C,a:Resources,t:number){
  plate(c,dark);
  plate(c,tint(c,"#203846","#05090f00",1221+102*cos(t*.28),233,1050));
  plate(c,tint(c,"#75432c58","#05090f00",544,865,710));air(c,a,t,.56);
}
function aperture(c:C,a:Resources,t:number){
  const p=d(t,9.93,14.16),travel=pow3(d(t,9.93,13.54));
  const x=960+345*(1-soft(t,9.68,13.37)),y=508+43*sin(t*.99);
  const r=(11+93*fast(p,0,.39)+2340*travel);
  const b=a.mask;
  if(t<13.87){
    b.clearRect(0,0,W,H);
    front(b,a,min(11.43,t),false);
    b.save();b.globalCompositeOperation="destination-out";ball(b,x,y,r*1.11,"#000");b.restore();
    c.drawImage(b.canvas,0,0);
    c.save();c.translate(x,y);
    c.rotate(-.73*t);const s=r*830/628;
    c.drawImage(a.dial,-s,-s,s*2,s*2);
    c.restore();
    lume(c,a.amber,x+r*.716,y-r*.7,539,soft(t,10.2,11.77)*.65);
    lume(c,a.amber,x,y,308,.75*exp(-((t-10.35)**2)/.056));
  }
  for(let i=0;i<10;i++){
    const s=12.2+(i*.176);
    const u=soft(t,s-1.17,s+.375);
    if(u===0||u===1)continue;
    const rr=105+(i%3)*43+u**3*1728;
    alpha(c,sin(B*u)*.9,960,498);c.rotate(t*(i%2?.18:-.15)+i*1.773);
    circle(c,0,0,rr,i%3?gold:mint,i%3===0?1.1:2.4);
    for(let j=0;j<90;j++){
      const ang=T*j/90;
      const h=rr*(j%10?.017:.056);
      line(c,rr*cos(ang),rr*sin(ang),(rr+h)*cos(ang),(rr+h)*sin(ang),iv,1.45);
    }
    c.restore();
  }
  const k=fast(t,10.54,11.16)*(1-soft(t,12.62,13.25));
  if(k){
    poolAlpha(c,k,643,1080);
    alpha(c,k,0,36*(1-k));
    print(c,"Now follow the thread.",960,901,99,iv,"italic");c.restore();
  }
}
function pow3(t:number){return t*t*t}
function poolAlpha(c:C,v:number,a:number,b:number){alpha(c,v);pool(c,a,b);c.restore()}
function focus(t:number){
  const p=flow(t,20.08,23.92);
  const begin=flow(t,11.55,15.12);
  const pan=soft(t,14,21.34);
  const h=9.2+22*pan;
  const angle=.43+.48*cos((t-15)*.53);
  const bank=-.19+.13*sin(t*.58);
  return {
    org:mix(h,22.05,p),
    theta:mix(1.44-.61*begin,.187,p),
    lab:mix(angle,0,p),
    bank:mix(bank,0,p),
    cam:mix(1.96,1.1,begin)*(1-.43*p),
    drift:mix(800,1028,pan),
    roll:.46*t-5.9,
  };
}
function projector(t:number){
  const {org,theta,lab,bank,cam,drift,roll}=focus(t);
  const x0=mix(drift,965,soft(t,20,23.66)),y0=468+36*cos(.6*t)*(1-soft(t,20.4,23.38));
  const ct=cos(theta),st=sin(theta),cp=cos(lab),sp=sin(lab),cb=cos(bank),sb=sin(bank),cr=cos(roll),sr=sin(roll);
  return (h:number,m:number,n:number):Bead=>{
    const x=(h-org)*67,up=(m*cr-n*sr)*129,z=(m*sr+n*cr)*129;
    const across=(x*ct+z*st),back=(-x*st+z*ct);
    const near=back*cp-up*sp;
    const down=(up*cp+back*sp);
    const w=cam*2350/max(475,2350-near);
    return {x:x0+(across*cb-down*sb)*w,y:y0+(down*cb+across*sb)*w,z:near,w};
  };
}
function orb(c:C,a:Resources,v:Bead,r:number,ignite:number){
  const {x,y}=v;
  if(x< -100||x>2020||y< -100||y>1180)return;
  const g=c.createRadialGradient(x-.4*r,y-.5*r,1,x,y,r);
  g.addColorStop(0,iv);g.addColorStop(.27,"#ffd697");g.addColorStop(.57,"#996348");g.addColorStop(.78,"#603b1c");g.addColorStop(.94,"#d18447");g.addColorStop(1,"#ffdd8d");
  ball(c,x,y,r,g);ball(c,x-.34*r,y-.43*r,r*.23,iv);
  lume(c,a.amber,x,y,113,.12+.83*ignite);
}
function thread(c:C,a:Resources,t:number){
  const project=projector(t);
  const pass=train(a.d.heights,t+9);
  const [a1,a2]=sampleAt(a.d.samples,pass);
  const now=project(pass,a1,a2);
  const flatten=flow(t,21.68,24.28);
  const strandStrength=mix(1,.08,flatten);
  const u=project(-120,0,0),v=project(155,0,0);
  const colors=["#f8d387","#e58149","#ffe3af","#793e28","#b46d39","#ffeda9","#edd299","#be8155","#ffe8b8","#e6bc75","#ffefce"];
  alpha(c,1-soft(t,24.02,24.72));
  line(c,u.x,u.y,v.x,v.y,"#061724",9);line(c,u.x,u.y,v.x,v.y,"#72bccb",2.7);line(c,u.x,u.y-1,v.x,v.y-1,iv,1);
  for(let j=0;j<177;j++){
    const r=project(j*.25,0,0),s=j%4?2:7;
    line(c,r.x,r.y-s,r.x,r.y+s,"#f6d497a7",1.2);
  }
  const count=a.d.samples.length;
  const points=a.d.samples.map(([h,m,n])=>{
    const q=project(h,m*strandStrength,n*strandStrength);
    const e=sqrt(m*m+n*n);
    return {...q,h,e};
  });
  // At a zero all the filaments meet. The spread depends on the magnitude.
  const drawStep=1;
  for(let bundle=0;bundle<2;bundle++){
    if(bundle===1)for(let i=0;i<7;i++){
      const h=a.heights[i],pt=project(h,0,0);
      if(t<15+i){
        circle(c,pt.x,pt.y,9*pt.w,"#f6fffc9e",1.47);continue;
      }
      const age=t-15-i;
      const kick=exp(-age*3.41);
      orb(c,a,pt,max(4.8,12*pt.w+kick*9),kick);
      halo(c,a,pt.x,pt.y,age,12+i);
      alpha(c,.75*(1-soft(age,.31,.89)));
      circle(c,pt.x,pt.y,14+83*fast(age,0,.95),iv,1.45);c.restore();
    }
    alpha(c,mix(1,.1,flatten));
    for(let j=0;j<33;j++){
      const f=(j-16)/16,phase=f*2.57;
      const tone=colors[j%colors.length];
      // The narrower bright strand is the actual trace.
      const width=j===16?5.4:j%5===1?1.41:1.03;
      c.beginPath();let linked=false;
      for(let i=0;i<count;i+=drawStep){
        const pt=points[i];
        if(pt.x< -195||pt.x>2130||pt.y< -180||pt.y>1279){linked=false;continue}
        const fresh=pt.h<pass;
        if(fresh!==(bundle===1)){linked=false;continue}
        const env=min(1,pt.e*.95)*pt.w;
        const z=(pt.h*.923+.68*t);
        const dist=f*env*(38+10*cos(pt.h*2.13-t))*strandStrength;
        const x=pt.x+dist*(.42*cos(phase+z)+.61*sin(z*.83));
        const y=pt.y+dist*(.77*sin(phase*.34-z)+.65*cos(phase+z));
        if(linked)c.lineTo(x,y);else c.moveTo(x,y);
        linked=true;
      }
      alpha(c,bundle===0?(j===16?.42:.18):j===16?1:.67);
      draw(c,bundle===0?(j===16?mint:"#619bbe"):j===16?iv:tone,width);
      c.restore();
    }
    c.restore();
  }
  const fade=1-soft(t,21.48,23.88);
  if(t>11.66){
    alpha(c,fade);
    for(let j=0;j<148;j++){
      const h=pass-.126*j*rand(j+22);
      if(h<0||h>44)continue;
      const [a1,a2]=sampleAt(a.d.samples,h);
      const p=project(h,a1*strandStrength,a2*strandStrength);
      const n=(pass-h)*6;
      const power=exp(-(pass-h)*.44);
      const x=p.x+n*(rand(j)-.5),y=p.y+n*(rand(5*j)-.5);
      ball(c,x,y,rand(j+71)*2.2*power,iv);
    }
    lume(c,a.amber,now.x,now.y,352,.74);
    lume(c,a.amber,now.x,now.y,672,.53,.048);
    ball(c,now.x,now.y,8,iv);c.restore();
  }
  c.restore();
  const alert=fast(t,13,13.7)*(1-soft(t,17.05,17.62));
  if(alert){
    poolAlpha(c,alert,593,1080);
    alpha(c,alert,0,(1-alert)*36);
    print(c,"The thread traces the zeta function.",960,899,90,iv,"small");c.restore();
  }
  const text=fast(t,17.62,18.1)*(1-soft(t,21.91,22.44));
  if(text){
    poolAlpha(c,text,646,1080);
    alpha(c,text,0,(1-text)*24);
    print(c,"When it hits the line, zeta is zero.",960,899,93,iv,"small");c.restore();
  }
  const p=fast(t,14.57,14.98)*(1-soft(t,21.88,22.42));
  if(p){
    poolAlpha(c,p,310,0);
    alpha(c,p);
    print(c,"ζ(½ + it)",111,110,69,iv,"italic","left");
    print(c,"t   =   "+pass.toFixed(5),1799,108,43,gold,"digits","right");
    c.restore();
  }
}


function gathering(c:C,a:Resources,t:number){
  const first=projector(24);
  const level=soft(t,22.32,24.25),fan=flow(t,22.7,26.55);
  const begin=soft(t,22.1,23.43);
  const high=Number(a.heights.at(-1)),tip=flow(t,26.35,30.01);
  const x0=mix(first(0,0,0).x,267,level),x1=mix(first(44,0,0).x,1653,level);
  const height=mix(44,high,fan);
  const ramp=soft(t,22.86,26.8);
  const tilt=flow(t,23.18,25.5);
  alpha(c,begin);
  const source=clip((height-44)/(high-44));
  const n=a.heights.filter(x=>x<=height+.000001).length;
  const tx=mix(960,1344,tilt)+12*tip;
  const ty=472-11*tilt+35*tip;
  const nt=1.57*tilt;
  const available=mix(x1-x0,746,tilt);
  const rot=(i:number)=>i*T/144;
  const radial=(id:number)=>{
    const r=rand(id+74141);
    return sqrt(r)*357;
  };
  const place=(h:number,i:number)=>{
    const z=(h/height-.5)*available;
    const x=mix(mix(x0+(x1-x0)*h/height,tx+z*cos(nt),tilt),tx,tilt);
    const y=mix(ty,ty-z*sin(nt),tilt);
    const p=clip(tip*1.85-rand(i+49)*.85);
    const a=rot(i)+t*.14;
    const radius=radial(i);
    return {x:mix(x,tx+radius*cos(a),p),y:mix(y,ty+radius*sin(a),p),z:sqrt(radius)};
  };
  const l=place(0,0),r=place(height,0);
  alpha(c,1-tip);
  line(c,l.x,l.y,r.x,r.y,gold,2.4);
  for(let j=0;j<3;j++){
    const scale=(j-1)*212;
    const alphaG=tilt*(1-tip);
    if(j===1)continue;
    alpha(c,alphaG*.54);
    line(c,l.x+scale,l.y,r.x+scale,r.y,"#6596af",1.5);
    c.restore();
  }
  c.restore();
  const radius=(i:number)=>max(.95,mix(9.6,1.7,ramp)*(i<7?1.5:1));
  for(let i=0;i<n;i++){
    const h=a.heights[i],p=place(h,i);
    const spread=ramp*40*max(0,sin(B*clip((t-23.5)/4)))*(.2+.8*rand(i));
    alpha(c,(i<7?1:.34+.66*rand(924+i)));
    if(spread>0){
      const dx=(.54-rand(i+44))*spread*2*tilt;
      const dy=(.5-rand(i+981))*spread;
      line(c,p.x,p.y,p.x+dx,p.y+dy,i%3===0?"#ffc77566":"#a6e9ff49",1);
    }
    ball(c,p.x,p.y,radius(i)*(1+.22*sin(i*12.7+4*t)),i%4===0?mint:iv);
    if(i<7||i%16===0)lume(c,a.amber,p.x,p.y,48,.63);
    c.restore();
  }
  lume(c,a.amber,r.x,r.y,559,.58*(1-tip));
  lume(c,a.amber,tx,ty,276+332*tip,.21+tip*.26);
  if(tilt>.25&&tip<1){
    alpha(c,soft(t,24.35,25.09)*(1-soft(t,26.28,26.98)));
    for(let j=0;j<3;j++)print(c,["0","½","1"][j],tx+(j-1)*212,916,66,j===1?gold:mint);
    c.restore();
  }
  const one=fast(t,22.5,23.32)*(1-soft(t,24.17,24.69));
  if(one){
    alpha(c,one);
    print(c,"The first seven are only the beginning.",960,946,71,iv,"small");
    c.restore();
  }
  const cap=fast(t,24.55,25.22)*(1-soft(t,27.51,27.93));
  if(cap){
    alpha(c,cap);
    print(c,n.toLocaleString("en-US"),447,380,204,gold,"title");
    print(c,"zeta zeros",440,553,112,iv,"italic");
    print(c,source>.999999?"All on one line.":"Different heights.",444,701,65,mint,"small");
    c.restore();
  }
  c.restore();
  if(t>26.57){
    const bl=fast(t,26.83,28.53);
    const wave=mix(34,383,bl);
    alpha(c,soft(t,26.86,28.79),tx,ty);
    const r=wave*830/627;
    c.save();c.rotate(-t*.16);
    c.drawImage(a.dial,-r,-r,2*r,2*r);c.restore();
    ball(c,0,0,wave+2,tint(c,"#101e29c2","#020204f1",0,0,wave));
    circle(c,0,0,wave*.94,gold,1);
    for(let i=0;i<10;i++){
      c.save();c.rotate(t*.28+i*T/10);
      c.beginPath();c.ellipse(0,0,wave*.872,wave*(.775+.079*sin(.87*t)),i*.217,0,T);draw(c,"#ffd9aa73",.97);c.restore();
    }
    c.restore();
    const q=fast(t,28.27,29.09);
    if(q){
      alpha(c,q,tx,ty+28);
      print(c,"½",0,0,519,q>.87?iv:gold,"title");
      c.restore();
    }
    const kick=exp(-Math.pow((t-28.5)*3.4,2));
    lume(c,a.amber,tx,ty,1190,kick*.81,.14);
    lume(c,a.amber,tx,ty,657,kick);
    const headline=fast(t,27.93,28.53);
    if(headline){
      alpha(c,headline,-65*(1-headline),0);
      print(c,"RIEMANN'S HYPOTHESIS",119,268,31,gold,"label","left");
      print(c,"All nontrivial",108,421,113,iv,"title","left");
      print(c,"zeros share",111,542,121,iv,"title","left");
      print(c,"one real part.",106,674,111,gold,"italic","left");
      c.restore();
    }
  }
}
function finishing(c:C,a:Resources,t:number){
  const sm=a.echo,bl=a.haze;
  sm.drawImage(c.canvas,0,0,320,180);
  bl.drawImage(sm.canvas,0,0,160,90);
  c.save();c.globalCompositeOperation="lighter";
  c.globalAlpha=.06;c.drawImage(sm.canvas,0,0,W,H);
  c.globalAlpha=.055;c.drawImage(bl.canvas,0,0,W,H);c.restore();
  vignette(c,938,449,.61);
  const f=c.createPattern(a.film,"repeat");
  if(f){c.save();c.globalAlpha=.55;c.fillStyle=f;c.translate(floor(t*24)%8*68,0);c.fillRect(-552,0,W+552,H);c.restore()}
  const fade=soft(t,35.26,36);
  if(fade){alpha(c,fade);plate(c,dark);c.restore()}
}
export function paint(c:C,a:Resources,frame:number){
  const t=frame/30;
  c.save();c.setTransform(1,0,0,1,0,0);
  if(t<9.96)front(c,a,t,false);
  else if(t<32.35){
    sky(c,a,t);
    if(t<24.74)thread(c,a,t);
    if(t<14.1)aperture(c,a,t);
    if(t>=22.1)gathering(c,a,t);
    if(t>31.41){
      const k=flow(t,31.4,32.35);
      const x=1356,y=496;
      c.save();c.beginPath();c.arc(x,y,1490*k,0,T);c.clip();
      front(c,a,t,true);c.restore();
      circle(c,x,y,1490*k,gold,5);
    }
  }else front(c,a,t,true);
  finishing(c,a,t);
  c.restore();
}
