import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";

type Vec3 = [number, number, number];
type Vec2 = [number, number];

interface CamState {
  yaw: number;
  pitch: number;
  dist: number;
}

interface ProjectedPoint {
  x: number;
  y: number;
  z: number;
}

interface DecalSpec {
  u0?: number;
  v0?: number;
  u1?: number;
  v1?: number;
  ptsUV?: Vec2[];
  col: string;
  stroke?: string;
  lineW?: number;
}

interface CapDecal3D {
  pts3: Vec3[];
  col: string;
  stroke?: string;
  lineW?: number;
}

interface FaceDef {
  idx: number[];
  col?: string | null;
  shade?: boolean;
  kind?: string;
  decals?: DecalSpec[] | null;
  capDecals3D?: CapDecal3D[] | null;
  windowsGrid?: {
    rows: number;
    cols: number;
    tint: string;
    skipBottomCenter?: boolean;
  } | null;
  flipV?: boolean;
  noStroke?: boolean;
}

interface Solid {
  center: Vec3;
  v: Vec3[];
  faces: Array<{
    idx: number[];
    col: string;
    n: Vec3;
    kind: string;
    decals: DecalSpec[] | null;
    capDecals3D: CapDecal3D[] | null;
    windowsGrid: {
      rows: number;
      cols: number;
      tint: string;
      skipBottomCenter?: boolean;
    } | null;
    flipV: boolean;
    noStroke: boolean;
  }>;
  strokeCol: string;
  strokeW: number;
}

interface ShadowSpec {
  x: number;
  z: number;
  sx: number;
  sy: number;
  sz: number;
  yBase?: number;
}

interface SceneEntity {
  sortPos: Vec3;
  drawFn: (ctx: CanvasRenderingContext2D, w: number, h: number, cam: CamState) => void;
  shadow: ShadowSpec | null;
  depthBias: number;
  _depth?: number;
}

interface SceneLabel {
  pos: Vec3;
  text: string;
  bg: string;
  fg?: string;
  isGps?: boolean;
}

interface SceneArc {
  from: Vec3;
  to: Vec3;
  height?: number;
  color: string;
}

const SUN = (() => {
  const x = 0.52;
  const y = 0.78;
  const z = 0.36;
  const len = Math.hypot(x, y, z);
  return { x: x / len, y: y / len, z: z / len };
})();

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const r = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(0, 2), 16) * factor)));
  const g = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(2, 4), 16) * factor)));
  const b = Math.min(255, Math.max(0, Math.round(parseInt(clean.slice(4, 6), 16) * factor)));
  return `rgb(${r},${g},${b})`;
}

function sub3(a: Vec3, b: Vec3): Vec3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross3(a: Vec3, b: Vec3): Vec3 {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function norm3(v: Vec3): Vec3 {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
}

function lerp3(a: Vec3, b: Vec3, t: number): Vec3 {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

function quadLerp3(p0: Vec3, p1: Vec3, p2: Vec3, p3: Vec3, u: number, v: number): Vec3 {
  return lerp3(lerp3(p0, p1, u), lerp3(p3, p2, u), v);
}

function shadeFace(hex: string, n: Vec3, ambient = 0.6, diffuse = 0.48): string {
  const dot = Math.max(0, n[0] * SUN.x + n[1] * SUN.y + n[2] * SUN.z);
  return shadeHex(hex, ambient + diffuse * dot);
}

function project3D(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  cam: CamState
): ProjectedPoint | null {
  const cy = Math.cos(cam.yaw);
  const sy = Math.sin(cam.yaw);
  const cp = Math.cos(cam.pitch);
  const sp = Math.sin(cam.pitch);
  const px = x;
  const py = y - 1.5;
  const pz = z;
  const rx = px * cy + pz * sy;
  const rz0 = -px * sy + pz * cy;
  const ry = py * cp - rz0 * sp;
  const rz = py * sp + rz0 * cp;
  const depth = cam.dist - rz;
  if (depth < 2.2) return null;
  const fov = Math.min(w, h) * 1.52;
  return { x: w * 0.5 + (rx / depth) * fov, y: h * 0.59 - (ry / depth) * fov, z: depth };
}

function drawFlatPoly(
  ctx: CanvasRenderingContext2D,
  pts3d: Vec3[],
  w: number,
  h: number,
  cam: CamState,
  fill?: string,
  stroke?: string,
  lineW?: number
) {
  const p2: ProjectedPoint[] = [];
  for (const p of pts3d) {
    const pr = project3D(p[0], p[1], p[2], w, h, cam);
    if (!pr) return;
    p2.push(pr);
  }
  ctx.beginPath();
  ctx.moveTo(p2[0].x, p2[0].y);
  for (let i = 1; i < p2.length; i++) ctx.lineTo(p2[i].x, p2[i].y);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineW || 1;
    ctx.stroke();
  }
}

function drawFlatLine(
  ctx: CanvasRenderingContext2D,
  a: Vec3,
  b: Vec3,
  w: number,
  h: number,
  cam: CamState,
  stroke: string,
  lineW?: number
) {
  const pa = project3D(a[0], a[1], a[2], w, h, cam);
  const pb = project3D(b[0], b[1], b[2], w, h, cam);
  if (!pa || !pb) return;
  ctx.beginPath();
  ctx.moveTo(pa.x, pa.y);
  ctx.lineTo(pb.x, pb.y);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineW || 1;
  ctx.stroke();
}

interface PolyOptions {
  ambient?: number;
  diffuse?: number;
  noStroke?: boolean;
  strokeCol?: string;
  strokeW?: number;
}

function makePolySolid(
  v: Vec3[],
  faceDefs: FaceDef[],
  baseHex: string,
  opts?: PolyOptions
): Solid {
  const o = opts || {};
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const pt of v) {
    cx += pt[0];
    cy += pt[1];
    cz += pt[2];
  }
  const inv = 1 / (v.length || 1);
  const faces = faceDefs.map((fd) => {
    const idx = fd.idx;
    const n = norm3(cross3(sub3(v[idx[1]], v[idx[0]]), sub3(v[idx[2]], v[idx[0]])));
    let col = fd.col || "";
    if (!col) {
      col = shadeFace(baseHex || "#94a3b8", n, o.ambient ?? 0.6, o.diffuse ?? 0.48);
    } else if (fd.shade) {
      col = shadeFace(col, n, o.ambient ?? 0.6, o.diffuse ?? 0.48);
    }
    return {
      idx,
      col,
      n,
      kind: fd.kind || "",
      decals: fd.decals || null,
      capDecals3D: fd.capDecals3D || null,
      windowsGrid: fd.windowsGrid || null,
      flipV: !!fd.flipV,
      noStroke: fd.noStroke || o.noStroke || false,
    };
  });
  return {
    center: [cx * inv, cy * inv, cz * inv],
    v,
    faces,
    strokeCol: o.strokeCol || "rgba(18, 23, 32, 0.16)",
    strokeW: o.strokeW || 0.7,
  };
}

interface BoxOptions extends PolyOptions {
  windowsGrid?: {
    rows: number;
    colsX: number;
    colsZ: number;
    skipPorticoBay?: boolean;
  };
  decalsByKind?: Record<string, DecalSpec[]>;
}

function makeBoxSolid(
  x: number,
  y: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  baseHex: string,
  opts?: BoxOptions
): Solid {
  const hx = sx / 2;
  const hz = sz / 2;
  const v: Vec3[] = [
    [x - hx, y, z - hz],
    [x + hx, y, z - hz],
    [x + hx, y, z + hz],
    [x - hx, y, z + hz],
    [x - hx, y + sy, z - hz],
    [x + hx, y + sy, z - hz],
    [x + hx, y + sy, z + hz],
    [x - hx, y + sy, z + hz],
  ];
  const o = opts || {};
  const faceDefs: FaceDef[] = [
    { idx: [7, 6, 5, 4], kind: "top" },
    { idx: [3, 2, 6, 7], kind: "front" },
    { idx: [1, 0, 4, 5], kind: "back" },
    { idx: [2, 1, 5, 6], kind: "right" },
    { idx: [0, 3, 7, 4], kind: "left" },
  ];
  if (o.windowsGrid) {
    for (const f of faceDefs) {
      if (f.kind === "front" || f.kind === "back" || f.kind === "right" || f.kind === "left") {
        f.windowsGrid = {
          rows: o.windowsGrid.rows,
          cols: f.kind === "front" || f.kind === "back" ? o.windowsGrid.colsX : o.windowsGrid.colsZ,
          tint: f.kind === "front" ? "rgba(186, 230, 253, 0.85)" : "rgba(125, 211, 252, 0.58)",
          skipBottomCenter: !!(o.windowsGrid.skipPorticoBay && f.kind === "front"),
        };
      }
    }
  }
  if (o.decalsByKind) {
    for (const f of faceDefs) {
      if (f.kind && o.decalsByKind[f.kind]) f.decals = o.decalsByKind[f.kind];
    }
  }
  return makePolySolid(v, faceDefs, baseHex, o);
}

interface ExtrudeOptions extends PolyOptions {
  dir?: 1 | -1;
  pitchRad?: number;
  edges?: Record<
    number,
    { col?: string; shade?: boolean; decals?: DecalSpec[]; noStroke?: boolean }
  >;
  capDecals?: Array<{ ptsXY: Vec2[]; col: string; stroke?: string; lineW?: number }>;
  capFrontCol?: string;
  capBackCol?: string;
}

function makeExtrudedXY(
  cx: number,
  cy: number,
  cz: number,
  ptsXY: Vec2[],
  hzBottom: number,
  hzTop: number,
  baseHex: string,
  opts?: ExtrudeOptions
): Solid {
  const o = opts || {};
  const dir = o.dir === -1 ? -1 : 1;
  const pitch = o.pitchRad || 0;
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  const pts = ptsXY.map(([lx, ly]): Vec2 => [lx * dir, ly]);
  if (dir === -1) pts.reverse();

  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p[1] < minY) minY = p[1];
    if (p[1] > maxY) maxY = p[1];
  }
  const spanY = Math.max(0.001, maxY - minY);

  const n = pts.length;
  const v: Vec3[] = [];
  for (let side = 0; side < 2; side++) {
    const sgn = side === 0 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const [lx, ly] = pts[i];
      const ty = (ly - minY) / spanY;
      const hz = hzBottom + (hzTop - hzBottom) * ty;
      const rx = lx * cosP - ly * sinP;
      const ry = lx * sinP + ly * cosP;
      v.push([cx + rx, cy + ry, cz + hz * sgn]);
    }
  }

  const faceDefs: FaceDef[] = [];
  const toCap3D = (pts2d: Vec2[], sgn: number): Vec3[] =>
    pts2d.map(([lx, ly]) => {
      const dx = lx * dir;
      const ty = (ly - minY) / spanY;
      const hz = hzBottom + (hzTop - hzBottom) * ty;
      const rx = dx * cosP - ly * sinP;
      const ry = dx * sinP + ly * cosP;
      return [cx + rx, cy + ry, cz + hz * sgn];
    });
  const makeCapDecals3D = (sgn: number): CapDecal3D[] | null => {
    if (!o.capDecals) return null;
    return o.capDecals.map((cd) => ({
      pts3: toCap3D(cd.ptsXY, sgn),
      col: cd.col,
      stroke: cd.stroke,
      lineW: cd.lineW,
    }));
  };

  const frontIdx: number[] = [];
  for (let i = 0; i < n; i++) frontIdx.push(i);
  faceDefs.push({
    idx: frontIdx,
    kind: "capFront",
    col: o.capFrontCol || null,
    shade: !!o.capFrontCol,
    capDecals3D: makeCapDecals3D(1),
  });

  const backIdx: number[] = [];
  for (let i = n - 1; i >= 0; i--) backIdx.push(n + i);
  faceDefs.push({
    idx: backIdx,
    kind: "capBack",
    col: o.capBackCol || null,
    shade: !!o.capBackCol,
    capDecals3D: makeCapDecals3D(-1),
  });

  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const origEdge = dir === 1 ? i : n - 1 - j;
    const edgeSpec = o.edges && o.edges[origEdge];
    faceDefs.push({
      idx: [i, n + i, n + j, j],
      kind: "edge_" + origEdge,
      col: edgeSpec && edgeSpec.col ? edgeSpec.col : null,
      shade: edgeSpec ? edgeSpec.shade !== false : false,
      decals: edgeSpec ? edgeSpec.decals : null,
      flipV: dir === -1,
      noStroke: edgeSpec ? edgeSpec.noStroke : false,
    });
  }

  return makePolySolid(v, faceDefs, baseHex, o);
}

