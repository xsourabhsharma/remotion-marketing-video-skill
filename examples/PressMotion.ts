import {type Pen,type Press,stock,milk,orange,carbon,bars,box,disk,ink,line,vinyl,echo,rings,tau,pi,ease,mix,ramp,run,sweep} from "./PressArt";
import {action as at,brief,keys,repeats} from "./PressTime";

const blue="#1464ed";
function shadow(c:Pen,b:number,y:number,color:string){
  c.shadowBlur=b;c.shadowOffsetY=y;c.shadowColor=color;
}
function shade(c:Pen,x:number,y:number,w:number,h:number,r:number){
  c.save();
  shadow(c,52,18,"#130a0523");
  box(c,x,y,w,h,r,"#ffffff");
  shadow(c,6,2,"#05050f18");
  box(c,x,y,w,h,r,"#ffffff");
  c.restore();
}
function mouse(c:Pen,x:number,y:number,scale:number,angle=0){
  if(scale<=0)return;
  c.save();
  c.translate(x,y);c.scale(scale,scale);c.rotate(angle);
  const path=new Path2D("M0 0L5 42L15 32L23 47L30 43L22 29L38 28Z");
  c.lineWidth=5;c.lineJoin="round";c.strokeStyle="#fff";
  shadow(c,7,3,"#13131350");c.stroke(path);
  c.shadowColor="transparent";
  c.fillStyle="#0c0b0f";
  c.fill(path);
  c.restore();
}

function intro(c:Pen,a:Press,t:number){
  c.fillStyle=milk;c.fillRect(0,0,1920,1080);
  const send=ease(t,103,119),open=sweep(t,18,39);
  const z=1+.29*(1-ease(t,33,83))+.05*send;
  if(t>52){
    c.save();
    const w=942*sweep(t,52,88);
    c.translate(960,510);c.rotate(-.065*(1-ease(t,90,120)));
    c.globalAlpha=ramp(t,53,79)*(1-sweep(t,102,117));
    for(let i=-2;i<=2;i++){
      const x=i*(w+32)+((i<0?-1:1)*188*(1-ease(t,55+Math.abs(i)*4,86+Math.abs(i)*5)));
      c.save();c.translate(x,25*Math.sin(t*.05+i*2)+i*43);
      c.rotate(i*.08);
      c.drawImage(i===0?a.covers[1]:i===1?a.covers[3]:a.photo,-w/2,-w/2,w,w);
      c.restore();
    }
    c.restore();
  }
  c.save();c.translate(960,540);c.scale(z,z);
  if(open>0&&send<1){
    c.save();c.scale(.89+.11*open-.14*send,.89+.11*open-.14*send);c.globalAlpha=open*(1-send);
    shade(c,-624,-186,1248,372,54);
    const q=keys.filter(f=>f<=t).length;
    const len=ink(c,brief.slice(0,q),-572,12,55,carbon,500,-.039);
    if(t>35&&t<98)box(c,-572+len+3,-19,3,62,2,blue);
    line(c,"M-568 110h34M-551 93v34",4.2,carbon);
    c.save();c.translate(-482,109);
    line(c,"M-12 11l2 -10 18 -18 9 9 -18 18 -11 1ZM4 -13l9 9",3.3,blue);
    c.restore();
    ink(c,"Design",-447,111,33,blue,500,-.035);

    const s=1-.125*Math.sin(pi*run(t,99,105));
    disk(c,538,106,50*s,q?carbon:"#c7c7c7");
    line(c,"M538 130V83M518 103l20 -21 20 21",5*s,"white");
    c.save();
    c.translate(-561+53*ease(t,21,34),-94);
    c.scale(ramp(t,21,33),ramp(t,21,33));
    c.beginPath();c.roundRect(-59,-59,118,118,20);c.clip();
    c.drawImage(a.photo,-59,-59,118,118);c.restore();
    box(c,-428,-151,297,115,23,"#f1f1ef");
    ink(c,"ECHO.wav",-302,-112,28,carbon,600,-.037);
    bars(c,-300,-72,143,31,41,a.peaks,carbon);
    c.restore();
  }
  const p=ease(t,3,34);
  const r=Math.exp(mix(Math.log(1020),Math.log(48),p))*(1-send);
  const dx=mix(90,-369,p)+80*Math.sin(pi*p);
  const dy=mix(100,-94,p)-160*Math.sin(pi*p);
  if(r>1){
    c.save();
    shadow(c,40-35*p,32-30*p,"#280e0542");
    disk(c,dx,dy,r*.984,carbon);c.restore();
    vinyl(c,a,dx,dy,r,(t-2)*tau/43-.05-(1-p)*.16);
  }
  if(t>13&&t<115){
    const move=ease(t,77,100),leave=sweep(t,34,55);
    const px=mix(dx+12+485*leave,538,move);
    const py=mix(dy+13+312*leave,107,move);
    mouse(c,px,py,(.92-.16*Math.sin(pi*run(t,99,105)))*ramp(t,14,21)*(1-ramp(t,104,110)));
  }
  c.restore();
  if(send>0){
    const w=2020*sweep(t,103,114),h=1100*ease(t,108,120)+4;
    box(c,960-w/2,540-h/2,w,h,4,orange);
    if(h>10)echo(c,65,540-h*.335,1790,h*.67,carbon,run(t,109,120));
  }
}

