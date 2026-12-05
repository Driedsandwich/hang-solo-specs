// Criterion 5: at the start, facing the wall's centre, the first centre mark (-45 cm) is about 24 deg to
// the left, outside the glasses' narrow view (about 32 x 37 deg), so an arrow at the edge of the view
// points left; turning left to face it makes the arrow go away.
import {Scenario} from "Leaf.lspkg/Scenarios/scenario/Scenario"
import {sleep} from "Leaf.lspkg/Utils/common/Utils"
import {check, HeadDriver, near, obj, shown, toHead, Wall, worldPos} from "./HangTestKit"

function inHead(p: vec3): vec3 {
  return toHead(p)
}

function arrowState(): {dirX: number; dirY: number; angleDeg: number} {
  const t = obj("OffscreenArrow").getTransform()
  const tip = inHead(t.getWorldPosition().add(t.right.uniformScale(1)))
  const base = inHead(t.getWorldPosition())
  const d = tip.sub(base).normalize()
  const angleDeg = (Math.atan2(Math.sqrt(base.x * base.x + base.y * base.y), -base.z) * 180) / Math.PI
  return {dirX: d.x, dirY: d.y, angleDeg}
}

@component
export class C5OffscreenArrowScenario extends Scenario {
  async run(): Promise<void> {
    await sleep(1500)
    const head = new HeadDriver(this)
    try {
      const m = inHead(worldPos("CentreMark"))
      const markYaw = (Math.atan2(-m.x, -m.z) * 180) / Math.PI
      near(markYaw, 24.2, 1, "first centre mark angle to the left (deg)")

      check(shown("OffscreenArrow"), "arrow shown while the mark is out of view")
      const a = arrowState()
      check(a.dirX < -0.9, `arrow points left (dir x ${a.dirX.toFixed(2)})`)
      check(a.angleDeg > 10 && a.angleDeg <= 16, `arrow sits at the edge of the narrow view (${a.angleDeg.toFixed(1)} deg off centre)`)

      await head.setYaw(markYaw)
      await sleep(100)
      check(!shown("OffscreenArrow"), "arrow gone after turning to face the mark")

      await head.setYaw(0)
      await sleep(100)
      check(shown("OffscreenArrow"), "arrow back after turning away again")
      check(arrowState().dirX < -0.9, "arrow points left again")

      await head.setYaw(-40)
      await sleep(100)
      check(shown("OffscreenArrow") && arrowState().dirX < -0.9, "turning right: arrow still points left")

      // Standing close to the wall (hammering): the arrow must stay in front of the wall.
      await head.setYaw(0)
      await head.setOffset(new vec3(0, 0, -60))
      await sleep(100)
      const wall = new Wall()
      const arrowZ = wall.localOf("OffscreenArrow").z
      check(shown("OffscreenArrow"), "40 cm from the wall: arrow shown (mark is far to the left)")
      check(arrowZ > 0, `40 cm from the wall: arrow in front of the wall (${arrowZ.toFixed(1)} cm)`)
      check(arrowState().dirX < -0.9, "40 cm from the wall: arrow points left")
    } finally {
      head.stop()
    }
  }
}
