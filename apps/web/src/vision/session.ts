import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'
import { createExerciseDetector, PoseAlignment, type PoseExercise, type PoseUpdate } from './detectors'

type Listener=(update:PoseUpdate)=>void
const edges:[[number,number],...Array<[number,number]>]=[[11,12],[11,13],[13,15],[12,14],[14,16],[11,23],[12,24],[23,24],[23,25],[25,27],[24,26],[26,28],[27,31],[28,32]]
const abortError=()=>new DOMException('Camera session cancelled.','AbortError')

export async function startPoseSession(video:HTMLVideoElement,canvas:HTMLCanvasElement,exercise:PoseExercise,onUpdate:Listener,signal?:AbortSignal){
 let stream:MediaStream|null=null,landmarker:PoseLandmarker|null=null,raf=0,stopped=false
 const ctx=canvas.getContext('2d')
 const cleanup=()=>{
  stopped=true
  cancelAnimationFrame(raf)
  try{landmarker?.close()}catch{/* Native tasks may already be closed after an interruption. */}
  landmarker=null
  stream?.getTracks().forEach(track=>track.stop())
  stream=null
  video.pause();video.srcObject=null
  if(ctx)ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight)
  video.removeAttribute('src')
 }
 const onAbort=()=>cleanup()
 signal?.addEventListener('abort',onAbort,{once:true})
 const checkAbort=()=>{if(signal?.aborted||stopped)throw abortError()}
 try{
  checkAbort()
  stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480}}})
  if(signal?.aborted){cleanup();throw abortError()}
  video.srcObject=stream
  await video.play()
  checkAbort()
  const vision=await FilesetResolver.forVisionTasks('/vision/wasm')
  checkAbort()
  const options={baseOptions:{modelAssetPath:'/models/pose_landmarker_lite.task'},runningMode:'VIDEO' as const,numPoses:1,minPoseDetectionConfidence:.5,minPosePresenceConfidence:.5,minTrackingConfidence:.5}
  try{landmarker=await PoseLandmarker.createFromOptions(vision,{...options,baseOptions:{...options.baseOptions,delegate:'GPU'}})}
  catch{checkAbort();landmarker=await PoseLandmarker.createFromOptions(vision,{...options,baseOptions:{...options.baseOptions,delegate:'CPU'}})}
  checkAbort()
  const alignment=new PoseAlignment(),detector=createExerciseDetector(exercise)
  let lastFrame=-1,lastInference=0,active=false,lastUpdate:PoseUpdate={checks:[],stable:false,count:0,progress:0,valid:false,hint:'Loading local pose model…'}
  const resize=()=>{const box=video.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,1.5);canvas.width=Math.max(1,Math.round(box.width*dpr));canvas.height=Math.max(1,Math.round(box.height*dpr));ctx?.setTransform(dpr,0,0,dpr,0,0)}
  resize()
  const loop=(now:number)=>{
   if(stopped)return
   if(video.readyState>=2&&video.currentTime!==lastFrame&&now-lastInference>=95){
    lastFrame=video.currentTime;lastInference=now
    const time=performance.now(),width=video.videoWidth||640,height=video.videoHeight||480,geometry={width,height}
    const result=landmarker!.detectForVideo(video,time),pose=result.landmarks[0]
    if(pose){
     const calibrated=alignment.update(exercise,pose,geometry,time),movement=detector.update(pose,geometry,time,active),count=exercise==='plank'?Math.floor(movement.holdMs/1000):movement.count
     lastUpdate={checks:calibrated.checks,stable:calibrated.stable,count,progress:exercise==='plank'?movement.holdMs/1000:count,valid:movement.valid,hint:movement.hint}
     if(ctx){const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.max(w/width,h/height),offsetX=(w-width*scale)/2,offsetY=(h-height*scale)/2;ctx.clearRect(0,0,w,h);ctx.lineWidth=2;ctx.strokeStyle='#83d8ff';ctx.fillStyle='#d7f3ff';for(const[a,b]of edges){const x=pose[a],y=pose[b];if(Math.min(x.visibility??0,y.visibility??0)<.4)continue;ctx.beginPath();ctx.moveTo(x.x*width*scale+offsetX,x.y*height*scale+offsetY);ctx.lineTo(y.x*width*scale+offsetX,y.y*height*scale+offsetY);ctx.stroke()}for(const p of pose){if((p.visibility??0)<.4)continue;ctx.beginPath();ctx.arc(p.x*width*scale+offsetX,p.y*height*scale+offsetY,3,0,Math.PI*2);ctx.fill()}}
    }else{lastUpdate={checks:alignment.update(exercise,[],geometry,time).checks,stable:false,count:detector.update([],geometry,time,false).count,progress:0,valid:false,hint:'No person detected · move into frame'};ctx?.clearRect(0,0,canvas.clientWidth,canvas.clientHeight)}
    onUpdate(lastUpdate)
   }
   raf=requestAnimationFrame(loop)
  }
  raf=requestAnimationFrame(loop)
  return{setActive(value:boolean){active=value},getUpdate(){return lastUpdate},stop(){cleanup();signal?.removeEventListener('abort',onAbort);detector.reset();alignment.reset()}}
 }catch(error){cleanup();signal?.removeEventListener('abort',onAbort);throw error}
}