function paper(c:Pen,a:Press,t:number){
  c.fillStyle=orange;c.fillRect(0,0,1920,1080);
  const p=ease(t,132,173),v=Math.sin(pi*p);
  const width=mix(1920,1160,p)*(1-.11*v);
  const height=mix(1080,1160,p);
  c.save();c.translate(960,540);
  c.rotate(-.115*v);
  if(t<134){
    const stretch=1+.12*Math.sin(pi*run(t,119,134));
    echo(c,-895,-370*stretch,1790,740*stretch,carbon);
    c.restore();return;
  }
  const n=22;
  for(let i=0;i<n;i++){
    const q=ramp(t,134+i*.83,155+i*.83);
    const fold=Math.cos(q*pi),turn=Math.sin(pi*q);
    const x=(i/n-.5)*width,wide=width/n;
    const lifted=1+.21*turn;
    const front=fold<=0;
    c.save();c.translate(x,0);
    const stretch=1-Math.abs(fold);
    const gap=wide*(1-Math.abs(fold))*.945;
    const w=wide-gap;
    const h=height*lifted;
    c.transform(1,-.33*turn,0,1,0,0);
    c.beginPath();c.rect(-.65,-h/2,wide+1.3,h);c.clip();
    box(c,0,-h/2,wide+1,h,0,"#1a191b");
    if(gap>0){
      const g=c.createLinearGradient(0,0,gap,0);
      g.addColorStop(0,"#1d1012");g.addColorStop(.52,"#d3401f");g.addColorStop(.99,"#fc7645");
      box(c,front?w:0,-h/2,gap+2,h,0,g);
      for(let k=1;k<7;k++)box(c,(front?w:0)+gap*k/7,-h/2,1,h,0,"#2a181859");
    }
    c.save();
    c.translate(front?0:gap,0);
    c.scale((w+1.2)/wide,1);
    if(front){
      c.drawImage(a.covers[0],1450*i/n,0,1450/n,1450,-.58,-h/2,wide+1.16,h);
    }else{
      box(c,-1,-h/2,wide+2,h,0,orange);
      echo(c,(65/1920-i/n)*width,-h*.3426,width*(1790/1920),h*.6852,carbon);
    }
    if(stretch>0){
      const g=c.createLinearGradient(0,0,wide,0);
      g.addColorStop(0,front?"#fffdd085":"#11122299");
      g.addColorStop(1,front?"#15020e22":"#11010cd2");
      c.globalAlpha=turn;
      box(c,-.62,-h/2,wide+1.24,h,0,g);
    }
    c.restore();c.restore();
  }
  c.restore();
}

