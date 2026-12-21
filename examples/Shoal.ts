export const ocean = {width: 1920, height: 804, fps: 24, frames: 312};
const tau = 2 * Math.PI;
const {sin, cos, pow, max, min, exp, abs, sqrt} = Math;
const sat = (x:number) => max(0,min(1,x));
const mix = (x:number,y:number,p:number) => x+(y-x)*p;
const ramp = (frame:number,a:number,b:number) => {
  const x = sat((frame-a)/(b-a));
  return x*x*(3-2*x);
};
const bell = (x:number) => exp(-x*x);
type Context = CanvasRenderingContext2D;

function random(seed:number) {
  let s = seed >>> 0;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

function sheet(w:number,h:number) {
  const surface = document.createElement("canvas");
  surface.width = w;
  surface.height = h;
  const c = surface.getContext("2d");
  if (!c) throw new Error("Canvas unavailable");
  return c;
}

type Shoal = {x:number; y:number; z:number; s:number; nx:number; ny:number; nz:number;
  light:number; part:number; u:number; depth:number; r:number; b:number; a:number; seed:number; gold:number};
const shape = [
  [0,.008,.018,.032],[.018,.043,.064,.031],[.055,.063,.093,.031],[.11,.083,.127,.023],
  [.19,.107,.153,.012],[.255,.144,.169,-.001],[.316,.163,.177,-.01],[.39,.167,.173,-.014],
  [.47,.15,.151,-.011],[.55,.123,.121,-.002],[.63,.104,.093,.012],[.705,.085,.069,.017],
  [.8,.058,.044,.007],[.905,.034,.026,-.009],[.96,.031,.024,-.012],[1,.021,.023,-.014],
];

function hull(u:number) {
  let i=0;
  while(i<shape.length-2 && shape[i+1][0]<u)i++;
  const t=(u - shape[i][0])/(shape[i+1][0]-shape[i][0]);
  const val=(k:number)=>{
    const a=shape[max(0,i-1)], b=shape[i], c=shape[i+1], d=shape[min(shape.length-1,i+2)];
    const m=(c[k]-a[k])/(c[0]-a[0])*(c[0]-b[0]);
    const n=(d[k]-b[k])/(d[0]-b[0])*(c[0]-b[0]);
    return (1-t)*(1-t)*((1+2*t)*b[k]+t*m)+t*t*((3-2*t)*c[k]+(t-1)*n);
  };
  return [val(1),val(2),val(3)];
}

function school() {
  const fish:Shoal[]=[];
  const next=random(956171);
  const add=(x:number,y:number,z:number,nx:number,ny:number,nz:number,part:number,u:number,light:number,gold=0)=>{
    const scale=(next()+0.5)*0.00245;
    const depth=next();
    fish.push({x,y,z,s:scale,nx,ny,nz,part,u,light,gold,depth,r:next(),b:next(),a:next(),seed:next()*tau});
  };
  for(let i=0;i<36400;i++){
    const u=next();
    const [h,w,m]=hull(u);
    if(next()>0.24+4.4*h) continue;
    const angle=next()*tau;
    const sy=sin(angle),sz=cos(angle);
    const jitter=(next()-.5)*.006;
    const throat=ramp(u,0.01,.09)*(1-ramp(u,.34,.5))*ramp(-sy,.18,.8);
    const pleat=cos(29*angle+3.2*u+1.6*sin(4*u));
    const groove=.004*throat*pleat;
    const y=m+sy*(h+groove+jitter);
    const z=sz*(w+groove+jitter);
    const lip=.036-.098*ramp(u,0,.217)+.044*ramp(u,.17,.27);
    const seam=bell((y-lip)/.007)*(1-ramp(u,.19,.26));
    const eye=bell((u-.212)/.013)*bell((y+.018)/.015);
    const cloud=sin(u*70+5*sy+cos(16*angle))*sin(11*angle+u*110);
    const belly=ramp(-sy,.4+cloud*.094,.73);
    const darkness=(1-.96*seam)*(1-.98*eye);
    const coverage=(.58+.15*cloud+.38*belly+throat*.39*pleat)*darkness;
    const dx=(u<.08 ? -0.74*(1-u/.08):u>.42 ? .16:0);
    add(-1+u*2,y,z,dx,sy,sz,0,u,coverage);
  }
  for(const sign of [-1,1]){
    for(let i=0;i<3800;i++){
      const v=next(), p=next()*2-1;
      const span=Math.sqrt(max(0,1-p*p));
      const wave=sin(v*Math.PI);
      const w=(.053+.042*wave)*pow(1-v,.44);
      const nodes=.009*max(0,cos(v*88+1))*max(0,-p);
      const x=-.412+.347*v+.083*v*v+w*p-nodes;
      const y=-.034-.34*v-.049*sin(v*4.9)+.036*p*(1-v);
      const z=sign*(.112+.332*v+.024*span);
      const tone=(.65+.38*span+.23*sin(v*41+sin(p*5)))*(.57+0.51*ramp(v,.06,.27));
      add(x,y,z,p*.69,.36,sign*.82,1,v,tone, v>.88 && p<-.46 ? .72:0);
    }
    for(let i=0;i<3000;i++){
      const u=next(), p=next();
      const top=.804+.118*u+.194*u*u;
      const end=1.046+.116*sin(2.4*u)+.063*u-.055*exp(-u*23)+.006*sin(45*u);
      const x=mix(top,max(top+.002,end),p);
      const z=sign*(.373*u+.002*sin(p*7));
      const y=-.014+.016*sin(Math.PI*p)+.03*u*u-.015*sin(6*u)-.19*u*sign;
      add(x,y,z,.18,.88,sign*.32,2,u,.72+.22*sin(8*u+p*3));
    }
    for(let i=0;i<320;i++){
      const v=next(), p=next();
      const x=.238+.21*v+p*.071*(1-v);
      const y=.086+.082*sin(v*Math.PI*.83)*pow(1-v,.43)+p*.024-.026*v;
      add(x,y,sign*(.005+.012*p),0,.66,sign*.8,3,v,.7);
    }
    for(let i=0;i<46;i++){
      const a=next()*tau,r=.009*sqrt(next());
      add(-.576+r*cos(a),-.018+r*sin(a),sign*.156,0,0,sign,0,.212,1.6,1);
    }
  }
  return fish;
}

function atmosphere() {
  const c=sheet(960,402);
  const img=c.createImageData(960,402);
  const randomize=random(573533);
  const haze=Array.from({length:512},()=>randomize());
  const fbm=(u:number)=>{
    let result=0;
    for(let i=0;i<5;i++){
      const x=u*2**i;
      const l=Math.floor(x);
      result+=mix(haze[l&511],haze[(l+1)&511],ramp(x-l,0,1))*2**(-i*.64);
    }
    return result;
  };
  for(let y=0;y<402;y++)for(let x=0;x<960;x++){
    const nx=x/960,ny=y/402;
    const d=(nx-.31)/(ny+1.55);
    const ray=fbm(146+42*d);
    const aperture=bell(d*3.8)*exp(-ny*2.75);
    const core=aperture*(.13+.44*ray*ray)+.068*bell(4*(nx-.7))*bell(1.4*(ny-.4));
    const ripple=fbm(nx*33+ny*81+sin(nx*43))*.32;
    const surface=exp(-43*ny)*(0.09+max(0,cos(nx*26+ny*100+ray*3))*ripple);
    const flare=bell((nx-.315)*8)*exp(-ny*13);
    const lift=bell((nx-.4)*2.2)*surface;
    const k=(y*960+x)*4;
    img.data[k]=1+core*9+flare*31+lift*102;
    img.data[k+1]=5+core*89+flare*84+lift*151;
    img.data[k+2]=12+core*123+flare*105+lift*147;
    img.data[k+3]=255;
  }
  c.putImageData(img,0,0);
  return c.canvas;
}

export function oceanAssets() {
  const rng=random(370574);
  const schoolfish=school();
  const dust=Array.from({length:1500},()=>[rng(),rng(),rng(),rng(),rng()]);
  const depths=Array.from({length:64},()=>[] as number[]);
  const particles=new Float32Array(schoolfish.length*8);
  const tint=sheet(288,160);
  const grain=tint.createImageData(288,160);
  for(let i=0;i<grain.data.length;i+=4){
    const n=rng()*255;
    grain.data[i]=grain.data[i+1]=grain.data[i+2]=n;
    grain.data[i+3]=255;
  }
  tint.putImageData(grain,0,0);
  return {schoolfish,dust,depths,particles,tint:tint.canvas,sea:atmosphere(),blur:sheet(480,201)};
}

type World=ReturnType<typeof oceanAssets>;
export function paintOcean(c:Context,f:number,world:World) {
  const {schoolfish,particles,depths,dust,tint,sea,blur}=world;
  const {width:w,height:h,fps}=ocean;
  const time=f/fps;
  const cam=ramp(f,2,108);
  const meet=ramp(f,65,118);
  const breakUp=ramp(f,185,247);
  const follow=ramp(f,95,214);
  const roll=-.365+.14*sin(time*1.36-2.4);
  const yaw=mix(.92,.23,cam)-.7*follow;
  const pitch=.118+.078*sin(1.17*time)+.09*breakUp;
  const cx=mix(994,996,meet)-185*follow-200*breakUp;
  const cy=343+42*sin(.96*time+2.67)-48*breakUp;
  const scale=mix(1440,650,cam)+113*follow+1178*breakUp;
  const syaw=sin(yaw),cyaw=cos(yaw),sp=sin(pitch),cp=cos(pitch);
  const sr=sin(roll),cr=cos(roll);
  const path=2.21*time;
  const tide=tau*f/ocean.frames;
  let eyeX=853,eyeY=367;
  const flash=bell((f-93)/9);
  c.drawImage(sea,-69+36*sin(tide),-7+3*sin(tide*2),w+172,h+44);
  c.globalCompositeOperation="screen";
  for(const [u,v,p,q,r] of dust){
    const phase=u+.028*sin(tide+p*3)+.009*sin(tide*2+v*19);
    const x=(phase-Math.floor(phase))*w;
    const y=(v+.018*Math.cos(tide*2+q*tau))*h;
    const bright=.2+.8*Math.sin(7*p+tide*2+14*q)**2;
    const s=.38+q*q*q*1.74;
    c.globalAlpha=(.08+.29*bright)*p;
    c.fillStyle=r<.12?"#fbae60":"#94efff";
    c.fillRect(x,y,s,s);
  }
  c.globalAlpha=1;
  c.globalCompositeOperation="source-over";
  for(const bin of depths)bin.length=0;
  for(let i=0;i<schoolfish.length;i++){
    const pt=schoolfish[i];
    const {part,u,a,b,seed,r,depth}=pt;
    const form=ramp(f,17+(pt.x+1)*8+28*r,81+17*pt.x+19*r);
    const gone=ramp(f,183+31*depth+10*pt.x,229+21*depth+15*pt.x);
    const scatter=1-form+gone;
    const tail=part===2?1:sat((pt.x+.15)/1.15);
    const beat=path-pt.x*2.12;
    const arc=tail*tail*sin(beat);
    const flex=part===1?u*u:0;
    let x=pt.x-.062*arc*arc+.026*flex*sin(beat);
    let y=pt.y+.286*arc+.12*flex*sin(beat-.54)+(part===2?.73*(x-.922)*cos(beat):0);
    let z=pt.z*(1+.187*flex*sin(beat-.65))+.104*tail*tail*cos(beat*.7);
    const t=seed+4*x+time*1.86;
    const scatterPad=(.0036+.013*(r**5))*(.52+.63*(1-sat(pt.light)));
    y+=scatterPad*sin(t*1.4+4*z);
    z+=scatterPad*cos(t*.82);
    const yr=y*cr-z*sr;
    const zr=y*sr+z*cr;
    const xr=x*cyaw+zr*syaw;
    const newZ=zr*cyaw-x*syaw;
    x=xr*cp+yr*sp;
    y=yr*cp-xr*sp;
    z=newZ;
    const orbit=seed+2.3*pt.x+1.08*time+sin(5*r+pt.x*1.41);
    const swash=seed+.53*time+pt.z*4;
    const flow=(a-.5)*2.98+(1-form)*(.82-.38*time)+gone*1.38;
    const lane=1.4*sin(2.5*flow+time*1.27)+6.28*depth;
    const radius=(.023+pow(r,3)*.395)*(.7+scatter*.44);
    const ry=(.16*sin(3.97*flow+time)+.11*cos(flow*2.5-time*.6))+.085*sin(lane);
    const swarmY=ry+radius*sin(lane)+.08*sin(swash)+.15*cos(2.7*flow+lane*.33+time*1.32);
    const swarmZ=-.26+1.64*(b-.5)+.28*cos(lane)+.31*cos(2.1*flow+time*1.12);
    x+=(flow-x)*(1-form)+.28*sin(orbit)*scatter*(1-scatter);
    y+=(swarmY-y)*(1-form)+.36*cos(orbit)*scatter*(1-scatter);
    z+=(swarmZ-z)*(1-form)+.21*sin(swash)*scatter*(1-scatter);
    const direction=seed+2.6*gone+pt.x;
    x+=gone*(-.45+cos(direction)*(.17+r*.76));
    y+=gone*(.49*sin(direction)+.38*(a-.5)+.11*cos(6*pt.x));
    z+=gone*(.64+cos(swash)*.71);
    const shrink=ramp(f,4+18*a,32+21*b)*(1-ramp(f,218+18*a,251+21*b));
    if(shrink<.022)continue;
    const proj=scale*2.64/max(.6,2.64-z);
    const px=cx+proj*x;
    const py=cy-proj*y;
    if(pt.light===1.6 && pt.z>0){eyeX=px;eyeY=py}
    if(px< -65 || px>w+65 || py < -65 || py>h+65)continue;
    const lambert=sat(-.41*pt.nx+.65*pt.ny+.69*pt.nz);
    const left=sat(.67+.42*pt.nz);
    const ridge=pow(sat(.5+.5*cos(14*pt.x+3*sin(6*pt.x+time*.74)+4.2*pt.z+time*4)),5);
    const spark=pow(max(0,sin(t*2.9+4.1*depth+time*1.5)),62);
    const caustic=pow(.5+.5*sin(20*pt.z+13*pt.y+15*pt.x+sin(time*.8+5*pt.x)+time*3.6),9);
    const glow=(.18+.89*lambert+.36*ridge+.41*caustic)*pt.light*left;
    const heading=.285*scatter*sin(orbit)+.62*scatter*sin(lane+time+.7)+.11*sin(swash)+.09-.41*tail*cos(beat);
    const intensity=(mix(glow,.29+.36*depth,scatter)+spark*(.38+1.2*r))*shrink*sat(.97+.75*z);
    const gold=sat(pt.gold+.91*bell((pt.x+.99-2.52*ramp(f,107,194))/.125)*(.32+.79*pt.light)+
      .62*bell((pt.x+.82-2.43*ramp(f,76,113))/.117)+.46*gone);
    const size=pt.s*proj*(1+.38*scatter+spark*.78)*shrink;
    const j=i*8;
    particles[j]=px;
    particles[j+1]=py;
    particles[j+2]=size;
    particles[j+3]=heading;
    particles[j+4]=intensity;
    particles[j+5]=gold;
    particles[j+6]=z;
    particles[j+7]=spark;
    depths[max(0,min(63,Math.floor((z+1.36)*21)))].push(j);
  }
  const frame=c.getImageData(0,0,w,h);
  const rgba=frame.data;
  for(const bin of depths)for(const j of bin) {
    const px=particles[j],py=particles[j+1],base=particles[j+2];
    const intensity=particles[j+4],gold=particles[j+5],depth=particles[j+6],spark=particles[j+7];
    const bokeh=max(0,depth-.46)*(2.2+4*breakUp);
    const dx=min(49,base*1.6+bokeh);
    const dy=max(.54,base*.34)+bokeh*.92;
    const slope=particles[j+3];
    const cosA=cos(slope),sinA=sin(slope);
    const bw=max(1,dx*abs(cosA)+dy*abs(sinA)),bh=max(1,dx*abs(sinA)+dy*abs(cosA));
    const value=min(1.8,intensity);
    const rr=mix(5+81*value+91*value*value,265*value+36,gold)+59*spark;
    const gg=mix(17+187*value,158*value+17,gold)+61*spark;
    const bb=mix(27+230*value,56*value+8,gold)+46*spark;
    const alpha=min(.99,.49+.72*value)/(1+.53*bokeh);
    const x0=max(0,Math.floor(px-bw)),x1=min(w-1,Math.ceil(px+bw));
    const y0=max(0,Math.floor(py-bh)),y1=min(h-1,Math.ceil(py+bh));
    for(let iy=y0;iy<=y1;iy++) for(let ix=x0;ix<=x1;ix++){
      const a=((ix-px)*cosA+(iy-py)*sinA)/dx;
      const b=((iy-py)*cosA-(ix-px)*sinA)/dy;
      let edge=1-a*a-b*b;
      if(a>.53 && a<1.06 && abs(b)<.76)edge=max(edge,.62-abs(b)*.61);
      if(edge<=0)continue;
      const k=(iy*w+ix)*4;
      const strength=min(1,edge*2.32)*alpha;
      const shade=1.02-.45*b;
      rgba[k]=mix(rgba[k],rr*shade,strength);
      rgba[k+1]=mix(rgba[k+1],gg*shade,strength);
      rgba[k+2]=mix(rgba[k+2],bb*shade,strength);
    }
  }
  c.putImageData(frame,0,0);
  const join=ramp(f,43,84)*(1-ramp(f,170,214));
  const mini=ramp(f,13,78)*(1-ramp(f,177,233));
  const swim=tide*4;
  const leadX=mix(940-313*sin(tide)-139*bell((f-38)/18)+277*bell((f-214)/32),eyeX,join);
  const leadY=mix(398-77*sin(tide*2)+38*sin(tide*4)-96*bell((f-207)/18),eyeY,join);
  const length=mix(169+115*bell((f-224)/27)+82*bell((f-25)/12),12,mini);
  const guideAngle=mix(.096*cos(tide*2)+.044*sin(tide*6),pitch,join);
  c.save();
  const turn=1-2*ramp(f,166,181)+2*ramp(f,218,231);
  c.translate(leadX,leadY);
  c.scale(Math.sign(turn || 1)*max(.135,abs(turn)),1);
  lantern(c,0,0,length,guideAngle,swim);
  c.restore();
  blur.drawImage(c.canvas,0,0,480,201);
  c.save();
  c.globalCompositeOperation="screen";
  c.globalAlpha=.43+.13*flash;
  c.filter="blur(9px)";
  c.drawImage(blur.canvas,0,0,w,h);
  c.restore();
  c.save();
  const shade=c.createRadialGradient(873,314,263,941,386,1111);
  shade.addColorStop(0,"#020b1300");shade.addColorStop(1,"#00040ec0");
  c.fillStyle=shade;c.fillRect(0,0,w,h);
  c.globalAlpha=.036;
  const texture=c.createPattern(tint,"repeat");
  if(texture){c.fillStyle=texture;c.fillRect(0,0,w,h)}
  c.restore();
}

function lantern(c:Context,x:number,y:number,length:number,heading:number,t:number) {
  const sway=sin(12*t);
  const k=length/220;
  c.save();
  c.translate(x,y);c.rotate(heading);c.scale(k,k);
  const halo=c.createRadialGradient(0,0,0,0,0,165);
  halo.addColorStop(0,"#ffa8335e");halo.addColorStop(.35,"#ff750f20");halo.addColorStop(1,"#fc600000");
  c.fillStyle=halo;c.fillRect(-166,-166,332,332);
  const fin=c.createLinearGradient(8,-25,83,51);
  fin.addColorStop(0,"#fff1a3");fin.addColorStop(.38,"#fd9232");fin.addColorStop(1,"#9e410e40");
  const amber=c.createLinearGradient(0,-29,0,30);
  const shades=["#fff9c1","#f6b137","#ec6c0d","#ffb143","#ffe58a","#a33b13","#6b2911"];
  shades.forEach((s,i)=>amber.addColorStop(i/(shades.length-1),s));
  const finTop=-36-9*cos(t*10);
  const side=15*sway;
  c.fillStyle=fin;
  c.beginPath();c.moveTo(-49,-19);c.bezierCurveTo(-28,-24,1,finTop,19,finTop);
  c.quadraticCurveTo(5,-26,50,-14);c.lineTo(25,7);c.closePath();c.fill();
  c.beginPath();c.moveTo(-21,24);c.lineTo(11,43+3*sway);c.lineTo(15,21);c.lineTo(42,31);c.lineTo(34,11);c.closePath();c.fill();
  c.beginPath();c.moveTo(47,-5);c.bezierCurveTo(76,-7,89,-37+side,121,-41+side);
  c.quadraticCurveTo(96,-17+side*.86,97,side*.88);c.quadraticCurveTo(107,26+side,124,41+side);
  c.bezierCurveTo(84,36+side,75,7,48,8);c.closePath();c.fill();
  c.save();c.clip();
  c.strokeStyle="#ffe89866";c.lineWidth=1;
  for(let i=-11;i<12;i++){
    c.beginPath();c.moveTo(59,side*.27);c.lineTo(127,side+5.4*i);c.stroke();
  }
  c.restore();
  c.beginPath();c.moveTo(-106,1);c.bezierCurveTo(-97,-11,-72,-25,-42,-28);
  c.bezierCurveTo(7,-32,30,-7,70,side*.32-5);
  c.lineTo(70,side*.32+6);c.bezierCurveTo(31,9,13,26,-32,29);
  c.bezierCurveTo(-62,30,-89,19,-104,6);c.closePath();c.fillStyle=amber;c.fill();
  c.save();c.clip();
  c.globalCompositeOperation="screen";
  const gleam=c.createLinearGradient(-88,-16,42,19);
  const shine=.31+.24*sin(t*4);
  gleam.addColorStop(0,"#fff1a100");gleam.addColorStop(shine,"#ffe876ac");gleam.addColorStop(shine+.19,"#ffebb411");gleam.addColorStop(1,"#fff1a100");
  c.fillStyle=gleam;c.fillRect(-112,-34,199,68);
  for(let i=0;i<19;i++)for(let j=-5;j<=5;j++){
    const px=-55+i*6.7+(j%2)*3.35;
    const py=j*5.1+sin(.032*px)*2;
    const spec=pow(max(0,sin(.48*i+.55*j+t*4)),12);
    c.strokeStyle=`rgba(255,252,167,${.19+.65*spec})`;c.lineWidth=1.2;
    c.beginPath();c.arc(px,py,3.7,-.87,.87);c.stroke();
  }
  c.restore();
  c.strokeStyle="#ad470c";c.lineWidth=1.7;c.beginPath();c.moveTo(-67,-19);c.quadraticCurveTo(-50,5,-66,18);c.stroke();
  c.beginPath();c.arc(-81,-3,6,0,tau);c.fillStyle="#fff5be";c.fill();
  c.beginPath();c.arc(-82,-3,4.6,0,tau);c.fillStyle="#1d1614";c.fill();
  c.beginPath();c.arc(-83,-5,1.72,0,tau);c.fillStyle="#ffeac8";c.fill();
  c.globalAlpha=.8;
  c.fillStyle=fin;c.beginPath();c.moveTo(-56,3);c.quadraticCurveTo(-28,1,4,23+4*sway);
  c.quadraticCurveTo(-31,27+3*sway,-56,3);c.fill();
  c.restore();
}
