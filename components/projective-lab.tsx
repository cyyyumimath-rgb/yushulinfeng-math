"use client";

import { useEffect, useState } from "react";
import { Formula } from "./math-text";
import type { ConicKind, XY } from "./polar-lab-geometry";
import { affine, centerFromLaw, cross3, lawAt, modelAt, type HPoint, type Involution } from "./projective-geometry";
import ProjectivePlot, { REFERENCE_ANGLES } from "./projective-plot";
import ProjectiveProof from "./projective-proof";
import ProjectiveCases from "./projective-cases";

type Stage = "harmonic" | "involution" | "center" | "cases";
type ExperimentStage = Exclude<Stage,"cases">;
const stages: {id:Stage; name:string}[] = [
  {id:"harmonic", name:"调和分割"}, {id:"involution", name:"弦端点对合"},
  {id:"center", name:"从对合找定点"}, {id:"cases", name:"回到原题"},
];
const headings: Record<ExperimentStage,string> = {
  harmonic:"一条割线上的四个点", involution:"同一条弦，两次配对", center:"从端点配对画出弦族",
};
const law: Involution = [1,-2,1];
const reverseCenter = affine(centerFromLaw("ellipse",2,law))!;
const refChords = REFERENCE_ANGLES.map(theta=>lawAt("ellipse",2,law,theta).chord);
const measuredCenter = cross3(refChords[0],refChords[1]);
const names: Record<ConicKind,string> = {ellipse:"椭圆",hyperbola:"双曲线",parabola:"抛物线"};
type Preset = {label:string; pole:XY};
const presets: Record<ConicKind,Preset[]> = {
  ellipse:[{label:"轴上外点",pole:[4,0]},{label:"一般位置",pole:[3.8,1.4]},{label:"内部点",pole:[1,.5]},{label:"椭圆中心",pole:[0,0]},{label:"曲线上",pole:[3,0]}],
  hyperbola:[{label:"一般位置",pole:[0,2]},{label:"另一位置",pole:[3,1]},{label:"双曲线中心",pole:[0,0]},{label:"渐近线上",pole:[2,1.5]},{label:"曲线上",pole:[2,0]}],
  parabola:[{label:"轴外一点",pole:[-1,1]},{label:"内部点",pole:[2,0]},{label:"曲线上",pole:[0,0]}],
};
const equations: Record<ConicKind,string> = {
  ellipse:String.raw`\frac{x^2}{9}+\frac{y^2}{4}=1`,hyperbola:String.raw`\frac{x^2}{4}-\frac{y^2}{2.25}=1`,parabola:"y^2=4x",
};
const pretty = (n:number) => String(Number(n.toFixed(4)));
const degrees = (a:number) => a*180/Math.PI;
const tau = 2*Math.PI;

function exactNumber(value:number) {
  for (let denominator=1;denominator<=16;denominator++) {
    const numerator=Math.round(value*denominator);
    if(Math.abs(value-numerator/denominator)<1e-10)
      return denominator===1?String(numerator):String.raw`${numerator<0?"-":""}\tfrac{${Math.abs(numerator)}}{${denominator}}`;
  }
  return pretty(value);
}

function pointText(point:HPoint|null,exact=false) {
  if(!point) return String.raw`\text{未定义}`;
  const xy=affine(point);
  if(xy) {
    const format=exact?exactNumber:pretty;
    return String.raw`\left(${format(xy[0])},\,${format(xy[1])}\right)`;
  }
  const scale=Math.max(Math.abs(point[0]),Math.abs(point[1]));
  return `[${pretty(point[0]/scale)}:${pretty(point[1]/scale)}:0]`;
}

function lineText([a,b,c]:HPoint) {
  if(Math.hypot(a,b)<1e-10) return "Z=0";
  if(Math.abs(b)<1e-10) return "x="+pretty(-c/a);
  if(Math.abs(a)<1e-10) return "y="+pretty(-c/b);
  const v=b/a, sign=v<0?"-":"+";
  return "x"+sign+(Math.abs(Math.abs(v)-1)<1e-10?"":pretty(Math.abs(v)))+"y="+pretty(-c/a);
}

