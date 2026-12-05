// Hang Solo: hang a row of frames alone, level and evenly spaced, at your own eye height.
//
// Builds everything from Assets/Layout/hang_layout.json at runtime:
//  - places the stand-in wall 1 m in front of the start position,
//  - draws the eye-height line from the head (camera) height every frame until the first frame snaps,
//  - spawns one grabbable stand-in frame at a time (standard SIK grab, translation only),
//  - snaps it flush onto the current centre mark when it comes within ~5 cm of the wall, or when the
//    head ray through its centre lands within ~5 cm of the mark on the wall (the mouse-reachable trigger),
//  - shows outline, nail marks, progress label and Next button, dims placed frames,
//  - shows the summary card at the end and an edge arrow when the current mark is out of view.
//
// Every frame is evaluated in LateUpdate, after SIK has moved the grabbed frame and after the head pose
// is final for the frame.

import {Interactable} from "SpectaclesInteractionKit.lspkg/Components/Interaction/Interactable/Interactable"
import {InteractableManipulation} from "SpectaclesInteractionKit.lspkg/Components/Interaction/InteractableManipulation/InteractableManipulation"
import {FramePlan, HangLayout, parseLayout, planRow, RowPlan, summaryText} from "./HangLayout"
import * as M from "./HangMeshes"
import * as S from "./HangStyle"

type Paint = {
  rmv?: RenderMeshVisual
  text?: Text
  base: vec4
  outlineBase?: vec4
}

/** Visuals that dim or fade together: same colour, scaled brightness (alpha). */
class PaintSet {
  private items: Paint[] = []
  private factor = 1

  add(p: Paint): Paint {
    this.items.push(p)
    this.apply(p)
    return p
  }

  setFactor(f: number): void {
    this.factor = f
    for (const p of this.items) {
      this.apply(p)
    }
  }

  getFactor(): number {
    return this.factor
  }

  private apply(p: Paint): void {
    const c = new vec4(p.base.x, p.base.y, p.base.z, p.base.w * this.factor)
    if (p.rmv) {
      p.rmv.mainPass.baseColor = c
    }
    if (p.text) {
      p.text.textFill.color = c
      if (p.outlineBase) {
        const o = p.outlineBase
        p.text.outlineSettings.fill.color = new vec4(o.x, o.y, o.z, o.w * this.factor)
      }
    }
  }
}

type FrameState = {
  plan: FramePlan
  outline: SceneObject
  outlinePaint: PaintSet
  nails: SceneObject
  nailPaint: PaintSet
  handle: SceneObject | null
  visual: SceneObject | null
  wood: Paint | null
  snapped: boolean
  revealed: boolean
  placed: boolean
}

function withAlpha(c: vec4, a: number): vec4 {
  return new vec4(c.x, c.y, c.z, a)
}

@component
export class HangSoloController extends BaseScriptComponent {
  @input
  @hint("The layout file: Assets/Layout/hang_layout.json")
  layoutAsset: JsonAsset

  @input
  @hint("Unlit, alpha-blended material cloned for every mark")
  markMaterial: Material

  @input
  @hint("The stand-in wall (plane mesh, placed at runtime 1 m ahead of the start position)")
  wall: SceneObject

  @input
  @hint("The camera (head) object")
  cameraObject: SceneObject

  private camT: Transform
  private built = false
  private failed = false

  private plan: RowPlan
  private layout: HangLayout

  // Wall basis (world): origin at the wall's centre, R to the right, U up, N out of the wall toward the user.
  private O = vec3.zero()
  private R = vec3.right()
  private U = vec3.up()
  private N = vec3.forward()
  private F0 = vec3.back()
  private wallRot = quat.quatIdentity()

  private yEye = 0
  private heightLocked = false

  private wallSpace: SceneObject
  private row: SceneObject
  private framesRoot: SceneObject
  private centreMark: SceneObject
  private progress: SceneObject
  private progressText: Text
  private nextButton: SceneObject
  private nextFill: Paint
  private endCard: SceneObject
  private cardPaint = new PaintSet()
  private cardFill: Paint
  private arrow: SceneObject

