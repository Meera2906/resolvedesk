import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from './useReducedMotion.js';

const VERTEX = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FRAGMENT = `
precision mediump float;
uniform vec2 size; uniform float time;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.; a *= .5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / size.y;
  float t = time * .03;
  float cloud = fbm(uv * 2.2 + vec2(t, 0.) + fbm(uv * 1.6 - t));
  vec3 hue = .5 + .5 * cos(6.283 * (uv.x * .35 + t + vec3(.62, .45, .22)));
  vec3 ink = vec3(.078, .106, .18);
  gl_FragColor = vec4(ink + hue * smoothstep(.35, .95, cloud) * .5, 1.);
}`;

export default function SpectralClouds() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas.getContext('webgl');
    if (!gl) return; // the dark section background is the fallback
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    const size = gl.getUniformLocation(program, 'size');
    const time = gl.getUniformLocation(program, 'time');

    let frame;
    const still = prefersReducedMotion();
    const draw = (ms) => {
      // Half resolution: clouds are soft, and it is far cheaper.
      const w = canvas.clientWidth >> 1, h = canvas.clientHeight >> 1;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      gl.uniform2f(size, w, h);
      gl.uniform1f(time, ms / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!still) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="absolute inset-0 size-full" />;
}
