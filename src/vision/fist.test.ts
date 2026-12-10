import { describe, expect, it } from 'vitest'
import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { classifyHandPose, createFistExerciseDetector } from './fist'

const hand=(open:boolean):NormalizedLandmark[]=>{
 const points=Array.from({length:21},()=>({x:.5,y:.5,z:0,visibility:1,presence:1}))
 points[0]={x:.5,y:.9,z:0,visibility:1,presence:1}
 for(const[index,pip]of [[8,6],[12,10],[16,14],[20,18]]){
  points[pip]={x:.5,y:.42,z:0,visibility:1,presence:1}
  points[index]={x:.5,y:open?.05:.72,z:0,visibility:1,presence:1}
 }
 return points
}

describe('open and close fist recognition',()=>{
 it('classifies a wide palm and a gently closed fist',()=>{
  expect(classifyHandPose(hand(true))).toBe('open')
  expect(classifyHandPose(hand(false))).toBe('closed')
  expect(classifyHandPose(null)).toBe('missing')
 })
 it('counts a full open-close-open repetition and waits to close again before the next',()=>{
  const detector=createFistExerciseDetector(),open=hand(true),closed=hand(false)
  detector.update(open,false) // Calibration does not count reps.
  expect(detector.update(open,true).count).toBe(0)
  expect(detector.update(closed,true).count).toBe(0)
  expect(detector.update(open,true).count).toBe(1)
  expect(detector.update(open,true).count).toBe(1)
  expect(detector.update(closed,true).count).toBe(1)
  expect(detector.update(open,true).count).toBe(2)
 })
})