function card(c:Pen,x:number,y:number,side:number,angle:number,plate:HTMLCanvasElement,lift:number){
  if(side<1)return;
  c.save();c.translate(x,y);c.rotate(angle);
  c.scale(side/1000,side/1000);
  if(lift>0){
    c.save();
    shadow(c,lift,lift*.34,"#1206024e");
    c.fillStyle="#241418";c.fillRect(-498,-491,996,996);
    c.restore();
  }
  c.drawImage(plate,-500,-500,1000,1000);
  const gloss=c.createLinearGradient(-500,-500,300,500);
  gloss.addColorStop(0,"#ffffff12");gloss.addColorStop(.5,"#ffffff00");gloss.addColorStop(1,"#1a100412");
  c.fillStyle=gloss;c.fillRect(-500,-500,1000,1000);
  c.restore();
}

function controls(c:Pen,n:number,f:number,t:number){
  const enter=sweep(f,at.select,at.select+17)*(1-ease(f,317,334));
  if(enter<=0)return;
  c.save();
  c.translate(1430,502+(1-enter)*86);c.scale(.85+.15*enter,.85+.15*enter);
  c.globalAlpha=enter;
  shade(c,-235,-148,470,296,38);
  ink(c,"Repeat",-194,-82,38,carbon,600);
  ink(c,String(n),194,-82,39,blue,600,-.04,"right");
  box(c,-187,-12,374,9,6,"#dfdfdf");
  box(c,-187,-12,374*t+.1,9,6,blue);
  for(let i=0;i<24;i++){
    const x=-187+i*374/23;
    box(c,x-1,12,2,i===0||i===23?15:8,1,"#babab9");
  }
  c.save();shadow(c,8,3,"#0004");
  disk(c,-187+374*t,-7,21,blue);c.restore();
  box(c,-194,54,388,66,33,carbon);
  const press=1-.13*Math.sin(pi*run(f,at.play-3,at.play+4));
  c.save();c.translate(0,86);c.scale(press,press);
  c.fillStyle="white";c.fill(new Path2D("M-51 -12L-51 12L-32 0Z"));
  ink(c,"Play",-19,2,29,"white",600,-.025);c.restore();c.restore();
}
function studio(c:Pen,a:Press,f:number){
  const p=ease(f,177,210),q=ease(f,315,352);
  const h=sweep(f,281,305),slide=ease(f,318,357);
  const center=mix(960,715,p)-117*q,cy=540+22*p-10*q;
  const side=mix(1160,748,p)+27*q;
  const n=repeats(f),u=(n-1)/23,tidy=ease(f,289,345);
  const zoom=1+(.21*ease(f,209,246)-.21*ease(f,267,297))+.043*q;
  c.fillStyle=milk;c.fillRect(0,0,1920,1080);
  c.save();c.globalAlpha=1-ramp(f,180,207);c.fillStyle=orange;c.fillRect(0,0,1920,1080);c.restore();
  c.save();
  c.translate(960,540);c.scale(zoom,zoom);c.translate(-960-418*(zoom-1),-540);
  c.save();c.globalAlpha=p*(1-q);
  for(let y=12;y<1080;y+=42)for(let x=6;x<1920;x+=42)disk(c,x,y,1.4,"#d6d6d2");
  c.fillStyle="white";c.fillRect(0,0,1920,95);
  c.fillStyle="#ddddda";c.fillRect(0,94,1920,1.4);
  ink(c,"ChatGPT",42,49,33,carbon,700,-.05);
  ink(c,"Design",186,49,33);
  ink(c,"/",314,49,31,"#bbb");
  ink(c,"Echo",354,49,32,carbon,600);
  line(c,"M449 45l7 7 7 -7",3,carbon);
  box(c,1716,18,163,58,31,carbon);
  ink(c,"Share",1797,48,28,"white",600,-.035,"center");
  line(c,"M1564 35l-11 11 11 11M1554 46h17q15 0 15 15M1645 35l11 11 -11 11M1655 46h-17q-15 0 -15 15",3,carbon);
  c.restore();
  if(slide>0){
    c.save();
    c.translate(center+slide*723,cy);
    shadow(c,33,19,"#17111269");
    disk(c,0,0,side*.48,carbon);
    c.restore();
    vinyl(c,a,center+slide*723,cy,side*.494,slide*2*pi-2*pi);
  }
  for(let i=23;i>0;i--){
    const index=i/23;
    const d=ramp(f,245+i*1.05,264+i*1.03)*(1-tidy);
    if(!d) continue;
    const beat=a.peaks[i*7+14];
    const dx=Math.sin(index*2*pi)*174*d;
    const dy=Math.cos(index*2*pi)*126*d;
    card(c,center+dx+index*43*d,cy+dy,side*(1-.32*index*d+.09*beat*d),d*(-.3+index*2.12),a.covers[i%4],7*d);
  }
  const flit=h*(1-tidy);
  card(c,center,cy,side*(1-.222*u*(1-tidy)),u*(1-tidy)*(-.122+.08*flit),a.covers[0],34*p);
  const select=ramp(f,213,217)*(1-ramp(f,244,252));
  if(select>0){
    c.save();c.globalAlpha=select;
    c.strokeStyle=blue;c.lineWidth=3;c.strokeRect(center-side/2,cy-side/2,side,side);
    for(const m of [-1,1])for(const j of [-1,1]){
      const x=center+side*m/2,y=cy+side*j/2;
      box(c,x-8,y-8,16,16,3,"white");c.stroke();
    }
    c.restore();
  }
  controls(c,n,f,u);
  const a0=ease(f,193,215),b0=ease(f,218,244),c0=ease(f,287,313);
  const pos=mix(mix(mix(1472,989,a0),1243+u*374,b0),1427,c0);
  const posY=mix(mix(mix(943,604,a0),495,b0),589,c0)+34*Math.sin(pi*c0);
  mouse(c,pos,posY,ramp(f,192,199)*(1-ramp(f,317,326))*(1-.2*Math.sin(pi*run(f,212,218))-.13*ramp(f,241,244)*(1-ramp(f,278,282))-.19*Math.sin(pi*run(f,312,318))));
  if(f>337)stylus(c,1321+327+635*(1-ease(f,337,354)),494,.42+.7*(1-ease(f,337,354)),.628);
  c.restore();
}
function metal(c:Pen,x:number,y:number,w:number,h:number,r:number){
  const g=c.createLinearGradient(x,y,x+w,y);
  const vals=["#202123","#676462","#e4e6e8","#faf9f4","#a8a6a4","#23242a","#87888b","#504e4c","#18181b"];
  vals.forEach((v,i)=>g.addColorStop(i/(vals.length-1),v));
  box(c,x,y,w,h,r,g);
}
function stylus(c:Pen,x:number,y:number,angle:number,scale:number){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale);
  c.save();shadow(c,24,20,"#050608ae");
  box(c,-37,-242,77,207,11,"#151318");box(c,-18,-1200,34,1000,15,"#0e0c0a");c.restore();
  metal(c,-18,-1232,36,1000,4);
  box(c,-25,-297,50,77,9,"#26262a");
  for(let i=0;i<15;i++)box(c,-25,-285+i*3,50,1,1,"#9c9590");
  metal(c,-37,-244,74,64,10);
  box(c,-51,-206,102,155,21,"#09090c");
  box(c,-48,-206,96,149,20,"#343334");
  box(c,-44,-204,88,141,18,"#17171c");
  metal(c,41,-166,98,12,5);
  box(c,-19,-74,38,63,5,"#d5d0c7");box(c,-3,-22,6,26,2,"#d3b598");
  box(c,-38,-123,76,78,7,orange);
  box(c,-38,-51,76,10,3,"#9e2d0b");
  for(const m of [-21,21]){
    disk(c,m,-175,10,"#050608");disk(c,m,-176,8,"#ababad");line(c,`M${m-4} -179l8 6`,3,"#111115");
  }
  rings(c,0,-86,18,carbon);
  c.restore();
}
function play(c:Pen,a:Press,f:number){
  const p=ease(f,365,393),zoom=ease(f,397,425);
  const stageX=1321,stageY=552;
  const r=383;
  c.fillStyle=milk;c.fillRect(0,0,1920,1080);
  const z=Math.exp(mix(Math.log(1.043),Math.log(3.55),p)+Math.log(13)*zoom);
  c.save();
  c.translate(960,540);
  c.scale(z,z);
  c.rotate(-.24*p+zoom*.52);
  c.translate(-mix(mix(978,1512,p),stageX,ease(f,391,412)),-mix(mix(540,502,p),stageY,ease(f,391,412)));
  c.save();shadow(c,33,19,"#17111269");disk(c,stageX,stageY,374,carbon);c.restore();
  vinyl(c,a,stageX,stageY,r,(f-354)*tau/40);
  card(c,598,552,775,0,a.covers[0],34);
  stylus(c,stageX+327-66*run(f,360,420),stageY-58+6*Math.sin(run(f,355,366)*pi),.41+.1*run(f,350,420),.55+.078*(1-ramp(f,349,360)));
  c.restore();
}