  private frames: FrameState[] = []
  private current = 0
  private finished = false
  private pendingNext = false
  private cardFadeStart = -1

  onAwake(): void {
    this.camT = this.cameraObject.getTransform()
    this.createEvent("LateUpdateEvent").bind(() => this.tick())
  }

  // ---------------------------------------------------------------- frame loop

  private tick(): void {
    if (this.failed) {
      return
    }
    if (!this.built) {
      try {
        this.build()
      } catch (e) {
        this.failed = true
        print(`[HangSolo] ERROR could not build from the layout: ${e}`)
        return
      }
    }

    if (this.pendingNext) {
      this.pendingNext = false
      this.advance()
    }

    const head = this.camT.getWorldPosition()
    if (!this.heightLocked) {
      this.setEyeHeight(this.toWall(head).y)
    }
    this.updateCurrentFrame(head)
    this.updateArrow()
    this.updateCardFade()
  }

  // ---------------------------------------------------------------- build

  private build(): void {
    this.layout = parseLayout(this.layoutAsset.getString())
    this.plan = planRow(this.layout)

    // Wall 1 m ahead of the start position, facing the user, centred left-right on it,
    // bottom edge 160 cm below the head's start height.
    const h0 = this.camT.getWorldPosition()
    let look = this.camT.back
    look = new vec3(look.x, 0, look.z)
    this.F0 = look.length > 1e-4 ? look.normalize() : new vec3(0, 0, -1)
    this.N = this.F0.uniformScale(-1)
    this.U = vec3.up()
    this.R = this.F0.cross(this.U).normalize()
    this.wallRot = quat.angleAxis(Math.atan2(this.N.x, this.N.z), vec3.up())
    const centreAboveBottom = S.WALL_HEIGHT / 2
    this.O = h0
      .add(this.F0.uniformScale(S.WALL_DISTANCE))
      .add(this.U.uniformScale(centreAboveBottom - S.WALL_BOTTOM_BELOW_HEAD))

    const wt = this.wall.getTransform()
    wt.setWorldPosition(this.O)
    wt.setWorldRotation(this.wallRot.multiply(quat.angleAxis(Math.PI / 2, vec3.right())))
    wt.setWorldScale(new vec3(S.WALL_WIDTH, 1, S.WALL_HEIGHT))

    const root = this.getSceneObject()
    this.wallSpace = this.child(root, "WallSpace")
    this.wallSpace.getTransform().setWorldPosition(this.O)
    this.wallSpace.getTransform().setWorldRotation(this.wallRot)
    this.row = this.child(this.wallSpace, "Row")
    this.framesRoot = this.child(root, "VirtualFrames")

    this.buildEyeLine()
    this.buildCentreMark()
    for (const fp of this.plan.frames) {
      this.frames.push(this.buildFrameMarks(fp))
    }
    this.buildProgressLabel()
    this.buildNextButton()
    this.buildEndCard()
    this.buildArrow()

    this.built = true
    this.showCurrent()

    const first = this.plan.frames[0]
    print(
      `[HangSolo] layout loaded: ${this.plan.frames.length} frames, gap ${this.plan.gap} cm, ` +
        `row ${this.plan.rowWidth} cm, ${this.plan.nailCount} nails, first centre mark at ${first.centerX} cm`
    )
  }

