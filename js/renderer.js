// renderer.js - WebGL scene management for CS405 Project 1

import { Mat4, Vec3, projectToScreen } from './math.js';

const VERTEX_SHADER = `
  attribute vec3 a_position;
  attribute vec4 a_color;

  uniform mat4 u_modelMatrix;
  uniform mat4 u_viewMatrix;
  uniform mat4 u_projectionMatrix;

  varying vec4 v_color;

  void main() {
    gl_Position = u_projectionMatrix * u_viewMatrix * u_modelMatrix * vec4(a_position, 1.0);
    v_color = a_color;
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec4 v_color;

  void main() {
    gl_FragColor = v_color;
  }
`;

function compileShader(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader);
    gl.deleteShader(shader);
    throw new Error(`Shader compile error: ${info}`);
  }
  return shader;
}

function createProgram(gl, vsSource, fsSource) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const info = gl.getProgramInfoLog(program);
    throw new Error(`Program link error: ${info}`);
  }
  return program;
}

export class Renderer {
  constructor(canvas, screenCanvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl');
    if (!this.gl) {
      throw new Error('Unable to initialize WebGL.');
    }

    this.screenCanvas = screenCanvas || null;
    this.screenCtx = screenCanvas ? screenCanvas.getContext('2d') : null;

    this.program = createProgram(this.gl, VERTEX_SHADER, FRAGMENT_SHADER);
    this.locations = {
      attribPosition: this.gl.getAttribLocation(this.program, 'a_position'),
      attribColor: this.gl.getAttribLocation(this.program, 'a_color'),
      uniformModel: this.gl.getUniformLocation(this.program, 'u_modelMatrix'),
      uniformView: this.gl.getUniformLocation(this.program, 'u_viewMatrix'),
      uniformProjection: this.gl.getUniformLocation(this.program, 'u_projectionMatrix')
    };

    this.buffers = {};
    this._initStaticGeometry();
    this._initDynamicGeometry();

    this.gl.enable(this.gl.DEPTH_TEST);
    this.gl.depthFunc(this.gl.LEQUAL);
    this.resize(canvas.clientWidth || canvas.width, canvas.clientHeight || canvas.height);
  }

  resize(width, height) {
    this.canvas.width = width;
    this.canvas.height = height;
    this.gl.viewport(0, 0, width, height);
    if (this.screenCanvas) {
      this.screenCanvas.width = width;
      this.screenCanvas.height = height;
    }
  }

  _initStaticGeometry() {
    this.buffers.cube = this._createCube();
    this.buffers.worldAxes = this._createAxes();
  }