function drawCastShadow(
  ctx: CanvasRenderingContext2D,
  sh: ShadowSpec | null,
  w: number,
  h: number,
  cam: CamState
) {
  if (!sh || sh.sy < 0.15) return;
  const dx = (SUN.x / SUN.y) * sh.sy * 0.62;
  const dz = (SUN.z / SUN.y) * sh.sy * 0.62;
  const hx = sh.sx / 2;
  const hz = sh.sz / 2;
  const sy = sh.yBase ?? 0.036;
  const pts: Vec3[] = [
    [sh.x - hx, sy, sh.z + hz],
    [sh.x + hx, sy, sh.z + hz],
    [sh.x + hx + dx, sy, sh.z + hz + dz],
    [sh.x + hx + dx, sy, sh.z - hz + dz],
    [sh.x - hx + dx, sy, sh.z - hz + dz],
    [sh.x - hx, sy, sh.z - hz],
  ];
  drawFlatPoly(ctx, pts, w, h, cam, "rgba(15, 23, 42, 0.14)");
}

function drawSolid(
  ctx: CanvasRenderingContext2D,
  s: Solid,
  w: number,
  h: number,
  cam: CamState
) {
  const v2 = s.v.map((pt) => project3D(pt[0], pt[1], pt[2], w, h, cam));
  if (v2.some((p) => !p)) return;
  for (const f of s.faces) {
    const p0 = v2[f.idx[0]]!;
    const p1 = v2[f.idx[1]]!;
    const p2 = v2[f.idx[2]]!;
    const cross = (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x);
    if (cross >= 0) continue;

    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    for (let i = 1; i < f.idx.length; i++) {
      const pk = v2[f.idx[i]]!;
      ctx.lineTo(pk.x, pk.y);
    }
    ctx.closePath();
    ctx.fillStyle = f.col;
    ctx.fill();
    if (!f.noStroke) {
      ctx.strokeStyle = s.strokeCol || "rgba(18, 23, 32, 0.16)";
      ctx.lineWidth = s.strokeW || 0.7;
      ctx.stroke();
    }

    if (f.windowsGrid && f.idx.length === 4) {
      const { rows, cols, tint, skipBottomCenter } = f.windowsGrid;
      const q0 = s.v[f.idx[0]];
      const q1 = s.v[f.idx[1]];
      const q2 = s.v[f.idx[2]];
      const q3 = s.v[f.idx[3]];
      const padX = 0.08;
      const padY = 0.1;
      const cellW = (1 - padX * 2) / cols;
      const cellH = (1 - padY * 2) / rows;
      for (let r = 0; r < rows; r++) {
        const vA = padY + r * cellH + cellH * 0.18;
        const vB = padY + (r + 1) * cellH - cellH * 0.18;
        for (let c = 0; c < cols; c++) {
          if (skipBottomCenter && r === 0 && Math.abs(c - (cols - 1) / 2) < 0.8) continue;
          const uA = padX + c * cellW + cellW * 0.14;
          const uB = padX + (c + 1) * cellW - cellW * 0.14;
          const wp: Vec3[] = [
            quadLerp3(q0, q1, q2, q3, uA, vA),
            quadLerp3(q0, q1, q2, q3, uB, vA),
            quadLerp3(q0, q1, q2, q3, uB, vB),
            quadLerp3(q0, q1, q2, q3, uA, vB),
          ];
          drawFlatPoly(ctx, wp, w, h, cam, tint, "rgba(15, 23, 42, 0.25)", 0.6);
        }
      }
    }

    if (f.decals && f.idx.length === 4) {
      const q0 = s.v[f.idx[0]];
      const q1 = s.v[f.idx[1]];
      const q2 = s.v[f.idx[2]];
      const q3 = s.v[f.idx[3]];
      const mapV = (vv: number) => (f.flipV ? 1 - vv : vv);
      for (const d of f.decals) {
        if (d.ptsUV) {
          const poly3 = d.ptsUV.map(([u, vv]) => quadLerp3(q0, q1, q2, q3, u, mapV(vv)));
          drawFlatPoly(ctx, poly3, w, h, cam, d.col, d.stroke, d.lineW || 0.6);
        } else if (
          d.u0 !== undefined &&
          d.v0 !== undefined &&
          d.u1 !== undefined &&
          d.v1 !== undefined
        ) {
          const vA = mapV(d.v0);
          const vB = mapV(d.v1);
          const wp: Vec3[] = [
            quadLerp3(q0, q1, q2, q3, d.u0, vA),
            quadLerp3(q0, q1, q2, q3, d.u1, vA),
            quadLerp3(q0, q1, q2, q3, d.u1, vB),
            quadLerp3(q0, q1, q2, q3, d.u0, vB),
          ];
          drawFlatPoly(ctx, wp, w, h, cam, d.col, d.stroke, d.lineW || 0.6);
        }
      }
    }
    if (f.capDecals3D) {
      for (const cd of f.capDecals3D) {
        drawFlatPoly(ctx, cd.pts3, w, h, cam, cd.col, cd.stroke, cd.lineW || 0.6);
      }
    }
  }
}

function addEntity(
  entities: SceneEntity[],
  sortPos: Vec3,
  drawFn: SceneEntity["drawFn"],
  shadow?: ShadowSpec | null,
  depthBias = 0
) {
  entities.push({ sortPos, drawFn, shadow: shadow || null, depthBias });
}

function addSolidEntity(
  entities: SceneEntity[],
  solid: Solid,
  shadow?: ShadowSpec | null,
  depthBias = 0
) {
  addEntity(
    entities,
    solid.center,
    (ctx, w, h, cam) => drawSolid(ctx, solid, w, h, cam),
    shadow,
    depthBias
  );
}

function addBuilding3D(
  entities: SceneEntity[],
  x: number,
  z: number,
  sx: number,
  sy: number,
  sz: number,
  mainHex: string,
  trimHex: string,
  floors: number,
  opts?: { hasPortico?: boolean }
) {
  const o = opts || {};
  const colsX = o.hasPortico ? 5 : Math.max(2, Math.round(sx / 1.55));
  const colsZ = Math.max(2, Math.round(sz / 1.55));
  const plinth = makeBoxSolid(x, 0.03, z, sx + 0.36, 0.24, sz + 0.36, "#94a3b8");
  const tower = makeBoxSolid(x, 0.27, z, sx, sy, sz, mainHex, {
    windowsGrid: { rows: floors, colsX, colsZ, skipPorticoBay: !!o.hasPortico },
  });
  const parapet = makeBoxSolid(x, 0.27 + sy, z, sx - 0.16, 0.2, sz - 0.16, trimHex);
  const penthouse = makeBoxSolid(
    x - sx * 0.18,
    0.47 + sy,
    z - sz * 0.14,
    sx * 0.28,
    0.42,
    sz * 0.3,
    "#64748b"
  );
  const parts = [plinth, tower, parapet, penthouse];

  if (o.hasPortico) {
    const doorZ = z + sz / 2;
    parts.push(makeBoxSolid(x, 0.04, doorZ + 0.35, 3.0, 0.16, 0.9, "#cbd5e1"));
    parts.push(makeBoxSolid(x - 1.15, 0.2, doorZ + 0.52, 0.24, 1.55, 0.24, trimHex));
    parts.push(makeBoxSolid(x + 1.15, 0.2, doorZ + 0.52, 0.24, 1.55, 0.24, trimHex));
    parts.push(makeBoxSolid(x, 0.2, doorZ + 0.04, 1.65, 1.45, 0.12, "#1e293b"));
    parts.push(makeBoxSolid(x, 1.75, doorZ + 0.45, 3.2, 0.22, 1.15, trimHex));
  }

  addEntity(
    entities,
    [x, 0.27 + sy * 0.5, z],
    (ctx, w, h, cam) => {
      parts.forEach((p) => drawSolid(ctx, p, w, h, cam));
    },
    { x, z, sx: sx + 0.3, sy: sy + 0.5, sz: sz + 0.3 }
  );
}

function makeOctWheel(cx: number, cy: number, cz: number, radius: number, halfW: number) {
  const pts: Vec2[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    pts.push([Math.cos(a) * radius, Math.sin(a) * radius]);
  }
  const tire = makeExtrudedXY(cx, cy, cz, pts, halfW, halfW, "#18181b", {
    noStroke: true,
    ambient: 0.48,
    diffuse: 0.42,
  });
  const rimPts: Vec2[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    rimPts.push([Math.cos(a) * radius * 0.56, Math.sin(a) * radius * 0.56]);
  }
  const rim = makeExtrudedXY(cx, cy, cz, rimPts, halfW + 0.012, halfW + 0.012, "#cbd5e1", {
    noStroke: true,
  });
  return { cx, cy, cz, tire, rim };
}

interface BumpDef {
  x: number;
  sx: number;
  sy: number;
  gapIndex?: number;
}

function getBumpLift(x: number, bumps: BumpDef[]): number {
  let maxLift = 0;
  for (const b of bumps) {
    const dx = Math.abs(x - b.x);
    const halfW = b.sx * 0.52;
    if (dx < halfW) {
      const t = 1 - dx / halfW;
      const lift = b.sy * Math.min(1, t * 1.6);
      if (lift > maxLift) maxLift = lift;
    }
  }
  return maxLift;
}

