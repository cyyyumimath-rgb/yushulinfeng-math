"use client";

import {useState, type PointerEvent} from "react";
import MathText, {Formula} from "./math-text";
import {placePointLabels, type Pixel} from "../lib/plot-labels";
import "./projective-cases.css";

type CaseId = "dec" | "nov";
type Pair = [Pixel, Pixel];
type Mark = {name: string; at: Pixel; color: string};
type Stroke = {ends: Pair; color: string; dashed?: boolean; wide?: boolean};
type Figure = {
  a: number; b: number; lines: Stroke[]; marks: Mark[]; drag: Pixel;
  result: Pair | null; valid: boolean; readout: string; polarReading?: string;
};
const raw = String.raw;
const ink = "#354842", green = "#137961", copper = "#ab5337", violet = "#87639b", blue = "#38748c";
const rad = Math.PI / 180;
const frame = {w:540, h:395};
const views = {dec:{ox:183, oy:185, scale:71}, nov:{ox:218, oy:137, scale:37}};
const numberText = (x:number) => (Math.abs(x)<0.0005 ? 0 : x).toFixed(3);
const distance = (a:Pixel,b:Pixel) => Math.hypot(a[0]-b[0],a[1]-b[1]);
function extended(a:Pixel,b:Pixel):Pair {
  const len=distance(a,b);
  if(len<1e-10) return [a,b];
  const u=(b[0]-a[0])/len*30, v=(b[1]-a[1])/len*30;
  return [[a[0]-u,a[1]-v],[b[0]+u,b[1]+v]];
}

function december(angle:number, polar:boolean):Figure {
  const A:Pixel=[0,-2], B:Pixel=[1.5,-1], P:Pixel=[1,-2];
  const M:Pixel=[Math.sqrt(3)*Math.sin(angle*rad),-2*Math.cos(angle*rad)];
  const u=M[0]-P[0], v=M[1]-P[1];
  // The first root in P+t(M-P) is 1. Use the product to recover the other.
  const n=4/(4*u*u+3*v*v), q=2/(3*v-2*u);
  const N:Pixel=[1+n*u,-2+n*v], Q:Pixel=[1+q*u,-2+q*v];
  const T:Pixel=[1.5*v,M[1]], H:Pixel=[3*v-M[0],M[1]];
  const valid=angle!==0 && angle!==60;
  const lines:Stroke[]=[{ends:extended(P,M),color:blue},{ends:[A,B],color:violet}];
  const marks:Mark[]=[{name:"A",at:A,color:copper},{name:"B",at:B,color:ink},{name:"P",at:P,color:ink}];
  if(polar){
    lines.push({ends:extended(A,B),color:violet,dashed:true},{ends:extended(P,A),color:violet,dashed:true},{ends:extended(P,B),color:violet,dashed:true});
    marks.push({name:"Q",at:Q,color:violet});
  }
  if(valid){
    lines.push({ends:extended(M,H),color:green,dashed:true},{ends:[M,H],color:green,wide:true},{ends:extended(H,N),color:copper,wide:true});
    marks.push({name:"N",at:N,color:blue},{name:"T",at:T,color:green},{name:"H",at:H,color:copper});
  }
  marks.push({name:"M",at:M,color:green});
  return {a:Math.sqrt(3),b:2,lines,marks,drag:M,result:valid?[H,N]:null,valid,
    polarReading:valid?raw`(M,N;P,Q)=${numberText((q-n)/(n*(q-1)))}`:undefined,
    readout:valid?raw`MT=TH=${numberText(distance(M,T))},\quad d(A,HN)=${numberText(Math.abs((H[0]-N[0])*(A[1]-N[1])-(H[1]-N[1])*(A[0]-N[0]))/distance(H,N))}`:angle===0?"M=N=H=A":"M=N=H=B"};
}

function otherEnd(angle:number):Pixel {
  const u=Math.cos(angle*rad),v=Math.sin(angle*rad);
  const s=-(4*u+8*v)/(u*u+2*v*v);
  return [2+s*u,2+s*v];
}

