// ui.js - DOM wiring for CS405 Project 1 dashboard

export function setupTransformControls(state, callbacks) {
  const slider = (id, valueId, keyPath, options = {}) => {
    const element = document.getElementById(id);
    const valueElement = document.getElementById(valueId);
    const { format = (v) => v.toFixed(1), parse = parseFloat } = options;

    const [group, key] = keyPath;

    const update = () => {
      const value = parse(element.value);
      state[group][key] = value;
      valueElement.textContent = format(value);
      callbacks.onChange();
    };

    element.addEventListener('input', update);
    update();
  };

  slider('translateX', 'translateXVal', ['translate', 'x']);
  slider('translateY', 'translateYVal', ['translate', 'y']);
  slider('translateZ', 'translateZVal', ['translate', 'z']);

  slider('rotateX', 'rotateXVal', ['rotate', 'x'], { format: (v) => v.toFixed(0), parse: parseFloat });
  slider('rotateY', 'rotateYVal', ['rotate', 'y'], { format: (v) => v.toFixed(0), parse: parseFloat });
  slider('rotateZ', 'rotateZVal', ['rotate', 'z'], { format: (v) => v.toFixed(0), parse: parseFloat });

  slider('scaleX', 'scaleXVal', ['scale', 'x']);
  slider('scaleY', 'scaleYVal', ['scale', 'y']);
  slider('scaleZ', 'scaleZVal', ['scale', 'z']);

  document.querySelectorAll('input[name="transformOrder"]').forEach((radio) => {
    radio.addEventListener('change', (e) => {
      state.transformOrder = e.target.value;
      callbacks.onChange();
    });
  });
}

export function setupCameraControls(state, callbacks) {
  const radiusSlider = document.getElementById('cameraRadius');
  const radiusVal = document.getElementById('cameraRadiusVal');
  const thetaSlider = document.getElementById('cameraTheta');
  const thetaVal = document.getElementById('cameraThetaVal');
  const phiSlider = document.getElementById('cameraPhi');
  const phiVal = document.getElementById('cameraPhiVal');
  const projectionSelect = document.getElementById('projectionMode');
  const fovSlider = document.getElementById('fovSlider');
  const fovVal = document.getElementById('fovVal');
  const orthoSlider = document.getElementById('orthoSizeSlider');
  const orthoVal = document.getElementById('orthoSizeVal');
  const viewSpaceSelect = document.getElementById('viewSpaceMode');

  const updateRadius = () => {
    const value = parseFloat(radiusSlider.value);
    state.radius = value;
    radiusVal.textContent = value.toFixed(1);
    callbacks.onCameraChange();
  };

  const updateTheta = () => {
    const value = parseFloat(thetaSlider.value);
    state.theta = value;
    thetaVal.textContent = (value * (180 / Math.PI)).toFixed(0) + '°';
    callbacks.onCameraChange();
  };

  const updatePhi = () => {
    const value = parseFloat(phiSlider.value);
    state.phi = value;
    phiVal.textContent = (value * (180 / Math.PI)).toFixed(0) + '°';
    callbacks.onCameraChange();
  };

  const updateProjectionUI = () => {
    if (projectionSelect.value === 'perspective') {
      fovSlider.parentElement.classList.remove('hidden');
      orthoSlider.parentElement.classList.add('hidden');
    } else {
      fovSlider.parentElement.classList.add('hidden');
      orthoSlider.parentElement.classList.remove('hidden');
    }
  };

  radiusSlider.addEventListener('input', updateRadius);
  thetaSlider.addEventListener('input', updateTheta);
  phiSlider.addEventListener('input', updatePhi);

  projectionSelect.addEventListener('change', () => {
    state.projection = projectionSelect.value;
    updateProjectionUI();
    callbacks.onCameraChange();
  });

  fovSlider.addEventListener('input', () => {
    const value = parseFloat(fovSlider.value);
    state.fov = value;
    fovVal.textContent = value.toFixed(0) + '°';
    callbacks.onCameraChange();
  });

  orthoSlider.addEventListener('input', () => {
    const value = parseFloat(orthoSlider.value);
    state.orthoSize = value;
    orthoVal.textContent = value.toFixed(1);
    callbacks.onCameraChange();
  });

  viewSpaceSelect.addEventListener('change', () => {
    state.viewSpace = viewSpaceSelect.value;
    callbacks.onChange();
  });

  updateProjectionUI();
  updateRadius();
  updateTheta();
  updatePhi();
  fovVal.textContent = parseFloat(fovSlider.value).toFixed(0) + '°';
  orthoVal.textContent = parseFloat(orthoSlider.value).toFixed(1);
  state.viewSpace = viewSpaceSelect.value;
}

export function setupBezierControls(state, callbacks) {
  const toggle = document.getElementById('bezierToggle');
  const speedSlider = document.getElementById('bezierSpeed');
  const speedVal = document.getElementById('bezierSpeedVal');
  const controlInputs = document.querySelectorAll('[data-bezier-point]');

  toggle.addEventListener('click', () => {
    state.animate = !state.animate;
    toggle.textContent = state.animate ? 'Pause Animation' : 'Start Animation';
    callbacks.onBezierToggle(state.animate);
  });

  const updateSpeed = () => {
    const value = parseFloat(speedSlider.value);
    state.speed = value;
    speedVal.textContent = value.toFixed(2);
    callbacks.onBezierChange();
  };

  speedSlider.addEventListener('input', updateSpeed);
  updateSpeed();

  controlInputs.forEach((input) => {
    input.addEventListener('input', () => {
      const idx = parseInt(input.dataset.bezierPoint, 10);
      const axis = input.dataset.axis;
      state.controlPoints[idx][axis] = parseFloat(input.value);
      callbacks.onBezierChange();
    });
  });

  toggle.textContent = state.animate ? 'Pause Animation' : 'Start Animation';
}

export function setupResetButtons(callbacks) {
  document.getElementById('resetTransforms').addEventListener('click', callbacks.onResetTransforms);
  document.getElementById('resetCamera').addEventListener('click', callbacks.onResetCamera);
}

export function setupOrbitInteractions(canvas, callbacks) {
  let pointerDown = false;
  let lastX = 0;
  let lastY = 0;

  canvas.addEventListener('pointerdown', (event) => {
    pointerDown = true;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!pointerDown) return;
    const deltaX = event.clientX - lastX;
    const deltaY = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    callbacks.onOrbit(deltaX, deltaY);
  });

  canvas.addEventListener('pointerup', (event) => {
    pointerDown = false;
    canvas.releasePointerCapture(event.pointerId);
  });

  canvas.addEventListener('wheel', (event) => {
    event.preventDefault();
    callbacks.onZoom(event.deltaY);
  }, { passive: false });
}
