import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import type { PoseCheck } from './detectors'

export type HandPose='open'|'closed'|'unclear'|'missing'
const distance=(a:NormalizedLandmark,b:NormalizedLandmark)=>Math.hypot(a.x-b.x,a.y-b.y,(a.z??0)-(b.z??0))

export function classifyHandPose(points:NormalizedLandmark[]|null):HandPose{
 if(!points||points.length<21)return'missing'
 const fingers:[[number,number],[number,number],[number,number],[number,number]]=[[8,6],[12,10],[16,14],[20,18]]
 let extended=0,curled=0
 for(const[tip,pip]of fingers){const tipReach=distance(points[0],points[tip]),jointReach=distance(points[0],points[pip]);if(tipReach>jointReach*1.12)extended++;if(tipReach<jointReach*.96)curled++}
 if(extended>=3)return'open'
 if(curled>=3)return'closed'
 return'unclear'
}

export function createFistExerciseDetector(){
 let phase:'await-open'|'open'|'closed'='await-open',count=0
 return{
  reset(){phase='await-open';count=0},
  update(points:NormalizedLandmark[]|null,active:boolean){
   const pose=classifyHandPose(points)
   if(active){if(pose==='open'){if(phase==='closed')count++;phase='open'}else if(pose==='closed'&&phase==='open')phase='closed'}
   const hint=pose==='missing'?'Show one hand in the camera':pose==='unclear'?'Spread your fingers to show an open palm, then close gently':pose==='open'?'Open palm detected · gently close your hand':'Fist detected · open your hand again'
   return{count,valid:pose==='open'||pose==='closed',pose,hint}
  }
 }
}

export class FistAlignment{
 private since=0
 private stable=false
 update(points:NormalizedLandmark[]|null,time:number):{checks:PoseCheck[];stable:boolean}{
  const pose=classifyHandPose(points),detected=pose!=='missing',enough=!!points&&points.length>=21
  const inFrame=enough&&points!.every(p=>p.x>.025&&p.x<.975&&p.y>.025&&p.y<.975)
  const checks=[
   {label:'Hand detected',passed:detected,message:'Show one hand in the camera.'},
   {label:'Finger landmarks visible',passed:enough,message:'Move your hand into the camera view.'},
   {label:'Hand inside guide',passed:inFrame,message:'Keep your fingertips inside the camera frame.'},
   {label:'Open palm to start',passed:pose==='open',message:'Spread your fingers and show an open palm.'},
  ]
  if(checks.every(check=>check.passed)){if(!this.since)this.since=time;if(time-this.since>=1200)this.stable=true}else{this.since=0;this.stable=false}
  return{checks:[...checks,{label:'Hand tracking stable',passed:this.stable,message:'Hold your open hand steady for a moment.'}],stable:this.stable}
 }
}

export const handEdges:[[number,number],...Array<[number,number]>]=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]]
