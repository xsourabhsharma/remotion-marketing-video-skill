import {T,clamp,count,soft,mix,surge,cut,fast,stamp,arrange} from "./LightTime";

type Brush=CanvasRenderingContext2D;
const night="#030406",fog="#f6f3e8",hot="#ff5a1e",honey="#ffbe56",ice="#b4d7ff";
const sin=Math.sin,cos=Math.cos,pi=Math.PI;
function type(c:Brush,text:string,x:number,y:number,size:number,color=fog,weight=700,tracking=-.05,align:CanvasTextAlign="left",style:"sans"|"roman"|"mono"="sans"){
  c.fillStyle=color;c.textAlign=align;c.textBaseline="middle";
  c.font=style==="roman"?`italic ${size}px Georgia, "Times New Roman", serif`:
    `${weight} ${size}px ${style==="mono"?'"Courier New",monospace':'Arial,Helvetica,sans-serif'}`;
  c.letterSpacing=`${tracking*size}px`;
  c.fillText(text,x,y);
}
function mono(c:Brush,value:string,x:number,y:number,size=24,fill=fog,anchor:CanvasTextAlign="left"){
  type(c,value,x,y,size,fill,700,.025,anchor,"mono");
}
function atom(c:Brush,x:number,y:number,r:number,color:string){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,T);c.fill();
}
function halo(c:Brush,x:number,y:number,r:number,rgb:string,s=.8){
  c.save();const g=c.createRadialGradient(x,y,0,x,y,r);
  for(const [p,b] of [[0,1],[.04,.66],[.14,.35],[.38,.13],[1,0]]){
    g.addColorStop(p,`rgba(${rgb},${s*b})`);
  }
  c.globalCompositeOperation="lighter";c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
}
function surface(w:number,h:number){
  const canvas=document.createElement("canvas");canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext("2d",{willReadFrequently:true});
  if(!ctx)throw new Error("Canvas required");
  return ctx;
}

function numeral(c:Brush,n:number,x:number,y:number,width:number,height:number,ink:string){
  c.save();c.translate(x,y);c.scale(width/300,height/430);
  c.fillStyle=ink;
  const path=n===5?
    "M25 6H284V91H102L95 159Q123 134 171 134C248 134 294 184 294 271C294 369 244 428 149 428C55 428 6 380 4 298H106C110 332 123 348 152 348C180 348 191 320 191 279C191 239 179 214 149 214C128 214 111 225 106 243H7Z":
    "M150 0C257 0 295 73 295 215C295 357 257 430 150 430C42 430 5 357 5 215C5 73 42 0 150 0ZM150 82C116 82 111 120 111 215C111 311 116 348 150 348C183 348 189 311 189 215C189 120 183 82 150 82Z";
  c.fill(new Path2D(path),"evenodd");
  c.restore();
}

function mark(c:Brush,x:number,y:number,r:number,col:string){
  c.save();c.translate(x,y);
  for(let i=0;i<10;i++){c.rotate(T/20);c.fillStyle=col;c.fillRect(-r,-r*.056,2*r,.112*r)}
  c.restore();
}
function line(c:Brush,x:number,y:number,ex:number,ey:number,width:number,col:string){
  c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.strokeStyle=col;c.lineWidth=width;c.stroke();
}
function vessel(c:Brush,x:number,y:number,r:number,col:string,weight:number,arc=T){
  c.beginPath();c.arc(x,y,r,-pi/2,-pi/2+arc);c.strokeStyle=col;c.lineWidth=weight;c.stroke();
}
function graduations(c:Brush,x:number,y:number,r:number,angle:number,divs:number,fill:string,len=15){
  c.save();c.translate(x,y);c.rotate(angle);c.fillStyle=fill;
  for(let i=0;i<divs;i++){
    const size=(i%10===0?2.4:i%5===0?1.5:.53)*len;
    const w=i%10===0?2.9:1.3;
    c.fillRect(-w*.5,-r-size,w,size);c.rotate(T/divs);
  }
  c.restore();
}