  private buildEyeLine(): void {
    const line = this.child(this.row, "EyeHeightLine")
    const set = new PaintSet()
    set.add(
      this.meshObj(
        line,
        "EyeHeightLineGlow",
        M.rectMesh(S.WALL_WIDTH, S.EYE_LINE_THICKNESS + S.GLOW_EXTRA),
        withAlpha(S.AMBER_GLOW, S.GLOW_ALPHA),
        S.RO_LINE_GLOW,
        new vec3(0, 0, S.Z_LINE - 0.05)
      )
    )
    set.add(
      this.meshObj(
        line,
        "EyeHeightLineCore",
        M.rectMesh(S.WALL_WIDTH, S.EYE_LINE_THICKNESS),
        S.AMBER,
        S.RO_LINE,
        new vec3(0, 0, S.Z_LINE)
      )
    )
    // Small label at the left end, just above the line.
    const w = 24
    this.textObj(
      line,
      "EyeHeightLabel",
      "eye height",
      S.EYE_LABEL_TEXT_HEIGHT,
      HorizontalAlignment.Left,
      new vec3(-S.WALL_WIDTH / 2 + 1.5, S.EYE_LABEL_TEXT_HEIGHT * 0.85, S.Z_LINE),
      Rect.create(0, w, -S.EYE_LABEL_TEXT_HEIGHT, S.EYE_LABEL_TEXT_HEIGHT),
      set
    )
  }

  private buildCentreMark(): void {
    this.centreMark = this.child(this.row, "CentreMark")
    const set = new PaintSet()
    set.add(
      this.meshObj(
        this.centreMark,
        "CentreMarkGlow",
        M.rectMesh(S.CENTRE_MARK_WIDTH + S.GLOW_EXTRA, S.CENTRE_MARK_HEIGHT + S.GLOW_EXTRA),
        withAlpha(S.AMBER_GLOW, S.GLOW_ALPHA),
        S.RO_LINE_GLOW,
        new vec3(0, 0, S.Z_LINE + 0.0)
      )
    )
    set.add(
      this.meshObj(
        this.centreMark,
        "CentreMarkCore",
        M.rectMesh(S.CENTRE_MARK_WIDTH, S.CENTRE_MARK_HEIGHT),
        S.AMBER,
        S.RO_LINE,
        new vec3(0, 0, S.Z_LINE + 0.05)
      )
    )
    this.centreMark.enabled = false
  }

  private buildFrameMarks(fp: FramePlan): FrameState {
    const id = fp.spec.id
    const w = fp.spec.width_cm
    const h = fp.spec.height_cm

    const outline = this.child(this.row, `Outline_${id}`)
    outline.getTransform().setLocalPosition(new vec3(fp.centerX, 0, S.Z_OUTLINE))
    const outlinePaint = new PaintSet()
    const g = S.GLOW_EXTRA
    outlinePaint.add(
      this.meshObj(
        outline,
        `OutlineGlow_${id}`,
        M.rectBorderMesh(w + g, h + g, S.OUTLINE_THICKNESS + g),
        withAlpha(S.AMBER_GLOW, S.GLOW_ALPHA),
        S.RO_OUTLINE_GLOW,
        new vec3(0, 0, -0.05)
      )
    )
    outlinePaint.add(
      this.meshObj(
        outline,
        `OutlineCore_${id}`,
        M.rectBorderMesh(w, h, S.OUTLINE_THICKNESS),
        S.AMBER,
        S.RO_OUTLINE,
        vec3.zero()
      )
    )
    outline.enabled = false

    const nails = this.child(this.row, `Nails_${id}`)
    const nailPaint = new PaintSet()
    fp.nails.forEach((nail, k) => {
      const dot = this.child(nails, `Nail_${id}_${k}`)
      dot.getTransform().setLocalPosition(new vec3(nail.x, nail.aboveLine, S.Z_NAIL))
      nailPaint.add(
        this.meshObj(
          dot,
          `NailGlow_${id}_${k}`,
          M.discMesh((S.NAIL_DOT_DIAMETER + 0.7) / 2),
          withAlpha(S.AMBER_GLOW, S.GLOW_ALPHA),
          S.RO_NAIL_GLOW,
          new vec3(0, 0, -0.05)
        )
      )
      nailPaint.add(
        this.meshObj(dot, `NailDot_${id}_${k}`, M.discMesh(S.NAIL_DOT_DIAMETER / 2), S.AMBER, S.RO_NAIL, vec3.zero())
      )
      const icon = this.meshObj(
        nails,
        `NailIcon_${id}_${k}`,
        M.nailIconMesh(S.NAIL_ICON_WIDTH, S.NAIL_ICON_HEIGHT),
        S.AMBER,
        S.RO_NAIL,
        new vec3(nail.x, nail.aboveLine + S.NAIL_DOT_DIAMETER / 2 + 0.3, S.Z_NAIL)
      )
      nailPaint.add(icon)
    })
    nails.enabled = false

    return {
      plan: fp,
      outline,
      outlinePaint,
      nails,
      nailPaint,
      handle: null,
      visual: null,
      wood: null,
      snapped: false,
      revealed: false,
      placed: false,
    }
  }