function november(angle:number,polar:boolean):Figure {
  const P:Pixel=[2,2],Q:Pixel=[6,-6],O:Pixel=[0,0];
  const A=otherEnd(225+angle), B=otherEnd(225-angle);
  const valid=angle!==0;
  const lines:Stroke[]=[{ends:[P,A],color:blue},{ends:[P,B],color:blue},{ends:extended(P,O),color:green,dashed:true}];
  const marks:Mark[]=[{name:"P",at:P,color:ink},{name:"O",at:O,color:ink},{name:"Q",at:Q,color:copper},{name:"A",at:A,color:green}];
  if(valid) marks.push({name:"B",at:B,color:blue});
  lines.push({ends:extended(A,valid?B:Q),color:copper,wide:true,dashed:!valid});
  if(polar){
    const F:Pixel=[-2,-2],G:Pixel=[10/3,2/3];
    marks.push({name:"F",at:F,color:violet},{name:"G",at:G,color:violet});
    lines.push({ends:extended(F,G),color:violet},{ends:[F,Q],color:violet,dashed:true},{ends:[G,Q],color:violet,dashed:true});
  }
  const d=valid?Math.abs((B[0]-A[0])*(Q[1]-A[1])-(B[1]-A[1])*(Q[0]-A[0]))/distance(A,B):0;
  return {a:Math.sqrt(12),b:Math.sqrt(6),lines,marks,drag:A,result:valid?[A,B]:null,valid,polarReading:raw`FG:\ x-2y=2`,
    readout:valid?raw`\angle APO=\angle OPB=${Math.abs(angle).toFixed(1)}^\circ,\quad d(Q,AB)=${numberText(d)}`:"A=B=(-2,-2)"};
}

const decProblem=raw`已知椭圆 $E$ 的中心为坐标原点，对称轴为 $x$ 轴、$y$ 轴，且过 $A(0,-2)$、$B(\tfrac32,-1)$ 两点.（1）求 $E$ 的方程.（2）设过点 $P(1,-2)$ 的直线交 $E$ 于 $M,N$ 两点，过 $M$ 且平行于 $x$ 轴的直线与线段 $AB$ 交于点 $T$，点 $H$ 满足 $\overrightarrow{MT}=\overrightarrow{TH}$. 证明直线 $HN$ 过定点.`;
const novProblem=raw`已知椭圆 $\dfrac{x^2}{a^2}+\dfrac{y^2}{b^2}=1$（$a>b>0$）过点 $P(2,2)$，且 $P$ 到两个焦点的距离之和为 $4\sqrt3$.（Ⅰ）求椭圆的方程.（Ⅱ）点 $A,B$ 是椭圆上异于 $P$ 的另外两点，且原点 $O$ 在 $\angle APB$ 的平分线上.（i）证明直线 $AB$ 经过定点，并求出定点的坐标.（ii）是否存在 $A,B$，使得 $O$ 是 $\triangle APB$ 的内心？若存在，求其内切圆半径.`;