  _initDynamicGeometry() {
    const gl = this.gl;

    const createDynamic = (components = 3) => {
      const position = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, position);
      gl.bufferData(gl.ARRAY_BUFFER, components * 4, gl.DYNAMIC_DRAW);
      const color = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, color);
      gl.bufferData(gl.ARRAY_BUFFER, components * 4, gl.DYNAMIC_DRAW);
      return { position, color, count: 0 };
    };

    this.buffers.cameraAxes = createDynamic();
    this.buffers.frustum = createDynamic();
    this.buffers.bezier = createDynamic();
    this.buffers.bezierPolygon = createDynamic();
  }

  _createCube() {
    const gl = this.gl;
    const positions = new Float32Array([
      // front
      -0.5, -0.5, 0.5,
       0.5, -0.5, 0.5,
       0.5,  0.5, 0.5,
      -0.5,  0.5, 0.5,
      // back
      -0.5, -0.5, -0.5,
      -0.5,  0.5, -0.5,
       0.5,  0.5, -0.5,
       0.5, -0.5, -0.5
    ]);

    const colors = new Float32Array([
      1, 0, 0, 1,
      0, 1, 0, 1,
      0, 0, 1, 1,
      1, 1, 0, 1,
      1, 0, 1, 1,
      1, 1, 1, 1,
      0, 1, 1, 1,
      0, 0, 0, 1
    ]);

    const indices = new Uint16Array([
      0, 1, 2, 0, 2, 3,
      4, 5, 6, 4, 6, 7,
      3, 2, 6, 3, 6, 5,
      0, 4, 7, 0, 7, 1,
      1, 7, 6, 1, 6, 2,
      0, 3, 5, 0, 5, 4
    ]);

    const position = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, position);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    const color = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, color);
    gl.bufferData(gl.ARRAY_BUFFER, colors, gl.STATIC_DRAW);

    const index = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    return {
      position,
      color,
      index,
      vertexCount: indices.length,
      positions: positions // stash for projection calculations
    };
  }

  _createAxes() {
    const gl = this.gl;
    const positions = new Float32Array([
      0, 0, 0, 1.5, 0, 0, // X axis
      0, 0, 0, 0, 1.5, 0, // Y axis
      0, 0, 0, 0, 0, 1.5  // Z axis
    ]);

    const colors = new Float32Array([
      1, 0, 0, 1, 1, 0, 0, 1,
      0, 1, 0, 1, 0, 1, 0, 1,
      0, 0, 1, 1, 0, 0, 1, 1
    ]);

    const position = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, position);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    const color = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, color);
    gl.bufferData(gl.ARRAY_BUFFER, colors, gl.STATIC_DRAW);

    return {
      position,
      color,
      count: positions.length / 3
    };
  }

  updateCameraVisuals(camera, aspect) {
    const gl = this.gl;
    const scale = 1.0;
    const basis = camera.getBasis();
    const eye = basis.eye;

    const axesVertices = new Float32Array([
      eye[0], eye[1], eye[2], eye[0] + basis.right[0] * scale, eye[1] + basis.right[1] * scale, eye[2] + basis.right[2] * scale,
      eye[0], eye[1], eye[2], eye[0] + basis.up[0] * scale, eye[1] + basis.up[1] * scale, eye[2] + basis.up[2] * scale,
      eye[0], eye[1], eye[2], eye[0] + basis.forward[0] * scale, eye[1] + basis.forward[1] * scale, eye[2] + basis.forward[2] * scale
    ]);

    const axesColors = new Float32Array([
      1, 0, 0, 1, 1, 0, 0, 1,
      0, 1, 0, 1, 0, 1, 0, 1,
      0, 0, 1, 1, 0, 0, 1, 1
    ]);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.cameraAxes.position);
    gl.bufferData(gl.ARRAY_BUFFER, axesVertices, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.cameraAxes.color);
    gl.bufferData(gl.ARRAY_BUFFER, axesColors, gl.DYNAMIC_DRAW);
    this.buffers.cameraAxes.count = axesVertices.length / 3;

    const corners = camera.computeFrustumCorners(aspect);
    const lineIndices = [
      0, 1, 1, 2, 2, 3, 3, 0, // near
      4, 5, 5, 6, 6, 7, 7, 4, // far
      0, 4, 1, 5, 2, 6, 3, 7  // connections
    ];

    const frustumVertices = new Float32Array(lineIndices.length * 3);
    for (let i = 0; i < lineIndices.length; i++) {
      const idx = lineIndices[i];
      const corner = corners[idx];
      frustumVertices[i * 3 + 0] = corner[0];
      frustumVertices[i * 3 + 1] = corner[1];
      frustumVertices[i * 3 + 2] = corner[2];
    }

    const frustumColors = new Float32Array(lineIndices.length * 4);
    for (let i = 0; i < lineIndices.length; i++) {
      frustumColors[i * 4 + 0] = 0.6;
      frustumColors[i * 4 + 1] = 0.2;
      frustumColors[i * 4 + 2] = 1.0;
      frustumColors[i * 4 + 3] = 1.0;
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.frustum.position);
    gl.bufferData(gl.ARRAY_BUFFER, frustumVertices, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.frustum.color);
    gl.bufferData(gl.ARRAY_BUFFER, frustumColors, gl.DYNAMIC_DRAW);
    this.buffers.frustum.count = frustumVertices.length / 3;
  }

  updateBezierGeometry(samples, controlPolygon) {
    const gl = this.gl;

    const curveVertices = new Float32Array(samples.length * 3);
    for (let i = 0; i < samples.length; i++) {
      curveVertices[i * 3 + 0] = samples[i][0];
      curveVertices[i * 3 + 1] = samples[i][1];
      curveVertices[i * 3 + 2] = samples[i][2];
    }
    const curveColors = new Float32Array(samples.length * 4).fill(0);
    for (let i = 0; i < samples.length; i++) {
      curveColors[i * 4 + 0] = 1.0;
      curveColors[i * 4 + 1] = 0.5;
      curveColors[i * 4 + 2] = 0.0;
      curveColors[i * 4 + 3] = 1.0;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.bezier.position);
    gl.bufferData(gl.ARRAY_BUFFER, curveVertices, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.bezier.color);
    gl.bufferData(gl.ARRAY_BUFFER, curveColors, gl.DYNAMIC_DRAW);
    this.buffers.bezier.count = samples.length;

    const polygonVertices = new Float32Array((controlPolygon.length) * 3);
    for (let i = 0; i < controlPolygon.length; i++) {
      polygonVertices[i * 3 + 0] = controlPolygon[i][0];
      polygonVertices[i * 3 + 1] = controlPolygon[i][1];
      polygonVertices[i * 3 + 2] = controlPolygon[i][2];
    }
    const polygonColors = new Float32Array(controlPolygon.length * 4).fill(0);
    for (let i = 0; i < controlPolygon.length; i++) {
      polygonColors[i * 4 + 0] = 0.5;
      polygonColors[i * 4 + 1] = 0.5;
      polygonColors[i * 4 + 2] = 0.5;
      polygonColors[i * 4 + 3] = 1.0;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.bezierPolygon.position);
    gl.bufferData(gl.ARRAY_BUFFER, polygonVertices, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffers.bezierPolygon.color);
    gl.bufferData(gl.ARRAY_BUFFER, polygonColors, gl.DYNAMIC_DRAW);
    this.buffers.bezierPolygon.count = controlPolygon.length;
  }

  clearScreenOverlay(points) {
    if (!this.screenCtx) return;
    const ctx = this.screenCtx;
    const { width, height } = this.screenCanvas;
    ctx.clearRect(0, 0, width, height);
    if (!points || points.length === 0) return;

    ctx.fillStyle = 'rgba(30, 30, 30, 0.35)';
    ctx.fillRect(0, 0, width, height);

    ctx.font = '12px Inter, sans-serif';
    ctx.fillStyle = '#ffbf00';
    points.forEach((p, idx) => {
      ctx.beginPath();
      ctx.arc(p[0], p[1], 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillText(`v${idx}`, p[0] + 6, p[1] - 4);
    });
  }

  _bindArrayBuffer(buffer, attribLocation, numComponents) {
    const gl = this.gl;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.vertexAttribPointer(attribLocation, numComponents, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(attribLocation);
  }

  drawScene({
    modelMatrix,
    viewMatrix,
    projectionMatrix,
    followerMatrix = null,
    showCameraHelpers = true,
    screenPoints = null
  }) {
    const gl = this.gl;

    gl.clearColor(0.02, 0.02, 0.03, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(this.program);

    gl.uniformMatrix4fv(this.locations.uniformView, false, viewMatrix);
    gl.uniformMatrix4fv(this.locations.uniformProjection, false, projectionMatrix);

    // world axes
    this._bindArrayBuffer(this.buffers.worldAxes.position, this.locations.attribPosition, 3);
    this._bindArrayBuffer(this.buffers.worldAxes.color, this.locations.attribColor, 4);
    gl.uniformMatrix4fv(this.locations.uniformModel, false, Mat4.identity(Mat4.create()));
    gl.drawArrays(gl.LINES, 0, this.buffers.worldAxes.count);

    if (showCameraHelpers) {
      if (this.buffers.cameraAxes.count > 0) {
        this._bindArrayBuffer(this.buffers.cameraAxes.position, this.locations.attribPosition, 3);
        this._bindArrayBuffer(this.buffers.cameraAxes.color, this.locations.attribColor, 4);
        gl.uniformMatrix4fv(this.locations.uniformModel, false, Mat4.identity(Mat4.create()));
        gl.drawArrays(gl.LINES, 0, this.buffers.cameraAxes.count);
      }
      if (this.buffers.frustum.count > 0) {
        this._bindArrayBuffer(this.buffers.frustum.position, this.locations.attribPosition, 3);
        this._bindArrayBuffer(this.buffers.frustum.color, this.locations.attribColor, 4);
        gl.uniformMatrix4fv(this.locations.uniformModel, false, Mat4.identity(Mat4.create()));
        gl.drawArrays(gl.LINES, 0, this.buffers.frustum.count);
      }
    }

    if (this.buffers.bezier.count > 1) {
      this._bindArrayBuffer(this.buffers.bezier.position, this.locations.attribPosition, 3);
      this._bindArrayBuffer(this.buffers.bezier.color, this.locations.attribColor, 4);
      gl.uniformMatrix4fv(this.locations.uniformModel, false, Mat4.identity(Mat4.create()));
      gl.drawArrays(gl.LINE_STRIP, 0, this.buffers.bezier.count);
    }

    if (this.buffers.bezierPolygon.count > 1) {
      this._bindArrayBuffer(this.buffers.bezierPolygon.position, this.locations.attribPosition, 3);
      this._bindArrayBuffer(this.buffers.bezierPolygon.color, this.locations.attribColor, 4);
      gl.uniformMatrix4fv(this.locations.uniformModel, false, Mat4.identity(Mat4.create()));
      gl.drawArrays(gl.LINE_STRIP, 0, this.buffers.bezierPolygon.count);
    }

    // main cube
    this._bindArrayBuffer(this.buffers.cube.position, this.locations.attribPosition, 3);
    this._bindArrayBuffer(this.buffers.cube.color, this.locations.attribColor, 4);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buffers.cube.index);
    gl.uniformMatrix4fv(this.locations.uniformModel, false, modelMatrix);
    gl.drawElements(gl.TRIANGLES, this.buffers.cube.vertexCount, gl.UNSIGNED_SHORT, 0);

    if (followerMatrix) {
      gl.uniformMatrix4fv(this.locations.uniformModel, false, followerMatrix);
      gl.drawElements(gl.TRIANGLES, this.buffers.cube.vertexCount, gl.UNSIGNED_SHORT, 0);
    }

    if (this.screenCtx) {
      this.clearScreenOverlay(screenPoints);
    }
  }

  computeSpaceSamples(modelMatrix, viewMatrix, projectionMatrix) {
    const vertices = this.buffers.cube.positions;
    const results = [];
    for (let i = 0; i < vertices.length; i += 3) {
      const point = [vertices[i], vertices[i + 1], vertices[i + 2]];
      const info = projectToScreen(point, modelMatrix, viewMatrix, projectionMatrix, this.canvas.width, this.canvas.height);
      results.push(info);
    }
    return results;
  }
}
