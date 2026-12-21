export type Pen = CanvasRenderingContext2D;
export const orange="#ff4419", carbon="#141416", stock="#f6f2e6", milk="#fbfaf7";
export const pi=Math.PI, tau=2*pi;
export const saturate=(x:number)=>Math.max(0,Math.min(1,x));
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
export const run=(f:number,a:number,b:number)=>saturate((f-a)/(b-a));
export function ramp(f:number,a:number,b:number){
  const p=run(f,a,b);
  return p*p*(3-2*p);
}
export function ease(f:number,a:number,b:number){
  const p=run(f,a,b);
  return p**3/(p**3+(1-p)**3);
}
export function sweep(f:number,a:number,b:number){
  return 1-(1-run(f,a,b))**4;
}
export function seeded(s:number){
  return () => ((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
}
export function layer(w:number,h=w){
  const el=document.createElement("canvas");
  el.width=w;
  el.height=h;
  const c=el.getContext("2d",{willReadFrequently:true});
  if(!c) throw new Error("Canvas 2D unavailable");
  return c;
}
export function disk(c:Pen,x:number,y:number,r:number,fill:string|CanvasGradient){
  c.fillStyle=fill;
  c.beginPath();
  c.arc(x,y,r,0,tau);
  c.fill();
}
export function box(c:Pen,x:number,y:number,w:number,h:number,r:number,fill:string|CanvasGradient){
  c.fillStyle=fill;
  c.beginPath();
  c.roundRect(x,y,w,h,r);
  c.fill();
}
export function ink(c:Pen,str:string,x:number,y:number,size:number,color=carbon,bold=500,track=-0.03,align:CanvasTextAlign="left",mono=false){
  c.fillStyle=color;
  c.font=`${bold} ${size}px ${mono?'"Courier New",monospace':'Arial,Helvetica,sans-serif'}`;
  c.letterSpacing=`${track*size}px`;
  c.textAlign=align;
  c.textBaseline="middle";
  c.fillText(str,x,y);
  return c.measureText(str).width;
}
export function line(c:Pen,path:string,w:number,col:string){
  c.strokeStyle=col;
  c.lineWidth=w;
  c.lineCap="round";
  c.lineJoin="round";
  c.stroke(new Path2D(path));
}

const glyphs=[
  "M0 0H200V67H82V88H186V150H82V173H200V240H0Z",
  "M217 87H133C130 72 123 63 110 63C92 63 86 81 86 120C86 159 92 177 110 177C123 177 130 167 133 150H217C214 208 174 243 110 243C40 243 1 201 1 120C1 39 40 -3 110 -3C174 -3 214 32 217 87Z",
  "M0 0H83V83H129V0H212V240H129V153H83V240H0Z",
  "M110 -3C184 -3 220 43 220 120C220 197 184 243 110 243C36 243 0 197 0 120C0 43 36 -3 110 -3ZM110 61C92 61 87 81 87 120C87 159 92 179 110 179C128 179 133 159 133 120C133 81 128 61 110 61Z"
];
export function echo(c:Pen,x:number,y:number,w:number,h:number,color:string,phase=1){
  c.save();
  c.translate(x,y);
  c.scale(w/873,h/240);
  c.fillStyle=color;
  for(const [i,left] of [0,208,432,653].entries()){
    const p=sweep(phase,i*.13,i*.13+.61);
    if(!p)continue;
    c.save();
    c.translate(left,240*(1-p));
    c.scale(1,p);
    c.fill(new Path2D(glyphs[i]),"evenodd");
    c.restore();
  }
  c.restore();
}
export function rosette(c:Pen,x:number,y:number,r:number,col:string,n=12){
  c.save();
  c.translate(x,y);
  for(let i=0;i<n;i++){
    c.rotate(pi/n);
    box(c,-r,-r*.071,2*r,.142*r,.071*r,col);
  }
  c.restore();
}
export function rings(c:Pen,x:number,y:number,r:number,col:string){
  c.save();
  c.translate(x,y);
  c.rotate(-.54);
  c.strokeStyle=col;
  c.lineWidth=r*.075;
  c.beginPath();
  for(let i=-3;i<=3;i++){
    c.moveTo(i*r*.19,r);
    c.ellipse(i*r*.19,0,r*.37,r,0,pi/2,5*pi/2);
  }
  c.stroke();
  c.restore();
}
export function bars(c:Pen,x:number,y:number,w:number,h:number,count:number,peaks:readonly number[],col:string){
  const step=w/count;
  for(let i=0;i<count;i++){
    const n=Math.floor(i*(peaks.length-1)/count);
    const hh=h*(.085+.915*peaks[n]);
    box(c,x+i*step,y-hh/2,step*.66,hh,step*.2,col);
  }
}
function grain(n:number,seed:number){
  const random=seeded(seed);
  const c=layer(n),im=c.createImageData(n,n);
  for(let i=0;i<im.data.length;i+=4){
    const b=random()>.5?255:0;
    im.data[i]=im.data[i+1]=im.data[i+2]=b;
    im.data[i+3]=random()*24;
  }
  c.putImageData(im,0,0);
  return c.canvas;
}

function design(photo:HTMLImageElement,peaks:readonly number[],texture:HTMLCanvasElement,mode:number){
  const c=layer(1450);
  const ground=[carbon,orange,stock,carbon][mode];
  const paint=[orange,carbon,carbon,stock][mode];
  c.fillStyle=ground;c.fillRect(0,0,1450,1450);
  if(mode===0||mode===2){
    c.drawImage(photo,0,0,1450,1450);
    c.fillStyle=mode===0?"#0f0d2b16":"#ff4719";
    c.globalCompositeOperation="multiply";
    c.fillRect(0,0,1450,1450);
    c.globalCompositeOperation="source-over";
    echo(c,34,888,1382,413,paint);
    if(mode===0){
      c.save();
      c.translate(128,146);
      c.rotate(-.23);
      disk(c,0,0,97,orange);
      rings(c,0,0,50,carbon);
      c.restore();
    }
  }else if(mode===1){
    for(let j=0;j<4;j++){
      echo(c,32,38+322*j,1386,302,j===3?stock:paint);
    }
  }else{
    for(let j=0;j<31;j++){
      c.save();
      c.translate(725,654);
      c.rotate(j*.1);
      const rr=620-j*17;
      c.strokeStyle=j%3===0?stock:orange;
      c.lineWidth=12;
      c.strokeRect(-rr,-rr,2*rr,2*rr);
      c.restore();
    }
    disk(c,725,654,162,carbon);
    echo(c,582,616,286,76,stock);
  }
  const col=mode===2?stock:mode===0?orange:paint;
  box(c,38,1332,1374,3,0,col);
  ink(c,"NOA VALE",40,1382,54,col,700,-.045);
  ink(c,"A1   /   CLUB MIX",460,1382,28,col,700,.005,"left",true);
  bars(c,818,1381,312,51,55,peaks,col);
  ink(c,"NEAR   012",1409,1382,30,col,700,.005,"right",true);
  c.globalAlpha=.58;
  c.drawImage(texture,0,0,1450,1450);
  c.globalAlpha=1;
  const g=c.createLinearGradient(0,0,33,0);
  [[0,"#0006"],[.12,"#fff2"],[.35,"#0001"],[1,"#0000"]].forEach(([p,v])=>g.addColorStop(+p,String(v)));
  c.fillStyle=g;
  c.fillRect(0,0,33,1450);
  return c.canvas;
}

function pressing(texture:HTMLCanvasElement){
  const c=layer(2100),r=1048;
  const random=seeded(1208);
  c.translate(1050,1050);
  disk(c,0,0,r,"#0a090c");
  disk(c,0,0,r-4,"#424040");
  disk(c,0,0,r-7,"#171617");
  const light=c.createConicGradient(-.52,0,0);
  const values:[number,string][]=[[0,"#0d0d0e"],[.043,"#19191c"],[.09,"#41434a"],[.114,"#626269"],[.131,"#393942"],[.145,"#41424a"],[.183,"#1b1a1d"],[.247,"#101012"],[.316,"#18171b"],[.386,"#242427"],[.411,"#15151a"],[.453,"#0c0b0e"],[.5,"#0d0d0e"],[.55,"#2e2d32"],[.592,"#66676c"],[.608,"#484a4f"],[.637,"#25252b"],[.701,"#121113"],[.8,"#0d0c10"],[.881,"#28252a"],[.915,"#201f24"],[.96,"#0a090d"],[1,"#0d0d0e"]];
  for(const [p,v] of values) light.addColorStop(p,v);
  disk(c,0,0,r-10,light);
  for(let j=376;j<1048;j+=2.9){
    c.lineWidth=.68+random()*1.35;
    c.strokeStyle=j%126<5?"#000000aa":random()<.45?"#e4ebf845":"#0000009a";
    c.beginPath();
    c.arc(0,0,j,0,tau);
    c.stroke();
  }
  const print=c.canvas;
  const l=layer(2100);
  l.translate(1050,1050);
  disk(l,0,0,365,"#121115");
  disk(l,0,0,353,"#464543");
  disk(l,0,0,349,orange);
  echo(l,-223,-195,446,123,carbon);
  rings(l,-240,0,47,carbon);
  ink(l,"A1",225,0,60,carbon,700,-.06,"center");
  ink(l,"NOA VALE",0,100,45,carbon,700,-.044,"center");
  ink(l,"CLUB MIX    /    45 RPM",0,151,19,carbon,700,.055,"center",true);
  ink(l,"NEAR RECORDS",0,226,17,carbon,700,.08,"center",true);
  l.save();
  l.beginPath();l.arc(0,0,350,0,tau);l.clip();
  l.globalAlpha=.84;
  l.drawImage(texture,-350,-350,700,700);
  l.restore();
  l.strokeStyle="#190d0a79";l.lineWidth=3;l.beginPath();l.arc(0,0,306,0,tau);l.stroke();
  l.strokeStyle="#ffb780a5";l.beginPath();l.arc(0,2,309,.08,3.06);l.stroke();
  disk(l,0,0,29,"#93240d");
  disk(l,0,-1,25,"#130e0c");
  disk(l,0,1,20,stock);
  l.lineWidth=1.3;
  for(let i=0;i<192;i++){
    const r0=382+random()*632;
    const a=tau*random();
    l.strokeStyle=random()<.55?"#ffefe830":"#06040748";
    l.beginPath();l.arc(0,0,r0,a,a+random()*.18);l.stroke();
  }
  return {print, label:l.canvas};
}
export function makePress(photo:HTMLImageElement,peaks:readonly number[]){
  if(!photo.naturalWidth || !peaks.length || !peaks.every(n=>Number.isFinite(n)&&n>=0&&n<=1))throw new Error("Prepare cover art and peaks first");
  const texture=grain(982,12);
  const covers=[0,1,2,3].map(i=>design(photo,peaks,texture,i));
  return {peaks,photo,covers,texture,...pressing(texture)};
}
export type Press=ReturnType<typeof makePress>;
export function vinyl(c:Pen,a:Press,x:number,y:number,r:number,angle:number){
  c.save();c.translate(x,y);
  c.drawImage(a.print,-r,-r,2*r,2*r);
  c.rotate(angle);
  c.drawImage(a.label,-r,-r,2*r,2*r);
  c.restore();
}