function addCar3D(
  entities: SceneEntity[],
  x: number,
  baseY: number,
  z: number,
  bodyHex: string,
  facingDir: number,
  opts?: { bumps?: BumpDef[]; extraY?: number; braking?: boolean }
) {
  const o = opts || {};
  const dir: 1 | -1 = facingDir >= 0 ? 1 : -1;
  const bumps = o.bumps || [];
  const frontLift = getBumpLift(x + 0.72 * dir, bumps);
  const rearLift = getBumpLift(x - 0.72 * dir, bumps);
  const lift = (frontLift + rearLift) * 0.5 + (o.extraY || 0);
  const cy = baseY + lift;
  const pitchWorld = Math.atan2(frontLift - rearLift, 1.44);
  const pitchRad = dir === 1 ? pitchWorld : -pitchWorld;

  const cosP = Math.cos(pitchWorld);
  const sinP = Math.sin(pitchWorld);
  const wheelSpecs: Vec3[] = [
    [0.72 * dir, 0.23, 0.54],
    [0.72 * dir, 0.23, -0.54],
    [-0.72 * dir, 0.23, 0.54],
    [-0.72 * dir, 0.23, -0.54],
  ];
  const wheels = wheelSpecs.map(([wx, wy, wz]) => {
    const rx = wx * cosP - (wy - 0.23) * sinP;
    const ry = wx * sinP + (wy - 0.23) * cosP + 0.23;
    return makeOctWheel(x + rx, cy + ry, z + wz, 0.23, 0.08);
  });

  const bodyPts: Vec2[] = [
    [-1.16, 0.16],
    [1.16, 0.16],
    [1.19, 0.39],
    [0.6, 0.5],
    [-0.78, 0.5],
    [-1.15, 0.44],
  ];
  const tailCol = o.braking ? "#ff2d20" : "#dc2626";
  const chassis = makeExtrudedXY(x, cy, z, bodyPts, 0.56, 0.54, bodyHex, {
    dir,
    pitchRad,
    edges: {
      0: { col: "#1e293b" },
      1: {
        decals: [
          { u0: 0.08, v0: 0.38, u1: 0.28, v1: 0.8, col: "#fef08a", stroke: "#ca8a04" },
          { u0: 0.72, v0: 0.38, u1: 0.92, v1: 0.8, col: "#fef08a", stroke: "#ca8a04" },
          { u0: 0.34, v0: 0.26, u1: 0.66, v1: 0.72, col: "#1e293b" },
          { u0: 0.41, v0: 0.1, u1: 0.59, v1: 0.24, col: "#f8fafc" },
        ],
      },
      5: {
        decals: [
          { u0: 0.08, v0: 0.22, u1: 0.28, v1: 0.58, col: tailCol, stroke: "#7f1d1d" },
          { u0: 0.72, v0: 0.22, u1: 0.92, v1: 0.58, col: tailCol, stroke: "#7f1d1d" },
          { u0: 0.38, v0: 0.26, u1: 0.62, v1: 0.48, col: "#f8fafc" },
          { u0: 0.16, v0: 0.72, u1: 0.84, v1: 0.94, col: "#1e293b" },
        ],
      },
    },
    capDecals: [
      {
        ptsXY: [
          [-0.43, 0.17],
          [0.43, 0.17],
          [0.43, 0.22],
          [-0.43, 0.22],
        ],
        col: "#1e293b",
      },
      {
        ptsXY: [
          [0.47, 0.16],
          [0.97, 0.16],
          [0.9, 0.4],
          [0.54, 0.4],
        ],
        col: "#0f172a",
      },
      {
        ptsXY: [
          [-0.97, 0.16],
          [-0.47, 0.16],
          [-0.54, 0.4],
          [-0.9, 0.4],
        ],
        col: "#0f172a",
      },
    ],
  });

  const cabinPts: Vec2[] = [
    [-0.75, 0.49],
    [0.58, 0.49],
    [0.21, 0.94],
    [-0.43, 0.94],
  ];
  const cabin = makeExtrudedXY(x, cy, z, cabinPts, 0.52, 0.41, bodyHex, {
    dir,
    pitchRad,
    edges: {
      1: {
        decals: [
          { u0: 0.08, v0: 0.09, u1: 0.92, v1: 0.9, col: "#1e293b", stroke: "#0f172a" },
          {
            ptsUV: [
              [0.15, 0.2],
              [0.36, 0.2],
              [0.52, 0.82],
              [0.3, 0.82],
            ],
            col: "rgba(186, 230, 253, 0.35)",
          },
        ],
      },
      3: {
        decals: [{ u0: 0.1, v0: 0.1, u1: 0.9, v1: 0.88, col: "#1e293b", stroke: "#0f172a" }],
      },
    },
    capDecals: [
      {
        ptsXY: [
          [-0.04, 0.54],
          [0.44, 0.54],
          [0.18, 0.88],
          [-0.04, 0.88],
        ],
        col: "#1e293b",
        stroke: "#0f172a",
      },
      {
        ptsXY: [
          [-0.62, 0.54],
          [-0.11, 0.54],
          [-0.11, 0.88],
          [-0.4, 0.88],
        ],
        col: "#334155",
        stroke: "#0f172a",
      },
    ],
  });

  const mirrorF = makeBoxSolid(
    x + 0.34 * dir,
    cy + 0.51,
    z + 0.57,
    0.11,
    0.08,
    0.1,
    bodyHex,
    { noStroke: true }
  );
  const mirrorB = makeBoxSolid(
    x + 0.34 * dir,
    cy + 0.51,
    z - 0.57,
    0.11,
    0.08,
    0.1,
    bodyHex,
    { noStroke: true }
  );

  addEntity(
    entities,
    [x, cy + 0.45, z],
    (ctx, w, h, cam) => {
      const cPr = project3D(x, cy + 0.45, z, w, h, cam);
      const centerZ = cPr ? cPr.z : 999;
      const wWithZ = wheels.map((wh) => {
        const p = project3D(wh.cx, wh.cy, wh.cz, w, h, cam);
        return { wh, z: p ? p.z : 999 };
      });
      wWithZ.sort((a, b) => b.z - a.z);
      const farW = wWithZ.filter((it) => it.z > centerZ);
      const nearW = wWithZ.filter((it) => it.z <= centerZ);

      const mfPr = project3D(x + 0.36 * dir, cy + 0.56, z + 0.59, w, h, cam);
      const mbPr = project3D(x + 0.36 * dir, cy + 0.56, z - 0.59, w, h, cam);
      const farMirror = mfPr && mbPr && mfPr.z > mbPr.z ? mirrorF : mirrorB;
      const nearMirror = farMirror === mirrorF ? mirrorB : mirrorF;

      farW.forEach((it) => {
        drawSolid(ctx, it.wh.tire, w, h, cam);
        drawSolid(ctx, it.wh.rim, w, h, cam);
      });
      drawSolid(ctx, farMirror, w, h, cam);
      drawSolid(ctx, chassis, w, h, cam);
      drawSolid(ctx, cabin, w, h, cam);
      drawSolid(ctx, nearMirror, w, h, cam);
      nearW.forEach((it) => {
        drawSolid(ctx, it.wh.tire, w, h, cam);
        drawSolid(ctx, it.wh.rim, w, h, cam);
      });
    },
    { x, z, sx: 2.35, sy: 0.92, sz: 1.24, yBase: baseY + 0.015 }
  );
}

function addBus3D(
  entities: SceneEntity[],
  x: number,
  baseY: number,
  z: number,
  facingDir: number,
  opts?: { bumps?: BumpDef[] }
) {
  const o = opts || {};
  const dir: 1 | -1 = facingDir >= 0 ? 1 : -1;
  const bumps = o.bumps || [];
  const lift = (getBumpLift(x + 1.0 * dir, bumps) + getBumpLift(x - 1.0 * dir, bumps)) * 0.5;
  const cy = baseY + lift;

  const wheels = [
    makeOctWheel(x + 1.05 * dir, cy + 0.26, z + 0.68, 0.26, 0.1),
    makeOctWheel(x + 1.05 * dir, cy + 0.26, z - 0.68, 0.26, 0.1),
    makeOctWheel(x - 1.05 * dir, cy + 0.26, z + 0.68, 0.26, 0.1),
    makeOctWheel(x - 1.05 * dir, cy + 0.26, z - 0.68, 0.26, 0.1),
  ];

  const lowerPts: Vec2[] = [
    [-1.82, 0.24],
    [1.82, 0.24],
    [1.84, 0.84],
    [-1.82, 0.84],
  ];
  const lowerBody = makeExtrudedXY(x, cy, z, lowerPts, 0.72, 0.72, "#910029", {
    dir,
    edges: {
      1: {
        decals: [
          { u0: 0.08, v0: 0.22, u1: 0.26, v1: 0.48, col: "#fef08a", stroke: "#ca8a04" },
          { u0: 0.74, v0: 0.22, u1: 0.92, v1: 0.48, col: "#fef08a", stroke: "#ca8a04" },
          { u0: 0.34, v0: 0.16, u1: 0.66, v1: 0.42, col: "#1e293b" },
        ],
      },
      3: {
        decals: [
          { u0: 0.08, v0: 0.42, u1: 0.22, v1: 0.72, col: "#ef4444" },
          { u0: 0.78, v0: 0.42, u1: 0.92, v1: 0.72, col: "#ef4444" },
          { u0: 0.28, v0: 0.22, u1: 0.72, v1: 0.68, col: "#4c0519" },
        ],
      },
    },
  });

  const upperPts: Vec2[] = [
    [-1.82, 0.84],
    [1.84, 0.84],
    [1.72, 1.54],
    [-1.8, 1.54],
  ];
  const busCapDecals: Array<{ ptsXY: Vec2[]; col: string; stroke?: string }> = [];
  for (let wi = 0; wi < 4; wi++) {
    const x0 = -1.55 + wi * 0.78;
    busCapDecals.push({
      ptsXY: [
        [x0, 0.94],
        [x0 + 0.62, 0.94],
        [x0 + 0.62, 1.44],
        [x0, 1.44],
      ],
      col: "#1e293b",
      stroke: "#0f172a",
    });
  }
  const upperBody = makeExtrudedXY(x, cy, z, upperPts, 0.72, 0.68, "#f8fafc", {
    dir,
    edges: {
      1: {
        decals: [
          { u0: 0.08, v0: 0.08, u1: 0.92, v1: 0.74, col: "#1e293b", stroke: "#0f172a" },
          { u0: 0.22, v0: 0.78, u1: 0.78, v1: 0.92, col: "#f59e0b" },
          {
            ptsUV: [
              [0.14, 0.16],
              [0.34, 0.16],
              [0.52, 0.68],
              [0.32, 0.68],
            ],
            col: "rgba(186, 230, 253, 0.32)",
          },
        ],
      },
      3: {
        decals: [{ u0: 0.14, v0: 0.2, u1: 0.86, v1: 0.76, col: "#1e293b" }],
      },
    },
    capDecals: busCapDecals,
  });

  const acPod = makeBoxSolid(x - 0.15 * dir, cy + 1.54, z, 1.35, 0.18, 0.86, "#cbd5e1");

  addEntity(
    entities,
    [x, cy + 0.8, z],
    (ctx, w, h, cam) => {
      const cPr = project3D(x, cy + 0.8, z, w, h, cam);
      const centerZ = cPr ? cPr.z : 999;
      const wWithZ = wheels.map((wh) => {
        const p = project3D(wh.cx, wh.cy, wh.cz, w, h, cam);
        return { wh, z: p ? p.z : 999 };
      });
      wWithZ.sort((a, b) => b.z - a.z);
      wWithZ
        .filter((it) => it.z > centerZ)
        .forEach((it) => {
          drawSolid(ctx, it.wh.tire, w, h, cam);
          drawSolid(ctx, it.wh.rim, w, h, cam);
        });
      drawSolid(ctx, lowerBody, w, h, cam);
      drawSolid(ctx, upperBody, w, h, cam);
      drawSolid(ctx, acPod, w, h, cam);
      wWithZ
        .filter((it) => it.z <= centerZ)
        .forEach((it) => {
          drawSolid(ctx, it.wh.tire, w, h, cam);
          drawSolid(ctx, it.wh.rim, w, h, cam);
        });
    },
    { x, z, sx: 3.7, sy: 1.55, sz: 1.48, yBase: baseY + 0.015 }
  );
}

