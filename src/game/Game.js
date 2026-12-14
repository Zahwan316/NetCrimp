import * as THREE from 'three';
import { SceneManager } from '../core/SceneManager.js';
import { CameraController } from '../core/CameraController.js';
import { AudioManager } from '../core/AudioManager.js';
import { Character3D } from '../entities/Character3D.js';
import { CableAssembly3D, createScrambledOrder } from '../entities/CableAssembly3D.js';
import { Tools3D } from '../entities/Tools3D.js';
import { InteractionManager } from '../gameplay/InteractionManager.js';
import { validateCable, STANDARDS } from '../gameplay/CableValidator.js';
import { CHAPTERS, CHARACTER_PROFILES } from '../data/chaptersData.js';
import { HUDManager } from '../ui/HUDManager.js';

export const STATES = {
  TITLE: 'TITLE_SCREEN',
  STORY_INTRO: 'STORY_INTRO',
  CABLE_TYPE_SELECTION: 'CABLE_TYPE_SELECTION',
  STRIPPING: 'STRIPPING',
  SORTING_END_A: 'SORTING_END_A',
  CRIMPING_END_A: 'CRIMPING_END_A',
  SORTING_END_B: 'SORTING_END_B',
  CRIMPING_END_B: 'CRIMPING_END_B',
  TESTING: 'TESTING',
  STORY_OUTRO: 'STORY_OUTRO',
  QUIZ: 'QUIZ',
  RESULT: 'RESULT'
};

const PROGRESS_KEY = 'netcrimp.progress.v1';
const AUDIO_KEY = 'netcrimp.audio.v1';

