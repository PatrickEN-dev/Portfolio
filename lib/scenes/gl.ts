function startProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return program;
}

/** Asking for the result makes the page wait until the browser has compiled it. */
function finishProgram<Name extends string>(gl: WebGL2RenderingContext, program: WebGLProgram, names: readonly Name[]) {
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  const uniforms = Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)])) as Record<
    Name,
    WebGLUniformLocation | null
  >;
  return { program, uniforms };
}

export function buildProgram<Name extends string>(
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
  names: readonly Name[],
) {
  const program = startProgram(gl, vertex, fragment);
  return program && finishProgram(gl, program, names);
}

/** For a big shader, which may take most of a second: where the browser compiles on another thread, the page goes on meanwhile. */
export async function buildProgramAside<Name extends string>(
  gl: WebGL2RenderingContext,
  vertex: string,
  fragment: string,
  names: readonly Name[],
) {
  const program = startProgram(gl, vertex, fragment);
  const aside = gl.getExtension("KHR_parallel_shader_compile");
  while (program && aside && !gl.getProgramParameter(program, aside.COMPLETION_STATUS_KHR)) {
    await new Promise(requestAnimationFrame);
  }
  return program && finishProgram(gl, program, names);
}

/** Remote desktops, virtual machines and test browsers may draw on the processor, and a scene would freeze the page. */
export function drawsOnTheProcessor(gl: WebGL2RenderingContext): boolean {
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer: unknown = info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL);
  return typeof renderer === "string" && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer);
}
