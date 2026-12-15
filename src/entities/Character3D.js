import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { USDZLoader } from 'three/examples/jsm/loaders/USDZLoader.js';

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
    this.modelRoot = null;
    this.modelAnchor = null;
    this.rig = null;
    this.talkWeight = 0;
    this.happyBounce = 0;
    this.build();
    if (profile.modelUrl) {
      this.tryLoadModel(profile.modelUrl);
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

  tryLoadModel(url) {
    const ext = url.split('?')[0].split('.').pop().toLowerCase();
    if (ext === 'usdz') {
      const loader = new USDZLoader();
      loader.load(
        url,
        (object) => this.onModelLoaded(object, object.animations || []),
        undefined,
        () => this.tryLoadFallbackModel()
      );
      return;
    }
    if (ext === 'fbx') {
      const manager = new THREE.LoadingManager();
      const textureBase = this.profile.textureBaseUrl;
      if (textureBase) {
        const fbxTextureAliases = {
          'Avatar_Girl_Catalyst_Columbina_Tex_Body_Diffuse.png': 'Avatar_Girl_Catalyst_Columbina_Tex_Body_Di.png',
          'Avatar_Girl_Catalyst_Columbina_Tex_Dress_Diffuse.png': 'Avatar_Girl_Catalyst_Columbina_Tex_Dress_D.png',
          'Avatar_Girl_Catalyst_Columbina_Tex_Face_Diffuse.png': 'Avatar_Girl_Catalyst_Columbina_Tex_Face_Di.png',
          'Avatar_Girl_Catalyst_Columbina_Tex_Hair_Diffuse.png': 'Avatar_Girl_Catalyst_Columbina_Tex_Hair_Di.png',
          'Avatar_Girl_Catalyst_Columbina_Tex_Veil_Diffuse.png': 'Avatar_Girl_Catalyst_Columbina_Tex_Veil_Di.png',
        };
        const availableFbxTextures = new Set([
          ...Object.values(fbxTextureAliases),
          'Eff_Noise_28.png',
        ]);
        const blankTex = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==';
        manager.setURLModifier((assetUrl) => {
          if (/^https?:|^data:|^blob:/.test(assetUrl)) return assetUrl;
          const clean = assetUrl.replace(/\\/g, '/');
          const file = clean.split('/').pop();
          if (/\.(png|jpg|jpeg|tga|bmp|webp)$/i.test(file)) {
            const mapped = fbxTextureAliases[file] || file;
            if (availableFbxTextures.has(mapped)) {
              return textureBase.replace(/\/?$/, '/') + mapped;
            }
            return blankTex;
          }
          return assetUrl;
        });
      }
      const loader = new FBXLoader(manager);
      loader.load(
        url,
        (object) => this.onModelLoaded(object, object.animations || []),
        undefined,
        () => this.tryLoadFallbackModel()
      );
      return;
    }
    const loader = new GLTFLoader();
    loader.load(
      url,
      (gltf) => this.onModelLoaded(gltf.scene, gltf.animations || []),
      undefined,
      () => this.tryLoadFallbackModel()
    );
  }

  tryLoadFallbackModel() {
    const fallback = this.profile.modelFallbackUrl;
    if (!fallback || fallback === this.profile.modelUrl) return;
    const ext = fallback.split('?')[0].split('.').pop().toLowerCase();
    const loader = ext === 'fbx' ? new FBXLoader() : ext === 'usdz' ? new USDZLoader() : new GLTFLoader();
    loader.load(
      fallback,
      (asset) => {
        const root = ext === 'gltf' || ext === 'glb' ? asset.scene : asset;
        const animations = asset.animations || [];
        this.onModelLoaded(root, animations);
      },
      undefined,
      () => {}
    );
  }

  onModelLoaded(root, animations) {
    if (!root) return;
    if (this.bodyPivot) this.bodyPivot.visible = false;
    if (this.modelAnchor) {
      this.remove(this.modelAnchor);
      this.modelAnchor = null;
    }
    this.modelAnchor = new THREE.Group();
    this.modelRoot = root;

    root.traverse((child) => {
      if (child.isMesh) {
        if (/^(eff_|effectmesh|eyestar)/i.test(child.name || '')) {
          child.visible = false;
          return;
        }
        child.castShadow = true;
        child.receiveShadow = true;
        child.frustumCulled = false;
        const srcMats = Array.isArray(child.material) ? child.material : [child.material];
        const mats = srcMats.map((mat) => {
          if (!mat) return mat;
          // USDZLoader sering menghasilkan material non-PBR; konversi ke MeshStandardMaterial
          // agar merespons lighting scene dan tidak jadi hitam.
          if (!mat.isMeshStandardMaterial && !mat.isMeshPhysicalMaterial) {
            const converted = new THREE.MeshStandardMaterial({
              name: mat.name || '',
              color: mat.color ? mat.color.clone() : new THREE.Color('#cfc6bd'),
              map: mat.map || null,
              normalMap: mat.normalMap || null,
              roughnessMap: mat.roughnessMap || null,
              metalnessMap: mat.metalnessMap || null,
              alphaMap: mat.alphaMap || null,
              emissive: mat.emissive ? mat.emissive.clone() : new THREE.Color('#000000'),
              emissiveMap: mat.emissiveMap || null,
              transparent: Boolean(mat.transparent),
              opacity: typeof mat.opacity === 'number' ? mat.opacity : 1,
              side: mat.side ?? THREE.FrontSide,
            });
            converted.roughness = typeof mat.roughness === 'number' ? mat.roughness : 0.85;
            converted.metalness = typeof mat.metalness === 'number' ? mat.metalness : 0.05;
            return converted;
          }
          return mat;
        });
        mats.forEach((mat) => {
          if (!mat) return;
          const name = `${mat.name || ''} ${child.name || ''}`.toLowerCase();
          const hasMap = Boolean(mat.map);
          const isHair = /hair|brow|lash|eyelash|fringe|veil/.test(name);
          const isFace = /face|eye|pupil|mouth|teeth|tongue|skin/.test(name);
          const isEye = /eye|pupil|cornea|iris/.test(name);

          if (mat.map) {
            mat.map.colorSpace = THREE.SRGBColorSpace;
            mat.map.needsUpdate = true;
          }
          if (mat.emissiveMap) {
            mat.emissiveMap.colorSpace = THREE.SRGBColorSpace;
            mat.emissiveMap.needsUpdate = true;
          }

          if (this.profile.modelTint && mat.color) {
            mat.color.lerp(new THREE.Color(this.profile.modelTint), 0.18);
          }

          // USDZ export sering datang dengan baseColor hitam/gelap -> jadikan abu hangat
          if (mat.color) {
            const lum = mat.color.r * 0.299 + mat.color.g * 0.587 + mat.color.b * 0.114;
            if (hasMap && lum < 0.18) {
              mat.color.set('#d8cfc6');
            } else if (!hasMap && lum < 0.05) {
              mat.color.set(this.profile.shirt || '#9a8d82');
            }
          }

          if ('emissive' in mat && mat.emissive) {
            if (mat.emissiveMap) {
              mat.emissive.set('#ffffff');
              mat.emissiveIntensity = 0.2;
            } else {
              mat.emissive.set('#000000');
              mat.emissiveIntensity = 0;
            }
          }

          // Alpha/cutout: pada GLTF (Valeriy) rambut/alis perlu cutout;
          // pada FBX Genshin (Columbina) channel alpha pada diffuse adalah mask specular, bukan transparansi (kecuali Veil).
          const isFbxModel = /\.fbx(\?|$)/i.test(this.profile.modelUrl || '');
          const isVeil = /veil/.test(name);
          const needsAlpha = isFbxModel
            ? isVeil
            : (mat.transparent || Boolean(mat.alphaMap) || isHair || isEye);
          if (needsAlpha) {
            mat.transparent = isFbxModel ? false : (Boolean(mat.alphaMap) || mat.transparent);
            mat.alphaTest = isVeil ? 0.25 : (isHair ? 0.22 : (isEye ? 0.02 : 0.06));
            mat.depthWrite = true;
          } else {
            mat.transparent = false;
            mat.alphaTest = 0;
            mat.depthWrite = true;
          }

          // DoubleSide hanya untuk bagian tipis agar tidak "nembus" aneh
          mat.side = (isHair || isVeil) ? THREE.DoubleSide : THREE.FrontSide;

          if ('metalness' in mat && typeof mat.metalness === 'number') {
            mat.metalness = hasMap ? Math.min(mat.metalness, 0.1) : Math.min(mat.metalness, 0.25);
          }
          if ('roughness' in mat && typeof mat.roughness === 'number') {
            mat.roughness = hasMap ? Math.max(mat.roughness, 0.68) : Math.max(mat.roughness, 0.55);
          }
          if ('envMapIntensity' in mat) mat.envMapIntensity = 0.35;

          mat.needsUpdate = true;
        });
        child.material = Array.isArray(child.material) ? mats : mats[0];
      }
    });

    this.modelAnchor.add(root);
    this.add(this.modelAnchor);
    this.normalizeLoadedModel(root);
    this.rig = null;

    if (animations?.length) {
      this.mixer = new THREE.AnimationMixer(root);
      animations.forEach((clip) => {
        this.actions[clip.name.toLowerCase()] = this.mixer.clipAction(clip);
      });
      const idle = this.actions.idle || this.actions.standby || Object.values(this.actions)[0];
      if (idle) idle.play();
    } else {
      this.rig = this.extractRig(root);
    }
  }

  extractRig(root) {
    if (!this.modelAnchor) return null;
    this.modelAnchor.updateMatrixWorld(true);

    const skeletonBones = [];
    const seen = new Set();
    root.traverse((obj) => {
      if (obj.isSkinnedMesh && obj.skeleton?.bones?.length) {
        obj.skeleton.bones.forEach((bone) => {
          if (bone && !seen.has(bone)) {
            seen.add(bone);
            skeletonBones.push(bone);
          }
        });
      }
    });
    root.traverse((obj) => {
      if (obj.isBone && !seen.has(obj)) {
        seen.add(obj);
        skeletonBones.push(obj);
      }
    });
    if (!skeletonBones.length) return null;

    const findBone = (patterns) => {
      for (const pattern of patterns) {
        const matches = skeletonBones.filter((b) => pattern.test(b.name.toLowerCase()));
        if (matches.length) {
          // Jika ada bone duplikat bernama sama (seperti Bip001_Head pada FBX),
          // pilih node paling atas yang parent-nya tidak bernama sama agar semua mesh ikut bergerak.
          const rootMost = matches.find((b) => !b.parent || b.parent.name.toLowerCase() !== b.name.toLowerCase());
          return rootMost || matches[0];
        }
      }
      return null;
    };

    const anchorWorldQuat = new THREE.Quaternion();
    this.modelAnchor.getWorldQuaternion(anchorWorldQuat);
    const anchorInvQuat = anchorWorldQuat.clone().invert();

    const makeEntry = (bone) => {
      if (!bone || !bone.parent) return null;
      const parentWorldQuat = new THREE.Quaternion();
      bone.parent.getWorldQuaternion(parentWorldQuat);
      const parentInAnchor = anchorInvQuat.clone().multiply(parentWorldQuat);
      const parentInvInAnchor = parentInAnchor.clone().invert();
      return {
        bone,
        restQuat: bone.quaternion.clone(),
        parentInAnchor,
        parentInvInAnchor,
      };
    };

    const computeRestAdduct = (upperEntry, foreEntry) => {
      if (!upperEntry || !foreEntry) return 0.24;
      const p1 = new THREE.Vector3();
      const p2 = new THREE.Vector3();
      upperEntry.bone.getWorldPosition(p1);
      foreEntry.bone.getWorldPosition(p2);
      const dx = Math.abs(p2.x - p1.x);
      const dy = Math.max(0.001, p1.y - p2.y);
      const restAngle = Math.atan2(dx, dy);
      return THREE.MathUtils.clamp(restAngle - 0.22, 0.08, 0.62);
    };

    const rig = {
      leftUpperArm: makeEntry(findBone([/bip001[_\s]*l[_\s]*upperarm/, /^left[_\s]*arm/, /upperarm[_\s]*l\b/])),
      leftForearm: makeEntry(findBone([/bip001[_\s]*l[_\s]*forearm/, /^left[_\s]*elbow/, /forearm[_\s]*l\b/])),
      leftHand: makeEntry(findBone([/bip001[_\s]*l[_\s]*hand/, /^left[_\s]*wrist/, /^hand[_\s]*l\b/])),
      rightUpperArm: makeEntry(findBone([/bip001[_\s]*r[_\s]*upperarm/, /^right[_\s]*arm/, /upperarm[_\s]*r\b/])),
      rightForearm: makeEntry(findBone([/bip001[_\s]*r[_\s]*forearm/, /^right[_\s]*elbow/, /forearm[_\s]*r\b/])),
      rightHand: makeEntry(findBone([/bip001[_\s]*r[_\s]*hand/, /^right[_\s]*wrist/, /^hand[_\s]*r\b/])),
      head: makeEntry(findBone([/bip001[_\s]*head(_\d+)?$/, /^head(_\d+)?$/])),
      spine: makeEntry(findBone([/bip001[_\s]*spine2/, /bip001[_\s]*spine1/, /^spine(_\d+)?$/])),
      restAdductL: 0.24,
      restAdductR: 0.24,
      _euler: new THREE.Euler(0, 0, 0, 'XYZ'),
      _deltaQuat: new THREE.Quaternion(),
      _tempQuat: new THREE.Quaternion(),
    };

    rig.restAdductL = computeRestAdduct(rig.leftUpperArm, rig.leftForearm);
    rig.restAdductR = computeRestAdduct(rig.rightUpperArm, rig.rightForearm);

    if (!rig.leftUpperArm && !rig.rightUpperArm) return null;
    return rig;
  }

  applyRigRotation(entry, rx, ry, rz) {
    if (!entry || !this.rig) return;
    this.rig._euler.set(rx, ry, rz);
    this.rig._deltaQuat.setFromEuler(this.rig._euler);
    entry.bone.quaternion
      .copy(entry.parentInvInAnchor)
      .multiply(this.rig._deltaQuat)
      .multiply(entry.parentInAnchor)
      .multiply(entry.restQuat);
  }

  normalizeLoadedModel(root) {
    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    if (!Number.isFinite(size.y) || size.y <= 0.0001) return;

    const targetHeight = 1.8;
    const baseScale = (this.profile.modelScale ?? 1) * (targetHeight / size.y);
    root.scale.setScalar(baseScale);

    box.setFromObject(root);
    box.getSize(size);
    box.getCenter(center);
    root.position.x += -center.x;
    root.position.z += -center.z;
    root.position.y += -box.min.y;

    const offset = this.profile.modelOffset || {};
    root.position.x += offset.x || 0;
    root.position.y += offset.y || 0;
    root.position.z += offset.z || 0;
    root.rotation.y += this.profile.modelRotationY || 0;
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
    const damp = 1 - Math.exp(-8 * Math.min(delta, 0.1));
    this.talkWeight = THREE.MathUtils.lerp(this.talkWeight, this.talking ? 1 : 0, damp);

    if (this.modelAnchor && this.modelRoot) {
      const bob = Math.sin(elapsed * 1.5 * speed) * 0.004;
      const sway = Math.sin(elapsed * 0.7 * speed) * 0.008;
      const talkNod = this.talkWeight * Math.sin(elapsed * 5.2) * 0.01;
      const happy = this.expression === 'happy' && !this.reducedMotion
        ? Math.sin(elapsed * 3.2) * 0.01 * this.happyBounce
        : 0;
      this.modelAnchor.position.y = bob + this.talkWeight * Math.abs(Math.sin(elapsed * 4.4)) * 0.003;
      this.modelAnchor.rotation.y = sway;
      this.modelAnchor.rotation.x = talkNod + happy;

      if (this.rig) {
        const w = this.reducedMotion ? this.talkWeight * 0.25 : this.talkWeight;
        const idleBreath = Math.sin(elapsed * 1.55 * speed);
        const idleSway = Math.sin(elapsed * 0.65 * speed);
        const idleArmSwing = Math.sin(elapsed * 1.15 * speed);

        // Idle pose: bahu & lengan rileks di samping badan dengan ayunan napas halus
        const idleUpperRxR = -0.06 + idleArmSwing * 0.025;
        const idleUpperRxL = -0.06 - idleArmSwing * 0.025;
        const idleUpperRzR = this.rig.restAdductR + idleBreath * 0.014;
        const idleUpperRzL = -this.rig.restAdductL - idleBreath * 0.014;
        const idleForeRxR = -0.22 + Math.sin(elapsed * 1.3 * speed + 0.6) * 0.03;
        const idleForeRxL = -0.20 + Math.sin(elapsed * 1.3 * speed + 1.2) * 0.03;
        const idleHandRx = 0.04 + Math.sin(elapsed * 1.4 * speed + 1.0) * 0.025;
        const idleHandRy = Math.sin(elapsed * 0.85 * speed) * 0.035;

        // Talking pose: gestur tangan komunikatif yang asimetris
        const talkUpperRxR = -0.34 + Math.sin(elapsed * 3.1) * 0.14;
        const talkUpperRzR = this.rig.restAdductR * 0.58 + Math.cos(elapsed * 2.3) * 0.08;
        const talkForeRxR = -0.78 + Math.sin(elapsed * 3.8 + 0.5) * 0.24;
        const talkHandRxR = -0.12 + Math.cos(elapsed * 4.1) * 0.12;
        const talkHandRyR = Math.sin(elapsed * 3.4) * 0.18;

        const talkUpperRxL = -0.22 + Math.sin(elapsed * 2.6 + 1.8) * 0.11;
        const talkUpperRzL = -this.rig.restAdductL * 0.62 - Math.cos(elapsed * 2.1 + 1.2) * 0.07;
        const talkForeRxL = -0.58 + Math.sin(elapsed * 3.3 + 2.1) * 0.18;
        const talkHandRxL = -0.08 + Math.cos(elapsed * 3.6 + 0.7) * 0.10;
        const talkHandRyL = Math.sin(elapsed * 2.9 + 1.1) * 0.15;

        this.applyRigRotation(
          this.rig.rightUpperArm,
          THREE.MathUtils.lerp(idleUpperRxR, talkUpperRxR, w),
          0,
          THREE.MathUtils.lerp(idleUpperRzR, talkUpperRzR, w)
        );
        this.applyRigRotation(
          this.rig.rightForearm,
          THREE.MathUtils.lerp(idleForeRxR, talkForeRxR, w),
          0,
          0
        );
        this.applyRigRotation(
          this.rig.rightHand,
          THREE.MathUtils.lerp(idleHandRx, talkHandRxR, w),
          THREE.MathUtils.lerp(idleHandRy, talkHandRyR, w),
          0
        );

        this.applyRigRotation(
          this.rig.leftUpperArm,
          THREE.MathUtils.lerp(idleUpperRxL, talkUpperRxL, w),
          0,
          THREE.MathUtils.lerp(idleUpperRzL, talkUpperRzL, w)
        );
        this.applyRigRotation(
          this.rig.leftForearm,
          THREE.MathUtils.lerp(idleForeRxL, talkForeRxL, w),
          0,
          0
        );
        this.applyRigRotation(
          this.rig.leftHand,
          THREE.MathUtils.lerp(idleHandRx, talkHandRxL, w),
          THREE.MathUtils.lerp(-idleHandRy, talkHandRyL, w),
          0
        );

        if (this.rig.head) {
          const idleHeadX = Math.sin(elapsed * 1.5 * speed - 0.4) * 0.022;
          const idleHeadY = Math.sin(elapsed * 0.52 * speed) * 0.045;
          const idleHeadZ = Math.sin(elapsed * 0.38 * speed) * 0.02;
          const talkHeadX = Math.sin(elapsed * 4.6) * 0.055;
          const talkHeadY = Math.sin(elapsed * 2.1) * 0.045;
          this.applyRigRotation(
            this.rig.head,
            THREE.MathUtils.lerp(idleHeadX, talkHeadX, w),
            THREE.MathUtils.lerp(idleHeadY, talkHeadY, w),
            THREE.MathUtils.lerp(idleHeadZ, 0, w)
          );
        }
        if (this.rig.spine) {
          const idleSpineX = idleBreath * 0.018;
          const idleSpineZ = idleSway * 0.015;
          const talkSpineY = Math.sin(elapsed * 1.9) * 0.03;
          this.applyRigRotation(
            this.rig.spine,
            idleSpineX,
            w * talkSpineY,
            THREE.MathUtils.lerp(idleSpineZ, 0, w)
          );
        }
      }
      return;
    }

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
