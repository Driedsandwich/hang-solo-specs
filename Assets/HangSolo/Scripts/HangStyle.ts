// Hang Solo visual spec and real-world sizes. All lengths are centimetres.
// Colours come from the chosen mockup: warm amber lines and marks, darker amber glow edges,
// light text, and one green accent used only on the final summary card.

function hex(h: string, a: number = 1): vec4 {
  const n = parseInt(h.replace("#", ""), 16)
  return new vec4(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, a)
}

export const AMBER = hex("#FFB347")
export const AMBER_GLOW = hex("#FF9A1F")
export const TEXT_LIGHT = hex("#FFE2B8")
export const ACCENT_GREEN = hex("#7CFFB2")
// Stand-in frame: pale wood. Brighter when aimed at.
export const WOOD = hex("#E2C8A0")
export const WOOD_HOVER = hex("#F6E3C2")

/** Placed items keep their colour and drop to this share of their brightness. */
export const DIM_FACTOR = 0.35
/** Opacity of the darker-amber glow edge drawn behind every line and mark. */
export const GLOW_ALPHA = 0.5

// Wall stand-in (brief: 250 x 240 cm, 1 m ahead, bottom edge 160 cm below the head's start height).
export const WALL_WIDTH = 250
export const WALL_HEIGHT = 240
export const WALL_DISTANCE = 100
export const WALL_BOTTOM_BELOW_HEAD = 160

// Marks on the wall.
export const EYE_LINE_THICKNESS = 0.4
export const GLOW_EXTRA = 0.8
export const CENTRE_MARK_HEIGHT = 6
export const CENTRE_MARK_WIDTH = 0.5
export const OUTLINE_THICKNESS = 0.5
export const NAIL_DOT_DIAMETER = 1
export const NAIL_ICON_HEIGHT = 2
export const NAIL_ICON_WIDTH = 1.2
export const LABEL_GAP_ABOVE_FRAME = 3
export const LABEL_TEXT_HEIGHT = 2.5
export const EYE_LABEL_TEXT_HEIGHT = 1.6
export const NEXT_BUTTON_DIAMETER = 4
export const NEXT_BUTTON_GAP = 5
export const END_CARD_WIDTH = 20
export const END_CARD_HEIGHT = 6
export const ARROW_LENGTH = 3

// Snap trigger: within about 5 cm of the wall, or the head ray through the frame centre lands
// within about 5 cm of the current centre mark on the wall. Releasing needs a little more,
// so the outline does not flicker at the boundary.
export const SNAP_DISTANCE = 5
export const UNSNAP_DISTANCE = 5.5

// Stand-in frame: border width and where it appears relative to the head.
export const FRAME_BORDER = 3
export const FRAME_SPAWN_AHEAD = 60
export const FRAME_SPAWN_BELOW = 15

// Glasses' narrow view, from where the head points (brief: about 32 deg wide x 37 deg tall).
export const VIEW_WIDTH_DEG = 32
export const VIEW_HEIGHT_DEG = 37
export const ARROW_DISTANCE = 80
export const ARROW_MIN_DISTANCE = 30
export const ARROW_WALL_CLEARANCE = 5
export const ARROW_INSET_DEG = 3

// Depth layers in front of the wall surface (cm), so nothing z-fights.
export const Z_LINE = 0.3
export const Z_FRAME = 0.6
export const Z_OUTLINE = 1.0
export const Z_NAIL = 1.2
export const Z_UI = 1.5

// Render order (higher draws later).
export const RO_WALL = 0
export const RO_FRAME = 10
export const RO_LINE_GLOW = 20
export const RO_LINE = 21
export const RO_OUTLINE_GLOW = 30
export const RO_OUTLINE = 31
export const RO_NAIL_GLOW = 40
export const RO_NAIL = 41
export const RO_TEXT = 45
export const RO_UI_FILL = 48
export const RO_UI_GLOW = 49
export const RO_UI = 50
export const RO_ARROW_GLOW = 60
export const RO_ARROW = 61

/** Text `size` that gives an em square of the given height in centimetres (Lens Studio: size / 43.886 cm). */
export function textSizeForCm(cm: number): number {
  return cm * 43.886
}