function Glyph({type}:{type:"play"|"pause"|"layers"|"reset"|"plot"|"rule"}) {
  const paths = {
    play:<path d="m8 5 10 7-10 7z" fill="currentColor" stroke="none"/>,
    pause:<><path d="M8 5v14M16 5v14" strokeWidth="3.5"/></>,
    layers:<><path d="m3 10 9-5 9 5-9 5zM3 14l9 5 9-5"/></>,
    reset:<><path d="M4 6v5h5"/><path d="M4.5 10a8 8 0 1 1 1.7 7.5"/></>,
    plot:<><ellipse cx="11.2" cy="12.3" rx="8" ry="5.5" transform="rotate(-25 11.2 12.3)"/><path d="m3 20 17-17-5 18"/></>,
    rule:<><path d="M4 18 18 4l3 3L7 21zM14 8l2 2M11 11l2 2M8 14l2 2"/></>,
  };
  return <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{paths[type]}</svg>;
}

function Reading({label,tex}:{label:string;tex:string}) {
  return <div className="pj-reading"><span>{label}</span><Formula tex={tex}/></div>;
}

function HarmonicReading({model,pole}:{model:ReturnType<typeof modelAt>;pole:XY}) {
  const A=affine(model.A),B=affine(model.B),H=affine(model.H);
  let pRatio:number|undefined,hRatio:number|undefined;
  if(A&&B&&!model.tangent) {
    const index=Math.abs(A[0]-B[0])>Math.abs(A[1]-B[1])?0:1;
    pRatio=(pole[index]-A[index])/(pole[index]-B[index]);
    if(H) hRatio=(H[index]-A[index])/(H[index]-B[index]);
    else if(model.H) hRatio=1;
  }
  return <>
    <h3>割线转动，什么量保持不变？</h3>
    <p>沿弦取一个正方向，分别用极点 <Formula tex="P"/> 和极线交点 <Formula tex="H"/> 去分同一对端点。</p>
    {pRatio!==undefined&&hRatio!==undefined&&<div className="pj-readings">
      <Reading label="从极点分弦" tex={String.raw`\dfrac{\overline{AP}}{\overline{BP}}=`+pretty(pRatio)}/>
      <Reading label={H?"从极线交点分弦":"无穷远处的极限"} tex={String.raw`\dfrac{\overline{AH}}{\overline{BH}}=`+pretty(hRatio)}/>
    </div>}
    <div className="pj-result"><span>有向交比</span><Formula tex={model.ratio!==null?"(A,B;P,H)="+pretty(model.ratio):String.raw`\text{退化，交比未定义}`}/></div>
    <div className="pj-points"><Formula tex={"A="+pointText(model.A)}/><Formula tex={"B="+pointText(model.B)}/>
      <Formula tex={`P=(${pole.join(",")})`}/><Formula tex={"H="+pointText(model.H,true)}/></div>
  </>;
}

function InvolutionReading({model,kind,size}:{model:ReturnType<typeof modelAt>;kind:ConicKind;size:number}) {
  const back=model.mateAngle===null?null:lawAt(kind,size,model.law,model.mateAngle).B;
  return <>
    <h3>从对应点再做一次，会到哪里？</h3>
    <p>选曲线上的 <Formula tex="A"/>，沿 <Formula tex="PA"/> 找另一个交点 <Formula tex="B"/>。再从 <Formula tex="B"/> 出发，沿同一条直线返回。</p>
    <div className="pj-readings">
      <Reading label="起点" tex={"A="+pointText(model.A)}/>
      <Reading label="第一次配对" tex={String.raw`\iota_P(A)=`+pointText(model.B)}/>
      <Reading label="第二次配对" tex={String.raw`\iota_P(B)=`+pointText(back)}/>
    </div>
    <div className="pj-result"><span>曲线上的实不动点</span><strong>{model.degenerate?"映射退化":model.fixed.length+" 个"}</strong></div>
    <p>{model.degenerate?"极点落在曲线上，端点配对失去可逆性。":model.fixed.length?"把 A 移到切点，弦的两个端点合并。此时 A 对应它自己。":"当前极点没有实切线，每个实点都与另一个不同的点配对。"}</p>
  </>;
}

