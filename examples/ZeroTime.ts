export const chapters = [
  [0, "A small number"], [8, "The primes"], [16, "What is a zero?"], [24, "Seven chimes"],
  [32, "The Riemann hypothesis"], [40, "One curve"], [48, "A rational point"],
  [56, "Rank"], [64, "A five-hour clock"], [72, "The L-function"], [80, "Counting factors"],
  [88, "The December preprint"], [96, "Two questions"]
] as const;
export const frames = 3120;
export const rate = 30;
export type Source = {heights:number[];samples:[number,number,number][]};
export type Caption = {from:number;to:number;text:string};

export const isPrime=(n:number)=>{
  if(n<2||!Number.isInteger(n))return false;
  for(let k=2;k*k<=n;k++)if(n%k===0)return false;
  return true;
};

export function sampleAt(points:Source["samples"],t:number):[number,number]{
  if(!Number.isFinite(t)||t<0||t>44||points.length<2)throw new RangeError("Outside the plotted interval");
  let lo=0,hi=points.length-1;
  while(hi-lo>1){
    const m=(lo+hi)>>1;
    if(points[m][0]<=t)lo=m;else hi=m;
  }
  const [a,x,y]=points[lo],[b,u,v]=points[hi];
  const q=(t-a)/(b-a);
  return [x+(u-x)*q,y+(v-y)*q];
}
export function verifySource(data:Source){
  if(data.heights.length!==7||data.samples.length!==1768||
    data.samples.some((r,i)=>r.length!==3||r.some(n=>!Number.isFinite(n))||(i>0&&r[0]<=data.samples[i-1][0]))||
    data.samples[0][0]!==0||data.samples.at(-1)?.[0]!==44)throw new Error("Run zero-data.py to sample the zeta curve");
  for(const [i,t] of data.heights.entries()){
    if(!Number.isFinite(t)||t<=0||(i&&t<=data.heights[i-1])||Math.hypot(...sampleAt(data.samples,t))>0.000003)
      throw new Error("Check the labeled zeta height "+t);
  }
}
export function checkCues(cues:Caption[]){
  let end=0;
  for(const {from,to,text} of cues){
    if(!Number.isInteger(from)||!Number.isInteger(to)||from<end||to<=from||to>frames||!text.trim())
      throw new Error("Invalid caption at "+from);
    end=to;
  }
}
export const points = [[-1,0],[-1,-1],[0,0],[0,-1],[1,0],[.25,-.375]] as const;
export const clockPairs = [[0,0],[0,4],[1,0],[1,4],[2,2],[4,0],[4,4]] as const;
export const impulse = (i:number)=>24+i;
export const PI=Math.PI,T=2*PI,cos=Math.cos,sin=Math.sin;
export const clip=(t:number)=>Math.min(1,Math.max(0,t));
export const blend=(a:number,b:number,t:number)=>a+(b-a)*t;
export const progress=(t:number,a:number,b:number)=>clip((t-a)/(b-a));
export function move(t:number,a:number,b:number){
  const p=progress(t,a,b);return p**3/(p**3+(1-p)**3);
}
export function soft(t:number,a:number,b:number){
  const p=progress(t,a,b);return p*p*(3-2*p);
}
export function open(t:number,a:number,b:number){return 1-(1-progress(t,a,b))**3}
export function train(heights:number[],sec:number){
  if(sec<24)return heights[0]*progress(sec,20,24);
  for(let i=1;i<heights.length;i++){
    const tick=impulse(i);
    if(sec<=tick)return blend(heights[i-1],heights[i],soft(sec,tick-.75,tick));
  }
  return heights[heights.length-1];
}