function DecemberProof(){
  return <div className="pc-proof">
    <h4>怎样找到投影中心？</h4>
    <p><MathText text={raw`将 $A,B$ 代入轴对齐的椭圆方程，解得 $x^2/3+y^2/4=1$. 代入 $P=(1,-2)$ 得极线 $2x-3y=6$，恰为 $AB$. 因此 $A,B$ 是从 $P$ 引出的两个实切点，也是 $M\leftrightarrow N$ 这组弦端点对合的两个不动点.`}/></p>
    <p><MathText text={raw`令 $Q=MN\cap AB$，由极线的调和性质，$(M,N;P,Q)=-1$. 题中另有一个中点 $T$. 要让 $Q$ 投到 $T$，投影中心须在 $QT=AB$ 上。要把调和分割变成水平线上的中点，须把 $P$ 投到水平方向的无穷远点，故投影中心还须在过 $P$ 的水平线上。两条要求的交点恰为 $A$.`}/></p>
    <p><MathText text={raw`从 $A$ 向过 $M$ 的水平线投影，依次有 $M\mapsto M,\ N\mapsto X,\ P\mapsto I_\infty,\ Q\mapsto T$. 中心投影保持交比，故 $(M,X;I_\infty,T)=-1$. 用横坐标写这个交比，第一分比为 $1$，于是`}/></p>
    <Formula display tex={raw`\frac{x_T-x_M}{x_T-x_X}=-1\quad\Longrightarrow\quad x_X=2x_T-x_M=x_H.`}/>
    <p><MathText text={raw`所以 $X=H$，即 $A,N,H$ 共线。这里 $P$ 是弦 $MN$ 的对合中心，$A$ 是直线 $HN$ 的定点。$H$ 由水平投影得到，一般位于椭圆之外或之内.`}/></p>
    <details className="pc-projection"><summary>中心投影为什么保交比？</summary>
      <p><MathText text={raw`在割线上写 $Y=P+t(u,v)$，取目标水平线 $y=-2+h$，其中 $h=y_M+2$. 从 $A$ 到 $Y$ 的视线在目标线上的横坐标是 $f(t)=h(1+tu)/(tv)$. 于是`}/></p>
      <Formula display tex={raw`f(r)-f(s)=-\frac{h}{v}\frac{r-s}{rs}.`}/>
      <p><MathText text={raw`用这个等式把四个像点的坐标差写成原参数差。交比中每个参数在分子、分母各出现一次，所有附加因子都约去。$t=0$ 时由极限得到无穷远点 $I_\infty$.`}/></p>
    </details>
    <h4>高中坐标验证</h4>
    <p><MathText text={raw`用 $d=y+2,\ s=x/d$ 表示从 $A$ 望向椭圆点的方向。合法割线不含 $A$，故可设 $x-1=kd$，其中 $k=0$ 也涵盖竖直割线. 联立椭圆与割线得`}/></p>
    <Formula display tex={raw`4s^2+3=\frac{12}{d}=12(s-k)\quad\Longrightarrow\quad s_M+s_N=3.`}/>
    <p><MathText text={raw`由 $AB:\ x=\frac32(y+2)$ 与中点条件，有 $s_H=3-s_M=s_N$，故 $HN$ 过 $A(0,-2)$.`}/></p>
  </div>;
}

function NovemberProof(){
  return <div className="pc-proof">
    <h4>从角平分线读出点的配对</h4>
    <p><MathText text={raw`由 $2a=4\sqrt3$ 与 $P(2,2)$ 在椭圆上，得 $a^2=12,b^2=6$. 因 $PO$ 在 $y=x$ 上，把射线 $PA$ 反射就得到 $PB$. 方向向量 $(u,v)$ 变成 $(v,u)$，所以斜率的对应为 $t\leftrightarrow 1/t$. 水平与竖直也互换。反射两次，回到原方向.`}/></p>
    <h4>为什么所有底边共点？</h4>
    <p><MathText text={raw`将 $y-2=t(x-2)$ 代入 $x^2+2y^2=12$，约去已知交点对应的因子 $x-2$，得到另一个交点`}/></p>
    <Formula display tex={raw`X(t)=\left(\frac{4t^2-8t-2}{2t^2+1},\frac{-4t^2-4t+2}{2t^2+1}\right).`}/>
    <p><MathText text={raw`任取一条底边 $ux+vy+w=0$，将 $X(t)$ 代入，整理为`}/></p>
    <Formula display tex={raw`(4u-4v+2w)t^2-(8u+4v)t-2u+2v+w=0.`}/>
    <p><MathText text={raw`两根互为倒数，二次项系数等于常数项，得到 $6u-6v+w=0$. 这恰好是把 $Q(6,-6)$ 代入底边方程的结果。若一腰水平，另一腰竖直，两端为 $(-2,2),(2,-2)$，其连线 $y=-x$ 同样过 $Q$.`}/></p>
    <h4>从两个不动点重新找出定点</h4>
    <p><MathText text={raw`将直线的反射配对扩展到整条椭圆，固定参数满足 $t=1/t$，故 $t=\pm1$. 对应 $F=(-2,-2),\ G=(10/3,2/3)$. 两处的切线为 $x+2y=-6$ 和 $5x+2y=18$，相交于 $Q$. 切点弦 $FG:\ x-2y=2$ 正是 $Q$ 的极线。$G$ 来自整条椭圆上的对合延拓；它对应的射线方向超出原题内角允许的范围.`}/></p>
  </div>;
}

