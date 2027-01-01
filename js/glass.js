// 유리: 그림을 붙이지 않고, 보는 각도마다 무엇이 얼마나 비치는지 계산한다.
// 유리는 뿌옇지 않다. 마주 보면 앞뒤 두 면에서 8%쯤만 비치고, 비스듬히 볼수록 거울처럼 또렷이 비친다
import * as THREE from 'three';
// 전시실에 비치는 것: 어두운 벽, 맞은편의 길고 밝은 창, 천장의 작은 조명. 매끈한 면이라 가장자리가 또렷하다
export const ENV = `
vec3 hall( vec3 d ) { float a = atan( d.x, d.z ) / .8976 + .28, x = ( fract( a ) - .5 ) * .8976, y = d.y, w = .006;
  float pane = smoothstep( .13 + w, .13 - w, abs( x ) ) * smoothstep( -.34, .1, y ) * smoothstep( .36 + w, .36 - w, y );
  float q = ( fract( a * 2. ) - .5 ) * .45, l = length( vec2( q, y - .74 ) ), lamp = smoothstep( .05, .036, l ) + .12 * exp( -l * l * 90. );
  return vec3( .035, .038, .046 ) * ( .8 + .4 * y ) + vec3( .62, .72, .86 ) * pane * 1.5 + vec3( 5., 4.5, 3.8 ) * lamp; }`;
const VERT = 'varying vec3 p, n, q; void main() { vec4 w = modelMatrix * vec4( position, 1. ); p = w.xyz; q = position; n = mat3( modelMatrix ) * normal; gl_Position = projectionMatrix * viewMatrix * w; }';
// nook: 벽감 안에 놓인 유리관. 옆면과 윗면에는 바로 곁의 안벽과 바닥이 비치므로, 빛이 가서 닿는 곳을 찾아 그 빛을 가져온다
const NOOK = `uniform vec3 nk;
vec3 near3( vec3 a, vec3 r ) { vec3 h = a + r * ( nk.x - a.z ) / r.z; float t = nk.y - h.y; vec2 s = vec2( h.x, h.y - 8.6 ) / vec2( 8.6, 8.2 ); float tt = max( 0., t - 1.4 );
  vec3 wall = vec3( .095, .102, .118 ) + vec3( .36, .32, .265 ) * exp( -dot( s, s ) * 1.5 ) + vec3( .46, .385, .285 ) * exp( -h.x * h.x / ( 1.6 + tt * tt * .3 ) ) * exp( -tt * .13 ) * smoothstep( .6, 2.2, t ) + vec3( .2, .155, .1 ) * exp( -t * .85 );
  vec3 g = a + r * ( nk.z - a.y ) / min( r.y, -.0001 ); return mix( wall, vec3( .56, .52, .49 ) * ( .45 + .55 * exp( -dot( g.xz, g.xz ) / 110. ) ), smoothstep( nk.z + .06, nk.z - .06, h.y ) ); }`;
export function glassMat(power = 1, nook = null) {
  return new THREE.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, uniforms: { o: { value: 1 }, k: { value: power }, off: { value: new THREE.Vector2() }, ...(nook && { nk: { value: new THREE.Vector3(...nook) } }) }, vertexShader: VERT,
    fragmentShader: `varying vec3 p, n, q; uniform float o, k; uniform vec2 off; ${ENV} ${nook ? NOOK : ''}
void main() { vec3 v = normalize( p - cameraPosition ), m = normalize( n ); if ( dot( v, m ) > 0. ) m = -m; float f = .04 + .96 * pow( 1. - abs( dot( v, m ) ), 5. ); f = 2. * f / ( 1. + f ); vec3 r = reflect( v, m ), c;
  ${nook ? 'if ( r.z < -.01 ) c = near3( p, r ); else' : ''} { vec3 e = r * 46. + p * .8 + vec3( off, 0. ); c = ( hall( normalize( e ) ) * .6 + hall( normalize( e + m.zxy * .7 + vec3( .5, .3, 0. ) ) ) * vec3( .38, .41, .4 ) ) * k; c = c / ( 1. + c * .2 ); }
  f = min( f, .72 ) * o; gl_FragColor = vec4( c * f, f ); }` });
}
// 모서리: 두꺼운 유리의 잘린 면. 철분 때문에 짙은 초록이고, 조명에 가까운 데만 밝게 빛을 모은다
const edgeMat = (a, h, b) => new THREE.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false, uniforms: { o: { value: 1 }, sz: { value: new THREE.Vector3(a, h, b) } }, vertexShader: VERT,
  fragmentShader: `varying vec3 p, n, q; uniform float o; uniform vec3 sz; ${ENV}
void main() { vec3 l = ( q - vec3( 0., sz.y * 1.1, -sz.z * .85 ) ) / sz.x, v = normalize( p - cameraPosition ), m = normalize( n ); float hy = q.y / sz.y, g = 1.05 * exp( -dot( l, l ) * .32 ) + .24 * exp( -hy * 9. ), f = .04 + .96 * pow( 1. - abs( dot( v, m ) ), 5. );
  vec3 c = mix( vec3( .07, .17, .15 ), vec3( .86, .98, .93 ), clamp( g, 0., 1. ) ) + hall( normalize( reflect( v, m ) * 46. + p * .8 ) ) * f * .8; gl_FragColor = vec4( c, 1. ) * ( .5 + .42 * clamp( g, 0., 1. ) ) * o; }` });
// 유리관: 옆면 넷과 윗면, 연마한 모서리, 아래 금속 테. 밑면 가운데가 원점
export function vitrine(w, h, { power = 1, rim = .02, edge = .0075, d = w, nook = null } = {}) {
  const g = new THREE.Group(), a = w / 2, b = d / 2, t = w * edge, gm = glassMat(power, nook), em = edgeMat(a, h, b), br = new THREE.MeshStandardMaterial({ color: '#9a8260', roughness: .36, metalness: .9 });
  const face = (W, H, x, y, z, ry, rx = 0) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(W, H), gm); q.position.set(x, y, z); q.rotation.set(rx, ry, 0); q.renderOrder = 6; g.add(q); }, bar = (X, Y, Z, x, y, z, m = em) => { const q = new THREE.Mesh(new THREE.BoxGeometry(X, Y, Z).translate(x, y, z), m); if (m === em) q.renderOrder = 5; g.add(q); };
  face(w, h, 0, h / 2, b, 0); face(w, h, 0, h / 2, -b, Math.PI); face(d, h, a, h / 2, 0, Math.PI / 2); face(d, h, -a, h / 2, 0, -Math.PI / 2); face(w, d, 0, h, 0, 0, -Math.PI / 2);
  const c = w * rim, e = t * 2.6; for (const i of [-1, 1]) { for (const j of [-1, 1]) bar(t, h, t, i * a, h / 2, j * b); bar(w, t, t, 0, h, i * b); bar(t, t, d, i * a, h, 0); bar(w + e, c, e, 0, c / 2, i * b, br); bar(e, c, d - e, i * a, c / 2, 0, br); }
  g.userData.mats = [gm, em, br]; return g;
}