  private buildProgressLabel(): void {
    this.progress = this.child(this.row, "ProgressLabel")
    const set = new PaintSet()
    this.progressText = this.textObj(
      this.progress,
      "ProgressLabelText",
      "",
      S.LABEL_TEXT_HEIGHT,
      HorizontalAlignment.Center,
      vec3.zero(),
      Rect.create(-12, 12, -S.LABEL_TEXT_HEIGHT, S.LABEL_TEXT_HEIGHT),
      set
    )
    this.progress.enabled = false
  }

  private buildNextButton(): void {
    this.nextButton = this.child(this.row, "NextButton")
    const r = S.NEXT_BUTTON_DIAMETER / 2
    this.addBoxCollider(this.nextButton, new vec3(S.NEXT_BUTTON_DIAMETER + 0.6, S.NEXT_BUTTON_DIAMETER + 0.6, 2))
    const interactable = this.nextButton.createComponent(Interactable.getTypeName()) as Interactable
    const set = new PaintSet()
    this.nextFill = set.add(
      this.meshObj(this.nextButton, "NextFill", M.discMesh(r - 0.4), withAlpha(S.AMBER, 0.12), S.RO_UI_FILL, new vec3(0, 0, -0.1))
    )
    set.add(
      this.meshObj(
        this.nextButton,
        "NextGlow",
        M.ringMesh(r + 0.35, r - 0.65),
        withAlpha(S.AMBER_GLOW, S.GLOW_ALPHA),
        S.RO_UI_GLOW,
        new vec3(0, 0, -0.05)
      )
    )
    set.add(this.meshObj(this.nextButton, "NextRing", M.ringMesh(r, r - 0.4), S.AMBER, S.RO_UI, vec3.zero()))
    this.textObj(
      this.nextButton,
      "NextText",
      "Next",
      1.15,
      HorizontalAlignment.Center,
      new vec3(0, 0, 0.05),
      Rect.create(-r, r, -r, r),
      set
    )

    interactable.onHoverEnter.add(() => this.setHover(this.nextButton, this.nextFill, 0.35, true))
    interactable.onHoverExit.add(() => this.setHover(this.nextButton, this.nextFill, 0.12, false))
    interactable.onTriggerEnd.add(() => {
      if (this.nextButton.enabled) {
        this.pendingNext = true
      }
    })
    this.nextButton.enabled = false
  }

