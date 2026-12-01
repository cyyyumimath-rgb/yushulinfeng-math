"use client";

import { useEffect, useId, useMemo, useRef, useState, type PointerEvent } from "react";
import { visibleSegment, type ConicKind, type Line, type XY } from "./polar-lab-geometry";
import { affine, centerFromLaw, lawAt, modelAt, pointAt, type HPoint, type Involution } from "./projective-geometry";
import "./projective-plot.css";

export const REFERENCE_ANGLES = [0.35 * Math.PI, 1.17 * Math.PI];
const STANDARD_LAW: Involution = [1, -2, 1];
const TAU = 2 * Math.PI;
const ink = "#203b46", teal = "#08796e", amber = "#b55a27", violet = "#78579c", red = "#99394a";

type Props = {
  kind: ConicKind;
  size: number;
  center: XY;
  angle: number;
  onAngleChange: (angle: number) => void;
  stage: "harmonic" | "involution" | "center";
  showPolar: boolean;
  showFixed: boolean;
  savedAngles: number[];
  revealCenter?: boolean;
  law?: Involution;
  referenceAngles?: number[];
};

function viewport(width: number, height: number, kind: ConicKind, size: number, center: XY | null) {
  const extentX = kind === "ellipse" ? 3 : kind === "hyperbola" ? 3.8 : 4.6;
  const extentY = kind === "ellipse" ? size : Math.max(size, 2.4);
  const left = Math.min(kind === "parabola" ? -0.8 : -extentX, center?.[0] ?? 0);
  const right = Math.max(extentX, center?.[0] ?? 0);
  const bottom = Math.min(-extentY, center?.[1] ?? 0);
  const top = Math.max(extentY, center?.[1] ?? 0);
  const midX = (left + right) / 2, midY = (bottom + top) / 2;
  const scale = Math.min((width - 70) / (right - left), (height - 70) / (top - bottom));
  const project = ([x, y]: XY): XY => [width / 2 + (x - midX) * scale, height / 2 - (y - midY) * scale];
  const unproject = ([x, y]: XY): XY => [midX + (x - width / 2) / scale, midY - (y - height / 2) / scale];
  // Shift the line before clipping it with the shared symmetric-window routine.
  function linePath([a, b, c]: Line) {
    const ends = visibleSegment([a, b, c + a * midX + b * midY], width / (2 * scale), height / (2 * scale));
    if (ends.length !== 2) return "";
    return ends.map(([x, y], i) => (i ? "L" : "M") + project([x + midX, y + midY]).join(" ")).join(" ");
  }
  return { project, unproject, linePath, scale, width, height };
}

type Viewport = ReturnType<typeof viewport>;
function outline(kind: ConicKind, size: number, view: Viewport) {
  if (kind === "ellipse") return Array.from({length: 181}, (_, i) => {
    const t = i * TAU / 180;
    return (i ? "L" : "M") + view.project([3 * Math.cos(t), size * Math.sin(t)]).join(" ");
  }).join(" ") + "Z";
  const ymax = view.unproject([0, -2])[1], ymin = view.unproject([0, view.height + 2])[1];
  const branches = kind === "hyperbola" ? [-1, 1] : [1];
  return branches.map(sign => Array.from({length: 151}, (_, i) => {
    const y = ymin + (ymax - ymin) * i / 150;
    const x = kind === "parabola" ? y * y / (2 * size) : sign * 2 * Math.sqrt(1 + (y / size) ** 2);
    return (i ? "L" : "M") + view.project([x, y]).join(" ");
  }).join(" ")).join(" ");
}

type Sample = {angle: number; xy: XY};
function sampleConic(kind: ConicKind, size: number) {
  const points: Sample[] = [];
  for (let i = 0; i < 360; i++) {
    const angle = TAU * i / 360, xy = affine(pointAt(kind, size, angle));
    if (xy) points.push({ angle, xy });
  }
  return points;
}

// Invert the pointer position by minimizing its distance to the displayed conic.
// Searching both branches first also lets a user select the other hyperbola branch.
function nearestAngle(kind: ConicKind, size: number, [x, y]: XY, samples: Sample[]) {
  const distance = (p: XY | null) => p ? (p[0] - x) ** 2 + (p[1] - y) ** 2 : Infinity;
  const closest = samples.reduce((best, q) => distance(q.xy) < distance(best.xy) ? q : best);
  const evaluate = (angle: number) => distance(affine(pointAt(kind, size, angle)));
  let low = closest.angle - TAU / 360, high = closest.angle + TAU / 360;
  for (let i = 0; i < 18; i++) {
    const l = (2 * low + high) / 3, r = (low + 2 * high) / 3;
    if (evaluate(l) <= evaluate(r)) high = r; else low = l;
  }
  return ((low + high) / 2 + TAU) % TAU;
}

