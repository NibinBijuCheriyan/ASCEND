import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import type { Exercise } from '../domain'

export type PoseExercise = Exclude<Exercise, 'fist'>
export type PoseCheck = { label:string; passed:boolean; message:string }
export type PoseUpdate = { checks:PoseCheck[]; stable:boolean; count:number; progress:number; valid:boolean; hint:string }

const visible=(point:NormalizedLandmark|undefined)=>!!point&&Math.min(point.visibility??0,point.presence??0.5)>=0.45
const angle=(a:NormalizedLandmark,b:NormalizedLandmark,c:NormalizedLandmark)=>{
 const ab=[a.x-b.x,a.y-b.y],cb=[c.x-b.x,c.y-b.y],den=Math.hypot(...ab)*Math.hypot(...cb)||1
 return Math.acos(Math.max(-1,Math.min(1,(ab[0]*cb[0]+ab[1]*cb[1])/den)))*180/Math.PI
}
const counterpart=(index:number)=>({11:12,12:11,13:14,14:13,15:16,16:15,23:24,24:23,25:26,26:25,27:28,28:27}[index]??index)
const pairAngle=(points:NormalizedLandmark[],a:number,b:number,c:number)=>{
 if(visible(points[a])&&visible(points[b])&&visible(points[c]))return angle(points[a],points[b],points[c])
 const [aa,bb,cc]=[counterpart(a),counterpart(b),counterpart(c)]
 return visible(points[aa])&&visible(points[bb])&&visible(points[cc])?angle(points[aa],points[bb],points[cc]):null
}

export function createExerciseDetector(exercise:PoseExercise){
 let stage='up',count=0,lastRep=0,holdMs=0,lastTime=0
 return{
  reset(){stage='up';count=0;lastRep=0;holdMs=0;lastTime=0},
  update(points:NormalizedLandmark[],time:number,active:boolean){
   if(!active)return{count,valid:false,hint:'Alignment ready · start when comfortable',holdMs}
   const dt=lastTime?Math.min(time-lastTime,150):0;lastTime=time
   let valid=false,hint='Movement pattern not detected'
   if(exercise==='squat'){
    const knee=pairAngle(points,23,25,27);valid=knee!==null
    if(knee===null){stage='up';hint='Keep your hip, knee, and ankle in view'}
    else{if(stage==='up'&&knee<130)stage='down';if(stage==='down'&&knee<105)stage='bottom';if(stage==='bottom'&&knee>145)stage='return';if(stage==='return'&&knee>160){if(time-lastRep>650){count++;lastRep=time}stage='up'}hint='Movement pattern detected'}
   }else if(exercise==='pushup'){
    const elbow=pairAngle(points,11,13,15),body=pairAngle(points,11,23,27);valid=elbow!==null&&body!==null&&body>135
    if(elbow===null||body===null||body<=135){stage='up';hint='Keep the required joints visible and body comfortably aligned'}
    else{if(stage==='up'&&elbow<125)stage='down';if(stage==='down'&&elbow<95)stage='bottom';if(stage==='bottom'&&elbow>135)stage='return';if(stage==='return'&&elbow>155){if(time-lastRep>650){count++;lastRep=time}stage='up'}hint='Movement pattern detected'}
   }else{
    const line=pairAngle(points,11,23,27);valid=line!==null&&line>=150&&line<=210
    if(valid){holdMs+=dt;hint='Position within configured range'}else hint='Adjust shoulder, hip, and ankle alignment'
   }
   return{count,valid,hint,holdMs}
  }
 }
}

export class PoseAlignment{
 private since=0
 private stable=false
 update(exercise:PoseExercise,points:NormalizedLandmark[],time:number):{checks:PoseCheck[];stable:boolean}{
  const groups=exercise==='squat'?[[11,12],[23,24],[25,26],[27,28]]:exercise==='pushup'?[[11,12],[13,14],[15,16],[23,24],[27,28]]:[[11,12],[23,24],[27,28]]
  const seen=groups.every(pair=>pair.some(i=>visible(points[i])))
  const inFrame=seen&&groups.every(pair=>pair.some(i=>visible(points[i])&&points[i].x>.04&&points[i].x<.96&&points[i].y>.04&&points[i].y<.96))
  const elbow=exercise==='pushup'?pairAngle(points,11,13,15):null,knee=exercise==='squat'?pairAngle(points,23,25,27):null,line=exercise==='plank'?pairAngle(points,11,23,27):null
  const start=exercise==='squat'?knee!==null&&knee>150:exercise==='pushup'?elbow!==null&&elbow>145&&line!==null&&line>135:line!==null&&line>145&&line<210
  const core=[
   {label:'Person detected',passed:points.length>0,message:'Step into view of the camera.'},
   {label:'Key joints visible',passed:seen,message:'Move so the joints needed for this quest can be seen.'},
   {label:'Full movement area in frame',passed:inFrame,message:'Move farther back so the required joints fit within the guide.'},
   {label:'Starting position',passed:start,message:exercise==='squat'?'Stand comfortably upright.':exercise==='pushup'?'Set up in your chosen push-up position.':'Move into your chosen plank position.'},
  ]
  if(core.every(x=>x.passed)){if(!this.since)this.since=time;if(time-this.since>=1700)this.stable=true}else{this.since=0;this.stable=false}
  return{checks:[...core,{label:'Pose stable for calibration',passed:this.stable,message:'Hold still for a moment while tracking settles.'}],stable:this.stable}
 }
}
