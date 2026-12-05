// Criterion 1 (mouse-reachable trigger): dragging the frame so the head ray through its centre lands
// on the current centre mark snaps it flush onto the mark; its nail mark appears within 0.5 s,
// 16 cm above the line at the frame's centre (left frame: 40/2 - 4). The drag keeps the frame at its
// distance from the head, like a mouse drag, so only the on-wall trigger can fire.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {
  cameraT,
  check,
  dragOverMark,
  dragToWallPoint,
  frameOnMark,
  HangInteractor,
  isSnapped,
  near,
  shown,
  Wall,
} from "./HangTestKit"

@component
export class C1aSnapOverMarkScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const ix = new HangInteractor()
    const wall = new Wall()
    const line = wall.localOf("EyeHeightLine").y
    const mark = wall.localOf("CentreMark")
    near(mark.x, -45, 0.5, "first centre mark x (cm from wall centre)")
    near(mark.y, line, 0.5, "first centre mark on the eye-height line")

    // 1. Ray lands 12 cm right of the mark: no snap.
    const miss = await dragOverMark(ix, "left", 12, 0)
    check(miss.snapTime < 0, "no snap when the ray lands 12 cm from the mark")
    check(!shown("Outline_left"), "outline hidden before any snap")
    const off = frameOnMark(wall, "left")
    check(off !== null && off.depth > 20, "frame still in front of the wall (not snapped)")

    // 2. Ray lands about 1.8 cm from the mark: snaps while dragged.
    const rec = await dragOverMark(ix, "left", 1.5, 1.0)
    check(rec.snapTime >= 0, "snapped while dragged over the mark")
    check(rec.handleDepthAtSnap > 20, `grabbed frame still ${rec.handleDepthAtSnap.toFixed(1)} cm from the wall at snap: the on-wall ray trigger fired, not the depth one`)
    check(rec.nailTime >= 0, "nail mark appeared")
    near(rec.nailTime - rec.snapTime, 0, 0.5, "nail mark delay after snap (s)")

    const on = frameOnMark(wall, "left")
    check(on !== null, "frame visual exists")
    near(on.inPlane, 0, 0.5, "frame centre to centre mark (cm, on the wall)")
    near(on.depth, 0.6, 0.5, "frame depth from wall (flush)")
    check(isSnapped(wall, "left"), "released while snapped: frame stays on the wall")

    const nail = wall.localOf("Nail_left_0")
    near(nail.y - line, 16, 0.5, "left nail height above the line")
    near(nail.x, mark.x, 0.5, "left nail x = frame centre")
    check(shown("Outline_left") && shown("NailIcon_left_0"), "outline and nail icon shown")

    // 3. Pull it off the wall and away from the mark: it unsnaps, but the marks stay until Next.
    await dragToWallPoint(ix, "left", mark.x + 30, line - 12, 25)
    check(!isSnapped(wall, "left"), "unsnaps when neither trigger holds")
    check(shown("Outline_left") && shown("Nail_left_0") && shown("NextButton"), "outline, nail and Next stay until Next")
    print(`[HangTest] head at ${cameraT().getWorldPosition()}`)
  }
}