type Marker = {name: string; p: HPoint; color: string; shape: "pole" | "end" | "foot" | "fixed"};
type DrawMarker = Marker & { xy: XY; names: string[] };
function prepareMarkers(markers: Marker[], view: Viewport) {
  const visible: DrawMarker[] = [], notes: string[] = [];
  for (const marker of markers) {
    const p = affine(marker.p);
    if (!p) { notes.push(marker.name + " 在无穷远处"); continue; }
    const xy = view.project(p);
    if (xy[0] < 5 || xy[0] > view.width - 5 || xy[1] < 5 || xy[1] > view.height - 5) {
      notes.push(marker.name + " 在图框外");
      continue;
    }
    // Merge labels only for mathematically coincident points, never nearby ones.
    const same = visible.find(q => Math.hypot(q.xy[0] - xy[0], q.xy[1] - xy[1]) < 1e-6);
    if (same) same.names.push(marker.name);
    else visible.push({...marker, xy, names: [marker.name]});
  }
  return {visible, notes};
}

type Rect = {x: number; y: number; w: number; h: number};
function intersectionArea(a: Rect, b: Rect) {
  return Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
    Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
}
function labelPositions(markers: DrawMarker[], view: Viewport, lines: Line[]) {
  const placed: Rect[] = [];
  return markers.map(marker => {
    const [x, y] = marker.xy;
    const label = marker.names.join(" = ");
    const w = Math.max(15, label.length * 9 + 5), h = 19;
    const centers = [[1,-1],[-1,-1],[1,1],[-1,1],[0,-1],[0,1],[1,0],[-1,0]];
    let best: Rect = {x:0, y:0, w, h}, bestScore = -Infinity;
    for (const [dx, dy] of centers) {
      const cx = x + dx * (w / 2 + 7), cy = y + dy * (h / 2 + 4);
      const box = { x:cx - w / 2, y:cy - h / 2, w, h };
      const [wx, wy] = view.unproject([cx, cy]);
      const gaps = lines.filter(([a,b]) => Math.hypot(a,b) > 1e-10)
        .map(([a,b,c]) => Math.abs(a * wx + b * wy + c) / Math.hypot(a,b) * view.scale);
      const edge = Math.min(box.x, box.y, view.width - box.x - w, view.height - box.y - h);
      const occupied = placed.reduce((s, b) => s + intersectionArea(box,b), 0) +
        markers.reduce((s, m) => s + intersectionArea(box,{x:m.xy[0]-7,y:m.xy[1]-7,w:14,h:14}), 0);
      const score = Math.min(18, ...gaps) + Math.min(0, edge - 3) * 40 - 5 * occupied;
      if (score > bestScore) { bestScore = score; best = box; }
    }
    placed.push(best);
    return { label, x:best.x+best.w/2, y:best.y+best.h/2 };
  });
}

function distinctLines(lines: Line[]) {
  const seen: Line[] = [];
  for (const line of lines) {
    const norm = Math.hypot(...line);
    if (!norm) continue;
    const q: Line = [line[0] / norm, line[1] / norm, line[2] / norm];
    if (seen.some(l => Math.abs(l[0]*q[0] + l[1]*q[1] + l[2]*q[2]) > 1 - 1e-10)) continue;
    seen.push(q);
  }
  return seen;
}