function addSpeedbump3D(
  entities: SceneEntity[],
  x: number,
  y: number,
  zStart: number,
  zEnd: number,
  sx: number,
  sy: number,
  isNormed: boolean,
  opts?: { gapIndex?: number }
) {
  const o = opts || {};
  const segCount = isNormed ? 6 : 5;
  const totalZ = zEnd - zStart;
  const segZ = totalZ / segCount;

  for (let i = 0; i < segCount; i++) {
    if (!isNormed && o.gapIndex === i) continue;
    const cz = zStart + (i + 0.5) * segZ;
    const hMod = isNormed ? 1 : 0.85 + ((i * 37 + Math.round(x * 10)) % 5) * 0.08;
    const curSy = sy * hMod;
    const curSx = sx * (isNormed ? 1 : 0.9 + ((i * 19) % 3) * 0.09);
    const hx = curSx * 0.5;
    const prof: Vec2[] = isNormed
      ? [
          [-hx, 0],
          [hx, 0],
          [hx * 0.65, curSy * 0.65],
          [hx * 0.25, curSy],
          [-hx * 0.25, curSy],
          [-hx * 0.65, curSy * 0.65],
        ]
      : [
          [-hx, 0],
          [hx, 0],
          [hx * 0.52, curSy * 0.72],
          [hx * 0.08, curSy],
          [-hx * 0.35, curSy * 0.92],
          [-hx * 0.68, curSy * 0.52],
        ];

    const segCol = isNormed
      ? i % 2 === 0
        ? "#facc15"
        : "#27272a"
      : i % 2 === 0
        ? "#57534e"
        : "#44403c";

    const solid = makeExtrudedXY(x, y, cz, prof, segZ * 0.5, segZ * 0.5, segCol, {
      strokeCol: isNormed ? "rgba(15, 23, 42, 0.22)" : "rgba(15, 23, 42, 0.35)",
      strokeW: 0.7,
    });
    addSolidEntity(entities, solid, null, 0.58);
  }
}

function addRoadSign3D(entities: SceneEntity[], x: number, z: number, kind: "school" | "bump") {
  const pole = makeBoxSolid(x, 0.04, z, 0.11, 2.25, 0.11, "#64748b");
  const board = makeBoxSolid(x, 1.92, z, 0.82, 0.82, 0.08, "#f8fafc", {
    decalsByKind: {
      front: [
        { u0: 0.07, v0: 0.07, u1: 0.93, v1: 0.93, col: "#fef08a", stroke: "#dc2626", lineW: 2.0 },
        kind === "school"
          ? {
              ptsUV: [
                [0.24, 0.22],
                [0.76, 0.22],
                [0.76, 0.34],
                [0.24, 0.34],
              ],
              col: "#18181b",
            }
          : {
              ptsUV: [
                [0.2, 0.24],
                [0.8, 0.24],
                [0.64, 0.56],
                [0.36, 0.56],
              ],
              col: "#18181b",
            },
        ...(kind === "school"
          ? [
              { u0: 0.32, v0: 0.42, u1: 0.45, v1: 0.78, col: "#18181b" },
              { u0: 0.55, v0: 0.42, u1: 0.68, v1: 0.7, col: "#18181b" },
            ]
          : []),
      ],
    },
  });
  addEntity(
    entities,
    [x, 1.1, z],
    (ctx, w, h, cam) => {
      drawSolid(ctx, pole, w, h, cam);
      drawSolid(ctx, board, w, h, cam);
    },
    { x, z, sx: 0.4, sy: 2.2, sz: 0.4 }
  );
}

function addTree3D(entities: SceneEntity[], x: number, z: number) {
  const trunk = makeBoxSolid(x, 0.04, z, 0.32, 1.45, 0.32, "#78350f");
  const lowProf: Vec2[] = [
    [-0.92, 0],
    [0.92, 0],
    [0.76, 0.92],
    [-0.76, 0.92],
  ];
  const topProf: Vec2[] = [
    [-0.64, 0],
    [0.64, 0],
    [0.44, 0.8],
    [-0.44, 0.8],
  ];
  const canopyLow = makeExtrudedXY(x, 1.38, z, lowProf, 0.92, 0.76, "#16a34a");
  const canopyTop = makeExtrudedXY(x, 2.22, z, topProf, 0.64, 0.44, "#4ade80");
  addEntity(
    entities,
    [x, 1.6, z],
    (ctx, w, h, cam) => {
      drawSolid(ctx, trunk, w, h, cam);
      drawSolid(ctx, canopyLow, w, h, cam);
      drawSolid(ctx, canopyTop, w, h, cam);
    },
    { x, z, sx: 1.6, sy: 2.9, sz: 1.6 }
  );
}

function addChild3D(
  entities: SceneEntity[],
  x: number,
  y: number,
  z: number,
  shirtHex: string,
  bagHex: string,
  walkPhase: number,
  walkAxis?: "x" | "z"
) {
  const stride = walkPhase ? Math.sin(walkPhase) * 0.14 : 0;
  const bob = walkPhase ? Math.abs(Math.sin(walkPhase)) * 0.05 : 0;
  const py = y + bob;
  const alongX = walkAxis === "x";
  const legL = makeBoxSolid(
    x + (alongX ? stride : -0.08),
    y,
    z + (alongX ? -0.07 : stride),
    0.12,
    0.4,
    0.14,
    "#1e293b"
  );
  const legR = makeBoxSolid(
    x + (alongX ? -stride : 0.08),
    y,
    z + (alongX ? 0.07 : -stride),
    0.12,
    0.4,
    0.14,
    "#1e293b"
  );
  const torso = makeBoxSolid(x, py + 0.4, z, 0.32, 0.42, 0.24, shirtHex);
  const bag = makeBoxSolid(
    x + (alongX ? -0.17 : 0),
    py + 0.44,
    z + (alongX ? 0 : -0.17),
    alongX ? 0.12 : 0.26,
    0.32,
    alongX ? 0.24 : 0.12,
    bagHex || "#910029"
  );
  const head = makeBoxSolid(x, py + 0.82, z, 0.22, 0.22, 0.22, "#fed7aa");
  const hair = makeBoxSolid(x, py + 1.0, z, 0.24, 0.07, 0.24, "#1e293b", { noStroke: true });
  addEntity(
    entities,
    [x, py + 0.5, z],
    (ctx, w, h, cam) => {
      [legL, legR, bag, torso, head, hair].forEach((p) => drawSolid(ctx, p, w, h, cam));
    },
    { x, z, sx: 0.34, sy: 1.0, sz: 0.34, yBase: y }
  );
}

function addPedestrian3D(
  entities: SceneEntity[],
  x: number,
  y: number,
  z: number,
  shirtHex: string,
  isWheelchair: boolean,
  walkPhase: number
) {
  if (isWheelchair) {
    const wL = makeOctWheel(x, y + 0.28, z + 0.3, 0.28, 0.04);
    const wR = makeOctWheel(x, y + 0.28, z - 0.3, 0.28, 0.04);
    const seat = makeBoxSolid(x, y + 0.28, z, 0.48, 0.12, 0.48, "#1e293b");
    const back = makeBoxSolid(x - 0.2, y + 0.4, z, 0.1, 0.46, 0.46, "#334155");
    const torso = makeBoxSolid(x - 0.04, y + 0.4, z, 0.32, 0.48, 0.38, shirtHex);
    const legs = makeBoxSolid(x + 0.2, y + 0.22, z, 0.34, 0.14, 0.32, "#1e293b");
    const head = makeBoxSolid(x - 0.02, y + 0.88, z, 0.26, 0.26, 0.26, "#fed7aa");
    addEntity(
      entities,
      [x, y + 0.55, z],
      (ctx, w, h, cam) => {
        const pL = project3D(wL.cx, wL.cy, wL.cz, w, h, cam);
        const pR = project3D(wR.cx, wR.cy, wR.cz, w, h, cam);
        const farW = pL && pR && pL.z > pR.z ? wL : wR;
        const nearW = farW === wL ? wR : wL;
        drawSolid(ctx, farW.tire, w, h, cam);
        drawSolid(ctx, farW.rim, w, h, cam);
        [seat, back, legs, torso, head].forEach((p) => drawSolid(ctx, p, w, h, cam));
        drawSolid(ctx, nearW.tire, w, h, cam);
        drawSolid(ctx, nearW.rim, w, h, cam);
      },
      { x, z, sx: 0.65, sy: 1.1, sz: 0.65, yBase: y }
    );
  } else {
    const stride = walkPhase ? Math.sin(walkPhase) * 0.16 : 0;
    const legL = makeBoxSolid(x - 0.09, y, z + stride, 0.14, 0.6, 0.16, "#1e293b");
    const legR = makeBoxSolid(x + 0.09, y, z - stride, 0.14, 0.6, 0.16, "#1e293b");
    const torso = makeBoxSolid(x, y + 0.6, z, 0.42, 0.54, 0.3, shirtHex);
    const head = makeBoxSolid(x, y + 1.14, z, 0.26, 0.26, 0.26, "#fed7aa");
    addEntity(
      entities,
      [x, y + 0.7, z],
      (ctx, w, h, cam) => {
        [legL, legR, torso, head].forEach((p) => drawSolid(ctx, p, w, h, cam));
      },
      { x, z, sx: 0.42, sy: 1.35, sz: 0.36, yBase: y }
    );
  }
}

function addDumpster3D(entities: SceneEntity[], x: number, z: number, lidHex: string) {
  const body = makeBoxSolid(x, 0.16, z, 1.08, 0.96, 0.86, "#334155");
  const lid = makeBoxSolid(x, 1.12, z - 0.04, 1.14, 0.18, 0.92, lidHex);
  const w1 = makeBoxSolid(x - 0.36, 0.04, z + 0.36, 0.18, 0.14, 0.12, "#18181b");
  const w2 = makeBoxSolid(x + 0.36, 0.04, z + 0.36, 0.18, 0.14, 0.12, "#18181b");
  addEntity(
    entities,
    [x, 0.6, z],
    (ctx, w, h, cam) => {
      [w1, w2, body, lid].forEach((p) => drawSolid(ctx, p, w, h, cam));
    },
    { x, z, sx: 1.15, sy: 1.25, sz: 0.95 }
  );
}

function addRecyclingShelter3D(entities: SceneEntity[], x: number, z: number) {
  const base = makeBoxSolid(x, 0.04, z, 3.2, 0.08, 1.6, "#94a3b8");
  const posts = [
    {
      s: makeBoxSolid(x - 1.45, 0.12, z - 0.65, 0.12, 1.55, 0.12, "#475569"),
      pos: [x - 1.45, 0.9, z - 0.65] as Vec3,
    },
    {
      s: makeBoxSolid(x + 1.45, 0.12, z - 0.65, 0.12, 1.55, 0.12, "#475569"),
      pos: [x + 1.45, 0.9, z - 0.65] as Vec3,
    },
    {
      s: makeBoxSolid(x - 1.45, 0.12, z + 0.65, 0.12, 1.4, 0.12, "#475569"),
      pos: [x - 1.45, 0.9, z + 0.65] as Vec3,
    },
    {
      s: makeBoxSolid(x + 1.45, 0.12, z + 0.65, 0.12, 1.4, 0.12, "#475569"),
      pos: [x + 1.45, 0.9, z + 0.65] as Vec3,
    },
  ];
  const b1 = makeBoxSolid(x - 0.85, 0.12, z, 0.72, 0.98, 0.74, "#eab308");
  const b2 = makeBoxSolid(x, 0.12, z, 0.72, 0.98, 0.74, "#2563eb");
  const b3 = makeBoxSolid(x + 0.85, 0.12, z, 0.72, 0.98, 0.74, "#16a34a");
  const roof = makeExtrudedXY(
    x,
    1.5,
    z,
    [
      [-1.65, 0.0],
      [1.65, 0.0],
      [1.55, 0.22],
      [-1.55, 0.22],
    ],
    0.85,
    0.8,
    "#15803d"
  );
  addEntity(
    entities,
    [x, 0.9, z],
    (ctx, w, h, cam) => {
      const cPr = project3D(x, 0.9, z, w, h, cam);
      const cz = cPr ? cPr.z : 999;
      const pWithZ = posts.map((pt) => {
        const p = project3D(pt.pos[0], pt.pos[1], pt.pos[2], w, h, cam);
        return { s: pt.s, z: p ? p.z : 999 };
      });
      pWithZ.sort((a, b) => b.z - a.z);
      drawSolid(ctx, base, w, h, cam);
      pWithZ.filter((it) => it.z > cz).forEach((it) => drawSolid(ctx, it.s, w, h, cam));
      [b1, b2, b3].forEach((b) => drawSolid(ctx, b, w, h, cam));
      pWithZ.filter((it) => it.z <= cz).forEach((it) => drawSolid(ctx, it.s, w, h, cam));
      drawSolid(ctx, roof, w, h, cam);
    },
    { x, z, sx: 3.3, sy: 1.7, sz: 1.7 }
  );
}

