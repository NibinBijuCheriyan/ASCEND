import { cp, mkdir, rm } from 'node:fs/promises'

const source = new URL('../node_modules/@mediapipe/tasks-vision/wasm/', import.meta.url)
const target = new URL('../public/vision/wasm/', import.meta.url)
await mkdir(target, { recursive: true })
for (const file of ['vision_wasm_module_internal.js', 'vision_wasm_module_internal.wasm']) {
  await rm(new URL(file, target), { force: true })
}
for (const file of ['vision_wasm_internal.js','vision_wasm_internal.wasm']) {
  await cp(new URL(file, source), new URL(file, target))
}