  private buildEndCard(): void {
    this.endCard = this.child(this.row, "EndCard")
    const w = S.END_CARD_WIDTH
    const h = S.END_CARD_HEIGHT
    this.addBoxCollider(this.endCard, new vec3(w, h, 2))
    const interactable = this.endCard.createComponent(Interactable.getTypeName()) as Interactable
    this.cardFill = this.cardPaint.add(
      this.meshObj(this.endCard, "EndCardFill", M.rectMesh(w - 0.7, h - 0.7), withAlpha(S.TEXT_LIGHT, 0.08), S.RO_UI_FILL, new vec3(0, 0, -0.1))
    )
    const g = S.GLOW_EXTRA
    this.cardPaint.add(
      this.meshObj(
        this.endCard,
        "EndCardGlow",
        M.rectBorderMesh(w + g, h + g, 0.35 + g),
        withAlpha(S.ACCENT_GREEN, 0.4),
        S.RO_UI_GLOW,
        new vec3(0, 0, -0.05)
      )
    )
    this.cardPaint.add(
      this.meshObj(this.endCard, "EndCardBorder", M.rectBorderMesh(w, h, 0.35), S.ACCENT_GREEN, S.RO_UI, vec3.zero())
    )
    const text = this.textObj(
      this.endCard,
      "EndCardText",
      summaryText(this.plan),
      1.7,
      HorizontalAlignment.Center,
      new vec3(0, 0, 0.05),
      Rect.create(-w / 2 + 1, w / 2 - 1, -h / 2 + 0.8, h / 2 - 0.8),
      this.cardPaint
    )
    text.sizeToFit = true

    interactable.onHoverEnter.add(() => this.setHover(this.endCard, this.cardFill, 0.18, true))
    interactable.onHoverExit.add(() => this.setHover(this.endCard, this.cardFill, 0.08, false))
    interactable.onTriggerEnd.add(() => {
      if (this.endCard.enabled && this.cardFadeStart < 0) {
        this.cardFadeStart = getTime()
        print("[HangSolo] summary card pinched: fading")
      }
    })
    this.endCard.enabled = false
  }

  private buildArrow(): void {
    this.arrow = this.child(this.getSceneObject(), "OffscreenArrow")
    const set = new PaintSet()
    set.add(
      this.meshObj(this.arrow, "ArrowGlow", M.arrowMesh(S.ARROW_LENGTH * 1.35), withAlpha(S.AMBER_GLOW, S.GLOW_ALPHA), S.RO_ARROW_GLOW, new vec3(0, 0, -0.05))
    )
    set.add(this.meshObj(this.arrow, "ArrowCore", M.arrowMesh(S.ARROW_LENGTH), S.AMBER, S.RO_ARROW, vec3.zero()))
    this.arrow.enabled = false
  }

  // ---------------------------------------------------------------- flow

  /** Shows the current centre mark and spawns the current stand-in frame in front of the head. */
  private showCurrent(): void {
    const fs = this.frames[this.current]
    this.centreMark.getTransform().setLocalPosition(new vec3(fs.plan.centerX, 0, 0))
    this.centreMark.enabled = true
    this.spawnFrame(fs)
  }

  private spawnFrame(fs: FrameState): void {
    const id = fs.plan.spec.id
    const w = fs.plan.spec.width_cm
    const h = fs.plan.spec.height_cm

    // About 60 cm in front of the head and 15 cm below it, in the direction the head faces now.
    const head = this.camT.getWorldPosition()
    let look = this.camT.back
    look = new vec3(look.x, 0, look.z)
    look = look.length > 1e-4 ? look.normalize() : this.F0
    const pos = head.add(look.uniformScale(S.FRAME_SPAWN_AHEAD)).add(vec3.up().uniformScale(-S.FRAME_SPAWN_BELOW))
    const facing = look.uniformScale(-1)
    const rot = quat.angleAxis(Math.atan2(facing.x, facing.z), vec3.up())

    const handle = this.child(this.framesRoot, `VirtualFrame_${id}`)
    handle.getTransform().setWorldPosition(pos)
    handle.getTransform().setWorldRotation(rot)
    // The whole rectangle can be grabbed, not just the border.
    this.addBoxCollider(handle, new vec3(w, h, 2))
    const interactable = handle.createComponent(Interactable.getTypeName()) as Interactable
    const manip = handle.createComponent(InteractableManipulation.getTypeName()) as InteractableManipulation
    manip.setNewInteractable(interactable)
    manip.setCanScale(false)
    manip.setCanRotate(false)

    const visual = this.child(handle, `FrameVisual_${id}`)
    const wood = this.meshObj(visual, `FrameWood_${id}`, M.rectBorderMesh(w, h, S.FRAME_BORDER), S.WOOD, S.RO_FRAME, vec3.zero())
    wood.rmv.mainPass.baseColor = S.WOOD

    interactable.onHoverEnter.add(() => {
      if (!isNull(wood.rmv)) {
        wood.rmv.mainPass.baseColor = S.WOOD_HOVER
      }
    })
    interactable.onHoverExit.add(() => {
      if (!isNull(wood.rmv)) {
        wood.rmv.mainPass.baseColor = S.WOOD
      }
    })
    // Releasing while snapped leaves it on the wall.
    manip.onManipulationEnd.add(() => {
      if (fs.snapped && fs.handle !== null) {
        const t = fs.handle.getTransform()
        t.setWorldPosition(this.fromWall(fs.plan.centerX, this.yEye, S.Z_FRAME))
        t.setWorldRotation(this.wallRot)
        print(`[HangSolo] released ${id} while snapped: left on the wall`)
      }
    })

    fs.handle = handle
    fs.visual = visual
    fs.wood = wood
    fs.snapped = false
  }

