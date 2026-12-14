import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export class Character3D extends THREE.Group {
  constructor(profile, options = {}) {
    super();
    this.profile = profile;
    this.reducedMotion = Boolean(options.reducedMotion);
    this.expression = 'neutral';
    this.talking = false;
    this.clock = 0;
    this.arms = [];
    this.mouths = {};
    this.brows = {};
    this.eyes = [];
    this.head = null;
    this.torso = null;
    this.bodyPivot = null;
    this.mixer = null;
    this.actions = {};
    this.gltfRoot = null;
    this.happyBounce = 0;
    this.build();
    if (profile.modelUrl) {
      this.tryLoadGLTF(profile.modelUrl);
    }
    this.setExpression('neutral');
    const scale = (profile.height || 1.75) / 1.8;
    this.scale.setScalar(scale);
    this.position.set(options.x || 0, 0, options.z || 0);
    this.rotation.y = options.rotationY || 0;
    this.name = `character-${profile.id}`;
  }

  mat(color, options = {}) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness: options.roughness ?? 0.72,
      metalness: options.metalness ?? 0.02,
      ...options
    });
  }

  mesh(geometry, material, position, options = {}) {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(position[0], position[1], position[2]);
    object.castShadow = options.castShadow !== false;
    object.receiveShadow = options.receiveShadow !== false;
    return object;
  }

  build() {
    const profile = this.profile;
    const skin = this.mat(profile.skin, { roughness: 0.82 });
    const hair = this.mat(profile.hair, { roughness: 0.9 });
    const shirt = profile.batik
      ? new THREE.MeshStandardMaterial({
          map: this.createBatikTexture(profile.shirt, profile.accent),
          roughness: 0.86
        })
      : this.mat(profile.shirt, { roughness: 0.84 });
    const vest = this.mat(profile.vest || profile.shirt, { roughness: 0.78 });
    const pants = this.mat(profile.pants, { roughness: 0.86 });
    const shoe = this.mat(profile.shoe, { roughness: 0.74 });
    const accent = this.mat(profile.accent, { roughness: 0.7 });
    const dark = this.mat('#2a241f', { roughness: 0.7 });
    const eyeWhite = this.mat('#f4f0e5', { roughness: 0.4 });
    const eyeDark = this.mat('#201b18', { roughness: 0.35 });

    this.bodyPivot = new THREE.Group();
    this.add(this.bodyPivot);

    const hips = this.mesh(
      new THREE.CapsuleGeometry(0.15, 0.12, 4, 10),
      pants,
      [0, 0.86, 0]
    );
    hips.scale.set(1.06, 0.72, 0.92);
    this.bodyPivot.add(hips);

    this.buildLeg(-0.095, pants, shoe);
    this.buildLeg(0.095, pants, shoe);

    this.torso = new THREE.Group();
    this.torso.position.set(0, 1.12, 0);
    this.bodyPivot.add(this.torso);

    const chest = this.mesh(
      new THREE.CapsuleGeometry(0.19, 0.3, 5, 12),
      profile.vestStyle || profile.blazer || profile.hoodie ? vest : shirt,
      [0, 0, 0]
    );
    chest.scale.set(1.05, 1, 0.72);
    this.torso.add(chest);

    if (profile.vestStyle) {
      const inner = this.mesh(new THREE.CapsuleGeometry(0.165, 0.26, 4, 10), shirt, [0, 0.01, 0.01]);
      inner.scale.set(0.8, 1, 0.68);
      this.torso.add(inner);
      const leftPanel = this.mesh(new THREE.BoxGeometry(0.075, 0.35, 0.02), vest, [-0.095, 0.015, 0.132]);
      leftPanel.rotation.z = 0.04;
      const rightPanel = leftPanel.clone();
      rightPanel.position.x = 0.095;
      rightPanel.rotation.z = -0.04;
      this.torso.add(leftPanel, rightPanel);
    }

    if (profile.blazer) {
      const leftLapel = this.mesh(new THREE.BoxGeometry(0.09, 0.26, 0.02), accent, [-0.06, 0.06, 0.14]);
      leftLapel.rotation.z = -0.35;
      const rightLapel = leftLapel.clone();
      rightLapel.position.x = 0.06;
      rightLapel.rotation.z = 0.35;
      this.torso.add(leftLapel, rightLapel);
      const blouse = this.mesh(new THREE.BoxGeometry(0.11, 0.2, 0.014), shirt, [0, 0.03, 0.148]);
      this.torso.add(blouse);
    }

    if (profile.hoodie) {
      const hood = this.mesh(
        new THREE.TorusGeometry(0.15, 0.045, 6, 16, Math.PI),
        vest,
        [0, 0.19, -0.055]
      );
      hood.rotation.x = Math.PI / 2.4;
      this.torso.add(hood);
      const pocket = this.mesh(new THREE.BoxGeometry(0.17, 0.09, 0.02), shirt, [0, -0.16, 0.145]);
      this.torso.add(pocket);
      const string1 = this.mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.11, 5), accent, [-0.045, 0.08, 0.16]);
      const string2 = string1.clone();
      string2.position.x = 0.045;
      this.torso.add(string1, string2);
    }

    if (profile.vestStyle) {
      const badge = this.mesh(new THREE.BoxGeometry(0.09, 0.055, 0.012), accent, [0.09, -0.06, 0.155]);
      this.torso.add(badge);
    }

    const collar = this.mesh(new THREE.TorusGeometry(0.1, 0.024, 6, 14, Math.PI), dark, [0, 0.28, 0.035]);
    collar.rotation.x = Math.PI / 2.6;
    collar.scale.set(1.2, 0.9, 1);
    this.torso.add(collar);

    const shoulderL = this.mesh(new THREE.SphereGeometry(0.075, 10, 8), profile.vestStyle || profile.blazer || profile.hoodie ? vest : shirt, [-0.2, 0.2, 0]);
    const shoulderR = shoulderL.clone();
    shoulderR.position.x = 0.2;
    this.torso.add(shoulderL, shoulderR);

    this.arms.push(this.buildArm(-0.235, shoulderL ? (profile.vestStyle || profile.blazer || profile.hoodie ? vest : shirt) : shirt, skin, accent, -1));
    this.arms.push(this.buildArm(0.235, shoulderL ? (profile.vestStyle || profile.blazer || profile.hoodie ? vest : shirt) : shirt, skin, accent, 1));

    const neck = this.mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.12, 10), skin, [0, 0.36, 0]);
    this.torso.add(neck);

    this.head = new THREE.Group();
    this.head.position.set(0, 0.47, 0.005);
    this.torso.add(this.head);

    const skull = this.mesh(new THREE.SphereGeometry(0.145, 18, 14), skin, [0, 0.015, 0]);
    skull.scale.set(0.94, 1.08, 0.94);
    this.head.add(skull);

    const jaw = this.mesh(new THREE.SphereGeometry(0.09, 12, 10), skin, [0, -0.07, 0.04]);
    jaw.scale.set(0.9, 0.7, 0.8);
    this.head.add(jaw);

    const nose = this.mesh(new THREE.SphereGeometry(0.022, 8, 6), skin, [0, -0.005, 0.136]);
    nose.scale.set(0.8, 1.15, 1.2);
    this.head.add(nose);

    [-1, 1].forEach((side) => {
      const ear = this.mesh(new THREE.SphereGeometry(0.032, 8, 6), skin, [side * 0.135, 0.008, 0]);
      ear.scale.set(0.5, 1, 0.72);
      this.head.add(ear);

      const eyeWhiteMesh = this.mesh(new THREE.SphereGeometry(0.026, 10, 8), eyeWhite, [side * 0.053, 0.022, 0.122]);
      eyeWhiteMesh.scale.set(1, 0.72, 0.45);
      const pupil = this.mesh(new THREE.SphereGeometry(0.012, 8, 6), eyeDark, [side * 0.053, 0.022, 0.139]);
      pupil.scale.set(1, 1, 0.5);
      this.head.add(eyeWhiteMesh, pupil);
      this.eyes.push({ white: eyeWhiteMesh, pupil });

      const brow = this.mesh(new THREE.BoxGeometry(0.058, 0.011, 0.012), hair, [side * 0.055, 0.085, 0.126]);
      brow.userData.side = side;
      this.head.add(brow);
      this.brows[side] = brow;
    });

    this.buildMouths(dark);
    this.buildHair(hair);
    this.buildAccessories(profile, dark, accent);
  }

  buildLeg(x, pants, shoe) {
    const leg = new THREE.Group();
    leg.position.set(x, 0.82, 0);
    const thigh = this.mesh(new THREE.CapsuleGeometry(0.075, 0.27, 4, 8), pants, [0, -0.2, 0]);
    const shin = this.mesh(new THREE.CapsuleGeometry(0.062, 0.25, 4, 8), pants, [0, -0.49, 0]);
    const foot = this.mesh(new THREE.BoxGeometry(0.12, 0.07, 0.23), shoe, [0, -0.765, 0.045]);
    foot.geometry.translate(0, 0, 0);
    leg.add(thigh, shin, foot);
    this.bodyPivot.add(leg);
  }

  buildArm(x, sleeve, skin, accent, side) {
    const arm = new THREE.Group();
    arm.position.set(x, 1.32, 0);
    arm.userData.side = side;
    const upper = this.mesh(new THREE.CapsuleGeometry(0.058, 0.21, 4, 8), sleeve, [0, -0.13, 0]);
    const lowerGroup = new THREE.Group();
    lowerGroup.position.set(0, -0.25, 0);
    const lower = this.mesh(new THREE.CapsuleGeometry(0.052, 0.19, 4, 8), sleeve, [0, -0.1, 0]);
    const cuff = this.mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.035, 8), accent, [0, -0.205, 0]);
    const hand = this.mesh(new THREE.SphereGeometry(0.055, 10, 8), skin, [0, -0.245, 0.005]);
    hand.scale.set(0.85, 1.1, 0.7);
    lowerGroup.add(lower, cuff, hand);
    arm.add(upper, lowerGroup);
    arm.rotation.z = side * 0.08;
    this.bodyPivot.add(arm);
    return arm;
  }

  buildMouths(dark) {
    const neutral = this.mesh(new THREE.BoxGeometry(0.055, 0.007, 0.008), dark, [0, -0.062, 0.132]);
    const smile = this.mesh(
      new THREE.TorusGeometry(0.035, 0.006, 5, 12, Math.PI),
      dark,
      [0, -0.05, 0.132]
    );
    smile.rotation.z = Math.PI;
    smile.scale.set(1, 0.7, 1);
    const worried = this.mesh(
      new THREE.TorusGeometry(0.032, 0.006, 5, 12, Math.PI),
      dark,
      [0, -0.078, 0.132]
    );
    worried.scale.set(1, 0.65, 1);
    neutral.name = 'mouth-neutral';
    smile.name = 'mouth-smile';
    worried.name = 'mouth-worried';
    this.head.add(neutral, smile, worried);
    this.mouths = { neutral, smile, worried };
  }

  buildHair(hair) {
    const style = this.profile.hairStyle || 'short';
    const cap = this.mesh(
      new THREE.SphereGeometry(0.153, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      hair,
      [0, 0.035, -0.008]
    );
    cap.scale.set(1.01, 1.02, 1.02);
    this.head.add(cap);

    if (style === 'bun') {
      const bun = this.mesh(new THREE.SphereGeometry(0.075, 10, 8), hair, [0, 0.06, -0.15]);
      bun.scale.set(1, 0.85, 0.9);
      this.head.add(bun);
      const band = this.mesh(new THREE.TorusGeometry(0.054, 0.01, 5, 12), this.mat(this.profile.accent), [0, 0.052, -0.12]);
      band.rotation.x = 0.5;
      this.head.add(band);
    }

    if (style === 'messy') {
      const tufts = [
        [-0.08, 0.14, 0.02, 0.28],
        [0.02, 0.17, -0.02, -0.18],
        [0.09, 0.13, 0.01, 0.12],
        [-0.03, 0.15, -0.09, 0.5]
      ];
      tufts.forEach(([x, y, z, rotation]) => {
        const tuft = this.mesh(new THREE.ConeGeometry(0.035, 0.1, 5), hair, [x, y, z]);
        tuft.rotation.z = rotation;
        this.head.add(tuft);
      });
    }

    if (style === 'short') {
      const sideburnL = this.mesh(new THREE.BoxGeometry(0.018, 0.07, 0.03), hair, [-0.125, 0.015, 0.045]);
      const sideburnR = sideburnL.clone();
      sideburnR.position.x = 0.125;
      this.head.add(sideburnL, sideburnR);
    }
  }

  buildAccessories(profile, dark, accent) {
    if (profile.glasses) {
      const frameMat = this.mat('#23201c', { metalness: 0.35, roughness: 0.35 });
      [-1, 1].forEach((side) => {
        const rim = this.mesh(new THREE.TorusGeometry(0.048, 0.007, 5, 14), frameMat, [side * 0.055, 0.022, 0.144]);
        this.head.add(rim);
      });
      const bridge = this.mesh(new THREE.BoxGeometry(0.035, 0.008, 0.008), frameMat, [0, 0.025, 0.145]);
      const templeL = this.mesh(new THREE.BoxGeometry(0.008, 0.008, 0.09), frameMat, [-0.1, 0.028, 0.1]);
      const templeR = templeL.clone();
      templeR.position.x = 0.1;
      this.head.add(bridge, templeL, templeR);
    }

    if (profile.headphones) {
      const headphoneMat = this.mat('#1c2022', { metalness: 0.2, roughness: 0.6 });
      const band = this.mesh(new THREE.TorusGeometry(0.155, 0.014, 6, 18, Math.PI), headphoneMat, [0, 0.08, -0.01]);
      band.rotation.z = 0;
      this.head.add(band);
      [-1, 1].forEach((side) => {
        const cup = this.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 12), headphoneMat, [side * 0.145, -0.005, -0.005]);
        cup.rotation.z = Math.PI / 2;
        const pad = this.mesh(new THREE.TorusGeometry(0.04, 0.012, 5, 12), accent, [side * 0.165, -0.005, -0.005]);
        pad.rotation.y = Math.PI / 2;
        this.head.add(cup, pad);
      });
      const neckBand = this.mesh(new THREE.TorusGeometry(0.09, 0.014, 5, 16, Math.PI), headphoneMat, [0, 0.24, 0.02]);
      neckBand.rotation.x = Math.PI / 2.2;
      this.torso.add(neckBand);
    }

    if (profile.id === 'raka') {
      const lanyard = this.mesh(new THREE.BoxGeometry(0.012, 0.15, 0.012), accent, [0.03, 0.13, 0.145]);
      lanyard.rotation.z = 0.25;
      this.torso.add(lanyard);
      const card = this.mesh(new THREE.BoxGeometry(0.07, 0.045, 0.01), this.mat('#efe7d3'), [0.055, 0.02, 0.152]);
      this.torso.add(card);
    }
  }

  createBatikTexture(baseColor, accentColor) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.55;
    for (let row = 0; row < 8; row += 1) {
      for (let col = 0; col < 8; col += 1) {
        const x = col * 32 + (row % 2) * 16;
        const y = row * 32;
        ctx.beginPath();
        ctx.moveTo(x, y + 12);
        ctx.lineTo(x + 8, y + 4);
        ctx.lineTo(x + 16, y + 12);
        ctx.lineTo(x + 8, y + 20);
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x + 8, y + 12, 2.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 0.35;
    for (let index = 0; index < 24; index += 1) {
      ctx.beginPath();
      ctx.arc(16 + (index % 6) * 40, 32 + Math.floor(index / 6) * 48, 10, 0, Math.PI * 2);
      ctx.stroke();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 2);
    return texture;
  }

  tryLoadGLTF(url) {
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => {
        if (this.bodyPivot) this.bodyPivot.visible = false;
        this.gltfRoot = gltf.scene;
        this.gltfRoot.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });
        this.add(this.gltfRoot);
        if (gltf.animations?.length) {
          this.mixer = new THREE.AnimationMixer(this.gltfRoot);
          gltf.animations.forEach((clip) => {
            this.actions[clip.name.toLowerCase()] = this.mixer.clipAction(clip);
          });
          this.actions.idle?.play();
        }
      },
      undefined,
      () => {
        // Fallback ke avatar prosedural tetap aktif jika aset .glb gagal dimuat
      }
    );
  }

  setExpression(name = 'neutral') {
    this.expression = name;
    const isWorried = name === 'worried';
    const isHappy = name === 'happy';
    if (this.mixer && isHappy && this.actions.happy) {
      this.actions.happy.reset().play();
    }

    if (this.mouths.neutral) this.mouths.neutral.visible = !isWorried && !isHappy;
    if (this.mouths.smile) this.mouths.smile.visible = isHappy;
    if (this.mouths.worried) this.mouths.worried.visible = isWorried;

    Object.values(this.brows).forEach((brow) => {
      const side = brow.userData.side;
      if (isWorried) {
        brow.rotation.z = side * 0.36;
        brow.position.y = 0.086;
      } else if (isHappy) {
        brow.rotation.z = side * -0.12;
        brow.position.y = 0.083;
      } else {
        brow.rotation.z = side * 0.07;
        brow.position.y = 0.085;
      }
    });

    this.eyes.forEach(({ white, pupil }) => {
      white.scale.y = isHappy ? 0.58 : 0.72;
      pupil.scale.y = isHappy ? 0.72 : 1;
    });

    this.happyBounce = isHappy ? 1 : 0;
  }

  setTalking(active) {
    this.talking = Boolean(active);
    if (this.mixer) {
      const target = this.talking ? this.actions.talking : this.actions.idle;
      if (target) target.reset().play();
    }
  }

  update(delta, elapsed) {
    this.clock = elapsed;
    if (this.mixer) {
      this.mixer.update(delta);
      return;
    }
    const speed = this.reducedMotion ? 0.15 : 1;
    const breath = Math.sin(elapsed * 1.5 * speed) * 0.006;
    if (this.torso) {
      this.torso.scale.y = 1 + breath;
      this.torso.rotation.z = Math.sin(elapsed * 0.7 * speed) * 0.008;
    }

    if (this.head) {
      this.head.rotation.x = Math.sin(elapsed * 0.9 * speed) * 0.025;
      this.head.rotation.z = Math.sin(elapsed * 0.55 * speed) * 0.012;
      if (this.expression === 'happy' && !this.reducedMotion) {
        this.head.rotation.x += Math.sin(elapsed * 3.2) * 0.045 * this.happyBounce;
      }
    }

    this.arms.forEach((arm, index) => {
      const side = arm.userData.side;
      const phase = index * Math.PI;
      const idleSwing = Math.sin(elapsed * 0.8 * speed + phase) * 0.02;
      let gesture = 0;
      if (this.talking) {
        gesture = (0.12 + Math.sin(elapsed * 4.4 + phase) * 0.08) * (index === 1 ? 1.2 : 0.5);
      }
      arm.rotation.z = side * (0.08 + idleSwing + gesture * 0.4);
      arm.rotation.x = this.talking ? Math.sin(elapsed * 3.1 + phase) * 0.12 : idleSwing;
    });

    const open = this.talking ? (Math.sin(elapsed * 18) * 0.5 + 0.5) * 0.9 + 0.1 : 0;
    const activeMouth = this.mouths.smile?.visible
      ? this.mouths.smile
      : this.mouths.worried?.visible
        ? this.mouths.worried
        : this.mouths.neutral;
    if (activeMouth) {
      const baseY = activeMouth === this.mouths.neutral ? 1 : 0.7;
      activeMouth.scale.y = baseY * (1 + open * 0.8);
    }
  }
}
