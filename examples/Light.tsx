import {useLayoutEffect, useRef} from "react";
import {Audio} from "@remotion/media";
import {registerRoot, Composition, staticFile, useCurrentFrame, useDelayRender} from "remotion";
import {paintLight, lightAssets} from "./LightArt";
import {hasPlate, fps, duration} from "./LightTime";

function Picture(){
  const f=useCurrentFrame();
  const canvas=useRef<HTMLCanvasElement>(null);
  const model=useRef<ReturnType<typeof lightAssets>|null>(null);
  const {delayRender,continueRender,cancelRender}=useDelayRender();
  useLayoutEffect(()=>{
    const c=canvas.current?.getContext("2d",{willReadFrequently:true});
    if(!c)throw new Error("Canvas unavailable");
    const a=model.current??(model.current=lightAssets());
    if(!hasPlate(f)){
      paintLight(c,a,f);return;
    }
    const path="light/"+String(f).padStart(4,"0")+".jpg";
    const h=delayRender("Read source image "+path);
    const image=new Image();
    let valid=true;
    image.src=staticFile(path);
    image.decode().then(()=>{
      if(!valid)return;
      paintLight(c,a,f,image);
      valid=false;
      continueRender(h);
    }).catch((error:unknown)=>{
      if(valid)cancelRender(new Error("Cannot draw "+path+". Check light-media.mjs output. "+String(error)));
    });
    return ()=>{if(valid){valid=false;continueRender(h)}};
  },[f,delayRender,continueRender,cancelRender]);
  return <canvas ref={canvas} width={1920} height={1080}/>;
}
function Light(){
  return <><Picture/><Audio src={staticFile("light.wav")} name="Light in transit"/></>;
}
const format={width:1920,height:1080,fps,durationInFrames:duration};
const Root=()=><>
  <Composition id="LightTransit" component={Light} {...format}/>
  <Composition id="LightPicture" component={Picture} {...format}/>
</>;
registerRoot(Root);