function CenterReading({angle,reveal,onReveal}:{angle:number;reveal:boolean;onReveal:()=>void}) {
  const pair=lawAt("ellipse",2,law,angle);
  const [u,v,w]=measuredCenter;
  const [a,b,c]=pair.chord;
  const dist=Math.abs(a*u+b*v+c*w)/(Math.abs(w)*Math.hypot(a,b));
  return <>
    <h3>先给配对规则，定点在哪里？</h3>
    <p>用半角参数 <Formula tex={String.raw`r=\tan(\theta/2)`}/> 标记椭圆上的点。只给出两端参数所满足的关系：</p>
    <div className="pj-law"><Formula tex={"2rr'-(r+r')+1=0"}/></div>
    <p>按规则找两组端点，画出两条参考弦。拖动 <Formula tex="A"/> 画第三条弦，看它是否经过前两条的交点。</p>
    <button className="pj-disclose" type="button" onClick={onReveal} aria-pressed={reveal}>{reveal?"隐藏交点与验算":"求两条参考弦的交点"}</button>
    {reveal&&<><div className="pj-result"><span>两条参考弦的交点</span><Formula tex={"K="+pointText(measuredCenter,true)}/></div>
      <Reading label="当前弦到交点的距离" tex={"d="+pretty(dist)}/><p>这里显示到小数点后四位。下方证明解释为什么每条弦都精确经过它。</p></>}
  </>;
}

