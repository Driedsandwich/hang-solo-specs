// Criterion 1 (depth trigger): bringing the frame within about 5 cm of the wall, away from the mark,
// snaps it flush onto the current centre mark; the nail mark appears within 0.5 s.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {check, dragToWallPoint, frameOnMark, HangInteractor, isSnapped, near, Wall} from "./HangTestKit"

@component
export class C1bSnapNearWallScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const ix = new HangInteractor()
    const wall = new Wall()
    const line = wall.localOf("EyeHeightLine").y
    const mark = wall.localOf("CentreMark")

    // Target: 3 cm in front of the wall, 25 cm right of and 10 cm below the mark.
    const rec = await dragToWallPoint(ix, "left", mark.x + 25, line - 10, 3, 3000)
    check(rec.snapTime >= 0, "snapped when brought near the wall")
    check(rec.handleDepthAtSnap <= 5.0 && rec.handleDepthAtSnap >= -25, `frame within 5 cm of the wall at snap (${rec.handleDepthAtSnap.toFixed(2)} cm)`)
    check(rec.rayMissAtSnap > 5, `head ray was not over the mark at snap (${rec.rayMissAtSnap.toFixed(1)} cm away): depth trigger`)
    near(rec.nailTime - rec.snapTime, 0, 0.5, "nail mark delay after snap (s)")

    const on = frameOnMark(wall, "left")
    check(on !== null, "frame visual exists")
    near(on.inPlane, 0, 0.5, "frame centre to centre mark (cm, on the wall)")
    near(on.depth, 0.6, 0.5, "frame depth from wall (flush)")
    check(isSnapped(wall, "left"), "released while snapped: frame stays on the wall")
    const nail = wall.localOf("Nail_left_0")
    near(nail.y - line, 16, 0.5, "left nail height above the line")
    near(nail.x, mark.x, 0.5, "left nail x = frame centre")
  }
}
