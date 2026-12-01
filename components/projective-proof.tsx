import { Formula } from "./math-text";

type Stage = "harmonic" | "involution" | "center";
const tex = String.raw;

function Equation({ children }: { children: string }) {
  return <div className="proof-equation"><Formula tex={children} display /></div>;
}

function HarmonicProof() {
  return <>
    <h3>为什么交比总是 −1？</h3>
    <p>先沿横轴读一遍基础模型。按从左到右的顺序，四点的横坐标为
      <Formula tex={tex`A=-3,\ H=\tfrac94,\ B=3,\ P=4`} />。从两个端点分别量到同一个点，用有向长度作比.</p>
    <Equation>{tex`\frac{\overline{AP}}{\overline{BP}}=\frac71=7,\qquad
      \frac{\overline{AH}}{\overline{BH}}=\frac{21/4}{-3/4}=-7.`}</Equation>
    <p>两个比值大小相同、符号相反。它们的商就是交比 <Formula tex={tex`(A,B;P,H)=-1`} />。现在拖动端点，单个比值会变，商始终相同.</p>
    <details>
      <summary>高中代数证明：在任意割线上建一条数轴</summary>
      <ol>
        <li><strong>用一个参数表示弦端点.</strong> 从极点 <Formula tex="P" /> 出发，沿割线任取一个非零方向向量 <Formula tex={tex`\vec d`} />。把线上动点写成 <Formula tex={tex`X(t)=P+t\vec d`} />，于是 <Formula tex="P" /> 的参数是零。把 <Formula tex="X(t)" /> 的横纵坐标代入曲线方程并整理，得到一个二次方程。它的两个根 <Formula tex="a,b" /> 就是两个有限端点 <Formula tex="A,B" /> 的参数.
          <Equation>{tex`\alpha t^2+2\beta t+\gamma=0,\qquad
            a+b=-\frac{2\beta}{\alpha},\quad ab=\frac{\gamma}{\alpha}.`}</Equation></li>
        <li><strong>先算出谁与极点调和.</strong> 设目标点的参数为 <Formula tex="h" />。同一条数轴上，有向长度之比就是参数差之比。将交比等于 <Formula tex="-1" /> 写出来，交叉相乘即得
          <Equation>{tex`\frac{0-a}{0-b}\bigg/\frac{h-a}{h-b}=-1
            \quad\Longrightarrow\quad (a+b)h=2ab.`}</Equation>
          把上一步的两条韦达关系代入，得到 <Formula tex={tex`\beta h+\gamma=0`} />。若 <Formula tex="a+b=0" />，两个端点关于 <Formula tex="P" /> 对称，有限的 <Formula tex="h" /> 无解，此时调和点在割线的无穷远处.</li>
        <li><strong>认出极线.</strong> 以基础椭圆为例，写 <Formula tex={tex`P=(p,q),\ \vec d=(u,v)`} />。展开 <Formula tex={tex`(p+tu)^2/9+(q+tv)^2/4-1`} />，一次项的一半和常数项分别为
          <Equation>{tex`\beta=\frac{pu}{9}+\frac{qv}{4},\qquad
            \gamma=\frac{p^2}{9}+\frac{q^2}{4}-1.`}</Equation>
          所以 <Formula tex={tex`\beta h+\gamma=0`} /> 恰好写成
          <Equation>{tex`\frac{p(p+hu)}{9}+\frac{q(q+hv)}{4}=1
            \quad\Longleftrightarrow\quad \frac{p x_H}{9}+\frac{q y_H}{4}=1.`}</Equation>
          右边正是 <Formula tex="P" /> 的极线方程。方向 <Formula tex={tex`(u,v)`} /> 可以任取，竖直割线也包含在内.</li>
      </ol>
    </details>
    <details>
      <summary>射影证明：同时涵盖三类曲线和无穷远点</summary>
      <ol>
        <li><strong>用两个端点定位整条割线.</strong> 采用齐次坐标，同一向量乘非零常数仍代表同一点。设非退化圆锥曲线为 <Formula tex={tex`X^{\mathsf T} S X=0`} />，其中 <Formula tex="S" /> 对称可逆。割线上的点都能写成 <Formula tex="X=uA+vB" />，写 <Formula tex="P=pA+qB" />。这里 <Formula tex={tex`A\ne B,\ pq\ne0`} />.</li>
        <li><strong>求极线在割线上的交点.</strong> 在极线方程 <Formula tex={tex`P^{\mathsf T}S X=0`} /> 中代入上式。因为两个端点都在曲线上，含 <Formula tex={tex`A^{\mathsf T}SA,\ B^{\mathsf T}SB`} /> 的项都为零，只留下
          <Equation>{tex`(qu+pv)\, A^{\mathsf T}SB=0.`}</Equation>
          系数 <Formula tex={tex`A^{\mathsf T}SB\ne0`} />，否则整条割线都在曲线上。故可取 <Formula tex={tex`(u,v)=(p,-q)`} />，得到 <Formula tex="H=pA-qB" />.</li>
        <li><strong>在割线本身读出交比.</strong> 取参数 <Formula tex="v/u" />，四点 <Formula tex="A,B,P,H" /> 依次对应 <Formula tex={tex`0,\infty,q/p,-q/p`} />。前两点为 <Formula tex={tex`0,\infty`} /> 时，交比就是后两个参数之比，故恒为 <Formula tex="-1" />。这也覆盖割线上某点在原图的无穷远处的情形.</li>
      </ol>
    </details>
    <p>旋转割线时，交点 <Formula tex="H" /> 始终在同一条极线上。沿每条割线只看曲线的两个端点，便得到下一步要研究的配对 <Formula tex={tex`A\leftrightarrow B`} />.</p>
  </>;
}

