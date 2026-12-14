import * as THREE from 'three';
import { WIRE_COLORS, STANDARDS } from '../gameplay/CableValidator.js';

const SLOT_SPACING = 0.052;
const WIRE_RADIUS = 0.0105;

export class CableAssembly3D extends THREE.Group {
  constructor(options = {}) {
    super();
    this.endKey = options.endKey || 'A';
    this.order = options.order ? [...options.order] : [...STANDARDS.T568B];
    this.active = false;
    this.stripped = false;
    this.crimped = false;
    this.stripping = false;
    this.stripClock = 0;
    this.crimpClock = 0;
    this.selectedColorId = null;
    this.hoveredColorId = null;
    this.wireMeshes = [];
    this.wireByColor = new Map();
    this.pops = new Map();

    this.position.set(options.x || 0, 0.806, options.z || 0);
    this.name = `cable-end-${this.endKey}`;

    this.build();
    this.setOrder(this.order, { silent: true });
    this.setActive(false);
  }

  build() {
    this.slotGeometries = [];
    for (let slot = 0; slot < 8; slot += 1) {
      const x = (slot - 3.5) * SLOT_SPACING;
      const curve = new THREE.CatmullRomCurve3(
        [
          new THREE.Vector3(x * 0.18, 0.022, -0.22),
          new THREE.Vector3(x * 0.42, 0.026, -0.1),
          new THREE.Vector3(x * 0.82, 0.028, 0.015),
          new THREE.Vector3(x, 0.028, 0.13)
        ],
        false,
        'catmullrom',
        0.38
      );
      this.slotGeometries.push(new THREE.TubeGeometry(curve, 18, WIRE_RADIUS, 6, false));
    }

    this.wiresGroup = new THREE.Group();
    this.wiresGroup.visible = false;
    this.add(this.wiresGroup);

    Object.values(WIRE_COLORS).forEach((wire) => {
      const material = this.createWireMaterial(wire);
      const mesh = new THREE.Mesh(this.slotGeometries[0], material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.type = 'wire';
      mesh.userData.colorId = wire.id;
      mesh.userData.assembly = this;
      mesh.userData.slot = 0;
      this.wiresGroup.add(mesh);
      this.wireMeshes.push(mesh);
      this.wireByColor.set(wire.id, mesh);
    });

    this.buildSheath();
    this.buildConnector();
    this.buildLabels();
    this.buildActiveRing();
  }

  buildSheath() {
    this.sheathGroup = new THREE.Group();
    this.sheathGroup.position.set(0, 0.026, 0);
    this.add(this.sheathGroup);

    const jacketMaterial = new THREE.MeshStandardMaterial({
      color: '#62685d',
      roughness: 0.78,
      metalness: 0.02,
      transparent: true,
      opacity: 1
    });
    this.jacketMaterial = jacketMaterial;

    const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.078, 0.4, 16), jacketMaterial);
    jacket.rotation.x = Math.PI / 2;
    jacket.position.z = -0.33;
    jacket.castShadow = true;
    jacket.receiveShadow = true;

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.092, 0.086, 0.06, 16),
      new THREE.MeshStandardMaterial({ color: '#7a8074', roughness: 0.62 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.z = -0.11;

    const cutRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.079, 0.006, 5, 20),
      new THREE.MeshStandardMaterial({ color: '#d6c9a5', roughness: 0.5 })
    );
    cutRing.position.z = -0.125;

    const ripcord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.004, 0.004, 0.3, 4),
      new THREE.MeshStandardMaterial({ color: '#d9d0bb', roughness: 0.9 })
    );
    ripcord.rotation.x = Math.PI / 2;
    ripcord.position.set(0.048, 0.055, -0.3);

    this.sheathGroup.add(jacket, collar, cutRing, ripcord);
  }

  buildConnector() {
    this.connectorGroup = new THREE.Group();
    this.connectorGroup.position.set(0, 0.036, 0.275);
    this.add(this.connectorGroup);

    const shellMaterial = new THREE.MeshPhysicalMaterial({
      color: '#c7ded1',
      roughness: 0.15,
      metalness: 0.05,
      clearcoat: 0.65,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: 0.45,
      depthWrite: false
    });
    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.075, 0.23), shellMaterial);
    shell.castShadow = true;
    shell.receiveShadow = false;
    this.connectorGroup.add(shell);

    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.452, 0.077, 0.232)),
      new THREE.LineBasicMaterial({ color: '#d9e8df', transparent: true, opacity: 0.55 })
    );
    this.connectorGroup.add(edges);

    const clip = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.012, 0.09),
      new THREE.MeshStandardMaterial({ color: '#b9c9be', roughness: 0.3, transparent: true, opacity: 0.5 })
    );
    clip.position.set(0, -0.043, -0.06);
    this.connectorGroup.add(clip);

    const pinMaterial = new THREE.MeshStandardMaterial({
      color: '#d8ad4f',
      roughness: 0.28,
      metalness: 0.85
    });

    for (let slot = 0; slot < 8; slot += 1) {
      const x = (slot - 3.5) * SLOT_SPACING;
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.013, 0.008, 0.14), pinMaterial);
      pin.position.set(x, 0.012, 0.04);
      this.connectorGroup.add(pin);
    }

    this.crimpBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.012, 0.045),
      new THREE.MeshStandardMaterial({ color: '#b8c7bc', roughness: 0.3, metalness: 0.45 })
    );
    this.crimpBar.position.set(0, 0.052, -0.085);
    this.connectorGroup.add(this.crimpBar);

    const label = new THREE.Mesh(
      new THREE.PlaneGeometry(0.1, 0.04),
      new THREE.MeshBasicMaterial({
        map: this.createLabelTexture(this.endKey),
        transparent: true
      })
    );
    label.position.set(0, 0.006, 0.117);
    this.connectorGroup.add(label);
  }

  buildLabels() {
    const texture = this.createEndLabelTexture(this.endKey);
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: false,
      depthWrite: false
    });
    this.labelMaterial = material;
    this.labelSprite = new THREE.Sprite(material);
    this.labelSprite.scale.set(0.28, 0.11, 1);
    this.labelSprite.position.set(0, 0.29, 0.06);
    this.labelSprite.renderOrder = 10;
    this.add(this.labelSprite);
  }

  buildActiveRing() {
    const points = [];
    const x = 0.245;
    const zBack = -0.57;
    const zFront = 0.36;
    points.push(new THREE.Vector3(-x, 0.006, zBack));
    points.push(new THREE.Vector3(x, 0.006, zBack));
    points.push(new THREE.Vector3(x, 0.006, zFront));
    points.push(new THREE.Vector3(-x, 0.006, zFront));
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    this.activeRingMaterial = new THREE.LineBasicMaterial({
      color: '#f0a63a',
      transparent: true,
      opacity: 0.9
    });
    this.activeRing = new THREE.LineLoop(geometry, this.activeRingMaterial);
    this.activeRing.visible = false;
    this.add(this.activeRing);

    const fill = new THREE.Mesh(
      new THREE.PlaneGeometry(x * 2, zFront - zBack),
      new THREE.MeshBasicMaterial({
        color: '#f0a63a',
        transparent: true,
        opacity: 0.035,
        depthWrite: false
      })
    );
    fill.rotation.x = -Math.PI / 2;
    fill.position.set(0, 0.004, (zBack + zFront) / 2);
    fill.visible = false;
    this.activeFill = fill;
    this.add(fill);
  }

  createWireMaterial(wire) {
    if (!wire.stripe) {
      return new THREE.MeshStandardMaterial({
        color: wire.primary,
        roughness: 0.52,
        metalness: 0.02
      });
    }

    const canvas = document.createElement('canvas');
    canvas.width = 96;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = wire.primary;
    ctx.fillRect(0, 0, 96, 96);
    ctx.strokeStyle = wire.stripe;
    ctx.lineWidth = 22;
    for (let offset = -96; offset < 192; offset += 52) {
      ctx.beginPath();
      ctx.moveTo(offset, 96);
      ctx.lineTo(offset + 96, 0);
      ctx.stroke();
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(4, 1);
    texture.anisotropy = 4;

    return new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.52,
      metalness: 0.02
    });
  }

  createLabelTexture(endKey) {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 128);
    ctx.fillStyle = '#f0a63a';
    ctx.fillRect(0, 90, 256, 5);
    ctx.fillStyle = '#f2efe4';
    ctx.font = '800 82px "DejaVu Sans Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(endKey, 128, 58);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  createEndLabelTexture(endKey) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 512, 192);
    ctx.fillStyle = 'rgba(15,18,12,0.82)';
    ctx.fillRect(6, 6, 500, 180);
    ctx.strokeStyle = '#f0a63a';
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, 500, 180);
    ctx.fillStyle = '#f0a63a';
    ctx.font = '700 48px "DejaVu Sans Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`UJUNG ${endKey}`, 256, 108);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  setOrder(order, options = {}) {
    if (!Array.isArray(order) || order.length !== 8) return;
    this.order = [...order];

    this.order.forEach((colorId, slot) => {
      const mesh = this.wireByColor.get(colorId);
      if (!mesh) return;
      mesh.geometry = this.slotGeometries[slot];
      mesh.userData.slot = slot;
      mesh.userData.colorId = colorId;
      if (!options.silent) {
        this.pops.set(colorId, 0.045);
      }
    });

    if (!options.silent) {
      this.refreshSelectionVisual();
    }
  }

  getOrder() {
    return [...this.order];
  }

  swapSlots(slotA, slotB) {
    if (slotA === slotB) return false;
    if (slotA < 0 || slotA > 7 || slotB < 0 || slotB > 7) return false;
    const next = [...this.order];
    [next[slotA], next[slotB]] = [next[slotB], next[slotA]];
    this.setOrder(next);
    return true;
  }

  getWireAtSlot(slot) {
    return this.order[slot] || null;
  }

  getSlotFromWorldPosition(worldPoint) {
    const local = this.worldToLocal(worldPoint.clone());
    const raw = Math.round(local.x / SLOT_SPACING + 3.5);
    return Math.max(0, Math.min(7, raw));
  }

  selectByColor(colorId) {
    this.selectedColorId = colorId;
    this.refreshSelectionVisual();
  }

  clearSelection() {
    this.selectedColorId = null;
    this.refreshSelectionVisual();
  }

  setHoveredColor(colorId) {
    this.hoveredColorId = colorId;
    this.refreshSelectionVisual();
  }

  refreshSelectionVisual() {
    this.wireMeshes.forEach((mesh) => {
      const colorId = mesh.userData.colorId;
      const material = mesh.material;
      const isSelected = colorId === this.selectedColorId;
      const isHovered = colorId === this.hoveredColorId;
      material.emissive = material.emissive || new THREE.Color();
      if (isSelected) {
        material.emissive.set('#f0a63a');
        material.emissiveIntensity = 0.55;
        if (!this.pops.has(colorId)) mesh.position.y = 0.016;
      } else if (isHovered && this.active) {
        material.emissive.set('#f0a63a');
        material.emissiveIntensity = 0.2;
        if (!this.pops.has(colorId)) mesh.position.y = 0.005;
      } else {
        material.emissive.set('#000000');
        material.emissiveIntensity = 0;
        if (!this.pops.has(colorId)) mesh.position.y = 0;
      }
    });
  }

  setActive(active) {
    this.active = Boolean(active);
    this.activeRing.visible = this.active;
    this.activeFill.visible = this.active;
    this.labelMaterial.opacity = this.active ? 1 : 0.48;
    this.labelMaterial.color = new THREE.Color(this.active ? '#ffffff' : '#a9ad9c');
    this.activeRingMaterial.color = new THREE.Color('#f0a63a');
    if (!this.active) {
      this.hoveredColorId = null;
      this.refreshSelectionVisual();
    }
  }

  setVisibleForState() {
    this.wiresGroup.visible = this.stripped;
  }

  startStrip() {
    if (this.stripped || this.stripping) return;
    this.stripping = true;
    this.stripClock = 0;
    this.wiresGroup.visible = true;
    this.wireMeshes.forEach((mesh) => {
      mesh.scale.setScalar(0.01);
    });
  }

  setCrimped(value) {
    this.crimped = Boolean(value);
    if (!this.crimped) {
      this.crimpBar.position.y = 0.052;
      this.connectorGroup.position.z = 0.275;
    } else {
      this.connectorGroup.position.z = 0.225;
    }
  }

  startCrimp() {
    if (this.crimped) return;
    this.crimpClock = 0.001;
    this.crimped = true;
    this.connectorGroup.position.z = 0.225;
  }

  update(delta, elapsed) {
    if (this.stripping) {
      this.stripClock += delta;
      const t = Math.min(1, this.stripClock / 0.85);
      const eased = 1 - Math.pow(1 - t, 3);
      this.sheathGroup.position.z = -eased * 0.28;
      this.jacketMaterial.opacity = Math.max(0, 1 - eased * 1.35);
      this.wireMeshes.forEach((mesh) => {
        const scale = Math.min(1, t * 2.4);
        mesh.scale.setScalar(Math.max(0.01, scale));
      });
      if (t >= 1) {
        this.stripping = false;
        this.stripped = true;
        this.sheathGroup.visible = false;
        this.wireMeshes.forEach((mesh) => {
          mesh.scale.setScalar(1);
        });
      }
    }

    if (this.crimpClock > 0) {
      this.crimpClock += delta;
      const t = Math.min(1, this.crimpClock / 0.22);
      const pressed = Math.sin(t * Math.PI);
      this.crimpBar.position.y = 0.052 - pressed * 0.022;
      if (t >= 1) {
        this.crimpClock = 0;
        this.crimpBar.position.y = 0.03;
      }
    }

    this.pops.forEach((value, colorId) => {
      const next = Math.max(0, value - delta * 0.6);
      const mesh = this.wireByColor.get(colorId);
      if (mesh) {
        mesh.position.y = next;
        mesh.rotation.z = next * 1.4;
      }
      if (next <= 0.001) {
        if (mesh) {
          mesh.position.y = colorId === this.selectedColorId ? 0.016 : 0;
          mesh.rotation.z = 0;
        }
        this.pops.delete(colorId);
      } else {
        this.pops.set(colorId, next);
      }
    });

    if (this.active && !this.stripping) {
      this.activeRingMaterial.opacity = 0.65 + Math.sin(elapsed * 2.4) * 0.2;
    }
  }

  dispose() {
    this.slotGeometries.forEach((geometry) => geometry.dispose());
    this.wireMeshes.forEach((mesh) => {
      mesh.material.dispose();
      if (mesh.material.map) mesh.material.map.dispose();
    });
  }
}

export function createScrambledOrder(seed = 1) {
  const ids = Object.keys(WIRE_COLORS);
  let state = seed * 9301 + 49297;
  const random = () => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };

  let order = [...ids];
  for (let attempt = 0; attempt < 20; attempt += 1) {
    order = [...ids];
    for (let index = order.length - 1; index > 0; index -= 1) {
      const swapIndex = Math.floor(random() * (index + 1));
      [order[index], order[swapIndex]] = [order[swapIndex], order[index]];
    }
    const isStandard =
      order.every((id, index) => id === STANDARDS.T568A[index]) ||
      order.every((id, index) => id === STANDARDS.T568B[index]);
    if (!isStandard) return order;
  }
  return order;
}