function Diagram({id,data,history,setAngle}:{id:CaseId;data:Figure;history:Pair[];setAngle:(angle:number)=>void}){
  const {ox,oy,scale}=views[id];
  const px=([x,y]:Pixel):Pixel=>[ox+x*scale,oy-y*scale];
  const edges:Pair[]=data.lines.map(l=>[px(l.ends[0]),px(l.ends[1])]);
  const visible:Mark[]=[];
  for(const mark of data.marks){
    const at=px(mark.at);
    const coincident=visible.find(m=>distance(at,m.at)<1e-7);
    if(coincident) coincident.name+="/"+mark.name;
    else visible.push({...mark,at});
  }
  const centers=placePointLabels(visible.map(m=>m.at),edges,frame.w,frame.h);
  function move(e:PointerEvent<SVGSVGElement>){
    const svg=e.currentTarget, matrix=svg.getScreenCTM();
    if(!svg.hasPointerCapture(e.pointerId)||!matrix) return;
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
    const x=(p.x-ox)/scale, y=(oy-p.y)/scale;
    let angle:number;
    if(id==="dec") angle=Math.max(-60,Math.min(60,Math.atan2(x/Math.sqrt(3),-y/2)/rad));
    else {
      if(Math.hypot(x-2,y-2)<0.05) return;
      let relative=(Math.atan2(y-2,x-2)/rad-225+540)%360-180;
      relative= Math.max(-71.5,Math.min(71.5,relative));
      angle=relative;
    }
    setAngle(Math.round(angle*10)/10);
  }
  const point=px(data.drag);
  return <svg className="pc-board" viewBox={`0 0 ${frame.w} ${frame.h}`} role="img" aria-label={id==="dec"?"拖动 M，观察割线、水平中点与直线 HN":"拖动 A，观察对称射线和底边 AB"} onPointerMove={move}
    onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);}}>
    <path d={`M0 ${oy}h${frame.w}M${ox} 0v${frame.h}`} stroke="#d8e2dc" strokeWidth="1" fill="none"/>
    <ellipse cx={ox} cy={oy} rx={data.a*scale} ry={data.b*scale} fill="#91b7a214" stroke={ink} strokeWidth="2.25"/>
    {history.map(([a,b],i)=>{const [p,q]=extended(a,b).map(px);return <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={copper} strokeWidth="1.3" opacity=".45" strokeDasharray="5 4"/>;})}
    {data.lines.map((l,i)=>{const [p,q]=edges[i];return <line key={i} x1={p[0]} y1={p[1]} x2={q[0]} y2={q[1]} stroke={l.color} strokeWidth={l.wide?2.5:1.45} strokeDasharray={l.dashed?"5 4":undefined}/>;})}
    {visible.map(({at,name,color},i)=><g key={name}>
      {distance(at,centers[i])>22&&<line x1={at[0]} y1={at[1]} x2={centers[i][0]} y2={centers[i][1]} stroke={color} opacity=".33" strokeWidth=".8"/>}
      <circle cx={at[0]} cy={at[1]} r={3.8} fill={color} stroke="white" strokeWidth="1.1"/>
      <text x={centers[i][0]} y={centers[i][1]} textAnchor="middle" dominantBaseline="central" fill={color} className="pc-symbol">{name}</text>
    </g>)}
    <circle cx={point[0]} cy={point[1]} r="8" stroke={green} fill="none" opacity=".52"/>
    <circle cx={point[0]} cy={point[1]} r="19" fill="transparent" className="pc-handle" onPointerDown={e=>{e.preventDefault();e.currentTarget.ownerSVGElement?.setPointerCapture(e.pointerId);}}/>
  </svg>;
}

