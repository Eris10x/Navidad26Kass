/* Two-Pass WebGL 3D Engine + Razor-Sharp GPU Micro-ASCII Post-Process Shader */
(function (global) {
  'use strict';

  const ASCII_RAMP = ' .\'`^",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$';
  // Clean density ramp for ultra-crisp legibility
  const CLEAN_RAMP = ' .,:;-=+*#%@';

  const SCENE_VS = `
    attribute vec3 aPos;
    attribute vec3 aNrm;
    attribute vec3 aCol;
    attribute float aEmi;

    uniform mat4 uProj;
    uniform mat4 uView;
    uniform mat4 uModel;

    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec3 vColor;
    varying float vEmi;

    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorldPos = wp.xyz;
      vNormal = normalize(mat3(uModel) * aNrm);
      vColor = aCol;
      vEmi = aEmi;
      gl_Position = uProj * uView * wp;
    }
  `;

  const SCENE_FS = `
    precision mediump float;

    varying vec3 vWorldPos;
    varying vec3 vNormal;
    varying vec3 vColor;
    varying float vEmi;

    uniform vec3 uCamPos;
    uniform float uTime;
    uniform float uIsGlass;
    uniform float uGlassAlpha;
    uniform float uEmissiveBoost;

    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(uCamPos - vWorldPos);

      if (uIsGlass > 0.5) {
        float ndv = abs(dot(N, V));
        float fresnel = pow(1.0 - ndv, 2.3);
        vec3 L = normalize(vec3(-0.45, 0.72, 0.58));
        vec3 H = normalize(L + V);
        float spec1 = pow(max(dot(N, H), 0.0), 42.0);
        vec3 L2 = normalize(vec3(0.58, 0.42, 0.5));
        float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 28.0);
        float rim = smoothstep(0.08, 0.92, fresnel);
        float alpha = clamp((rim * 0.62 + spec1 * 0.92 + spec2 * 0.45) * uGlassAlpha, 0.0, 0.92);
        vec3 glassCol = mix(vec3(0.72, 0.88, 1.0), vec3(1.0, 0.95, 1.0), spec1);
        gl_FragColor = vec4(glassCol * (0.9 + spec1 * 1.1), alpha);
        return;
      }

      // Three-point cozy Christmas lighting
      vec3 Lkey = normalize(vec3(-0.4, 0.78, 0.62));
      vec3 Lrim = normalize(vec3(0.62, 0.36, -0.68));
      vec3 Lwarm = normalize(vec3(0.25, -0.15, 0.92));

      float diffKey = max(dot(N, Lkey), 0.0);
      float diffRim = max(dot(N, Lrim), 0.0);
      float diffFill = max(dot(N, Lwarm), 0.0);

      vec3 H = normalize(Lkey + V);
      float spec = pow(max(dot(N, H), 0.0), 22.0) * 0.28;

      // Keep dark hair / clothes readable with soft warm ambient + bright pink-tinted rim
      vec3 ambient = vec3(0.30, 0.27, 0.34);
      vec3 lit = vColor * (ambient + diffKey * vec3(1.05, 0.98, 0.94) * 0.78 + diffFill * vec3(0.95, 0.84, 0.88) * 0.36);
      lit += diffRim * vec3(1.0, 0.66, 0.84) * 0.28;
      lit += vec3(spec);

      // Emissive lights, candles, pink star, glowing heart
      float em = vEmi * uEmissiveBoost;
      if (vEmi > 0.35) {
        float pulse = 0.88 + 0.12 * sin(uTime * 3.8 + vWorldPos.x * 7.0 + vWorldPos.y * 5.0);
        lit = mix(lit, vColor * (1.28 * pulse), clamp(em * 0.85, 0.0, 1.0));
      }

      gl_FragColor = vec4(clamp(lit, 0.0, 1.5), 1.0);
    }
  `;

  const PARTICLE_VS = `
    attribute vec3 aPos;
    attribute vec3 aCol;
    attribute float aSize;

    uniform mat4 uProj;
    uniform mat4 uView;
    uniform float uScale;

    varying vec3 vCol;

    void main() {
      vec4 mv = uView * vec4(aPos, 1.0);
      gl_Position = uProj * mv;
      float d = max(0.35, -mv.z);
      gl_PointSize = clamp(aSize * uScale / d, 2.0, 18.0);
      vCol = aCol;
    }
  `;

  const PARTICLE_FS = `
    precision mediump float;
    varying vec3 vCol;

    void main() {
      vec2 p = gl_PointCoord * 2.0 - 1.0;
      float r = dot(p, p);
      if (r > 1.0) discard;
      float alpha = smoothstep(1.0, 0.15, r);
      gl_FragColor = vec4(vCol * 1.15, alpha);
    }
  `;

  const ASCII_VS = `
    attribute vec2 aPos;
    varying vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.0, 1.0);
    }
  `;

  const ASCII_FS = `
    precision highp float;
    varying vec2 vUv;

    uniform sampler2D uSceneTex;
    uniform sampler2D uAtlasTex;
    uniform vec2 uResolution;
    uniform vec2 uCellSize;
    uniform float uNumGlyphs;
    uniform float uTime;

    float luma(vec3 c) {
      return dot(c, vec3(0.299, 0.587, 0.114));
    }

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
    }

    void main() {
      vec2 cellCount = uResolution / uCellSize;
      vec2 cellIdx = floor(vUv * cellCount);
      vec2 localUv = fract(vUv * cellCount);
      vec2 cellUv = (cellIdx + 0.5) / cellCount;

      vec3 col = texture2D(uSceneTex, cellUv).rgb;
      float lum = luma(col);

      // Subtle edge detection using neighboring cells so silhouettes & faces read RAZOR sharp!
      vec2 stepUv = 1.0 / cellCount;
      float lL = luma(texture2D(uSceneTex, cellUv + vec2(-stepUv.x, 0.0)).rgb);
      float lR = luma(texture2D(uSceneTex, cellUv + vec2(stepUv.x, 0.0)).rgb);
      float lU = luma(texture2D(uSceneTex, cellUv + vec2(0.0, stepUv.y)).rgb);
      float lD = luma(texture2D(uSceneTex, cellUv + vec2(0.0, -stepUv.y)).rgb);
      float edge = clamp((abs(lR - lL) + abs(lU - lD)) * 1.45, 0.0, 0.65);

      // Background subtle twinkling stars on empty sky cells
      vec3 bg = mix(vec3(0.012, 0.010, 0.032), vec3(0.032, 0.016, 0.052), smoothstep(0.0, 1.0, 1.0 - abs(vUv.y - 0.5) * 1.4));
      if (lum < 0.025 && edge < 0.05) {
        float h = hash(cellIdx);
        if (h > 0.992) {
          float tw = 0.35 + 0.65 * sin(uTime * (1.2 + h * 4.0) + h * 90.0);
          float starGlyph = texture2D(uAtlasTex, vec2((7.0 + localUv.x) / uNumGlyphs, 1.0 - localUv.y)).r;
          bg += vec3(0.88, 0.80, 1.0) * starGlyph * tw * 0.58;
        }
        gl_FragColor = vec4(bg, 1.0);
        return;
      }

      float intensity = clamp(pow(lum, 0.82) + edge * 0.42, 0.0, 1.0);
      float gIdx = floor(intensity * (uNumGlyphs - 0.001));
      vec2 atlasUv = vec2((gIdx + localUv.x) / uNumGlyphs, 1.0 - localUv.y);
      float glyph = texture2D(uAtlasTex, atlasUv).r;

      // Soft bloom approximation from neighbors for glowing heart, star & lights
      vec3 blur = (
        texture2D(uSceneTex, cellUv + vec2(-stepUv.x * 1.5, 0.0)).rgb +
        texture2D(uSceneTex, cellUv + vec2(stepUv.x * 1.5, 0.0)).rgb +
        texture2D(uSceneTex, cellUv + vec2(0.0, stepUv.y * 1.5)).rgb +
        texture2D(uSceneTex, cellUv + vec2(0.0, -stepUv.y * 1.5)).rgb
      ) * 0.25;
      float bloomMask = smoothstep(0.62, 1.15, luma(blur));
      vec3 bloom = blur * bloomMask * 0.45;

      // Boost saturation slightly & combine crisp ASCII glyph with subtle solid backing (no holes!)
      vec3 boosted = pow(clamp(col, 0.0, 1.2), vec3(0.94)) * 1.18;
      vec3 asciiRgb = boosted * (0.18 + 1.02 * glyph) + boosted * edge * 0.25;
      vec3 finalRgb = bg + asciiRgb + bloom;

      gl_FragColor = vec4(clamp(finalRgb, 0.0, 1.0), 1.0);
    }
  `;

  function compileShader(gl, type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      console.error('Shader error:', gl.getShaderInfoLog(s));
    }
    return s;
  }

  function createProgram(gl, vsSrc, fsSrc) {
    const p = gl.createProgram();
    gl.attachShader(p, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
    gl.attachShader(p, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      console.error('Program link error:', gl.getProgramInfoLog(p));
    }
    return p;
  }

  class MicroAsciiRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      const gl = canvas.getContext('webgl', {
        antialias: false,
        alpha: false,
        powerPreference: 'high-performance',
      });
      if (!gl) {
        throw new Error('WebGL no está disponible en este navegador.');
      }
      this.gl = gl;

      // Density presets: 'ultra' (~4.6px x 6.2px) or 'fine' (~6px x 8px)
      this.densityMode = 'ultra';

      this.sceneProg = createProgram(gl, SCENE_VS, SCENE_FS);
      this.particleProg = createProgram(gl, PARTICLE_VS, PARTICLE_FS);
      this.asciiProg = createProgram(gl, ASCII_VS, ASCII_FS);

      this.sLoc = {
        aPos: gl.getAttribLocation(this.sceneProg, 'aPos'),
        aNrm: gl.getAttribLocation(this.sceneProg, 'aNrm'),
        aCol: gl.getAttribLocation(this.sceneProg, 'aCol'),
        aEmi: gl.getAttribLocation(this.sceneProg, 'aEmi'),
        uProj: gl.getUniformLocation(this.sceneProg, 'uProj'),
        uView: gl.getUniformLocation(this.sceneProg, 'uView'),
        uModel: gl.getUniformLocation(this.sceneProg, 'uModel'),
        uCamPos: gl.getUniformLocation(this.sceneProg, 'uCamPos'),
        uTime: gl.getUniformLocation(this.sceneProg, 'uTime'),
        uIsGlass: gl.getUniformLocation(this.sceneProg, 'uIsGlass'),
        uGlassAlpha: gl.getUniformLocation(this.sceneProg, 'uGlassAlpha'),
        uEmissiveBoost: gl.getUniformLocation(this.sceneProg, 'uEmissiveBoost'),
      };

      this.pLoc = {
        aPos: gl.getAttribLocation(this.particleProg, 'aPos'),
        aCol: gl.getAttribLocation(this.particleProg, 'aCol'),
        aSize: gl.getAttribLocation(this.particleProg, 'aSize'),
        uProj: gl.getUniformLocation(this.particleProg, 'uProj'),
        uView: gl.getUniformLocation(this.particleProg, 'uView'),
        uScale: gl.getUniformLocation(this.particleProg, 'uScale'),
      };

      this.aLoc = {
        aPos: gl.getAttribLocation(this.asciiProg, 'aPos'),
        uSceneTex: gl.getUniformLocation(this.asciiProg, 'uSceneTex'),
        uAtlasTex: gl.getUniformLocation(this.asciiProg, 'uAtlasTex'),
        uResolution: gl.getUniformLocation(this.asciiProg, 'uResolution'),
        uCellSize: gl.getUniformLocation(this.asciiProg, 'uCellSize'),
        uNumGlyphs: gl.getUniformLocation(this.asciiProg, 'uNumGlyphs'),
        uTime: gl.getUniformLocation(this.asciiProg, 'uTime'),
      };

      // Fullscreen quad for ASCII post-pass
      this.quadBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

      // Dynamic particle buffers
      this.pPosBuf = gl.createBuffer();
      this.pColBuf = gl.createBuffer();
      this.pSizeBuf = gl.createBuffer();

      // Build crisp monospace glyph atlas texture
      this.atlasTex = this.createGlyphAtlas(CLEAN_RAMP);
      this.numGlyphs = CLEAN_RAMP.length;

      // Render-target framebuffer
      this.fbo = null;
      this.sceneTex = null;
      this.depthRb = null;
      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.resize();
    }

    createGlyphAtlas(ramp) {
      const gl = this.gl;
      const gW = 32;
      const gH = 44;
      const c = document.createElement('canvas');
      c.width = gW * ramp.length;
      c.height = gH;
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 36px "Consolas", "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < ramp.length; i++) {
        ctx.fillText(ramp[i], i * gW + gW * 0.5, gH * 0.53);
      }
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return tex;
    }

    uploadMesh(mesh) {
      const gl = this.gl;
      const makeBuf = (arr) => {
        const b = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW);
        return b;
      };
      return {
        posBuf: makeBuf(mesh.positions),
        nrmBuf: makeBuf(mesh.normals),
        colBuf: makeBuf(mesh.colors),
        emiBuf: makeBuf(mesh.emissive),
        count: mesh.vertexCount,
      };
    }

    resize() {
      const gl = this.gl;
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(320, window.innerWidth);
      const cssH = Math.max(320, window.innerHeight);
      this.width = Math.round(cssW * this.dpr);
      this.height = Math.round(cssH * this.dpr);

      this.canvas.width = this.width;
      this.canvas.height = this.height;
      this.canvas.style.width = cssW + 'px';
      this.canvas.style.height = cssH + 'px';

      // Recreate framebuffer matching canvas resolution
      if (this.fbo) gl.deleteFramebuffer(this.fbo);
      if (this.sceneTex) gl.deleteTexture(this.sceneTex);
      if (this.depthRb) gl.deleteRenderbuffer(this.depthRb);

      this.sceneTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.width, this.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      this.depthRb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, this.depthRb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, this.width, this.height);

      this.fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.sceneTex, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.depthRb);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }

    toggleDensity() {
      this.densityMode = this.densityMode === 'ultra' ? 'fine' : 'ultra';
      return this.densityMode;
    }

    beginScenePass(camPos, target, fovDeg, time) {
      const gl = this.gl;
      this.proj = Math3D.mat4Perspective((fovDeg * Math.PI) / 180, this.width / this.height, 0.08, 40.0);
      this.view = Math3D.mat4LookAt(camPos, target, [0, 1, 0]);
      this.camPos = camPos;
      this.time = time;

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
      gl.viewport(0, 0, this.width, this.height);
      gl.clearColor(0.0, 0.0, 0.0, 1.0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.BACK);

      gl.useProgram(this.sceneProg);
      gl.uniformMatrix4fv(this.sLoc.uProj, false, this.proj);
      gl.uniformMatrix4fv(this.sLoc.uView, false, this.view);
      gl.uniform3fv(this.sLoc.uCamPos, camPos);
      gl.uniform1f(this.sLoc.uTime, time);
    }

    drawMesh(gpuMesh, modelMat, opts) {
      const gl = this.gl;
      gl.useProgram(this.sceneProg);
      const o = opts || {};
      const isGlass = !!o.isGlass;
      if (isGlass) {
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        gl.disable(gl.CULL_FACE);
      } else {
        if (o.doubleSided) gl.disable(gl.CULL_FACE);
        else gl.enable(gl.CULL_FACE);
      }

      gl.uniformMatrix4fv(this.sLoc.uModel, false, modelMat);
      gl.uniform1f(this.sLoc.uIsGlass, isGlass ? 1.0 : 0.0);
      gl.uniform1f(this.sLoc.uGlassAlpha, o.glassAlpha !== undefined ? o.glassAlpha : 1.0);
      gl.uniform1f(this.sLoc.uEmissiveBoost, o.emissiveBoost !== undefined ? o.emissiveBoost : 1.0);

      gl.bindBuffer(gl.ARRAY_BUFFER, gpuMesh.posBuf);
      gl.enableVertexAttribArray(this.sLoc.aPos);
      gl.vertexAttribPointer(this.sLoc.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, gpuMesh.nrmBuf);
      gl.enableVertexAttribArray(this.sLoc.aNrm);
      gl.vertexAttribPointer(this.sLoc.aNrm, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, gpuMesh.colBuf);
      gl.enableVertexAttribArray(this.sLoc.aCol);
      gl.vertexAttribPointer(this.sLoc.aCol, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, gpuMesh.emiBuf);
      gl.enableVertexAttribArray(this.sLoc.aEmi);
      gl.vertexAttribPointer(this.sLoc.aEmi, 1, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.TRIANGLES, 0, gpuMesh.count);

      if (isGlass) {
        gl.depthMask(true);
        gl.disable(gl.BLEND);
        gl.enable(gl.CULL_FACE);
      }
    }

    drawParticles(positions, colors, sizes) {
      if (sizes.length === 0) return;
      const gl = this.gl;
      gl.useProgram(this.particleProg);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.depthMask(false);

      gl.uniformMatrix4fv(this.pLoc.uProj, false, this.proj);
      gl.uniformMatrix4fv(this.pLoc.uView, false, this.view);
      gl.uniform1f(this.pLoc.uScale, this.height * 0.45);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.pPosBuf);
      gl.bufferData(gl.ARRAY_BUFFER, positions, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(this.pLoc.aPos);
      gl.vertexAttribPointer(this.pLoc.aPos, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.pColBuf);
      gl.bufferData(gl.ARRAY_BUFFER, colors, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(this.pLoc.aCol);
      gl.vertexAttribPointer(this.pLoc.aCol, 3, gl.FLOAT, false, 0, 0);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.pSizeBuf);
      gl.bufferData(gl.ARRAY_BUFFER, sizes, gl.DYNAMIC_DRAW);
      gl.enableVertexAttribArray(this.pLoc.aSize);
      gl.vertexAttribPointer(this.pLoc.aSize, 1, gl.FLOAT, false, 0, 0);

      gl.drawArrays(gl.POINTS, 0, sizes.length);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    presentMicroAscii() {
      const gl = this.gl;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, this.width, this.height);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);

      gl.useProgram(this.asciiProg);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.sceneTex);
      gl.uniform1i(this.aLoc.uSceneTex, 0);

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, this.atlasTex);
      gl.uniform1i(this.aLoc.uAtlasTex, 1);

      const baseCellW = this.densityMode === 'ultra' ? 4.4 : 6.2;
      const baseCellH = this.densityMode === 'ultra' ? 6.0 : 8.4;

      gl.uniform2f(this.aLoc.uResolution, this.width, this.height);
      gl.uniform2f(this.aLoc.uCellSize, baseCellW * this.dpr, baseCellH * this.dpr);
      gl.uniform1f(this.aLoc.uNumGlyphs, this.numGlyphs);
      gl.uniform1f(this.aLoc.uTime, this.time);

      gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
      gl.enableVertexAttribArray(this.aLoc.aPos);
      gl.vertexAttribPointer(this.aLoc.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
  }

  global.MicroAsciiRenderer = MicroAsciiRenderer;
})(window);
