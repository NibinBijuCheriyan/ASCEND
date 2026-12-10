import type { Exercise } from '../domain'

export type PoseExercise = Exclude<Exercise, 'fist'>
export type Landmark = { x:number; y:number; z?:number; visibility?:number; presence?:number }
export type PoseGeometry = { width:number; height:number }
export type PoseCheck = { label:string; passed:boolean; message:string }
export type PoseUpdate = { checks:PoseCheck[]; stable:boolean; count:number; progress:number; valid:boolean; hint:string }

const confidence=(point:Landmark|undefined)=>!!point&&Math.min(point.visibility??0,point.presence??0.5)>=0.45
const visible=(points:Landmark[],index:number)=>confidence(points[index])
const counterpart=(index:number)=>({11:12,12:11,13:14,14:13,15:16,16:15,23:24,24:23,25:26,26:25,27:28,28:27}[index]??index)
const pixel=(point:Landmark,geometry:PoseGeometry)=>({x:point.x*geometry.width,y:point.y*geometry.height})

export function angleDegrees(a:Landmark,b:Landmark,c:Landmark,geometry:PoseGeometry){
 const pa=pixel(a,geometry),pb=pixel(b,geometry),pc=pixel(c,geometry)
 const ab=[pa.x-pb.x,pa.y-pb.y],cb=[pc.x-pb.x,pc.y-pb.y],den=Math.hypot(...ab)*Math.hypot(...cb)||1
 return Math.acos(Math.max(-1,Math.min(1,(ab[0]*cb[0]+ab[1]*cb[1])/den)))*180/Math.PI
}

function pairAngle(points:Landmark[],geometry:PoseGeometry,a:number,b:number,c:number){
 if(visible(points,a)&&visible(points,b)&&visible(points,c))return angleDegrees(points[a],points[b],points[c],geometry)
 const [aa,bb,cc]=[counterpart(a),counterpart(b),counterpart(c)]
 return visible(points,aa)&&visible(points,bb)&&visible(points,cc)?angleDegrees(points[aa],points[bb],points[cc],geometry):null
}

function nearHorizontal(a:Landmark,b:Landmark,geometry:PoseGeometry){
 const pa=pixel(a,geometry),pb=pixel(b,geometry)
 return Math.abs(Math.atan2(pb.y-pa.y,pb.x-pa.x)*180/Math.PI)<=30
}

export function createExerciseDetector(exercise:PoseExercise){
 let stage='up',count=0,lastRep=0,holdMs=0,lastTime=0
 return{
  reset(){stage='up';count=0;lastRep=0;holdMs=0;lastTime=0},
  update(points:Landmark[],geometry:PoseGeometry,time:number,active:boolean){
   if(!active)return{count,valid:false,hint:'Ready to start',holdMs}
   const dt=lastTime?Math.min(Math.max(time-lastTime,0),150):0;lastTime=time
   let valid=false,hint='Movement pattern not detected'
   if(exercise==='squat'){
    const knee=pairAngle(points,geometry,23,25,27);valid=knee!==null
    if(knee===null){stage='up';hint='Keep your hip, knee, and ankle in view'}
    else{if(stage==='up'&&knee<130)stage='down';if(stage==='down'&&knee<105)stage='bottom';if(stage==='bottom'&&knee>145)stage='return';if(stage==='return'&&knee>160){if(time-lastRep>650){count++;lastRep=time}stage='up'}hint='Movement pattern detected'}
   }else if(exercise==='pushup'){
    const elbow=pairAngle(points,geometry,11,13,15),body=pairAngle(points,geometry,11,23,27);valid=elbow!==null&&body!==null&&body>135
    if(elbow===null||body===null||body<=135){stage='up';hint='Keep the required joints visible and body comfortably aligned'}
    else{if(stage==='up'&&elbow<125)stage='down';if(stage==='down'&&elbow<95)stage='bottom';if(stage==='bottom'&&elbow>135)stage='return';if(stage==='return'&&elbow>155){if(time-lastRep>650){count++;lastRep=time}stage='up'}hint='Movement pattern detected'}
   }else if(exercise==='plank'){
    const line=pairAngle(points,geometry,11,23,27),shoulder=points[11],hip=points[23]
    valid=line!==null&&shoulder!==undefined&&hip!==undefined&&visible(points,11)&&visible(points,23)&&visible(points,27)&&nearHorizontal(shoulder,hip,geometry)
    if(valid){holdMs+=dt;hint='Plank posture detected'}else hint='Hold a near-horizontal plank and keep key joints in view'
   }else{
    const elbow=pairAngle(points,geometry,11,13,15);valid=elbow!==null
    if(elbow===null){stage='up';hint='Keep one shoulder, elbow, and wrist in view'}
    else{if(stage==='up'&&elbow<100)stage='curled';if(stage==='curled'&&elbow>150){if(time-lastRep>450){count++;lastRep=time}stage='up'}hint='Curl gently, then lower your arm with control'}
   }
   return{count,valid,hint,holdMs}
  }
 }
}

export class PoseAlignment{
 private since=0
 private stable=false
 reset(){this.since=0;this.stable=false}
 isStable(){return this.stable}
 update(exercise:PoseExercise,points:Landmark[],geometry:PoseGeometry,time:number):{checks:PoseCheck[];stable:boolean}{
  const groups=exercise==='squat'?[[11,12],[23,24],[25,26],[27,28]]:exercise==='pushup'?[[11,12],[13,14],[15,16],[23,24],[27,28]]:exercise==='curl'?[[11,12],[13,14],[15,16]]:[[11,12],[23,24],[27,28]]
  const seen=groups.every(pair=>pair.some(i=>visible(points,i)))
  const inFrame=seen&&groups.every(pair=>pair.some(i=>visible(points,i)&&points[i].x>.04&&points[i].x<.96&&points[i].y>.04&&points[i].y<.96))
  const elbow=exercise==='pushup'||exercise==='curl'?pairAngle(points,geometry,11,13,15):null,knee=exercise==='squat'?pairAngle(points,geometry,23,25,27):null,line=exercise==='plank'||exercise==='pushup'?pairAngle(points,geometry,11,23,27):null
  const start=exercise==='squat'?knee!==null&&knee>150:exercise==='pushup'?elbow!==null&&elbow>145&&line!==null&&line>135:exercise==='curl'?elbow!==null&&elbow>145:line!==null&&line>145&&line<210
  const core=[
   {label:'Person detected',passed:points.length>0,message:'Step into view of the camera.'},
   {label:'Key joints visible',passed:seen,message:'Move so the joints needed for this quest can be seen.'},
   {label:'Full movement area in frame',passed:inFrame,message:'Move farther back so the required joints fit within the guide.'},
   {label:'Starting position',passed:start,message:exercise==='squat'?'Stand comfortably upright.':exercise==='pushup'?'Set up in your chosen push-up position.':exercise==='curl'?'Stand or sit with one arm extended and its joints visible.':'Move into your chosen plank position.'},
  ]
  if(core.every(x=>x.passed)){if(!this.since)this.since=time;if(time-this.since>=1700)this.stable=true}else{this.since=0;this.stable=false}
  return{checks:[...core,{label:'Pose stable for calibration',passed:this.stable,message:'Hold still for a moment while tracking settles.'}],stable:this.stable}
 }
}
