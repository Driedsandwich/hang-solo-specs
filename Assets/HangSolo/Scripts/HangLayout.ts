// Reads the layout file (Assets/Layout/hang_layout.json) and computes the row geometry.
// Nothing about the frames is hard-coded: every number comes from the file.
// Coordinates are wall-local centimetres: x to the right of the wall's centre,
// y up from the eye-height line.

export type HangFrameSpec = {
  id: string
  width_cm: number
  height_cm: number
  hanger_drop_cm: number
  hangers: number
  hanger_spacing_cm?: number
}

export type HangLayout = {
  gap_cm: number
  row_center: string
  frames: HangFrameSpec[]
}

export type NailPlan = {
  /** Wall-local x of the nail. */
  x: number
  /** Height of the nail above the eye-height line. */
  aboveLine: number
}

export type FramePlan = {
  spec: HangFrameSpec
  index: number
  /** Wall-local x of the frame's centre. The centre sits on the eye-height line. */
  centerX: number
  left: number
  right: number
  /** Height of the frame's top edge above the eye-height line. */
  topAboveLine: number
  nails: NailPlan[]
}

export type RowPlan = {
  gap: number
  rowWidth: number
  nailCount: number
  frames: FramePlan[]
}

function requireNumber(value: unknown, what: string): number {
  if (typeof value !== "number" || !isFinite(value)) {
    throw new Error(`hang_layout.json: ${what} must be a number`)
  }
  return value
}

/** Parses and checks the layout text. Throws with a readable message if the file is wrong. */
export function parseLayout(text: string): HangLayout {
  let raw: any
  try {
    raw = JSON.parse(text)
  } catch (e) {
    throw new Error(`hang_layout.json is not valid JSON: ${e}`)
  }
  const gap = requireNumber(raw.gap_cm, "gap_cm")
  if (gap < 0) {
    throw new Error("hang_layout.json: gap_cm must be 0 or more")
  }
  if (raw.row_center !== undefined && raw.row_center !== "eye_height") {
    throw new Error(`hang_layout.json: row_center "${raw.row_center}" is not supported (only "eye_height")`)
  }
  if (!Array.isArray(raw.frames) || raw.frames.length === 0) {
    throw new Error("hang_layout.json: frames must be a non-empty list")
  }
  const frames: HangFrameSpec[] = raw.frames.map((f: any, i: number) => {
    const where = `frames[${i}]`
    const spec: HangFrameSpec = {
      id: typeof f.id === "string" && f.id.length > 0 ? f.id : `frame${i + 1}`,
      width_cm: requireNumber(f.width_cm, `${where}.width_cm`),
      height_cm: requireNumber(f.height_cm, `${where}.height_cm`),
      hanger_drop_cm: requireNumber(f.hanger_drop_cm, `${where}.hanger_drop_cm`),
      hangers: requireNumber(f.hangers, `${where}.hangers`),
    }
    if (spec.width_cm <= 0 || spec.height_cm <= 0) {
      throw new Error(`hang_layout.json: ${where} needs a positive width and height`)
    }
    if (spec.hangers !== 1 && spec.hangers !== 2) {
      throw new Error(`hang_layout.json: ${where}.hangers must be 1 or 2`)
    }
    if (spec.hangers === 2) {
      spec.hanger_spacing_cm = requireNumber(f.hanger_spacing_cm, `${where}.hanger_spacing_cm`)
    }
    return spec
  })
  return {gap_cm: gap, row_center: "eye_height", frames}
}

/** Row centred left-right on the wall, every frame centre on the eye-height line. */
export function planRow(layout: HangLayout): RowPlan {
  const n = layout.frames.length
  const rowWidth = layout.frames.reduce((sum, f) => sum + f.width_cm, 0) + layout.gap_cm * (n - 1)
  let cursor = -rowWidth / 2
  let nailCount = 0
  const frames: FramePlan[] = layout.frames.map((spec, index) => {
    const left = cursor
    const right = cursor + spec.width_cm
    const centerX = (left + right) / 2
    cursor = right + layout.gap_cm
    const aboveLine = spec.height_cm / 2 - spec.hanger_drop_cm
    const nails: NailPlan[] =
      spec.hangers === 2
        ? [
            {x: centerX - (spec.hanger_spacing_cm as number) / 2, aboveLine},
            {x: centerX + (spec.hanger_spacing_cm as number) / 2, aboveLine},
          ]
        : [{x: centerX, aboveLine}]
    nailCount += nails.length
    return {spec, index, centerX, left, right, topAboveLine: spec.height_cm / 2, nails}
  })
  return {gap: layout.gap_cm, rowWidth, nailCount, frames}
}

/** "3 frames, 4 nails, level" */
export function summaryText(plan: RowPlan): string {
  const n = plan.frames.length
  const m = plan.nailCount
  return `${n} frame${n === 1 ? "" : "s"}, ${m} nail${m === 1 ? "" : "s"}, level`
}
