import {useEffect, useLayoutEffect, useRef, useState} from "react";
import {Audio} from "@remotion/media";
import {Composition, registerRoot, staticFile, useCurrentFrame, useDelayRender} from "remotion";
import {type Press} from "./PressArt";
import {makePress, paintPress} from "./PressMotion";
import {duration, fps} from "./PressTime";

function EchoPicture(){
  const canvas=useRef<HTMLCanvasElement>(null);
  const frame=useCurrentFrame();
  const [assets,setAssets]=useState<Press>();
  const {delayRender,continueRender,cancelRender}=useDelayRender();
  const [ticket]=useState(()=>delayRender("Load the portrait and amplitude data"));
  useEffect(()=>{
    const abort=new AbortController();
    const image=new Image();
    image.src=staticFile("echo.png");
    const load=async()=>{
      const response=await fetch(staticFile("echo.json"),{signal:abort.signal});
      if(!response.ok) throw new Error("Missing echo.json. Run press-sound.mjs first.");
      const peaks:unknown=await response.json();
      if(!Array.isArray(peaks)||peaks.length!==432)throw new Error("Expected 432 music peaks");
      await image.decode();
      if(!abort.signal.aborted){
        setAssets(makePress(image,peaks));
        continueRender(ticket);
      }
    };
    load().catch((error:unknown)=>{
      if(!abort.signal.aborted)cancelRender(error instanceof Error ? error:new Error(String(error)));
    });
    return ()=>abort.abort();
  },[ticket,continueRender,cancelRender]);
  useLayoutEffect(()=>{
    if(!assets)return;
    const c=canvas.current?.getContext("2d",{willReadFrequently:true});
    if(!c)throw new Error("Missing canvas context");
    paintPress(c,assets,frame);
  },[assets,frame]);
  return <canvas ref={canvas} width={1920} height={1080}/>;
}

function Echo(){
  return <><EchoPicture/><Audio name="Echo" src={staticFile("echo.wav")}/></>;
}
const format={width:1920,height:1080,durationInFrames:duration,fps};
const Root=()=><>
  <Composition id="Echo" component={Echo} {...format}/>
  <Composition id="EchoPicture" component={EchoPicture} {...format}/>
</>;
registerRoot(Root);
