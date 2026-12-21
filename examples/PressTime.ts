export const brief="Make a cover that plays the record.";
export const keys=[41,42,44,45,46,50,51,54,55,56,57,58,60,61,62,64,65,67,68,69,70,72,73,76,77,78,79,82,83,85,86,87,89,90,92];
export const action={attach:31,send:102,cut:120,fold:138,open:183,select:215,grab:244,release:279,play:315,contact:360,break:420,snap:480,surge:540,brake:630,tag:660};
export function repeats(frame:number){
  const p=Math.max(0,Math.min(1,(frame-action.grab)/(action.release-action.grab)));
  return 1+Math.round(23*p*p*(3-2*p));
}
export const duration=720;
export const fps=30;
