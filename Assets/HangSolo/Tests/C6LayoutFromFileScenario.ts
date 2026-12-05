// Criterion 6: the layout comes from Assets/Layout/hang_layout.json. Expected numbers are passed in as
// parameters (defaults = the current file, gap 5). Run again with the file's gap_cm set to 10 and
// expected_gap_cm=10, expected_first_mark_cm=-50, expected_row_cm=130: no code change in between.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {ScenarioConfig} from "Leaf.lspkg/Scenarios/scenario/ScenarioConfig"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {HangInteractor, near, placeAndNext, Wall} from "./HangTestKit"

@component
export class C6LayoutFromFileScenario extends Scenario {
  async run(config?: ScenarioConfig): Promise<void> {
    const gap = parseFloat(config?.get("expected_gap_cm") ?? "5")
    const first = parseFloat(config?.get("expected_first_mark_cm") ?? "-45")
    const row = parseFloat(config?.get("expected_row_cm") ?? "120")
    print(`[HangTest] c6 expecting gap ${gap}, first mark ${first}, row ${row}`)
    await sleep(1500)
    const wall = new Wall()
    near(wall.localOf("CentreMark").x, first, 0.5, "first centre mark x")

    const ix = new HangInteractor()
    for (const id of ["left", "middle", "right"]) {
      await placeAndNext(ix, id)
    }
    const l = wall.extents("OutlineCore_left")
    const m = wall.extents("OutlineCore_middle")
    const r = wall.extents("OutlineCore_right")
    near(m.minX - l.maxX, gap, 1, "gap left-middle")
    near(r.minX - m.maxX, gap, 1, "gap middle-right")
    near(r.maxX - l.minX, row, 1, "row width")
    near((r.maxX + l.minX) / 2, 0, 1, "row centred on the wall")
  }
}
