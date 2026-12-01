import type { ConicKind, Line, XY } from "./polar-lab-geometry";

/** Homogeneous coordinates. Points at infinity have last coordinate zero. */
export type HPoint = [number, number, number];
/** [a,b,c] represents the trace-zero matrix [[a,b],[c,-a]] on [s:t]. */
export type Involution = [number, number, number];
const epsilon = 1e-11;
const turn = 2 * Math.PI;

export function cross3([a,b,c]: HPoint, [d,e,f]: HPoint): HPoint {
  return [b*f-c*e, c*d-a*f, a*e-b*d];
}

export function affine(point: HPoint | null): XY | null {
  if (!point) return null;
  const [x,y,w] = point;
  if (Math.abs(w) <= epsilon*Math.max(Math.abs(x),Math.abs(y),Math.abs(w))) return null;
  return [x/w,y/w];
}

// Change coordinates between the model conic [s²:st:t²] and the lab's plane.
function toPlane(kind: ConicKind, size: number, [X,Y,Z]: HPoint): HPoint {
  if (kind === "ellipse") return [3*(X-Z), 2*size*Y, X+Z];
  if (kind === "hyperbola") return [2*(X+Z), 2*size*Y, X-Z];
  return [2*size*Z, 2*size*Y, X];
}

function fromPlane(kind: ConicKind, size: number, [x,y,w]: HPoint): HPoint {
  if (kind === "ellipse") return [(w+x/3)/2, y/(2*size), (w-x/3)/2];
  if (kind === "hyperbola") return [(x/2+w)/2, y/(2*size), (x/2-w)/2];
  return [w, y/(2*size), x/(2*size)];
}

// Substitute the inverse change of coordinates in a canonical line equation.
function toPlaneLine(kind: ConicKind, size: number, [l,m,n]: Line): Line {
  if (kind === "ellipse") return [(l-n)/6, m/(2*size), (l+n)/2];
  if (kind === "hyperbola") return [(l+n)/4, m/(2*size), (l-n)/2];
  return [n/(2*size), m/(2*size), l];
}

function parameter(angle: number): XY {
  return [Math.cos(angle/2), Math.sin(angle/2)];
}

function angleOf([s,t]: XY): number {
  return ((2*Math.atan2(t,s))%turn+turn)%turn;
}

function image(kind: ConicKind, size: number, [s,t]: XY): HPoint {
  return toPlane(kind,size,[s*s,s*t,t*t]);
}

export function pointAt(kind: ConicKind, size: number, angle: number): HPoint {
  return image(kind,size,parameter(angle));
}

/** Inverse parameter for a finite point on the given conic. */
export function angleAt(kind: ConicKind, size: number, [x,y]: XY): number {
  if (kind === "parabola") return angleOf([1,y/(2*size)]);
  const theta = kind === "ellipse" ? Math.atan2(y/size,x/3) : Math.atan2(2*y/(size*x),2/x);
  return (theta+turn)%turn;
}

export function centerFromLaw(kind: ConicKind, size: number, [a,b,c]: Involution): HPoint {
  return toPlane(kind,size,[-b,a,c]);
}

/** Compute the chord from the pair law alone, including the tangent at a double endpoint.
 * The law must be nonsingular. Neither a preselected centre nor a centre-to-A line is used. */
export function lawAt(kind: ConicKind, size: number, law: Involution, angle: number) {
  const [a,b,c] = law, [s,t] = parameter(angle);
  const us = a*s+b*t, vs = c*s-a*t, len = Math.hypot(us,vs);
  const u = us/len, v = vs/len;
  const chord = toPlaneLine(kind,size,[t*v,-(s*v+t*u),s*u]);
  return {
    A: image(kind,size,[s,t]), B: image(kind,size,[u,v]), chord,
    mateAngle: angleOf([u,v]), tangent: Math.abs(s*v-t*u) < epsilon,
  };
}

function realFixedAngles([a,b,c]: Involution) {
  const discriminant = a*a+b*c;
  if (discriminant <= 0) return [];
  return [Math.sqrt(discriminant),-Math.sqrt(discriminant)].map(lambda => {
    // Two equivalent eigenvectors; one can vanish at a parameter-axis eigenline.
    const first: XY = [b,lambda-a], second: XY = [lambda+a,c];
    return angleOf(Math.hypot(...first)>Math.hypot(...second) ? first : second);
  });
}

/** Compute the directed cross ratio from the four actual plotted points. Select the
 * best-conditioned pair of homogeneous coordinates as a projective coordinate on the line.
 * This includes a finite chord whose intersection with the polar is at infinity. */
export function crossRatio(A: HPoint,B: HPoint,P: HPoint,H: HPoint): number | null {
  const line = cross3(A,B), abs = line.map(Math.abs);
  const omit = abs.indexOf(Math.max(...abs)), i = (omit+1)%3, j = (omit+2)%3;
  const det = (p: HPoint,q: HPoint) => p[i]*q[j]-p[j]*q[i];
  const numerator = det(A,P)*det(B,H), denominator = det(B,P)*det(A,H);
  return denominator === 0 ? null : numerator/denominator;
}

export function modelAt(kind: ConicKind, size: number, pole: XY, angle: number) {
  const P: HPoint = [pole[0],pole[1],1], [X,Y,Z] = fromPlane(kind,size,P);
  const polar = toPlaneLine(kind,size,[Z,-2*Y,X]);
  const law: Involution = [Y,-X,Z];
  const A = pointAt(kind,size,angle);
  const degenerate = Math.abs(Y*Y-X*Z) <= epsilon*Math.max(X*X,Y*Y,Z*Z);
  const fixedAngles = degenerate ? [] : realFixedAngles(law);
  const fixed = fixedAngles.map(value => pointAt(kind,size,value));
  if (degenerate) {
    return {A,B:null,H:null,chord:null,polar,fixed,fixedAngles,ratio:null,mateAngle:null,
      degenerate,tangent:false,law};
  }
  const pair = lawAt(kind,size,law,angle);
  const H = pair.tangent ? null : cross3(pair.chord,polar);
  const ratio = H ? crossRatio(A,pair.B,P,H) : null;
  return {...pair,H,polar,fixed,fixedAngles,ratio,degenerate,law};
}
