// main.js - integrates math, camera, renderer, UI, and animation for CS405 Project 1

import { Mat4, Vec3 } from './math.js';
import { OrbitCamera } from './camera.js';
import { CubicBezier3D } from './bezier.js';
import { Renderer } from './renderer.js';
import {
  setupTransformControls,
  setupCameraControls,
  setupBezierControls,
  setupResetButtons,
  setupOrbitInteractions
} from './ui.js';

const canvas = document.getElementById('glCanvas');
const screenCanvas = document.getElementById('screenCanvas');
const modelMatrixOut = document.getElementById('modelMatrixOut');
const viewMatrixOut = document.getElementById('viewMatrixOut');
const projectionMatrixOut = document.getElementById('projectionMatrixOut');
const spaceTable = document.getElementById('spaceData');

const renderer = new Renderer(canvas, screenCanvas);
const camera = new OrbitCamera({ radius: 6, theta: Math.PI / 4, phi: Math.PI / 3 });

const transformState = {
  translate: { x: 0, y: 0, z: 0 },
  rotate: { x: 0, y: 0, z: 0 },
  scale: { x: 1, y: 1, z: 1 },
  transformOrder: 'TRS'
};

const cameraState = {
  radius: 6,
  theta: Math.PI / 4,
  phi: Math.PI / 3,
  projection: 'perspective',
  fov: 60,
  orthoSize: 3,
  viewSpace: 'world'
};

const bezierState = {
  animate: false,
  speed: 0.2,
  t: 0,
  controlPoints: [
    { x: -1.5, y: 0.0, z: 0.0 },
    { x: -0.5, y: 1.2, z: 0.8 },
    { x: 0.5, y: 1.2, z: -0.8 },
    { x: 1.5, y: 0.0, z: 0.0 }
  ]
};

const bezierCurve = new CubicBezier3D(
  [bezierState.controlPoints[0].x, bezierState.controlPoints[0].y, bezierState.controlPoints[0].z],
  [bezierState.controlPoints[1].x, bezierState.controlPoints[1].y, bezierState.controlPoints[1].z],
  [bezierState.controlPoints[2].x, bezierState.controlPoints[2].y, bezierState.controlPoints[2].z],
  [bezierState.controlPoints[3].x, bezierState.controlPoints[3].y, bezierState.controlPoints[3].z]
);

let needsRender = true;
let bezierDirty = true;
let previousTime = 0;

function requestRender() {
  needsRender = true;
}

function syncCameraWithState() {
  camera.radius = cameraState.radius;
  camera.theta = cameraState.theta;
  camera.phi = cameraState.phi;
  camera.setMode(cameraState.projection);
  camera.setPerspective({ fovDeg: cameraState.fov, near: 0.1, far: 50 });
  camera.setOrthographic({ size: cameraState.orthoSize, near: 0.1, far: 50 });
  renderer.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
}

function updateBezierFromState() {
  for (let i = 0; i < 4; i++) {
    const cp = bezierState.controlPoints[i];
    bezierCurve.setControlPoint(i, [cp.x, cp.y, cp.z]);
  }
  const samples = bezierCurve.sample(80);
  const controlPolygon = bezierCurve.controlPolygon();
  renderer.updateBezierGeometry(samples, controlPolygon);
  bezierDirty = false;
}

function buildModelMatrix() {
  const translationMatrix = Mat4.fromTranslation(Mat4.create(), [
    transformState.translate.x,
    transformState.translate.y,
    transformState.translate.z
  ]);

  const scaleMatrix = Mat4.fromScaling(Mat4.create(), [
    transformState.scale.x,
    transformState.scale.y,
    transformState.scale.z
  ]);

  const xRotation = Mat4.fromXRotation(Mat4.create(), transformState.rotate.x * Math.PI / 180);
  const yRotation = Mat4.fromYRotation(Mat4.create(), transformState.rotate.y * Math.PI / 180);
  const zRotation = Mat4.fromZRotation(Mat4.create(), transformState.rotate.z * Math.PI / 180);

  const rotationMatrix = Mat4.create();
  Mat4.multiply(rotationMatrix, yRotation, xRotation);
  Mat4.multiply(rotationMatrix, zRotation, rotationMatrix);

  const model = Mat4.create();
  if (transformState.transformOrder === 'TRS') {
    const temp = Mat4.multiply(Mat4.create(), translationMatrix, rotationMatrix);
    Mat4.multiply(model, temp, scaleMatrix);
  } else {
    const temp = Mat4.multiply(Mat4.create(), rotationMatrix, translationMatrix);
    Mat4.multiply(model, temp, scaleMatrix);
  }
  return model;
}

