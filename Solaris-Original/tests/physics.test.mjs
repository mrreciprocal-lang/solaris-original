import {test} from 'node:test';import assert from 'node:assert/strict';import {spring,clamp} from '../src/physics.mjs';
test('spring converges at common refresh rates',()=>{for(const hz of [30,60,120,144,240]){const s={x:0,v:0};for(let i=0;i<hz;i++)spring(s,1,1/hz);assert.ok(Math.abs(s.x-1)<.001,`${hz}: ${s.x}`);}});
test('spring reverses without discontinuity',()=>{const s={x:0,v:0};for(let i=0;i<8;i++)spring(s,1,1/120);const old=s.x;spring(s,0,1/240);assert.ok(Math.abs(s.x-old)<.2);for(let i=0;i<120;i++)spring(s,0,1/120);assert.ok(Math.abs(s.x)<.001);});
test('clamp protects physical bounds',()=>{assert.equal(clamp(-1,0,1),0);assert.equal(clamp(2,0,1),1);});


test('spring composes across uneven frames at and around critical damping', () => {
  for (const damping of [.58, 1, 1.02]) {
    const options = {frequency: 5.3, damping};
    const one = {x: .3, v: -4};
    const split = {...one};
    spring(one, 1, .073, options);
    for (const interval of [.009, .021, .004, .039]) spring(split, 1, interval, options);
    assert.ok(Math.abs(one.x - split.x) < 1e-10);
    assert.ok(Math.abs(one.v - split.v) < 1e-10);
  }
});

test('a reversal preserves incoming momentum before pulling back', () => {
  const state = {x: .35, v: 5};
  spring(state, 0, .001);
  assert.ok(state.x > .35);
  assert.ok(state.v > 0);
  spring(state, 0, .08);
  assert.ok(state.x < .35);
  assert.ok(state.v < 0);
});