export function lightAssets(){
  let state=3759;
  const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const sky=Array.from({length:1740},()=>[rand()*T,rand(),rand(),rand()]);
  const atlas=surface(25*184,20*130);
  for(let i=0;i<count;i++){
    const x=(i%25)*184,y=Math.floor(i/25)*130;
    atlas.save();atlas.translate(x,y);
    const band=i%10;
    const col=band===9?"#fe4e17":band===4?"#fff9e4":band===0?"#ff9c28":
      i%5===2?"#e1d7b6":i%4===1?"#453b35":"#232327";
    const ink=band===9||band===0||band===4||i%5===2?"#110e0c":fog;
    atlas.fillStyle="#151310";atlas.fillRect(0,0,184,130);
    atlas.fillStyle=col;atlas.fillRect(3,3,178,124);
    const g=atlas.createLinearGradient(6,2,142,130);
    g.addColorStop(0,"#fff9d648");g.addColorStop(.42,"#ffdba709");g.addColorStop(1,"#1908014f");
    atlas.fillStyle=g;atlas.fillRect(3,3,178,124);
    atlas.fillStyle="#fff9";atlas.fillRect(3,3,178,2);
    atlas.fillStyle="#0004";atlas.fillRect(3,125,178,2);
    const num=String(i+1).padStart(3,"0");
    type(atlas,num,90,63,89,ink,700,-.058,"center");
    atlas.globalAlpha=.58;
    mono(atlas,stamp(i+1),13,113,14,ink);
    for(let j=0;j<10;j++)atlas.fillRect(14+6*j,12,2,5+3*(j%5===0?1:0));
    mark(atlas,164,18,8,ink);
    atlas.fillRect(1,63,181,2);
    atlas.restore();
  }
  return {sky,atlas:atlas.canvas};
}
type SetOfLights=ReturnType<typeof lightAssets>;
function stars(c:Brush,a:SetOfLights,t:number,wind:number){
  c.save();c.translate(960,540);c.rotate(t*.0011);
  for(const [theta,dist,depth,light] of a.sky){
    const r=13+1350*((dist+t*.0036)%1)**.84;
    const x=cos(theta)*r,y=sin(theta)*r*.83;
    const v=(.27+light*light*.66)*clamp(r/500);
    c.globalAlpha=v;
    if(wind>.2){
      const reach=wind*(.05+.88*depth)*r*.16;
      line(c,x,y,x-cos(theta)*reach,y-sin(theta)*reach*.83,.3+depth*1.48,light>.93?honey:"#d6d8ed");
    }else{
      const size=.46+depth*depth*1.81;
      c.fillStyle=depth>.9?honey:fog;c.fillRect(x,y,size,size);
    }
  }
  c.restore();
}
function timeWheel(c:Brush,a:SetOfLights,f:number,photo?:HTMLImageElement){
  c.fillStyle=night;c.fillRect(0,0,1920,1080);
  const wind=soft(f,495,549)*(1-soft(f,582,659))+soft(f,737,786)*(1-soft(f,828,907));
  stars(c,a,f-480,wind);
  halo(c,960,540,980,"131,50,12",.48*soft(f,493,578));
  const intro=1-soft(f,504,537);
  if(intro>0){
    c.save();c.globalAlpha=intro;
    const p=fast(f,480,498);
    line(c,0,509,1920*p,509,2,honey);
    halo(c,1920*p,509,200,"255,126,18");
    mono(c,"ONE TILE   /   ONE SECOND",960,821,36,fog,"center");
    c.restore();
  }
  const clock=soft(f,615,682)*(1-soft(f,754,798));
  if(clock>0){
    c.save();c.globalAlpha=clock;
    graduations(c,960,540,494,(f-688)*.001,250,"#efc299be",10);
    graduations(c,960,540,158,-(f-688)*.002,100,honey,8);
    vessel(c,960,540,177,"#69472c",1.6);
    vessel(c,960,540,186,hot,4,cut(f,640,789)*T);
    type(c,stamp(Math.floor(cut(f,524,926)*500)),960,548,97,fog,700,-.07,"center");
    mono(c,"ELAPSED",960,474,21,honey,"center");
    mono(c,"MIN   SEC",960,612,18,fog,"center");
    c.restore();
  }
  const tiles=Array.from({length:count},(_,i)=>arrange(f,i)).sort((one,two)=>one.z-two.z);
  for(const tile of tiles){
    const {id,x,y,w,h,angle,face,slant,turn}=tile;
    if(x < -w-h||x>1920+w+h||y < -w-h||y>1080+w+h)continue;
    const tilt=cos(turn)*face;
    const flip=Math.abs(tilt);
    const j=(id-1)%25,k=Math.floor((id-1)/25);
    const s=soft(f,930,958);
    c.save();c.translate(x,y);c.rotate(angle);
    c.transform(1,slant,0,1,0,0);
    if(flip<.996){
      c.fillStyle="#894220";c.fillRect(-w*.499,-h*flip*.5,w*.998,h*(flip+.053*(1-flip)));
    }
    if(flip>.01){
      c.scale(1,flip);
      if(photo&&turn>pi/2){
        c.drawImage(photo,j*76.8,k*54,76.8,54,-w/2-.38*s,-h/2-.38*s,w+.76*s,h+.76*s);
        c.fillStyle=`rgba(3,6,11,${1-s})`;
        c.fillRect(-w/2,-h/2,w,1.5);
        c.fillRect(-w/2,-h/2,1.5,h);
        if(s<1){c.globalAlpha=(1-s)*.55;mono(c,String(id).padStart(3,"0"),-w*.39,h*.28,w*.19)}
      }else{
        c.drawImage(a.atlas,j*184,k*130,184,130,-w/2,-h/2,w,h);
        if(flip<.97){
          c.globalAlpha=.81*(1-flip);
          c.fillStyle=tilt<0?"#03040a":"#ff9656";
          c.fillRect(-w/2,-h/2,w,h);
        }
      }
    }
    c.restore();
  }
  if(f<498){
    c.save();c.globalAlpha=1-fast(f,488,498);
    c.fillStyle=night;c.fillRect(0,0,1920,1080);
    const p=fast(f,480,491);
    line(c,0,509,p*960,509,3,fog);
    halo(c,p*960,509,208,"255,135,35");
    c.restore();
  }
  if(f>=948&&photo){c.save();c.globalAlpha=soft(f,948,958);full(c,photo);c.restore()}
  const b=soft(f,631,666)*(1-soft(f,746,775));
  if(b>0){
    c.save();c.globalAlpha=b;
    mono(c,"FLIGHT TIME",92,509,25,honey);
    mono(c,"ABOUT",92,545,22);
    mono(c,"500 SECONDS",1828,509,28,fog,"right");
    mono(c,"SUN TO EARTH",1828,545,21,honey,"right");
    c.restore();
  }
}


