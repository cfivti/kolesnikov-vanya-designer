// Horizontal drag controls yaw; vertical drag controls the tilt shown in the references.
export const AUTO_TURN_SECONDS=30;
export const POSE_HOLD_MS=3000;
export const TILT_RETURN_MS=900;
export const CYBER_VISIBLE_MS=2000;
export const SWAP_GLITCH_MS=180;
export const SWAP_CUT_MS=70;
const TAU=Math.PI*2;
export type AvatarStyle='auto'|'normal'|'cyber';
export const showCyberModel=(style:AvatarStyle,automaticCyber:boolean,loaded:boolean)=>loaded&&(style==='cyber'||(style==='auto'&&automaticCyber));

export type OrbitPose={yaw:number;pitch:number;down:boolean;holdUntil:number;returnPitch:number;returning:boolean};
export const createOrbitPose=():OrbitPose=>({yaw:0,pitch:0,down:false,holdUntil:0,returnPitch:0,returning:false});

export function holdOrbitPose(p:OrbitPose,now:number){
 p.down=false;p.holdUntil=now+POSE_HOLD_MS;p.returnPitch=p.pitch;p.returning=Math.abs(p.pitch)>.0001;
}

export function stepOrbit(p:OrbitPose,now:number,dt:number,reduced:boolean){
 if(p.down||reduced||now<p.holdUntil)return false;
 if(p.returning){
  const t=Math.min(1,Math.max(0,(now-p.holdUntil)/TILT_RETURN_MS));
  const ease=t*t*(3-2*t);
  p.pitch=p.returnPitch*(1-ease);
  if(t<1)return true;
  p.pitch=0;p.returning=false;
 }
 // Time-based rotation stays the same speed at 30/60/120 Hz, without jumps after tab sleep.
 p.yaw=(p.yaw+TAU/AUTO_TURN_SECONDS*Math.min(Math.max(dt,0),.1))%TAU;
 return true;
}

export type AppearancePhase={cyber:boolean;transition:boolean;progress:number;finished:boolean};
export function appearancePhase(start:number,now:number):AppearancePhase{
 const t=now-start;
 const returnAt=SWAP_CUT_MS+CYBER_VISIBLE_MS;
 const cyber=t>=SWAP_CUT_MS&&t<returnAt;
 const transition=t<SWAP_GLITCH_MS||(t>=returnAt-SWAP_CUT_MS&&t<returnAt-SWAP_CUT_MS+SWAP_GLITCH_MS);
 const transitionStart=t<SWAP_GLITCH_MS?0:returnAt-SWAP_CUT_MS;
 return {cyber,transition,progress:Math.max(0,Math.min(1,(t-transitionStart)/SWAP_GLITCH_MS)),finished:t>=returnAt-SWAP_CUT_MS+SWAP_GLITCH_MS};
}
