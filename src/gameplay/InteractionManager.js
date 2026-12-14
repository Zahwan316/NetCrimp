import * as THREE from 'three';

export class InteractionManager {
  constructor(options) {
    this.camera = options.camera;
    this.domElement = options.domElement;
    this.getAssemblies = options.getAssemblies;
    this.getActiveEnd = options.getActiveEnd;
    this.getTools = options.getTools || (() => null);
    this.isToolActive = options.isToolActive || (() => false);
    this.isBlocked = options.isBlocked || (() => false);
    this.onWireClick = options.onWireClick || (() => {});
    this.onWireHover = options.onWireHover || (() => {});
    this.onWireDrop = options.onWireDrop || (() => {});
    this.onToolClick = options.onToolClick || (() => {});

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDown = null;
    this.dragging = null;
    this.hovered = null;
    this.enabled = true;
    this.dropPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.806);
    this.dropPoint = new THREE.Vector3();

    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handlePointerLeave = this.handlePointerLeave.bind(this);

    this.domElement.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    this.domElement.addEventListener('pointerdown', this.handlePointerDown, { passive: true });
    this.domElement.addEventListener('pointerup', this.handlePointerUp, { passive: true });
    this.domElement.addEventListener('pointerleave', this.handlePointerLeave, { passive: true });
    this.domElement.addEventListener('pointercancel', this.handlePointerLeave, { passive: true });
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    if (!this.enabled) {
      this.cancelDrag();
      this.setHover(null);
    }
  }

  updatePointer(event) {
    const rect = this.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  pick() {
    const assemblies = this.getAssemblies();
    const targets = [];
    assemblies.forEach((assembly) => {
      if (!assembly || !assembly.stripped) return;
      assembly.wireMeshes.forEach((mesh) => {
        if (mesh.visible && mesh.scale.x > 0.4) targets.push(mesh);
      });
    });
    if (!targets.length) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(targets, false);
    return hits.length ? hits[0].object : null;
  }

  pickTool() {
    const tools = this.getTools();
    if (!tools) return null;
    const targets = [];
    tools.traverse((child) => {
      if (child.isMesh && child.userData.toolType && this.isToolActive(child.userData.toolType)) {
        targets.push(child);
      }
    });
    if (!targets.length) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(targets, false);
    return hits.length ? hits[0].object.userData.toolType : null;
  }

  setHover(hit, event) {
    if (!hit) {
      if (this.hovered) {
        this.hovered.assembly.setHoveredColor(null);
        this.hovered = null;
        this.onWireHover(null);
      }
      this.domElement.style.cursor = this.enabled ? 'grab' : 'default';
      return;
    }

    if (this.hovered?.mesh === hit) {
      if (event) this.onWireHover({ ...this.hovered, x: event.clientX, y: event.clientY });
      return;
    }

    if (this.hovered) this.hovered.assembly.setHoveredColor(null);
    const assembly = hit.userData.assembly;
    const colorId = hit.userData.colorId;
    const slot = hit.userData.slot;
    const active = this.getActiveEnd();
    const isActive = assembly.endKey === active;
    if (isActive) {
      assembly.setHoveredColor(colorId);
    }
    this.hovered = { mesh: hit, assembly, colorId, slot, isActive };
    this.domElement.style.cursor = isActive ? 'pointer' : 'not-allowed';
    this.onWireHover({
      ...this.hovered,
      x: event?.clientX || 0,
      y: event?.clientY || 0
    });
  }

  handlePointerMove(event) {
    if (!this.enabled || this.isBlocked()) {
      this.setHover(null);
      return;
    }
    this.updatePointer(event);
    if (this.dragging) {
      const deltaX = Math.abs(event.clientX - this.dragging.startX);
      const deltaY = Math.abs(event.clientY - this.dragging.startY);
      if (deltaX > 8 || deltaY > 8) {
        if (!this.dragging.moved) {
          this.dragging.moved = true;
          this.dragging.mesh.position.y = 0.018;
          this.domElement.style.cursor = 'grabbing';
        }
        if (event.pointerType !== 'touch') this.onWireHover(null);
      }
      return;
    }
    if (event.pointerType === 'touch') return;
    const toolType = this.pickTool();
    if (toolType) {
      this.setHover(null);
      this.domElement.style.cursor = 'pointer';
      return;
    }
    const hit = this.pick();
    this.setHover(hit, event);
  }

  handlePointerDown(event) {
    if (!this.enabled || this.isBlocked()) return;
    this.updatePointer(event);
    this.pointerDown = {
      x: event.clientX,
      y: event.clientY,
      time: performance.now(),
      pointerType: event.pointerType
    };
    const hit = this.pick();
    if (hit) {
      this.setHover(hit, event);
      const assembly = hit.userData.assembly;
      const isActive = assembly.endKey === this.getActiveEnd();
      if (isActive) {
        this.dragging = {
          mesh: hit,
          assembly,
          colorId: hit.userData.colorId,
          fromSlot: hit.userData.slot,
          startX: event.clientX,
          startY: event.clientY,
          moved: false
        };
      }
    }
  }

  handlePointerUp(event) {
    if (!this.enabled || this.isBlocked()) {
      this.cancelDrag();
      return;
    }
    const dragging = this.dragging;
    this.dragging = null;
    if (dragging) {
      dragging.mesh.position.y = 0;
      this.domElement.style.cursor = 'pointer';
    }
    if (!this.pointerDown) {
      this.cancelDrag();
      return;
    }

    const deltaX = Math.abs(event.clientX - this.pointerDown.x);
    const deltaY = Math.abs(event.clientY - this.pointerDown.y);
    const duration = performance.now() - this.pointerDown.time;
    const wasTap = deltaX < 12 && deltaY < 12 && duration < 900;
    this.pointerDown = null;

    if (dragging?.moved) {
      this.updatePointer(event);
      this.raycaster.setFromCamera(this.pointer, this.camera);
      if (this.raycaster.ray.intersectPlane(this.dropPlane, this.dropPoint)) {
        const toSlot = dragging.assembly.getSlotFromWorldPosition(this.dropPoint);
        if (toSlot !== dragging.fromSlot) {
          this.onWireDrop({
            assembly: dragging.assembly,
            colorId: dragging.colorId,
            fromSlot: dragging.fromSlot,
            toSlot
          });
        }
      }
      return;
    }
    if (!wasTap) return;

    this.updatePointer(event);
    const toolType = this.pickTool();
    if (toolType) {
      this.onToolClick(toolType);
      return;
    }
    const hit = this.pick();
    if (!hit) return;
    const assembly = hit.userData.assembly;
    this.onWireClick({
      assembly,
      colorId: hit.userData.colorId,
      slot: hit.userData.slot,
      isActive: assembly.endKey === this.getActiveEnd()
    });
  }

  cancelDrag() {
    if (this.dragging) {
      this.dragging.mesh.position.y = 0;
      this.dragging = null;
    }
    this.pointerDown = null;
  }

  handlePointerLeave() {
    this.cancelDrag();
    this.setHover(null);
  }

  dispose() {
    this.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.domElement.removeEventListener('pointerleave', this.handlePointerLeave);
    this.domElement.removeEventListener('pointercancel', this.handlePointerLeave);
  }
}
