// Desenho em WebGL 2: areia vista de cima, depois mar, céu e fogos com reflexo.
import { MAX } from './fireworks.js';

export const HORIZON = 0.44;
export const FEET = 0.2;

const VERTEX = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }`;

const NOISE = `#version 300 es
precision highp float; precision highp int;
in vec2 uv; out vec4 o;
uniform vec2 uRes; uniform float uTime;
// Hash inteiro: exato em qualquer GPU, sem emendas entre as células do ruído.
float hash(vec2 p){
  uvec2 v = uvec2(ivec2(floor(p))) * uvec2(1664525u, 22695477u) + 1013904223u;
  v.x += v.y * 1664525u; v.y += v.x * 22695477u; v ^= v >> 16u; v.x += v.y * 1664525u;
  return float((v.x ^ (v.x >> 16u)) & 0xffffffu) / 16777215.;
}
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ return noise(p) * .5 + noise(p * 2.03 + 11.) * .27 + noise(p * 4.1 + 23.) * .15 + noise(p * 8.3 + 5.) * .08; }
`;

const SAND = `${NOISE}
uniform sampler2D uMask; uniform float uFront, uReach, uWet;
float ground(vec2 u){
  float m = texture(uMask, u).r;
  float a = uRes.x / uRes.y;
  vec2 q = vec2(u.x * a, u.y);
  return -m + m * (1. - m) * 1.5 + fbm(q * 5.) * .55 + noise(q * 190.) * .05;
}
void main(){
  float a = uRes.x / uRes.y;
  vec2 q = vec2(uv.x * a, uv.y);
  vec2 e = vec2(1.6 / uRes.y, 0.);
  float h = ground(uv);
  vec2 slope = vec2(ground(uv + vec2(e.x / a, 0.)) - h, ground(uv + e.yx) - h) / (e.x * 55.);
  float light = clamp(.78 + dot(slope, normalize(vec2(.8, -.6))) * 1.15, .2, 1.35);
  vec3 sand = mix(vec3(.80, .56, .34), vec3(.97, .79, .53), light);
  sand *= mix(vec3(1.05, .98, .9), vec3(.98, .9, .92), uv.x);
  sand += (hash(floor(gl_FragCoord.xy)) - .5) * .07;
  sand *= 1. - texture(uMask, uv).r * .24;

  float edge = .035 * sin(q.x * 3.1 + uTime * .3) + .05 * (fbm(vec2(q.x * 2.4, uTime * .12)) - .5);
  float wetLine = smoothstep(uReach + edge - .015, uReach + edge + .01, uv.y) * uWet;
  sand = mix(sand, sand * vec3(.62, .60, .62) + vec3(.03, .035, .06), wetLine);

  float d = uv.y - (uFront + edge);
  float water = smoothstep(0., .012, d);
  float depth = smoothstep(0., .55, d);
  vec2 flow = vec2(q.x, uv.y + uTime * .03);
  float caustic = pow(1. - abs(noise(flow * 15. + fbm(flow * 7. + uTime * .2) * 3.) * 2. - 1.), 5.);
  vec3 sea = mix(sand * vec3(.72, .92, .90), vec3(.06, .47, .52), .25 + depth * .7) + caustic * .13;
  float lace = smoothstep(.50, .62, fbm(vec2(q.x * 9., d * 13. - uTime * .15))) * exp(-d * 7.);
  float lip = smoothstep(.034, .004, abs(d - .012)) * (.6 + .4 * noise(q * 60.));
  sea = mix(sea, vec3(.985, .99, .97), clamp(lace * .85 + lip, 0., 1.));
  float shade = smoothstep(-.03, 0., d) * (1. - water) * .25;
  o = vec4(mix(sand * (1. - shade), sea, water), 1.);
}`;

const SEA = `${NOISE}
uniform sampler2D uFire; uniform float uNight, uWave, uHop, uBloom; uniform vec3 uGlow;
const float H = ${HORIZON.toFixed(3)};
float bump(float x, float c, float w, float h){ float d = (x - c) / w; return h * exp(-d * d); }
float hills(float x){
  float r = .012 + .018 * noise(vec2(x * 3., 4.));
  // Pão de Açúcar e Morro da Urca, à direita.
  float s = (x - .52) / .085; r = max(r, .155 * pow(max(0., 1. - s * s), .55) * (1. - .15 * s));
  r = max(r, bump(x, .33, .10, .062));
  r = max(r, bump(x, -.62, .20, .085) + bump(x, -.42, .08, .02));
  return max(r, bump(x, -.95, .2, .12)) + .003 * noise(vec2(x * 60., 1.));
}
vec3 skyAt(float x, float y){
  float k = clamp((y - H) / (1. - H), 0., 1.);
  vec3 dusk = mix(vec3(1., .60, .36), mix(vec3(.80, .32, .43), vec3(.21, .18, .42), smoothstep(.25, .9, k)), smoothstep(0., .38, k));
  vec3 night = mix(vec3(.13, .17, .36), vec3(.025, .035, .12), smoothstep(0., .75, k));
  vec3 c = mix(dusk, night, uNight);
  vec2 g = vec2(x, y) * 34., cell = floor(g);
  float s = hash(cell);
  c += step(.88, s) * smoothstep(.09, 0., length(fract(g) - .5 - (vec2(hash(cell + 9.), hash(cell + 4.)) - .5) * .7)) * uNight * (.55 + .45 * sin(uTime * 1.5 + s * 90.));
  c += uGlow * (.10 + .20 * exp(-k * 3.));
  return c;
}
vec3 landAt(float x, float y, vec3 sky){
  float r = hills(x);
  float land = smoothstep(r + .0015, r - .0015, y - H);
  vec3 c = mix(vec3(.24, .14, .27), vec3(.018, .024, .07), uNight) + uGlow * .05;
  vec2 g = vec2(x * 85., (y - H) * 95.), cell = floor(g);
  float lamp = step(.70, hash(cell + 3.)) * smoothstep(.38, .05, length(fract(g) - .5)) * step(y - H, min(r * .8, .032));
  c += lamp * mix(vec3(1., .74, .38), vec3(.8, .9, 1.), step(.93, hash(cell + 8.))) * (.35 + .65 * uNight);
  return mix(sky, c, land);
}
vec3 fire(vec2 u){
  vec3 c = max(texture(uFire, u).rgb - .02, 0.) * 1.25;
  vec2 px = vec2(uRes.y / uRes.x, 1.);
  vec3 b = vec3(0.);
  for (int i = 0; i < 12; i++) { float a = float(i) * 2.4; b += texture(uFire, u + vec2(cos(a), sin(a)) * px * (.0035 + .0016 * float(i))).rgb; }
  return c + max(b / 12. - .02, 0.) * uBloom;
}
void main(){
  float a = uRes.x / uRes.y;
  vec2 u = vec2(uv.x, uv.y + uHop * .012);
  float x = (u.x - .5) * a;
  vec3 col;
  if (u.y > H) {
    col = landAt(x, u.y, skyAt(x, u.y)) + fire(u);
  } else {
    float z = .09 / (H - u.y + .012);
    vec2 w = vec2(x * z * 5., z * 9. + uTime * .55);
    float n = fbm(w * vec2(1., 1.6)) - .5, n2 = noise(w * vec2(3.2, 5.) + uTime * .5) - .5;
    float near = (H - u.y) / H;
    float dy = n * .16 * (.25 + near) + n2 * .035;
    float ry = H + (H - u.y) * 1.12 + dy;
    float rx = x + n2 * .035 + n * .02;
    vec3 mirror = landAt(rx, max(ry, H + .001), skyAt(rx, max(ry, H + .001)));
    vec2 fu = vec2(rx / a + .5, max(ry, H));
    mirror += fire(fu) * .75 + texture(uFire, fu + vec2(0., .02)).rgb * .3 + texture(uFire, fu - vec2(0., .02)).rgb * .3;
    vec3 deep = mix(vec3(.12, .30, .40), vec3(.015, .055, .13), uNight);
    float fres = mix(.78, .34, near);
    col = mix(deep, mirror, fres) + n2 * .035;

    // A onda: uma linha de espuma que cresce ao se aproximar.
    float p = uWave;
    float line = H - (H - ${FEET.toFixed(3)}) * pow(max(p, 0.), 2.3);
    line += (fbm(vec2(x * 3.2, p * 1.3)) - .5) * .07 * p + sin(x * 2.4 + 1.) * .012 * p;
    float dl = u.y - line;
    float live = smoothstep(.05, .22, p);
    float face = smoothstep(.0, .012 * p, dl) * exp(-max(dl, 0.) / (.05 * p + .004));
    col = mix(col, deep * 1.5 + mirror * .12, face * .7 * live);
    vec3 foam = mix(vec3(1., .87, .80), vec3(.66, .75, .90), uNight) + uGlow * .35;
    float lip = smoothstep(.022 * p + .002, .0, abs(dl - .007 * p)) * (.65 + .5 * noise(vec2(x * 55., uTime * 4.)));
    float lace = smoothstep(.47, .63, fbm(vec2(x * z * 13., dl * 34. / (p + .1)))) * step(0., dl) * exp(-max(dl, 0.) * 11. / (p + .1));
    col = mix(col, foam, clamp(lip + lace * .75, 0., 1.) * live);

    // Espuma fina na beira.
    float shore = .045 + .012 * sin(x * 4. + uTime * .5) + .02 * (fbm(vec2(x * 4., uTime * .2)) - .5);
    vec3 wetSand = mix(vec3(.45, .30, .26), vec3(.09, .085, .13), uNight) + mirror * .28;
    col = mix(col, wetSand, smoothstep(shore, shore - .008, u.y));
    col = mix(col, foam, smoothstep(.007, .001, abs(u.y - shore)) * .7);
  }
  col += (hash(gl_FragCoord.xy + floor(fract(uTime) * 997.)) - .5) / 200.;
  o = vec4(col, 1.);
}`;

const POINT_V = `#version 300 es
in vec2 pos; in float size; in vec4 color; out vec4 c; uniform vec2 uRes;
void main(){ c = color; gl_Position = vec4(pos.x * 2. * uRes.y / uRes.x, pos.y * 2. - 1., 0., 1.); gl_PointSize = max(1.6, size * uRes.y * .0062); }`;
const POINT_F = `#version 300 es
precision mediump float; in vec4 c; out vec4 o;
void main(){ float d = length(gl_PointCoord - .5) * 2.; float k = smoothstep(1., .1, d); o = vec4(mix(c.rgb, vec3(1.), k * k * .35) * c.a * k, 1.); }`;
const FADE_F = '#version 300 es\nprecision mediump float; out vec4 o; uniform float uKeep; void main(){ o = vec4(0., 0., 0., 1. - uKeep); }';

export class World {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false });
    if (!gl) throw new Error('WebGL 2 indisponível');
    this.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    this.points = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.points);
    gl.bufferData(gl.ARRAY_BUFFER, MAX * 28, gl.DYNAMIC_DRAW);
    this.sand = this.program(VERTEX, SAND);
    this.sea = this.program(VERTEX, SEA);
    this.dots = this.program(POINT_V, POINT_F);
    this.fade = this.program(VERTEX, FADE_F);
    this.maskTexture = this.texture();
    this.fireTexture = this.texture();
    this.fbo = gl.createFramebuffer();
    this.time = 0;
    this.state = { front: 0.9, reach: 0.9, wet: 1, night: 0, wave: 0, hop: 0 };
    this.mask = document.createElement('canvas');
    this.pen = this.mask.getContext('2d', { willReadFrequently: true });
    this.dirty = true;
  }

  program(v, f) {
    const { gl } = this;
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) ?? 'link');
    const uniforms = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i);
      uniforms[name] = gl.getUniformLocation(p, name);
    }
    return { p, uniforms };
  }

  texture() {
    const { gl } = this;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  }

  resize() {
    const { gl, canvas } = this;
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    const w = Math.round(canvas.clientWidth * ratio);
    const h = Math.round(canvas.clientHeight * ratio);
    if (!w || !h) return false;
    if (canvas.width === w && canvas.height === h) return true;
    canvas.width = w;
    canvas.height = h;
    gl.bindTexture(gl.TEXTURE_2D, this.fireTexture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.fireTexture, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    // Redimensionar preserva o que já foi escrito na areia.
    const old = this.mask.width ? this.mask : null;
    const copy = document.createElement('canvas');
    copy.width = Math.round(Math.min(1400, w));
    copy.height = Math.round((copy.width * h) / w);
    const g = copy.getContext('2d', { willReadFrequently: true });
    g.fillRect(0, 0, copy.width, copy.height);
    if (old && this.sized) g.drawImage(old, 0, 0, copy.width, copy.height);
    this.sized = true;
    this.mask = copy;
    this.pen = g;
    this.dirty = true;
    return true;
  }

  /* ----- Areia ----- */

  /** Traço entre dois pontos, em coordenadas de 0 a 1 (y para baixo). */
  stroke(x0, y0, x1, y1) {
    const { pen: g, mask: { width: w, height: h } } = this;
    g.lineCap = 'round';
    const size = Math.min(w, h * 1.4) * 0.024;
    g.globalCompositeOperation = 'lighten';
    for (const [k, c] of [[1.5, '#444'], [1.15, '#888'], [0.8, '#ddd'], [0.5, '#fff']]) {
      g.strokeStyle = c;
      g.lineWidth = size * k;
      g.beginPath();
      g.moveTo(x0 * w, y0 * h);
      g.lineTo(x1 * w + 0.01, y1 * h);
      g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
    this.dirty = true;
  }

  write(text) {
    this.clearSand();
    const { pen: g, mask: { width: w, height: h } } = this;
    const words = text.split(' ');
    let size = Math.min(w * 0.2, h * 0.24);
    let lines;
    for (; size > 20; size *= 0.92) {
      g.font = `${size}px "Caveat Brush", cursive`;
      lines = [''];
      for (const word of words) {
        const joined = `${lines.at(-1)} ${word}`.trim();
        if (g.measureText(joined).width < w * 0.84) lines[lines.length - 1] = joined;
        else lines.push(word);
      }
      if (lines.length * size < h * 0.4 && lines.every((l) => g.measureText(l).width < w * 0.86)) break;
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    lines.forEach((line, i) => {
      const y = h * 0.54 + (i - (lines.length - 1) / 2) * size * 0.95;
      for (const [k, c] of [[0.09, '#444'], [0.055, '#888'], [0.02, '#ddd']]) {
        g.strokeStyle = c;
        g.lineWidth = size * k;
        g.strokeText(line, w / 2, y);
      }
      g.fillStyle = '#fff';
      g.fillText(line, w / 2, y);
    });
    this.dirty = true;
  }

  clearSand() {
    this.pen.fillStyle = '#000';
    this.pen.fillRect(0, 0, this.mask.width, this.mask.height);
    this.dirty = true;
  }

  /** A água desmancha tudo o que está acima da linha da frente. */
  washSand(front, amount) {
    this.pen.fillStyle = `rgba(0,0,0,${amount})`;
    this.pen.fillRect(0, 0, this.mask.width, (1 - front) * this.mask.height);
    this.dirty = true;
  }

  /* ----- Quadro ----- */

  use({ p, uniforms }) {
    const { gl, canvas } = this;
    gl.useProgram(p);
    if (uniforms.uRes) gl.uniform2f(uniforms.uRes, canvas.width, canvas.height);
    if (uniforms.uTime) gl.uniform1f(uniforms.uTime, this.time % 1000);
    return uniforms;
  }

  drawQuad(program) {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    const loc = gl.getAttribLocation(program.p, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disableVertexAttribArray(loc);
  }

  drawSand() {
    const { gl, state } = this;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.bindTexture(gl.TEXTURE_2D, this.maskTexture);
    if (this.dirty) {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.mask);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      this.dirty = false;
    }
    const u = this.use(this.sand);
    gl.uniform1f(u.uFront, state.front);
    gl.uniform1f(u.uReach, state.reach);
    gl.uniform1f(u.uWet, state.wet);
    this.drawQuad(this.sand);
  }

  drawSea(fireworks, dt, keep) {
    const { gl, state } = this;
    const { width, height } = this.canvas;
    gl.viewport(0, 0, width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    const f = this.use(this.fade);
    gl.uniform1f(f.uKeep, keep ** (dt * 60));
    this.drawQuad(this.fade);
    const count = fireworks.fill();
    if (count) {
      gl.blendFunc(gl.ONE, gl.ONE);
      this.use(this.dots);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.points);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, fireworks.data, 0, count * 7);
      const locs = [['pos', 2, 0], ['size', 1, 8], ['color', 4, 12]].map(([name, n, offset]) => {
        const loc = gl.getAttribLocation(this.dots.p, name);
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, n, gl.FLOAT, false, 28, offset);
        return loc;
      });
      gl.drawArrays(gl.POINTS, 0, count);
      locs.forEach((l) => gl.disableVertexAttribArray(l));
    }
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.bindTexture(gl.TEXTURE_2D, this.fireTexture);
    const u = this.use(this.sea);
    gl.uniform1f(u.uNight, state.night);
    gl.uniform1f(u.uWave, state.wave);
    gl.uniform1f(u.uBloom, fireworks.writing ? 0.45 : 1.15);
    gl.uniform1f(u.uHop, state.hop);
    gl.uniform3fv(u.uGlow, fireworks.glow);
    this.drawQuad(this.sea);
  }
}
