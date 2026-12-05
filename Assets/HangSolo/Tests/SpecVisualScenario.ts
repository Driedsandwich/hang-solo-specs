// Not a done criterion: checks the chosen visual spec in the running Lens.
// Sizes (eye-height line ~4 mm across the whole wall, 1 cm nail dots with a 2 cm nail icon just above,
// 4 cm Next button, 6 x 0.5 cm centre mark, 3 cm arrow, 2.5 cm label text), colours (#FFB347 marks,
// #FF9A1F glow edges, #FFE2B8 text, #7CFFB2 only on the summary card) and hover highlights.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {
  baseColor,
  check,
  dragOverMark,
  HangInteractor,
  interactable,
  near,
  obj,
  placeAndNext,
  shown,
  Wall,
} from "./HangTestKit"

function hexColor(h: string): vec3 {
  const n = parseInt(h.replace("#", ""), 16)
  return new vec3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255)
}

function colourIs(c: vec4, hex: string): boolean {
  const e = hexColor(hex)
  return Math.abs(c.x - e.x) < 0.01 && Math.abs(c.y - e.y) < 0.01 && Math.abs(c.z - e.z) < 0.01
}

function textOf(name: string): Text {
  return obj(name).getComponent("Component.Text") as Text
}

function walk(o: SceneObject, out: SceneObject[]): void {
  out.push(o)
  for (let i = 0; i < o.getChildrenCount(); i++) {
    walk(o.getChild(i), out)
  }
}

@component
export class SpecVisualScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const wall = new Wall()
    const ix = new HangInteractor()

    const line = wall.extents("EyeHeightLineCore")
    near(line.maxY - line.minY, 0.4, 0.05, "eye-height line thickness (cm)")
    near(line.maxX - line.minX, 250, 0.5, "eye-height line length = wall width (cm)")
    check(textOf("EyeHeightLabel").text === "eye height", "eye height label text")
    check(wall.localOf("EyeHeightLabel").x < -110, "eye height label at the left end of the line")
    near(textOf("EyeHeightLabel").size / 43.886, 1.6, 0.05, "eye height label text height (cm)")
    const mark = wall.extents("CentreMarkCore")
    near(mark.maxY - mark.minY, 6, 0.05, "centre mark height (cm)")
    near(mark.maxX - mark.minX, 0.5, 0.05, "centre mark width (cm)")
    const arrow = wall.extents("ArrowCore")
    near(arrow.maxX - arrow.minX, 3, 0.1, "arrow length (cm, pointing left)")

    await dragOverMark(ix, "left", 1.5, 1.0)
    const dot = wall.extents("NailDot_left_0")
    near(dot.maxX - dot.minX, 1, 0.05, "nail dot diameter (cm)")
    const icon = wall.extents("NailIcon_left_0")
    near(icon.maxY - icon.minY, 2, 0.05, "nail icon height (cm)")
    check(icon.minY > dot.maxY && icon.minY - dot.maxY < 0.5, "nail icon just above the dot")
    const ring = wall.extents("NextRing")
    near(ring.maxX - ring.minX, 4, 0.1, "Next button diameter (cm)")
    near(textOf("ProgressLabelText").size / 43.886, 2.5, 0.05, "progress label text height (cm)")

    check(colourIs(baseColor("EyeHeightLineCore"), "#FFB347"), "line colour #FFB347")
    check(colourIs(baseColor("OutlineCore_left"), "#FFB347"), "outline colour #FFB347")
    check(colourIs(baseColor("NailDot_left_0"), "#FFB347"), "nail colour #FFB347")
    check(colourIs(baseColor("EyeHeightLineGlow"), "#FF9A1F"), "glow edge colour #FF9A1F")
    check(colourIs(baseColor("OutlineGlow_left"), "#FF9A1F"), "outline glow colour #FF9A1F")
    const fill = textOf("ProgressLabelText").textFill.color
    check(colourIs(fill, "#FFE2B8"), "label text colour #FFE2B8")

    // Hover highlight on the Next button and on the frame.
    const next = interactable("NextButton")
    const fillBefore = baseColor("NextFill").w
    const hovering = ix.hover(next, 600)
    await sleep(300)
    const fillDuring = baseColor("NextFill").w
    const scaleDuring = obj("NextButton").getTransform().getLocalScale().x
    await hovering
    await sleep(100)
    check(fillDuring > fillBefore + 0.1 && scaleDuring > 1.05, `Next highlights when aimed at (fill ${fillBefore.toFixed(2)} -> ${fillDuring.toFixed(2)}, scale ${scaleDuring.toFixed(2)})`)
    check(Math.abs(baseColor("NextFill").w - fillBefore) < 0.01, "Next highlight clears after hover")
    const woodBefore = baseColor("FrameWood_left")
    const hoveringFrame = ix.hover(interactable("VirtualFrame_left"), 600)
    await sleep(300)
    const woodDuring = baseColor("FrameWood_left")
    await hoveringFrame
    check(woodDuring.x + woodDuring.y + woodDuring.z > woodBefore.x + woodBefore.y + woodBefore.z + 0.1, "frame brightens when aimed at")

    // Green only on the summary card.
    await ix.trigger(next)
    await sleep(200)
    for (const id of ["middle", "right"]) {
      await placeAndNext(ix, id)
    }
    check(shown("EndCard"), "summary card shown")
    const all: SceneObject[] = []
    walk(obj("HangSolo"), all)
    const green: string[] = []
    let visuals = 0
    for (const o of all) {
      const rmv = o.getComponent("Component.RenderMeshVisual") as RenderMeshVisual
      if (rmv !== null && !isNull(rmv) && rmv.mainMaterial !== null) {
        visuals++
        if (colourIs(rmv.mainPass.baseColor, "#7CFFB2")) {
          green.push(o.name)
        }
      }
    }
    print(`[HangTest] visuals scanned ${visuals}, green: ${green.join(", ")}`)
    check(visuals > 20, `scanned the Lens visuals (${visuals})`)
    check(green.length > 0 && green.every((n) => n.indexOf("EndCard") === 0), "green #7CFFB2 used only on the summary card")
  }
}
