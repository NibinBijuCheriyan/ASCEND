import { demoSeed } from '../domain'
export type SaveData=typeof demoSeed
const key='ascend-demo-v1'
export function loadSave():SaveData{try{const raw=localStorage.getItem(key);if(!raw)return structuredClone(demoSeed);return{...demoSeed,...JSON.parse(raw)}}catch{return structuredClone(demoSeed)}}
export function save(data:SaveData){localStorage.setItem(key,JSON.stringify(data))}
