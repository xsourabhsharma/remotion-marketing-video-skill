import {Composition, registerRoot, useCurrentFrame} from "remotion";
import {Poster} from "./Poster";
import {useGeometry} from "./TurnObject";

const Proof = ({optical}: {optical: boolean}) => {
  const model = useGeometry();
  const view = useCurrentFrame();
  return model ? <Poster scale={1} optical={optical} model={model} view={view} /> : null;
};

const Ink = () => <Proof optical={false} />;
const Enamel = () => <Proof optical />;

export const Print = () => <>
  <Composition id="Ink" component={Ink} width={1920} height={1080} fps={30} durationInFrames={121} />
  <Composition id="Enamel" component={Enamel} width={1920} height={1080} fps={30} durationInFrames={121} />
</>;

registerRoot(Print);
