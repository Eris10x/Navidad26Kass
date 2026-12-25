/* WebGL 3D Matrix Math & Solid Watertight Triangle-Mesh Builders */
(function (global) {
  'use strict';

  const PI = Math.PI;
  const TWO_PI = Math.PI * 2;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function easeInOutCubic(t) {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function norm3(x, y, z) {
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  }

  // Column-major 4x4 matrix utilities
  function mat4Identity() {
    const m = new Float32Array(16);
    m[0] = m[5] = m[10] = m[15] = 1;
    return m;
  }

  function mat4Perspective(fovRad, aspect, near, far) {
    const f = 1 / Math.tan(fovRad * 0.5);
    const nf = 1 / (near - far);
    const m = new Float32Array(16);
    m[0] = f / aspect;
    m[5] = f;
    m[10] = (far + near) * nf;
    m[11] = -1;
    m[14] = 2 * far * near * nf;
    return m;
  }

  function mat4LookAt(eye, target, up) {
    const zx = eye[0] - target[0];
    const zy = eye[1] - target[1];
    const zz = eye[2] - target[2];
    const zLen = Math.hypot(zx, zy, zz) || 1;
    const z0 = zx / zLen, z1 = zy / zLen, z2 = zz / zLen;

    let xx = up[1] * z2 - up[2] * z1;
    let xy = up[2] * z0 - up[0] * z2;
    let xz = up[0] * z1 - up[1] * z0;
    const xLen = Math.hypot(xx, xy, xz) || 1;
    xx /= xLen; xy /= xLen; xz /= xLen;

    const yx = z1 * xz - z2 * xy;
    const yy = z2 * xx - z0 * xz;
    const yz = z0 * xy - z1 * xx;

    const m = new Float32Array(16);
    m[0] = xx; m[1] = yx; m[2] = z0; m[3] = 0;
    m[4] = xy; m[5] = yy; m[6] = z1; m[7] = 0;
    m[8] = xz; m[9] = yz; m[10] = z2; m[11] = 0;
    m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    m[14] = -(z0 * eye[0] + z1 * eye[1] + z2 * eye[2]);
    m[15] = 1;
    return m;
  }

  function mat4Mul(a, b) {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      const b0 = b[c * 4], b1 = b[c * 4 + 1], b2 = b[c * 4 + 2], b3 = b[c * 4 + 3];
      out[c * 4] = a[0] * b0 + a[4] * b1 + a[8] * b2 + a[12] * b3;
      out[c * 4 + 1] = a[1] * b0 + a[5] * b1 + a[9] * b2 + a[13] * b3;
      out[c * 4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
      out[c * 4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
    }
    return out;
  }

  function mat4TRS(tx, ty, tz, rx, ry, rz, sx, sy, sz) {
    const cx = Math.cos(rx), srx = Math.sin(rx);
    const cy = Math.cos(ry), sry = Math.sin(ry);
    const cz = Math.cos(rz), srz = Math.sin(rz);

    // Order: T * Ry * Rx * Rz * S
    const r00 = cy * cz + sry * srx * srz;
    const r01 = -cy * srz + sry * srx * cz;
    const r02 = sry * cx;
    const r10 = cx * srz;
    const r11 = cx * cz;
    const r12 = -srx;
    const r20 = -sry * cz + cy * srx * srz;
    const r21 = sry * srz + cy * srx * cz;
    const r22 = cy * cx;

    const m = new Float32Array(16);
    m[0] = r00 * sx; m[1] = r10 * sx; m[2] = r20 * sx; m[3] = 0;
    m[4] = r01 * sy; m[5] = r11 * sy; m[6] = r21 * sy; m[7] = 0;
    m[8] = r02 * sz; m[9] = r12 * sz; m[10] = r22 * sz; m[11] = 0;
    m[12] = tx; m[13] = ty; m[14] = tz; m[15] = 1;
    return m;
  }

  // Vertex color helper: converts [0..255] or [0..1] array to [0..1]
  function c01(col) {
    if (col[0] > 1.001 || col[1] > 1.001 || col[2] > 1.001) {
      return [col[0] / 255, col[1] / 255, col[2] / 255];
    }
    return [col[0], col[1], col[2]];
  }

  // Triangle-mesh builder (positions, normals, colors, emissive)
  class MeshBuilder {
    constructor() {
      this.pos = [];
      this.nrm = [];
      this.col = [];
      this.emi = [];
    }

    pushTri(p0, n0, p1, n1, p2, n2, color, emissive) {
      const c = c01(color);
      const e = emissive || 0;
      this.pos.push(p0[0], p0[1], p0[2], p1[0], p1[1], p1[2], p2[0], p2[1], p2[2]);
      this.nrm.push(n0[0], n0[1], n0[2], n1[0], n1[1], n1[2], n2[0], n2[1], n2[2]);
      this.col.push(c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2]);
      this.emi.push(e, e, e);
    }

    pushQuad(p0, n0, p1, n1, p2, n2, p3, n3, color, emissive) {
      this.pushTri(p0, n0, p1, n1, p2, n2, color, emissive);
      this.pushTri(p0, n0, p2, n2, p3, n3, color, emissive);
    }

    addSphere(cx, cy, cz, rx, ry, rz, segU, segV, colorFn, opts) {
      const o = opts || {};
      const em = o.emissive || 0;
      const vMin = o.vMin !== undefined ? o.vMin : 0;
      const vMax = o.vMax !== undefined ? o.vMax : PI;
      const uMin = o.uMin !== undefined ? o.uMin : 0;
      const uMax = o.uMax !== undefined ? o.uMax : TWO_PI;

      const pt = (u, v) => {
        const sv = Math.sin(v);
        const cv = Math.cos(v);
        const cu = Math.cos(u);
        const su = Math.sin(u);
        const ux = sv * cu;
        const uy = cv;
        const uz = sv * su;
        const n = norm3(ux / rx, uy / ry, uz / rz);
        return {
          p: [cx + ux * rx, cy + uy * ry, cz + uz * rz],
          n,
          u: ux,
          v: uy,
          w: uz,
        };
      };

      for (let iv = 0; iv < segV; iv++) {
        const v0 = lerp(vMin, vMax, iv / segV);
        const v1 = lerp(vMin, vMax, (iv + 1) / segV);
        for (let iu = 0; iu < segU; iu++) {
          const u0 = lerp(uMin, uMax, iu / segU);
          const u1 = lerp(uMin, uMax, (iu + 1) / segU);
          const a = pt(u0, v0);
          const b = pt(u1, v0);
          const c = pt(u1, v1);
          const d = pt(u0, v1);
          const mx = (a.u + c.u) * 0.5;
          const my = (a.v + c.v) * 0.5;
          const mz = (a.w + c.w) * 0.5;
          const col = typeof colorFn === 'function' ? colorFn(mx, my, mz) : colorFn;
          if (!col) continue;
          const e = typeof em === 'function' ? em(mx, my, mz) : em;
          this.pushQuad(a.p, a.n, d.p, d.n, c.p, c.n, b.p, b.n, col, e);
        }
      }
    }

    addBox(cx, cy, cz, sx, sy, sz, colorFn, opts) {
      const o = opts || {};
      const em = o.emissive || 0;
      const hx = sx * 0.5, hy = sy * 0.5, hz = sz * 0.5;
      const faces = [
        { n: [0, 0, 1], p: [[-hx, -hy, hz], [hx, -hy, hz], [hx, hy, hz], [-hx, hy, hz]] },   // front
        { n: [0, 0, -1], p: [[hx, -hy, -hz], [-hx, -hy, -hz], [-hx, hy, -hz], [hx, hy, -hz]] }, // back
        { n: [1, 0, 0], p: [[hx, -hy, hz], [hx, -hy, -hz], [hx, hy, -hz], [hx, hy, hz]] },     // right
        { n: [-1, 0, 0], p: [[-hx, -hy, -hz], [-hx, -hy, hz], [-hx, hy, hz], [-hx, hy, -hz]] }, // left
        { n: [0, 1, 0], p: [[-hx, hy, hz], [hx, hy, hz], [hx, hy, -hz], [-hx, hy, -hz]] },     // top
        { n: [0, -1, 0], p: [[-hx, -hy, -hz], [hx, -hy, -hz], [hx, -hy, hz], [-hx, -hy, hz]] }, // bottom
      ];
      for (let f = 0; f < 6; f++) {
        if (o.skipBottom && f === 5) continue;
        const face = faces[f];
        const col = typeof colorFn === 'function' ? colorFn(f) : colorFn;
        if (!col) continue;
        const e = typeof em === 'function' ? em(f) : em;
        const t = (v) => [cx + v[0], cy + v[1], cz + v[2]];
        this.pushQuad(t(face.p[0]), face.n, t(face.p[1]), face.n, t(face.p[2]), face.n, t(face.p[3]), face.n, col, e);
      }
    }

    addCylinder(p0, p1, r0, r1, seg, colorFn, opts) {
      const o = opts || {};
      const em = o.emissive || 0;
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1], dz = p1[2] - p0[2];
      const len = Math.hypot(dx, dy, dz);
      if (len < 1e-6) return;
      const t = [dx / len, dy / len, dz / len];
      const ref = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
      const u = norm3(
        t[1] * ref[2] - t[2] * ref[1],
        t[2] * ref[0] - t[0] * ref[2],
        t[0] * ref[1] - t[1] * ref[0]
      );
      const v = [
        t[1] * u[2] - t[2] * u[1],
        t[2] * u[0] - t[0] * u[2],
        t[0] * u[1] - t[1] * u[0],
      ];

      const ringPt = (base, r, a) => {
        const ca = Math.cos(a), sa = Math.sin(a);
        const nx = u[0] * ca + v[0] * sa;
        const ny = u[1] * ca + v[1] * sa;
        const nz = u[2] * ca + v[2] * sa;
        return {
          p: [base[0] + nx * r, base[1] + ny * r, base[2] + nz * r],
          n: [nx, ny, nz],
        };
      };

      for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * TWO_PI;
        const a1 = ((i + 1) / seg) * TWO_PI;
        const q0 = ringPt(p0, r0, a0);
        const q1 = ringPt(p0, r0, a1);
        const q2 = ringPt(p1, r1, a1);
        const q3 = ringPt(p1, r1, a0);
        const col = typeof colorFn === 'function' ? colorFn(0.5, (a0 + a1) * 0.5) : colorFn;
        const e = typeof em === 'function' ? em(0.5, (a0 + a1) * 0.5) : em;
        if (col) this.pushQuad(q0.p, q0.n, q1.p, q1.n, q2.p, q2.n, q3.p, q3.n, col, e);

        if (o.capStart && r0 > 0.001) {
          const capCol = typeof colorFn === 'function' ? colorFn(0, a0) : colorFn;
          this.pushTri(p0, [-t[0], -t[1], -t[2]], q1.p, [-t[0], -t[1], -t[2]], q0.p, [-t[0], -t[1], -t[2]], capCol, e);
        }
        if (o.capEnd && r1 > 0.001) {
          const capCol = typeof colorFn === 'function' ? colorFn(1, a0) : colorFn;
          this.pushTri(p1, t, q3.p, t, q2.p, t, capCol, e);
        }
      }
    }

    addRevolve(cx, cy, cz, profile, seg, colorFn, opts) {
      const o = opts || {};
      const em = o.emissive || 0;
      const waveAmp = o.waveAmp || 0;
      const waveFreq = o.waveFreq || 0;

      for (let k = 0; k < profile.length - 1; k++) {
        const [r0, y0] = profile[k];
        const [r1, y1] = profile[k + 1];
        const dr = r1 - r0;
        const dy = y1 - y0;
        const l = Math.hypot(dr, dy) || 1;
        const nr = dy / l;
        const ny = -dr / l;

        for (let i = 0; i < seg; i++) {
          const a0 = (i / seg) * TWO_PI;
          const a1 = ((i + 1) / seg) * TWO_PI;
          const w0 = waveAmp ? Math.sin(a0 * waveFreq + k) * waveAmp : 0;
          const w1 = waveAmp ? Math.sin(a1 * waveFreq + k) * waveAmp : 0;
          const rr0 = Math.max(0, r0 + w0 * (r0 > 0.05 ? 1 : 0));
          const rr0b = Math.max(0, r0 + w1 * (r0 > 0.05 ? 1 : 0));
          const rr1 = Math.max(0, r1 + w0 * (r1 > 0.05 ? 1 : 0));
          const rr1b = Math.max(0, r1 + w1 * (r1 > 0.05 ? 1 : 0));

          const c0 = Math.cos(a0), s0 = Math.sin(a0);
          const c1 = Math.cos(a1), s1 = Math.sin(a1);

          const p0 = [cx + rr0 * c0, cy + y0, cz + rr0 * s0];
          const p1 = [cx + rr0b * c1, cy + y0, cz + rr0b * s1];
          const p2 = [cx + rr1b * c1, cy + y1, cz + rr1b * s1];
          const p3 = [cx + rr1 * c0, cy + y1, cz + rr1 * s0];

          const n0 = norm3(nr * c0, ny, nr * s0);
          const n1 = norm3(nr * c1, ny, nr * s1);
          const col = typeof colorFn === 'function' ? colorFn(k, (a0 + a1) * 0.5, (y0 + y1) * 0.5) : colorFn;
          if (!col) continue;
          const e = typeof em === 'function' ? em(k, (a0 + a1) * 0.5) : em;
          this.pushQuad(p0, n0, p3, n0, p2, n1, p1, n1, col, e);
        }
      }
    }

    addTorus(cx, cy, cz, R, r, segU, segV, colorFn, opts) {
      const o = opts || {};
      const em = o.emissive || 0;
      const pt = (u, v) => {
        const cu = Math.cos(u), su = Math.sin(u);
        const cv = Math.cos(v), sv = Math.sin(v);
        const rr = R + r * cv;
        return {
          p: [cx + rr * cu, cy + r * sv, cz + rr * su],
          n: [cv * cu, sv, cv * su],
        };
      };
      for (let i = 0; i < segU; i++) {
        const u0 = (i / segU) * TWO_PI;
        const u1 = ((i + 1) / segU) * TWO_PI;
        for (let j = 0; j < segV; j++) {
          const v0 = (j / segV) * TWO_PI;
          const v1 = ((j + 1) / segV) * TWO_PI;
          const a = pt(u0, v0), b = pt(u1, v0), c = pt(u1, v1), d = pt(u0, v1);
          const col = typeof colorFn === 'function' ? colorFn((u0 + u1) * 0.5, (v0 + v1) * 0.5) : colorFn;
          if (col) this.pushQuad(a.p, a.n, b.p, b.n, c.p, c.n, d.p, d.n, col, em);
        }
      }
    }

    addHeart(cx, cy, cz, scale, colorCore, colorRim, emissive) {
      const segU = 40;
      const rings = 7;
      const pt = (t, rho, side) => {
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
        const px = (hx / 16) * scale * rho;
        const py = ((hy + 2.2) / 16) * scale * rho;
        const pz = side * Math.sqrt(Math.max(0, 1 - rho * rho * 0.94)) * 0.42 * scale;
        const n = norm3(px * 0.75, py * 0.75, side * Math.max(0.2, 1 - rho * 0.75));
        return { p: [cx + px, cy + py, cz + pz], n };
      };
      for (const side of [1, -1]) {
        for (let l = 0; l < rings; l++) {
          const r0 = l / rings;
          const r1 = (l + 1) / rings;
          const col = r1 > 0.78 ? colorRim : colorCore;
          for (let i = 0; i < segU; i++) {
            const t0 = (i / segU) * TWO_PI;
            const t1 = ((i + 1) / segU) * TWO_PI;
            const a = pt(t0, r0, side);
            const b = pt(t1, r0, side);
            const c = pt(t1, r1, side);
            const d = pt(t0, r1, side);
            if (side > 0) {
              this.pushQuad(a.p, a.n, d.p, d.n, c.p, c.n, b.p, b.n, col, emissive);
            } else {
              this.pushQuad(a.p, a.n, b.p, b.n, c.p, c.n, d.p, d.n, col, emissive);
            }
          }
        }
      }
    }

    build() {
      return {
        positions: new Float32Array(this.pos),
        normals: new Float32Array(this.nrm),
        colors: new Float32Array(this.col),
        emissive: new Float32Array(this.emi),
        vertexCount: this.pos.length / 3,
      };
    }
  }

  global.Math3D = {
    PI,
    TWO_PI,
    clamp,
    lerp,
    smoothstep,
    easeInOutCubic,
    mulberry32,
    norm3,
    mat4Identity,
    mat4Perspective,
    mat4LookAt,
    mat4Mul,
    mat4TRS,
    MeshBuilder,
  };
})(window);
