// bezier.js - cubic Bézier utilities for CS405 Project 1

import { Vec3 } from './math.js';

export class CubicBezier3D {
  constructor(p0, p1, p2, p3) {
    this.points = [
      Vec3.create(...p0),
      Vec3.create(...p1),
      Vec3.create(...p2),
      Vec3.create(...p3)
    ];
  }

  setControlPoint(index, value) {
    if (index < 0 || index > 3) {
      throw new Error('Control point index out of range');
    }
    this.points[index].set(value);
  }

  getControlPoint(index) {
    return this.points[index];
  }

  getPoint(t) {
    const u = 1 - t;
    const tt = t * t;
    const uu = u * u;
    const uuu = uu * u;
    const ttt = tt * t;

    const p = Vec3.create();
    const temp = Vec3.create();

    Vec3.scale(p, this.points[0], uuu);

    Vec3.scale(temp, this.points[1], 3 * uu * t);
    Vec3.add(p, p, temp);

    Vec3.scale(temp, this.points[2], 3 * u * tt);
    Vec3.add(p, p, temp);

    Vec3.scale(temp, this.points[3], ttt);
    Vec3.add(p, p, temp);

    return p;
  }

  getTangent(t) {
    const u = 1 - t;

    const p = Vec3.create();
    const temp = Vec3.create();

    // derivative of cubic Bézier
    Vec3.scale(p, Vec3.create(
      this.points[1][0] - this.points[0][0],
      this.points[1][1] - this.points[0][1],
      this.points[1][2] - this.points[0][2]
    ), 3 * u * u);

    Vec3.scale(temp, Vec3.create(
      this.points[2][0] - this.points[1][0],
      this.points[2][1] - this.points[1][1],
      this.points[2][2] - this.points[1][2]
    ), 6 * u * t);
    Vec3.add(p, p, temp);

    Vec3.scale(temp, Vec3.create(
      this.points[3][0] - this.points[2][0],
      this.points[3][1] - this.points[2][1],
      this.points[3][2] - this.points[2][2]
    ), 3 * t * t);
    Vec3.add(p, p, temp);

    return p;
  }

  sample(count = 50) {
    const result = [];
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      result.push(Array.from(this.getPoint(t)));
    }
    return result;
  }

  controlPolygon() {
    return this.points.map(Vec3.toArray);
  }
}