function CaseView({id}:{id:CaseId}){
  const dec=id==="dec";
  const [angle,setAngle]=useState(dec?-50:24);
  const [history,setHistory]=useState<{angle:number;pair:Pair}[]>([]);
  const [polar,setPolar]=useState(false);
  const data=dec?december(angle,polar):november(angle,polar);
  return <article className="pc-article">
    <div className="pc-intro">
      <span>{dec?"12 月 1 日 · 2022 年全国乙卷 · 第 20 题":"11 月 27 日 · 椭圆定点弦与内切圆 · 第 20 题"}</span>
      <h3>{dec?"中点构造为什么把直线送回切点？":"角平分线为什么能约束一条动弦？"}</h3>
      <details className="pc-question"><summary>查看完整原题</summary><p><MathText text={dec?decProblem:novProblem}/></p>{!dec&&<small>实验聚焦第（Ⅱ）（i）问的定点证明.</small>}</details>
    </div>
    <div className="pc-layout"><figure>
      <Diagram id={id} data={data} history={history.map(h=>h.pair)} setAngle={setAngle}/>
      <figcaption><span><i style={{background:copper}}/>{dec?"直线 HN":"底边 AB"}</span><span><i style={{background:blue}}/>{dec?"割线 PMN":"对称射线"}</span><span><i style={{background:green}}/>{dec?"水平中点构造":"角平分线 PO"}</span></figcaption>
    </figure><div className="pc-inspect">
      <h4>{dec?"沿下端弧拖动 M":"在椭圆上拖动 A"}</h4>
      <p><MathText text={dec?raw`$PM$ 决定另一端 $N$. 水平线截 $AB$ 于 $T$，再作 $H$ 使 $T$ 平分 $MH$. 留下几条 $HN$，观察它们的交点.`:raw`过 $P$ 作 $PA$ 关于 $PO$ 的对称射线，交椭圆于 $B$. 留下几条 $AB$，观察其延长线交在哪里.`}/></p>
      <label className="pc-slider">{dec?"M 的椭圆参数角":"PA 偏离 PO 的有向角"}<output>{angle.toFixed(1)}°</output>
        <input type="range" aria-label={dec?"M 的椭圆参数角":"PA 偏离 PO 的有向角"} min={dec?-60:-71.5} max={dec?60:71.5} step=".1" value={angle} onChange={e=>setAngle(Number(e.currentTarget.value))}/>
      </label>
      <div className="pc-check"><label><input type="checkbox" checked={polar} onChange={e=>setPolar(e.target.checked)}/>{dec?"标出极线交点 Q 与两条切线":"显示对合不动点、极线与切线"}</label></div>
      <div className="pc-actions"><button type="button" disabled={!data.result||history.some(h=>h.angle===angle)} onClick={()=>{if(data.result) setHistory(h=>[...h,{angle,pair:data.result!}]);}}>留住{dec?" HN":" AB"}</button>
        <button type="button" disabled={!history.length} onClick={()=>setHistory([])}>清除留线{history.length?`（${history.length}）`:""}</button></div>
      <div className="pc-measure"><small>{data.valid?"当前构型":"退化构型"}</small><Formula tex={data.readout}/>{polar&&data.polarReading&&<div><Formula tex={data.polarReading}/></div>}</div>
      <p className="pc-note"><MathText text={data.valid?(dec?raw`$T\in\overline{AB}$ 要求 $-2\le y_M\le-1$. 当 $M=A$ 或 $B$ 时割线变为切线.`:raw`图中两条射线均进入椭圆，$PO$ 平分内角。半顶角须小于 $\arctan 3$（约 $71.565^\circ$）.`):(dec?raw`此时 $M,N,H$ 重合，直线 $HN$ 无定义。向旁边拖动即可分开.`:raw`两端重合，图中的橙色虚线为 $AB$ 的极限切线.`)}/></p>
    </div></div>
    <details className="pc-derivation"><summary>展开{dec?"中心投影与坐标证明":"对合中心的推导"}</summary>{dec?<DecemberProof/>:<NovemberProof/>}</details>
  </article>;
}

export default function ProjectiveCases({entry}:{entry?:CaseId}){
  const [selected,setSelected]=useState<CaseId>("dec");
  const id=entry??selected;
  return <section className="pc-cases" aria-label="近期原题">
    {!entry&&<nav className="pc-picker" aria-label="选取原题">{(["dec","nov"] as const).map(k=><button key={k} type="button" aria-pressed={k===id} onClick={()=>setSelected(k)}>{k==="dec"?"12 月 1 日 · 中点与投影":"11 月 27 日 · 角平分线与弦"}</button>)}</nav>}
    <CaseView id={id} key={id}/>
  </section>;
}