function Experiment({stage}:{stage:ExperimentStage}) {
  const [chosenKind,setChosenKind]=useState<ConicKind>("ellipse");
  const [presetIndex,setPreset]=useState(0);
  const [angle,setAngle]=useState(stage==="harmonic"?Math.PI:stage==="center"?0.18*Math.PI:0.76*Math.PI);
  const [playing,setPlaying]=useState(false);
  const [showPolar,setShowPolar]=useState(stage!=="center");
  const [showFixed,setShowFixed]=useState(stage==="involution");
  const [saved,setSaved]=useState<number[]>([]);
  const [reveal,setReveal]=useState(false);
  const reverse=stage==="center";
  const kind=reverse?"ellipse":chosenKind;
  const size=kind==="hyperbola"?1.5:2;
  const pole=reverse?reverseCenter:presets[kind][presetIndex].pole;
  const model=modelAt(kind,size,pole,angle);
  const move=(value:number)=>{setPlaying(false);setAngle(value);};
  useEffect(()=>{
    if(!playing) return;
    let previous:number|undefined,frame=0;
    const tick=(time:number)=>{
      if(previous===undefined) previous=time;
      if(time-previous>=32) {
        const step=Math.min((time-previous)/1000,.1)*.36;
        setAngle(value=>(value+step)%tau);
        previous=time;
      }
      frame=requestAnimationFrame(tick);
    };
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[playing]);
  useEffect(()=>{
    setPlaying(false);
    setShowFixed(stage==="involution");
  },[stage]);
  const resetScene=()=>{setPlaying(false);setSaved([]);setAngle(stage==="harmonic"?Math.PI:stage==="center"?.18*Math.PI:.76*Math.PI);};
  function saveChord(){
    if(model.degenerate) return;
    const same=(s:number,t:number)=>Math.abs(Math.sin((s-t)/2))<.002;
    const mate=model.mateAngle;
    if(!saved.some(a=>same(a,angle)||(mate!==null&&same(a,mate)))) setSaved(values=>[...values,angle].slice(-12));
  }
  return <>
    <div className="pj-work">
      <section className="pj-board" aria-label="交互几何画板">
        <div className="pj-board-title"><h3><Glyph type="plot"/>{headings[stage]}</h3>
          <span>{names[kind]}</span></div>
        <ProjectivePlot kind={kind} size={size} center={pole} angle={angle} onAngleChange={move} stage={stage}
          showPolar={showPolar&&(!reverse||reveal)} showFixed={showFixed&&(!reverse||reveal)}
          savedAngles={saved} revealCenter={reveal} law={reverse?law:undefined}/>
        <div className="pj-control-deck">
          <label className="pj-angle"><span>动点 <Formula tex="A"/> 的参数角</span><output>{Number(degrees(angle).toFixed(1))}°</output>
            <input aria-label="动点 A 的参数角" type="range" min={0} max={360} step={.1} value={Number(degrees(angle).toFixed(1))} onChange={e=>move(Number(e.target.value)*Math.PI/180)}/></label>
          <div className="pj-buttons">
            <button className="pj-primary" type="button" aria-pressed={playing} onClick={()=>setPlaying(v=>!v)}><Glyph type={playing?"pause":"play"}/>{playing?"暂停演示":"自动演示"}</button>
            <button type="button" disabled={model.degenerate} onClick={saveChord}><Glyph type="layers"/>保留当前弦{saved.length>0?` · ${saved.length}`:""}</button>
            {saved.length>0&&<button type="button" onClick={()=>setSaved([])}>清除留弦</button>}
            {stage==="involution"&&<button type="button" disabled={model.mateAngle===null} onClick={()=>{if(model.mateAngle!==null)move(model.mateAngle);}}>交换两端</button>}
            <button type="button" onClick={resetScene} aria-label="复位动点与留弦" title="复位动点与留弦"><Glyph type="reset"/></button>
          </div>
        </div>
      </section>
      <aside className="pj-guide">
        <div className="pj-guide-title"><Glyph type="rule"/>观察与验算</div>
        <div className="pj-guide-body">
          {stage==="harmonic"?<HarmonicReading model={model} pole={pole}/>:stage==="involution"?<InvolutionReading model={model} kind={kind} size={size}/>:<CenterReading angle={angle} reveal={reveal} onReveal={()=>setReveal(v=>!v)}/>}
        </div>
      </aside>
    </div>
    <div className="pj-settings" aria-label="作图条件">
      {!reverse&&<><label>曲线<select value={kind} onChange={e=>{setChosenKind(e.target.value as ConicKind);setPreset(0);resetScene();}}>{Object.entries(names).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
        <label>极点 <Formula tex="P"/><select value={presetIndex} onChange={e=>{setPreset(Number(e.target.value));resetScene();}}>
          {presets[kind].map(({label,pole:p},i)=><option key={label} value={i}>{label} ({p.join(", ")})</option>)}</select></label></>}
      <span className="pj-equation"><Formula tex={equations[kind]}/></span>
      {(!reverse||reveal)&&<><label className="pj-check"><input type="checkbox" checked={showPolar} onChange={e=>setShowPolar(e.target.checked)}/>显示极线</label>
        <label className="pj-check"><input type="checkbox" checked={showFixed} onChange={e=>setShowFixed(e.target.checked)}/>显示不动点</label></>}
      {!reverse&&model.fixedAngles.length>0&&<label>移至切点<select value="" onChange={e=>{if(e.target.value!==""){move(model.fixedAngles[Number(e.target.value)]);setShowFixed(true);}}}>
        <option value="">选择切点</option>{model.fixedAngles.map((t,i)=><option key={t} value={i}>T{ i+1 }</option>)}</select></label>}
    </div>
    {!reverse&&showPolar&&<p className="pj-polar-equation">当前极线 <Formula tex={String.raw`\ell_P:\quad `+(kind==="ellipse"&&presetIndex===0?String.raw`x=\tfrac94`:lineText(model.polar))}/>{!affine(model.H)&&model.H?"，极线与当前弦在无穷远处相交。":""}</p>}
    <ProjectiveProof stage={stage}/>
  </>;
}

export default function ProjectiveLab() {
  const [stage,setStage]=useState<Stage>("harmonic");
  return <div className="pj-advanced">
    <header className="pj-heading">
      <div className="pj-topic"><span/>圆锥曲线 <i>/</i> 射影几何</div>
      <h2>动弦为什么过定点？</h2>
      <p>从一条割线上的四个点出发，找到整族弦共同经过的点。</p>
    </header>
    <nav className="pj-stages" aria-label="研习步骤">{stages.map(({id,name},i)=><button type="button" key={id} aria-current={id===stage?"step":undefined}
      onClick={()=>setStage(id)}><span className="pj-stepnum">{String(i+1).padStart(2,"0")}</span>{name}</button>)}</nav>
    {stage==="cases"?<ProjectiveCases/>:<Experiment key={stage==="center"?"reverse":"forward"} stage={stage}/>}
  </div>;
}