function buildFollowerMatrix(point, tangent) {
  const translation = Mat4.fromTranslation(Mat4.create(), point);
  const scale = Mat4.fromScaling(Mat4.create(), [0.25, 0.25, 0.25]);

  const forward = Vec3.normalize(Vec3.create(), tangent);
  const worldUp = Vec3.create(0, 1, 0);
  let right = Vec3.cross(Vec3.create(), forward, worldUp);
  if (Vec3.length(right) < 0.001) {
    right = Vec3.cross(Vec3.create(), forward, Vec3.create(1, 0, 0));
  }
  Vec3.normalize(right, right);
  const up = Vec3.cross(Vec3.create(), right, forward);

  const orientation = Mat4.identity(Mat4.create());
  orientation[0] = right[0];
  orientation[1] = right[1];
  orientation[2] = right[2];
  orientation[4] = up[0];
  orientation[5] = up[1];
  orientation[6] = up[2];
  orientation[8] = -forward[0];
  orientation[9] = -forward[1];
  orientation[10] = -forward[2];

  const temp = Mat4.multiply(Mat4.create(), translation, orientation);
  const followerMatrix = Mat4.multiply(Mat4.create(), temp, scale);
  return followerMatrix;
}

function updateMatrixReadout(model, view, projection) {
  modelMatrixOut.textContent = Mat4.format(model);
  viewMatrixOut.textContent = Mat4.format(view);
  projectionMatrixOut.textContent = Mat4.format(projection);
}

function updateSpaceTable(samples, selectedSpace) {
  if (!spaceTable) return;
  const rows = samples
    .map((sample, idx) => {
      const camera = sample.camera.map((v) => v.toFixed(2)).join(', ');
      const clip = sample.clip.map((v) => v.toFixed(2)).join(', ');
      const ndc = sample.ndc.map((v) => v.toFixed(2)).join(', ');
      const screen = sample.screen.map((v) => v.toFixed(0)).join(', ');
      const cameraClass = selectedSpace === 'camera' ? 'active-space' : '';
      const clipClass = selectedSpace === 'clip' ? 'active-space' : '';
      const ndcClass = selectedSpace === 'clip' || selectedSpace === 'ndc' ? 'active-space' : '';
      const screenClass = selectedSpace === 'screen' ? 'active-space' : '';
      return `<tr>
        <td>v${idx}</td>
        <td class="${cameraClass}">${camera}</td>
        <td class="${clipClass}">${clip}</td>
        <td class="${ndcClass}">${ndc}</td>
        <td class="${screenClass}">${screen}</td>
      </tr>`;
    })
    .join('');
  spaceTable.querySelector('tbody').innerHTML = rows;
}

function updateCameraVisuals(aspect) {
  renderer.updateCameraVisuals(camera, aspect);
}

function resetTransforms() {
  Object.assign(transformState.translate, { x: 0, y: 0, z: 0 });
  Object.assign(transformState.rotate, { x: 0, y: 0, z: 0 });
  Object.assign(transformState.scale, { x: 1, y: 1, z: 1 });
  transformState.transformOrder = 'TRS';

  Object.entries({
    translateX: 0,
    translateY: 0,
    translateZ: 0,
    rotateX: 0,
    rotateY: 0,
    rotateZ: 0,
    scaleX: 1,
    scaleY: 1,
    scaleZ: 1
  }).forEach(([id, value]) => {
    const element = document.getElementById(id);
    element.value = value;
    element.dispatchEvent(new Event('input'));
  });
  document.querySelector('input[name="transformOrder"][value="TRS"]').checked = true;
  requestRender();
}

function resetCamera() {
  cameraState.radius = 6;
  cameraState.theta = Math.PI / 4;
  cameraState.phi = Math.PI / 3;
  cameraState.projection = 'perspective';
  cameraState.fov = 60;
  cameraState.orthoSize = 3;

  document.getElementById('cameraRadius').value = cameraState.radius;
  document.getElementById('cameraRadius').dispatchEvent(new Event('input'));
  document.getElementById('cameraTheta').value = cameraState.theta;
  document.getElementById('cameraTheta').dispatchEvent(new Event('input'));
  document.getElementById('cameraPhi').value = cameraState.phi;
  document.getElementById('cameraPhi').dispatchEvent(new Event('input'));
  document.getElementById('projectionMode').value = cameraState.projection;
  document.getElementById('projectionMode').dispatchEvent(new Event('change'));
  document.getElementById('fovSlider').value = cameraState.fov;
  document.getElementById('fovSlider').dispatchEvent(new Event('input'));
  document.getElementById('orthoSizeSlider').value = cameraState.orthoSize;
  document.getElementById('orthoSizeSlider').dispatchEvent(new Event('input'));

  syncCameraWithState();
  requestRender();
}

function updateBezierInputs() {
  bezierState.controlPoints.forEach((point, idx) => {
    ['x', 'y', 'z'].forEach((axis) => {
      const input = document.querySelector(`[data-bezier-point="${idx}"][data-axis="${axis}"]`);
      input.value = point[axis];
    });
  });
}

