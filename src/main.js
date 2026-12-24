import { initLiveInsightCard } from './insightCard.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import './style.css';

import { buildRoundaboutDiorama } from './sceneBuilder.js';
import { computeRoundaboutSweep } from './sweepMath.js';
import { VEHICLE_SPECS, formatLength, formatSignedLength } from './units.js';
import { ShowcaseRecorder } from './recorder.js';

const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
const isMobileViewport = () => window.innerWidth <= 780;

// =========================================================================
// 1. STATE & PRESETS
// =========================================================================
const PRESETS = {
  standard: { icdFt: 148, laneWidthFt: 20, apronWidthFt: 14, vehicleKey: 'SU30' },
  apron:    { icdFt: 128, laneWidthFt: 16, apronWidthFt: 14, vehicleKey: 'WB67' },
  strike:   { icdFt: 94,  laneWidthFt: 14, apronWidthFt: 5,  vehicleKey: 'WB67' },
};

const state = {
  ...PRESETS.standard,
  showSweep: true,
  autoDrive: true,
  showApronHighlight: true,
  exitNorth: false,
  unitSystem: 'us',
};

// =========================================================================
// 2. RENDERER, SCENE & ORTHOGRAPHIC ISOMETRIC CAMERA
// =========================================================================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.03;
renderer.outputColorSpace = THREE.SRGBColorSpace;
container.appendChild(renderer.domElement);

const BASE_FRUSTUM = 56;
function getEffectiveFrustum(aspect) {
  return aspect < 1 ? BASE_FRUSTUM / Math.max(0.6, aspect) : BASE_FRUSTUM;
}

const initAspect = window.innerWidth / window.innerHeight;
const initFrustum = getEffectiveFrustum(initAspect);
const camera = new THREE.OrthographicCamera(
  (-initFrustum * initAspect) / 2,
  (initFrustum * initAspect) / 2,
  initFrustum / 2,
  -initFrustum / 2,
  0.1,
  300
);
camera.position.set(42, 42, 44);

function updateFrustum(aspect) {
  const f = getEffectiveFrustum(aspect);
  camera.left = (-f * aspect) / 2;
  camera.right = (f * aspect) / 2;
  camera.top = f / 2;
  camera.bottom = -f / 2;
  camera.updateProjectionMatrix();
}

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.maxPolarAngle = Math.PI / 2.08;
controls.minPolarAngle = 0.08;
controls.minZoom = 0.65;
controls.maxZoom = 2.6;
controls.target.set(5.0, 0.0, 0.0);
controls.update();

const elLoadingScreen = document.getElementById('loading-screen');
const elLoadingSub = document.getElementById('loading-sub');
if (elLoadingSub) elLoadingSub.textContent = 'Building coastal roundabout…';

const diorama = buildRoundaboutDiorama(scene, { isMobile: isCoarsePointer });
diorama.update(state, computeRoundaboutSweep(state), 0);
renderer.shadowMap.needsUpdate = true;

if (elLoadingSub) elLoadingSub.textContent = 'Compiling shaders…';
renderer.compile(scene, camera);

// =========================================================================
// 3. DOM BINDINGS & FREE-ORBIT CAMERA VIEWS
// =========================================================================
const elStatusPill = document.getElementById('status-pill');
const elStatusText = document.getElementById('status-text');
const elMetricVeh = document.getElementById('metric-veh');
const elMetricIcd = document.getElementById('metric-icd');
const elMetricOff = document.getElementById('metric-off');
const elMetricSweep = document.getElementById('metric-sweep');
const elMetricMargin = document.getElementById('metric-margin');
const elAdvisory = document.getElementById('panel-advisory');

const ctrlIcd = document.getElementById('ctrl-icd');
const ctrlLane = document.getElementById('ctrl-lane');
const ctrlApron = document.getElementById('ctrl-apron');
const ctrlVeh = document.getElementById('ctrl-veh');

const valIcd = document.getElementById('val-icd');
const valLane = document.getElementById('val-lane');
const valApron = document.getElementById('val-apron');
const valVeh = document.getElementById('val-veh');

