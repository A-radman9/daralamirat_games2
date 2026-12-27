import * as THREE from 'three/webgpu';
import { Fn, transformNormalToView, mix, uniform, mrt, vec4, vec2, vec3, float, time, hash, instanceIndex, mod, sin, cos, uv, length, smoothstep, normalize, dot, pow, saturate, cameraPosition, positionLocal, varying } from 'three/tsl';
import { SUN } from './look.js';
/* Dust that catches the low sun, and dry leaves blown along the ground. Every speck's place is worked out from its number and the
   clock, in a box that travels with the camera, so nothing is simulated or uploaded per frame. */
export function buildAir(scene, tier) {
  const out = uniform(1), ground = uniform(0), at = uniform(new THREE.Vector3()), S = vec3(SUN.x, SUN.y, SUN.z);
  const r = (k) => hash(instanceIndex.add(k * 4099)), wrap = (p, c, b) => mod(p.sub(c), b).sub(b.mul(.5)).add(c);
    const add = (g, m, n, order) => { const o = new THREE.InstancedMesh(g, m, n), I = new THREE.Matrix4(); for (let i = 0; i < n; i++) o.setMatrixAt(i, I); o.frustumCulled = false; o.castShadow = o.receiveShadow = false; o.renderOrder = order; o.layers.set(1); o.name = 'air'; scene.add(o); return o; };
  { // dust: soft dots, bright towards the sun and almost gone away from it
    const B = vec3(18, 5, 18), m = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const p0 = vec3(r(1), r(2), r(3)).mul(B), w = vec3(time.mul(.32), time.mul(.05).negate(), time.mul(.14)), sway = vec3(sin(time.mul(r(4).add(.4)).add(r(5).mul(6.28))), sin(time.mul(r(6).add(.3)).add(r(7).mul(6.28))).mul(.6), cos(time.mul(r(5).add(.4)).add(r(4).mul(6.28)))).mul(.22);
    const c = varying(wrap(p0.add(w), at.add(vec3(0, .7, 0)), B).add(sway));
    m.positionNode = Fn(() => { const d = normalize(cameraPosition.sub(c)), x = normalize(vec3(d.z, 0, d.x.negate())), y = d.cross(x), s = r(8).mul(r(8)).mul(.013).add(.006); return c.add(x.mul(positionLocal.x).mul(s)).add(y.mul(positionLocal.y).mul(s)); })();
    const v = c.sub(cameraPosition), D = length(v), mu = saturate(dot(v.div(D.max(.01)), S));
    m.colorNode = vec3(1.5, .82, .4).mul(smoothstep(1, .1, length(uv().sub(.5).mul(2)))).mul(pow(mu, 3).mul(5).add(.12)).mul(smoothstep(1.4, 2.8, D)).mul(smoothstep(9, 5, D)).mul(sin(time.mul(r(9).mul(2).add(.6)).add(r(3).mul(6.28))).mul(.35).add(.65)).mul(smoothstep(ground.sub(.1), ground.add(.4), c.y)).mul(out);
    if (tier) m.mrtNode = mrt({ velocity: vec4(0) }); // the dots must not disturb the motion of what is behind them
    add(new THREE.PlaneGeometry(2, 2), m, tier ? 900 : 320, 21);
  }
  { // leaves: tumble along the ground with the gusts, lifted now and then
    const B = vec2(38, 38), m = new THREE.MeshStandardNodeMaterial({ side: THREE.DoubleSide, roughness: .8 });
    const gust = sin(time.mul(.23)).mul(.9).add(time.mul(.75)), q = vec2(r(11), r(12)).mul(B).add(vec2(gust, gust.mul(.42)).mul(r(13).mul(.7).add(.5))), c = wrap(q, at.xz, B), a = gust.mul(r(14).mul(3).add(1.5)).add(r(15).mul(6.28)), lift = pow(saturate(sin(gust.mul(.8).add(r(16).mul(6.28)))), 3).mul(r(17)).mul(.7);
    const tilt = a.mul(1.3), fl = smoothstep(0, .12, lift).mul(.85).add(.12), e = smoothstep(19, 16, length(c.sub(at.xz)));
    m.positionNode = Fn(() => { const s = r(18).mul(.5).add(.75).mul(e), x = positionLocal.x.mul(s), z = positionLocal.y.mul(s), bend = positionLocal.x.abs().mul(.35).mul(s), t = sin(tilt).mul(fl); const X = x.mul(cos(a)).sub(z.mul(sin(a))), Z = x.mul(sin(a)).add(z.mul(cos(a))); return vec3(c.x.add(X), ground.add(.025).add(lift).add(bend).add(x.mul(t)).add(t.abs().mul(.045)), c.y.add(Z)); })();
    m.normalNode = transformNormalToView(vec3(0, 1, 0)); const tone = varying(r(19)); m.colorNode = mix(vec3(.36, .2, .07), vec3(.2, .19, .07), tone).mul(tone.mul(.5).add(.7));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, -.055, 0, .022, -.012, 0, 0, .06, 0, -.022, -.012, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    add(g, m, tier ? 90 : 45, 0);
  }
  let k = 1; return (cam, y, inside, dt) => { at.value.copy(cam); ground.value += (y - ground.value) * Math.min(1, dt * 6); k += ((inside ? 0 : 1) - k) * Math.min(1, dt * 3); out.value = k; };
}