function InvolutionProof() {
  return <>
    <h3>为什么配对两次就能回到起点？</h3>
    <p>固定一个不在曲线上的点 <Formula tex="P" />，它也可以位于椭圆内部。给定曲线上的 <Formula tex="A" />，直线 <Formula tex="PA" /> 的另一个交点就是 <Formula tex="B" />。从 <Formula tex="B" /> 再连 <Formula tex="P" />，走的还是同一条直线，另一个交点自然回到 <Formula tex="A" />.</p>
    <Equation>{tex`A\xmapsto{\ \iota_P\ } B\xmapsto{\ \iota_P\ } A.`}</Equation>
    <p><strong>什么点会留在原位？</strong> 当割线变成切线，两个交点重合。于是从 <Formula tex="P" /> 引出的切点就是映射的不动点。点 <Formula tex="T" /> 的切线过 <Formula tex="P" /> 等价于 <Formula tex={tex`T^{\mathsf T}SP=P^{\mathsf T}ST=0`} />，所以不动点恰好是极线与曲线的交点.</p>
    <p>比如，极点在椭圆外时有两个实不动点，在椭圆内时没有实不动点。双曲线或抛物线还要检查无穷远处的切点。若 <Formula tex="P" /> 移到曲线上，所有经过它的非切弦都把另一个端点送到 <Formula tex="P" />，原有的一一配对退化.</p>
    <details>
      <summary>这组配对为什么是射影对合？</summary>
      <p>记 <Formula tex={tex`Q(X)=X^{\mathsf T}SX,\quad L(X)=P^{\mathsf T}SX`} />。把直线上的点写为 <Formula tex="A+tP" />。因 <Formula tex="Q(A)=0" />，求第二个交点只需解</p>
      <Equation>{tex`Q(A+tP)=t\bigl(2L(A)+tQ(P)\bigr)=0.`}</Equation>
      <p>除去起点对应的根 <Formula tex="t=0" />，代入另一根并乘 <Formula tex="Q(P)" />，第二交点的齐次向量为
        <Formula tex={tex`R(A)=Q(P)A-2L(A)P`} />。这是关于 <Formula tex="A" /> 的线性变换。又有 <Formula tex={tex`L(R(A))=-Q(P)L(A)`} />，因此</p>
      <Equation>{tex`R(R(A))=Q(P)^2A.`}</Equation>
      <p>因为 <Formula tex={tex`Q(P)\ne0`} />，这个线性变换可逆，因而在射影平面上给出射影变换。它把曲线映到自身，两次作用后得到的齐次向量仍表示起点.</p>
    </details>
  </>;
}