const chkSweep = document.getElementById('chk-sweep');
const chkDrive = document.getElementById('chk-drive');
const chkApronHl = document.getElementById('chk-apron-hl');
const chkTurn = document.getElementById('chk-turn');

const presetBtns = Array.from(document.querySelectorAll('.preset-btn'));
const camBtns = Array.from(document.querySelectorAll('.cam-btn'));
const unitBtns = Array.from(document.querySelectorAll('.unit-toggle button'));
const controlPanel = document.getElementById('control-panel');
const btnPanelToggle = document.getElementById('btn-panel-toggle');

if (isMobileViewport()) {
  controlPanel.classList.add('is-collapsed');
  btnPanelToggle.setAttribute('aria-expanded', 'false');
}
btnPanelToggle.addEventListener('click', () => {
  const collapsed = controlPanel.classList.toggle('is-collapsed');
  btnPanelToggle.setAttribute('aria-expanded', String(!collapsed));
});

const CAM_VIEWS = {
  overview: { pos: new THREE.Vector3(42, 42, 44), target: new THREE.Vector3(5.0, 0.0, 0.0), zoom: 1.0 },
  plan:     { pos: new THREE.Vector3(4.0, 68, 4.0), target: new THREE.Vector3(4.0, 0.0, 0.0), zoom: 1.25 },
  apron:    { pos: new THREE.Vector3(24, 16, 24), target: new THREE.Vector3(2.0, 0.2, 0.0), zoom: 1.55 },
};
let camTransition = null;
controls.addEventListener('start', () => { camTransition = null; });
camBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const view = CAM_VIEWS[btn.dataset.cam];
    if (!view) return;
    camBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    camTransition = view;
  });
});

function syncReadouts() {
  valIcd.textContent = formatLength(state.icdFt, state.unitSystem, 0);
  valLane.textContent = formatLength(state.laneWidthFt, state.unitSystem, 0);
  valApron.textContent = formatLength(state.apronWidthFt, state.unitSystem, 0);
  valVeh.textContent = (VEHICLE_SPECS[state.vehicleKey] || VEHICLE_SPECS.WB67).label;
  elMetricVeh.textContent = valVeh.textContent;
  elMetricIcd.textContent = formatLength(state.icdFt, state.unitSystem, 0);
}

function clearPresets() { presetBtns.forEach((b) => b.classList.remove('is-active')); }
function applyPreset(name) {
  const p = PRESETS[name];
  if (!p) return;
  Object.assign(state, p);
  ctrlIcd.value = String(state.icdFt);
  ctrlLane.value = String(state.laneWidthFt);
  ctrlApron.value = String(state.apronWidthFt);
  ctrlVeh.value = state.vehicleKey;
  presetBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.preset === name));
  renderer.shadowMap.needsUpdate = true;
  syncReadouts();
}

presetBtns.forEach((b) => b.addEventListener('click', () => applyPreset(b.dataset.preset)));
ctrlIcd.addEventListener('input', () => { state.icdFt = Number(ctrlIcd.value); renderer.shadowMap.needsUpdate = true; clearPresets(); syncReadouts(); });
ctrlLane.addEventListener('input', () => { state.laneWidthFt = Number(ctrlLane.value); clearPresets(); syncReadouts(); });
ctrlApron.addEventListener('input', () => { state.apronWidthFt = Number(ctrlApron.value); renderer.shadowMap.needsUpdate = true; clearPresets(); syncReadouts(); });
ctrlVeh.addEventListener('change', () => { state.vehicleKey = ctrlVeh.value; clearPresets(); syncReadouts(); });

chkSweep.addEventListener('change', () => (state.showSweep = chkSweep.checked));
chkDrive.addEventListener('change', () => (state.autoDrive = chkDrive.checked));
chkApronHl.addEventListener('change', () => (state.showApronHighlight = chkApronHl.checked));
chkTurn.addEventListener('change', () => (state.exitNorth = chkTurn.checked));

unitBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    state.unitSystem = btn.dataset.unit;
    unitBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    syncReadouts();
  });
});

syncReadouts();

// =========================================================================
// 4. FPS PILL & DISCREET VIDEO RECORDER
// =========================================================================
const fpsPill = document.getElementById('fps-pill');
const fpsDot = document.getElementById('fps-dot');
const fpsText = document.getElementById('fps-text');
fpsPill.addEventListener('click', () => fpsPill.classList.toggle('is-minimized'));

const recordModal = document.getElementById('record-modal');
const recordBanner = document.getElementById('record-banner');
const recordStatusText = document.getElementById('record-status-text');
const mobileRecHint = document.getElementById('mobile-rec-hint');
const btnFooterRec = document.getElementById('btn-footer-rec');
const btnRecordClose = document.getElementById('btn-record-close');
const btnRecordCancel = document.getElementById('btn-record-cancel');
const btnRecordStart = document.getElementById('btn-record-start');
const btnRecordStop = document.getElementById('btn-record-stop');
const aspectBtns = Array.from(document.querySelectorAll('.aspect-btn'));
const resBtns = Array.from(document.querySelectorAll('.res-btn'));
const lblAspect1x1 = document.getElementById('lbl-aspect-1x1');
const lblAspect16x9 = document.getElementById('lbl-aspect-16x9');

let selectedAspect = '1:1';
let selectedRes = '1080p';
if (isCoarsePointer) mobileRecHint.hidden = false;

const recorder = new ShowcaseRecorder({
  renderer,
  onProgress(p) {
    recordStatusText.textContent = `Recording ${selectedAspect} ${selectedRes.toUpperCase()} orbit… ${Math.round(p * 100)}%`;
  },
  onComplete() { recordBanner.hidden = true; },
  onError(msg) { recordBanner.hidden = true; elAdvisory.textContent = msg; },
});

function syncAspectLabels() {
  const c1 = recorder.getPresetConfig('1:1', selectedRes);
  const c16 = recorder.getPresetConfig('16:9', selectedRes);
  lblAspect1x1.textContent = `${c1.w} × ${c1.h}`;
  lblAspect16x9.textContent = `${c16.w} × ${c16.h}`;
}
syncAspectLabels();

function openRecordModal() {
  if (recorder.recording) {
    recorder.stop({ camera, controls, updateFrustum });
    recordBanner.hidden = true;
    return;
  }
  recordModal.hidden = false;
}
function closeRecordModal() { recordModal.hidden = true; }

aspectBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedAspect = btn.dataset.aspect;
    aspectBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
  });
});
resBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    selectedRes = btn.dataset.res;
    resBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    syncAspectLabels();
  });
});

btnFooterRec?.addEventListener('click', openRecordModal);
btnRecordClose.addEventListener('click', closeRecordModal);
btnRecordCancel.addEventListener('click', closeRecordModal);
recordModal.addEventListener('click', (ev) => { if (ev.target === recordModal) closeRecordModal(); });
btnRecordStart.addEventListener('click', () => {
  closeRecordModal();
  recordBanner.hidden = false;
  recordStatusText.textContent = `Recording ${selectedAspect} ${selectedRes.toUpperCase()} orbit… 0%`;
  recorder.start({ aspectMode: selectedAspect, resMode: selectedRes, camera, controls, updateFrustum });
});
btnRecordStop.addEventListener('click', () => {
  recorder.stop({ camera, controls, updateFrustum });
  recordBanner.hidden = true;
});

window.addEventListener('keydown', (ev) => {
  if (ev.key === 'r' || ev.key === 'R') {
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    openRecordModal();
  } else if (ev.key === 'Escape' && !recordModal.hidden) {
    closeRecordModal();
  }
});

window.addEventListener('resize', () => {
  if (recorder.recording) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  renderer.setSize(w, h);
  updateFrustum(w / h);
  if (!isMobileViewport() && controlPanel.classList.contains('is-collapsed')) {
    controlPanel.classList.remove('is-collapsed');
    btnPanelToggle.setAttribute('aria-expanded', 'true');
  }
});

