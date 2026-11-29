import test from 'node:test';
import assert from 'node:assert/strict';
import {plopPose,PLOP_DURATION} from '../src/plop.mjs';
const scale=.83+.67*.25;
test('constriction precedes release and lift',()=>{
 const squeezed=plopPose(.45*scale), detached=plopPose(.55*scale), apex=plopPose(.73*scale);
 assert.ok(squeezed[4]>0&&squeezed[4]<10); assert.equal(detached[4],0); assert.ok(apex[1]>detached[1]);
});
test('landing is broad and lower than the rebound',()=>{
 const landed=plopPose(1.02*scale), rebound=plopPose(1.19*scale);
 assert.ok(landed[2]>rebound[2]); assert.ok(landed[3]<rebound[3]); assert.ok(landed[5]>rebound[5]);
});
test('all parameter extremes produce finite positive dimensions and rest',()=>{
 for(const bounce of [0,.71,1])for(const weight of [0,.67,1]){
  for(let i=0;i<=480;i++){const p=plopPose(i/120,bounce,weight);assert.ok(p.every(Number.isFinite));assert.ok(p[2]>0&&p[3]>0&&p[4]>=0);}
  assert.deepEqual(plopPose(PLOP_DURATION,bounce,weight),plopPose(10,bounce,weight));
 }
});
