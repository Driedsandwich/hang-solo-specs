// Shared helpers for the Hang Solo LEAF scenarios.
// Tests measure the rendered scene objects (by name) against the brief's numbers.
// They never read the controller's internal state and never recompute the layout with its code.

import {findInteractablesByName} from "Leaf.lspkg/Interactors/InteractableUtils"
import {DefaultLeafInteractor} from "Leaf.lspkg/Interactors/interactor/DefaultLeafInteractor"
import {findSceneObjectByName, nextFrame, sleep} from "Leaf.lspkg/Utils/common/Utils"
import {Interactable} from "SpectaclesInteractionKit.lspkg/Components/Interaction/Interactable/Interactable"
import {TargetingMode} from "SpectaclesInteractionKit.lspkg/Core/Interactor/Interactor"

export const WALL_NAME = "StandIn_Wall (virtual, 250x240 cm)"
export const CAMERA_NAME = "Camera Object"

/** Throws (fails the scenario) unless |actual - expected| <= tol. */
export function near(actual: number, expected: number, tol: number, what: string): void {
  const ok = isFinite(actual) && Math.abs(actual - expected) <= tol
  print(`[HangTest] ${ok ? "ok  " : "FAIL"} ${what}: measured ${actual.toFixed(2)}, expected ${expected} +/- ${tol}`)
  if (!ok) {
    throw new Error(`${what}: measured ${actual.toFixed(3)}, expected ${expected} +/- ${tol}`)
  }
}

export function check(cond: boolean, what: string): void {
  print(`[HangTest] ${cond ? "ok  " : "FAIL"} ${what}`)
  if (!cond) {
    throw new Error(what)
  }
}

export function obj(name: string): SceneObject {
  const o = findSceneObjectByName(name)
  if (o === undefined || isNull(o)) {
    throw new Error(`scene object "${name}" not found`)
  }
  return o
}

export function maybeObj(name: string): SceneObject | null {
  const o = findSceneObjectByName(name)
  return o === undefined || isNull(o) ? null : o
}

export function shown(name: string): boolean {
  const o = maybeObj(name)
  return o !== null && o.isEnabledInHierarchy
}

export function worldPos(name: string): vec3 {
  return obj(name).getTransform().getWorldPosition()
}

export function cameraT(): Transform {
  return obj(CAMERA_NAME).getTransform()
}

export function interactable(name: string): Interactable {
  const found = findInteractablesByName(name, undefined, true)
  if (found.length === 0) {
    throw new Error(`interactable "${name}" not found or not enabled`)
  }
  return found[0]
}

export function baseColor(name: string): vec4 {
  const rmv = obj(name).getComponent("Component.RenderMeshVisual") as RenderMeshVisual
  return rmv.mainPass.baseColor
}

/** Wall-local coordinates read from the stand-in wall itself: x right, y up, z out of the wall. */
export class Wall {
  readonly O: vec3
  readonly R: vec3
  readonly U: vec3
  readonly N: vec3

  constructor() {
    const t = obj(WALL_NAME).getTransform()
    this.O = t.getWorldPosition()
    // The plane mesh's normal is its local +Y; its width runs along local +X.
    this.N = t.up.normalize()
    this.R = t.right.normalize()
    this.U = this.N.cross(this.R).normalize()
  }

  local(p: vec3): vec3 {
    const v = p.sub(this.O)
    return new vec3(v.dot(this.R), v.dot(this.U), v.dot(this.N))
  }

  world(x: number, y: number, z: number): vec3 {
    return this.O.add(this.R.uniformScale(x)).add(this.U.uniformScale(y)).add(this.N.uniformScale(z))
  }

  localOf(name: string): vec3 {
    return this.local(worldPos(name))
  }

  /** Wall-local x/y extents of a mesh visual's world AABB. */
  extents(name: string): {minX: number; maxX: number; minY: number; maxY: number} {
    const rmv = obj(name).getComponent("Component.RenderMeshVisual") as RenderMeshVisual
    const a = this.local(rmv.worldAabbMin())
    const b = this.local(rmv.worldAabbMax())
    return {minX: Math.min(a.x, b.x), maxX: Math.max(a.x, b.x), minY: Math.min(a.y, b.y), maxY: Math.max(a.y, b.y)}
  }

  /** Where the ray from `from` through `through` meets the wall plane (wall-local), or null. */
  rayHit(from: vec3, through: vec3): vec3 | null {
    const dir = through.sub(from)
    const denom = dir.dot(this.N)
    if (denom > -1e-6) {
      return null
    }
    const t = this.O.sub(from).dot(this.N) / denom
    return t > 0 ? this.local(from.add(dir.uniformScale(t))) : null
  }
}