  private updateCurrentFrame(head: vec3): void {
    if (this.finished) {
      return
    }
    const fs = this.frames[this.current]
    if (fs.handle === null || fs.visual === null) {
      return
    }
    const p = fs.handle.getTransform().getWorldPosition()
    const local = this.toWall(p)
    const markX = fs.plan.centerX
    const markY = this.yEye
    const limit = fs.snapped ? S.UNSNAP_DISTANCE : S.SNAP_DISTANCE

    // Trigger A: the frame is within ~5 cm of the wall (or pushed into it), over the wall.
    const nearWall =
      local.z <= limit &&
      local.z >= -25 &&
      Math.abs(local.x) <= S.WALL_WIDTH / 2 + limit &&
      Math.abs(local.y) <= S.WALL_HEIGHT / 2 + limit

    // Trigger B: the ray from the head through the frame centre lands within ~5 cm of the mark.
    let overMark = false
    const dir = p.sub(head)
    const denom = dir.dot(this.N)
    if (denom < -1e-6) {
      const t = this.O.sub(head).dot(this.N) / denom
      if (t > 0) {
        const hit = this.toWall(head.add(dir.uniformScale(t)))
        overMark = Math.sqrt((hit.x - markX) * (hit.x - markX) + (hit.y - markY) * (hit.y - markY)) <= limit
      }
    }

    const snapNow = nearWall || overMark
    if (snapNow && !fs.snapped) {
      this.onSnap(fs, nearWall ? "near the wall" : "over the centre mark")
    } else if (!snapNow && fs.snapped) {
      print(`[HangSolo] unsnapped ${fs.plan.spec.id}`)
    }
    fs.snapped = snapNow

    const vt = fs.visual.getTransform()
    if (snapNow) {
      vt.setWorldPosition(this.fromWall(markX, markY, S.Z_FRAME))
      vt.setWorldRotation(this.wallRot)
    } else {
      vt.setLocalPosition(vec3.zero())
      vt.setLocalRotation(quat.quatIdentity())
    }
  }

  private onSnap(fs: FrameState, why: string): void {
    if (!this.heightLocked) {
      this.heightLocked = true
      print(`[HangSolo] eye height locked to the wall at ${this.yEye.toFixed(2)} cm above the wall centre`)
    }
    print(`[HangSolo] snapped ${fs.plan.spec.id} (${why})`)
    if (!fs.revealed) {
      fs.revealed = true
      fs.outline.enabled = true
      fs.nails.enabled = true
      const n = this.plan.frames.length
      this.progressText.text = `${fs.plan.index + 1} / ${n}`
      this.progress
        .getTransform()
        .setLocalPosition(
          new vec3(fs.plan.centerX, fs.plan.topAboveLine + S.LABEL_GAP_ABOVE_FRAME + S.LABEL_TEXT_HEIGHT / 2, S.Z_UI)
        )
      this.progress.enabled = true
      this.nextButton
        .getTransform()
        .setLocalPosition(new vec3(fs.plan.right + S.NEXT_BUTTON_GAP + S.NEXT_BUTTON_DIAMETER / 2, 0, S.Z_UI))
      this.nextButton.enabled = true
    }
  }

