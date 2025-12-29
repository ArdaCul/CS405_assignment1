// camera.js - simple orbit camera utilities for CS405 Project 1

import { Mat4, Vec3 } from './math.js';

export class OrbitCamera {
  constructor({ radius = 6, minRadius = 2, maxRadius = 20, theta = Math.PI / 4, phi = Math.PI / 4 } = {}) {
    this.radius = radius;
    this.minRadius = minRadius;
    this.maxRadius = maxRadius;
    this.theta = theta; // azimuth around Y axis
    this.phi = phi; // elevation from Y axis
    this.target = Vec3.create(0, 0, 0);
    this.up = Vec3.create(0, 1, 0);

    // projection defaults
    this.fovDeg = 60;
    this.orthoSize = 3;
    this.near = 0.1;
    this.far = 50;
    this.mode = 'perspective';
  }

  setTarget(target) {
    this.target.set(target);
  }

  setAngles(theta, phi) {
    this.theta = theta;
    this.phi = Math.min(Math.max(phi, 0.1), Math.PI - 0.1); // avoid gimbal lock
  }

  adjustAngles(deltaTheta, deltaPhi) {
    this.theta += deltaTheta;
    this.phi += deltaPhi;
    this.phi = Math.min(Math.max(this.phi, 0.1), Math.PI - 0.1);
  }

  adjustRadius(delta) {
    this.radius = Math.min(Math.max(this.radius + delta, this.minRadius), this.maxRadius);
  }

  setMode(mode) {
    this.mode = mode;
  }

  setPerspective({ fovDeg, near, far }) {
    if (fovDeg !== undefined) this.fovDeg = fovDeg;
    if (near !== undefined) this.near = near;
    if (far !== undefined) this.far = far;
  }

  setOrthographic({ size, near, far }) {
    if (size !== undefined) this.orthoSize = size;
    if (near !== undefined) this.near = near;
    if (far !== undefined) this.far = far;
  }

  getPosition(out = Vec3.create()) {
    const x = this.radius * Math.sin(this.phi) * Math.cos(this.theta);
    const y = this.radius * Math.cos(this.phi);
    const z = this.radius * Math.sin(this.phi) * Math.sin(this.theta);
    out[0] = this.target[0] + x;
    out[1] = this.target[1] + y;
    out[2] = this.target[2] + z;
    return out;
  }

  getViewMatrix(out = Mat4.create()) {
    const eye = this.getPosition();
    return Mat4.lookAt(out, eye, this.target, this.up);
  }

  getProjectionMatrix(aspect, out = Mat4.create()) {
    if (this.mode === 'perspective') {
      return Mat4.perspective(out, (this.fovDeg * Math.PI) / 180, aspect, this.near, this.far);
    }
    const half = this.orthoSize;
    return Mat4.ortho(out, -half * aspect, half * aspect, -half, half, this.near, this.far);
  }

  getBasis() {
    const eye = this.getPosition();
    const forward = Vec3.create();
    const right = Vec3.create();
    const up = Vec3.create();

    Vec3.subtract(forward, this.target, eye);
    Vec3.normalize(forward, forward);

    Vec3.cross(right, forward, this.up);
    Vec3.normalize(right, right);

    Vec3.cross(up, right, forward);

    return { eye: Vec3.toArray(eye), forward: Vec3.toArray(forward), right: Vec3.toArray(right), up: Vec3.toArray(up) };
  }

  computeFrustumCorners(aspect) {
    const eye = this.getPosition();
    const basis = this.getBasis();
    const forward = Vec3.create(...basis.forward);
    const up = Vec3.create(...basis.up);
    const right = Vec3.create(...basis.right);

    if (this.mode === 'perspective') {
      const nearCenter = Vec3.create();
      const farCenter = Vec3.create();

      Vec3.add(nearCenter, eye, Vec3.scale(Vec3.create(), forward, this.near));
      Vec3.add(farCenter, eye, Vec3.scale(Vec3.create(), forward, this.far));

      const nearHeight = Math.tan((this.fovDeg * Math.PI) / 360) * this.near * 2;
      const nearWidth = nearHeight * aspect;
      const farHeight = Math.tan((this.fovDeg * Math.PI) / 360) * this.far * 2;
      const farWidth = farHeight * aspect;

      const corners = [];
      const temp = Vec3.create();

      const addCorner = (center, width, height, signX, signY) => {
        Vec3.scale(temp, right, (signX * width) / 2);
        const corner = Vec3.clone(center);
        Vec3.add(corner, corner, temp);
        Vec3.scale(temp, up, (signY * height) / 2);
        Vec3.add(corner, corner, temp);
        corners.push(Vec3.toArray(corner));
      };

      addCorner(nearCenter, nearWidth, nearHeight, -1, -1);
      addCorner(nearCenter, nearWidth, nearHeight, 1, -1);
      addCorner(nearCenter, nearWidth, nearHeight, 1, 1);
      addCorner(nearCenter, nearWidth, nearHeight, -1, 1);
      addCorner(farCenter, farWidth, farHeight, -1, -1);
      addCorner(farCenter, farWidth, farHeight, 1, -1);
      addCorner(farCenter, farWidth, farHeight, 1, 1);
      addCorner(farCenter, farWidth, farHeight, -1, 1);

      return corners;
    }

    // Orthographic frustum is a box aligned with camera axes
    const halfHeight = this.orthoSize;
    const halfWidth = halfHeight * aspect;

    const nearCenter = Vec3.add(Vec3.create(), eye, Vec3.scale(Vec3.create(), forward, this.near));
    const farCenter = Vec3.add(Vec3.create(), eye, Vec3.scale(Vec3.create(), forward, this.far));

    const corners = [];
    const addCorner = (center, width, height, signX, signY) => {
      const corner = Vec3.clone(center);
      Vec3.add(corner, corner, Vec3.scale(Vec3.create(), right, signX * width));
      Vec3.add(corner, corner, Vec3.scale(Vec3.create(), up, signY * height));
      corners.push(Vec3.toArray(corner));
    };

    addCorner(nearCenter, halfWidth, halfHeight, -1, -1);
    addCorner(nearCenter, halfWidth, halfHeight, 1, -1);
    addCorner(nearCenter, halfWidth, halfHeight, 1, 1);
    addCorner(nearCenter, halfWidth, halfHeight, -1, 1);
    addCorner(farCenter, halfWidth, halfHeight, -1, -1);
    addCorner(farCenter, halfWidth, halfHeight, 1, -1);
    addCorner(farCenter, halfWidth, halfHeight, 1, 1);
    addCorner(farCenter, halfWidth, halfHeight, -1, 1);

    return corners;
  }
}
