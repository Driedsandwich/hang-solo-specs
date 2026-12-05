// Criterion 7: pinching Next dims the placed outline and nail marks (same colour, ~35% brightness) and
// shows the next centre mark; when the next frame snaps, the label reads "2 / 3" and the Next button sits
// beside it. After the third Next, "3 frames, 4 nails, level" appears on the wall and fades when pinched.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {
  baseColor,
  check,
  dragOverMark,
  HangInteractor,
  interactable,
  maybeObj,
  near,
  obj,
  pressNext,
  shown,
  Wall,
} from "./HangTestKit"

function labelText(): string {
  return (obj("ProgressLabelText").getComponent("Component.Text") as Text).text
}

function checkNextBeside(wall: Wall, id: string): void {
  const line = wall.localOf("EyeHeightLine").y
  const outline = wall.extents(`OutlineCore_${id}`)
  const next = wall.localOf("NextButton")
  near(next.y, line, 0.5, `Next on the line (${id})`)
  near(next.x - 2 - outline.maxX, 5, 1, `gap from ${id} outline to the 4 cm Next button`)
  const label = wall.localOf("ProgressLabel")
  near(label.x, (outline.minX + outline.maxX) / 2, 0.5, `label centred above ${id}`)
  near(label.y - 1.25 - outline.maxY, 3, 0.5, `label 3 cm above ${id}'s top edge`)
}

@component
export class C7NextFlowScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const ix = new HangInteractor()
    const wall = new Wall()
    check(!shown("ProgressLabel") && !shown("NextButton"), "label and Next hidden before the first snap")

    // Frame 1
    check((await dragOverMark(ix, "left", 1.5, 1.0)).snapTime >= 0, "left snapped")
    check(labelText() === "1 / 3", `label reads "1 / 3" (got "${labelText()}")`)
    checkNextBeside(wall, "left")
    const outlineBefore = baseColor("OutlineCore_left")
    const nailBefore = baseColor("NailDot_left_0")
    await pressNext(ix)
    const outlineAfter = baseColor("OutlineCore_left")
    const nailAfter = baseColor("NailDot_left_0")
    near(outlineAfter.w / outlineBefore.w, 0.35, 0.02, "placed outline brightness factor")
    near(nailAfter.w / nailBefore.w, 0.35, 0.02, "placed nail brightness factor")
    near(Math.abs(outlineAfter.x - outlineBefore.x) + Math.abs(outlineAfter.y - outlineBefore.y) + Math.abs(outlineAfter.z - outlineBefore.z), 0, 0.01, "placed outline keeps its colour (RGB change)")
    check(shown("Outline_left") && shown("Nail_left_0"), "placed outline and nail stay")
    check(maybeObj("VirtualFrame_left") === null, "placed stand-in frame removed")
    near(wall.localOf("CentreMark").x, 0, 0.5, "next centre mark at the middle frame")
    check(shown("CentreMark"), "next centre mark shown")
    check(!shown("ProgressLabel") && !shown("NextButton"), "label and Next hidden until the next snap")

    // Frame 2
    check((await dragOverMark(ix, "middle", 1.5, 1.0)).snapTime >= 0, "middle snapped")
    check(labelText() === "2 / 3", `label reads "2 / 3" (got "${labelText()}")`)
    checkNextBeside(wall, "middle")
    await pressNext(ix)

    // Frame 3
    check((await dragOverMark(ix, "right", 1.5, 1.0)).snapTime >= 0, "right snapped")
    check(labelText() === "3 / 3", `label reads "3 / 3" (got "${labelText()}")`)
    checkNextBeside(wall, "right")
    await pressNext(ix)

    // Summary card
    check(shown("EndCard"), "summary card shown after the third Next")
    const text = (obj("EndCardText").getComponent("Component.Text") as Text).text
    check(text === "3 frames, 4 nails, level", `card text "${text}"`)
    const card = wall.extents("EndCardBorder")
    const right = wall.extents("OutlineCore_right")
    near(card.minY - right.maxY, 3, 0.5, "card 3 cm above the last frame's top edge")
    near(card.maxX - card.minX, 20, 0.5, "card width")
    near(card.maxY - card.minY, 6, 0.5, "card height")
    near((card.minX + card.maxX) / 2, (right.minX + right.maxX) / 2, 0.5, "card centred over the last frame")
    check(!shown("CentreMark") && !shown("OffscreenArrow"), "no centre mark or arrow after the last frame")
    check(shown("EyeHeightLine") && shown("Outline_left") && shown("Outline_middle") && shown("Outline_right"), "line and dim outlines stay")

    await ix.trigger(interactable("EndCard"))
    await sleep(250)
    const mid = baseColor("EndCardBorder").w
    check(mid < 0.95 && mid > 0, `card fading (border alpha ${mid.toFixed(2)})`)
    await sleep(800)
    check(!shown("EndCard"), "card gone after the fade")
  }
}
