export type HandLandmark = { x:number; y:number; visibility?:number; presence?:number }
export type HandPose = 'open'|'closed'|'unclear'|'missing'

export function classifyHandPose(points:HandLandmark[]|null):HandPose{
 if(!points||points.length<21)return'missing'
 const wrist=points[0]
 if(!wrist)return'missing'
 let extended=0,folded=0
 for(const tip of [8,12,16,20]){
  const pip=points[tip-2],distal=points[tip-1],end=points[tip]
  if(!pip||!distal||!end)return'missing'
  const base=Math.hypot(pip.x-wrist.x,pip.y-wrist.y),reach=Math.hypot(end.x-wrist.x,end.y-wrist.y)
  if(reach>base*1.15)extended++
  if(reach<base*.9)folded++
 }
 if(extended>=3)return'open'
 if(folded>=3)return'closed'
 return'unclear'
}

export function createFistExerciseDetector(){
 let stage:'calibrating'|'open'|'closed'='calibrating',count=0
 return{
  reset(){stage='calibrating';count=0},
  update(points:HandLandmark[]|null,active:boolean){
   const pose=classifyHandPose(points)
   if(!active){if(pose==='open')stage='open';return{count,pose,valid:false,hint:'Open your hand to calibrate.'}}
   if(pose==='missing'||pose==='unclear')return{count,pose,valid:false,hint:'Keep one hand clearly visible.'}
   if(pose==='open'&&stage==='closed'){count++;stage='open'}
   else if(pose==='closed'&&stage==='open')stage='closed'
   else if(pose==='open'&&stage==='calibrating')stage='open'
   return{count,pose,valid:true,hint:'Open wide, close gently, then open again.'}
  }
 }
}

export type HandCheck={label:string;passed:boolean;message:string}
export class FistAlignment{
 private since=0
 private stable=false
 reset(){this.since=0;this.stable=false}
 isStable(){return this.stable}
 update(points:HandLandmark[]|null,time:number):{checks:HandCheck[];stable:boolean}{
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
