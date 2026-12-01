import assert from 'node:assert/strict';
import test from 'node:test';
import {coefficients,polarLine} from '../components/polar-lab-geometry.ts';
import {affine,angleAt,centerFromLaw,cross3,lawAt,modelAt,pointAt} from '../components/projective-geometry.ts';

const close = (x,y,eps=1e-8) => assert.ok(Math.abs(x-y)<eps,`${x} ≠ ${y}`);
const dot = (a,b) => a.reduce((sum,x,i)=>sum+x*b[i],0);
function same(p,q,eps=1e-8) {
  const lengths = Math.hypot(...p)*Math.hypot(...q);
  assert.ok(lengths > 0);
  close(Math.hypot(...cross3(p,q))/lengths,0,eps);
}

test('baseline harmonic division on the x axis and both tangent fixed points',()=>{
  const sample=modelAt('ellipse',2,[4,0],Math.PI);
  same(sample.A,[-3,0,1]);
  same(sample.B,[3,0,1]);
  same(sample.H,[9/4,0,1]);
  same(sample.polar,[1,0,-9/4]);
  close(sample.ratio,-1);
  for(const [x,y] of sample.fixed.map(affine)) {
    close(x,9/4);
    close(y*y,7/4);
  }
});

for(const [kind,size,poles] of [
  ['ellipse',1.73,[[4,.37],[1.3,-.5],[0,0]]],
  ['hyperbola',1.83,[[-1.59,2.07],[3.93,-.46],[2,1.83],[0,0]]],
  ['parabola',2.03,[[-1,.43],[3.71,.66],[0,1.26]]],
]) {
  test(`${kind}: incidence, harmonic ratio, fixed points and repeated mapping`,()=>{
    const f=coefficients(kind,size);
    for(const pole of poles) {
      const P=[...pole,1];
      for(let i=0;i<73;i++){
        const angle=2*Math.PI*i/73+.017;
        const result=modelAt(kind,size,pole,angle);
        assert.equal(result.degenerate,false);
        const {B,chord,H,ratio}=result, [x,y,w]=B;
        close(f.xx*x*x+f.yy*y*y+2*f.lx*x*w+f.c*w*w,0);
        for(const pt of [result.A,B,H,P]) close(dot(chord,pt),0);
        close(dot(result.polar,H),0);
        same(result.polar,polarLine(kind,size,pole));
        same(centerFromLaw(kind,size,result.law),P);
        close(ratio,-1,1e-7);
        same(modelAt(kind,size,pole,result.mateAngle).B,result.A);
        same(pointAt(kind,size,angleAt(kind,size,affine(result.A))),result.A);
      }
      for(const angle of modelAt(kind,size,pole,0).fixedAngles) {
        const fixed=modelAt(kind,size,pole,angle);
        assert.equal(fixed.tangent,true);
        assert.equal(fixed.ratio,null);
        assert.equal(fixed.H,null);
        same(fixed.A,fixed.B);
        close(dot(fixed.polar,fixed.A),0);
        close(dot(fixed.chord,P),0);
      }
    }
  });
}

test('contact and chord-endpoint at infinity, and central harmonic conjugate',()=>{
  const H=modelAt('ellipse',2,[0,0],.8);
  assert.equal(affine(H.H),null);
  close(H.ratio,-1);
  const vertical=modelAt('ellipse',2,[1,0],Math.acos(1/3));
  same(vertical.H,[0,1,0]);
  close(vertical.ratio,-1);
  const hyperbola=modelAt('hyperbola',2,[2,2],0);
  assert.equal(hyperbola.fixed.length,2);
  assert.equal(hyperbola.fixed.filter(p=>affine(p)===null).length,1);
  const para=modelAt('parabola',2,[0,1],2*Math.atan(1/4));
  assert.equal(affine(para.B),null);
  close(para.ratio,-1);
  same(modelAt('parabola',2,[0,1],Math.PI).B,[1/4,1,1]);
});

test('poles on the conic suspend the construction; internal poles have no fixed points',()=>{
  for(const [kind,pole] of [['ellipse',[3,0]],['hyperbola',[2,0]],['parabola',[1,2]]]){
    const result=modelAt(kind,2,pole,.42);
    assert.equal(result.degenerate,true);
    assert.equal(result.B,null);
    assert.equal(result.ratio,null);
  }
  assert.equal(modelAt('ellipse',2,[1,0],.19).fixed.length,0);
});

test('two independently computed chords recover the centre for finite and infinite centres',()=>{
  for(const kind of ['ellipse','hyperbola','parabola']) {
    for(const law of [[1,-2,1],[0,-7,-1],[1,0,0],[.24,1,-1]]) {
      const first=lawAt(kind,2,law,.31),second=lawAt(kind,2,law,2.08);
      const reconstructed=cross3(first.chord,second.chord);
      same(reconstructed,centerFromLaw(kind,2,law));
      for(const angle of [.5,1.2,2.6,3.2,4.3,5.6]) {
        const pair=lawAt(kind,2,law,angle);
        close(dot(reconstructed,pair.chord),0);
        same(pair.chord,cross3(pair.A,pair.B));
      }
    }
  }
});