function needleHole(c:Pen,f:number){
  if(f<410)return;
  const r=1450*ease(f,413,420);
  disk(c,960,540,r,stock);
}
function sculpture(c:Pen,a:Press,f:number){
  c.save();
  c.fillStyle=stock;c.fillRect(0,0,1920,1080);
  const open=sweep(f,420,446),cross=ease(f,436,487)*(1-ease(f,521,541));
  const p=run(f,420,540),drop=sweep(f,478,526);
  const pulse=Math.sin(pi*run(f,473,489));
  c.translate(960,540);c.rotate((1-open)*-1.3+Math.sin(pi*cross)*.48-.16+drop*.16);
  const count=108;
  const spacing=14.85*cross;
  const face=mix(1,.127,cross);
  const scale=(1+.066*drop+.09*pulse);
  c.scale(scale,scale);
  for(let i=count-1;i>=0;i--){
    const x=i/(count-1),h=(i-count/2)*spacing;
    const loc=(Math.floor((f-420)*1.05)+i*2+46)%432;
    const Amp=.105+.895*a.peaks[loc]**2.12;
    const r= (mix(575/(1+3.4*x),24+353*Amp,cross))*(1-.75*(1-open)*Math.sin(pi*x));
    const cx=mix(-130*(1-open),h,cross);
    const cy=Math.sin(14*x+7*p)*(1-cross)*110+35*Math.sin(tau*x+6*p)*(1-drop);
    c.save();c.translate(cx,cy);
    c.rotate((.5-x)*.32*drop+Math.sin(p*8+x*4)*.03*cross);
    c.scale(face,1);
    disk(c,-43*cross,0,r+1,"#221e20");
    if(i%7===0)disk(c,-25*cross,0,r+1,orange);
    vinyl(c,a,0,0,r,i*.21+f*tau/40);
    c.restore();
  }
  c.restore();
  if(f<436)disk(c,960,540,1310*(1-sweep(f,420,436)),stock);
  const label=ramp(f,473,488)*(1-ramp(f,514,531));
  if(label>0){
    c.save();c.globalAlpha=label;
    ink(c,"NOA VALE     /     ECHO",66,69,27,carbon,700,.005,"left",true);
    ink(c,"45 RPM",1854,69,27,carbon,700,.005,"right",true);
    const x=55+1810*run(f,478,536);
    c.fillStyle=orange;c.fillRect(x,122,5,842);
    disk(c,x+2.5,122,10,orange);
    bars(c,63,1004,1794,63,348,a.peaks,carbon);c.restore();
  }
}
function finale(c:Pen,a:Press,f:number){
  c.fillStyle=orange;c.fillRect(0,0,1920,1080);
  const iris=sweep(f,539,559),pull=ease(f,579,627);
  const frames=24;
  const twist=run(f,539,633);
  c.save();
  c.translate(960,540);
  c.rotate(-.16*(1-pull));
  for(let j=frames-1;j>=0;j--){
    const i=j/frames;
    const v=twist*8.7+i*6.1;
    const angle=1.36+v+i*2.28+Math.sin(i*5+twist*6)*.54;
    const radius=(560+115*Math.cos(i*pi*4+twist*7))*iris;
    const y=radius*Math.sin(angle),x=radius*Math.cos(angle)*1.36;
    const l=ramp(f,578+9*(1-i),618+9*(1-i));
    const jx=(j%6-2.5)*339;
    const jy=(Math.floor(j/6)-1.5)*339;
    const size=mix(324+196*Math.sin(i*pi)+75*a.peaks[(j*11+Math.floor(f))%432],339,l);
    const restAngle=1.36+8.7*run(611,539,633)+i*8.38+Math.sin(i*5+run(611,539,633)*6)*.54+pi/2;
    card(c,mix(x,jx,l),mix(y,jy,l),size,(angle+pi/2-Math.round(restAngle/tau)*tau)*(1-l),a.covers[(j+Math.floor(j/6)*2)%4],19*(1-l));
  }
  c.restore();
  const front=sweep(f,611,630),release=ease(f,631,659),scale=1-release;
  if(f<661){
    const radius=(555*(1-iris)+207+171*pull+183*front)*scale;
    c.save();c.translate(960,540);
    if(release>0){
      const cover=1240*ease(f,630,653);
      disk(c,0,0,cover,milk);
    }
    const start=600;
    const spin=f<630?(f-630)*tau/40-.42:mix(-.42,0,sweep(f,630,642));
    if(radius>.3){
      c.save();shadow(c,45,21,"#04030499");disk(c,0,0,radius*.99,carbon);c.restore();
      vinyl(c,a,0,0,radius,spin);
    }
    if(f>start&&f<647){
      c.save();c.globalAlpha=ramp(f,start,616)*(1-ramp(f,630,643));
      c.rotate(-.092*(1-front));const w=199+1491*front;
      box(c,-w*.54,-w*.145,w*1.08,w*.29,0,orange);
      echo(c,-w*.5,-w*.115,w,w*.23,carbon);
      c.restore();
    }
    c.restore();
  }else{c.fillStyle=milk;c.fillRect(0,0,1920,1080)}
  if(f>=652){
    const stop=sweep(f,652,668);
    c.save();c.translate(960,540+(1-stop)*38);c.globalAlpha=stop;
    const titleWidth=ink(c,"ChatGPT",0,-2000,112,carbon,700,-.061);
    const center=-(titleWidth+25+ink(c,"Design",0,-2000,112,carbon,500,-.061))/2;
    ink(c,"ChatGPT",center,-6,112,carbon,700,-.061);
    ink(c,"Design",center+titleWidth+25,-6,112,carbon,500,-.061);
    c.globalAlpha=ramp(f,665,682);
    ink(c,"Independent concept",0,100,32,"#656561",500,-.021,"center");
    c.restore();
  }
}
export {makePress} from "./PressArt";
export function paintPress(c:Pen,a:Press,t:number){
  c.save();
  if(t<120)intro(c,a,t);
  else if(t<175)paper(c,a,t);
  else if(t<354)studio(c,a,t);
  else if(t<420){play(c,a,t);needleHole(c,t)}
  else if(t<540)sculpture(c,a,t);
  else finale(c,a,t);
  c.restore();
}
