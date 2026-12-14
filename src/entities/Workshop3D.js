import * as THREE from 'three';
import { WIRE_COLORS, STANDARDS } from '../gameplay/CableValidator.js';

export class Workshop3D {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.reducedMotion = Boolean(options.reducedMotion);
    this.group = new THREE.Group();
    this.group.name = 'workshop';
    this.scene.add(this.group);
    this.leds = [];
    this.clock = 0;
    this.guideCard = null;

    this.materials = {
      wood: new THREE.MeshStandardMaterial({ color: '#6d4b30', roughness: 0.62, metalness: 0.04 }),
      woodDark: new THREE.MeshStandardMaterial({ color: '#4a3322', roughness: 0.72 }),
      metal: new THREE.MeshStandardMaterial({ color: '#5d6158', roughness: 0.42, metalness: 0.72 }),
      darkMetal: new THREE.MeshStandardMaterial({ color: '#242a24', roughness: 0.5, metalness: 0.52 }),
      mat: new THREE.MeshStandardMaterial({ color: '#1a241d', roughness: 0.94 }),
      wall: new THREE.MeshStandardMaterial({ color: '#3a3d30', roughness: 0.96 }),
      wallDark: new THREE.MeshStandardMaterial({ color: '#2c3025', roughness: 0.96 }),
      floor: new THREE.MeshStandardMaterial({ color: '#242a20', roughness: 0.92 }),
      plastic: new THREE.MeshStandardMaterial({ color: '#2d332c', roughness: 0.68 })
    };