function addCone3D(entities: SceneEntity[], x: number, z: number) {
  const base = makeBoxSolid(x, 0.02, z, 0.38, 0.06, 0.38, "#18181b");
  const cone = makeExtrudedXY(
    x,
    0.08,
    z,
    [
      [-0.14, 0],
      [0.14, 0],
      [0.05, 0.48],
      [-0.05, 0.48],
    ],
    0.14,
    0.05,
    "#f97316",
    {
      edges: {
        1: { decals: [{ u0: 0.05, v0: 0.35, u1: 0.95, v1: 0.62, col: "#f8fafc" }] },
        3: { decals: [{ u0: 0.05, v0: 0.35, u1: 0.95, v1: 0.62, col: "#f8fafc" }] },
      },
    }
  );
  addEntity(
    entities,
    [x, 0.25, z],
    (ctx, w, h, cam) => {
      drawSolid(ctx, base, w, h, cam);
      drawSolid(ctx, cone, w, h, cam);
    },
    { x, z, sx: 0.36, sy: 0.5, sz: 0.36, yBase: 0.02 }
  );
}

function renderEntitiesAndLabels(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cam: CamState,
  entities: SceneEntity[],
  labels: SceneLabel[],
  arcs: SceneArc[],
  timeS: number,
  clipMode: "left" | "right" | "full",
  splitX: number
) {
  entities.forEach((e) => {
    if (e.shadow) drawCastShadow(ctx, e.shadow, w, h, cam);
  });

  entities.forEach((e) => {
    const pr = project3D(e.sortPos[0], e.sortPos[1], e.sortPos[2], w, h, cam);
    e._depth = (pr ? pr.z : 9999) + (e.depthBias || 0);
  });
  entities.sort((a, b) => (b._depth ?? 0) - (a._depth ?? 0));
  entities.forEach((e) => e.drawFn(ctx, w, h, cam));

  arcs.forEach((arc) => {
    ctx.save();
    ctx.strokeStyle = arc.color;
    ctx.lineWidth = 2.6;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    for (let t = 0; t <= 1.001; t += 0.04) {
      const ax = arc.from[0] + (arc.to[0] - arc.from[0]) * t;
      const ay =
        arc.from[1] + (arc.to[1] - arc.from[1]) * t + Math.sin(t * Math.PI) * (arc.height || 3.0);
      const az = arc.from[2] + (arc.to[2] - arc.from[2]) * t;
      const pr = project3D(ax, ay, az, w, h, cam);
      if (pr) {
        if (t === 0) ctx.moveTo(pr.x, pr.y);
        else ctx.lineTo(pr.x, pr.y);
      }
    }
    ctx.stroke();
    ctx.restore();
  });

  ctx.font = "600 11px 'Plus Jakarta Sans', 'Segoe UI', sans-serif";
  const pulse = 5 + Math.sin(timeS * 4) * 2;
  labels.forEach((lbl) => {
    const base = project3D(lbl.pos[0], 0.1, lbl.pos[2], w, h, cam);
    const top = project3D(lbl.pos[0], lbl.pos[1], lbl.pos[2], w, h, cam);
    if (!base || !top) return;
    if (clipMode === "left" && top.x > splitX + 4) return;
    if (clipMode === "right" && top.x < splitX - 4) return;

    if (lbl.isGps) {
      ctx.strokeStyle = "#0891b2";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(base.x, base.y);
      ctx.lineTo(top.x, top.y);
      ctx.stroke();
      ctx.strokeStyle = "rgba(6, 182, 212, 0.55)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(base.x, base.y, pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#06b6d4";
      ctx.beginPath();
      ctx.arc(base.x, base.y, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    const tw = ctx.measureText(lbl.text).width + 14;
    const bx = Math.max(8, Math.min(w - tw - 8, top.x - tw / 2));
    const by = Math.max(36, top.y - 22);
    ctx.fillStyle = lbl.bg;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, tw, 21, 5);
    else ctx.rect(bx, by, tw, 21);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
    ctx.lineWidth = 0.8;
    ctx.stroke();
    ctx.fillStyle = lbl.fg || "#F3F6F8";
    ctx.fillText(lbl.text, bx + 7, by + 14);
  });
}

function drawBaseBlock(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cam: CamState,
  isOpt: boolean,
  skipMedianRanges?: Array<[number, number]>
) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, isOpt ? "#d5e7f2" : "#dde3e9");
  grad.addColorStop(1, isOpt ? "#edf3f7" : "#cdd5de");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  drawFlatPoly(
    ctx,
    [
      [-16, -0.45, -10.5],
      [16, -0.45, -10.5],
      [16, -0.45, 9.5],
      [-16, -0.45, 9.5],
    ],
    w,
    h,
    cam,
    "#64748b"
  );
  drawFlatPoly(
    ctx,
    [
      [-16, 0, -10.5],
      [16, 0, -10.5],
      [16, 0, 9.5],
      [-16, 0, 9.5],
    ],
    w,
    h,
    cam,
    "#cbd5e1",
    "#64748b",
    1
  );

  drawFlatPoly(
    ctx,
    [
      [-15, 0.04, -9.8],
      [15, 0.04, -9.8],
      [15, 0.04, -0.5],
      [-15, 0.04, -0.5],
    ],
    w,
    h,
    cam,
    "#e2e8f0",
    "#94a3b8",
    1
  );
  drawFlatPoly(
    ctx,
    [
      [-15, 0.04, 6.4],
      [15, 0.04, 6.4],
      [15, 0.04, 8.8],
      [-15, 0.04, 8.8],
    ],
    w,
    h,
    cam,
    "#cbd5e1",
    "#94a3b8",
    1
  );
  drawFlatPoly(
    ctx,
    [
      [-15, 0.01, -0.5],
      [15, 0.01, -0.5],
      [15, 0.04, -0.5],
      [-15, 0.04, -0.5],
    ],
    w,
    h,
    cam,
    "#94a3b8"
  );

  drawFlatPoly(
    ctx,
    [
      [-15, 0.01, -0.5],
      [15, 0.01, -0.5],
      [15, 0.01, 6.4],
      [-15, 0.01, 6.4],
    ],
    w,
    h,
    cam,
    "#333945",
    "#121720",
    1
  );
  drawFlatPoly(
    ctx,
    [
      [-14.5, 0.02, -0.25],
      [14.5, 0.02, -0.25],
      [14.5, 0.02, -0.15],
      [-14.5, 0.02, -0.15],
    ],
    w,
    h,
    cam,
    "rgba(248,250,252,0.35)"
  );
  drawFlatPoly(
    ctx,
    [
      [-14.5, 0.02, 6.05],
      [14.5, 0.02, 6.05],
      [14.5, 0.02, 6.15],
      [-14.5, 0.02, 6.15],
    ],
    w,
    h,
    cam,
    "rgba(248,250,252,0.35)"
  );
  const skips = skipMedianRanges || [];
  for (let rx = -13; rx <= 11.5; rx += 3.6) {
    const rx2 = rx + 1.9;
    if (skips.some(([a, b]) => rx2 > a && rx < b)) continue;
    drawFlatPoly(
      ctx,
      [
        [rx, 0.02, 2.8],
        [rx2, 0.02, 2.8],
        [rx2, 0.02, 3.08],
        [rx, 0.02, 3.08],
      ],
      w,
      h,
      cam,
      "rgba(248,250,252,0.75)"
    );
  }
}

