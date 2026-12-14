import * as THREE from 'three';

const BASE_PRESETS = {
  CAM_TITLE: {
    position: [1.8, 1.6, 2.2],
    lookAt: [0, 0.95, 0]
  },
  CAM_CHARACTER_CLIENT: {
    position: [0, 1.46, 0.72],
    lookAt: [0, 1.36, -1.2]
  },
  CAM_CHARACTER_MENTOR: {
    position: [-0.28, 1.46, 0.72],
    lookAt: [-1.12, 1.36, -0.8]
  },
  CAM_WORKBENCH_OVERVIEW: {
    position: [0, 1.68, 0.78],
    lookAt: [0, 0.8, 0.02]
  },
  CAM_WORKBENCH_ZOOM: {
    position: [0, 1.3, 0.4],
    lookAt: [0, 0.8, 0.06]
  },
  CAM_WORKBENCH_END_A: {
    position: [-0.48, 1.24, 0.42],
    lookAt: [-0.48, 0.82, 0.04]
  },
  CAM_WORKBENCH_END_B: {
    position: [0.48, 1.24, 0.42],
    lookAt: [0.48, 0.82, 0.04]
  },
  CAM_LAN_TESTER: {
    position: [0, 1.38, 0.96],
    lookAt: [0, 0.84, -0.24]
  }
};

const MOBILE_PRESETS = {
  CAM_CHARACTER_CLIENT: {
    position: [0, 1.48, 0.98],
    lookAt: [0, 1.34, -1.2]
  },
  CAM_CHARACTER_MENTOR: {
    position: [-0.16, 1.48, 1],
    lookAt: [-1.12, 1.34, -0.8]
  },
  CAM_WORKBENCH_OVERVIEW: {
    position: [0, 2.16, 1.46],
    lookAt: [0, 0.78, 0.05]
  },
  CAM_WORKBENCH_ZOOM: {
    position: [0, 1.72, 1.02],
    lookAt: [0, 0.78, 0.08]
  },
  CAM_WORKBENCH_END_A: {
    position: [-0.48, 1.56, 0.82],
    lookAt: [-0.48, 0.80, 0.05]
  },
  CAM_WORKBENCH_END_B: {
    position: [0.48, 1.56, 0.82],
    lookAt: [0.48, 0.80, 0.05]
  },
  CAM_LAN_TESTER: {
    position: [0, 1.78, 1.38],
    lookAt: [0, 0.82, -0.2]
  }
};

export class CameraController {
  constructor(camera, options = {}) {
    this.camera = camera;
    this.reducedMotion = Boolean(options.reducedMotion);
    this.targetPosition = new THREE.Vector3(...BASE_PRESETS.CAM_TITLE.position);
    this.targetLookAt = new THREE.Vector3(...BASE_PRESETS.CAM_TITLE.lookAt);
    this.currentLookAt = this.targetLookAt.clone();
    this.activePreset = 'CAM_TITLE';
    this.titleOrbit = false;
    this.orbitClock = 0;
    this.orbitOffset = 0.32;
    this.camera.position.set(...BASE_PRESETS.CAM_TITLE.position);
    this.camera.lookAt(this.currentLookAt);
    this.onResize = this.onResize.bind(this);
    window.addEventListener('resize', this.onResize);
  }

  getPreset(name) {
    const narrowOrPortrait =
      window.innerWidth < 900 ||
      window.innerHeight < 560 ||
      window.innerWidth / Math.max(1, window.innerHeight) < 1.15;
    const source =
      narrowOrPortrait && MOBILE_PRESETS[name] ? MOBILE_PRESETS[name] : BASE_PRESETS[name];
    return source || BASE_PRESETS.CAM_TITLE;
  }

  setPreset(name, options = {}) {
    if (!BASE_PRESETS[name]) return;
    const preset = this.getPreset(name);
    this.titleOrbit = false;
    this.activePreset = name;
    this.targetPosition.set(...preset.position);
    this.targetLookAt.set(...preset.lookAt);
    if (options.immediate || this.reducedMotion) {
      this.camera.position.copy(this.targetPosition);
      this.currentLookAt.copy(this.targetLookAt);
      this.camera.lookAt(this.currentLookAt);
    }
  }

  focusSpeaker(speaker) {
    this.setPreset(speaker === 'mentor' ? 'CAM_CHARACTER_MENTOR' : 'CAM_CHARACTER_CLIENT');
  }

  startTitleOrbit() {
    this.activePreset = 'CAM_TITLE';
    this.titleOrbit = !this.reducedMotion;
    if (this.reducedMotion) {
      this.setPreset('CAM_TITLE', { immediate: true });
      return;
    }
    this.orbitClock = 0;
    this.orbitOffset = Math.atan2(this.camera.position.x, this.camera.position.z);
  }

  stopTitleOrbit() {
    this.titleOrbit = false;
  }

  resetCurrent() {
    if (this.activePreset === 'CAM_TITLE') {
      this.startTitleOrbit();
      return;
    }
    const current = this.activePreset;
    this.setPreset(current, { immediate: this.reducedMotion });
  }

  onResize() {
    if (this.activePreset) {
      const preset = this.getPreset(this.activePreset);
      this.targetPosition.set(...preset.position);
      this.targetLookAt.set(...preset.lookAt);
    }
  }

  update(delta) {
    if (this.titleOrbit) {
      this.orbitClock += delta;
      const angle = this.orbitOffset + this.orbitClock * 0.075;
      const radius = 2.55;
      this.targetPosition.set(
        Math.sin(angle) * radius,
        1.58 + Math.sin(this.orbitClock * 0.22) * 0.05,
        Math.cos(angle) * radius
      );
      this.targetLookAt.set(0, 0.95, 0);
    }

    const factor = this.reducedMotion ? 1 : 1 - Math.exp(-4.2 * delta);
    this.camera.position.lerp(this.targetPosition, factor);
    this.currentLookAt.lerp(this.targetLookAt, factor);
    this.camera.lookAt(this.currentLookAt);
  }
}
