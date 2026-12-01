import {useState} from "react";
import {Formula} from "./math-text";
import "./rectangle-coloring-derivation.css";

type Shape = "same" | "minority" | "adjacent" | "opposite";
type Changes = 0 | 2 | 4;
type Props = {method: "shape" | "changes"; shape: Shape; changes: Changes};

const forms = {
  same: {
    name: "四边同色", example: "红红红红", turns: 0, inner: 2,
    explain: "选定上内边是红还是蓝，其余三条随之确定.", factor: "2",
  },
  minority: {
    name: "三同一异", example: "红红红蓝", turns: 2, inner: 8,
    explain: "先选少数色，再从上、右、下、左四条内边中选出它的位置.", factor: "2\\times4=8",
  },
  adjacent: {
    name: "两红相邻", example: "红红蓝蓝", turns: 2, inner: 4,
    explain: "两条红边可占上右、右下、下左、左上中的任意一对. 剩下的两边均为蓝色.", factor: "4",
  },
  opposite: {
    name: "两红相对", example: "红蓝红蓝", turns: 4, inner: 2,
    explain: "两条红边可占上下或左右. 选定红边，另两条内边的颜色也就确定了.", factor: "2",
  },
} as const;

const turnCases = {
  0: {example: forms.same.example, inner: 2},
  2: {example: forms.adjacent.example, inner: 12},
  4: {example: forms.opposite.example, inner: 2},
};

const directions = ["上", "右", "下", "左", "上"];
const steps = ["定内边", "补外边", "合计"];

function Circuit({example}: {example: string}) {
  const colors = example + example[0];
  return <div className="rc-proof-circuit" aria-label="本类的一例，从上内边出发，顺时针回到上内边">
    {directions.map((direction, i) =>
      <div key={i} className="rc-proof-stop">
        <span>{direction}</span>
        <b data-color={colors[i]}>{colors[i]}</b>
      </div>
    )}
  </div>;
}

export default function RectangleColoringDerivation({method, shape, changes}: Props) {
  const [step, setStep] = useState(0);
  const byShape = method === "shape";
  const form = forms[shape];
  const k = byShape ? form.turns : changes;
  const {example, inner} = byShape ? form : turnCases[changes];
  const caseName = byShape ? form.name : `变色 ${changes} 次`;
  const subtotal = inner * 2 ** k;

  return <section className="rc-proof" aria-label="公式推导">
    <div className="rc-proof-header">
      <h3>公式推导</h3>
      <div className="rc-proof-steps" role="group" aria-label="选择推导步骤">
        {steps.map((label, i) =>
          <button type="button" key={label} aria-pressed={step === i} onClick={() => setStep(i)}>{label}</button>
        )}
      </div>
    </div>

    {step === 0 && <div>
      <h4>{caseName}怎样确定四条内边？</h4>
      {byShape ? <p>{form.explain}</p> : <>
        <p>沿上、右、下、左、上绕一圈，最后回到原色. 每变一次，颜色翻转一次，所以变色次数只能是 0、2 或 4.</p>
        <p>从四个交界处选出 {k} 个变色位置，再选上内边的起始色. 遇到选中的位置就换色，其余位置沿用前色，一圈的配色就唯一确定了.</p>
      </>}
      <Circuit example={example} />
      <p className="rc-proof-caption">本类的一例，末端的“上”表示回到起点.</p>
      <div className="rc-proof-equation">
        <span>本类内边配色数</span>
        <Formula tex={byShape ? form.factor : `2\\times C_4^{${k}}=${inner}`} />
      </div>
    </div>}

    {step === 1 && <div>
      <h4>定好内边，外边还有几种选法？</h4>
      <p>每个小矩形恰好要两红两蓝. 两条内边同色，两条外边就都取另一色，只有一种选法. 两条内边异色，两条外边须一红一蓝，交换位置能得到两种选法.</p>
      <p>绕一圈，每个交界处对应一个小矩形. “{caseName}”有 {k} 处变色，恰有 {k} 个小矩形可交换两条外边的颜色. 四个矩形各用自己的外边，选法数相乘.</p>
      <div className="rc-proof-equation">
        <span>本类完整染法数</span>
        <Formula tex={`${inner}\\times 2^{${k}}=${subtotal}`} />
      </div>
    </div>}

    {step === 2 && <div>
      <h4>{byShape ? "怎样分完所有内边配色？" : "怎样合并两次变色的染法？"}</h4>
      <p>{byShape
        ? "四条内边用同一种颜色是一类. 两种颜色都用到时，可能是三比一，或是二比二. 二比二时，再看两条红边相邻还是相对. 每个染法恰落在其中一类."
        : "四边同色时处处同色. 三同一异时，少数色的两侧各变一次. 两红相邻时，红蓝两组之间的两个交界处也各变一次. 两红相对时，四处都变色."
      }</p>
      <div className="rc-proof-summary">
        <div><span>变色 0 次</span><span>四边同色</span><Formula tex="2" /></div>
        <div><span>变色 2 次</span><span>三同一异、两红相邻</span><Formula tex="32+16=48" /></div>
        <div><span>变色 4 次</span><span>两红相对</span><Formula tex="32" /></div>
      </div>
      <div className="rc-proof-equation">
        <span>全部染法</span>
        <Formula tex={byShape ? "2+32+16+32=82" : "2+48+32=82"} />
      </div>
    </div>}
  </section>;
}
