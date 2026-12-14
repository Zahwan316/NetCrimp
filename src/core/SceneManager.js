import * as THREE from 'three';
import { Workshop3D } from '../entities/Workshop3D.js';

export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.isMobile = window.matchMedia('(max-width: 860px)').matches;

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false
    });
    this.isSoftwareRenderer = this.detectSoftwareRenderer();
    this.renderScale = this.isSoftwareRenderer ? 0.62 : 1;
    this.renderer.setPixelRatio(
      this.isSoftwareRenderer ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(
      window.innerWidth * this.renderScale,
      window.innerHeight * this.renderScale,
      false
    );
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = !this.isSoftwareRenderer;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#171c13');
    this.scene.fog = new THREE.Fog('#171c13', 6.5, 13);

    this.camera = new THREE.PerspectiveCamera(
      48,
      window.innerWidth / window.innerHeight,
      0.02,
      45
    );
    this.camera.position.set(1.8, 1.6, 2.2);

    this.createLights();
    this.workshop = new Workshop3D(this.scene, { reducedMotion: this.reducedMotion });
    this.clock = new THREE.Clock();

    this.onResize = this.onResize.bind(this);
    window.addEventListener('resize', this.onResize);
    this.onResize();
  }

  detectSoftwareRenderer() {
    try {
      const gl = this.renderer.getContext();
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      const name = info
        ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) || '')
        : '';
      return /swiftshader|llvmpipe|softpipe|software rasterizer/i.test(name);
    } catch {
      return false;
    }
  }

  createLights() {
    const hemi = new THREE.HemisphereLight('#ffe2b5', '#1b2518', 0.9);
    this.scene.add(hemi);

    const fill = new THREE.AmbientLight('#c9d6bd', 0.22);
    this.scene.add(fill);

    const key = new THREE.DirectionalLight('#ffd8a1', 2.15);
    key.position.set(2.4, 4.4, 3.2);
    key.castShadow = !this.isSoftwareRenderer;
    key.shadow.mapSize.set(this.isMobile ? 1024 : 2048, this.isMobile ? 1024 : 2048);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 12;
    key.shadow.camera.left = -3.4;
    key.shadow.camera.right = 3.4;
    key.shadow.camera.top = 3.2;
    key.shadow.camera.bottom = -2.4;
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.015;
    this.scene.add(key);
    this.keyLight = key;

    const benchLight = new THREE.PointLight('#ffc879', 16, 5.2, 2);
    benchLight.position.set(0, 2.05, 0.1);
    benchLight.castShadow = false;
    this.scene.add(benchLight);
    this.benchLight = benchLight;

    const rim = new THREE.SpotLight('#8fc4b1', 8, 6, Math.PI / 5, 0.65, 1.5);
    rim.position.set(-2.2, 3.3, -0.8);
    rim.target.position.set(0, 0.9, -0.5);
    this.scene.add(rim, rim.target);
  }

  add(object) {
    this.scene.add(object);
  }

  remove(object) {
    this.scene.remove(object);
  }

  disposeObject(root) {
    if (!root) return;
    root.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.forEach((material) => {
          if (material.map) material.map.dispose();
          if (material.alphaMap) material.alphaMap.dispose();
          material.dispose();
        });
      }
    });
    if (root.parent) root.parent.remove(root);
  }

  update(delta, elapsed) {
    this.workshop.update(delta, elapsed);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  onResize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.fov = width < 700 ? 58 : 48;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(
      this.isSoftwareRenderer ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.setSize(
      width * this.renderScale,
      height * this.renderScale,
      false
    );
    this.isMobile = width < 860;
  }

  getSize() {
    return {
      width: window.innerWidth,
      height: window.innerHeight
    };
  }
}
