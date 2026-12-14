import './styles.css';
import { Game } from './game/Game.js';
import { HUDManager } from './ui/HUDManager.js';

const canvas = document.getElementById('scene-canvas');

function isWebglAvailable() {
  try {
    const probe = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (probe.getContext('webgl2') || probe.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

function showFatalError(message) {
  const hud = new HUDManager({});
  hud.showWebglError(message);
}

if (!canvas) {
  showFatalError('Kanvas 3D tidak ditemukan. Muat ulang halaman.');
} else if (!isWebglAvailable()) {
  showFatalError('Browser ini belum mengaktifkan WebGL. Coba browser terbaru atau aktifkan akselerasi grafis.');
} else {
  try {
    new Game(canvas);
  } catch (error) {
    console.error('NetCrimp gagal dimulai:', error);
    showFatalError('Mesin 3D gagal dimulai. Muat ulang halaman atau coba browser lain.');
  }
}