    this.buildRoom();
    this.buildWorkbench();
    this.buildServerRack();
    this.buildWallProps();
    this.buildPendant();
    this.buildClutter();
    this.buildDust();
    this.buildGuideCards();
  }

  addBox(size, position, material, options = {}) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(size[0], size[1], size[2]), material);
    mesh.position.set(position[0], position[1], position[2]);
    mesh.castShadow = options.castShadow !== false;
    mesh.receiveShadow = options.receiveShadow !== false;
    this.group.add(mesh);
    return mesh;
  }

  buildRoom() {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), this.materials.floor);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = 0;
    floor.receiveShadow = true;
    this.group.add(floor);

    const backWall = new THREE.Mesh(new THREE.PlaneGeometry(9, 4.6), this.materials.wall);
    backWall.position.set(0, 2.3, -2.55);
    backWall.receiveShadow = true;
    this.group.add(backWall);

    const leftWall = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.6), this.materials.wallDark);
    leftWall.position.set(-3.4, 2.3, -0.8);
    leftWall.rotation.y = Math.PI / 2;
    leftWall.receiveShadow = true;
    this.group.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.PlaneGeometry(7, 4.6), this.materials.wallDark);
    rightWall.position.set(3.4, 2.3, -0.8);
    rightWall.rotation.y = -Math.PI / 2;
    rightWall.receiveShadow = true;
    this.group.add(rightWall);

    const baseboard = this.addBox([6.8, 0.16, 0.08], [0, 0.08, -2.49], this.materials.woodDark, {
      castShadow: false
    });
    baseboard.receiveShadow = true;

    const windowFrame = this.addBox([1.35, 1.45, 0.06], [2.2, 2.62, -2.5], this.materials.woodDark, {
      castShadow: false
    });
    const windowGlow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.16, 1.25),
      new THREE.MeshBasicMaterial({ color: '#e8c88f' })
    );
    windowGlow.position.set(2.2, 2.62, -2.46);
    this.group.add(windowGlow);

    const mullionV = this.addBox([0.05, 1.25, 0.03], [2.2, 2.62, -2.45], this.materials.woodDark, {
      castShadow: false
    });
    const mullionH = this.addBox([1.16, 0.05, 0.03], [2.2, 2.62, -2.45], this.materials.woodDark, {
      castShadow: false
    });
    mullionV.receiveShadow = false;
    mullionH.receiveShadow = false;
  }

  buildWorkbench() {
    const top = this.addBox([2.95, 0.1, 1.6], [0, 0.715, 0], this.materials.wood);
    top.receiveShadow = true;

    const lip = this.addBox([2.97, 0.05, 0.1], [0, 0.755, 0.76], this.materials.woodDark);
    lip.castShadow = false;

    const mat = this.addBox([2.65, 0.025, 1.34], [0, 0.782, 0.02], this.materials.mat, {
      castShadow: false
    });
    mat.name = 'esd-mat';

    const legPositions = [
      [-1.28, 0.36, -0.56],
      [1.28, 0.36, -0.56],
      [-1.28, 0.36, 0.58],
      [1.28, 0.36, 0.58]
    ];
    legPositions.forEach((position) => {
      this.addBox([0.07, 0.72, 0.07], position, this.materials.darkMetal);
    });

    const brace = this.addBox([2.48, 0.06, 0.06], [0, 0.26, -0.56], this.materials.darkMetal);
    brace.castShadow = false;

    const drawer = this.addBox([0.72, 0.2, 0.5], [0.9, 0.5, 0.1], this.materials.woodDark);
    drawer.castShadow = true;
    const handle = this.addBox([0.22, 0.025, 0.035], [0.9, 0.52, 0.36], this.materials.metal);
    handle.castShadow = false;

    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.29, 0.075),
      new THREE.MeshBasicMaterial({
        map: this.createTextTexture('NETCRIMP WORKBENCH', {
          width: 512,
          height: 128,
          background: '#1d231a',
          color: '#f0a63a',
          font: '800 58px "DejaVu Sans Condensed", sans-serif',
          align: 'center'
        }),
        transparent: true
      })
    );
    label.position.set(0.9, 0.611, 0.355);
    label.rotation.x = 0;
    this.group.add(label);
  }

  buildServerRack() {
    const rack = new THREE.Group();
    rack.position.set(-1.72, 0, -1.68);
    this.group.add(rack);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.42, 0.52), this.materials.darkMetal);
    body.position.y = 0.71;
    body.castShadow = true;
    body.receiveShadow = true;
    rack.add(body);

    const unitMaterial = new THREE.MeshStandardMaterial({ color: '#313831', roughness: 0.55 });
    for (let index = 0; index < 5; index += 1) {
      const unit = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.03), unitMaterial);
      unit.position.set(0, 0.24 + index * 0.22, 0.27);
      unit.castShadow = true;
      rack.add(unit);

      for (let dot = 0; dot < 4; dot += 1) {
        const ledMaterial = new THREE.MeshStandardMaterial({
          color: dot === 3 ? '#f0a63a' : '#5ad1b1',
          emissive: dot === 3 ? '#f0a63a' : '#5ad1b1',
          emissiveIntensity: 0.4,
          roughness: 0.4
        });
        const led = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.018, 0.012), ledMaterial);
        led.position.set(-0.21 + dot * 0.055, 0.24 + index * 0.22, 0.292);
        rack.add(led);
        this.leds.push({
          mesh: led,
          material: ledMaterial,
          phase: index * 0.9 + dot * 1.7,
          speed: 1.1 + dot * 0.35
        });
      }
    }

    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.34), this.materials.woodDark);
    shelf.position.set(0, 1.5, 0.02);
    shelf.castShadow = true;
    rack.add(shelf);

    const router = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.25), this.materials.plastic);
    router.position.set(-0.05, 1.57, 0.02);
    router.castShadow = true;
    rack.add(router);

    for (let antenna = 0; antenna < 2; antenna += 1) {
      const mast = new THREE.Mesh(
        new THREE.CylinderGeometry(0.008, 0.008, 0.3, 6),
        this.materials.darkMetal
      );
      mast.position.set(-0.09 + antenna * 0.19, 1.75, -0.06);
      mast.rotation.z = antenna === 0 ? 0.22 : -0.22;
      rack.add(mast);
    }

    const routerLedMaterial = new THREE.MeshStandardMaterial({
      color: '#5ad1b1',
      emissive: '#5ad1b1',
      emissiveIntensity: 1.2,
      roughness: 0.35
    });
    const routerLed = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), routerLedMaterial);
    routerLed.position.set(0.12, 1.59, 0.15);
    rack.add(routerLed);
    this.leds.push({ mesh: routerLed, material: routerLedMaterial, phase: 2.1, speed: 2.4 });
  }

  buildWallProps() {
    const poster = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 0.78),
      new THREE.MeshStandardMaterial({
        map: this.createPosterTexture(),
        roughness: 0.88
      })
    );
    poster.position.set(0.72, 2.18, -2.53);
    poster.castShadow = false;
    this.group.add(poster);

    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 0.2),
      new THREE.MeshBasicMaterial({
        map: this.createTextTexture('SHIFT 01 / LAB JARINGAN', {
          width: 640,
          height: 160,
          background: '#20261b',
          color: '#d8d4c2',
          font: '700 48px "DejaVu Sans Condensed", sans-serif',
          align: 'center'
        }),
        transparent: true
      })
    );
    plaque.position.set(-0.72, 2.44, -2.53);
    this.group.add(plaque);

    const pegboard = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.7, 0.035),
      new THREE.MeshStandardMaterial({ color: '#43392c', roughness: 0.9 })
    );
    pegboard.position.set(1.92, 1.8, -2.52);
    pegboard.castShadow = true;
    this.group.add(pegboard);

    const hookMaterial = this.materials.metal;
    for (let index = 0; index < 3; index += 1) {
      const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 6), hookMaterial);
      hook.position.set(1.68 + index * 0.24, 1.95, -2.49);
      hook.rotation.z = Math.PI / 2;
      this.group.add(hook);

      const tool = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.26, 0.025),
        new THREE.MeshStandardMaterial({ color: index === 1 ? '#d98632' : '#3f4a3f', roughness: 0.6 })
      );
      tool.position.set(1.68 + index * 0.24, 1.79, -2.48);
      tool.rotation.z = index === 2 ? 0.08 : -0.05;
      this.group.add(tool);
    }

    const spool = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.052, 8, 24),
      new THREE.MeshStandardMaterial({ color: '#59604f', roughness: 0.7 })
    );
    spool.position.set(-0.55, 1.75, -2.4);
    spool.rotation.y = 0.2;
    spool.castShadow = true;
    this.group.add(spool);
  }

  buildPendant() {
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.29, 0.2, 24, 1, true),
      new THREE.MeshStandardMaterial({
        color: '#3b4033',
        roughness: 0.4,
        metalness: 0.65,
        side: THREE.DoubleSide
      })
    );
    shade.position.set(0, 2.88, 0.15);
    shade.castShadow = true;
    this.group.add(shade);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 12, 8),
      new THREE.MeshStandardMaterial({
        color: '#ffe4ae',
        emissive: '#ffc879',
        emissiveIntensity: 2.6,
        roughness: 0.25
      })
    );
    bulb.position.set(0, 2.79, 0.15);
    this.group.add(bulb);

    const cord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.55, 6),
      this.materials.darkMetal
    );
    cord.position.set(0, 3.24, 0.15);
    this.group.add(cord);
  }

  buildClutter() {
    const boxMaterial = new THREE.MeshStandardMaterial({ color: '#8a704c', roughness: 0.92 });
    const box1 = this.addBox([0.42, 0.3, 0.36], [2.35, 0.15, -1.55], boxMaterial);
    box1.rotation.y = -0.18;
    const box2 = this.addBox([0.34, 0.24, 0.3], [2.52, 0.42, -1.62], boxMaterial);
    box2.rotation.y = 0.15;
    const tape = this.addBox([0.44, 0.035, 0.38], [2.35, 0.31, -1.55], new THREE.MeshStandardMaterial({
      color: '#c4b58c',
      roughness: 0.8
    }));
    tape.rotation.y = -0.18;
    tape.castShadow = false;

    const mug = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.05, 0.11, 14),
      new THREE.MeshStandardMaterial({ color: '#6b7c6e', roughness: 0.5 })
    );
    mug.position.set(-1.1, 0.86, 0.44);
    mug.castShadow = true;
    this.group.add(mug);

    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.035, 0.01, 6, 12, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#6b7c6e', roughness: 0.5 })
    );
    handle.position.set(-1.04, 0.86, 0.44);
    handle.rotation.y = Math.PI / 2;
    this.group.add(handle);

    const notebook = this.addBox([0.3, 0.02, 0.22], [-1.02, 0.8, -0.3], new THREE.MeshStandardMaterial({
      color: '#d8cba8',
      roughness: 0.9
    }));
    notebook.rotation.y = 0.3;
    notebook.castShadow = false;
  }

  buildDust() {
    const count = this.reducedMotion ? 60 : 140;
    const positions = new Float32Array(count * 3);
    for (let index = 0; index < count; index += 1) {
      positions[index * 3] = (Math.random() - 0.5) * 5;
      positions[index * 3 + 1] = 0.7 + Math.random() * 2.4;
      positions[index * 3 + 2] = -2 + Math.random() * 3.4;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: '#ffd8a1',
      size: 0.009,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      sizeAttenuation: true
    });
    this.dust = new THREE.Points(geometry, material);
    this.group.add(this.dust);
  }

  buildGuideCards() {
    this.guideGroup = new THREE.Group();
    this.guideGroup.position.set(1.03, 0.8, -0.16);
    this.guideGroup.rotation.x = -Math.PI / 2;
    this.guideGroup.rotation.z = -0.07;
    this.group.add(this.guideGroup);

    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.46, 0.64),
      new THREE.MeshBasicMaterial({ color: '#050705', transparent: true, opacity: 0.5 })
    );
    shadow.position.set(0.012, -0.012, -0.002);
    this.guideGroup.add(shadow);

    this.guideCards = {
      T568A: new THREE.Mesh(
        new THREE.PlaneGeometry(0.46, 0.64),
        new THREE.MeshStandardMaterial({
          map: this.createGuideTexture('T568A'),
          roughness: 0.82
        })
      ),
      T568B: new THREE.Mesh(
        new THREE.PlaneGeometry(0.46, 0.64),
        new THREE.MeshStandardMaterial({
          map: this.createGuideTexture('T568B'),
          roughness: 0.82
        })
      )
    };
    this.guideCards.T568A.position.z = 0.001;
    this.guideCards.T568B.position.z = 0.001;
    this.guideCards.T568A.visible = false;
    this.guideCards.T568B.visible = false;
    this.guideGroup.add(this.guideCards.T568A, this.guideCards.T568B);
    this.guideGroup.visible = false;
  }

  setGuideCard(standard) {
    if (!this.guideCards) return;
    const visible = Boolean(standard && this.guideCards[standard]);
    this.guideGroup.visible = visible;
    if (!visible) return;
    Object.entries(this.guideCards).forEach(([name, mesh]) => {
      mesh.visible = name === standard;
    });
  }

  createPosterTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#1c241d';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#4b5845';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

    ctx.fillStyle = '#f0a63a';
    ctx.font = '800 46px "DejaVu Sans Condensed", sans-serif';
    ctx.fillText('TOPOLOGI LAB', 48, 86);
    ctx.fillStyle = '#c3c4b0';
    ctx.font = '600 22px "DejaVu Sans", sans-serif';
    ctx.fillText('Jalur data lantai 1 ke lantai 2', 48, 122);

    const nodes = [
      { x: 140, y: 330, w: 150, h: 70, label: 'SWITCH 1' },
      { x: 470, y: 330, w: 150, h: 70, label: 'SWITCH 2' },
      { x: 300, y: 200, w: 160, h: 60, label: 'ROUTER' },
      { x: 80, y: 450, w: 100, h: 42, label: 'PC 01' },
      { x: 580, y: 450, w: 100, h: 42, label: 'PC 02' }
    ];

    ctx.strokeStyle = '#5ad1b1';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(215, 330);
    ctx.lineTo(215, 258);
    ctx.lineTo(300, 258);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(460, 258);
    ctx.lineTo(545, 258);
    ctx.lineTo(545, 330);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(215, 400);
    ctx.lineTo(160, 450);
    ctx.moveTo(545, 400);
    ctx.lineTo(600, 450);
    ctx.stroke();

    nodes.forEach((node) => {
      ctx.fillStyle = '#2b3529';
      ctx.fillRect(node.x, node.y, node.w, node.h);
      ctx.strokeStyle = node.label === 'ROUTER' ? '#f0a63a' : '#6d7c63';
      ctx.lineWidth = 3;
      ctx.strokeRect(node.x, node.y, node.w, node.h);
      ctx.fillStyle = '#f2efe4';
      ctx.font = '700 22px "DejaVu Sans Condensed", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(node.label, node.x + node.w / 2, node.y + node.h / 2 + 8);
      ctx.textAlign = 'left';
    });

    ctx.fillStyle = '#9da08b';
    ctx.font = '500 18px "DejaVu Sans", sans-serif';
    ctx.fillText('Periksa tipe kabel sebelum menyalakan perangkat.', 48, 490);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }

  createGuideTexture(standardName) {
    const order = STANDARDS[standardName];
    const canvas = document.createElement('canvas');
    canvas.width = 460;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#e9e2cf';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = '#b5a98b';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, canvas.width - 20, canvas.height - 20);

    ctx.fillStyle = '#22261d';
    ctx.font = '700 26px "DejaVu Sans Condensed", sans-serif';
    ctx.fillText('KARTU PANDUAN', 32, 58);
    ctx.fillStyle = '#7a4a28';
    ctx.font = '800 54px "DejaVu Sans Condensed", sans-serif';
    ctx.fillText(standardName, 32, 118);
    ctx.strokeStyle = '#b5a98b';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(32, 138);
    ctx.lineTo(428, 138);
    ctx.stroke();

    order.forEach((colorId, index) => {
      const color = WIRE_COLORS[colorId];
      const y = 172 + index * 52;
      ctx.fillStyle = '#22261d';
      ctx.font = '700 20px "DejaVu Sans Condensed", sans-serif';
      ctx.fillText(`PIN ${index + 1}`, 32, y + 18);

      const swatchX = 116;
      const swatchY = y - 4;
      const swatchW = 92;
      const swatchH = 30;
      ctx.fillStyle = color.primary;
      ctx.fillRect(swatchX, swatchY, swatchW, swatchH);
      if (color.stripe) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(swatchX, swatchY, swatchW, swatchH);
        ctx.clip();
        ctx.strokeStyle = color.stripe;
        ctx.lineWidth = 7;
        for (let stripe = -40; stripe < swatchW + 40; stripe += 16) {
          ctx.beginPath();
          ctx.moveTo(swatchX + stripe, swatchY + swatchH);
          ctx.lineTo(swatchX + stripe + swatchH, swatchY);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.strokeStyle = '#5e5a4d';
      ctx.lineWidth = 2;
      ctx.strokeRect(swatchX, swatchY, swatchW, swatchH);

      ctx.fillStyle = '#3a3d31';
      ctx.font = '600 20px "DejaVu Sans", sans-serif';
      ctx.fillText(color.name, 226, y + 18);
    });

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }

  createTextTexture(text, options = {}) {
    const width = options.width || 512;
    const height = options.height || 128;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = options.background || 'transparent';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = options.color || '#f2efe4';
    ctx.font = options.font || '700 64px sans-serif';
    ctx.textAlign = options.align || 'center';
    ctx.textBaseline = 'middle';
    const x = options.align === 'center' ? width / 2 : 20;
    ctx.fillText(text, x, height / 2 + 4);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }

  update(delta, elapsed) {
    this.clock = elapsed;
    this.leds.forEach((led) => {
      const pulse = 0.45 + Math.abs(Math.sin(elapsed * led.speed + led.phase)) * 1.35;
      led.material.emissiveIntensity = pulse;
    });

    if (this.dust && !this.reducedMotion) {
      this.dust.rotation.y += delta * 0.012;
      this.dust.position.y = Math.sin(elapsed * 0.15) * 0.02;
    }

    if (this.benchLight) {
      this.benchLight.intensity = 15 + Math.sin(elapsed * 1.2) * 0.5;
    }
  }
}