function full(c:Brush,plate:HTMLImageElement|undefined,s=1,x=960,y=540){
  if(!plate)throw new Error("No source plate");
  c.drawImage(plate,x-960*s,y-540*s,1920*s,1080*s);
}
function eclipse(c:Brush,f:number,plate:HTMLImageElement|undefined){
  const hit=surge(f,34,60),rush=surge(f,79,104);
  const r=498+10*(1-hit)-166*hit;
  full(c,plate,.92+.035*hit+.08*rush,960,540);
  const radius=r+27*(1-hit);
  const x=960-8-8*hit-14*hit*hit;
  const y=543+56*hit;
  atom(c,x,y,radius,night);
  c.save();
  c.globalAlpha=.99-soft(f,49,95)*.99;
  graduations(c,960,540,408,-.09+f*.0045,250,"#fcbe8099",13);
  vessel(c,960,540,391,"#fff1d834",1.5);
  c.restore();
  const light=20+164*hit+462*soft(f,0,47);
  halo(c,1220,105,light,"255,95,8",.94*(1-hit)+.1);
  halo(c,1220,105,light*.25,"255,221,125",.8*(1-hit)+.07);
  c.save();
  const q=fast(f,0,35);
  c.translate(960,540);
  mark(c,0,0,55+36*q,honey);
  if(f<41){
    mono(c,"S U N",0,150,33,fog,"center");
  }
  c.restore();
  if(f>40){
    const v=soft(f,40,50);
    const n=Math.floor(500*cut(f,42,94)**1.5);
    c.save();
    c.globalAlpha=v;
    c.translate(960,540);c.scale(1+rush*2.78,1+rush*2.78);
    atom(c,0,0,153,night);
    type(c,String(n).padStart(3,"0"),0,10,200,fog,700,-.07,"center");
    mono(c,"SECONDS",0,145,27,honey,"center");
    c.restore();
    c.save();
    c.globalCompositeOperation="lighter";
    const wind=cut(f,40,94);
    for(let i=0;i<116;i++){
      const z=((i*41)%117)/117;
      const d=(z+wind) % 1;
      const a=(i*1.61803399)%1*T+wind*z*1.24;
      const distance=344+1690*d*d;
      const g=fast(f,40+i%33,57+i%33);
      c.globalAlpha=g*(1-d)*.92;
      const x=960+cos(a)*distance,y=540+sin(a)*distance;
      c.save();c.translate(x,y);c.rotate(a+T*.25);
      mono(c,String(1+(i*123)%500).padStart(3,"0"),0,0,12+d*114,i%4?fog:honey,"center");c.restore();
    }
    c.restore();
  }
}
function title(c:Brush,f:number,plate:HTMLImageElement|undefined){
  const grow=fast(f,96,113),fade=surge(f,176,199);
  const scale=1.16-.16*grow+.1*cut(f,98,191);
  c.save();
  c.fillStyle=night;c.fillRect(0,0,1920,1080);
  const pale="#fcf1d8";
  const offset=560;
  for(let i=0;i<3;i++){
    const pop=fast(f,96+3*i,107+4*i);
    const h=670+162*(1-pop);
    numeral(c,i===0?5:0,960-820+i*offset,531-h/2+(i-1)*65*(1-grow),520,h,pale);
  }
  c.restore();
  c.save();c.globalCompositeOperation="multiply";
  full(c,plate,scale,948,613);
  c.restore();
  c.save();
  c.globalAlpha=.45;
  c.globalCompositeOperation="screen";
  for(let i=0;i<3;i++){
    const g=fast(f,96+3*i,107+4*i);
    const h=670+162*(1-g);
    numeral(c,i===0?5:0,960-820+i*offset,531-h/2+(i-1)*65*(1-grow),520,h,honey);
  }
  c.restore();
  c.save();
  const k=fast(f,104,140);
  c.translate(960,540);c.rotate(-.098*(1-k)-.048);
  c.shadowColor="#000c";c.shadowBlur=39;c.shadowOffsetY=6;
  c.beginPath();c.rect(-590,-200,1180*k,461);c.clip();
  type(c,"seconds",0,10,294,fog,400,-.074,"center","roman");
  c.restore();
  const p=soft(f,104,134);
  line(c,146,129,146+1628*p,129,1.5,"#ecddc960");
  line(c,146,938,146+1628*p,938,1.5,"#ecddc960");
  c.save();c.globalAlpha=p;
  mono(c,"SUN",146,85,26,honey);
  mono(c,"EARTH",1774,85,26,honey,"right");
  mono(c,"T H E    J O U R N E Y    O F    S U N L I G H T",960,986,27,fog,"center");
  mark(c,960,85,19,fog);
  c.restore();
  if(fade>0){
    c.save();c.globalAlpha=fade*.85;c.fillStyle=hot;
    for(let j=0;j<34;j++){const k=surge(f,172+j*.33,189+j*.33);c.fillRect(0,j*32,1940*k,33)}
    c.restore();
  }
}
function sunFrames(c:Brush,f:number,plate:HTMLImageElement|undefined){
  if(f<288){
    full(c,plate,1.05+.07*cut(f,192,287),960,500);
    const values=soft(f,192,216);
    c.save();
    const g=c.createLinearGradient(0,340,0,1080);
    g.addColorStop(0,"#0d090000");g.addColorStop(.97,"#080606ee");c.fillStyle=g;c.fillRect(0,0,1920,1080);
    c.translate(0,52*(1-values));
    c.globalAlpha=values;
    type(c,"Light leaves",94,721,154,fog,700,-.075);
    type(c,"the Sun.",98,893,179,honey,400,-.057,"left","roman");
    mono(c,"NASA   /   SDO",1814,923,25,fog,"right");
    mono(c,"ULTRAVIOLET TIME-LAPSE",1814,962,22,fog,"right");
    c.restore();
    c.save();const go=soft(f,267,289);
    c.translate(1420,468);c.scale(1+.8*go,1+.8*go);
    graduations(c,0,0,210,.003*f,128,"#fffc",11);
    vessel(c,0,0,202,"#fff9",1.1);
    vessel(c,0,0,196,"#f7f4d9",3,(f-191)/96*T);
    line(c,-28,0,28,0,2,fog);line(c,0,-28,0,28,2,fog);
    c.restore();
  }else if(f<384){
    const open=surge(f,288,320);
    const off=surge(f,376,390);
    const x=mix(960,1745,open)+192*off;
    full(c,plate,.875+.56*open+.23*off,x,541);
    c.save();c.globalAlpha=open;
    graduations(c,x,542,731,f*.002,250,"#fff6ccaa",10);
    c.restore();
    const block=fast(f,292,321);
    c.save();c.translate((1-block)*-920,0);c.globalAlpha=soft(f,298,313);
    mono(c,"LIGHT SPEED   /   IN A VACUUM",96,278,31,honey);
    const numbers="299 792";
    for(let i=0;i<numbers.length;i++){
      const t=fast(f,296+i*2.5,325+i*3);
      c.save();c.beginPath();c.rect(89,400,1120,242);c.clip();
      const final=Number(numbers[i]);
      const x=94+i*127-(i>3?82:0);
      if(i!==3){
        const d=296+3*i;
        const shift=(1-t)*4;
        for(let j=0;j<=5;j++)if(f>=d){
          type(c,String((final+j)%10),x,537+(j-shift)*253,239,fog,700,-.08);
        }
      }
      c.restore();
    }
    type(c,"kilometres per second",105,757,82,fog,400,-.045,"left","roman");
    mono(c,"ROUNDED TO THE NEAREST KM/S",105,864,21,"#c4bcb0");
    c.restore();
  }else{
    full(c,plate,1.055+.102*cut(f,384,480),1038,540);
    const g=c.createLinearGradient(411,0,1350,0);
    g.addColorStop(0,"#070507ba");g.addColorStop(1,"#0a010100");
    c.fillStyle=g;c.fillRect(0,0,1920,1080);
    const v=fast(f,384,407);
    c.save();c.translate(-110*(1-v),0);c.globalAlpha=v;
    mono(c,"AVERAGE DISTANCE   /   SUN TO EARTH",96,210,27,honey);
    type(c,"150",71,498,539,fog,700,-.088);
    type(c,"million km",104,790,151,fog,400,-.062,"left","roman");
    c.restore();
    for(let i=0;i<50;i++){
      const x=109+i*34.6;
      const r=fast(f,387+.94*i,408+.94*i);
      line(c,x,995,x,995-(i%5===0?48:18)*r,2.5,i%5?fog:honey);
    }
    const v2=surge(f,456,480);
    if(v2>0){
      c.save();c.fillStyle=night;
      for(let j=0;j<24;j++)c.fillRect(0,j*45,1931*soft(f,450+j*.48,469+j*.48),46);
      c.restore();
    }
  }
}


