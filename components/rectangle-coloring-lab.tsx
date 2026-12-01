"use client";

import { Fragment, useState } from "react";
import {
  classifyShape, countChanges, EDGE_LABELS, inspectCells, matchesPartial, SCHEMES, SHAPE_LABELS,
  type EdgeColor, type ShapeKey,
} from "../lib/rectangle-coloring.mjs";
import { Formula } from "./math-text";
import Derivation from "./rectangle-coloring-derivation";
import "./rectangle-coloring-lab.css";

type Method = "shape" | "changes";
type Changes = 0 | 2 | 4;

const shapes = Object.keys(SHAPE_LABELS) as ShapeKey[];
const changesList: Changes[] = [0, 2, 4];
const pageSize = 4;
function makeGroups<K extends ShapeKey | Changes>(keys: K[], classify: (s: typeof SCHEMES[number]) => K | null) {
  const groups = {} as Record<K, typeof SCHEMES>;
  for (const key of keys) groups[key] = SCHEMES.filter(s => classify(s) === key);
  return groups;
}
const shapeGroups = makeGroups(shapes, classifyShape);
const changeGroups = makeGroups(changesList, countChanges);

const cells = [
  [20, 0, 80, 40], [20, 40, 80, 60], [0, 40, 20, 60], [0, 0, 20, 40],
];
const lines = [
  [20, 40, 20, 0], [20, 40, 100, 40], [20, 40, 20, 100], [20, 40, 0, 40],
  [0, 0, 20, 0], [20, 0, 100, 0], [100, 0, 100, 40], [100, 40, 100, 100],
  [100, 100, 20, 100], [20, 100, 0, 100], [0, 100, 0, 40], [0, 40, 0, 0],
];
const edgeNames = ["上", "右", "下", "左"];
const colorName = (c: EdgeColor) => c === "red" ? "红" : c === "blue" ? "蓝" : "未染";
const sameScheme = (a: readonly EdgeColor[], b: readonly EdgeColor[]) => a.every((c, i) => c === b[i]);

function Diagram({ colors, paint }: {
  colors: readonly EdgeColor[];
  paint?: (edge: number) => void;
}) {
  const statuses = paint ? inspectCells(colors) : null;
  return <svg className={paint ? "rc-board" : "rc-mini"} viewBox="-9 -9 118 118"
    role={paint ? "group" : undefined} aria-label={paint ? "矩形染色图，选择颜色后可点击或用键盘操作各段边" : undefined}
    aria-hidden={!paint || undefined}>
    {cells.map(([x, y, width, height], i) => <rect key={i} x={x} y={y} width={width} height={height}
      className={statuses?.[i].status === "conflict" ? "rc-conflict-fill" : "rc-face"}/>)}
    {lines.map(([x1, y1, x2, y2], i) => {
      const label = EDGE_LABELS[i] + "，" + colorName(colors[i]);
      const line = {x1, y1, x2, y2};
      return <g key={i} className={paint ? "rc-target" : undefined}
        tabIndex={paint ? 0 : undefined} role={paint ? "button" : undefined} aria-label={paint ? label : undefined}
        onClick={paint ? () => paint(i) : undefined}
        onKeyDown={paint ? e => {
          if (e.key === " " || e.key === "Enter") { e.preventDefault(); paint(i); }
        } : undefined}>
        {paint && <title>{label}</title>}
        {paint && <line {...line} className="rc-hit"/>}
        <line {...line} className={`rc-edge rc-${colors[i] || "blank"}`}/>
      </g>;
    })}
    {[0, 40, 100].flatMap(y => [0, 20, 100].map(x =>
      <circle key={x + "," + y} cx={x} cy={y} r={paint ? 1.15 : 1.45} className="rc-vertex"/>))}
  </svg>;
}

