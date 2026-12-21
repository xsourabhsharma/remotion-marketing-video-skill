import {useEffect, useLayoutEffect, useRef, useState} from "react";
import {Audio} from "@remotion/media";
import {Composition, registerRoot, staticFile, useCurrentFrame, useDelayRender} from "remotion";
import {paint,setup} from "./MusicBoxArt";
import {rate} from "./ZeroTime";

function MusicBoxPicture(){
  const canvas=useRef<HTMLCanvasElement>(null);
  const frame=useCurrentFrame();
  const [scene,setScene]=useState<ReturnType<typeof setup>>();
  const {delayRender,continueRender,cancelRender}=useDelayRender();
  const [ticket]=useState(()=>delayRender("Load the instrument and curve"));
  useEffect(()=>{
    const abort=new AbortController();
    const load=async()=>{
      const [data,heights]=await Promise.all(["zeros.json","music-heights.json"].map(async file=>{
        const response=await fetch(staticFile(file),{signal:abort.signal});
        if(!response.ok)throw new Error("Missing "+file);
        return response.json();
      }));
      if(abort.signal.aborted)return;
      setScene(setup(data,heights));
      continueRender(ticket);
    };
    load().catch((error:unknown)=>{
      if(!abort.signal.aborted)cancelRender(error instanceof Error ? error:new Error(String(error)));
    });
    return ()=>abort.abort();
  },[ticket,continueRender,cancelRender]);
  useLayoutEffect(()=>{
    if(!scene)return;
    const c=canvas.current?.getContext("2d",{willReadFrequently:true});
    if(!c)throw new Error("No video canvas");
    paint(c,scene,frame);
  },[scene,frame]);
  return <canvas ref={canvas} width={1920} height={1080}/>;
}
function MusicBox(){
  return <><MusicBoxPicture/><Audio name="Seven notes" src={staticFile("box.wav")}/></>;
}
const format={width:1920,height:1080,durationInFrames:1080,fps:rate};
const Root=()=><>
  <Composition id="MusicBox" component={MusicBox} {...format}/>
  <Composition id="MusicBoxPicture" component={MusicBoxPicture} {...format}/>
</>;
registerRoot(Root);
