import { buildProgramAside, drawsOnTheProcessor } from "@/lib/scenes/gl";
import type { Camera } from "./camera";
import type { MakeWire } from "./figure";
import { FLOATS_PER_GLOW, FLOATS_PER_PIECE, MAX_GLOWS, MAX_PIECES, type Kit } from "./kit";
import { WIRE_SIDES, plateMesh, wireMesh } from "./meshes";
import {
  BLUR_FRAGMENT,
  BLUR_VERTEX,
  GLOW_FRAGMENT,
  GLOW_VERTEX,
  PAINT_FRAGMENT,
  PIECE_VERTEX,
  SHADOW_FRAGMENT,
  WIRE_VERTEX,
} from "./shaders";
import { cross, dot, unit, type Vector } from "./vectors";

export type Wire = { array: WebGLVertexArrayObject; buffers: WebGLBuffer[]; steps: number };

export type Shot = {
  /** In CSS pixels. */
  width: number;
  height: number;
  pixelRatio: number;
  camera: Camera;
  isDark: boolean;
  seconds: number;
  sheet: WebGLTexture;
  middle: Vector;
  reach: number;
};

const SHADOW_SIZE = 2048;
const WIDE_SHADOW_SIZE = 128;
const WIDE_SHADOW_SPREAD = 0.7;
const SHADOW_DEPTH = 900;
const INDICES_PER_STEP = WIRE_SIDES * 6;
const PIECE_BYTES = FLOATS_PER_PIECE * 4;
const GLOW_BYTES = FLOATS_PER_GLOW * 4;

const SHEET_UNIT = 3;
const DEPTH_UNIT = 4;
const COMPARED_DEPTH_UNIT = 5;
const WIDE_SHADOW_UNIT = 6;

const LAMP = unit([-0.44, 0.7, 0.6]);
const LAMP_RIGHT = unit(cross([0, 1, 0], LAMP));
const LAMP_UP = cross(LAMP, LAMP_RIGHT);

const DAY = { cKey: [4.1, 3.75, 3.2], cSky: [0.92, 0.95, 1], cGround: [0.5, 0.43, 0.34], cRim: [3.2, 3.1, 3], cSide: [1.5, 1.45, 1.4] } as const;
const NIGHT = { cKey: [4.1, 3.7, 3.1], cSky: [0.5, 0.52, 0.58], cGround: [0.16, 0.12, 0.09], cRim: [3.4, 3.1, 2.8], cSide: [1.2, 1.1, 1] } as const;

const PAINT_UNIFORMS = ["M", "S", "E", "L", "Lr", "Lu", "V", "F", "tC", "tD", "tZ", "tB", "mA", "mC", "cKey", "cSky", "cGround", "cRim", "cSide"] as const;
const SHADOW_UNIFORMS = ["M", "mA", "mC"] as const;

/** What the lamp sees, which is where its light arrives. */
function lampMatrix(middle: Vector, reach: number): number[] {
  const column = (i: 0 | 1 | 2) => [LAMP_RIGHT[i] / reach, LAMP_UP[i] / reach, -LAMP[i] / SHADOW_DEPTH, 0];
  return [
    ...column(0), ...column(1), ...column(2),
    -dot(LAMP_RIGHT, middle) / reach, -dot(LAMP_UP, middle) / reach, dot(LAMP, middle) / SHADOW_DEPTH, 1,
  ];
}

/**
 * One hidden canvas draws every figure, one at a time, and each picture is copied to its place in the page: a browser keeps
 * only a few 3D contexts alive. Null without WebGL2 or a graphics card.
 */
