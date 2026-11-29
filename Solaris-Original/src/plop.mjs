// A reference-directed material motion study. Coordinates are CSS pixels, y up.
// Width and height are semi-axes. The landing surface is 64px in front of the dock.
// Stages: gather, neck, free flight, squash, rebound, settled. Not a fluid solver.
const keys = [
  // seconds, x offset, y, rx, ry, neck radius, neighbor push, asymmetry
  [0,    0,  0, 27, 29, 22, 0, 0],
  [.12,  3, -2, 33, 35, 20, 4, .03],
  [.29,  8,-8, 38, 44, 14, 9, .07],
  [.45, 15,-15, 51, 47,  5,16, .13],
  [.55, 22,  0, 61, 48,  0,25, .10],
  [.73, 26, 46, 66, 46,  0,31, .06],
  [.89, 28,  8, 71, 42,  0,34, .08],
  [1.02,30,-38, 96, 26,  0,48, .12],
  [1.19,30,-25, 79, 39,  0,40, .13],
  [1.34,30,-26, 88, 38,  0,43, .10],
];
const mix=(a,b,t)=>a+(b-a)*t;
export function plopPose(time, bounce=.71, weight=.67) {
  // First response is immediate. Weight changes duration, not geometry at contact.
  const t=Math.max(0,time)/(0.83+weight*.25);
  if(t<keys.at(-1)[0]) {
    let j=1; while(keys[j][0]<t) j++;
    const a=keys[j-1],b=keys[j];let s=(t-a[0])/(b[0]-a[0]);
    // Piecewise smooth interpolation; the touchdown remains fast.
    if(j!==7) s=s*s*(3-2*s);
    return a.slice(1).map((v,i)=>mix(v,b[i+1],s));
  }
  const d=t-1.34, w=time>=PLOP_DURATION?0:Math.exp(-(1.8-.65*bounce)*d)*Math.sin(2*Math.PI*2.6*d);
  const ry=38+7*w,rx=88-11*w;
  return [30,-64+ry,rx,ry,0,43-4*w,.10+.05*w];
}
export const PLOP_DURATION=3.8;
