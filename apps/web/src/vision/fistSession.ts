import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
import type { PoseUpdate } from './detectors'
import { createFistExerciseDetector, FistAlignment, handEdges } from './fist'

type Listener=(update:PoseUpdate)=>void
const abortError=()=>new DOMException('Camera session cancelled.','AbortError')
export async function startFistSession(video:HTMLVideoElement,canvas:HTMLCanvasElement,onUpdate:Listener,signal?:AbortSignal){
 let stream:MediaStream|null=null,landmarker:HandLandmarker|null=null,raf=0,stopped=false
 const ctx=canvas.getContext('2d')
 const cleanup=()=>{stopped=true;cancelAnimationFrame(raf);try{landmarker?.close()}catch{/* Native tasks may already be closed after an interruption. */}landmarker=null;stream?.getTracks().forEach(track=>track.stop());stream=null;video.pause();video.srcObject=null;if(ctx)ctx.clearRect(0,0,canvas.clientWidth,canvas.clientHeight);video.removeAttribute('src')}
 const onAbort=()=>cleanup();signal?.addEventListener('abort',onAbort,{once:true})
 const checkAbort=()=>{if(signal?.aborted||stopped)throw abortError()}
 try{
  checkAbort();stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480}}})
  if(signal?.aborted){cleanup();throw abortError()}
  video.srcObject=stream;await video.play();checkAbort()
  const vision=await FilesetResolver.forVisionTasks('/vision/wasm');checkAbort()
  const options={runningMode:'VIDEO' as const,numHands:1,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.5}
  try{landmarker=await HandLandmarker.createFromOptions(vision,{...options,baseOptions:{modelAssetPath:'/models/hand_landmarker.task',delegate:'GPU'}})}
  catch{checkAbort();landmarker=await HandLandmarker.createFromOptions(vision,{...options,baseOptions:{modelAssetPath:'/models/hand_landmarker.task',delegate:'CPU'}})}
  checkAbort()
  const alignment=new FistAlignment(),detector=createFistExerciseDetector()
  let lastFrame=-1,lastInference=0,active=false,lastUpdate:PoseUpdate={checks:[],stable:false,count:0,progress:0,valid:false,hint:'Loading local hand model…'}
  const resize=()=>{const box=video.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,1.5);canvas.width=Math.max(1,Math.round(box.width*dpr));canvas.height=Math.max(1,Math.round(box.height*dpr));ctx?.setTransform(dpr,0,0,dpr,0,0)};resize()
  const loop=(now:number)=>{
   if(stopped)return
   if(video.readyState>=2&&video.currentTime!==lastFrame&&now-lastInference>=95){
    lastFrame=video.currentTime;lastInference=now;const time=performance.now(),width=video.videoWidth||640,height=video.videoHeight||480
    const hand=landmarker!.detectForVideo(video,time).landmarks[0]??null,calibrated=alignment.update(hand,time),movement=detector.update(hand,active)
    lastUpdate={checks:calibrated.checks,stable:calibrated.stable,count:movement.count,progress:movement.count,valid:movement.valid,hint:movement.hint}
    if(ctx){const w=canvas.clientWidth,h=canvas.clientHeight,scale=Math.max(w/width,h/height),offsetX=(w-width*scale)/2,offsetY=(h-height*scale)/2;ctx.clearRect(0,0,w,h);if(hand){ctx.lineWidth=2;ctx.strokeStyle='#83d8ff';ctx.fillStyle='#d7f3ff';for(const[a,b]of handEdges){ctx.beginPath();ctx.moveTo(hand[a].x*width*scale+offsetX,hand[a].y*height*scale+offsetY);ctx.lineTo(hand[b].x*width*scale+offsetX,hand[b].y*height*scale+offsetY);ctx.stroke()}for(const point of hand){ctx.beginPath();ctx.arc(point.x*width*scale+offsetX,point.y*height*scale+offsetY,3,0,Math.PI*2);ctx.fill()}}}
    onUpdate(lastUpdate)
   }
   raf=requestAnimationFrame(loop)
  }
  raf=requestAnimationFrame(loop)
  return{setActive(value:boolean){active=value},getUpdate(){return lastUpdate},stop(){cleanup();signal?.removeEventListener('abort',onAbort);detector.reset();alignment.reset()}}
 }catch(error){cleanup();signal?.removeEventListener('abort',onAbort);throw error}
}
