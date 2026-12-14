import * as THREE from 'three';

export class Tools3D extends THREE.Group {
  constructor(options = {}) {
    super();
    this.reducedMotion = Boolean(options.reducedMotion);
    this.animations = [];
    this.testerLeds = { master: [], remote: [] };
    this.crimpClock = 0;
    this.crimpActive = false;
    this.highlightedTool = null;
    this.clock = 0;
    this.buildStripper();
    this.buildCrimper();
    this.buildTester('master', -0.58);
    this.buildTester('remote', 0.58);
    this.restStripper = new THREE.Vector3(0.96, 0.86, 0.34);
    this.restCrimper = new THREE.Vector3(-0.96, 0.86, 0.34);
    this.stripper.position.copy(this.restStripper);
    this.crimper.position.copy(this.restCrimper);
    this.tagToolMeshes();
  }

  tagToolMeshes() {
    const tag = (group, toolType) => {
      group?.traverse((child) => {
        if (child.isMesh) child.userData.toolType = toolType;
      });
    };
    tag(this.stripper, 'stripper');
    tag(this.crimper, 'crimper');
    tag(this.masterTester, 'tester');
    tag(this.remoteTester, 'tester');
  }

  mat(color, options = {}) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: options.roughness ?? 0.6,
      metalness: options.metalness ?? 0.05,
      ...options
    });
  }

  buildStripper() {
    this.stripper = new THREE.Group();
    this.stripper.name = 'stripper';
    this.add(this.stripper);

    const bodyMat = this.mat('#c7752f', { roughness: 0.52 });
    const darkMat = this.mat('#2c312b', { roughness: 0.5, metalness: 0.4 });
    const bladeMat = this.mat('#b9c2b8', { roughness: 0.24, metalness: 0.8 });

    const handleA = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.035), bodyMat);
    handleA.position.set(-0.035, -0.08, 0);
    handleA.rotation.z = 0.16;
    handleA.castShadow = true;
    const handleB = handleA.clone();
    handleB.position.x = 0.035;
    handleB.rotation.z = -0.16;

    const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.075, 0.08), darkMat);
    head.position.set(0, 0.08, 0);
    head.castShadow = true;

    const upperJaw = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.024, 0.06), bodyMat);
    upperJaw.position.set(0, 0.13, 0.01);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.008, 0.02), bladeMat);
    blade.position.set(0, 0.118, 0.045);

    const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.09, 8), darkMat);
    screw.rotation.x = Math.PI / 2;
    screw.position.set(0, 0.08, 0.045);

    this.stripper.add(handleA, handleB, head, upperJaw, blade, screw);
    this.stripper.rotation.y = -0.5;
    this.stripper.scale.setScalar(0.9);
  }

  buildCrimper() {
    this.crimper = new THREE.Group();
    this.crimper.name = 'crimper';
    this.add(this.crimper);

    const metalMat = this.mat('#5b6259', { roughness: 0.34, metalness: 0.7 });
    const gripMat = this.mat('#1f2d35', { roughness: 0.75 });
    const jawMat = this.mat('#8e978c', { roughness: 0.3, metalness: 0.72 });

    const pivot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 10), metalMat);
    pivot.rotation.x = Math.PI / 2;
    pivot.position.y = 0.06;

    this.crimpJawTop = new THREE.Group();
    this.crimpJawTop.position.set(0, 0.11, -0.01);
    const topJaw = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.035, 0.2), jawMat);
    topJaw.position.set(0, 0.015, 0.08);
    const topGrip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.045), gripMat);
    topGrip.position.set(0, -0.06, -0.12);
    topGrip.rotation.x = -0.12;
    this.crimpJawTop.add(topJaw, topGrip);

    this.crimpJawBottom = new THREE.Group();
    this.crimpJawBottom.position.set(0, 0.02, -0.01);
    const bottomJaw = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.035, 0.2), jawMat);
    bottomJaw.position.set(0, -0.015, 0.08);
    const bottomGrip = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.24, 0.045), gripMat);
    bottomGrip.position.set(0, -0.17, -0.12);
    bottomGrip.rotation.x = 0.12;
    this.crimpJawBottom.add(bottomJaw, bottomGrip);

    this.crimper.add(pivot, this.crimpJawTop, this.crimpJawBottom);
    this.crimper.rotation.y = 0.5;
    this.crimper.scale.setScalar(0.78);
  }

  buildTester(which, x) {
    const group = new THREE.Group();
    group.position.set(x, 0.812, -0.3);
    group.rotation.y = which === 'master' ? 0.22 : -0.22;
    this.add(group);

    const bodyMat = this.mat('#2e352c', { roughness: 0.58, metalness: 0.1 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.095, 0.21), bodyMat);
    body.position.y = 0.048;
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    const topPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, 0.18),
      new THREE.MeshBasicMaterial({
        map: this.createTesterTexture(which),
        transparent: true
      })
    );
    topPlate.rotation.x = -Math.PI / 2;
    topPlate.position.set(0, 0.0965, 0);
    group.add(topPlate);

    const ledColor = which === 'master' ? '#5ad1b1' : '#f0a63a';
    for (let index = 0; index < 8; index += 1) {
      const material = new THREE.MeshStandardMaterial({
        color: '#20261b',
        emissive: ledColor,
        emissiveIntensity: 0,
        roughness: 0.3,
        metalness: 0.1
      });
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.0135, 9, 7), material);
      led.position.set(-0.105 + index * 0.03, 0.067, 0.11);
      led.scale.z = 0.6;
      group.add(led);
      this.testerLeds[which].push({ mesh: led, material });
    }

    const port = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.036, 0.012),
      this.mat('#151815', { roughness: 0.9 })
    );
    port.position.set(0, 0.035, 0.106);
    group.add(port);

    this[`${which}Tester`] = group;
  }

  createTesterTexture(which) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 300;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#22281f';
    ctx.fillRect(0, 0, 512, 300);
    ctx.strokeStyle = '#4c5847';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 292);
    ctx.fillStyle = '#f0a63a';
    ctx.font = '800 52px "DejaVu Sans Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LAN TESTER', 256, 68);
    ctx.fillStyle = '#c3c4b0';
    ctx.font = '700 38px "DejaVu Sans Condensed", sans-serif';
    ctx.fillText(which.toUpperCase(), 256, 122);
    ctx.fillStyle = '#7e8672';
    ctx.font = '600 24px "DejaVu Sans", sans-serif';
    ctx.fillText('T568 A / B', 256, 168);
    for (let index = 0; index < 8; index += 1) {
      ctx.fillStyle = '#f2efe4';
      ctx.font = '700 28px "DejaVu Sans", sans-serif';
      ctx.fillText(String(index + 1), 92 + index * 47, 232);
    }
    ctx.fillStyle = '#59644f';
    ctx.font = '600 20px "DejaVu Sans", sans-serif';
    ctx.fillText('NETCRIMP FIELD UNIT', 256, 275);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }

  animateTo(group, target, rotationY, duration = 0.3) {
    return new Promise((resolve) => {
      if (this.reducedMotion) {
        group.position.copy(target);
        if (typeof rotationY === 'number') group.rotation.y = rotationY;
        resolve();
        return;
      }
      this.animations.push({
        group,
        from: group.position.clone(),
        to: target.clone(),
        fromRotY: group.rotation.y,
        toRotY: typeof rotationY === 'number' ? rotationY : group.rotation.y,
        elapsed: 0,
        duration,
        resolve
      });
    });
  }

  wait(ms) {
    return new Promise((resolve) => window.setTimeout(resolve, this.reducedMotion ? 10 : ms));
  }

  async playStrip(endKey) {
    const x = endKey === 'A' ? -0.48 : 0.48;
    const target = new THREE.Vector3(x, 0.985, 0.12);
    await this.animateTo(this.stripper, target, endKey === 'A' ? -0.12 : 0.12, 0.28);
    this.stripper.rotation.z = 0.35;
    await this.wait(340);
    this.stripper.rotation.z = -0.35;
    await this.wait(240);
    this.stripper.rotation.z = 0;
    await this.animateTo(this.stripper, this.restStripper, -0.5, 0.24);
  }

  async playCrimp(endKey) {
    const x = endKey === 'A' ? -0.48 : 0.48;
    const target = new THREE.Vector3(x, 0.96, 0.3);
    await this.animateTo(this.crimper, target, 0, 0.26);
    this.crimpActive = true;
    this.crimpClock = 0;
    await this.wait(320);
    this.crimpActive = false;
    this.crimpJawTop.rotation.x = 0;
    this.crimpJawBottom.rotation.x = 0;
    await this.animateTo(this.crimper, this.restCrimper, 0.5, 0.22);
  }

  setHighlightedTool(toolType) {
    this.highlightedTool = toolType || null;
    const applyHighlight = (group, active) => {
      group?.traverse((child) => {
        if (!child.isMesh || !child.material) return;
        const mat = child.material;
        if ('emissive' in mat && !this.testerLeds.master.some((l) => l.mesh === child) && !this.testerLeds.remote.some((l) => l.mesh === child)) {
          mat.emissive.set(active ? '#f0a63a' : '#000000');
          mat.emissiveIntensity = active ? 0.35 : 0;
        }
      });
    };
    applyHighlight(this.stripper, this.highlightedTool === 'stripper');
    applyHighlight(this.crimper, this.highlightedTool === 'crimper');
    applyHighlight(this.masterTester, this.highlightedTool === 'tester');
    applyHighlight(this.remoteTester, this.highlightedTool === 'tester');
  }

  resetLeds() {
    Object.values(this.testerLeds).forEach((leds) => {
      leds.forEach(({ mesh, material }) => {
        material.emissiveIntensity = 0;
        mesh.material.color.set('#20261b');
      });
    });
  }

  setLed(unit, index, on, color) {
    const led = this.testerLeds[unit]?.[index];
    if (!led) return;
    led.material.emissiveIntensity = on ? 2.1 : 0;
    led.material.color.set(on ? '#f2efe4' : '#20261b');
    if (on && color) {
      led.material.emissive.set(color);
    }
  }

  setAllLeds(unit, on, color) {
    const leds = this.testerLeds[unit] || [];
    leds.forEach((led, index) => this.setLed(unit, index, on, color));
  }

  update(delta, elapsed) {
    this.clock = elapsed;

    for (let index = this.animations.length - 1; index >= 0; index -= 1) {
      const animation = this.animations[index];
      animation.elapsed += delta;
      const t = Math.min(1, animation.elapsed / animation.duration);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      animation.group.position.lerpVectors(animation.from, animation.to, eased);
      animation.group.position.y += Math.sin(t * Math.PI) * 0.04;
      animation.group.rotation.y = THREE.MathUtils.lerp(
        animation.fromRotY,
        animation.toRotY,
        eased
      );
      if (t >= 1) {
        animation.group.position.copy(animation.to);
        animation.group.rotation.y = animation.toRotY;
        this.animations.splice(index, 1);
        animation.resolve();
      }
    }

    if (this.crimpActive) {
      this.crimpClock += delta;
      const t = Math.min(1, this.crimpClock / 0.32);
      const squeeze = Math.sin(t * Math.PI);
      this.crimpJawTop.rotation.x = squeeze * 0.28;
      this.crimpJawBottom.rotation.x = -squeeze * 0.28;
    }

    if (!this.reducedMotion) {
      const glow = 0.55 + Math.sin(elapsed * 1.8) * 0.12;
      ['master', 'remote'].forEach((unit) => {
        this.testerLeds[unit].forEach(({ material }) => {
          if (material.emissiveIntensity > 0) material.emissiveIntensity = 1.7 + glow;
        });
      });
    }
  }
}
