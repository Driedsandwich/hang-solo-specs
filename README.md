# Hang Solo

Hang Solo helps one person hang a row of picture frames alone. It is a Lens for Snap Spectacles (SPECS) that draws a thin amber level line on the wall at the wearer's eye height, marks where each frame's centre goes, and shows exactly where to hammer each nail, so both hands can stay on the frame and the hammer. This build runs in Lens Studio's preview, where a virtual wall and virtual frames stand in for real ones.

It was made for the Devpost hackathon "Learn AR with SPECS": planned with the Devpost Learn skill pack's `plan-lens` skill, then built by a coding agent (Claude Code) through the CLAD plugin, Lens Studio, and the Lens Studio MCP. The design brief is in [`devpost/design-brief.md`](devpost/design-brief.md).

## Open and run in Lens Studio

1. Install Lens Studio 5.23.2 (the version this project was built and tested with).
2. Clone this repository and open `SpecsBaseTemplate.esproj` in Lens Studio. (The project keeps the name of the SPECS Base Template it started from.)
3. Wait until TypeScript compilation succeeds. The Preview panel then shows the virtual wall (250 cm wide, about 1 m ahead), the amber eye-height line, the first centre mark, and the first virtual frame.

## What happens

| Step | What you see |
|---|---|
| Start | An amber line across the wall at your eye height, and a short centre mark where the first frame goes. Until the first frame is placed, the line follows your head up and down. |
| Bring the frame to the wall | Drag the virtual frame over the centre mark (or bring it within about 5 cm of the wall). Its outline snaps flush to the wall, centred on the mark. |
| Nail marks | Within 0.5 s, a dot with a small nail icon appears where each hanger sits: the frame's top edge minus the hanger drop. A frame with two hangers gets two dots. |
| Lock | The moment the first frame snaps, the eye height locks to the wall, so a hammered nail and the line never drift apart. |
| Next | A 4 cm Next button sits on the line about 5 cm to the right of the current frame. Pinching it dims the placed outline and shows the next centre mark at the right spacing. A label such as "2 / 3" shows above the current frame. |
| Out of view | If the current centre mark is outside the glasses' narrow view, a small arrow at the edge of the view points to it. |
| Done | After the last Next, a card on the wall reads "3 frames, 4 nails, level". Pinch it to fade it. |

### Preview controls