// =========================================================================
// 5. MAIN LOOP
// =========================================================================
let lastHudTick = 0;
let fpsFrames = 0;
let fpsSampleStart = performance.now();
let warmupFrames = 0;
let latestTelemetry = {
  vehLabel: 'WB-67',
  marginToIslandFt: 4.0,
  isCurbStrike: false,
  isTight: false,
};

function animate(nowMs) {
  requestAnimationFrame(animate);
  const timeSec = nowMs * 0.001;

  fpsFrames++;
  const fpsElapsed = nowMs - fpsSampleStart;
  if (fpsElapsed >= 500) {
    const fps = Math.round((fpsFrames * 1000) / fpsElapsed);
    fpsFrames = 0;
    fpsSampleStart = nowMs;
    fpsText.textContent = `${fps} FPS`;
    fpsDot.classList.toggle('is-warn', fps >= 30 && fps < 50);
    fpsDot.classList.toggle('is-low', fps < 30);
  }

  const sweep = computeRoundaboutSweep(state);
  diorama.update(state, sweep, timeSec);

  latestTelemetry.vehLabel = sweep.veh.label;
  latestTelemetry.marginToIslandFt = sweep.marginToIslandFt;
  latestTelemetry.isCurbStrike = sweep.isCurbStrike;
  latestTelemetry.isTight = sweep.isTight;

  if (nowMs - lastHudTick > 90) {
    lastHudTick = nowMs;
    elMetricOff.textContent = formatLength(sweep.offTrackingFt, state.unitSystem, 1);
    elMetricSweep.textContent = formatLength(sweep.sweptWidthFt, state.unitSystem, 1);
    elMetricMargin.textContent = formatSignedLength(sweep.marginToIslandFt, state.unitSystem, 1);

    elStatusPill.classList.remove('is-clear', 'is-caution', 'is-danger');
    if (sweep.isCurbStrike) {
      elStatusPill.classList.add('is-danger');
      elStatusText.textContent = 'Island Curb Strike';
      elAdvisory.textContent = `${sweep.veh.label} rear wheels off-track ${formatLength(Math.abs(sweep.marginToIslandFt), state.unitSystem)} onto the raised central island. Increase ICD or apron width.`;
    } else if (sweep.isTight) {
      elStatusPill.classList.add('is-caution');
      elStatusText.textContent = 'Mountable Apron Used';
      elAdvisory.textContent = `${sweep.veh.label} mounts the terracotta truck apron with ${formatLength(sweep.marginToIslandFt, state.unitSystem)} remaining to the raised central island.`;
    } else {
      elStatusPill.classList.add('is-clear');
      elStatusText.textContent = 'Clear in Lane';
      elAdvisory.textContent = `${sweep.veh.label} circulates cleanly inside the asphalt lane (${formatLength(sweep.sweptWidthFt, state.unitSystem)} swept envelope). Try "WB-67 Apron" or "Curb Strike".`;
    }
  }

  if (recorder.recording) {
    recorder.tick({ camera, controls, scene, state, telemetry: latestTelemetry, updateFrustum });
  } else {
    if (camTransition) {
      camera.position.lerp(camTransition.pos, 0.12);
      controls.target.lerp(camTransition.target, 0.12);
      camera.zoom = THREE.MathUtils.lerp(camera.zoom, camTransition.zoom, 0.12);
      camera.updateProjectionMatrix();
      if (camera.position.distanceTo(camTransition.pos) < 0.12 && Math.abs(camera.zoom - camTransition.zoom) < 0.02) {
        camTransition = null;
      }
    }
    controls.update();
    renderer.render(scene, camera);
  }

  if (warmupFrames < 3) {
    warmupFrames++;
    if (warmupFrames === 2 && elLoadingScreen) elLoadingScreen.classList.add('is-hidden');
  }
}

requestAnimationFrame(animate);

initLiveInsightCard();
