// Criterion 2: a frame with two hangers shows two nail marks at the hanger spacing.
// Current file: the middle frame shows two marks 30 cm apart, 15 cm above the line (40/2 - 5).
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {check, dragOverMark, HangInteractor, maybeObj, near, placeAndNext, shown, Wall} from "./HangTestKit"

@component
export class C2TwoHangersScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const ix = new HangInteractor()
    await placeAndNext(ix, "left")
    const rec = await dragOverMark(ix, "middle", 1.5, 1.0)
    check(rec.snapTime >= 0, "middle frame snapped")
    near(rec.nailTime - rec.snapTime, 0, 0.5, "nail marks delay after snap (s)")

    const wall = new Wall()
    const line = wall.localOf("EyeHeightLine").y
    const centre = wall.localOf("Outline_middle")
    check(shown("Nail_middle_0") && shown("Nail_middle_1"), "two nail marks shown")
    check(maybeObj("Nail_middle_2") === null, "no third nail mark")
    const a = wall.localOf("Nail_middle_0")
    const b = wall.localOf("Nail_middle_1")
    near(Math.abs(b.x - a.x), 30, 0.5, "middle nail spacing")
    near(a.y - line, 15, 0.5, "middle nail 0 height above the line")
    near(b.y - line, 15, 0.5, "middle nail 1 height above the line")
    near((a.x + b.x) / 2, centre.x, 0.5, "nails centred on the middle frame")
    near(centre.x, 0, 0.5, "middle frame centre x")
  }
}