/** Is the stand-in frame drawn flush on the wall at the current centre mark? */
export function frameOnMark(wall: Wall, id: string): {inPlane: number; depth: number} | null {
  const vis = maybeObj(`FrameVisual_${id}`)
  if (vis === null) {
    return null
  }
  const p = wall.local(vis.getTransform().getWorldPosition())
  const m = wall.localOf("CentreMark")
  return {inPlane: Math.sqrt((p.x - m.x) * (p.x - m.x) + (p.y - m.y) * (p.y - m.y)), depth: p.z}
}

export function isSnapped(wall: Wall, id: string): boolean {
  const r = frameOnMark(wall, id)
  return r !== null && r.inPlane <= 0.5 && Math.abs(r.depth) <= 1.0
}

let activeHead: HeadDriver | null = null

/** Head position as the Lens saw it this frame (sampled in LateUpdate while a HeadDriver runs). */
export function headPos(): vec3 {
  return activeHead !== null ? activeHead.lastPos : cameraT().getWorldPosition()
}

/** A world point in head (camera) space, as the Lens saw the head this frame. Camera looks along -Z. */
export function toHead(p: vec3): vec3 {
  const inv = activeHead !== null ? activeHead.lastInv : cameraT().getInvertedWorldTransform()
  return inv.multiplyPoint(p)
}

/**
 * Simulated head: writes the camera pose every frame (UpdateEvent), the way LEAF's own IK head does,
 * because device tracking overwrites a one-off write. The Lens reads the head in LateUpdate, so the
 * driver also samples the head there; test code that runs between frames reads those samples.
 */
export class HeadDriver {
  private readonly t: Transform
  private readonly startPos: vec3
  private readonly startRot: quat
  private pos: vec3 | null = null
  private rot: quat | null = null
  private readonly ev: SceneEvent
  private readonly late: SceneEvent
  lastPos: vec3
  lastInv: mat4

  constructor(script: BaseScriptComponent) {
    this.t = cameraT()
    this.startPos = this.t.getWorldPosition()
    this.startRot = this.t.getWorldRotation()
    this.lastPos = this.startPos
    this.lastInv = this.t.getInvertedWorldTransform()
    this.ev = script.createEvent("UpdateEvent")
    this.ev.bind(() => {
      if (this.pos !== null) {
        this.t.setWorldPosition(this.pos)
      }
      if (this.rot !== null) {
        this.t.setWorldRotation(this.rot)
      }
    })
    this.late = script.createEvent("LateUpdateEvent")
    this.late.bind(() => {
      this.lastPos = this.t.getWorldPosition()
      this.lastInv = this.t.getInvertedWorldTransform()
    })
    activeHead = this
  }

  /** Raise (+) or lower (-) the head relative to where it started, like Q/E in the preview. */
  async setHeight(deltaCm: number): Promise<void> {
    this.pos = this.startPos.add(new vec3(0, deltaCm, 0))
    await frames(4)
  }

  /** Move the head by `delta` (world cm) from where it started, like WASD/QE in the preview. */
  async setOffset(delta: vec3): Promise<void> {
    this.pos = this.startPos.add(delta)
    await frames(4)
  }

  /** Turn the head left (+deg) or right (-deg) about the vertical axis. */
  async setYaw(deg: number): Promise<void> {
    this.rot = quat.angleAxis((deg * Math.PI) / 180, vec3.up()).multiply(this.startRot)
    await frames(4)
  }

  stop(): void {
    this.ev.enabled = false
    this.late.enabled = false
    this.t.setWorldPosition(this.startPos)
    this.t.setWorldRotation(this.startRot)
    if (activeHead === this) {
      activeHead = null
    }
  }
}

export async function frames(n: number): Promise<void> {
  for (let i = 0; i < n; i++) {
    await nextFrame()
  }
}

/**
 * Default LEAF interactor with a closed-loop drag: small steps toward a goal for the grabbed object.
 * It grabs in Direct mode (a hand holding the frame), so the frame moves 1:1 with the steps.
 * In LEAF 3.0.0 the default Indirect mode reports a ray length of 0, which makes SIK's depth stretch
 * pull the grabbed object to about 1 cm in front of the head; that is a test-interactor artifact,
 * not how a mouse or a hand behaves.
 */
export class HangInteractor extends DefaultLeafInteractor {
  constructor() {
    super("HangLeafInteractor")
    this.targetingMode = TargetingMode.Direct
  }

  async dragTo(target: Interactable, goal: () => vec3, durationMs: number, onFrame?: () => void): Promise<void> {
    const step = new vec3(0, 0, 0)
    const t = target.getTransform()
    const unsubscribe = target.onDragUpdate.add(() => {
      let s = goal().sub(t.getWorldPosition()).uniformScale(0.2)
      const len = s.length
      if (len > 1.5) {
        s = s.uniformScale(1.5 / len)
      }
      step.x = s.x
      step.y = s.y
      step.z = s.z
      if (onFrame) {
        onFrame()
      }
    })
    try {
      await this.drag(target, step, durationMs)
    } finally {
      unsubscribe()
    }
  }
}

