// Procedural flat meshes for the wall marks. Every mesh lies in the local XY plane facing +Z,
// sized in centimetres, so a SceneObject with scale 1 shows it at real size.

function newBuilder(): MeshBuilder {
  const b = new MeshBuilder([
    {name: "position", components: 3},
    {name: "normal", components: 3},
    {name: "texture0", components: 2},
  ])
  b.topology = MeshTopology.Triangles
  b.indexType = MeshIndexType.UInt16
  return b
}

function pushVertex(b: MeshBuilder, x: number, y: number): void {
  b.appendVerticesInterleaved([x, y, 0, 0, 0, 1, 0, 0])
}

function addQuad(b: MeshBuilder, x0: number, y0: number, x1: number, y1: number): void {
  const i = b.getVerticesCount()
  pushVertex(b, x0, y0)
  pushVertex(b, x1, y0)
  pushVertex(b, x1, y1)
  pushVertex(b, x0, y1)
  b.appendIndices([i, i + 1, i + 2, i, i + 2, i + 3])
}

function addTriangle(b: MeshBuilder, ax: number, ay: number, bx: number, by: number, cx: number, cy: number): void {
  const i = b.getVerticesCount()
  pushVertex(b, ax, ay)
  pushVertex(b, bx, by)
  pushVertex(b, cx, cy)
  b.appendIndices([i, i + 1, i + 2])
}

function finish(b: MeshBuilder): RenderMesh {
  b.updateMesh()
  return b.getMesh()
}

/** Filled rectangle, centred on the origin. */
export function rectMesh(width: number, height: number): RenderMesh {
  const b = newBuilder()
  addQuad(b, -width / 2, -height / 2, width / 2, height / 2)
  return finish(b)
}

/** Rectangular border: outer size width x height, band `thickness` wide, empty centre. */
export function rectBorderMesh(width: number, height: number, thickness: number): RenderMesh {
  const b = newBuilder()
  const hw = width / 2
  const hh = height / 2
  const t = Math.min(thickness, hw, hh)
  addQuad(b, -hw, hh - t, hw, hh) // top
  addQuad(b, -hw, -hh, hw, -hh + t) // bottom
  addQuad(b, -hw, -hh + t, -hw + t, hh - t) // left
  addQuad(b, hw - t, -hh + t, hw, hh - t) // right
  return finish(b)
}

/** Filled disc of the given radius. */
export function discMesh(radius: number, segments: number = 32): RenderMesh {
  const b = newBuilder()
  pushVertex(b, 0, 0)
  for (let s = 0; s <= segments; s++) {
    const a = (s / segments) * Math.PI * 2
    pushVertex(b, Math.cos(a) * radius, Math.sin(a) * radius)
  }
  const idx: number[] = []
  for (let s = 1; s <= segments; s++) {
    idx.push(0, s, s + 1)
  }
  b.appendIndices(idx)
  return finish(b)
}

/** Ring between two radii. */
export function ringMesh(outerRadius: number, innerRadius: number, segments: number = 48): RenderMesh {
  const b = newBuilder()
  for (let s = 0; s <= segments; s++) {
    const a = (s / segments) * Math.PI * 2
    pushVertex(b, Math.cos(a) * outerRadius, Math.sin(a) * outerRadius)
    pushVertex(b, Math.cos(a) * innerRadius, Math.sin(a) * innerRadius)
  }
  const idx: number[] = []
  for (let s = 0; s < segments; s++) {
    const o0 = s * 2
    const i0 = s * 2 + 1
    const o1 = s * 2 + 2
    const i1 = s * 2 + 3
    idx.push(o0, o1, i1, o0, i1, i0)
  }
  b.appendIndices(idx)
  return finish(b)
}

/**
 * A small nail seen from the side, point down: flat head, shank, tapered tip.
 * Origin is the tip, so placing it just above a dot makes it point at the dot.
 */
export function nailIconMesh(width: number, height: number): RenderMesh {
  const b = newBuilder()
  const hw = width / 2
  const headH = height * 0.13
  const shankW = width * 0.26
  const tipH = height * 0.24
  addQuad(b, -hw, height - headH, hw, height) // head
  addQuad(b, -shankW / 2, tipH, shankW / 2, height - headH) // shank
  addTriangle(b, -shankW / 2, tipH, shankW / 2, tipH, 0, 0) // tip
  return finish(b)
}

/** Arrowhead pointing along +X with a notched back, `length` long. */
export function arrowMesh(length: number): RenderMesh {
  const b = newBuilder()
  const h = length / 2
  const w = length * 0.45
  addTriangle(b, h, 0, -h, w, -h * 0.4, 0)
  addTriangle(b, h, 0, -h * 0.4, 0, -h, -w)
  return finish(b)
}
