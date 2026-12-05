// Criterion 4: before the first frame snaps, raising or lowering the head moves the eye-height line and
// the first centre mark by the same amount (within 0.5 cm). After the first frame snaps, moving the
// head moves nothing on the wall (line, current centre mark, nail marks, outlines within 0.5 cm).
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {check, dragOverMark, HangInteractor, HeadDriver, headPos, near, Wall} from "./HangTestKit"

@component
export class C4EyeHeightScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const head = new HeadDriver(this)
    try {
      const wall = new Wall()
      const y = () => ({
        head: wall.local(headPos()).y,
        line: wall.localOf("EyeHeightLine").y,
        mark: wall.localOf("CentreMark").y,
      })
      const s0 = y()
      near(s0.line, s0.head, 0.5, "line at head height before snap")

      for (const d of [12, -9, 6]) {
        await head.setHeight(d)
        const s = y()
        near(s.head - s0.head, d, 0.01, `head moved ${d} cm`)
        near(s.line - s0.line, d, 0.5, `line follows head (${d} cm)`)
        near(s.mark - s0.mark, d, 0.5, `first centre mark follows head (${d} cm)`)
      }

      // Snap the first frame with the head 6 cm up: the height locks to the wall.
      const ix = new HangInteractor()
      const rec = await dragOverMark(ix, "left", 1.5, 1.0)
      check(rec.snapTime >= 0, "first frame snapped")
      const names = ["EyeHeightLine", "CentreMark", "Nail_left_0", "Outline_left", "FrameVisual_left"]
      const before = names.map((n) => wall.localOf(n))
      for (const d of [21, -12, 0]) {
        await head.setHeight(d)
        await sleep(200)
        near(wall.local(headPos()).y - s0.head, d, 0.01, `head moved ${d} cm after lock`)
        names.forEach((name, i) => {
          near(wall.localOf(name).distance(before[i]), 0, 0.5, `${name} stays put after lock (head ${d} cm)`)
        })
      }
    } finally {
      head.stop()
    }
  }
}
