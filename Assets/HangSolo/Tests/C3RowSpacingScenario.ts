// Criterion 3: after all three frames are placed, neighbouring outlines are 5 cm apart (within 1 cm),
// the row is 120 cm wide and centred left-right on the wall, and the row's centre is on the line.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {HangInteractor, near, placeAndNext, Wall} from "./HangTestKit"

@component
export class C3RowSpacingScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const ix = new HangInteractor()
    for (const id of ["left", "middle", "right"]) {
      await placeAndNext(ix, id)
    }
    const wall = new Wall()
    const line = wall.localOf("EyeHeightLine").y
    const l = wall.extents("OutlineCore_left")
    const m = wall.extents("OutlineCore_middle")
    const r = wall.extents("OutlineCore_right")
    near(l.maxX - l.minX, 30, 0.5, "left outline width")
    near(m.maxX - m.minX, 50, 0.5, "middle outline width")
    near(r.maxX - r.minX, 30, 0.5, "right outline width")
    near(m.minX - l.maxX, 5, 1, "gap left-middle")
    near(r.minX - m.maxX, 5, 1, "gap middle-right")
    near(r.maxX - l.minX, 120, 1, "row width")
    near((r.maxX + l.minX) / 2, 0, 1, "row centre x vs wall centre")
    near((l.minY + l.maxY) / 2, line, 0.5, "left outline centre on the line")
    near((m.minY + m.maxY) / 2, line, 0.5, "middle outline centre on the line")
    near((r.minY + r.maxY) / 2, line, 0.5, "right outline centre on the line")
  }
}