function initUI() {
  setupTransformControls(transformState, {
    onChange: requestRender
  });

  setupCameraControls(cameraState, {
    onCameraChange: () => {
      syncCameraWithState();
      requestRender();
    },
    onChange: requestRender
  });

  setupBezierControls(bezierState, {
    onBezierToggle: (active) => {
      bezierState.animate = active;
      requestRender();
    },
    onBezierChange: () => {
      bezierDirty = true;
      requestRender();
    }
  });

  setupResetButtons({
    onResetTransforms: resetTransforms,
    onResetCamera: resetCamera
  });

  setupOrbitInteractions(canvas, {
    onOrbit: (dx, dy) => {
      cameraState.theta += dx * 0.01;
      cameraState.phi -= dy * 0.01;
      cameraState.phi = Math.min(Math.max(cameraState.phi, 0.2), Math.PI - 0.2);
      document.getElementById('cameraTheta').value = cameraState.theta;
      document.getElementById('cameraTheta').dispatchEvent(new Event('input'));
      document.getElementById('cameraPhi').value = cameraState.phi;
      document.getElementById('cameraPhi').dispatchEvent(new Event('input'));
    },
    onZoom: (delta) => {
      cameraState.radius += delta * 0.01;
      cameraState.radius = Math.min(Math.max(cameraState.radius, 2), 20);
      document.getElementById('cameraRadius').value = cameraState.radius;
      document.getElementById('cameraRadius').dispatchEvent(new Event('input'));
    }
  });

  updateBezierInputs();
  updateBezierFromState();
  syncCameraWithState();
}

function renderFrame(timestamp) {
  const deltaSeconds = (timestamp - previousTime) / 1000;
  previousTime = timestamp;

  if (bezierState.animate) {
    bezierState.t = (bezierState.t + bezierState.speed * deltaSeconds) % 1;
    needsRender = true;
  }

  if (needsRender) {
    const aspect = canvas.width / canvas.height;
    const baseModelMatrix = buildModelMatrix();
    const baseViewMatrix = camera.getViewMatrix();
    const baseProjectionMatrix = camera.getProjectionMatrix(aspect);

    const pointOnCurve = bezierCurve.getPoint(bezierState.t);
    const tangent = bezierCurve.getTangent(bezierState.t);
    const followerMatrixWorld = buildFollowerMatrix(pointOnCurve, tangent);

    updateCameraVisuals(aspect);
    if (bezierDirty) {
      updateBezierFromState();
    }

    let renderModelMatrix = baseModelMatrix;
    let renderFollowerMatrix = followerMatrixWorld;
    let renderViewMatrix = baseViewMatrix;
    let renderProjectionMatrix = baseProjectionMatrix;
    let showCameraHelpers = cameraState.viewSpace === 'world';

    if (cameraState.viewSpace === 'camera') {
      renderModelMatrix = Mat4.multiply(Mat4.create(), baseViewMatrix, baseModelMatrix);
      renderFollowerMatrix = Mat4.multiply(Mat4.create(), baseViewMatrix, followerMatrixWorld);
      renderViewMatrix = Mat4.identity(Mat4.create());
      showCameraHelpers = false;
    } else if (cameraState.viewSpace === 'clip' || cameraState.viewSpace === 'screen') {
      const vmModel = Mat4.multiply(Mat4.create(), baseViewMatrix, baseModelMatrix);
      const vmFollower = Mat4.multiply(Mat4.create(), baseViewMatrix, followerMatrixWorld);
      renderModelMatrix = Mat4.multiply(Mat4.create(), baseProjectionMatrix, vmModel);
      renderFollowerMatrix = Mat4.multiply(Mat4.create(), baseProjectionMatrix, vmFollower);
      renderViewMatrix = Mat4.identity(Mat4.create());
      renderProjectionMatrix = Mat4.identity(Mat4.create());
      showCameraHelpers = false;
    }

    updateMatrixReadout(renderModelMatrix, renderViewMatrix, renderProjectionMatrix);

    const spaceSamples = renderer.computeSpaceSamples(renderModelMatrix, renderViewMatrix, renderProjectionMatrix);
    updateSpaceTable(spaceSamples, cameraState.viewSpace);

    const screenPoints = spaceSamples.map((sample) => sample.screen);

    renderer.drawScene({
      modelMatrix: renderModelMatrix,
      viewMatrix: renderViewMatrix,
      projectionMatrix: renderProjectionMatrix,
      followerMatrix: renderFollowerMatrix,
      screenPoints,
      showCameraHelpers
    });

    needsRender = false;
  }

  requestAnimationFrame(renderFrame);
}

initUI();
requestRender();
requestAnimationFrame(renderFrame);