function renderSceneById(
  sceneId: string,
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cam: CamState,
  isOpt: boolean,
  timeS: number,
  clipMode: "left" | "right" | "full",
  splitX: number
) {
  if (sceneId === "ex1") {
    drawBaseBlock(ctx, w, h, cam, isOpt, isOpt ? [[-2.4, 2.4], [-6.5, -4.7]] : []);
    const bumps: BumpDef[] = isOpt ? [{ x: -5.6, sx: 1.3, sy: 0.17 }] : [];
    if (isOpt) {
      for (let cz = -0.1; cz <= 5.6; cz += 1.05) {
        drawFlatPoly(
          ctx,
          [
            [-1.6, 0.025, cz],
            [1.6, 0.025, cz],
            [1.6, 0.025, cz + 0.58],
            [-1.6, 0.025, cz + 0.58],
          ],
          w,
          h,
          cam,
          "#F8FAFC"
        );
      }
      drawFlatPoly(
        ctx,
        [
          [-2.7, 0.025, 3.1],
          [-2.45, 0.025, 3.1],
          [-2.45, 0.025, 6.0],
          [-2.7, 0.025, 6.0],
        ],
        w,
        h,
        cam,
        "rgba(248,250,252,0.85)"
      );
      drawFlatPoly(
        ctx,
        [
          [2.45, 0.025, -0.2],
          [2.7, 0.025, -0.2],
          [2.7, 0.025, 2.7],
          [2.45, 0.025, 2.7],
        ],
        w,
        h,
        cam,
        "rgba(248,250,252,0.85)"
      );
    }

    let c1: number;
    let c2: number;
    let braking1 = false;
    let braking2 = false;
    let kidsCrossing = false;
    const phase = timeS % 10;
    if (!isOpt) {
      c1 = -12 + ((timeS * 6.4) % 24);
      c2 = 12 - ((timeS * 5.8) % 24);
    } else if (phase < 6.2) {
      kidsCrossing = true;
      const approach = Math.min(1, phase / 1.4);
      c1 = -9.5 + approach * 5.3;
      c2 = 9.0 - approach * 5.0;
      braking1 = approach > 0.3;
      braking2 = approach > 0.3;
    } else {
      const drive = (phase - 6.2) / 3.8;
      c1 = -4.2 + drive * 16.2;
      c2 = 4.0 - drive * 16.0;
    }

    const entities: SceneEntity[] = [];
    addBuilding3D(entities, 0, -6.4, 9.6, 4.1, 4.0, "#F59E0B", "#910029", 2, {
      hasPortico: true,
    });
    addSolidEntity(entities, makeBoxSolid(-3.5, 0.04, -3.5, 3.2, 0.72, 0.24, "#cbd5e1"));
    addSolidEntity(entities, makeBoxSolid(3.5, 0.04, -3.5, 3.2, 0.72, 0.24, "#cbd5e1"));
    addTree3D(entities, -7.8, -5.2);
    addTree3D(entities, 7.8, -5.2);

    if (isOpt) {
      addSpeedbump3D(entities, -5.6, 0.015, -0.25, 6.15, 1.3, 0.17, true);
      addRoadSign3D(entities, -2.8, -0.9, "school");
    }

    addCar3D(entities, c1, 0.015, 4.4, "#f8fafc", 1, {
      bumps,
      braking: braking1 || (isOpt && Math.abs(c1 + 5.6) < 1.8),
    });
    addCar3D(entities, c2, 0.015, 1.4, "#0284c7", -1, { bumps, braking: braking2 });

    if (!isOpt) {
      addChild3D(entities, -1.1, 0.04, -0.8, "#2563EB", "#facc15", 0);
      addChild3D(entities, -0.35, 0.04, -0.55, "#dc2626", "#1e293b", 0);
      addChild3D(entities, 0.4, 0.04, -0.9, "#16a34a", "#f59e0b", 0);
      addChild3D(entities, 1.05, 0.04, -0.7, "#ea580c", "#2563EB", 0);
      addPedestrian3D(entities, -1.8, 0.04, -1.1, "#475569", false, 0);
    } else if (kidsCrossing) {
      const prog = phase / 6.2;
      const zA = -1.1 + prog * 8.1;
      const zB = -1.6 + prog * 8.4;
      addChild3D(entities, -0.75, 0.04, zA, "#2563EB", "#facc15", timeS * 6.5);
      addChild3D(entities, 0.05, 0.04, Math.min(7.2, zA + 0.35), "#dc2626", "#910029", timeS * 6.8 + 1);
      addChild3D(entities, 0.8, 0.04, Math.max(-1.2, zB), "#16a34a", "#f59e0b", timeS * 6.2 + 2);
      addPedestrian3D(entities, 1.35, 0.04, zA - 0.25, "#334155", false, timeS * 5.2);
    } else {
      addChild3D(entities, -0.75, 0.04, -1.1, "#2563EB", "#facc15", 0);
      addChild3D(entities, 0.1, 0.04, -1.0, "#dc2626", "#910029", 0);
      addPedestrian3D(entities, 1.15, 0.04, -1.15, "#334155", false, 0);
    }

    const labels: SceneLabel[] = [{ pos: [0, 5.0, -6.4], text: "École Primaire / CEM", bg: "#121720" }];
    if (!isOpt) {
      labels.push({ pos: [0, 2.2, -0.9], text: "GPS // Aucun passage piéton !", bg: "#910029", isGps: true });
      labels.push({ pos: [c1, 1.9, 4.4], text: "Vitesse non régulée", bg: "#b45309" });
    } else {
      labels.push({ pos: [0, 1.6, 2.6], text: "[OK] Passage zébré + Zone 30", bg: "#15803d" });
    }
    renderEntitiesAndLabels(ctx, w, h, cam, entities, labels, [], timeS, clipMode, splitX);
    return;
  }

  if (sceneId === "ex2") {
    drawBaseBlock(
      ctx,
      w,
      h,
      cam,
      isOpt,
      isOpt ? [[-0.4, 1.4]] : [[-9.2, -7.6], [-4.2, -2.4], [1.2, 2.8], [6.8, 8.6]]
    );
    const entities: SceneEntity[] = [];
    addBuilding3D(entities, -7.8, -5.8, 5.4, 3.8, 3.6, "#94a3b8", "#334155", 2);
    addBuilding3D(entities, 7.2, -5.8, 5.6, 5.6, 3.6, "#64748b", "#1e293b", 3);
    addTree3D(entities, -0.5, -5.4);

    const labels: SceneLabel[] = [];
    if (!isOpt) {
      const bumpDefs: BumpDef[] = [
        { x: -8.4, sx: 1.05, sy: 0.28, gapIndex: -1 },
        { x: -3.3, sx: 1.38, sy: 0.34, gapIndex: 2 },
        { x: 2.0, sx: 0.98, sy: 0.25, gapIndex: -1 },
        { x: 7.7, sx: 1.42, sy: 0.32, gapIndex: 3 },
      ];
      bumpDefs.forEach((b) => {
        addSpeedbump3D(entities, b.x, 0.015, -0.25, 6.15, b.sx, b.sy, false, {
          gapIndex: b.gapIndex,
        });
      });
      const cStuck1 = -11.5 + ((timeS * 1.9) % 22);
      const cStuck2 = -11.5 + (((timeS * 1.9) + 6.5) % 22);
      addCar3D(entities, cStuck1, 0.015, 1.35, "#ef4444", 1, { bumps: bumpDefs, braking: true });
      addCar3D(entities, cStuck2, 0.015, 4.45, "#f59e0b", 1, { bumps: bumpDefs, braking: true });
      labels.push({
        pos: [-3.3, 2.1, 2.9],
        text: "GPS // 4 doudanes random sans norme",
        bg: "#910029",
        isGps: true,
      });
    } else {
      const normBumps: BumpDef[] = [{ x: 0.5, sx: 1.38, sy: 0.17 }];
      drawFlatPoly(
        ctx,
        [
          [-2.2, 0.025, 1.1],
          [-1.2, 0.025, 1.4],
          [-2.2, 0.025, 1.7],
        ],
        w,
        h,
        cam,
        "rgba(248,250,252,0.82)"
      );
      drawFlatPoly(
        ctx,
        [
          [3.2, 0.025, 4.2],
          [2.2, 0.025, 4.5],
          [3.2, 0.025, 4.8],
        ],
        w,
        h,
        cam,
        "rgba(248,250,252,0.82)"
      );
      addSpeedbump3D(entities, 0.5, 0.015, -0.25, 6.15, 1.38, 0.17, true);
      addRoadSign3D(entities, 0.5, -0.9, "bump");
      const cFast = -12 + ((timeS * 5.6) % 24);
      const busX = 12 - ((timeS * 4.8) % 24);
      addCar3D(entities, cFast, 0.015, 1.35, "#ffffff", 1, { bumps: normBumps });
      addBus3D(entities, busX, 0.015, 4.45, -1, { bumps: normBumps });
      labels.push({
        pos: [0.5, 1.7, 2.9],
        text: "[OK] 1 seul ralentisseur normé & peint",
        bg: "#15803d",
      });
    }
    renderEntitiesAndLabels(ctx, w, h, cam, entities, labels, [], timeS, clipMode, splitX);
    return;
  }

  if (sceneId === "ex3") {
    drawBaseBlock(
      ctx,
      w,
      h,
      cam,
      isOpt,
      isOpt ? [[-0.4, 1.4]] : [[-9.2, -7.6], [-4.2, -2.4], [1.2, 2.8], [6.8, 8.6]]
    );
    const entities: SceneEntity[] = [];
    if (!isOpt) {
      drawFlatPoly(
        ctx,
        [
          [-6.9, 0.022, 0.4],
          [-5.2, 0.022, 0.2],
          [-3.2, 0.022, 0.6],
          [-2.9, 0.022, 2.1],
          [-4.5, 0.022, 2.6],
          [-6.6, 0.022, 2.3],
        ],
        w,
        h,
        cam,
        "#6b7280",
        "#dc2626",
        1.3
      );
      drawFlatPoly(
        ctx,
        [
          [-6.2, 0.026, 0.8],
          [-4.8, 0.026, 0.6],
          [-3.6, 0.026, 1.0],
          [-3.7, 0.026, 1.9],
          [-5.4, 0.026, 2.1],
          [-6.1, 0.026, 1.6],
        ],
        w,
        h,
        cam,
        "#121720"
      );
      drawFlatLine(ctx, [-6.9, 0.026, 0.4], [-7.9, 0.026, -0.1], w, h, cam, "#0f172a", 1.2);
      drawFlatLine(ctx, [-2.9, 0.026, 2.1], [-1.9, 0.026, 2.6], w, h, cam, "#0f172a", 1.2);
      drawFlatPoly(
        ctx,
        [
          [0.6, 0.022, 3.3],
          [2.8, 0.022, 3.0],
          [5.1, 0.022, 3.6],
          [4.8, 0.022, 5.4],
          [2.4, 0.022, 5.7],
          [0.5, 0.022, 4.9],
        ],
        w,
        h,
        cam,
        "#78716c",
        "#ef4444",
        1.4
      );
      drawFlatPoly(
        ctx,
        [
          [1.3, 0.026, 3.7],
          [3.3, 0.026, 3.5],
          [4.3, 0.026, 4.2],
          [4.1, 0.026, 5.0],
          [1.9, 0.026, 5.2],
          [1.2, 0.026, 4.4],
        ],
        w,
        h,
        cam,
        "#0f172a"
      );
      addCone3D(entities, -2.5, 0.35);
      addCone3D(entities, 0.2, 5.35);
    } else {
      drawFlatPoly(
        ctx,
        [
          [-7.2, 0.022, 0.0],
          [5.6, 0.022, 0.0],
          [5.6, 0.022, 5.9],
          [-7.2, 0.022, 5.9],
        ],
        w,
        h,
        cam,
        "#272e3b",
        "#22c55e",
        1.6
      );
      for (let rx = -6.2; rx <= 4.0; rx += 3.6) {
        drawFlatPoly(
          ctx,
          [
            [rx, 0.026, 2.8],
            [rx + 1.9, 0.026, 2.8],
            [rx + 1.9, 0.026, 3.08],
            [rx, 0.026, 3.08],
          ],
          w,
          h,
          cam,
          "rgba(248,250,252,0.90)"
        );
      }
    }

    const speed = isOpt ? 5.8 : 2.1;
    const c1 = -12 + ((timeS * speed) % 24);
    const jolt = !isOpt && c1 > -6.8 && c1 < -3.0 ? -Math.abs(Math.sin(timeS * 16)) * 0.08 : 0;
    const busX = 12 - ((timeS * (isOpt ? 5.0 : 2.5)) % 24);

    addBuilding3D(entities, -6.5, -5.8, 5.4, 4.0, 3.6, "#94a3b8", "#334155", 2);
    addBuilding3D(entities, 6.5, -5.8, 5.4, 6.2, 3.6, "#3b82f6", "#1e3a8a", 4);
    addTree3D(entities, 0, -5.2);
    addCar3D(entities, c1, 0.015, 1.4, "#ffffff", 1, {
      extraY: jolt,
      braking: !isOpt && c1 > -8.0 && c1 < -2.5,
    });
    addBus3D(entities, busX, 0.015, 4.4, -1);

    const labels: SceneLabel[] = !isOpt
      ? [
          { pos: [-4.9, 1.9, 1.4], text: "GPS DET-001 // Chaussée cassée", bg: "#910029", isGps: true },
          { pos: [2.7, 2.0, 4.3], text: "GPS // Route défoncée (91 %)", bg: "#b45309", isGps: true },
        ]
      : [{ pos: [-0.8, 1.4, 2.9], text: "[OK] Enrobé neuf (+26 % fluidité)", bg: "#15803d" }];
    renderEntitiesAndLabels(ctx, w, h, cam, entities, labels, [], timeS, clipMode, splitX);
    return;
  }

  if (sceneId === "ex4") {
    drawBaseBlock(ctx, w, h, cam, isOpt);
    const entities: SceneEntity[] = [];
    addBuilding3D(entities, -2.5, -6.4, 8.6, 4.3, 4.0, "#94a3b8", "#334155", 2, {
      hasPortico: true,
    });
    addTree3D(entities, -9.5, -5.2);
    addTree3D(entities, 9.5, -5.2);
    addCar3D(entities, -10 + ((timeS * 4.5) % 20), 0.015, 4.4, "#e2e8f0", 1);

    const arcs: SceneArc[] = [];
    const labels: SceneLabel[] = [{ pos: [-2.5, 5.1, -6.4], text: "Bibliothèque / Daïra", bg: "#121720" }];
    if (!isOpt) {
      addDumpster3D(entities, -3.2, -2.1, "#dc2626");
      addDumpster3D(entities, -1.8, -2.1, "#ea580c");
      addSolidEntity(entities, makeBoxSolid(-4.0, 0.04, -1.7, 0.34, 0.28, 0.32, "#18181b"));
      addSolidEntity(entities, makeBoxSolid(-1.1, 0.04, -1.8, 0.3, 0.24, 0.28, "#3f3f46"));
      labels.push({
        pos: [-2.5, 2.4, -2.1],
        text: "GPS DET-003 // Bacs devant entrée",
        bg: "#910029",
        isGps: true,
      });
    } else {
      addRecyclingShelter3D(entities, 7.5, -2.3);
      const pedX = -6.0 + ((timeS * 1.4) % 7.0);
      addPedestrian3D(entities, pedX, 0.04, -2.0, "#2563eb", false, timeS * 5.0);
      arcs.push({ from: [-2.5, 1.1, -2.1], to: [7.5, 1.1, -2.3], height: 3.3, color: "#15803d" });
      labels.push({ pos: [-2.5, 2.0, -2.1], text: "[OK] Entrée dégagée", bg: "#15803d" });
      labels.push({
        pos: [7.5, 2.4, -2.3],
        text: "[+24 m] Emplacement IA (Pop. + Distance)",
        bg: "#15803d",
      });
    }
    renderEntitiesAndLabels(ctx, w, h, cam, entities, labels, arcs, timeS, clipMode, splitX);
    return;
  }

  if (sceneId === "ex5") {
    drawBaseBlock(ctx, w, h, cam, isOpt);
    const entities: SceneEntity[] = [];
    if (isOpt) {
      drawFlatPoly(
        ctx,
        [
          [-4.2, 0.055, -3.4],
          [4.2, 0.055, -3.4],
          [4.2, 0.055, -0.7],
          [-4.2, 0.055, -0.7],
        ],
        w,
        h,
        cam,
        "#bbf7d0",
        "#16a34a",
        1.4
      );
      drawFlatPoly(
        ctx,
        [
          [-4.2, 0.06, -2.25],
          [4.2, 0.06, -2.25],
          [4.2, 0.06, -1.95],
          [-4.2, 0.06, -1.95],
        ],
        w,
        h,
        cam,
        "#facc15"
      );
      drawFlatPoly(
        ctx,
        [
          [-3.8, 0.055, -0.7],
          [-2.2, 0.055, -0.7],
          [-2.2, 0.02, -0.2],
          [-3.8, 0.02, -0.2],
        ],
        w,
        h,
        cam,
        "#fde047",
        "#ca8a04",
        1
      );
    }
    addBuilding3D(entities, 0, -6.2, 9.2, 4.4, 3.8, "#94a3b8", "#334155", 2);
    addTree3D(entities, -8.5, -5.2);
    addTree3D(entities, 8.5, -5.2);
    addCar3D(entities, -11 + ((timeS * 4.2) % 22), 0.015, 4.4, "#cbd5e1", 1);

    if (!isOpt) {
      addSolidEntity(
        entities,
        makeExtrudedXY(
          -1.2,
          0.04,
          -2.1,
          [
            [-1.0, 0],
            [1.0, 0],
            [0.85, 0.42],
            [-0.95, 0.22],
          ],
          0.9,
          0.85,
          "#d97706"
        )
      );
      addSolidEntity(
        entities,
        makeExtrudedXY(
          1.4,
          0.04,
          -2.2,
          [
            [-0.95, 0],
            [0.95, 0],
            [0.8, 0.24],
            [-0.85, 0.38],
          ],
          0.85,
          0.8,
          "#b45309"
        )
      );
      addSolidEntity(entities, makeBoxSolid(0.15, 0.04, -1.8, 0.45, 0.22, 0.42, "#78716c"));
      addPedestrian3D(entities, -4.0, 0.04, -2.1, "#ef4444", true, 0);
    } else {
      const walkX = -7.5 + ((timeS * 2.3) % 15);
      addPedestrian3D(entities, walkX, 0.06, -2.1, "#2563eb", true, timeS * 4.0);
    }
    const labels: SceneLabel[] = !isOpt
      ? [
          { pos: [0, 2.1, -2.1], text: "GPS DET-002 // Trottoir PMR bloqué", bg: "#b45309", isGps: true },
          { pos: [-4.0, 2.0, -2.1], text: "Fauteuil PMR bloqué", bg: "#910029" },
        ]
      : [{ pos: [0, 1.3, -2.1], text: "[OK] Dalle PMR chanfreinée (Poids 1,50)", bg: "#15803d" }];
    renderEntitiesAndLabels(ctx, w, h, cam, entities, labels, [], timeS, clipMode, splitX);
    return;
  }

  // IoT Helpers for Scènes 6, 7, 8
  const addEmergencyTruck = (
    entities: SceneEntity[],
    x: number,
    z: number,
    kind: "fire" | "police",
    dir: 1 | -1,
    pulseOn: boolean
  ) => {
    if (kind === "police") {
      addCar3D(entities, x, 0.015, z, "#1e3a8a", dir);
      addSolidEntity(
        entities,
        makeBoxSolid(x - 0.1 * dir, 0.96, z, 0.46, 0.13, 0.62, pulseOn ? "#38bdf8" : "#ef4444", {
          noStroke: true,
        })
      );
      return;
    }
    // Red Fire Truck with white cab stripe + roof ladder
    const wheels = [
      makeOctWheel(x + 1.0 * dir, 0.27, z + 0.68, 0.26, 0.1),
      makeOctWheel(x + 1.0 * dir, 0.27, z - 0.68, 0.26, 0.1),
      makeOctWheel(x - 1.0 * dir, 0.27, z + 0.68, 0.26, 0.1),
      makeOctWheel(x - 1.0 * dir, 0.27, z - 0.68, 0.26, 0.1),
    ];
    const body = makeBoxSolid(x, 0.26, z, 3.6, 1.25, 1.42, "#dc2626");
    const stripe = makeBoxSolid(x, 0.72, z, 3.64, 0.22, 1.44, "#f8fafc", { noStroke: true });
    const ladder = makeBoxSolid(x - 0.2 * dir, 1.54, z, 2.6, 0.16, 0.62, "#cbd5e1");
    const beacon = makeBoxSolid(
      x + 1.15 * dir,
      1.54,
      z,
      0.26,
      0.16,
      0.56,
      pulseOn ? "#38bdf8" : "#facc15",
      { noStroke: true }
    );
    addEntity(
      entities,
      [x, 0.85, z],
      (ctx2, w2, h2, cam2) => {
        wheels.forEach((wh) => {
          drawSolid(ctx2, wh.tire, w2, h2, cam2);
          drawSolid(ctx2, wh.rim, w2, h2, cam2);
        });
        [body, stripe, ladder, beacon].forEach((p) => drawSolid(ctx2, p, w2, h2, cam2));
      },
      { x, z, sx: 3.7, sy: 1.5, sz: 1.48, yBase: 0.015 }
    );
  };

  const pulse = Math.sin(timeS * 6) > 0;

  // IoT Scène 6: Gaz & Incendie (Tour C1 · 4e Étage · Appt N° 14)
  if (sceneId === "iot1") {
    drawBaseBlock(ctx, w, h, cam, isOpt);
    const entities: SceneEntity[] = [];
    // Tall 6-story residential tower BUILD-0023
    addBuilding3D(entities, -1.5, -5.8, 8.6, 7.6, 4.4, "#cbd5e1", "#334155", 6, {
      hasPortico: true,
    });
    // Exact 4th floor Apt 14 highlight band
    const floor4Y = 0.27 + (7.6 / 6) * 3.5;
    addSolidEntity(
      entities,
      makeBoxSolid(
        0.5,
        floor4Y,
        -5.8,
        3.9,
        1.15,
        4.65,
        isOpt ? (pulse ? "#06b6d4" : "#10b981") : pulse ? "#ef4444" : "#f97316"
      )
    );
    addTree3D(entities, -9.2, -5.2);
    addTree3D(entities, 8.2, -5.2);

    const arcs: SceneArc[] = [];
    const labels: SceneLabel[] = [
      { pos: [-1.5, 8.7, -5.8], text: "Tour C1 (BUILD-0023) · 8 Étages", bg: "#121720" },
    ];

    if (!isOpt) {
      // Gas/smoke plume billowing from 4th floor Apt 14
      const puff = Math.sin(timeS * 3.5) * 0.25;
      addSolidEntity(entities, makeBoxSolid(1.2, floor4Y + 0.8 + puff, -3.1, 1.3, 1.1, 1.2, "#ef4444"));
      addSolidEntity(entities, makeBoxSolid(1.8, floor4Y + 1.8 - puff, -2.5, 1.5, 1.1, 1.3, "#64748b"));
      addPedestrian3D(entities, -3.0, 0.04, -2.0, "#64748b", false, 0);
      addCar3D(entities, -10 + ((timeS * 3.5) % 20), 0.015, 4.4, "#e2e8f0", 1);
      labels.push({
        pos: [1.2, floor4Y + 2.4, -3.2],
        text: "Gaz/Feu non localisé · Étage & Appt inconnus",
        bg: "#910029",
        isGps: true,
      });
    } else {
      // IoT localized 4th floor Apt 14 + Police & Fire Truck + Residents notified outside
      addEmergencyTruck(entities, -3.8, 1.6, "fire", 1, pulse);
      addEmergencyTruck(entities, 4.4, 4.3, "police", -1, pulse);
      addPedestrian3D(entities, -6.5, 0.04, -1.9, "#2563eb", false, timeS * 4);
      addPedestrian3D(entities, -5.4, 0.04, -2.2, "#16a34a", false, timeS * 4.5);
      addPedestrian3D(entities, 5.2, 0.04, -2.0, "#f59e0b", false, timeS * 3.8);
      arcs.push({ from: [0.5, floor4Y + 0.6, -3.5], to: [-3.8, 1.5, 1.6], height: 2.2, color: "#dc2626" });
      arcs.push({ from: [0.5, floor4Y + 0.6, -3.5], to: [4.4, 1.1, 4.3], height: 2.6, color: "#0284c7" });
      labels.push({
        pos: [1.0, floor4Y + 1.5, -3.3],
        text: "IoT // 4ᵉ Étage · Appt N° 14 (Gaz coupé)",
        bg: "#0e7490",
        isGps: true,
      });
      labels.push({
        pos: [-3.8, 2.6, 1.6],
        text: "Pompiers + Police + Habitants alertés",
        bg: "#15803d",
      });
    }
    renderEntitiesAndLabels(ctx, w, h, cam, entities, labels, arcs, timeS, clipMode, splitX);
    return;
  }

  // IoT Scène 7: Fuite d'Eau & Inondation (Bloc B · 2e Étage · Appt N° 08 & Sous-Sol)
  if (sceneId === "iot2") {
    drawBaseBlock(ctx, w, h, cam, isOpt);
    const entities: SceneEntity[] = [];

    if (!isOpt) {
      // Rising floodwater pool across basement/courtyard & sidewalk
      const wave = Math.sin(timeS * 3) * 0.04;
      drawFlatPoly(
        ctx,
        [
          [-7.5, 0.065 + wave, -3.6],
          [7.5, 0.065 + wave, -3.6],
          [7.5, 0.065 + wave, 1.2],
          [-7.5, 0.065 + wave, 1.2],
        ],
        w,
        h,
        cam,
        "rgba(37, 99, 235, 0.72)",
        "#1d4ed8",
        1.5
      );
    }

    addBuilding3D(entities, 0, -5.8, 9.6, 6.2, 4.2, "#94a3b8", "#1e3a8a", 5, {
      hasPortico: true,
    });
    const floor2Y = 0.27 + (6.2 / 5) * 1.4;
    addSolidEntity(
      entities,
      makeBoxSolid(
        -1.8,
        floor2Y,
        -5.8,
        3.6,
        1.05,
        4.45,
        isOpt ? (pulse ? "#10b981" : "#06b6d4") : "#2563eb"
      )
    );
    addTree3D(entities, -8.8, -5.2);
    addTree3D(entities, 8.8, -5.2);

    const arcs: SceneArc[] = [];
    const labels: SceneLabel[] = [
      { pos: [0, 7.3, -5.8], text: "Bloc B (BUILD-0006) · 6 Étages", bg: "#121720" },
    ];

    if (!isOpt) {
      // Waterfall burst from 2nd floor + flooded cars
      addSolidEntity(entities, makeBoxSolid(-1.8, 0.4, -3.4, 0.65, floor2Y, 0.45, "#3b82f6"));
      addCar3D(entities, -4.5, 0.05, 0.6, "#f8fafc", 1, { braking: true });
      labels.push({
        pos: [-1.8, floor2Y + 1.8, -3.3],
        text: "Fuite non localisée · Sous-sol inondé (18 cm)",
        bg: "#910029",
        isGps: true,
      });
    } else {
      addEmergencyTruck(entities, -4.4, 1.7, "fire", 1, pulse);
      addEmergencyTruck(entities, 4.2, 4.3, "police", -1, pulse);
      addPedestrian3D(entities, 3.6, 0.04, -2.0, "#0284c7", false, timeS * 4);
      addPedestrian3D(entities, 4.8, 0.04, -2.2, "#16a34a", false, timeS * 4.2);
      arcs.push({ from: [-1.8, floor2Y + 0.5, -3.5], to: [-4.4, 1.5, 1.7], height: 2.0, color: "#0284c7" });
      labels.push({
        pos: [-1.8, floor2Y + 1.4, -3.3],
        text: "IoT // 2ᵉ Étage · Appt N° 08 (Vanne fermée)",
        bg: "#0e7490",
        isGps: true,
      });
      labels.push({
        pos: [-4.2, 2.6, 1.7],
        text: "Pompiers + SEAAL + Syndic + Citoyens alertés",
        bg: "#15803d",
      });
    }
    renderEntitiesAndLabels(ctx, w, h, cam, entities, labels, arcs, timeS, clipMode, splitX);
    return;
  }

  // IoT Scène 8: Supermarché & Magasins (RDC Magasin N° 03 + Étages 1-5)
  drawBaseBlock(ctx, w, h, cam, isOpt);
  const entities: SceneEntity[] = [];
  // Residential floors above supermarket (floors 1-5)
  addBuilding3D(entities, 0, -5.8, 10.4, 5.6, 4.4, "#e2e8f0", "#475569", 4);
  // Supermarket RDC awning & glass storefront
  addSolidEntity(entities, makeBoxSolid(0, 0.25, -3.35, 10.6, 0.35, 0.95, "#910029"));
  addSolidEntity(entities, makeBoxSolid(-2.5, 0.04, -3.5, 4.6, 1.35, 0.22, "#0f172a"));
  // Magasin N° 03 (Réserve B) highlight on the right wing of RDC
  addSolidEntity(
    entities,
    makeBoxSolid(
      3.1,
      0.04,
      -5.6,
      4.1,
      1.55,
      4.65,
      isOpt ? (pulse ? "#10b981" : "#06b6d4") : pulse ? "#dc2626" : "#f59e0b"
    )
  );
  addTree3D(entities, -8.8, -5.2);
  addTree3D(entities, 8.8, -5.2);

  const arcs: SceneArc[] = [];
  const labels: SceneLabel[] = [
    { pos: [-2.0, 6.8, -5.8], text: "Supermarché RDC + Étages 1-5", bg: "#121720" },
  ];

  if (!isOpt) {
    const puff = Math.sin(timeS * 4) * 0.2;
    addSolidEntity(entities, makeBoxSolid(3.2, 1.5 + puff, -3.2, 1.4, 1.1, 1.2, "#ef4444"));
    addSolidEntity(entities, makeBoxSolid(3.6, 2.7 - puff, -2.9, 1.5, 1.1, 1.2, "#64748b"));
    addPedestrian3D(entities, -2.4, 0.04, -2.2, "#ef4444", false, 0);
    addPedestrian3D(entities, -1.3, 0.04, -2.1, "#f59e0b", false, 0);
    addCar3D(entities, -10 + ((timeS * 4) % 20), 0.015, 4.4, "#cbd5e1", 1);
    labels.push({
      pos: [3.2, 3.2, -3.1],
      text: "Magasin 03 // Feu/Gaz non localisé",
      bg: "#910029",
      isGps: true,
    });
  } else {
    addEmergencyTruck(entities, 2.2, 1.7, "fire", -1, pulse);
    addEmergencyTruck(entities, -5.2, 4.3, "police", 1, pulse);
    addPedestrian3D(entities, -6.2, 0.04, -2.0, "#2563eb", false, timeS * 4.5);
    addPedestrian3D(entities, -7.2, 0.04, -2.2, "#16a34a", false, timeS * 4.2);
    arcs.push({ from: [3.1, 1.2, -3.3], to: [2.2, 1.5, 1.7], height: 1.8, color: "#dc2626" });
    arcs.push({ from: [3.1, 1.2, -3.3], to: [-5.2, 1.1, 4.3], height: 2.5, color: "#0284c7" });
    labels.push({
      pos: [3.1, 2.3, -3.3],
      text: "IoT // RDC Magasin N° 03 (Réserve B)",
      bg: "#0e7490",
      isGps: true,
    });
    labels.push({
      pos: [-1.4, 2.6, 2.0],
      text: "Pompiers + Police + Gérant + Étages 1-5 alertés",
      bg: "#15803d",
    });
  }
  renderEntitiesAndLabels(ctx, w, h, cam, entities, labels, arcs, timeS, clipMode, splitX);
}

