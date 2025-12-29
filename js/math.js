// math.js - column-major matrix and vector helpers tailored for CS405 Project 1

export const Vec3 = {
  create(x = 0, y = 0, z = 0) {
    return new Float32Array([x, y, z]);
  },

  clone(v) {
    return new Float32Array(v);
  },

  subtract(out, a, b) {
    out[0] = a[0] - b[0];
    out[1] = a[1] - b[1];
    out[2] = a[2] - b[2];
    return out;
  },

  add(out, a, b) {
    out[0] = a[0] + b[0];
    out[1] = a[1] + b[1];
    out[2] = a[2] + b[2];
    return out;
  },

  scale(out, v, s) {
    out[0] = v[0] * s;
    out[1] = v[1] * s;
    out[2] = v[2] * s;
    return out;
  },

  cross(out, a, b) {
    const ax = a[0], ay = a[1], az = a[2];
    const bx = b[0], by = b[1], bz = b[2];
    out[0] = ay * bz - az * by;
    out[1] = az * bx - ax * bz;
    out[2] = ax * by - ay * bx;
    return out;
  },

  dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  },

  length(v) {
    return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
  },

  normalize(out, v) {
    const len = Vec3.length(v);
    if (len < 1e-6) {
      out[0] = 0;
      out[1] = 0;
      out[2] = 0;
      return out;
    }
    const inv = 1 / len;
    out[0] = v[0] * inv;
    out[1] = v[1] * inv;
    out[2] = v[2] * inv;
    return out;
  },

  toArray(v) {
    return [v[0], v[1], v[2]];
  }
};

export const Mat4 = {
  create() {
    const out = new Float32Array(16);
    out[0] = 1; out[5] = 1; out[10] = 1; out[15] = 1;
    return out;
  },

  identity(out) {
    out[0] = 1; out[1] = 0; out[2] = 0; out[3] = 0;
    out[4] = 0; out[5] = 1; out[6] = 0; out[7] = 0;
    out[8] = 0; out[9] = 0; out[10] = 1; out[11] = 0;
    out[12] = 0; out[13] = 0; out[14] = 0; out[15] = 1;
    return out;
  },

  copy(out, a) {
    out.set(a);
    return out;
  },

  multiply(out, a, b) {
    const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
    const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
    const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
    const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

    let b0 = b[0], b1 = b[1], b2 = b[2], b3 = b[3];
    out[0] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;

    b0 = b[4]; b1 = b[5]; b2 = b[6]; b3 = b[7];
    out[4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[5] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[6] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[7] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;

    b0 = b[8]; b1 = b[9]; b2 = b[10]; b3 = b[11];
    out[8] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
    out[9] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
    out[10] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
    out[11] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;

    b0 = b[12]; b1 = b[13]; b2 = b[14]; b3 = b[15];
  out[12] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
  out[13] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
  out[14] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
  out[15] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
    return out;
  },

  fromTranslation(out, v) {
    Mat4.identity(out);
    out[12] = v[0];
    out[13] = v[1];
    out[14] = v[2];
    return out;
  },

  fromScaling(out, v) {
    Mat4.identity(out);
    out[0] = v[0];
    out[5] = v[1];
    out[10] = v[2];
    return out;
  },

  fromXRotation(out, rad) {
    Mat4.identity(out);
    const s = Math.sin(rad);
    const c = Math.cos(rad);
    out[5] = c;
    out[6] = s;
    out[9] = -s;
    out[10] = c;
    return out;
  },

  fromYRotation(out, rad) {
    Mat4.identity(out);
    const s = Math.sin(rad);
    const c = Math.cos(rad);
    out[0] = c;
    out[2] = -s;
    out[8] = s;
    out[10] = c;
    return out;
  },

  fromZRotation(out, rad) {
    Mat4.identity(out);
    const s = Math.sin(rad);
    const c = Math.cos(rad);
    out[0] = c;
    out[1] = s;
    out[4] = -s;
    out[5] = c;
    return out;
  },

  lookAt(out, eye, target, up) {
    const z = Vec3.create();
    const x = Vec3.create();
    const y = Vec3.create();
    const teye = Vec3.clone(eye);
    const ttarget = Vec3.clone(target);
    const tup = Vec3.clone(up);

    Vec3.subtract(z, teye, ttarget);
    Vec3.normalize(z, z);

    Vec3.cross(x, tup, z);
    Vec3.normalize(x, x);

    Vec3.cross(y, z, x);

    out[0] = x[0]; out[1] = y[0]; out[2] = z[0]; out[3] = 0;
    out[4] = x[1]; out[5] = y[1]; out[6] = z[1]; out[7] = 0;
    out[8] = x[2]; out[9] = y[2]; out[10] = z[2]; out[11] = 0;
    out[12] = -Vec3.dot(x, teye);
    out[13] = -Vec3.dot(y, teye);
    out[14] = -Vec3.dot(z, teye);
    out[15] = 1;
    return out;
  },

  ortho(out, left, right, bottom, top, near, far) {
    Mat4.identity(out);
    const lr = 1 / (left - right);
    const bt = 1 / (bottom - top);
    const nf = 1 / (near - far);
    out[0] = -2 * lr;
    out[5] = -2 * bt;
    out[10] = 2 * nf;
    out[12] = (left + right) * lr;
    out[13] = (top + bottom) * bt;
    out[14] = (far + near) * nf;
    return out;
  },

  perspective(out, fovRadians, aspect, near, far) {
    const f = 1 / Math.tan(fovRadians / 2);
    Mat4.identity(out);
    out[0] = f / aspect;
    out[5] = f;
    out[10] = (far + near) / (near - far);
    out[11] = -1;
    out[14] = (2 * far * near) / (near - far);
    out[15] = 0;
    return out;
  },

  transformPoint(out, mat, point) {
    const x = point[0], y = point[1], z = point[2];
    const w = mat[3] * x + mat[7] * y + mat[11] * z + mat[15];
    out[0] = mat[0] * x + mat[4] * y + mat[8] * z + mat[12];
    out[1] = mat[1] * x + mat[5] * y + mat[9] * z + mat[13];
    out[2] = mat[2] * x + mat[6] * y + mat[10] * z + mat[14];
    out[3] = w;
    return out;
  },

  format(mat) {
    let s = "";
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const value = mat[col * 4 + row];
        s += value.toFixed(2).padStart(8, " ");
      }
      s += "\n";
    }
    return s;
  }
};

export function projectToScreen(point, modelMatrix, viewMatrix, projectionMatrix, viewportWidth, viewportHeight) {
  const temp = new Float32Array(4);
  const cameraTemp = new Float32Array(4);
  const mv = new Float32Array(16);
  const mvp = new Float32Array(16);

  Mat4.multiply(mv, viewMatrix, modelMatrix);
  Mat4.multiply(mvp, projectionMatrix, mv);

  Mat4.transformPoint(cameraTemp, mv, point);
  Mat4.transformPoint(temp, mvp, point);

  const w = temp[3] === 0 ? 1e-6 : temp[3];
  const ndcX = temp[0] / w;
  const ndcY = temp[1] / w;
  const ndcZ = temp[2] / w;

  const screenX = (ndcX * 0.5 + 0.5) * viewportWidth;
  const screenY = (1 - (ndcY * 0.5 + 0.5)) * viewportHeight;

  return {
    camera: [cameraTemp[0], cameraTemp[1], cameraTemp[2]],
    clip: [temp[0], temp[1], temp[2], temp[3]],
    ndc: [ndcX, ndcY, ndcZ],
    screen: [screenX, screenY]
  };
}
