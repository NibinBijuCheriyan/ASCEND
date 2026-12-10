import { describe, expect, it } from 'vitest'
import { createExerciseDetector } from './detectors'

type Point={x:number;y:number;z:number;visibility:number;presence:number}
const pose=():Point[]=>Array.from({length:33},()=>({x:.5,y:.5,z:0,visibility:1,presence:1}))
function squatPose(deep:boolean){const p=pose();for(const offset of [0,1]){p[23+offset]={x:.5,y:deep?.3:.3,z:0,visibility:1,presence:1};p[25+offset]={x:.5,y:.5,z:0,visibility:1,presence:1};p[27+offset]={x:deep?.68:.5,y:deep?.5:.7,z:0,visibility:1,presence:1}}return p}
function pushupPose(deep:boolean){const p=pose();for(const offset of [0,1]){p[11+offset]={x:.3,y:.5,z:0,visibility:1,presence:1};p[13+offset]={x:.5,y:.5,z:0,visibility:1,presence:1};p[15+offset]=deep?{x:.5,y:.7,z:0,visibility:1,presence:1}:{x:.7,y:.5,z:0,visibility:1,presence:1};p[23+offset]={x:.4,y:.51,z:0,visibility:1,presence:1};p[27+offset]={x:.7,y:.53,z:0,visibility:1,presence:1}}return p}
describe('exercise state machines',()=>{
 it('counts a complete squat once and ignores a partial squat',()=>{
  const detector=createExerciseDetector('squat')
  detector.update(squatPose(false),1000,true)
  detector.update(squatPose(true),1200,true)
  detector.update(squatPose(false),1400,true)
  expect(detector.update(squatPose(false),1500,true).count).toBe(1)
  detector.reset();detector.update(squatPose(false),2000,true);detector.update(squatPose(true),2200,true)
  expect(detector.update(squatPose(true),2400,true).count).toBe(0)
 })
 it('counts one complete push-up cycle',()=>{
  const detector=createExerciseDetector('pushup')
  detector.update(pushupPose(false),1000,true)
  detector.update(pushupPose(true),1200,true)
  expect(detector.update(pushupPose(false),1400,true).count).toBe(1)
 })
 it('only accumulates plank time in a valid aligned hold',()=>{
  const detector=createExerciseDetector('plank'),p=pose()
  p[11]={x:.3,y:.5,z:0,visibility:1,presence:1};p[23]={x:.5,y:.5,z:0,visibility:1,presence:1};p[27]={x:.7,y:.5,z:0,visibility:1,presence:1}
  expect(detector.update(p,1000,true).holdMs).toBe(0)
  expect(detector.update(p,1100,true).holdMs).toBe(100)
  p[23]={...p[23],y:.8}
  expect(detector.update(p,1200,true).valid).toBe(false)
  expect(detector.update(p,1200,true).holdMs).toBe(100)
 })
})