export default function ProjectivePlot({
  kind, size, center, angle, onAngleChange, stage, showPolar, showFixed, savedAngles,
  revealCenter = true, law = STANDARD_LAW, referenceAngles = REFERENCE_ANGLES,
}: Props) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<"A" | "B" | null>(null);
  const [width, setWidth] = useState(620);
  useEffect(() => {
    const element = svg.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(Math.max(200, Math.round(entry.contentRect.width)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const height = Math.round(Math.max(284, Math.min(485, width * 0.68)));
  const reverse = stage === "center";
  const polarVisible = showPolar && (!reverse || revealCenter);
  const fixedVisible = showFixed && (!reverse || revealCenter);
  const poleH: HPoint = reverse ? centerFromLaw(kind,size,law) : [center[0],center[1],1];
  const pole = affine(poleH);
  const current = pole ? modelAt(kind,size,pole,angle) : null;
  const paired = reverse ? lawAt(kind,size,law,angle) : current;
  const view = viewport(width,height,kind,size,pole);
  const curvePath = outline(kind,size,view);
  const samples = useMemo(() => sampleConic(kind,size), [kind,size]);
  const chord = paired?.chord, polar = current?.polar;
  const tangent = Boolean(current?.tangent);
  const historyAngles = reverse ? [...referenceAngles, ...savedAngles] : savedAngles;
  const history = distinctLines(historyAngles.flatMap(t => {
    const line = (reverse ? lawAt(kind,size,law,t) : modelAt(kind,size,center,t)).chord;
    return line ? [line] : [];
  }));

  const markers: Marker[] = [];
  if (paired) markers.push({name:"A",p:paired.A,color:teal,shape:"end"});
  if (paired?.B) markers.push({name:"B",p:paired.B,color:amber,shape:"end"});
  if (stage === "harmonic" && current?.H && !tangent) markers.push({name:"H",p:current.H,color:violet,shape:"foot"});
  if (!reverse || revealCenter) markers.push({name:reverse?"K":"P",p:poleH,color:red,shape:"pole"});
  if (fixedVisible && current) current.fixed.forEach((p,i) => markers.push({name:i===0?"T₁":"T₂",p,color:violet,shape:"fixed"}));
  const {visible, notes} = prepareMarkers(markers,view);
  const polarPath = polarVisible && polar ? view.linePath(polar) : "";
  if (polarVisible && polar && !polarPath) notes.push(Math.hypot(polar[0],polar[1]) < 1e-10 ? "极线为无穷远直线" : "极线在图框外");
  if (!reverse && current?.degenerate) notes.push("P 在曲线上，另一端点的对应退化，此处无法定义一一对合");
  if (!reverse && tangent) notes.push(stage === "harmonic"
    ? "A 与 B 在切点重合，四个相异点的交比在此处无定义"
    : "A 与 B 在切点重合，这个点在对合下保持不动");
  const labels = labelPositions(visible,view,[[1,0,0],[0,1,0],...(chord?[chord]:[]),...(polarVisible&&polar?[polar]:[])]);
  const [ox,oy] = view.project([0,0]), [xmin,ymax] = view.unproject([0,0]), [xmax,ymin] = view.unproject([width,height]);
  const tickStep = view.scale < 31 ? 2 : 1;
  const ticks = (start: number,end: number) => Array.from({length:Math.max(0,Math.floor(end/tickStep)-Math.ceil(start/tickStep)+1)},(_,i)=>(Math.ceil(start/tickStep)+i)*tickStep);
  const clearTick = (x:number,y:number) => labels.every(label => Math.hypot(label.x-x,label.y-y)>27) &&
    visible.every(q=>Math.hypot(q.xy[0]-x,q.xy[1]-y)>17);
  const chordPath = chord ? view.linePath(chord) : "";
  const insideChord = paired?.B ? [affine(paired.A),affine(paired.B)] : [];
  const segmentFits = insideChord.length===2 && insideChord.every(p=>p && Math.abs(p[0])+Math.abs(p[1])<1e5);
  function chooseAt(event: PointerEvent<SVGSVGElement>, endpoint: "A"|"B") {
    const matrix = svg.current?.getScreenCTM();
    if (!matrix) return;
    const pt = new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    const t = nearestAngle(kind,size,view.unproject([pt.x,pt.y]),samples);
    const next = endpoint==="A" ? t : (reverse?lawAt(kind,size,law,t):modelAt(kind,size,center,t)).mateAngle;
    if (next !== null) onAngleChange(next);
  }
  return <figure className="pgeo-figure">
    <svg ref={svg} viewBox={`0 0 ${width} ${height}`} aria-label="可拖动的圆锥曲线、对应点与弦" role="img"
      onPointerDown={e=>{
        if (e.button!==0 || !e.isPrimary) return;
        const target = (e.target as Element).closest<SVGElement>("[data-grab]");
        if (!target) return;
        const end = target.dataset.grab==="B" ? "B" : "A";
        drag.current = end; e.currentTarget.setPointerCapture(e.pointerId);
        if (target.dataset.grab==="curve") chooseAt(e,end);
      }}
      onPointerMove={e=>{if(drag.current && e.currentTarget.hasPointerCapture(e.pointerId)) chooseAt(e,drag.current);}}
      onLostPointerCapture={()=>{drag.current=null;}}>
      <defs>
        <pattern id={uid+"grid"} x={ox} y={oy} width={view.scale*tickStep} height={view.scale*tickStep} patternUnits="userSpaceOnUse">
          <path d={`M0 ${view.scale*tickStep}V0H${view.scale*tickStep}`} fill="none" stroke="#dce7e4" strokeWidth="1.15"/>
        </pattern>
        <clipPath id={uid+"clip"}><rect width={width} height={height}/></clipPath>
      </defs>
      <rect width={width} height={height} fill="#f7faf9"/>
      <rect width={width} height={height} fill={`url(#${uid}grid)`}/>
      <g clipPath={`url(#${uid}clip)`}>
        <g className="pgeo-axis"><path d={view.linePath([0,1,0])+" "+view.linePath([1,0,0])}/>
          {ticks(xmin,xmax).map(x=>{const [px]=view.project([x,0]);return x!==0&&px>14&&px<width-25&&clearTick(px,oy+16)&&<text key={x} x={px} y={oy+17} textAnchor="middle">{x}</text>;})}
          {ticks(ymin,ymax).map(y=>{const [,py]=view.project([0,y]);return y!==0&&py>23&&py<height-10&&clearTick(ox-14,py)&&<text key={y} x={ox-9} y={py+4} textAnchor="end">{y}</text>;})}
          {clearTick(ox-10,oy+13)&&<text x={ox-8} y={oy+15} textAnchor="end">O</text>}
          <text className="pgeo-axis-name" x={width-12} y={oy-9}>x</text>
          <text className="pgeo-axis-name" x={ox+8} y={17}>y</text>
        </g>
        {history.map((line,i)=><path key={i} d={view.linePath(line)} fill="none" stroke={reverse?"#698e93":"#90a9aa"} strokeWidth="1.55" opacity={reverse ? 0.85 : 0.65}/>)}
        <path d={curvePath} fill="none" stroke={ink} strokeWidth="2.8"/>
        {polarPath&&<path d={polarPath} stroke={violet} strokeWidth="2" strokeDasharray="8 5" fill="none"/>}
        {chordPath&&<path d={chordPath} fill="none" stroke={teal} strokeWidth={tangent || !segmentFits?2.5:1.7}
          strokeDasharray={tangent || !segmentFits?undefined:"5 4"}/>}
        {segmentFits&&!tangent&&<path d={"M"+view.project(insideChord[0]!).join(" ")+"L"+view.project(insideChord[1]!).join(" ")} fill="none" stroke={teal} strokeWidth="3"/>}
        <path d={curvePath} data-grab="curve" fill="none" stroke="transparent" strokeWidth="23"/>
        {visible.map(({xy:[x,y],color,names,shape},i)=><g key={names.join("-")} pointerEvents="none">
          {shape==="end"&&<><circle cx={x} cy={y} r={11} fill={color} opacity=".13"/><circle cx={x} cy={y} r="5.5" fill={color} stroke="white" strokeWidth="2"/></>}
          {shape==="pole"&&<><circle cx={x} cy={y} r="9.5" stroke={color} strokeWidth="1.3" fill="#fff"/><circle cx={x} cy={y} r="4.8" fill={color}/></>}
          {shape==="foot"&&<path d={`M${x} ${y-6}l6 6-6 6-6-6Z`} fill="white" stroke={color} strokeWidth="2"/>}
          {shape==="fixed"&&<circle cx={x} cy={y} r="4.5" fill="white" stroke={color} strokeWidth="2"/>}
          <text x={labels[i].x} y={labels[i].y} className="pgeo-point-name" fill={color} textAnchor="middle" dominantBaseline="central">{labels[i].label}</text>
        </g>)}
        {visible.filter(m=>m.names.includes("A")||m.names.includes("B")).map(m=><circle key={m.name} cx={m.xy[0]} cy={m.xy[1]} r="13" fill="transparent" data-grab={m.name}/>)}
      </g>
    </svg>
    <figcaption>
      <div className="pgeo-key">
        {chord&&<span><i className="pgeo-swatch pgeo-chord"/>{tangent?"重合时的切线":"对应弦"}</span>}
        {polarVisible&&<span><i className="pgeo-swatch pgeo-polar"/>极线</span>}
        {fixedVisible&&Boolean(current?.fixed.length)&&<span><i className="pgeo-swatch pgeo-fixed"/>对合不动点</span>}
        {history.length>0&&<span><i className="pgeo-swatch pgeo-history"/>{reverse?"其他对应弦":"保留的弦"}</span>}
      </div>
      {notes.length>0&&<div className="pgeo-note">{notes.join("，")}.</div>}
      <div className="pgeo-drag-hint">拖动端点，或轻点曲线选取 <i>A</i>.</div>
    </figcaption>
  </figure>;
}
