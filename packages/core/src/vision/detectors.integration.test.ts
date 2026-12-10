import { describe, expect, it } from 'vitest'
import { createExerciseDetector, PoseAlignment, type Landmark, type PoseGeometry, type PoseExercise } from './detectors'

const geometry:PoseGeometry={width:390,height:844}
function frame(exercise:PoseExercise,angle:number):Landmark[]{
 const points=Array.from({length:33},()=>({x:.5,y:.5,z:0,visibility:1,presence:1}))
 const set=(index:number,x:number,y:number)=>{points[index]={x:x/geometry.width,y:y/geometry.height,z:0,visibility:1,presence:1}}
 const angleRadians=(180-angle)*Math.PI/180
 if(exercise==='squat'){
  set(11,130,160);set(12,145,160);set(23,140,420);set(24,155,420)
  set(25,190,420);set(26,205,420)
  set(27,190+45*Math.cos(angleRadians),420+45*Math.sin(angleRadians));set(28,205+45*Math.cos(angleRadians),420+45*Math.sin(angleRadians))
 }else{
  set(11,125,250);set(12,125,275);set(13,165,250);set(14,165,275)
  set(15,165+45*Math.cos(angleRadians),250+45*Math.sin(angleRadians));set(16,165+45*Math.cos(angleRadians),275+45*Math.sin(angleRadians))
  set(23,205,250);set(24,205,275);set(27,245,250);set(28,245,275)
 }
 return points
}

function runRep(exercise:PoseExercise,sequence:number[]){
 const alignment=new PoseAlignment(),detector=createExerciseDetector(exercise)
 const upright=frame(exercise,175)
  expect(alignment.update(exercise,upright,geometry,100).stable).toBe(false)
  expect(alignment.update(exercise,upright,geometry,1900).stable).toBe(true)
 let result=detector.update(upright,geometry,2000,true)
 for(let i=0;i<sequence.length;i++)result=detector.update(frame(exercise,sequence[i]),geometry,2100+i*100,true)
 return result
}

describe('alignment and detectors integrated over complete repetition sequences',()=>{
 it('unlocks on a stable upright squat setup, then counts one complete squat',()=>{
  const result=runRep('squat',[120,95,140,165])
  expect(result.count).toBe(1)
  expect(result.valid).toBe(true)
 })
 it('unlocks from push-up setup and counts one complete push-up',()=>{
  const result=runRep('pushup',[120,90,140,160])
  expect(result.count).toBe(1)
 })
 it('rejects an upright standing pose as a plank during the set',()=>{
  const alignment=new PoseAlignment(),detector=createExerciseDetector('plank'),standing=frame('plank',180)
  standing[11]={x:.5,y:.2,visibility:1,presence:1};standing[23]={x:.5,y:.5,visibility:1,presence:1};standing[27]={x:.5,y:.8,visibility:1,presence:1}
  expect(alignment.update('plank',standing,geometry,100).stable).toBe(false)
  expect(alignment.update('plank',standing,geometry,1900).stable).toBe(true)
  expect(detector.update(standing,geometry,2000,true).valid).toBe(false)
  const plank=standing.map(point=>({...point}))
  plank[11]={x:.3,y:.4,visibility:1,presence:1};plank[23]={x:.5,y:.4,visibility:1,presence:1};plank[27]={x:.8,y:.42,visibility:1,presence:1}
  expect(detector.update(plank,geometry,2100,true).valid).toBe(true)
 })
})