const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.state = STATES.TITLE;
    this.session = 0;
    this.busy = false;
    this.activeEnd = 'A';
    this.assemblies = [];
    this.characters = [];
    this.chapter = null;
    this.chapterIndex = 0;
    this.quizCorrect = false;
    this.failedTests = 0;
    this.testAttempts = 0;
    this.hintUsed = false;
    this.typeFirstTry = null;
    this.selectedCableType = null;
    this.cableStripped = false;
    this.lastResult = null;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    this.sceneManager = new SceneManager(canvas);
    this.cameraController = new CameraController(this.sceneManager.camera, {
      reducedMotion: this.reducedMotion
    });
    this.audio = new AudioManager();
    this.progress = this.loadProgress();
    this.muted = window.localStorage.getItem(AUDIO_KEY) === 'muted';
    this.audio.setMuted(this.muted);

    this.hud = new HUDManager({
      onStart: () => this.startCampaign(),
      onOpenChapters: () => this.hud.openChapters(),
      onToggleAudio: () => this.toggleAudio(),
      onResetCamera: () => {
        this.audio.click();
        this.cameraController.resetCurrent();
      },
      onChooseCableType: (type) => this.chooseCableType(type),
      onPrimaryAction: () => this.handlePrimaryAction(),
      onPinSwap: (slotA, slotB) => this.swapActiveWires(slotA, slotB),
      onPinSelect: (slot, colorId) => this.highlightActiveWire(colorId),
      onPinDeselect: () => this.clearActiveWireSelection(),
      onOpenHint: () => this.hud.openHint(),
      onHintUsed: () => {
        this.hintUsed = true;
        this.audio.click();
      },
      onTypeTick: () => this.audio.typeBlip()
    });
    this.hud.updateAudioButton(this.muted);

    this.setupInteraction();
    this.setupTitleScene();
    this.refreshTitle();
    this.cameraController.startTitleOrbit();
    this.hud.updateAudioButton(this.muted);

    this.lastTime = performance.now();
    this.animate = this.animate.bind(this);
    this.handleVisibility = this.handleVisibility.bind(this);
    document.addEventListener('visibilitychange', this.handleVisibility);
    canvas.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      this.hud.showToast('Konteks 3D terputus. Muat ulang halaman untuk melanjutkan.');
    });

    window.setTimeout(() => this.hud.bootDone(), 450);
    window.requestAnimationFrame(this.animate);
  }

  setupInteraction() {
    this.interaction = new InteractionManager({
      camera: this.sceneManager.camera,
      domElement: this.canvas,
      getAssemblies: () => this.assemblies,
      getActiveEnd: () => this.activeEnd,
      getTools: () => this.tools,
      isToolActive: (toolType) => {
        if (this.busy) return false;
        if (toolType === 'stripper') return this.state === STATES.STRIPPING;
        if (toolType === 'crimper') {
          return this.state === STATES.CRIMPING_END_A || this.state === STATES.CRIMPING_END_B;
        }
        if (toolType === 'tester') return this.state === STATES.TESTING;
        return false;
      },
      isBlocked: () =>
        this.state === STATES.TITLE ||
        this.hud.isModalOpen() ||
        this.hud.isDialogActive() ||
        (!this.isSorting() &&
          this.state !== STATES.STRIPPING &&
          this.state !== STATES.CRIMPING_END_A &&
          this.state !== STATES.CRIMPING_END_B &&
          this.state !== STATES.TESTING),
      onToolClick: (toolType) => {
        if (toolType === 'stripper' && this.state === STATES.STRIPPING) {
          this.performStripping();
        } else if (
          toolType === 'crimper' &&
          (this.state === STATES.CRIMPING_END_A || this.state === STATES.CRIMPING_END_B)
        ) {
          this.performCrimp(this.activeEnd);
        } else if (toolType === 'tester' && this.state === STATES.TESTING) {
          this.runLanTest();
        }
      },
      onWireClick: (info) => {
        if (!this.isSorting()) return;
        this.hud.handleWireClick(info);
      },
      onWireDrop: ({ assembly, fromSlot, toSlot }) => {
        if (!this.isSorting() || assembly.endKey !== this.activeEnd) return;
        this.swapActiveWires(fromSlot, toSlot);
      },
      onWireHover: (info) => {
        if (!this.isSorting()) {
          this.hud.hideWireTooltip();
          return;
        }
        this.hud.handleWireHover(info);
      }
    });
    this.interaction.setEnabled(false);
  }

  handleVisibility() {
    if (!document.hidden) this.lastTime = performance.now();
  }

  loadProgress() {
    try {
      const raw = window.localStorage.getItem(PROGRESS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  }

  saveProgress() {
    try {
      window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(this.progress));
    } catch {
      this.hud.showToast('Progres tidak dapat disimpan di browser ini.');
    }
  }

  refreshTitle() {
    this.hud.showTitle({
      chapters: CHAPTERS,
      progress: this.progress,
      onSelect: (index) => this.loadChapter(index)
    });
  }

  startCampaign() {
    this.audio.ensure();
    this.audio.click();
    let target = CHAPTERS.findIndex((chapter) => !(this.progress[chapter.id]?.stars > 0));
    if (target === -1) target = 0;
    this.loadChapter(target);
  }

  getUnlocked(index) {
    if (index === 0) return true;
    const previous = CHAPTERS[index - 1];
    return (this.progress[previous.id]?.stars || 0) > 0;
  }

  async loadChapter(index) {
    if (!this.getUnlocked(index)) {
      this.hud.showToast('Chapter ini masih terkunci. Selesaikan chapter sebelumnya dulu.');
      return;
    }
    this.session += 1;
    const token = this.session;
    this.busy = false;
    this.chapterIndex = index;
    this.chapter = CHAPTERS[index];
    this.state = STATES.STORY_INTRO;
    this.activeEnd = 'A';
    this.typeFirstTry = null;
    this.selectedCableType = null;
    this.cableStripped = false;
    this.quizCorrect = false;
    this.failedTests = 0;
    this.testAttempts = 0;
    this.hintUsed = false;
    this.lastResult = null;
    this.audio.click();
    this.hud.closeModal({ silent: true });
    this.hud.clearPinSelection();
    this.hud.hideWireTooltip();
    this.hud.closePinPanel();
    this.hud.setSortButtonVisible(false);
    this.hud.setPrimaryAction({ visible: false });
    this.cameraController.stopTitleOrbit();
    this.disposeChapterGroup();

    this.chapterGroup = new THREE.Group();
    this.sceneManager.add(this.chapterGroup);
    this.assemblies = [];
    this.characters = [];
    this.clientChar = null;
    this.mentorChar = null;
    this.sceneManager.workshop.setGuideCard(this.chapter.guideCard);
    this.hud.enterChapter(this.chapter);
    this.hud.hideSteps();

    if (this.chapter.client) {
      this.clientChar = new Character3D(this.chapter.client, {
        x: 0,
        z: -1.2,
        rotationY: 0,
        reducedMotion: this.reducedMotion
      });
      this.chapterGroup.add(this.clientChar);
      this.characters.push(this.clientChar);
    }

    this.mentorChar = new Character3D(this.chapter.mentor, {
      x: -1.12,
      z: -0.82,
      rotationY: 0.2,
      reducedMotion: this.reducedMotion
    });
    this.chapterGroup.add(this.mentorChar);
    this.characters.push(this.mentorChar);

    const orderA = createScrambledOrder(index * 17 + 3);
    const orderB = createScrambledOrder(index * 23 + 11);
    this.assemblyA = new CableAssembly3D({ endKey: 'A', x: -0.48, order: orderA });
    this.assemblyB = new CableAssembly3D({ endKey: 'B', x: 0.48, order: orderB });
    this.assemblies = [this.assemblyA, this.assemblyB];
    this.chapterGroup.add(this.assemblyA, this.assemblyB);

    this.tools = new Tools3D({ reducedMotion: this.reducedMotion });
    this.chapterGroup.add(this.tools);
    this.interaction.setEnabled(false);
    this.cameraController.focusSpeaker(this.chapter.intro[0].speaker);

    await wait(120);
    if (token !== this.session) return;
    this.playDialogue(this.chapter.intro, () => this.beginCableSelection());
  }

  playDialogue(lines, onComplete) {
    this.hud.showDialog(lines, {
      onLine: (line) => this.handleDialogueLine(line),
      onComplete: () => {
        this.stopAllTalking();
        onComplete();
      }
    });
  }

  handleDialogueLine(line) {
    this.characters.forEach((character) => character.setTalking(false));
    const speaker =
      line.speaker === 'client' ? this.clientChar : this.mentorChar;
    if (speaker) {
      speaker.setExpression(line.expression || 'neutral');
      speaker.setTalking(true);
    }
    this.tools?.setHighlightedTool(line.focusTool || null);
    if (line.focusTool) {
      this.cameraController.setPreset('CAM_WORKBENCH_OVERVIEW');
    } else {
      this.cameraController.focusSpeaker(line.speaker);
    }
    this.audio.clickCable();
  }

  stopAllTalking() {
    this.characters.forEach((character) => character.setTalking(false));
    this.tools?.setHighlightedTool(null);
  }

  beginCableSelection() {
    this.state = STATES.CABLE_TYPE_SELECTION;
    this.busy = false;
    this.activeEnd = 'A';
    this.interaction.setEnabled(false);
    this.hud.showWorkbench();
    this.hud.showChoiceTray(true);
    this.hud.showAssemblyActions(false);
    this.hud.setSortButtonVisible(false);
    this.hud.setStep('type');
    this.hud.setStatus('Analisis kasus', 'Baca catatan klien, lalu pilih tipe kabel yang sesuai.');
    this.cameraController.setPreset('CAM_WORKBENCH_OVERVIEW');
    this.sceneManager.workshop.setGuideCard(this.chapter.guideCard);
  }

  chooseCableType(type) {
    if (this.state !== STATES.CABLE_TYPE_SELECTION) return;
    if (type !== 'straight' && type !== 'crossover') return;
    this.audio.select();
    this.selectedCableType = type;
    if (this.typeFirstTry === null) {
      this.typeFirstTry = type === this.chapter.requiredType;
    }
    this.hud.showChoiceTray(false);
    this.hud.showAssemblyActions(true);

    if (this.cableStripped) {
      this.assemblyA.setCrimped(false);
      this.assemblyB.setCrimped(false);
      this.tools.resetLeds();
      this.beginSorting('A');
      return;
    }

    this.state = STATES.STRIPPING;
    this.interaction.setEnabled(true);
    this.tools.setHighlightedTool('stripper');
    this.hud.setStep('strip');
    this.hud.setStatus(
      `Tipe ${type === 'straight' ? 'Straight-Through' : 'Crossover'} dipilih`,
      'Klik alat stripper oranye di meja atau tekan tombol Kupas Kabel.'
    );
    this.hud.setPrimaryAction({ label: 'Kupas Kabel', visible: true, disabled: false });
    this.hud.setSortButtonVisible(false);
    this.cameraController.setPreset('CAM_WORKBENCH_OVERVIEW');
  }

  handlePrimaryAction() {
    this.audio.ensure();
    switch (this.state) {
      case STATES.STRIPPING:
        this.performStripping();
        break;
      case STATES.SORTING_END_A:
        this.startCrimpPhase('A');
        break;
      case STATES.CRIMPING_END_A:
        this.performCrimp('A');
        break;
      case STATES.SORTING_END_B:
        this.startCrimpPhase('B');
        break;
      case STATES.CRIMPING_END_B:
        this.performCrimp('B');
        break;
      case STATES.TESTING:
        this.runLanTest();
        break;
      default:
        this.audio.click();
        break;
    }
  }

  async performStripping() {
    if (this.busy) return;
    const token = this.session;
    this.busy = true;
    this.tools.setHighlightedTool(null);
    this.hud.setPrimaryAction({ label: 'Mengupas...', disabled: true, visible: true });
    this.hud.setStatus('Mengupas jaket kabel', 'Alat stripper sedang memotong jaket luar UTP.');
    this.audio.strip();
    this.assemblyA.startStrip();
    this.assemblyB.startStrip();
    this.tools.playStrip('A');
    window.setTimeout(() => this.tools.playStrip('B'), 320);
    this.cableStripped = true;
    await wait(1150);
    if (token !== this.session) return;
    this.busy = false;
    this.beginSorting('A');
  }

  beginSorting(endKey) {
    const token = this.session;
    this.state = endKey === 'A' ? STATES.SORTING_END_A : STATES.SORTING_END_B;
    this.activeEnd = endKey;
    this.busy = false;
    this.interaction.setEnabled(true);
    this.assemblyA.setActive(endKey === 'A');
    this.assemblyB.setActive(endKey === 'B');
    this.cameraController.setPreset(
      endKey === 'A' ? 'CAM_WORKBENCH_END_A' : 'CAM_WORKBENCH_END_B'
    );
    this.clearActiveWireSelection();
    this.hud.clearPinSelection();
    const activeAssembly = endKey === 'A' ? this.assemblyA : this.assemblyB;
    this.hud.updatePinPanel({ endKey, order: activeAssembly.getOrder() });
    this.hud.showWorkbench();
    this.hud.showAssemblyActions(true);
    this.hud.setSortButtonVisible(true);
    this.hud.setStep(endKey === 'A' ? 'sortA' : 'sortB');
    this.hud.setPrimaryAction({
      label: `Selesai Urutkan Ujung ${endKey}`,
      visible: true,
      disabled: false
    });
    this.hud.setStatus(
      `Ujung ${endKey} aktif`,
      'Klik dua kabel untuk menukar posisi, atau buka Susun via Daftar.'
    );
    this.cameraController.setPreset(
      endKey === 'A' ? 'CAM_WORKBENCH_END_A' : 'CAM_WORKBENCH_END_B'
    );
    this.sceneManager.workshop.setGuideCard(this.chapter.guideCard);
    this.hud.showToast(`Sekarang susun urutan warna Ujung ${endKey}.`, 2100);
    if (token !== this.session) return;
  }

  startCrimpPhase(endKey) {
    this.state = endKey === 'A' ? STATES.CRIMPING_END_A : STATES.CRIMPING_END_B;
    this.interaction.setEnabled(true);
    this.tools.setHighlightedTool('crimper');
    this.hud.hideWireTooltip();
    this.hud.closePinPanel();
    this.hud.clearPinSelection();
    this.hud.setSortButtonVisible(false);
    this.clearActiveWireSelection();
    this.assemblyA.setActive(endKey === 'A');
    this.assemblyB.setActive(endKey === 'B');
    this.cameraController.setPreset(
      endKey === 'A' ? 'CAM_WORKBENCH_END_A' : 'CAM_WORKBENCH_END_B'
    );
    this.hud.setStep(endKey === 'A' ? 'sortA' : 'sortB');
    this.hud.setPrimaryAction({
      label: `Tekan Tang Crimping Ujung ${endKey}`,
      visible: true,
      disabled: false
    });
    this.hud.setStatus(
      `Siap crimping Ujung ${endKey}`,
      'Pastikan konektor RJ45 sudah masuk, lalu tekan tang crimping.'
    );
    this.audio.click();
  }

  async performCrimp(endKey) {
    if (this.busy) return;
    const token = this.session;
    this.busy = true;
    this.tools.setHighlightedTool(null);
    this.hud.setPrimaryAction({ label: 'Menjepit...', visible: true, disabled: true });
    this.hud.setStatus('Crimping', `Tang crimping menjepit pin konektor Ujung ${endKey}.`);
    const assembly = endKey === 'A' ? this.assemblyA : this.assemblyB;
    assembly.startCrimp();
    window.setTimeout(() => this.audio.crimp(), 240);
    await this.tools.playCrimp(endKey);
    if (token !== this.session) return;
    this.busy = false;

    if (endKey === 'A') {
      this.hud.setStatus('Ujung A selesai', 'Lanjut ke Ujung B.');
      this.beginSorting('B');
    } else {
      this.assemblyA.setActive(false);
      this.assemblyB.setActive(false);
      this.activeEnd = 'A';
      this.state = STATES.TESTING;
      this.interaction.setEnabled(true);
      this.tools.setHighlightedTool('tester');
      this.hud.closePinPanel();
      this.hud.setSortButtonVisible(false);
      this.hud.showWorkbench();
      this.hud.showAssemblyActions(true);
      this.hud.setStep('test');
      this.hud.setPrimaryAction({
        label: 'Uji dengan LAN Tester',
        visible: true,
        disabled: false
      });
      this.hud.setStatus(
        'Kedua ujung terpasang',
        'Hubungkan ke LAN tester dan jalankan pemeriksaan kontinuitas.'
      );
      this.cameraController.setPreset('CAM_LAN_TESTER');
      this.audio.click();
    }
  }

  async runLanTest() {
    if (this.busy) return;
    const token = this.session;
    this.busy = true;
    this.tools.setHighlightedTool(null);
    this.interaction.setEnabled(false);
    this.hud.hideWireTooltip();
    this.hud.closePinPanel();
    this.hud.setPrimaryAction({ label: 'Menguji...', visible: true, disabled: true });
    this.hud.setStatus('Menguji kabel', 'LAN tester memberi sinyal pada pin 1 sampai 8.');
    this.cameraController.setPreset('CAM_LAN_TESTER');
    this.tools.resetLeds();
    this.testAttempts += 1;

    const result = validateCable({
      endAOrder: this.assemblyA.getOrder(),
      endBOrder: this.assemblyB.getOrder(),
      requiredType: this.chapter.requiredType
    });
    this.lastResult = result;

    for (let index = 0; index < 8; index += 1) {
      this.tools.setLed('master', index, true, '#5ad1b1');
      const remotePin = result.mapping[index].remotePin;
      if (remotePin) {
        this.tools.setLed('remote', remotePin - 1, true, '#5ad1b1');
      }
      this.audio.ledBeep(index);
      await wait(330);
      if (token !== this.session) return;
    }

    if (result.passed) {
      this.tools.setAllLeds('master', true, '#5ad1b1');
      this.tools.setAllLeds('remote', true, '#5ad1b1');
      this.audio.success();
      this.hud.setStatus('Uji lolos', 'Semua jalur pin tersambung sesuai standar yang diminta.');
      await wait(900);
      if (token !== this.session) return;
      this.busy = false;
      this.beginOutro();
      return;
    }

    this.failedTests += 1;
    this.tools.setAllLeds('master', true, '#ff8171');
    this.tools.setAllLeds('remote', false);
    this.audio.error();
    this.hud.setStatus('Uji belum lolos', 'Buka diagnosis tester, lalu perbaiki urutan kabel.');
    this.hud.setPrimaryAction({
      label: 'Uji Ulang LAN Tester',
      visible: true,
      disabled: false
    });
    this.hud.showFailure(
      {
        ...result,
        canChangeType:
          result.actualType !== 'invalid' &&
          result.actualType === this.selectedCableType &&
          result.actualType !== this.chapter.requiredType
      },
      {
        onRetry: () => this.retryFromFailure(result),
        onChangeType: () => this.retryChangeType(),
        onClose: () => {
          this.retryFromFailure(result);
        }
      }
    );
    this.busy = false;
  }

  retryFromFailure(result) {
    this.tools.resetLeds();
    this.assemblyA.setCrimped(false);
    this.assemblyB.setCrimped(false);
    this.hud.setPrimaryAction({ label: 'Uji dengan LAN Tester', visible: true, disabled: false });
    const targetEnd = result.invalidEnds.includes('A') ? 'A' : result.invalidEnds.includes('B') ? 'B' : 'A';
    this.hud.showToast(`Perbaiki urutan Ujung ${targetEnd}, lalu crimping kembali.`);
    this.beginSorting(targetEnd);
    this.hud.setStatus(
      `Perbaikan Ujung ${targetEnd}`,
      'Tukar pin yang salah, crimping ulang, lalu uji kembali.'
    );
  }

  retryChangeType() {
    this.state = STATES.CABLE_TYPE_SELECTION;
    this.activeEnd = 'A';
    this.interaction.setEnabled(false);
    this.tools.resetLeds();
    this.assemblyA.setActive(false);
    this.assemblyB.setActive(false);
    this.assemblyA.setCrimped(false);
    this.assemblyB.setCrimped(false);
    this.hud.clearPinSelection();
    this.hud.closePinPanel();
    this.hud.hideWireTooltip();
    this.hud.showWorkbench();
    this.hud.showChoiceTray(true);
    this.hud.showAssemblyActions(false);
    this.hud.setSortButtonVisible(false);
    this.hud.setStep('type');
    this.hud.setStatus('Pilih ulang tipe kabel', 'Kabel masih terpasang. Tentukan tipe yang benar untuk kasus ini.');
    this.cameraController.setPreset('CAM_WORKBENCH_OVERVIEW');
  }

  beginOutro() {
    this.state = STATES.STORY_OUTRO;
    this.activeEnd = 'A';
    this.assemblyA.setActive(false);
    this.assemblyB.setActive(false);
    this.interaction.setEnabled(false);
    this.hud.hideSteps();
    this.hud.closePinPanel();
    this.hud.showAssemblyActions(false);
    this.hud.showChoiceTray(false);
    this.hud.setSortButtonVisible(false);
    this.hud.setPrimaryAction({ visible: false });
    this.hud.setStatus('', '');
    this.playDialogue(this.chapter.outro, () => this.beginQuiz());
  }

  beginQuiz() {
    this.state = STATES.QUIZ;
    this.hud.hideSteps();
    this.cameraController.focusSpeaker(this.chapter.outro[0]?.speaker || 'client');
    this.hud.showQuiz(this.chapter.quiz, {
      onAnswer: (correct) => {
        this.quizCorrect = correct;
        if (correct) this.audio.success();
      },
      onDone: (correct) => {
        this.quizCorrect = correct;
        this.finishChapter();
      }
    });
  }

  finishChapter() {
    this.state = STATES.RESULT;
    let stars = 1;
    if (this.quizCorrect && this.failedTests <= 1) stars = 2;
    if (
      this.quizCorrect &&
      this.failedTests === 0 &&
      this.typeFirstTry === true &&
      !this.hintUsed
    ) {
      stars = 3;
    }

    const previous = this.progress[this.chapter.id]?.stars || 0;
    this.progress[this.chapter.id] = {
      stars: Math.max(previous, stars),
      completedAt: Date.now()
    };
    this.saveProgress();

    const copy =
      stars === 3
        ? 'Tipe kabel tepat sejak awal, uji bersih tanpa kesalahan, hint tidak dipakai, dan kuis benar. Kerja teknisi yang rapi.'
        : stars === 2
          ? 'Kabel lolos uji dan konsep kuis dipahami. Ketepatan pada percobaan pertama masih bisa ditingkatkan.'
          : 'Kabel lolos uji. Ulangi chapter untuk memperbaiki urutan, mencoba tanpa hint, dan meraih lebih banyak bintang.';

    const isLast = this.chapterIndex === CHAPTERS.length - 1;
    this.hud.showResult({
      title: this.chapter.title,
      stars,
      copy,
      testAttempts: this.testAttempts,
      quizCorrect: this.quizCorrect,
      hintUsed: this.hintUsed,
      isLast,
      onContinue: () => {
        if (isLast) {
          this.returnToTitle();
        } else {
          this.loadChapter(this.chapterIndex + 1);
        }
      },
      onReplay: () => this.loadChapter(this.chapterIndex),
      onMenu: () => this.returnToTitle()
    });
  }

  swapActiveWires(slotA, slotB) {
    if (!this.isSorting()) return;
    const assembly = this.getActiveAssembly();
    if (!assembly) return;
    const changed = assembly.swapSlots(slotA, slotB);
    if (!changed) return;
    this.audio.swap();
    this.hud.clearPinSelection();
    assembly.clearSelection();
    this.hud.updatePinPanel({ endKey: assembly.endKey, order: assembly.getOrder() });
    this.hud.setStatus(
      `Ujung ${assembly.endKey} aktif`,
      `Pin ${slotA + 1} dan pin ${slotB + 1} ditukar. Lanjutkan sampai urutan sesuai standar.`
    );
    this.hud.setPrimaryAction({
      label: `Selesai Urutkan Ujung ${assembly.endKey}`,
      visible: true,
      disabled: false
    });
  }

  highlightActiveWire(colorId) {
    const assembly = this.getActiveAssembly();
    if (!assembly) return;
    assembly.selectByColor(colorId);
  }

  clearActiveWireSelection() {
    const assembly = this.getActiveAssembly();
    if (assembly) assembly.clearSelection();
  }

  getActiveAssembly() {
    if (this.activeEnd === 'A') return this.assemblyA;
    if (this.activeEnd === 'B') return this.assemblyB;
    return null;
  }

  isSorting() {
    return this.state === STATES.SORTING_END_A || this.state === STATES.SORTING_END_B;
  }

  toggleAudio() {
    this.muted = this.audio.toggleMuted();
    window.localStorage.setItem(AUDIO_KEY, this.muted ? 'muted' : 'on');
    this.hud.updateAudioButton(this.muted);
  }

  setupTitleScene() {
    this.disposeChapterGroup();
    this.state = STATES.TITLE;
    this.assemblies = [];
    this.characters = [];
    this.chapterGroup = new THREE.Group();
    this.sceneManager.add(this.chapterGroup);

    const raka = new Character3D(CHARACTER_PROFILES.raka, {
      x: -1.05,
      z: -0.8,
      rotationY: 0.25,
      reducedMotion: this.reducedMotion
    });
    this.mentorChar = raka;
    this.clientChar = null;
    this.characters = [raka];
    this.chapterGroup.add(raka);

    const demoA = new CableAssembly3D({
      endKey: 'A',
      x: -0.48,
      order: [...STANDARDS.T568B]
    });
    const demoB = new CableAssembly3D({
      endKey: 'B',
      x: 0.48,
      order: [...STANDARDS.T568B]
    });
    [demoA, demoB].forEach((assembly) => {
      assembly.stripped = true;
      assembly.stripping = false;
      assembly.sheathGroup.visible = false;
      assembly.wiresGroup.visible = true;
      assembly.wireMeshes.forEach((mesh) => mesh.scale.setScalar(1));
      assembly.setCrimped(true);
      assembly.crimpBar.position.y = 0.03;
      assembly.setActive(false);
    });
    this.assemblies = [demoA, demoB];
    this.assemblyA = demoA;
    this.assemblyB = demoB;
    this.chapterGroup.add(demoA, demoB);

    this.tools = new Tools3D({ reducedMotion: this.reducedMotion });
    this.chapterGroup.add(this.tools);
    this.sceneManager.workshop.setGuideCard('T568B');
    this.interaction.setEnabled(false);
    this.hud.hideWireTooltip();
  }

  returnToTitle() {
    this.session += 1;
    this.state = STATES.TITLE;
    this.busy = false;
    this.chapter = null;
    this.activeEnd = 'A';
    this.hud.hideSteps();
    this.hud.closePinPanel();
    this.hud.hideWireTooltip();
    this.hud.clearPinSelection();
    this.sceneManager.workshop.setGuideCard(null);
    this.setupTitleScene();
    this.refreshTitle();
    this.cameraController.startTitleOrbit();
    this.audio.click();
  }

  disposeChapterGroup() {
    if (!this.chapterGroup) return;
    this.interaction.setEnabled(false);
    this.sceneManager.disposeObject(this.chapterGroup);
    this.chapterGroup = null;
    this.assemblies = [];
    this.characters = [];
    this.clientChar = null;
    this.mentorChar = null;
  }

  animate(now) {
    const delta = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    const elapsed = now / 1000;

    this.cameraController.update(delta);
    this.sceneManager.update(delta, elapsed);
    this.characters.forEach((character) => character.update(delta, elapsed));
    this.assemblies.forEach((assembly) => assembly.update(delta, elapsed));
    this.tools?.update(delta, elapsed);
    this.sceneManager.render();

    window.requestAnimationFrame(this.animate);
  }
}
