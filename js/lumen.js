// 전시장의 빛: 유약에 비칠 전시실, 벽이 주고받는 빛, 받침에 비치는 그림자상
import * as THREE from 'three';
// ── 유약에 비치는 어두운 전시실: 천장의 긴 조명 셋, 왼쪽 부드러운 빛판, 윤곽을 잡아 주는 어두운 판 ──
let env = null;
export function museum(R) {
  if (env) return env; const e = new THREE.Scene(), b = (c, k) => { const m = new THREE.MeshBasicMaterial({ color: c, side: 2 }); m.color.multiplyScalar(k); return m; }, add = (w, h, m, x, y, z, ry = 0, rx = 0) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.set(rx, ry, 0); e.add(q); }, H = Math.PI / 2;
  e.add(new THREE.Mesh(new THREE.BoxGeometry(26, 15, 26), b('#8d93a0', .22))); add(26, 26, b('#8a7a68', .2), 0, -7.3, 0, 0, H); add(26, 26, b('#8d93a0', .2), 0, 7.4, 0, 0, H);
  for (const z of [-6, 1, 8]) add(19, 1, b('#ffedd2', 12), 0, 7.2, z, 0, H);
  for (let i = 0; i < 4; i++) add(2.5, 9, b('#eef4ff', 5), -12.8, .6, -3 + i * 3, H); add(7, 8, b('#ffe9cf', 1.5), 12.8, 1.4, 5, H);
  for (const [x, z, r] of [[-12.6, -10, H], [12.6, -5, H], [-5, -12.7, 0], [7, 12.7, 0]]) add(2.6, 13, b('#1c1d20', .3), x, 0, z, r);
  const p = new THREE.PMREMGenerator(R); env = p.fromScene(e, .008).texture; p.dispose(); return env;
}
// ── 재질에 덧대기: vW는 놓인 자리, wN은 면의 방향, L은 나가는 빛 ──
export function touch(m, key, decl, code, uni = {}) {
  m.onBeforeCompile = s => { Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec4 vC;').replace('#include <project_vertex>', '#include <project_vertex>\nvW = ( modelMatrix * vec4( transformed, 1. ) ).xyz; vC = gl_Position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; varying vec4 vC;\n${decl}`).replace('#include <opaque_fragment>', `{ vec3 wN = inverseTransformDirection( normal, viewMatrix ); float nv = saturate( dot( normal, normalize( vViewPosition ) ) ); vec3 L = outgoingLight;\n${code}\noutgoingLight = L; }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => key; return m;
}
// ── 받침에 비친 모습: 윗면 아래로 뒤집은 카메라로 한 번 더 그리고, 놓인 자리에서 멀수록 흐리게 ──
// 좌우도 함께 뒤집어야 면의 앞뒤가 바뀌지 않는다
export function gloss(mat, hide, { size = 512, power = 1, reach = 9 } = {}) {
  const rt = new THREE.WebGLRenderTarget(size, size, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), c2 = new THREE.PerspectiveCamera(), S = new THREE.Matrix4(), F = new THREE.Matrix4().makeScale(-1, 1, 1), u = { gT: { value: rt.texture }, gK: { value: 0 }, gR: { value: reach }, gB: { value: Math.log2(size / 512) - .2 }, gC: { value: new THREE.Vector3() } }; c2.matrixAutoUpdate = false; c2.matrixWorldAutoUpdate = false; let busy = false;
  touch(mat, 'gloss', 'uniform sampler2D gT; uniform float gK, gR, gB; uniform vec3 gC;', `vec2 gu = vC.xy / vC.w * .5 + .5; gu.x = 1. - gu.x; float gd = length( vW.xz - gC.xz ) / gR; vec4 gq = vec4( 0. ); for ( int i = 0; i < 12; i ++ ) { float ga = float( i ) * 2.4, gr = sqrt( ( float( i ) + .5 ) / 12. ) * ( .003 + .013 * gd ); gq += min( textureLod( gT, gu + vec2( cos( ga ), sin( ga ) ) * gr, gB + .4 + gd * 1.2 ), vec4( .8, .8, .8, 1. ) ) / 12.; } float go = 0.; for ( int i = 0; i < 5; i ++ ) { float ga = float( i ) * 1.2566; go += textureLod( gT, gu + vec2( cos( ga ), sin( ga ) ) * .018, gB + 3.8 ).a / 5.; } float gf = min( .62, gK * ( .05 + .95 * pow( 1. - nv, 4. ) ) ); L *= 1. - .34 * go * step( .01, gK ); L = L * ( 1. - gq.a * gf ) + gq.rgb * gf;`, u);
  return { u, before(R, sc, cam) {
    if (busy || !u.gK.value && !power) return; const y = this.matrixWorld.elements[13], was = R.getRenderTarget(), bg = sc.background, up = R.shadowMap.autoUpdate; u.gC.value.setFromMatrixPosition(this.matrixWorld); if (cam.matrixWorld.elements[13] < y + .2) { u.gK.value = 0; return; } u.gK.value = power;
    busy = true; S.makeScale(1, -1, 1).setPosition(0, 2 * y, 0); c2.matrixWorld.multiplyMatrices(S, cam.matrixWorld); c2.matrixWorldInverse.copy(c2.matrixWorld).invert(); c2.projectionMatrix.multiplyMatrices(F, cam.projectionMatrix); c2.projectionMatrixInverse.copy(c2.projectionMatrix).invert();
    const seen = hide().filter(q => q.visible); seen.forEach(q => { q.visible = false; }); sc.background = null; R.shadowMap.autoUpdate = false; R.setRenderTarget(rt); R.clear(); R.render(sc, c2); R.setRenderTarget(was); R.shadowMap.autoUpdate = up; sc.background = bg; seen.forEach(q => { q.visible = true; }); busy = false;
  } };
}
// ── 번지는 그림자: 가린 물건까지의 거리를 재어, 닿은 곳은 또렷하고 멀수록 넓게 번진다. 번짐 값이 4인 조명에만 쓴다 ──
{ const C = THREE.ShaderChunk, k = 'shadowmap_pars_fragment', a = 'float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {'; if (C[k].includes(a)) C[k] = C[k].replace(a, `float wideShadow( sampler2D sm, float bias, vec4 sc ) {
    sc.xyz /= sc.w; sc.z += bias; if ( sc.x < 0. || sc.x > 1. || sc.y < 0. || sc.y > 1. || sc.z > 1. ) return 1.;
    float n = fract( 52.9829 * fract( dot( gl_FragCoord.xy, vec2( .06711, .00584 ) ) ) ) * 6.2832, b = 0., c = 0., s = 0.;
    for ( int i = 0; i < 12; i ++ ) { float f = float( i ) + .5, a = f * 2.39996 + n, d = unpackRGBAToDepth( textureLod( sm, sc.xy + vec2( cos( a ), sin( a ) ) * sqrt( f / 12. ) * .045, 0. ) ); if ( d < sc.z - .002 ) { b += d; c += 1.; } }
    float w = c < .5 ? .0012 : clamp( ( sc.z - b / c ) * .42, .0014, .06 );
    for ( int i = 0; i < 24; i ++ ) { float f = float( i ) + .5, a = f * 2.39996 + n; s += step( sc.z, unpackRGBAToDepth( textureLod( sm, sc.xy + vec2( cos( a ), sin( a ) ) * sqrt( f / 24. ) * w, 0. ) ) ); }
    return s / 24.; }
  ` + a + ' if ( shadowRadius > 3.5 && shadowRadius < 4.5 ) return mix( 1., wideShadow( shadowMap, shadowBias, shadowCoord ), shadowIntensity );'); }
