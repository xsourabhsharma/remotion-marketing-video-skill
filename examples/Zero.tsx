import {useEffect, useLayoutEffect, useRef, useState} from "react";
import {Audio} from "@remotion/media";
import {Composition, registerRoot, staticFile, useCurrentFrame, useDelayRender} from "remotion";
import {paintZero,prepare} from "./ZeroArt";
import {type Caption, checkCues, frames, rate} from "./ZeroTime";

function ZeroPicture(){
  const canvas=useRef<HTMLCanvasElement>(null);
  const frame=useCurrentFrame();
  const [scene,setScene]=useState<{assets:ReturnType<typeof prepare>,cues:Caption[]}>();
  const {delayRender,continueRender,cancelRender}=useDelayRender();
  const [ticket]=useState(()=>delayRender("Read graph and caption data"));
  useEffect(()=>{
    const abort=new AbortController();
    const load=async()=>{
      const [data,cards]=await Promise.all(["zeros.json","zero-cues.json"].map(async file=>{
        const response=await fetch(staticFile(file),{signal:abort.signal});
        if(!response.ok)throw new Error("Missing "+file);
        return response.json();
      }));
      if(abort.signal.aborted)return;
      checkCues(cards);
      if(cards.length===0)throw new Error("No captions found");
      setScene({assets:prepare(data),cues:cards});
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
    paintZero(c,scene.assets,frame,scene.cues);
  },[scene,frame]);
  return <canvas ref={canvas} width={1920} height={1080}/>;
}
function WhatZeroTellsUs(){
  return <><ZeroPicture/><Audio name="Narration and music" src={staticFile("zero.wav")}/></>;
}
const format={width:1920,height:1080,durationInFrames:frames,fps:rate};
const Root=()=><>
  <Composition id="WhatZeroTellsUs" component={WhatZeroTellsUs} {...format}/>
  <Composition id="ZeroPicture" component={ZeroPicture} {...format}/>
</>;
registerRoot(Root);