function InnerCross({ colors }: { colors: readonly EdgeColor[] }) {
  return <svg className="rc-cross" viewBox="0 0 28 28" aria-hidden="true">
    {[[14, 2], [26, 14], [14, 26], [2, 14]].map(([x, y], i) =>
      <line key={i} x1="14" y1="14" x2={x} y2={y} className={`rc-edge rc-${colors[i]}`}/>)}
  </svg>;
}

function Cycle({ colors }: { colors: readonly EdgeColor[] }) {
  return <div className="rc-cycle" aria-label="四条内边顺时针绕一圈">
    {[0, 1, 2, 3, 0].map((e, step) => {
      const previous = colors[(e + 3) % 4];
      const known = previous !== null && colors[e] !== null;
      const changed = known && previous !== colors[e];
      return <Fragment key={step}>
        {step > 0 && <span className={`rc-jump ${changed ? "rc-changed" : ""}`}>
          {known ? changed ? "变" : "同" : "·"}</span>}
        <span className="rc-stop">{edgeNames[e]}<i className={`rc-ink rc-${colors[e] || "blank"}`} aria-label={colorName(colors[e])}/></span>
      </Fragment>;
    })}
  </div>;
}

export default function RectangleColoringLab() {
  const [colors, setColors] = useState<readonly EdgeColor[]>(shapeGroups.adjacent[0]);
  const [brush, setBrush] = useState<EdgeColor>("red");
  const [method, setMethod] = useState<Method>("shape");
  const [shape, setShape] = useState<ShapeKey>("adjacent");
  const [changes, setChanges] = useState<Changes>(2);
  const [page, setPage] = useState(0);
  const currentShape = classifyShape(colors);
  const currentChanges = countChanges(colors);
  const currentLabel = currentShape && (method === "shape" ? SHAPE_LABELS[currentShape] : `变色 ${currentChanges} 次`);
  const group = method === "shape" ? shapeGroups[shape] : changeGroups[changes];
  const groupLabel = method === "shape" ? SHAPE_LABELS[shape] : `变色 ${changes} 次`;
  const first = page * pageSize;
  const checks = inspectCells(colors);
  const conflicts = checks.filter(cell => cell.status === "conflict");
  const empty = colors.filter(color => color === null).length;
  const compatible = SCHEMES.filter(s => matchesPartial(s, colors)).length;
  const valid = !empty && compatible === 1;
  const status = conflicts.length
    ? conflicts.map(cell => `${cell.label}已有 ${cell.red > 2 ? cell.red + " 条红边" : cell.blue + " 条蓝边"}`).join("，")
    : valid ? "四个矩形都已满足两红两蓝" : compatible ? `还需染 ${empty} 条边` : "当前配色无法补全";

  function paint(edge: number) {
    setColors(old => old.map((value, i) => i === edge ? brush : value));
  }
  function switchMethod(next: Method) {
    if (next === method) return;
    let nextGroup: typeof SCHEMES;
    if (next === "changes") {
      const nextChanges = currentChanges ?? countChanges(shapeGroups[shape][0])!;
      setChanges(nextChanges);
      nextGroup = changeGroups[nextChanges];
    } else {
      const fallback = countChanges(shapeGroups[shape][0]) === changes ? shape : classifyShape(changeGroups[changes][0])!;
      const nextShape = currentShape ?? fallback;
      setShape(nextShape);
      nextGroup = shapeGroups[nextShape];
    }
    setMethod(next);
    const boardIndex = nextGroup.findIndex(s => sameScheme(s, colors));
    setPage(Math.floor(Math.max(0, boardIndex) / pageSize));
  }
  function chooseGroup(key: ShapeKey | Changes) {
    if (typeof key === "number") setChanges(key);
    else setShape(key);
    setPage(0);
  }

  return <article className="rc-lab">
    <header className="rc-head">
      <h2>矩形边染色</h2>
      <p>一个边长为 <Formula tex="5"/> 的正方形被分割成四个不同的小矩形. 用红、蓝两种颜色给小矩形的边染色，每个小矩形都要有 <strong>两条红边、两条蓝边</strong>. 共有多少种不同的染法？</p>
    </header>
    <div className="rc-columns">
      <section className="rc-card rc-workspace" aria-label="手动染色">
        <div className="rc-heading"><h3>染色画板</h3><button type="button" className="rc-reset"
          onClick={() => setColors(EDGE_LABELS.map(() => null))} disabled={empty === 12}>清空画板</button></div>
        <p className="rc-note">选好画笔，再点一段边. 两个矩形共用的边只染一次.</p>
        <div className="rc-tools" role="group" aria-label="绘图工具">
          {(["red", "blue", null] as const).map(c =>
            <button type="button" key={c || "erase"} aria-pressed={brush === c} onClick={() => setBrush(c)}>
              <i aria-hidden="true" className={`rc-ink rc-${c || "blank"}`}/>{c === null ? "擦除" : colorName(c) + "色"}</button>)}
        </div>
        <div className="rc-paper"><Diagram colors={colors} paint={paint}/></div>
        {method === "changes" && <Cycle colors={colors}/>}
        <div className={`rc-feedback ${compatible ? valid ? "rc-valid" : "" : "rc-invalid"}`} role="status" aria-live="polite">
          <strong>{status}</strong>
          {empty > 0 && <span>可补成 {compatible} 种合法方案</span>}
          {currentLabel && <span>四条内边 · {currentLabel}</span>}
        </div>
        {currentLabel && currentLabel !== groupLabel &&
          <button type="button" className="rc-link" onClick={() => chooseGroup(method === "shape" ? currentShape! : currentChanges!)}>
            查看画板所属类别</button>}
      </section>
      <section className="rc-card rc-browser" aria-label="按类查看方案">
        <div className="rc-heading"><h3>分类看方案</h3><span className="rc-total">共 <b>{SCHEMES.length}</b> 种</span></div>
        <div className="rc-tabs" role="group" aria-label="分类方法">
          <button type="button" aria-pressed={method === "shape"} onClick={() => switchMethod("shape")}>按内边配色</button>
          <button type="button" aria-pressed={method === "changes"} onClick={() => switchMethod("changes")}>按变色次数</button>
        </div>
        <p className="rc-note">{method === "shape" ? "看从中心伸出的四条边，按红、蓝的分布选一类." : "按上、右、下、左、上的顺序，数一圈颜色改变了几次."}</p>
        <div className="rc-groups" role="group" aria-label="选择方案类别">
          {(method === "shape" ? shapes : changesList).map(key => {
            const schemes = typeof key === "number" ? changeGroups[key] : shapeGroups[key];
            return <button type="button" key={key} aria-pressed={key === (method === "shape" ? shape : changes)}
              onClick={() => chooseGroup(key)}>
              <InnerCross colors={schemes[0]}/>
              <span>{typeof key === "number" ? `变色 ${key} 次` : SHAPE_LABELS[key]}</span><b>{schemes.length} 种</b>
            </button>;
          })}
        </div>
        <div className="rc-gallery">
          <h4>{groupLabel}<span>合法方案</span></h4>
          <p className="rc-note">点小图，将这组配色放到画板上.</p>
          <div className="rc-thumbs">
            {group.slice(first, first + pageSize).map((s, index) => {
              const selected = sameScheme(s, colors);
              return <button type="button" key={s.join(",")} aria-pressed={selected}
                aria-label={`载入${groupLabel}的方案 ${first + index + 1}`} onClick={() => setColors(s)}>
                <Diagram colors={s}/></button>;
            })}
          </div>
          <div className="rc-pages">
            <button type="button" disabled={page === 0} onClick={() => setPage(p => p - 1)}>上一页</button>
            <span>{first + 1}–{Math.min(first + pageSize, group.length)} / {group.length} 种</span>
            <button type="button" disabled={first + pageSize >= group.length} onClick={() => setPage(p => p + 1)}>下一页</button>
          </div>
        </div>
      </section>
    </div>
    <div className="rc-card rc-proof-card"><Derivation method={method} shape={shape} changes={changes}/></div>
  </article>;
}