  /** Next: dim the placed frame, remove its stand-in, move on to the next frame or the summary card. */
  private advance(): void {
    if (this.finished) {
      return
    }
    const fs = this.frames[this.current]
    if (!fs.revealed) {
      return
    }
    fs.placed = true
    fs.outlinePaint.setFactor(S.DIM_FACTOR)
    fs.nailPaint.setFactor(S.DIM_FACTOR)
    if (fs.handle !== null) {
      fs.handle.destroy()
    }
    fs.handle = null
    fs.visual = null
    fs.wood = null
    fs.snapped = false
    this.progress.enabled = false
    this.nextButton.enabled = false
    this.setHover(this.nextButton, this.nextFill, 0.12, false)
    print(`[HangSolo] next: ${fs.plan.spec.id} placed`)

    this.current++
    if (this.current < this.frames.length) {
      this.showCurrent()
    } else {
      this.finished = true
      this.centreMark.enabled = false
      const last = this.plan.frames[this.plan.frames.length - 1]
      this.endCard
        .getTransform()
        .setLocalPosition(
          new vec3(last.centerX, last.topAboveLine + S.LABEL_GAP_ABOVE_FRAME + S.END_CARD_HEIGHT / 2, S.Z_UI)
        )
      this.endCard.enabled = true
      print(`[HangSolo] done: ${summaryText(this.plan)}`)
    }
  }

  private updateArrow(): void {
    if (this.finished || !this.centreMark.enabled) {
      this.arrow.enabled = false
      return
    }
    const target = this.centreMark.getTransform().getWorldPosition()
    const v = this.camT.getInvertedWorldTransform().multiplyPoint(target)
    const ahead = -v.z
    const halfW = Math.tan(((S.VIEW_WIDTH_DEG / 2) * Math.PI) / 180)
    const halfH = Math.tan(((S.VIEW_HEIGHT_DEG / 2) * Math.PI) / 180)
    let dx: number
    let dy: number
    let inView: boolean
    if (ahead > 0.01) {
      dx = v.x / ahead
      dy = v.y / ahead
      inView = Math.abs(dx) <= halfW && Math.abs(dy) <= halfH
    } else {
      dx = v.x
      dy = v.y
      inView = false
      if (Math.abs(dx) + Math.abs(dy) < 1e-6) {
        dx = 1
      }
    }
    if (inView) {
      this.arrow.enabled = false
      return
    }
    const len = Math.sqrt(dx * dx + dy * dy)
    const ux = dx / len
    const uy = dy / len
    const insetW = Math.tan(((S.VIEW_WIDTH_DEG / 2 - S.ARROW_INSET_DEG) * Math.PI) / 180)
    const insetH = Math.tan(((S.VIEW_HEIGHT_DEG / 2 - S.ARROW_INSET_DEG) * Math.PI) / 180)
    const sx = Math.abs(ux) > 1e-6 ? insetW / Math.abs(ux) : 1e9
    const sy = Math.abs(uy) > 1e-6 ? insetH / Math.abs(uy) : 1e9
    const s = Math.min(sx, sy)
    // About 80 cm out, but never behind the wall: when the user stands close to the wall (hammering),
    // keep the arrow 5 cm in front of it (and no closer than 30 cm to the eyes).
    const local = new vec3(ux * s, uy * s, -1)
    const camWorld = this.camT.getWorldTransform()
    const head = this.camT.getWorldPosition()
    const dirWorld = camWorld.multiplyPoint(local).sub(head).normalize()
    let d = S.ARROW_DISTANCE
    const denom = dirWorld.dot(this.N)
    if (denom < -1e-6) {
      const toWall = this.O.sub(head).dot(this.N) / denom
      if (toWall > 0) {
        d = Math.max(S.ARROW_MIN_DISTANCE, Math.min(S.ARROW_DISTANCE, toWall - S.ARROW_WALL_CLEARANCE))
      }
    }
    const at = this.arrow.getTransform()
    at.setWorldPosition(head.add(dirWorld.uniformScale(d)))
    at.setWorldRotation(this.camT.getWorldRotation().multiply(quat.angleAxis(Math.atan2(uy, ux), vec3.forward())))
    this.arrow.enabled = true
  }

