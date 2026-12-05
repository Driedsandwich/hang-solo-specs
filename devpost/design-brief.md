---
status: approved
---

# Design brief: Hang Solo

<!-- Filled in by plan-lens from the learner's interview. Use the learner's words. Mark any value they didn't choose as (default). -->

## The one spatial moment
I stand about a metre from an empty wall above the sofa, holding the first frame, and a thin amber line runs across the wall at my eye height. When I bring the frame to the wall, its outline snaps to the line and one or two small nail marks appear at the exact spot where the hanger will sit (the frame's top edge minus the hanger drop); I hammer the nail there, press Next, and the centre mark for the next frame appears at the right spacing.

## Why it belongs on glasses
- Uses: draws in the world (nail marks on the wall, at real size) and leaves your body free (both hands stay on the frame and the hammer).
- Why it's better than the phone or laptop version: one person hanging frames alone has both hands busy with the frame and the hammer, so they cannot hold a phone, a tape measure and a spirit level at the same time. The glasses show where the nails go, level and evenly spaced, on the wall where I'm already looking, and they know my eye height, which a phone on the floor does not.

## Product or overlay
- Type: overlay on a real wall.
- What the real version would sense: the real wall plane and the wearer's head height. It does not recognise the real frame.
- Stand-in for the preview:
  - **Virtual wall** standing in for the real one: real size, 250 cm wide and 240 cm tall, about 1 m in front of the start position, facing the user and centred left-right on the start position (default). Bottom edge 160 cm below the head's start height (default). Light warm grey and matte, never black, because black shows as transparent on the display (default).
  - **Virtual frame** standing in for the one in my hands: one per frame in the layout, at the real size from the layout file, drawn as a pale wood-coloured border about 3 cm wide with an empty centre so the marks on the wall stay visible through it (default); the whole frame rectangle can be grabbed, not just the border (default). Each one appears about 60 cm in front of the head and 15 cm below it, in the direction the head faces at that moment (default). Frames are placed in the file's order, which runs left to right (default). I place it with a standard grab and drag.
  - **Snap trigger a mouse can reach** (changed after pushback): cast a ray from the head through the virtual frame's centre; if it hits the wall within about 5 cm of the current centre mark, the frame snaps flush to the wall, exactly as if it had been brought within about 5 cm of the wall. Reason: a mouse drag in the preview appears to keep the grabbed frame at a fixed distance from the head, so "within 5 cm of the wall" alone may be impossible to do by hand (see Risks).

## Where things live
- Where the user is looking during the main task: at the wall about 1 m ahead, at eye height, on the spot where the current frame goes. Everything sits on the wall plane, inside the 0.6 to 1.6 m comfort range. Nothing floats in front of the face.
- Visual direction (chosen by the learner from four mockups): a long thin warm-amber line across the wall at the wearer's eye height, a small centre mark on that line where the current frame's centre goes, the current frame's outline snapping to it, and the nail point(s). The mockups showed the nail points above the outline; they now sit inside it, one hanger drop below its top edge (accepted change, see Nail marks).
- **Layout data, the AI-facing interface:** `Assets/Layout/hang_layout.json` describes a row of frames for one wall. Lens Studio imports it as a `JsonAsset` (read its text with `getString()` and parse it). Fields: `gap_cm`, `row_center` (`"eye_height"`), and `frames[]`, each with `id`, `width_cm`, `height_cm`, `hanger_drop_cm`, `hangers` (1 or 2) and `hanger_spacing_cm` (when `hangers` is 2). All in centimetres. An AI agent or a script can write a new layout for any wall, and the Lens builds the row from whatever layout file is there. Nothing about the frames is hard-coded.
- **Row geometry** (computed from the layout and the head, never baked):
  - Row width = sum of `width_cm` + `gap_cm` × (number of frames − 1). Current file: 30 + 5 + 50 + 5 + 30 = 120 cm.
  - The row is centred left-right on the wall, straight ahead of the start position (default). Every frame's centre sits on the eye-height line. Current file: frame centres at −45 cm, 0 cm and +45 cm.
  - Nail height = eye-height line + `height_cm` / 2 − `hanger_drop_cm`. One hanger: one nail at the frame's centre left-right. Two hangers: two nails at the frame's centre ± `hanger_spacing_cm` / 2.
  - Current file: left nail 16 cm above the line; middle nails 15 cm above the line at −15 cm and +15 cm from its centre; right nail 16 cm above the line. 4 nails in total.
- **Eye-height line:** spans the whole wall (250 cm), at the wearer's eye height read from the head position. Warm amber, about 0.5 cm thick (default).
- **Centre mark:** a short vertical tick on the line where the current frame's centre goes, about 6 cm tall and 0.5 cm wide (default). Only the current centre mark shows; a placed frame's centre mark disappears after Next (default).
- **Frame outline:** a thin warm-amber rectangle at the frame's real size, flush on the wall, line about 0.5 cm (default).
- **Nail marks:** small dots, about 1 cm, each with a tiny nail icon (about 2 cm, just above the dot, default) so nobody mistakes them for decoration. They sit inside the outline, one hanger drop below its top edge, and draw on top of the virtual frame (default).
- **Progress label:** "2 / 3", just above the current frame's outline (about 3 cm above its top edge, text about 2.5 cm tall, default).
- **Next button** (changed after pushback): about 4 cm, on the eye-height line about 5 cm to the right of the current frame's outline (default gap), moving to each new frame. Reason: the right end of a 250 cm line is 125 cm right of the wall's centre, about 50° to the side, far outside the glasses' narrow view, so every Next would be a head turn away from the task.
- **Arrow:** a small warm-amber arrow, about 3 cm (default), at the edge of the glasses' view, pointing toward the current centre mark when it is out of view.
- **End card:** on the wall about 3 cm above the last frame's top edge, where the progress label was (default), about 20 × 6 cm (default), so it stays in view while looking at the last frame. Text "3 frames, 4 nails, level", with the numbers computed from the layout (default).
- **Dimmed** means the same amber at lower brightness (about 35%, default), not a darker colour, since dark shows as transparent.

## Hands and input
- Bring the frame to the wall: one standard grab and drag (SIK) on the virtual frame. It snaps flush to the wall and onto the current centre mark when it comes within about 5 cm of the wall, or when it is dragged over the centre mark within about 5 cm on the wall (changed after pushback, see Product or overlay). It snaps while being dragged and unsnaps when neither condition holds any more (default); releasing it while snapped leaves it on the wall (default).
- Next: pinch the Next button (about 4 cm, big enough to pinch) beside the current frame.
- End card: pinch the card to fade it.
- No custom gestures, no hand poses, no two-hand gestures.
- Targets are big and highlight when aimed at.
- Voice (if any) and the button that does the same job: no voice (default).

## When things show
- Before I start: only the eye-height line and the first centre mark, plus the first virtual frame and the arrow if the centre mark is out of view.
- **Eye height** (changed after pushback): the line and the first centre mark follow the head live, up and down, until the first frame snaps. At that moment the height locks in the world, and nothing on the wall follows the head after that. Reason: a hammered nail can't move, and head height shifts by centimetres as you bend or stretch, so live following would drift the placed outlines off their nails and put the next frame at a different height, which breaks "level".
- When the current frame snaps: its outline, its nail marks (within 0.5 s), the progress label and the Next button show.
- Until Next: once the current frame has snapped, its outline, nail marks, progress label and Next button stay on the wall even if the virtual frame is released or dragged away, so I can put the frame down and hammer (the real frame covers the nail spot while it's against the wall).
- After Next: the placed frame stays as a dim outline and its nail marks dim; the placed virtual frame is removed, leaving only that dim outline, so it can't be grabbed again (default). The next centre mark appears and the next virtual frame appears (see Product or overlay). The progress label and the Next button hide until the next frame snaps, then show with it (default).
- After the last frame: a small card on the wall ("3 frames, 4 nails, level") that fades on pinch. The line and the dim outlines stay (default).
- If something needs attention out of view: when the current centre mark is outside the glasses' narrow view (about 32° wide × 37° tall, from where the head points), a small arrow at the edge of the view points to it, and disappears when I turn to it.

## Done criteria
Each one can be checked in Lens Studio's preview.
Distances and times are measured by the LEAF tests; by eye in the preview, check the behaviour each one describes.
1. In Interactive Preview, dragging the virtual frame by hand with the mouse so it sits over the current centre mark (within about 5 cm, measured on the wall), or bringing it within about 5 cm of the wall, snaps it flush to the wall and centres it on the current centre mark; within 0.5 s its nail marks appear at the frame's top edge minus the hanger drop from the layout file (within 0.5 cm). For the current file, the left frame's nail is 16 cm above the line at that frame's centre. This must work with a real mouse drag, not only in a test that sets positions.
2. A frame with two hangers shows two nail marks at the hanger spacing from the layout file (within 0.5 cm, default). For the current file, the middle frame shows two marks 30 cm apart, 15 cm above the line.
3. With the three frames and the 5 cm gap from the layout file, after all three are placed the gaps between neighbouring outlines are equal to the gap (within 1 cm), the row is 120 cm wide and centred left-right on the wall (default), and the row's centre sits on the eye-height line.
4. (changed after pushback) Before the first frame snaps, raising or lowering the head in the preview (Q/E) moves the eye-height line and the first centre mark by the same amount as the head (within 0.5 cm, default). This shows the geometry is computed from my head, not baked. After the first frame snaps, Q/E moves nothing on the wall: the line, the current centre mark, nail marks and outlines stay put (within 0.5 cm, default).
5. When the current centre mark is outside the glasses' narrow view, a small arrow at the edge of the view points to it, and disappears when I turn to it. Check: at the start, facing the wall's centre, the first centre mark at −45 cm is about 24° to the left, outside the view, so the arrow points left; turning left to face it makes the arrow go away.
6. The layout (three frames) loads from `Assets/Layout/hang_layout.json`, so an AI agent or a script can swap in a new layout without code changes. Check (default): change `gap_cm` to 10 in the file and run the preview again; with no code change, the first centre mark moves from −45 cm to −50 cm, and after placing all three frames the outlines are 10 cm apart and the row is 130 cm wide. Set `gap_cm` back to 5 afterwards.
7. (default, added to check the flow in When things show) Pinching Next dims the placed outline and its nail marks and shows the next centre mark; when the next frame snaps, the label above it reads "2 / 3" and the Next button sits beside it. After the third Next, the card "3 frames, 4 nails, level" appears on the wall and fades when pinched.

## Out of scope
- Finding a real wall plane; the preview uses the virtual wall.
- Recognising the real frame.
- The palm-up card from the mockups. Hand poses can't be shown in the preview, so the Next button near the line replaces it.
- Claiming any standard hanging height. The row is centred at the wearer's own eye height.
- Re-measuring eye height after the first frame snaps (default).
- Editing the layout inside the Lens; the layout comes only from the file (default).
- More than two hangers per frame, more than one row, or more than one wall (default).
- Remembering progress between sessions (default).
- Voice (default).

## Risks and open questions
- Feel unproven: whether a real wall plane is found reliably, whether thin amber lines read on a bright real wall, and how comfortable it is to look at the wall while hammering.
- Eye height: the default centre is the wearer's eye height read from the head position; I will not claim any standard hanging height.
- Mouse depth, the first thing to check after the build: from reading the Spectacles Interaction Kit source, a mouse grab in the preview seems to keep the frame at a fixed distance from the head (depth movement follows how far the hand moves from the body, and a mouse has no such movement). If so, "within 5 cm of the wall" may not be doable by hand in the preview (walking forward with W while holding the frame might still reach it; not checked), and the on-wall snap trigger carries criterion 1. This is a reading of the code, not a tested result.
- The arrow uses the glasses' narrow view (about 32° × 37°). The preview window on a laptop may show a wider view, so the arrow could appear while the mark is still visible on screen (not checked).
- The view size is approximate: Snap's design figures range from about 32° to about 39° wide. For the wide middle frame, the Next button sits about 18° to the side of the frame's centre, so with a 32°-wide view it is just past the edge until the head turns slightly.
- Changed after pushback and accepted by the learner: the eye height locks when the first frame snaps; the Next button sits beside the current frame; the mouse-reachable snap trigger.
- Pre-existing work to disclose: the SPECS Base Template, Spectacles Interaction Kit and UI Kit, and the plan-lens skill from the Devpost Learn skill pack.

## Build notes for CLAD
- Build for SPECS so it runs and can be demonstrated in Lens Studio's preview. No SPECS device is available.
- Use Spectacles Interaction Kit (SIK) and UI Kit for all interactions, so they work with the mouse in Interactive Preview and with LEAF.
- Build any stand-in exactly as described above, and keep it obvious in the scene.
- Use real-world scale in centimeters. Keep content inside the user's view during the main task.
- The display is additive: black renders as transparent. Don't rely on black or very dark content to be seen; keep text light and readable from where the user stands.
- Get the basic flow working first, then add detail.
- Write LEAF scenarios for each done criterion, run them in preview, and report which pass. Say which criteria have no test.
- Don't record, identify, or follow people.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which LEAF tests passed and which done criteria have no test.
2. **Walk around it.** Open the preview in Interactive Preview. Use WASD to move, Q and E to go down and up, and right-drag (or hold Shift) to look around. Clicking acts as a pinch. Stand where a user would and look at the task.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view while I do the task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach of someone standing there.
   - Text reads easily from where I stand. No dark UI disappearing.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the tests and preview show working, and "feel unproven" next to anything only real glasses could tell you (comfort over time, real hand tracking, real recognition).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms, for example: "Move the step card 15 cm lower and next to the pan. Make the Next button twice as big. Re-run the tests." If a fix takes under a minute, like nudging a panel, do it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details are on the hackathon site: https://learn-specs.devpost.com/resources