export async function openStudio() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl || drawsOnTheProcessor(gl)) return null;

  const [paint, paintWire, shade, shadeWire, blur, shine] = await Promise.all([
    buildProgramAside(gl, PIECE_VERTEX, PAINT_FRAGMENT, PAINT_UNIFORMS),
    buildProgramAside(gl, WIRE_VERTEX, PAINT_FRAGMENT, PAINT_UNIFORMS),
    buildProgramAside(gl, PIECE_VERTEX, SHADOW_FRAGMENT, SHADOW_UNIFORMS),
    buildProgramAside(gl, WIRE_VERTEX, SHADOW_FRAGMENT, SHADOW_UNIFORMS),
    buildProgramAside(gl, BLUR_VERTEX, BLUR_FRAGMENT, ["tB", "K"]),
    buildProgramAside(gl, GLOW_VERTEX, GLOW_FRAGMENT, ["M", "K", "E"]),
  ]);
  if (!paint || !paintWire || !shade || !shadeWire || !blur || !shine) return null;

  const anisotropy = gl.getExtension("EXT_texture_filter_anisotropic");
  const fullScreen = gl.createVertexArray();

  const plate = plateMesh();
  const plates = gl.createVertexArray();
  const pieceBuffer = gl.createBuffer();
  gl.bindVertexArray(plates);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, plate.points, gl.STATIC_DRAW);
  for (let i = 0; i < 2; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, plate.order, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ARRAY_BUFFER, pieceBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, MAX_PIECES * PIECE_BYTES, gl.DYNAMIC_DRAW);
  for (let i = 2; i < 8; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribDivisor(i, 1);
  }

  const glows = gl.createVertexArray();
  const glowBuffer = gl.createBuffer();
  gl.bindVertexArray(glows);
  gl.bindBuffer(gl.ARRAY_BUFFER, glowBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, MAX_GLOWS * GLOW_BYTES, gl.DYNAMIC_DRAW);
  for (let i = 0; i < 2; i++) {
    gl.enableVertexAttribArray(i + 2);
    gl.vertexAttribPointer(i + 2, 4, gl.FLOAT, false, GLOW_BYTES, i * 16);
    gl.vertexAttribDivisor(i + 2, 1);
  }
  gl.bindVertexArray(null);

  const depth = gl.createTexture();
  const depthTarget = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, depth);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE);
  gl.bindFramebuffer(gl.FRAMEBUFFER, depthTarget);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0);

  // The same depth is read in two ways: as a distance, and already compared with the point.
  const makeSampler = (filter: number) => {
    const sampler = gl.createSampler();
    for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.samplerParameteri(sampler, key, filter);
    for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.samplerParameteri(sampler, key, gl.CLAMP_TO_EDGE);
    return sampler;
  };
  const distanceSampler = makeSampler(gl.NEAREST);
  const comparedSampler = makeSampler(gl.LINEAR);
  gl.samplerParameteri(comparedSampler, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
  gl.samplerParameteri(comparedSampler, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);

  const makeWideShadow = () => {
    const texture = gl.createTexture();
    const target = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, WIDE_SHADOW_SIZE, WIDE_SHADOW_SIZE);
    for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, key, gl.LINEAR);
    for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    return { texture, target };
  };
  const wideShadow = makeWideShadow();
  const halfWay = makeWideShadow();
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);

  const bindTexture = (unit: number, texture: WebGLTexture | null, sampler: WebGLSampler | null = null) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.bindSampler(unit, sampler);
  };

  const makeWire: MakeWire = (path, radius) => {
    const { points, order } = wireMesh(path, radius);
    const array = gl.createVertexArray();
    const buffers = [gl.createBuffer(), gl.createBuffer()];
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0] ?? null);
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    [[3, 0], [3, 12], [1, 24]].forEach(([size = 0, offset = 0], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 28, offset);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[1] ?? null);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    return { array, buffers, steps: path.length - 1 };
  };

  const makeSheet = (source: HTMLCanvasElement): WebGLTexture => {
    const texture = gl.createTexture();
    bindTexture(SHEET_UNIT, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    for (const key of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, key, gl.CLAMP_TO_EDGE);
    if (anisotropy) gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return texture;
  };

  const forget = (sheet: WebGLTexture, wires: readonly Wire[]) => {
    gl.deleteTexture(sheet);
    for (const { array, buffers } of wires) {
      gl.deleteVertexArray(array);
      for (const buffer of buffers) gl.deleteBuffer(buffer);
    }
  };

  const drawPieces = (first: number, count: number) => {
    if (count <= 0) return;
    gl.bindVertexArray(plates);
    gl.bindBuffer(gl.ARRAY_BUFFER, pieceBuffer);
    for (let i = 0; i < 6; i++) gl.vertexAttribPointer(i + 2, 4, gl.FLOAT, false, PIECE_BYTES, first * PIECE_BYTES + i * 16);
    gl.drawElementsInstanced(gl.TRIANGLES, plate.order.length, gl.UNSIGNED_SHORT, 0, count);
  };

  const drawWires = ({ uniforms }: typeof shadeWire, wires: Kit["wires"]) => {
    gl.disable(gl.CULL_FACE);
    for (const { wire, material, paint: color, to } of wires) {
      const steps = Math.round(wire.steps * to);
      if (!steps) continue;
      gl.uniform4fv(uniforms.mA, material);
      gl.uniform4fv(uniforms.mC, color);
      gl.bindVertexArray(wire.array);
      gl.drawElements(gl.TRIANGLES, steps * INDICES_PER_STEP, gl.UNSIGNED_SHORT, 0);
    }
    gl.enable(gl.CULL_FACE);
  };

  const castShadows = (kit: Kit, lamp: number[]) => {
    bindTexture(DEPTH_UNIT, null);
    bindTexture(COMPARED_DEPTH_UNIT, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, depthTarget);
    gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1.5, 2);
    gl.useProgram(shade.program);
    gl.uniformMatrix4fv(shade.uniforms.M, false, lamp);
    drawPieces(1, kit.casters.count);
    gl.useProgram(shadeWire.program);
    gl.uniformMatrix4fv(shadeWire.uniforms.M, false, lamp);
    drawWires(shadeWire, kit.wires.filter(({ hasShadow }) => hasShadow));
    gl.disable(gl.POLYGON_OFFSET_FILL);

    gl.disable(gl.DEPTH_TEST);
    gl.viewport(0, 0, WIDE_SHADOW_SIZE, WIDE_SHADOW_SIZE);
    gl.bindVertexArray(fullScreen);
    gl.useProgram(blur.program);
    gl.uniform1i(blur.uniforms.tB, WIDE_SHADOW_UNIT);
    const step = WIDE_SHADOW_SPREAD / WIDE_SHADOW_SIZE;
    const pass = (texture: WebGLTexture, sampler: WebGLSampler | null, x: number, y: number, target: WebGLFramebuffer) => {
      bindTexture(WIDE_SHADOW_UNIT, texture, sampler);
      gl.bindFramebuffer(gl.FRAMEBUFFER, target);
      gl.uniform2f(blur.uniforms.K, x, y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    pass(depth, distanceSampler, 0, 0, wideShadow.target);
    pass(wideShadow.texture, null, step, 0, halfWay.target);
    pass(halfWay.texture, null, 0, step, wideShadow.target);
    bindTexture(WIDE_SHADOW_UNIT, wideShadow.texture);
    gl.enable(gl.DEPTH_TEST);
  };

  const draw = (pen: CanvasRenderingContext2D, kit: Kit, { width, height, pixelRatio, camera, isDark, seconds, sheet, middle, reach }: Shot) => {
    const pixelWidth = Math.round(width * pixelRatio);
    const pixelHeight = Math.round(height * pixelRatio);
    if (canvas.width < pixelWidth) canvas.width = pixelWidth;
    if (canvas.height < pixelHeight) canvas.height = pixelHeight;
    gl.bindBuffer(gl.ARRAY_BUFFER, pieceBuffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, kit.pieces.data, 0, kit.pieces.count * FLOATS_PER_PIECE);

    gl.enable(gl.DEPTH_TEST);
    gl.enable(gl.CULL_FACE);
    gl.depthMask(true);
    gl.disable(gl.BLEND);
    const lamp = lampMatrix(middle, reach);
    castShadows(kit, lamp);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, pixelWidth, pixelHeight);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    bindTexture(SHEET_UNIT, sheet);
    bindTexture(DEPTH_UNIT, depth, distanceSampler);
    bindTexture(COMPARED_DEPTH_UNIT, depth, comparedSampler);
    const prepare = ({ program, uniforms }: typeof paint) => {
      gl.useProgram(program);
      gl.uniform1i(uniforms.tC, SHEET_UNIT);
      gl.uniform1i(uniforms.tD, DEPTH_UNIT);
      gl.uniform1i(uniforms.tZ, COMPARED_DEPTH_UNIT);
      gl.uniform1i(uniforms.tB, WIDE_SHADOW_UNIT);
      gl.uniformMatrix4fv(uniforms.M, false, camera.matrix);
      gl.uniformMatrix4fv(uniforms.S, false, lamp);
      gl.uniform3fv(uniforms.E, camera.eye);
      gl.uniform3fv(uniforms.L, LAMP);
      gl.uniform3fv(uniforms.Lr, LAMP_RIGHT);
      gl.uniform3fv(uniforms.Lu, LAMP_UP);
      gl.uniform2f(uniforms.V, pixelWidth, pixelHeight);
      gl.uniform4f(uniforms.F, seconds, isDark ? 1 : 0, reach * 2, SHADOW_DEPTH * 2);
      const lights = isDark ? NIGHT : DAY;
      for (const name of ["cKey", "cSky", "cGround", "cRim", "cSide"] as const) gl.uniform3fv(uniforms[name], lights[name]);
    };
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    prepare(paint);
    // The floor comes first and leaves no depth: pieces that fade in and glows that touch it show whole.
    gl.depthMask(false);
    drawPieces(0, 1);
    gl.depthMask(true);
    drawPieces(1, kit.pieces.count - 1);
    prepare(paintWire);
    drawWires(paintWire, kit.wires);

    if (kit.glows.count) {
      const [a = 0, b = 0, , , c = 0, d = 0, , , e = 0, f = 0] = camera.matrix;
      gl.depthMask(false);
      gl.useProgram(shine.program);
      gl.uniformMatrix4fv(shine.uniforms.M, false, camera.matrix);
      gl.uniform3fv(shine.uniforms.E, camera.eye);
      gl.uniform2f(shine.uniforms.K, Math.hypot(a, c, e), Math.hypot(b, d, f));
      gl.bindVertexArray(glows);
      gl.bindBuffer(gl.ARRAY_BUFFER, glowBuffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, kit.glows.data, 0, kit.glows.count * FLOATS_PER_GLOW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, kit.glows.count);
      gl.depthMask(true);
    }
    gl.bindVertexArray(null);

    if (pen.canvas.width !== pixelWidth) pen.canvas.width = pixelWidth;
    if (pen.canvas.height !== pixelHeight) pen.canvas.height = pixelHeight;
    pen.globalCompositeOperation = "copy";
    pen.drawImage(canvas, 0, canvas.height - pixelHeight, pixelWidth, pixelHeight, 0, 0, pixelWidth, pixelHeight);
  };

  return { makeWire, makeSheet, forget, draw, isLost: () => gl.isContextLost() };
}