export type SnapRecord = {snapTime: number; nailTime: number; handleDepthAtSnap: number; rayMissAtSnap: number}

/**
 * Drags the current stand-in frame (keeping its distance from the head, like a mouse drag) until the
 * head ray through its centre lands `offX`/`offY` cm from the current centre mark, then releases.
 * Records when the frame snapped and when its nail marks appeared.
 */
export async function dragOverMark(
  ix: HangInteractor,
  id: string,
  offX: number,
  offY: number,
  durationMs: number = 1800
): Promise<SnapRecord> {
  const wall = new Wall()
  const handle = interactable(`VirtualFrame_${id}`)
  const ht = handle.getTransform()
  const rec: SnapRecord = {snapTime: -1, nailTime: -1, handleDepthAtSnap: NaN, rayMissAtSnap: NaN}
  // Aiming inside the ~5 cm trigger: a user would grab again if one drag fell short, so allow up to
  // 3 grabs (each logged). Aiming outside it: one drag only.
  const aimingToSnap = Math.sqrt(offX * offX + offY * offY) < 5
  const attempts = aimingToSnap ? 3 : 1
  for (let k = 1; k <= attempts; k++) {
    const dist = ht.getWorldPosition().distance(headPos())
    const goal = () => {
      const m = wall.localOf("CentreMark")
      const head = headPos()
      const target = wall.world(m.x + offX, m.y + offY, 0)
      return head.add(target.sub(head).normalize().uniformScale(dist))
    }
    await ix.dragTo(handle, goal, durationMs, () => recordSnap(wall, id, ht, rec))
    await frames(3)
    const hit = wall.rayHit(headPos(), ht.getWorldPosition())
    const m = wall.localOf("CentreMark")
    const miss = hit === null ? NaN : Math.sqrt((hit.x - m.x) * (hit.x - m.x) + (hit.y - m.y) * (hit.y - m.y))
    print(
      `[HangTest] drag ${id} attempt ${k}/${attempts}: aimed ${Math.sqrt(offX * offX + offY * offY).toFixed(1)} cm from the mark, ` +
        `ray now ${miss.toFixed(1)} cm from it, snapped ${rec.snapTime >= 0 ? "yes" : "no"}`
    )
    if (rec.snapTime >= 0 || !aimingToSnap) {
      break
    }
  }
  return rec
}

/** Drags the current stand-in frame to an absolute wall-local point (x, y, z) and releases. */
export async function dragToWallPoint(
  ix: HangInteractor,
  id: string,
  x: number,
  y: number,
  z: number,
  durationMs: number = 2500
): Promise<SnapRecord> {
  const wall = new Wall()
  const handle = interactable(`VirtualFrame_${id}`)
  const ht = handle.getTransform()
  const rec: SnapRecord = {snapTime: -1, nailTime: -1, handleDepthAtSnap: NaN, rayMissAtSnap: NaN}
  await ix.dragTo(handle, () => wall.world(x, y, z), durationMs, () => recordSnap(wall, id, ht, rec))
  await frames(3)
  return rec
}

function recordSnap(wall: Wall, id: string, ht: Transform, rec: SnapRecord): void {
  const now = getTime()
  if (rec.snapTime < 0 && isSnapped(wall, id)) {
    rec.snapTime = now
    const p = ht.getWorldPosition()
    rec.handleDepthAtSnap = wall.local(p).z
    const hit = wall.rayHit(headPos(), p)
    const m = wall.localOf("CentreMark")
    rec.rayMissAtSnap = hit === null ? 1e9 : Math.sqrt((hit.x - m.x) * (hit.x - m.x) + (hit.y - m.y) * (hit.y - m.y))
  }
  if (rec.snapTime >= 0 && rec.nailTime < 0 && shown(`Nail_${id}_0`)) {
    rec.nailTime = now
  }
}

/** Places the current frame over its mark (mouse-style drag), then pinches Next. */
export async function placeAndNext(ix: HangInteractor, id: string): Promise<void> {
  const wall = new Wall()
  const rec = await dragOverMark(ix, id, 1.5, 1.0)
  check(rec.snapTime >= 0, `${id} snapped while dragged over its centre mark`)
  check(isSnapped(wall, id), `${id} stays on the wall after release`)
  await pressNext(ix)
}

export async function pressNext(ix: HangInteractor): Promise<void> {
  await ix.trigger(interactable("NextButton"))
  await frames(4)
  await sleep(100)
}
