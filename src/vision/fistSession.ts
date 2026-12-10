import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision'
import type { PoseUpdate } from './detectors'
import { createFistExerciseDetector, FistAlignment, handEdges } from './fist'

type Listener=(update:PoseUpdate)=>void

export async function startFistSession(video:HTMLVideoElement,canvas:HTMLCanvasElement,onUpdate:Listener){
 const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:{ideal:640},height:{ideal:480}}})
 video.srcObject=stream
 try{
  await video.play()
  const vision=await FilesetResolver.forVisionTasks('/vision/wasm')
  const options={runningMode:'VIDEO' as const,numHands:1,minHandDetectionConfidence:.5,minHandPresenceConfidence:.5,minTrackingConfidence:.5}
  let landmarker:HandLandmarker
  try{landmarker=await HandLandmarker.createFromOptions(vision,{...options,baseOptions:{modelAssetPath:'/models/hand_landmarker.task',delegate:'GPU'}})}
  catch{landmarker=await HandLandmarker.createFromOptions(vision,{...options,baseOptions:{modelAssetPath:'/models/hand_landmarker.task',delegate:'CPU'}})}
  const ctx=canvas.getContext('2d'),alignment=new FistAlignment(),detector=createFistExerciseDetector()
  let raf=0,lastFrame=-1,lastInference=0,active=false,stopped=false
  let lastUpdate:PoseUpdate={checks:[],stable:false,count:0,progress:0,valid:false,hint:'Loading local hand model…'}
  const resize=()=>{const box=video.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,1.5);canvas.width=Math.max(1,Math.round(box.width*dpr));canvas.height=Math.max(1,Math.round(box.height*dpr));ctx?.setTransform(dpr,0,0,dpr,0,0)}
  resize()
  const loop=(now:number)=>{
   if(stopped)return
   if(video.readyState>=2&&video.currentTime!==lastFrame&&now-lastInference>=95){
    lastFrame=video.currentTime;lastInference=now
    const result=landmarker.detectForVideo(video,performance.now()),hand=result.landmarks[0]??null
    const calibrated=alignment.update(hand,performance.now()),movement=detector.update(hand,active)
    lastUpdate={checks:calibrated.checks,stable:calibrated.stable,count:movement.count,progress:movement.count,valid:movement.valid,hint:movement.hint}
    if(ctx){ctx.clearRect(0,0,canvas.width,canvas.height);if(hand){const w=canvas.clientWidth,h=canvas.clientHeight;ctx.lineWidth=2;ctx.strokeStyle='#83d8ff';ctx.fillStyle='#d7f3ff';for(const[a,b]of handEdges){ctx.beginPath();ctx.moveTo(hand[a].x*w,hand[a].y*h);ctx.lineTo(hand[b].x*w,hand[b].y*h);ctx.stroke()}for(const point of hand){ctx.beginPath();ctx.arc(point.x*w,point.y*h,3,0,Math.PI*2);ctx.fill()}}}
    onUpdate(lastUpdate)
   }
   raf=requestAnimationFrame(loop)
  }
  raf=requestAnimationFrame(loop)
  return{
   setActive(value:boolean){active=value},
   getUpdate(){return lastUpdate},
   stop(){if(stopped)return;stopped=true;cancelAnimationFrame(raf);landmarker.close();stream.getTracks().forEach(track=>track.stop());video.pause();video.srcObject=null;if(ctx)ctx.clearRect(0,0,canvas.width,canvas.height);video.removeAttribute('src');detector.reset()},
  }
 }catch(error){stream.getTracks().forEach(track=>track.stop());video.srcObject=null;throw error}
}