function earth(c:Brush,f:number,plate:HTMLImageElement|undefined){
  if(f<1008){
    const r=surge(f,969,1016);
    full(c,plate,1+2.79*r,960+443*r,540+1236*r);
    const alpha=soft(f,958,968)*(1-soft(f,987,1004));
    c.save();c.globalAlpha=alpha;
    mono(c,"EARTH",111,431,30,ice);
    type(c,"08:20",106,540,126,fog,700,-.072);
    mono(c,"APPROX.   /   MIN : SEC",112,654,19,fog);
    c.restore();
  }else if(f<1152){
    full(c,plate,1.12-.11*cut(f,1008,1152),910,545);
    const v=fast(f,1008,1023);
    c.save();c.globalAlpha=v*(1-soft(f,1133,1153));
    halo(c,34,309,362+128*sin((f-1025)*.024),"56,129,255",.68*soft(f,1008,1051));
    const g=c.createLinearGradient(0,398,0,1080);
    g.addColorStop(0,"#00020500");g.addColorStop(1,"#02020be6");
    c.fillStyle=g;c.fillRect(0,0,1920,1080);
    const t=soft(f,1037,1066);
    c.save();c.translate(0,50*(1-t));
    c.globalAlpha*=t;
    type(c,"Eight minutes.",84,724,157,fog,700,-.072);
    type(c,"Twenty seconds.",91,906,165,ice,400,-.052,"left","roman");
    c.restore();
    mono(c,"ISS    /    EARTH ORBIT",1815,926,25,fog,"right");
    mono(c,"TIME-LAPSE",1815,967,24,ice,"right");
    c.restore();
  }else{
    const pull=fast(f,1152,1232);
    const settle=soft(f,1234,1266);
    const x=635+642*(1-pull)-221*settle;
    const s=1.017+1.12*(1-pull)+.27*settle;
    full(c,plate,s,x,540);
    c.save();c.globalAlpha=soft(f,1167,1200)*(1-soft(f,1230,1247));
    const r=485*s+23;
    graduations(c,x,540,r,f*.0025,250,"#a6daffa8",9);
    vessel(c,x,540,r,"#aac8eb73",1.6);
    mono(c,"MEAN TRAVEL TIME",1336,442,25,ice);
    type(c,"08:20",1327,566,180,fog,700,-.069);
    mono(c,"SUNLIGHT",1327,700,26,ice);
    c.restore();
    const q=soft(f,1241,1261);
    c.save();
    const g=c.createLinearGradient(728,0,1200,0);
    g.addColorStop(0,"#0000");g.addColorStop(1,"#000e");
    c.fillStyle=g;c.globalAlpha=q;c.fillRect(0,0,1920,1080);
    c.translate(-17*(1-q),0);
    type(c,"We see",1037,362,164,fog,700,-.075);
    type(c,"the Sun",1037,512,164,fog,700,-.075);
    const s2=fast(f,1252,1279);
    c.globalAlpha*=s2;
    type(c,"as it was.",1033,693+18*(1-s2),191,ice,400,-.061,"left","roman");
    c.restore();
    c.save();c.globalAlpha=soft(f,1323,1345);c.fillStyle=night;c.fillRect(0,0,1920,1080);c.restore();
  }
}
function credits(c:Brush,f:number){
  c.save();c.globalAlpha=soft(f,1344,1356)*(1-soft(f,1419,1439));
  c.save();c.translate(960,314);c.rotate(f*.0018);mark(c,0,0,51,honey);c.restore();
  type(c,"500 seconds",960,482,103,fog,400,-.041,"center","roman");
  mono(c,"SUN     NASA / SDO      +      EARTH     NASA / SVS",960,656,28,fog,"center");
  mono(c,"DAWN     INTERNATIONAL SPACE STATION",960,713,28,ice,"center");
  mono(c,"SOLAR TIME-LAPSES IN FALSE COLOUR",960,816,22,"#aeaeb5","center");
  c.restore();
}
export function paintLight(c:Brush,a:SetOfLights,f:number,photo?:HTMLImageElement){
  c.save();c.fillStyle=night;c.fillRect(0,0,1920,1080);
  if(f<96)eclipse(c,f,photo);
  else if(f<192)title(c,f,photo);
  else if(f<480)sunFrames(c,f,photo);
  else if(f<960)timeWheel(c,a,f,photo);
  else if(f<1344)earth(c,f,photo);
  else credits(c,f);
  c.restore();
}
