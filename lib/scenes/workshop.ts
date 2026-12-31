import { FLOATS_PER_SOLID, finish, solids } from "./placing";
import { clamp } from "./math";

export type Rgb = readonly [red: number, green: number, blue: number];

/** Colours go from 0 to 1. The camera is orthographic: (x, y, z) lands at (x, z * sin - y * cos). */
export type View = {
  width: number;
  height: number;
  pixelRatio: number;
  sin: number;
  cos: number;
  wall: Rgb;
  accent: Rgb;
};

const FACETS_PER_CORNER = 5;
const SHADOW_MARGIN = 200;
const FLOATS_PER_VERTEX = 7;
const LAMP: Rgb = [-0.52, 0.76, -0.2];
const UNIFORMS = ["K", "L", "M", "S", "C", "A", "N"] as const;

const VERTEX = `#version 300 es
layout(location=0) in vec4 v;
layout(location=1) in vec3 u;
layout(location=2) in vec4 a;
layout(location=3) in vec4 b;
layout(location=4) in vec4 c;
layout(location=5) in vec4 d;
uniform vec4 K;
uniform vec3 L;
uniform float M;
out vec3 w;
out vec2 e;
flat out vec3 m;
void main(){
  vec3 p;
  p.xz=(v.xy*(c.xz*.5-c.w)+v.zw*c.w)*mix(vec2(1),d.xy,u.x);
  p.x+=b.w*u.x;
  p.y=c.y*u.x;
  vec4 q=vec4(b.xyz,sqrt(max(0.,1.-dot(b.xyz,b.xyz))));
  p+=2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);
  p+=a.xyz;
  p.y*=a.w;
  w=p;
  e=u.yz;
  m=vec3(mix(1.,abs(d.z),min(1.,a.w*1.5)),d.w,a.w);
  if(M>0.){
    vec2 g=p.xz-L.xz/L.y*p.y;
    gl_Position=vec4((vec2(g.x,g.y*K.z)+M)/(K.xy+2.*M)*2.-1.,1.-p.y/400.,1);
  }else gl_Position=vec4(p.x/K.x*2.-1.,1.-(p.z*K.z-p.y*K.w)/K.y*2.,-(p.z*K.w+p.y*K.z)/6000.,1);
  if(a.w<.004||M>0.&&d.z<0.)gl_Position=vec4(2,2,2,1);
}`;

/** For every point of the table, the height of the first thing between it and the lamp, and its square. */
const SHADOW_HEIGHT = `#version 300 es
precision highp float;
in vec3 w;
out vec2 o;
void main(){float y=w.y/64.;o=vec2(y,y*y);}`;

const paintShader = (levels: number) => `#version 300 es
precision highp float;
in vec3 w;
in vec2 e;
flat in vec3 m;
uniform vec4 K;
uniform vec3 L;
uniform sampler2D S;
uniform vec4 C;
uniform vec3 A;
uniform float N;
out vec4 o;
// How much of the lamp reaches p. The mean height of what stands in the way says how soft the edge has to be.
float sun(vec3 p){
  vec2 g=p.xz-L.xz/L.y*p.y,u=(vec2(g.x,g.y*K.z)+${SHADOW_MARGIN}.)/(K.xy+${SHADOW_MARGIN * 2}.);
  float y=p.y/64.;
  vec2 s=textureLod(S,u,${levels - 5.5}).xy;
  float h=s.y/max(s.x,1e-4)-y;
  if(h<.02)return 1.;
  float l=clamp(log2(h*N),1.,${levels - 5}.);
  vec2 r=exp2(l)*vec2(.5/${2 ** levels}.);
  s=(textureLod(S,u+r*vec2(-.7,-.3),l).xy+textureLod(S,u+r*vec2(.3,-.7),l).xy+textureLod(S,u+r*vec2(.7,.3),l).xy+textureLod(S,u+r*vec2(-.3,.7),l).xy)*.25;
  h=s.x-y-.02;
  float q=max(s.y-s.x*s.x,2e-4);
  return h<0.?1.:smoothstep(.08,1.,q/(q+h*h));
}
void main(){
  vec3 n=normalize(cross(dFdx(w),dFdy(w)));
  if(n.y*K.z+n.z*K.w<0.)n=-n;
  float key=max(dot(n,L),0.)/L.y;
  if(key>0.)key*=sun(w+n*.6);
  float sky=.36+.12*n.y+.27*n.z-.05*n.x;
  float low=m.x==1.?1.:mix(.8,1.,smoothstep(0.,16.,w.y));
  vec2 f=(1.-abs(e))/fwidth(e);
  float rim=m.x==1.?0.:1.-smoothstep(.4,1.4,min(f.x,f.y));
  vec3 t=sky*low*vec3(.97,1.,1.05)+.52*key*vec3(1.02,1.,.96)*(1.+.16*rim);
  t=mix(t,vec3(1),.3*m.y);
  // Whatever leaves the wall loses a little of its colour. The curve brings pale paper near to white and never past it,
  // so the same tones work on a dark wall and on a light one. Near black it needs more lift.
  float l=dot(C.rgb,vec3(.3,.59,.11));
  vec3 c=mix(C.rgb,l*vec3(1.1,1.,.92),.26*min(1.,abs(m.x-1.)*3.));
  float g=m.x<1.?m.x:1.+(m.x-1.)*(2.+7.*max(0.,.2-l));
  c=mix(c*g/(1.+c*(g-1.)),A,m.y);
  // A light wall is a bright room: its own colour comes back into every shade.
  c=c*t+C.rgb*max(1.-t,0.)*.68*C.w;
  o=vec4(c+(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/170.,1);
}`;

function buildProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const uniforms = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])) as Record<
    (typeof UNIFORMS)[number],
    WebGLUniformLocation | null
  >;
  return { program, uniforms };
}

/** The rounded outline, its walls and its two lids. The vertex shader gives them the size of each solid. */
function prismMesh(): Float32Array {
  const ring: number[][] = [];
  const mesh: number[] = [];
  for (let corner = 0; corner < 4; corner++) {
    for (let i = 0; i <= FACETS_PER_CORNER; i++) {
      const angle = ((corner + i / FACETS_PER_CORNER) * Math.PI) / 2;
      ring.push([corner === 0 || corner === 3 ? 1 : -1, corner < 2 ? 1 : -1, Math.cos(angle), Math.sin(angle)]);
    }
  }
  ring.forEach((from, i) => {
    const to = ring[(i + 1) % ring.length] ?? from;
    const straight = i % (FACETS_PER_CORNER + 1) === FACETS_PER_CORNER ? 1 : 0;
    const wall = (outline: number[], y: number, side: number) => mesh.push(...outline, y, side * straight, y * 2 - 1);
    wall(from, 0, -1);
    wall(to, 0, 1);
    wall(to, 1, 1);
    wall(from, 0, -1);
    wall(to, 1, 1);
    wall(from, 1, -1);
    for (const y of [0, 1]) mesh.push(0, 0, 0, 0, y, 0, 0, ...from, y, 1, 0, ...to, y, 1, 0);
  });
  return new Float32Array(mesh);
}

/** Remote desktops, virtual machines and test browsers may draw on the processor, and a scene would freeze the page. */
function drawsOnTheProcessor(gl: WebGL2RenderingContext): boolean {
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer: unknown = info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
  return typeof renderer === "string" && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer);
}

/** One mesh, one lamp and two draw calls for everything. Null without WebGL2 or a graphics card. */
export function openWorkshop(canvas: HTMLCanvasElement): ((view: View) => void) | null {
  const gl = canvas.getContext("webgl2", {
    alpha: false,
    antialias: true,
    powerPreference: "low-power",
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl || drawsOnTheProcessor(gl)) return null;
  for (const name of ["EXT_color_buffer_float", "EXT_color_buffer_half_float"]) gl.getExtension(name);

  const levels = window.matchMedia("(pointer: coarse)").matches ? 9 : 10;
  const mapSize = 2 ** levels;
  const shadow = buildProgram(gl, VERTEX, SHADOW_HEIGHT);
  const paint = buildProgram(gl, VERTEX, paintShader(levels));
  if (!shadow || !paint) return null;

  const mesh = prismMesh();
  const vertices = mesh.length / FLOATS_PER_VERTEX;
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.STATIC_DRAW);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 28, 0);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 28, 16);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, solids.byteLength, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 6; i++) {
    gl.enableVertexAttribArray(i);
    if (i < 2) continue;
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, FLOATS_PER_SOLID * 4, (i - 2) * 16);
    gl.vertexAttribDivisor(i, 1);
  }

  const map = gl.createTexture();
  const depth = gl.createRenderbuffer();
  const target = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, map);
  gl.texStorage2D(gl.TEXTURE_2D, levels + 1, gl.RG16F, mapSize, mapSize);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, mapSize, mapSize);
  gl.bindFramebuffer(gl.FRAMEBUFFER, target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  // Without a float target the map stays empty: the same picture, with no cast shadows.
  const castsShadows = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  gl.enable(gl.DEPTH_TEST);

  const reach = Math.hypot(...LAMP);
  const lamp = LAMP.map((value) => value / reach);

  return ({ width, height, pixelRatio, sin, cos, wall, accent }: View) => {
    const pixelWidth = Math.round(width * pixelRatio);
    const pixelHeight = Math.round(height * pixelRatio);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    const total = finish(width, height, sin);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, solids, 0, total * FLOATS_PER_SOLID);

    if (castsShadows) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.viewport(0, 0, mapSize, mapSize);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.useProgram(shadow.program);
      gl.uniform4f(shadow.uniforms.K, width, height, sin, cos);
      gl.uniform3fv(shadow.uniforms.L, lamp);
      gl.uniform1f(shadow.uniforms.M, SHADOW_MARGIN);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, vertices, total - 1);
      gl.generateMipmap(gl.TEXTURE_2D);
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, pixelWidth, pixelHeight);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(paint.program);
    gl.uniform4f(paint.uniforms.K, width, height, sin, cos);
    gl.uniform3fv(paint.uniforms.L, lamp);
    gl.uniform1f(paint.uniforms.M, 0);
    const [red, green, blue] = wall;
    const light = 0.3 * red + 0.59 * green + 0.11 * blue;
    gl.uniform4f(paint.uniforms.C, red, green, blue, clamp((light - 0.25) / 0.5));
    gl.uniform3fv(paint.uniforms.A, accent);
    gl.uniform1f(paint.uniforms.N, (64 * 0.42 * mapSize) / (width + 2 * SHADOW_MARGIN));
    gl.drawArraysInstanced(gl.TRIANGLES, 0, vertices, total);
  };
}
