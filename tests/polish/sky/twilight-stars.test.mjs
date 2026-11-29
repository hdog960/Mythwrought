import test from 'node:test';
import assert from 'node:assert/strict';
import {SKY_DAY_MS as DAY} from '../../../src/world-clock.mjs';
import {sampleSkyAtmosphere} from '../../../src/sky-atmosphere.mjs';
import {sampleS4Sky} from '../../../src/sky-stars.mjs';
import {composeTwilightStars as compose, starBrightness} from '../../../src/polish/sky/twilight-stars.mjs';
const baseline = phase => {
  const atmosphere = sampleSkyAtmosphere(phase);
  return {atmosphere, stars: sampleS4Sky(phase, atmosphere.daylight), marker: {}};
};
const on = {enabled: true};
const near = (a,b,e=1e-5) => assert.ok(Math.abs(a-b) <= e, `${a} vs ${b}`);
test('disabled and zero strength preserve exact baseline identity', () => {
  const b = baseline(DAY/4);
  assert.equal(compose(b), b);
  assert.equal(compose(b, {enabled:false}), b);
  assert.equal(compose(b, {...on,strength:0}), b);
});
test('dawn and dusk differ; midnight and noon retain baseline colors', () => {
  const dawn = compose(baseline(DAY/4),on).appearance;
  const dusk = compose(baseline(3*DAY/4),on).appearance;
  assert.ok(dawn.horizon[1] > dusk.horizon[1]);
  for (const p of [0, DAY/2]) {
    const b=baseline(p), a=compose(b,on).appearance;
    assert.deepEqual(a.horizon,b.atmosphere.horizon);
    assert.deepEqual(a.zenith,b.atmosphere.zenith);
  }
});
test('all host outputs and navigable light stay untouched', () => {
  for (let p=0;p<DAY;p+=DAY/100) {
    const b=baseline(p), snapshot=structuredClone(b), r=compose(b,on);
    assert.equal(r.atmosphere,b.atmosphere);
    assert.equal(r.stars,b.stars);
    assert.equal(r.marker,b.marker);
    assert.deepEqual(b,snapshot);
    assert.ok(b.atmosphere.light.every(n=>n>=.42));
  }
});
test('full cycle bounded RGB and star uniforms, no daytime stars', () => {
  for(let p=0;p<=DAY;p+=DAY/720) {
    const b=baseline(p), a=compose(b,on).appearance;
    assert.ok([...a.horizon,...a.zenith,a.starVisibility,a.twinkleAmplitude].every(n=>Number.isFinite(n)&&n>=0&&n<=1));
    assert.ok(a.starVisibility<=b.stars.starVisibility);
  }
  assert.equal(compose(baseline(DAY/2),on).appearance.starVisibility,0);
});
test('continuous at wrap and at sampled twilight transitions', () => {
  const f=p=>compose(baseline(p),on).appearance;
  for(let p=0;p<=DAY;p+=DAY/180) {
    const a=f(p-1),b=f(p+1);
    for(let i=0;i<3;i++){near(a.horizon[i],b.horizon[i],.0002);near(a.zenith[i],b.zenith[i],.0002);}
    near(a.starVisibility,b.starVisibility,.0002);
  }
  near(starBrightness(f(0),0,.7),starBrightness(f(DAY-1),baseline(DAY-1).stars.twinkleAngle,.7));
});
test('reduced motion disables twinkle without hiding stars', () => {
  const b=baseline(0),a=compose(b,{...on,reducedMotion:true}).appearance;
  assert.equal(a.twinkleAmplitude,0);
  assert.equal(a.starVisibility,b.stars.starVisibility);
  assert.equal(starBrightness(a,0,0),starBrightness(a,2,1));
});
test('invalid input falls back atomically', () => {
  const b=baseline(0);
  for(const options of [{...on,strength:NaN},{...on,strength:2},{...on,reducedMotion:'yes'}]) assert.equal(compose(b,options),b);
  for(const broken of [{...b,stars:{...b.stars,phaseMs:1}},{...b,atmosphere:{...b.atmosphere,horizon:[NaN,0,0]}},{...b,stars:null}]) assert.equal(compose(broken,on),broken);
  assert.equal(starBrightness({starVisibility:1,twinkleAmplitude:.2},0,0),null);
  const sparse={...b,atmosphere:{...b.atmosphere,horizon:Array(3)}};
  assert.equal(compose(sparse,on),sparse);
  assert.ok(Number.isFinite(starBrightness(compose(b,on).appearance,Number.MAX_VALUE,Number.MAX_VALUE)));
});
test('bounded deterministic modulation never exceeds ceiling', () => {
  const a=compose(baseline(0),on).appearance;
  for(let i=0;i<100;i++) {
    const x=starBrightness(a,i*.1,i*.7);
    assert.ok(x>=a.starVisibility*(1-a.twinkleAmplitude)&&x<=a.starVisibility);
    assert.equal(x,starBrightness(a,i*.1,i*.7));
  }
});