  private updateCardFade(): void {
    if (this.cardFadeStart < 0 || !this.endCard.enabled) {
      return
    }
    const f = 1 - (getTime() - this.cardFadeStart) / 0.6
    if (f <= 0) {
      this.cardPaint.setFactor(0)
      this.endCard.enabled = false
      print("[HangSolo] summary card faded")
    } else {
      this.cardPaint.setFactor(f)
    }
  }

  // ---------------------------------------------------------------- helpers

  private setEyeHeight(y: number): void {
    this.yEye = y
    this.row.getTransform().setLocalPosition(new vec3(0, y, 0))
  }

  private toWall(p: vec3): vec3 {
    const v = p.sub(this.O)
    return new vec3(v.dot(this.R), v.dot(this.U), v.dot(this.N))
  }

  private fromWall(x: number, y: number, z: number): vec3 {
    return this.O.add(this.R.uniformScale(x)).add(this.U.uniformScale(y)).add(this.N.uniformScale(z))
  }

  private setHover(obj: SceneObject, fill: Paint, fillAlpha: number, on: boolean): void {
    fill.base = withAlpha(fill.base, fillAlpha)
    if (!isNull(fill.rmv)) {
      const c = fill.rmv.mainPass.baseColor
      fill.rmv.mainPass.baseColor = new vec4(c.x, c.y, c.z, fillAlpha)
    }
    obj.getTransform().setLocalScale(vec3.one().uniformScale(on ? 1.08 : 1))
  }

  private child(parent: SceneObject, name: string): SceneObject {
    const o = global.scene.createSceneObject(name)
    o.setParent(parent)
    return o
  }

  private addBoxCollider(obj: SceneObject, size: vec3): ColliderComponent {
    const col = obj.createComponent("Physics.ColliderComponent") as ColliderComponent
    col.fitVisual = false
    const box = Shape.createBoxShape()
    box.size = size
    col.shape = box
    return col
  }

  private meshObj(
    parent: SceneObject,
    name: string,
    mesh: RenderMesh,
    color: vec4,
    renderOrder: number,
    localPos: vec3
  ): Paint {
    const o = this.child(parent, name)
    o.getTransform().setLocalPosition(localPos)
    const rmv = o.createComponent("Component.RenderMeshVisual") as RenderMeshVisual
    rmv.mesh = mesh
    rmv.mainMaterial = this.markMaterial.clone()
    rmv.setRenderOrder(renderOrder)
    rmv.mainPass.baseColor = color
    return {rmv, base: color}
  }

  private textObj(
    parent: SceneObject,
    name: string,
    value: string,
    heightCm: number,
    align: HorizontalAlignment,
    localPos: vec3,
    rect: Rect,
    set: PaintSet
  ): Text {
    const o = this.child(parent, name)
    o.getTransform().setLocalPosition(localPos)
    const t = o.createComponent("Component.Text") as Text
    t.text = value
    t.size = S.textSizeForCm(heightCm)
    t.horizontalAlignment = align
    t.verticalAlignment = VerticalAlignment.Center
    t.layoutRect = rect
    t.depthTest = true
    t.setRenderOrder(S.RO_TEXT)
    t.outlineSettings.enabled = true
    t.outlineSettings.size = 0.12
    const outlineBase = withAlpha(S.AMBER_GLOW, 0.9)
    set.add({text: t, base: S.TEXT_LIGHT, outlineBase})
    return t
  }
}
