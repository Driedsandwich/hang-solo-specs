import {scenariosIndex} from "Leaf.lspkg/Scenarios/decorator/ScenarioIndexDecorator"
import {ScenarioMetadata} from "Leaf.lspkg/Scenarios/scenario/ScenarioMetadata"
import {C1aSnapOverMarkScenario} from "./C1aSnapOverMarkScenario"
import {C1bSnapNearWallScenario} from "./C1bSnapNearWallScenario"
import {C2TwoHangersScenario} from "./C2TwoHangersScenario"
import {C3RowSpacingScenario} from "./C3RowSpacingScenario"
import {C4EyeHeightScenario} from "./C4EyeHeightScenario"
import {C5OffscreenArrowScenario} from "./C5OffscreenArrowScenario"
import {C6LayoutFromFileScenario} from "./C6LayoutFromFileScenario"
import {C7NextFlowScenario} from "./C7NextFlowScenario"
import {SpecVisualScenario} from "./SpecVisualScenario"

// One scenario per done criterion in devpost/design-brief.md (criterion 1 has two triggers).
@component
export class LeafIndex extends BaseScriptComponent {
  @scenariosIndex
  static scenariosIndex: ScenarioMetadata[] = [
    {id: "c1a-snap-over-mark-by-drag", typename: C1aSnapOverMarkScenario.getTypeName()},
    {id: "c1b-snap-near-wall-by-drag", typename: C1bSnapNearWallScenario.getTypeName()},
    {id: "c2-two-hangers", typename: C2TwoHangersScenario.getTypeName()},
    {id: "c3-row-spacing", typename: C3RowSpacingScenario.getTypeName()},
    {id: "c4-eye-height-live-then-locked", typename: C4EyeHeightScenario.getTypeName()},
    {id: "c5-offscreen-arrow", typename: C5OffscreenArrowScenario.getTypeName()},
    {
      id: "c6-layout-from-file",
      typename: C6LayoutFromFileScenario.getTypeName(),
      parameters: {expected_gap_cm: "5", expected_first_mark_cm: "-45", expected_row_cm: "120"},
    },
    {id: "c7-next-flow-and-end-card", typename: C7NextFlowScenario.getTypeName()},
    // Not a done criterion: the chosen visual spec (sizes, colours, hover highlights).
    {id: "spec-visual-sizes-colours-hover", typename: SpecVisualScenario.getTypeName()},
  ]
}