In Interactive Preview, WASD moves, Q and E go down and up, and right-drag (or holding Shift) looks around; clicking acts as a pinch (these are the preview's standard controls). To place a frame, drag it over the centre mark and the Lens snaps it from there (see "A snap a mouse can reach" under Design choices). The automated tests check this with LEAF's simulated hands.

## Change the layout: the AI-facing interface

The Lens reads every frame from one file:

```
Assets/Layout/hang_layout.json
```

```json
{
  "schema": "hang-solo-layout/1",
  "gap_cm": 5,
  "row_center": "eye_height",
  "frames": [
    { "id": "left",   "width_cm": 30, "height_cm": 40, "hanger_drop_cm": 4, "hangers": 1 },
    { "id": "middle", "width_cm": 50, "height_cm": 40, "hanger_drop_cm": 5, "hangers": 2, "hanger_spacing_cm": 30 },
    { "id": "right",  "width_cm": 30, "height_cm": 40, "hanger_drop_cm": 4, "hangers": 1 }
  ]
}
```

Nothing about the frames is hard-coded. An AI agent or a script can measure a wall and a set of frames, write a new layout, and the Lens builds the row from that file, as long as it passes the parser's checks (for example, `hangers` must be 1 or 2, `hanger_spacing_cm` is required for 2, and `eye_height` is the only supported `row_center`). The row is centred on the wall at the wearer's eye height; nail height = eye-height line + height / 2 − hanger drop.

For the current file the row is 120 cm wide, frame centres sit at −45, 0 and +45 cm, and there are 4 nails. Changing `gap_cm` to 10 (no code change) moves the first centre mark to −50 cm and widens the row to 130 cm. After editing the file, let Lens Studio sync (recompile) before restarting the preview.

## Tests (LEAF)

The LEAF scenarios are in `Assets/HangSolo/Tests` and run in the preview (LEAF 3.0.0). Run them from the LEAF panel in Lens Studio, or ask a coding agent to run them through the Lens Studio MCP. Each done criterion in the design brief has a scenario.

| Scenario | Criterion | What it checks (recorded values) |
|---|---|---|
| `c1a-snap-over-mark-by-drag` | 1 | Dragging the frame over the centre mark snaps it: offset from the mark 0.00 cm; the nail mark appears 16.00 cm above the line at the moment of the snap |
| `c1b-snap-near-wall-by-drag` | 1 | Bringing the frame within 5 cm of the wall snaps it (snapped at 4.90 cm) and it stays on the wall when released |
| `c2-two-hangers` | 2 | Two nail marks 30.00 cm apart, 15.00 cm above the line |
| `c3-row-spacing` | 3 | Gaps 5.00 / 5.00 cm, row 120.00 cm wide, 0.00 cm off the wall's centre, all centres on the line |
| `c4-eye-height-live-then-locked` | 4 | Before the first snap the line follows head moves of +12 / −9 / +6 cm; after it, head moves of +21 / −12 cm shift nothing (0.00 cm) |
| `c5-offscreen-arrow` | 5 | A mark 24.23° to the left gets a left-pointing arrow at the edge of the view; turning to it hides the arrow |
| `c6-layout-from-file` | 6 | Gap 5 gives a first mark at −45 cm and a 120 cm row; gap 10 in the file alone gives −50 cm and 130 cm |
| `c7-next-flow-and-end-card` | 7 | Next dims the placed frame (same colour, 0.35 brightness), "2 / 3" label, Next 5.00 cm beside the outline, end card "3 frames, 4 nails, level" that fades on pinch |
| `spec-visual-sizes-colours-hover` | visual spec | Line 0.40 cm thick and 250 cm long, 1 cm dots with 2 cm nail icons, 4 cm Next button, colours, hover highlights |

All nine scenarios pass in the Lens Studio 5.23.2 preview (194 individual checks). One bug found while building was fixed and added to `c5`: close to the wall the arrow used to slip behind it; when the wall is nearer than the arrow's usual distance, the arrow now moves in to sit 5 cm in front of it (40 cm from the wall, it sat 4.9 cm in front).

Test note: in these tests, LEAF 3.0.0's default simulated grab collapsed the Spectacles Interaction Kit's depth stretch and pulled the frame to about 1 cm in front of the head, so the scenarios grab frames with LEAF's Direct grab instead. The Lens itself is unchanged by this.

## Project structure

| Path | Purpose |
|---|---|
| `devpost/design-brief.md` | Design brief written with the Devpost Learn skill pack's `plan-lens` skill |
| `Assets/Layout/hang_layout.json` | The row of frames (the AI-facing interface) |
| `Assets/HangSolo/Scripts/` | `HangSoloController` (flow, snapping, eye-height lock, arrow), `HangLayout` (reads the layout and computes the row), `HangMeshes` and `HangStyle` (line, marks, outlines, sizes and colours) |
| `Assets/HangSolo/Tests/` | LEAF scenarios and their shared helpers (`HangTestKit`) |
| `Assets/HangSolo/Materials`, `Assets/HangSolo/Meshes` | Materials and the plane mesh used for the wall stand-in and the marks |

## Design choices

- **Eye height locks at the first snap.** A hammered nail can't move, and head height shifts by centimetres as you bend or stretch. Following the head after the first frame would drift the line off the nails and break "level".
- **Next sits beside the current frame.** The right end of a 250 cm line is about 50° to the side, far outside the glasses' view, so a fixed button there would mean a head turn on every step.
- **A snap a mouse can reach.** Reading the Interaction Kit's code, a mouse drag keeps the grabbed object at about the same distance from the head, so a frame dragged that way may never reach the wall. The Lens therefore also snaps when the ray from the head through the frame's centre hits the wall within 5 cm of the centre mark (in the test that drags the frame this way, it snapped while still 42.7 cm from the wall).
- **Light, additive-friendly colours.** The display adds light, so dark colours read as transparent. Placed frames dim to 35 % brightness of the same amber instead of turning darker.

## Next steps on real glasses

The preview shows the logic working. Real SPECS glasses will tell us how reliably the real wall plane is found, how the thin amber line reads on a bright real wall, and how comfortable it is to look at the wall while hammering. The real version would sense the wall plane and the wearer's head height; it does not need to recognise the frame itself.

## Credits, licenses, and pre-existing work

- Pre-existing work used as is: the Lens Studio SPECS Base Template and the packages it includes (the Spectacles Interaction Kit is used for grab and pinch), and the LEAF package (3.0.0) with its dependency Bitmoji 3D (installed from Lens Studio's Asset Library), used under the terms that apply to Lens Studio and its packages. `Assets/HangSolo/Materials/unlit.graphShader` was created by a Lens Studio material preset.
- Planning used the `plan-lens` skill from the Devpost Learn skill pack ([challengepost/learn-specs](https://github.com/challengepost/learn-specs), MIT, copyright 2026 Devpost), at commit `5d8bc08`. The skill is not included in this repository; install it from that repository to use it.
- Building used CLAD (`ls-clad` from [lens-studio-devs/ls-extensions](https://github.com/lens-studio-devs/ls-extensions)) and the Lens Studio MCP, with Claude Code as the coding agent.
- Everything in `Assets/HangSolo/Scripts`, `Assets/HangSolo/Tests` and `Assets/Layout` was written for this project during the hackathon and is released under the MIT License (see `LICENSE`).
