const strips = 44;

function pull(seconds: number, row: number, side: number) {
  // The rail at the top responds last. The free hem has more travel and a small rebound.
  const delay = .05 + .72 * Math.pow(1 - row, 1.26) + side * .035;
  const t = Math.max(0, (seconds - delay) / 1.19);
  if (t < 1) return t * t * (3 - 2 * t);
  const tail = t - 1;
  return 1 + Math.sin(tail * 17.5) * Math.exp(-tail * 10) * (.028 + .044 * row);
}

function geometry(row: number, seconds: number, side: number, half: number, height: number) {
  const drag = pull(seconds, row, side);
  const fold = Math.sin(Math.PI * row) * .11;
  const ripple = Math.sin(row * 22 - seconds * 8.8 + side * 1.15)
    * Math.sin(Math.PI * Math.min(drag, 1)) * .016 * row;
  const width = half * (1 - drag * (.875 + fold) + ripple);
  const lift = (.031 + side * .005) * Math.pow(row, 4) * drag;
  return { width: Math.max(2, width), y: height * (row - lift) };
}

export function prepareGpu(surface: HTMLCanvasElement, fabric: HTMLImageElement) {
  const gl = surface.getContext("webgl", { antialias: true, depth: false, failIfMajorPerformanceCaveat: true });
  if (!gl) return;
  const vertex = gl.createShader(gl.VERTEX_SHADER);
  if (!vertex) return;
  gl.shaderSource(vertex, `
    attribute vec2 mesh;
    uniform float seconds;
    uniform float side;
    varying mediump vec2 uv;
    void main() {
      float row = mesh.y;
      float delay = .05 + .72 * pow(1.0 - row, 1.26) + side * .035;
      float t = max(0.0, (seconds - delay) / 1.19);
      float tail = max(0.0, t - 1.0);
      float drag = t < 1.0 ? t * t * (3.0 - 2.0 * t)
        : 1.0 + sin(tail * 17.5) * exp(-tail * 10.0) * (.028 + .044 * row);
      float fold = sin(3.14159265 * row) * .11;
      float ripple = sin(row * 22.0 - seconds * 8.8 + side * 1.15)
        * sin(3.14159265 * min(drag, 1.0)) * .016 * row;
      float width = max(.004, 1.0 - drag * (.875 + fold) + ripple);
      float x = mix(-1.0 + mesh.x * width, 1.0 - (1.0 - mesh.x) * width, side);
      float lift = (.031 + side * .005) * pow(row, 4.0) * drag;
      gl_Position = vec4(x, 1.0 - 2.0 * (row - lift), 0.0, 1.0);
      uv = vec2((mesh.x + side) * .5, row);
    }
  `);
  gl.compileShader(vertex);
  const fragment = gl.createShader(gl.FRAGMENT_SHADER);
  if (!fragment) return;
  gl.shaderSource(fragment, `
    precision mediump float;
    uniform sampler2D fabric;
    varying mediump vec2 uv;
    void main() { gl_FragColor = texture2D(fabric, uv); }
  `);
  gl.compileShader(fragment);
  const program = gl.createProgram();
  if (!program) return;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
  gl.useProgram(program);

  const stripCount = 72;
  const vertices = new Float32Array((stripCount + 1) * 4);
  for (let row = 0; row <= stripCount; row++) vertices.set([0, row / stripCount, 1, row / stripCount], row * 4);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  const mesh = gl.getAttribLocation(program, "mesh");
  gl.enableVertexAttribArray(mesh);
  gl.vertexAttribPointer(mesh, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fabric);
  const seconds = gl.getUniformLocation(program, "seconds");
  const side = gl.getUniformLocation(program, "side");
  return (ms: number) => {
    gl.viewport(0, 0, surface.width, surface.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(seconds, ms / 1000);
    for (let panel = 0; panel < 2; panel++) {
      gl.uniform1f(side, panel);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, vertices.length / 2);
    }
  };
}

export function prepareCanvas(surface: HTMLCanvasElement, fabric: HTMLImageElement) {
  const context = surface.getContext("2d");
  if (!context) return;
  const source = document.createElement("canvas");
  source.width = 600;
  source.height = Math.round(fabric.naturalHeight / fabric.naturalWidth * source.width);
  const sourceContext = source.getContext("2d");
  if (!sourceContext) return;
  sourceContext.drawImage(fabric, 0, 0, source.width, source.height);
  const sourceHalf = source.width / 2;
  const sourceHeight = source.height / strips;
  return (ms: number) => {
    const { width, height } = surface;
    context.clearRect(0, 0, width, height);
    for (let side = 0; side < 2; side++) {
      const outer = side ? width : 0;
      const rows = Array.from({ length: strips + 1 }, (_, index) => geometry(index / strips, ms / 1000, side, width / 2, height));
      context.save();
      context.beginPath();
      context.moveTo(outer, 0);
      for (const row of rows) context.lineTo(outer + (side ? -row.width : row.width), row.y);
      context.lineTo(outer, rows[strips].y);
      context.closePath();
      context.clip();
      for (let index = 0; index < strips; index++) {
        const current = rows[index];
        const next = rows[index + 1];
        const bandWidth = Math.max(current.width, next.width) + 1;
        context.drawImage(source, side * sourceHalf, index * sourceHeight, sourceHalf, sourceHeight,
          side ? width - bandWidth : 0, current.y, bandWidth, next.y - current.y + .65);
      }
      context.restore();
    }
  };
}
