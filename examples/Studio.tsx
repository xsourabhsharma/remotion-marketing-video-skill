import {Audio} from "@remotion/media";
import {Composition, registerRoot, staticFile} from "remotion";
import {Offset} from "./Offset";
import {PauseCut} from "./PauseCut";
import {Umbra} from "./Umbra";
import {Reply} from "./Reply";

const Title = () => (
  <>
    <Umbra />
    <Audio name="Eclipse score" src={staticFile("studies/umbra.wav")} />
  </>
);
const Poster = () => (
  <>
    <Offset />
    <Audio name="Printing beat" src={staticFile("studies/offset.wav")} />
  </>
);
const Demo = () => (
  <>
    <PauseCut />
    <Audio name="Edit cues" src={staticFile("studies/pausecut.wav")} />
  </>
);

const Harbor = () => (
  <>
    <Reply />
    <Audio name="Harbor signal" src={staticFile("studies/reply.wav")} />
  </>
);

export const Studies = () => (
  <>
    <Composition id="Reply" component={Harbor} width={1920} height={1080} fps={24} durationInFrames={336} />
    <Composition id="Umbra" component={Title} width={1920} height={1080} fps={24} durationInFrames={216} />
    <Composition id="Offset" component={Poster} width={1080} height={1080} fps={30} durationInFrames={240} />
    <Composition id="Pausecut" component={Demo} width={1080} height={1920} fps={30} durationInFrames={240} />
    <Composition id="PausecutWide" component={Demo} width={1920} height={1080} fps={30} durationInFrames={240} />
  </>
);

registerRoot(Studies);