function CenterProof() {
  return <>
    <h3>只给端点配对，怎样算出定点？</h3>
    <p>在题目里，常常先知道两个端点参数的关系，定点的坐标却还未知。先从参数关系读弦的方程。取圆锥曲线的标准射影参数 <Formula tex={tex`X(r)=[1:r:r^2]`} />，用 <Formula tex={tex`[\xi:\eta:\zeta]`} /> 表示平面中的点。过 <Formula tex="X(r),X(r')" /> 的弦有方程</p>
    <Equation>{tex`rr'\xi-(r+r')\eta+\zeta=0.`}</Equation>
    <p>把任一端点代入就可核对。<strong>弦方程只用到了两根的积与和.</strong> 如果题设的配对关系也能化成两根积与和的线性关系，就能把相应系数直接读成齐次坐标.</p>
    <p>例如基础椭圆的配对 <Formula tex={tex`r'=(1-r)/(1-2r)`} /> 给出
      <Formula tex={tex`2rr'-(r+r')+1=0`} />。对照弦方程，每条弦都经过 <Formula tex={tex`[2:1:1]`} />。换回 <Formula tex={tex`x^2/9+y^2/4=1`} /> 的坐标，就得到同一个点.</p>
    <Equation>{tex`x=3\frac{\xi-\zeta}{\xi+\zeta}=1,\qquad
      y=4\frac{\eta}{\xi+\zeta}=\frac43.`}</Equation>
    <details>
      <summary>椭圆上的参数和三项坐标从哪里来？</summary>
      <p>在基础椭圆中，先缩放坐标 <Formula tex="U=x/3,\ V=y/2" />，方程变为 <Formula tex="U^2+V^2=1" />。从左顶点 <Formula tex="(-1,0)" /> 引直线，设斜率为 <Formula tex="r" />，便有 <Formula tex="V=r(1+U)" />。代回圆方程并约去已知根对应的因子 <Formula tex="1+U" />，得到</p>
      <Equation>{tex`1-U=r^2(1+U),\quad U=\frac{1-r^2}{1+r^2},\quad V=\frac{2r}{1+r^2}.`}</Equation>
      <p>分子、分母都只用到 <Formula tex="1,r,r^2" /> 三项。把这三项记成 <Formula tex={tex`[\xi:\eta:\zeta]=[1:r:r^2]`} />，上面的换算公式就直接来自 <Formula tex="x=3U,\ y=2V" />。左顶点本身对应 <Formula tex={tex`r=\infty`} />，三项齐次坐标为 <Formula tex="[0:0:1]" />.</p>
    </details>
    <details>
      <summary>任意非恒等射影对合为什么都有这样的中心？</summary>
      <ol>
        <li><strong>写出配对的矩阵.</strong> 非退化实圆锥曲线有实点时，可换射影坐标写为 <Formula tex={tex`[s^2:st:t^2]`} />。曲线上的射影对合由参数直线上的可逆矩阵 <Formula tex="M" /> 表示，且 <Formula tex={tex`M^2=\lambda I`} />。由二阶矩阵恒等式 <Formula tex={tex`M^2-(\operatorname{tr}M)M+(\det M)I=0`} />，若迹非零，则 <Formula tex="M" /> 是数量矩阵，对应恒等映射。因此非恒等时可写
          <Equation>{tex`M=\begin{pmatrix}a&b\\c&-a\end{pmatrix},\qquad a^2+bc\ne0.`}</Equation></li>
        <li><strong>求两端点连线.</strong> 写 <Formula tex={tex`[u:v]=M[s:t]=[as+bt:cs-at]`} />。弦方程如下，把两个端点 <Formula tex={tex`[s^2:st:t^2],\,[u^2:uv:v^2]`} /> 代入均成立.
          <Equation>{tex`tv\,\xi-(sv+tu)\eta+su\,\zeta=0.`}</Equation>
          两端重合时，同一公式给出该点的切线。参数 <Formula tex={tex`r=t/s=\infty`} /> 的情形也包含在内.</li>
        <li><strong>消去动参数.</strong> 将 <Formula tex="u,v" /> 的表达式展开，得到
          <Equation>{tex`b\,tv+a(sv+tu)-c\,su=0.`}</Equation>
          因而 <Formula tex={tex`[\xi:\eta:\zeta]=[-b:a:c]`} /> 恒满足弦方程。这个点只由配对矩阵决定。换回原图坐标，共点关系依然成立。如果换回的点落在无穷远直线上，那么原图中的弦互相平行.</li>
      </ol>
      <p>这里用到了配对可用一个固定的分式线性变换表示。面对具体题目，除了检验交换两次能回到原点，还要从题设推出这样的参数关系.</p>
    </details>
  </>;
}

export default function ProjectiveProof({ stage }: { stage: Stage }) {
  return <section className="projective-proof" aria-label="几何关系的证明">
    {stage === "harmonic" ? <HarmonicProof /> : stage === "involution" ? <InvolutionProof /> : <CenterProof />}
  </section>;
}