interface VisionUrbainSceneCanvasProps {
  sceneId: string;
  initialCam: CamState;
  height?: number;
  controlledSplitPct?: number;
  onSplitPctChange?: (pct: number) => void;
}

export function VisionUrbainSceneCanvas({
  sceneId,
  initialCam,
  height = 240,
  controlledSplitPct,
  onSplitPctChange,
}: VisionUrbainSceneCanvasProps) {
  const [localSplitPct, setLocalSplitPct] = useState(50);
  const splitPct = controlledSplitPct ?? localSplitPct;
  const setSplitPct = (next: number) => {
    setLocalSplitPct(next);
    onSplitPctChange?.(next);
  };

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const camRef = useRef<CamState>({ ...initialCam });
  const splitPctRef = useRef(splitPct);

  useEffect(() => {
    splitPctRef.current = splitPct;
  }, [splitPct]);

  const dragRef = useRef<{ active: boolean; x: number; y: number }>({
    active: false,
    x: 0,
    y: 0,
  });

  useEffect(() => {
    camRef.current = { ...initialCam };
  }, [sceneId, initialCam]);

  useEffect(() => {
    let rafId = 0;
    const render = (now: number) => {
      const cvs = canvasRef.current;
      if (cvs) {
        const dpr = window.devicePixelRatio || 1;
        const w = cvs.clientWidth || 440;
        const h = cvs.clientHeight || height;
        if (cvs.width !== Math.round(w * dpr) || cvs.height !== Math.round(h * dpr)) {
          cvs.width = Math.round(w * dpr);
          cvs.height = Math.round(h * dpr);
        }
        const ctx = cvs.getContext("2d");
        if (ctx) {
          const t = now * 0.001;
          const pct = splitPctRef.current;
          const splitX = (pct / 100) * w;
          ctx.save();
          ctx.scale(dpr, dpr);
          if (pct >= 99) {
            renderSceneById(sceneId, ctx, w, h, camRef.current, false, t, "full", splitX);
          } else if (pct <= 1) {
            renderSceneById(sceneId, ctx, w, h, camRef.current, true, t, "full", splitX);
          } else {
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, 0, splitX, h);
            ctx.clip();
            renderSceneById(sceneId, ctx, w, h, camRef.current, false, t, "left", splitX);
            ctx.restore();

            ctx.save();
            ctx.beginPath();
            ctx.rect(splitX, 0, w - splitX, h);
            ctx.clip();
            renderSceneById(sceneId, ctx, w, h, camRef.current, true, t, "right", splitX);
            ctx.restore();
          }
          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [sceneId, height]);

  const showSeam = splitPct > 1 && splitPct < 99;

  return (
    <div className="vu-canvas-shell">
      <div className="vu-canvas-controls">
        <div className="vu-segmented" role="group" aria-label="Comparer Sans l'idée vs Avec Madina Twin">
          <button
            type="button"
            className={splitPct >= 99 ? "active" : ""}
            onClick={() => setSplitPct(100)}
          >
            Sans l'idée
          </button>
          <button
            type="button"
            className={showSeam ? "active" : ""}
            onClick={() => setSplitPct(50)}
          >
            Comparatif
          </button>
          <button
            type="button"
            className={`is-with ${splitPct <= 1 ? "active" : ""}`}
            onClick={() => setSplitPct(0)}
          >
            Avec Madina Twin
          </button>
        </div>

        <div className="vu-slider-row">
          <input
            type="range"
            min={0}
            max={100}
            value={splitPct}
            aria-label="Curseur comparatif 3D"
            onChange={(e) => setSplitPct(Number(e.target.value))}
          />
          <button
            type="button"
            className="vu-reset-cam-btn"
            title="Réinitialiser la caméra 3D"
            onClick={() => {
              camRef.current = { ...initialCam };
            }}
          >
            <RotateCcw size={12} />
          </button>
        </div>
      </div>

      <div
        className="vu-viewport"
        style={{ height }}
        onPointerDown={(e) => {
          dragRef.current = { active: true, x: e.clientX, y: e.clientY };
          (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current.active) return;
          camRef.current.yaw += (e.clientX - dragRef.current.x) * 0.009;
          camRef.current.pitch = Math.max(
            0.26,
            Math.min(1.12, camRef.current.pitch + (e.clientY - dragRef.current.y) * 0.006)
          );
          dragRef.current.x = e.clientX;
          dragRef.current.y = e.clientY;
        }}
        onPointerUp={(e) => {
          dragRef.current.active = false;
          if ((e.currentTarget as HTMLDivElement).hasPointerCapture(e.pointerId)) {
            (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
          }
        }}
        onWheel={(e) => {
          e.preventDefault();
          camRef.current.dist = Math.max(14, Math.min(36, camRef.current.dist + e.deltaY * 0.02));
        }}
      >
        <canvas ref={canvasRef} style={{ display: "block", width: "100%", height: "100%" }} />

        {showSeam && (
          <div className="vu-split-seam" style={{ left: `${splitPct}%` }}>
            <span className="vu-seam-left">SANS L'IDÉE</span>
            <span className="vu-seam-right">AVEC MADINA TWIN</span>
          </div>
        )}

        <div className="vu-orbit-hud">Glisser pour pivoter · Molette pour zoomer</div>
      </div>
    </div>
  );
}
