export const shots=[
  [0,"First light"],[96,"500 seconds"],[192,"The source"],[288,"Speed in a vacuum"],
  [384,"The distance"],[480,"One second per tile"],[576,"Through the clock"],
  [768,"Time in flight"],[960,"Arrival"],[1008,"Dawn"],[1152,"Looking back"],[1344,"Credits"]
] as const;
export const count=500;
export const duration=1440;
export const fps=30;
export const hasPlate=(f:number)=>f<480||(f>=828&&f<1344);
export const T=2*Math.PI;
export const clamp=(x:number)=>Math.min(1,Math.max(0,x));
export const mix=(x:number,y:number,t:number)=>x+t*(y-x);
export function cut(f:number,a:number,b:number){return clamp((f-a)/(b-a))}
export function soft(f:number,a:number,b:number){
  const v=cut(f,a,b);return v*v*(3-2*v);
}
export function fast(f:number,a:number,b:number){return 1-(1-cut(f,a,b))**4}
export function surge(f:number,a:number,b:number){
  const t=cut(f,a,b);return t**3/(t**3+(1-t)**3);
}
export function stamp(n:number){
  return [Math.floor(n/60),Math.floor(n%60)].map(x=>String(x).padStart(2,"0")).join(":");
}
export type Tile={id:number;x:number;y:number;z:number;w:number;h:number;angle:number;slant:number;turn:number;face:number};
export function arrange(f:number,i:number):Tile{
  const u=i/499;
  const j=i%25,k=Math.floor(i/25);
  const row=i%10,cycle=Math.floor(i/10);
  const side=i%5;
  const spread=soft(f,492+u*14,543+19*u);
  const rush=soft(f,553,631);
  const align=soft(f,608+9*Math.sin(13*u),686+8*u);
  const clock=soft(f,665,722);
  const twist=soft(f,751+22*u,833+17*u);
  const flat=surge(f,819+u*46,908+u*36);
  const flip=soft(f,855+1.2*j+1.05*k,894+1.2*j+1.05*k);
  const ringAngle=(cycle/50+row*.007)*T-(f-552)*.018+row*.13;
  const yaw=.08*(f-540)+.6*Math.sin(f*.058);
  const radius=(242+28*row)*(1.03+.12*Math.cos(yaw+ringAngle*2));
  const dep=(cycle*29-600+384*rush+row*22);
  const orbit=(ringAngle+yaw*.4+cycle*.185);
  const spiralR=radius*(.92+.07*Math.sin(6*orbit));
  const screenZ=dep-180;
  const gamma=-.5+Math.sin((f-577)*.024)*.18;
  const ux=spiralR*Math.cos(orbit);
  const uz=screenZ;
  const uy=spiralR*Math.sin(orbit);
  let x=mix(494*i-(f-491)*2,ux*Math.cos(gamma)+uz*Math.sin(gamma),spread);
  let y=mix(-31,uy,spread);
  let z=mix(-i*13,uz*Math.cos(gamma)-ux*Math.sin(gamma),spread);
  let angle=mix(0,orbit+T*.25,spread);
  let w=mix(460,93,spread),h=mix(319,62,spread);
  let slant=.17*Math.sin(orbit*3)*spread;
  let face=1-.22*spread*(1-Math.cos(orbit*2));
  const band=side;
  const arm=Math.floor(i/5);
  const a=arm/100*T-T/4+(4-band)*.007+(.74-.14*band)*(1-clock)*4+(f-721)*.00105;
  const r=224+band*63;
  x=mix(x,Math.cos(a)*r,align);
  y=mix(y,Math.sin(a)*r,align);
  z=mix(z,0,align);
  const dial=a+T*(cycle%2);
  angle=mix(angle,dial,align);
  w=mix(w,59,align);
  h=mix(h,(r*T/100)-1.7,align);
  face=mix(face,1,align);
  slant*=1-align;
  const phase=(f-749)*.038;
  const beta=(arm/100)*T+phase;
  const omega=beta*3+.067*(f-760);
  const local=(side-2)*82;
  const off=local*Math.cos(omega);
  const d=local*Math.sin(omega);
  const hx=Math.sin(beta)*(723+off)+71*Math.sin(3*beta+phase);
  const hy=Math.sin(2*beta)*(301+off)+118*Math.cos(beta+phase*.17);
  const hz=391*Math.cos(beta)+d;
  x=mix(x,hx,twist);y=mix(y,hy,twist);z=mix(z,hz,twist);
  const rot=beta+.63*Math.sin(2*beta);
  angle=mix(angle,rot,twist);
  face=mix(face,Math.cos(omega),twist);
  slant=mix(slant,.28*Math.sin(omega),twist);
  w=mix(w,88,twist);h=mix(h,69,twist);
  x=mix(x,(j-12)*76.8,flat);y=mix(y,(k-9.5)*54,flat);z=mix(z,0,flat);
  const settle=angle-T*(arm>58?2:1);
  angle=settle*(1-flat);
  w=mix(w,76.8,flat);h=mix(h,54,flat);
  face=mix(face,1,flat);
  slant*=1-flat;
  const perspective=1450/Math.max(192,1450-z);
  const turn=flip*Math.PI;
  return {id:i+1,x:960+x*perspective,y:540+y*perspective,z,w:w*perspective,h:h*perspective,
    angle,face,slant,turn};
}
