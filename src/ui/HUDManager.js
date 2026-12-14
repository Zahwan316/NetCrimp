import { WIRE_COLORS, STANDARDS, CABLE_TYPE_LABELS } from '../gameplay/CableValidator.js';

const STEP_ORDER = ['type', 'strip', 'sortA', 'sortB', 'test'];

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function applyWireStyle(node, wire) {
  node.style.setProperty('--wire-color', wire.primary);
  if (wire.stripe) {
    node.style.setProperty('--wire-stripe', wire.stripe);
    node.classList.add('is-striped');
  }
}

export class HUDManager {
  constructor(options = {}) {
    this.options = options;
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.chapter = null;
    this.dialog = null;
    this.typeTimer = null;
    this.toastTimer = null;
    this.pinPanelOpen = false;
    this.pinSelection = null;
    this.pinRows = [];
    this.pinData = null;
    this.modalState = null;
    this.selectedQuizOption = null;
    this.titleScreen = document.getElementById('title-screen');
    this.gameHeader = document.getElementById('game-header');
    this.stepRail = document.getElementById('step-rail');
    this.dialogBox = document.getElementById('dialog-box');
    this.dialogName = document.getElementById('dialog-speaker-name');
    this.dialogRole = document.getElementById('dialog-speaker-role');
    this.dialogText = document.getElementById('dialog-text');
    this.dialogNext = document.getElementById('btn-dialog-next');
    this.dialogSkip = document.getElementById('btn-dialog-skip');
    this.workbenchLayer = document.getElementById('workbench-layer');
    this.choiceTray = document.getElementById('choice-tray');
    this.assemblyActions = document.getElementById('assembly-actions');
    this.primaryAction = document.getElementById('btn-primary-action');
    this.statusLine = document.getElementById('status-line');
    this.pinPanel = document.getElementById('pin-panel');
    this.pinPanelTitle = document.getElementById('pin-panel-title');
    this.pinPanelHelp = document.getElementById('pin-panel-help');
    this.pinPanelGrid = document.getElementById('pin-panel-grid');
    this.tooltip = document.getElementById('wire-tooltip');
    this.toastEl = document.getElementById('toast');
    this.modalRoot = document.getElementById('modal-root');
    this.modal = document.getElementById('modal');
    this.modalKicker = document.getElementById('modal-kicker');
    this.modalTitle = document.getElementById('modal-title');
    this.modalBody = document.getElementById('modal-body');
    this.modalFooter = document.getElementById('modal-footer');
    this.modalClose = document.getElementById('btn-modal-close');
    this.modalBackdrop = document.getElementById('modal-backdrop');
    this.chapterKicker = document.getElementById('chapter-kicker');
    this.chapterTitle = document.getElementById('chapter-title');
    this.chapterCards = Array.from(document.querySelectorAll('[data-cable-type]'));
    this.pinPanelHelp.setAttribute('aria-live', 'polite');

    this.bindEvents();
  }

  bindEvents() {
    const on = (element, event, handler) => {
      if (element) element.addEventListener(event, handler);
    };

    on(document.getElementById('btn-start'), 'click', () => this.options.onStart?.());
    on(document.getElementById('btn-chapters'), 'click', () => this.options.onOpenChapters?.());
    on(document.getElementById('btn-memo'), 'click', () => this.openMemo());
    on(document.getElementById('btn-guide'), 'click', () => this.openGuide());
    on(document.getElementById('btn-hint'), 'click', () => this.options.onOpenHint?.());
    on(document.getElementById('btn-reset-camera'), 'click', () => this.options.onResetCamera?.());
    on(document.getElementById('btn-audio'), 'click', () => this.options.onToggleAudio?.());
    on(document.getElementById('btn-audio-title'), 'click', () => this.options.onToggleAudio?.());
    on(this.dialogNext, 'click', () => this.nextDialog());
    on(this.dialogSkip, 'click', () => this.skipDialog());
    on(this.primaryAction, 'click', () => this.options.onPrimaryAction?.());
    on(document.getElementById('btn-sort-panel'), 'click', () => this.togglePinPanel());
    on(document.getElementById('btn-pin-panel-close'), 'click', () => this.closePinPanel());
    on(this.modalClose, 'click', () => this.closeModal());
    on(this.modalBackdrop, 'click', () => this.closeModal());

    this.chapterCards.forEach((button) => {
      button.addEventListener('click', () => {
        this.options.onChooseCableType?.(button.dataset.cableType);
      });
    });

    this.modalKeyHandler = (event) => {
      if (!this.modalState) return;
      if (event.key === 'Escape' && this.modalState.closable) {
        event.preventDefault();
        this.closeModal();
        return;
      }
      if (event.key === 'Tab') {
        const focusable = this.getFocusableModalElements();
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', this.modalKeyHandler);
  }

  bootDone() {
    const boot = document.getElementById('boot-screen');
    boot.classList.add('is-done');
    window.setTimeout(() => boot.classList.add('hidden'), 500);
  }

  showWebglError(message) {
    const errorScreen = document.getElementById('webgl-error');
    errorScreen.classList.remove('hidden');
    document.getElementById('boot-screen').classList.add('hidden');
    if (message) document.getElementById('webgl-error-text').textContent = message;
    document.getElementById('btn-reload').addEventListener('click', () => window.location.reload());
  }

  showTitle({ chapters, progress, onSelect }) {
    this.chapter = null;
    this.titleScreen.classList.remove('hidden');
    this.gameHeader.classList.add('hidden');
    this.stepRail.classList.add('hidden');
    this.dialogBox.classList.add('hidden');
    this.workbenchLayer.classList.add('hidden');
    this.closeModal({ silent: true });
    this.closePinPanel();
    this.updateTitleProgress(chapters, progress);
    this.chaptersPayload = { chapters, progress, onSelect };
  }

  updateTitleProgress(chapters, progress) {
    const completed = chapters.filter((chapter) => (progress[chapter.id]?.stars || 0) > 0).length;
    const totalStars = chapters.reduce(
      (sum, chapter) => sum + (progress[chapter.id]?.stars || 0),
      0
    );
    const node = document.getElementById('title-progress');
    if (completed === 0) {
      node.textContent = 'Belum ada chapter selesai. Prolog adalah titik awal yang tepat.';
      return;
    }
    node.textContent = `${completed} dari ${chapters.length} chapter selesai. Total ${totalStars} dari ${chapters.length * 3} bintang.`;
  }

  enterChapter(chapter) {
    this.chapter = chapter;
    this.titleScreen.classList.add('hidden');
    this.gameHeader.classList.remove('hidden');
    this.stepRail.classList.remove('hidden');
    this.chapterKicker.textContent = chapter.kicker;
    this.chapterTitle.textContent = chapter.title;
    document.getElementById('btn-hint').classList.toggle('hidden', !chapter.hintAvailable);
    this.workbenchLayer.classList.add('hidden');
    this.choiceTray.classList.add('hidden');
    this.assemblyActions.classList.add('hidden');
    this.closePinPanel();
    this.clearSteps();
  }

  showDialog(lines, callbacks = {}) {
    if (!Array.isArray(lines) || !lines.length) {
      callbacks.onComplete?.();
      return;
    }
    this.dialog = {
      lines,
      index: 0,
      visible: '',
      typing: false,
      callbacks
    };
    this.dialogBox.classList.remove('hidden');
    this.workbenchLayer.classList.add('hidden');
    this.setDialogLine(0);
  }

  setDialogLine(index) {
    if (!this.dialog) return;
    this.clearTypeTimer();
    this.dialog.index = index;
    const line = this.dialog.lines[index];
    const speaker =
      line.speaker === 'client' ? this.chapter?.client : this.chapter?.mentor;
    this.dialogName.textContent = speaker?.name || 'Narator';
    this.dialogRole.textContent = speaker?.role || '';
    this.dialog.visible = '';
    this.dialog.typing = true;
    this.dialogNext.textContent =
      index === this.dialog.lines.length - 1 ? 'Selesai' : 'Lanjut';
    this.dialog.callbacks.onLine?.(line, index);

    if (this.reducedMotion) {
      this.completeTyping();
      return;
    }

    let charIndex = 0;
    this.typeTimer = window.setInterval(() => {
      if (!this.dialog) return;
      charIndex = Math.min(line.text.length, charIndex + 2);
      this.dialog.visible = line.text.slice(0, charIndex);
      this.renderDialogText(true);
      if (charIndex % 6 === 0) {
        this.options.onTypeTick?.(charIndex);
      }
      if (charIndex >= line.text.length) {
        this.completeTyping();
      }
    }, 18);
  }

  renderDialogText(typing) {
    if (!this.dialog) return;
    this.dialogText.textContent = this.dialog.visible;
    if (typing) {
      const caret = document.createElement('span');
      caret.className = 'caret';
      caret.setAttribute('aria-hidden', 'true');
      this.dialogText.appendChild(caret);
    }
  }

  completeTyping() {
    if (!this.dialog) return;
    this.clearTypeTimer();
    this.dialog.typing = false;
    this.dialog.visible = this.dialog.lines[this.dialog.index].text;
    this.renderDialogText(false);
  }

  nextDialog() {
    if (!this.dialog) return;
    if (this.dialog.typing) {
      this.completeTyping();
      return;
    }
    if (this.dialog.index < this.dialog.lines.length - 1) {
      this.setDialogLine(this.dialog.index + 1);
      return;
    }
    this.finishDialog();
  }

  skipDialog() {
    if (!this.dialog) return;
    this.finishDialog();
  }

  finishDialog() {
    if (!this.dialog) return;
    const callbacks = this.dialog.callbacks;
    this.clearTypeTimer();
    this.dialog = null;
    this.dialogBox.classList.add('hidden');
    callbacks.onComplete?.();
  }

  clearTypeTimer() {
    if (this.typeTimer) {
      window.clearInterval(this.typeTimer);
      this.typeTimer = null;
    }
  }

  isDialogActive() {
    return Boolean(this.dialog);
  }

  showWorkbench() {
    this.workbenchLayer.classList.remove('hidden');
    this.dialogBox.classList.add('hidden');
  }

  showChoiceTray(show) {
    this.choiceTray.classList.toggle('hidden', !show);
    if (show) {
      this.assemblyActions.classList.add('hidden');
      this.closePinPanel();
    }
  }

  showAssemblyActions(show) {
    this.assemblyActions.classList.toggle('hidden', !show);
  }

  setPrimaryAction({ label, disabled = false, visible = true }) {
    if (label) this.primaryAction.textContent = label;
    this.primaryAction.disabled = disabled;
    this.primaryAction.classList.toggle('hidden', !visible);
  }

  setStatus(lead, text = '') {
    this.statusLine.replaceChildren();
    const dot = el('span', 'status-dot');
    this.statusLine.appendChild(dot);
    if (lead) {
      const strong = el('strong', '', lead);
      this.statusLine.appendChild(strong);
    }
    if (text) {
      this.statusLine.appendChild(el('span', '', text));
    }
  }

  setStep(stepKey) {
    const currentIndex = STEP_ORDER.indexOf(stepKey);
    this.stepRail.classList.remove('hidden');
    this.stepRail.querySelectorAll('li').forEach((item) => {
      const index = STEP_ORDER.indexOf(item.dataset.step);
      item.classList.toggle('is-active', index === currentIndex);
      item.classList.toggle('is-done', index < currentIndex);
      if (index === currentIndex) {
        item.setAttribute('aria-current', 'step');
      } else {
        item.removeAttribute('aria-current');
      }
    });
  }

  clearSteps() {
    this.stepRail.querySelectorAll('li').forEach((item) => {
      item.classList.remove('is-active', 'is-done');
      item.removeAttribute('aria-current');
    });
  }

  openMemo() {
    if (!this.chapter) return;
    const body = el('div', 'modal-copy');
    const quote = el('blockquote', 'memo-quote');
    quote.textContent = this.chapter.memo;
    const cite = el('cite', '', `Catatan untuk teknisi magang pada chapter ${this.chapter.title}.`);
    quote.appendChild(cite);
    body.appendChild(quote);
    const meta = el('div', 'memo-meta');
    meta.appendChild(el('span', 'tag', 'Prioritas: selesaikan shift'));
    meta.appendChild(el('span', 'tag', 'Alat: stripper, tang crimping, LAN tester'));
    body.appendChild(meta);

    this.openModal({
      kicker: 'Catatan Klien',
      title: this.chapter.title,
      body,
      footer: [
        {
          label: 'Tutup',
          variant: 'btn',
          onClick: () => this.closeModal()
        }
      ]
    });
  }

  openGuide() {
    const body = el('div', 'modal-copy');
    body.appendChild(
      el(
        'p',
        '',
        'Delapan inti kabel UTP mengikuti urutan pin 1 sampai 8. Gunakan diagram ini saat menyusun ujung kabel.'
      )
    );
    body.appendChild(this.buildChartGrid());
    body.appendChild(el('h3', '', 'Aturan perangkat'));
    const rules = el('ul', 'rule-list');
    const ruleItems = [
      'Perangkat berbeda jenis memakai straight-through: T568B ke T568B atau T568A ke T568A.',
      'Perangkat sejenis memakai crossover: T568A di satu ujung dan T568B di ujung lain.',
      'Pin 1, 2, 3, dan 6 adalah jalur data yang paling sering dipertukarkan pada crossover.'
    ];
    ruleItems.forEach((text) => {
      const item = el('li');
      item.textContent = text;
      rules.appendChild(item);
    });
    body.appendChild(rules);

    this.openModal({
      kicker: 'Buku Saku Digital',
      title: 'Standar Warna T568A dan T568B',
      body,
      footer: [
        { label: 'Tutup', variant: 'btn', onClick: () => this.closeModal() }
      ]
    });
  }

  openHint() {
    if (!this.chapter) return;
    this.options.onHintUsed?.();
    const body = el('div', 'modal-copy');
    body.appendChild(el('p', '', this.chapter.hint || 'Periksa kembali jenis perangkat pada catatan klien.'));
    body.appendChild(this.buildChartGrid());

    this.openModal({
      kicker: 'Hint',
      title: `Petunjuk ${this.chapter.title}`,
      body,
      footer: [
        { label: 'Tutup', variant: 'btn', onClick: () => this.closeModal() }
      ]
    });
    this.setStatus('Hint dibuka', 'Petunjuk tersedia. Maksimal perolehan menjadi 2 bintang pada percobaan ini.');
  }

  buildChartGrid() {
    const grid = el('div', 'chart-grid');
    Object.entries(STANDARDS).forEach(([name, order]) => {
      const block = el('div', 'chart-block');
      const heading = el('h4');
      heading.appendChild(document.createTextNode(name));
      heading.appendChild(el('span', '', 'pin 1 sampai 8'));
      block.appendChild(heading);
      const chart = el('div', 'standard-chart');
      order.forEach((colorId, index) => {
        const wire = WIRE_COLORS[colorId];
        const row = el('div', 'standard-row');
        row.appendChild(el('span', 'standard-pin', `Pin ${index + 1}`));
        const wireEl = el('div', 'standard-wire');
        const chip = el('span', 'wire-chip');
        applyWireStyle(chip, wire);
        wireEl.appendChild(chip);
        wireEl.appendChild(el('span', '', wire.name));
        row.appendChild(wireEl);
        chart.appendChild(row);
      });
      block.appendChild(chart);
      grid.appendChild(block);
    });
    return grid;
  }

  openChapters() {
    if (!this.chaptersPayload) return;
    const { chapters, progress, onSelect } = this.chaptersPayload;
    const body = el('div', 'modal-copy');
    body.appendChild(
      el('p', '', 'Setiap chapter terbuka setelah chapter sebelumnya selesai minimal satu bintang.')
    );
    const list = el('div', 'chapter-list');

    chapters.forEach((chapter, index) => {
      const previousId = chapters[index - 1]?.id;
      const unlocked =
        index === 0 || Boolean(previousId && (progress[previousId]?.stars || 0) > 0);
      const result = progress[chapter.id];
      const item = el('article', `chapter-item${unlocked ? '' : ' is-locked'}`);
      const info = el('div');
      info.appendChild(el('h3', '', chapter.shortTitle));
      info.appendChild(el('p', '', chapter.kicker));
      item.appendChild(info);

      if (unlocked) {
        const stars = result?.stars || 0;
        const meta = el('div');
        meta.appendChild(
          el(
            'div',
            'stars',
            stars > 0 ? `${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}` : 'Belum selesai'
          )
        );
        if (stars > 0) {
          meta.appendChild(el('div', 'chapter-status', `${stars} dari 3 bintang`));
        }
        const button = el('button', 'btn btn-small', result ? 'Ulangi' : 'Mulai');
        button.type = 'button';
        button.addEventListener('click', () => {
          this.closeModal();
          onSelect(index);
        });
        meta.appendChild(button);
        item.appendChild(meta);
      } else {
        const meta = el('div');
        meta.appendChild(el('div', 'chapter-status', 'Terkunci'));
        item.appendChild(meta);
      }

      list.appendChild(item);
    });

    body.appendChild(list);
    this.openModal({
      kicker: 'Pilih Chapter',
      title: 'NetCrimp Shift Board',
      body,
      footer: [{ label: 'Tutup', variant: 'btn', onClick: () => this.closeModal() }]
    });
  }

  togglePinPanel() {
    if (this.pinPanelOpen) {
      this.closePinPanel();
    } else {
      this.openPinPanel();
    }
  }

  hideSteps() {
    this.stepRail.classList.add('hidden');
  }

  setSortButtonVisible(visible) {
    document.getElementById('btn-sort-panel').classList.toggle('hidden', !visible);
  }

  openPinPanel() {
    this.pinPanelOpen = true;
    this.pinPanel.classList.remove('hidden');
    document.getElementById('btn-sort-panel').textContent = 'Tutup Daftar';
    if (this.pinData) this.renderPinPanel();
    this.pinPanelGrid.querySelector('button')?.focus();
  }

  closePinPanel() {
    this.pinPanelOpen = false;
    this.pinPanel.classList.add('hidden');
    document.getElementById('btn-sort-panel').textContent = 'Susun via Daftar';
  }

  isPinPanelOpen() {
    return this.pinPanelOpen;
  }

  updatePinPanel(data) {
    this.pinData = data;
    const endLabel = data.endKey === 'A' ? 'A' : 'B';
    this.pinPanelTitle.textContent = `Urutan Pin Ujung ${endLabel}`;
    if (this.pinPanelOpen) this.renderPinPanel();
  }

  renderPinPanel() {
    if (!this.pinData) return;
    const { order, endKey } = this.pinData;
    const previousFocusSlot = document.activeElement?.dataset?.slot;
    if (!this.pinRows.length) {
      this.pinRows = order.map((_, slot) => {
        const row = el('button', 'pin-row');
        row.type = 'button';
        row.dataset.slot = String(slot);
        const pin = el('span', 'pin-pin', `PIN ${slot + 1}`);
        const swatch = el('span', 'pin-swatch');
        const name = el('span', 'pin-name');
        const action = el('span', 'pin-action');
        row.append(pin, swatch, name, action);
        row.addEventListener('click', () => this.handlePinRowClick(slot));
        this.pinPanelGrid.appendChild(row);
        return { row, swatch, name, action, pin };
      });
    }

    this.pinRows.forEach((entry, slot) => {
      const colorId = order[slot];
      const wire = WIRE_COLORS[colorId];
      applyWireStyle(entry.swatch, wire);
      entry.swatch.classList.toggle('is-striped', Boolean(wire.stripe));
      entry.name.textContent = wire.name;
      entry.pin.textContent = `PIN ${slot + 1}`;
      const selected = this.pinSelection === slot;
      entry.row.setAttribute('aria-pressed', selected ? 'true' : 'false');
      entry.row.setAttribute(
        'aria-label',
        `Pin ${slot + 1}, ${wire.name}${selected ? ', terpilih' : ''}`
      );
      entry.action.textContent = selected ? 'Terpilih' : this.pinSelection === null ? 'Pilih' : 'Tukar';
      entry.row.classList.toggle('is-locked', endKey !== this.pinData?.endKey);
    });

    if (previousFocusSlot !== undefined) {
      const row = this.pinRows[Number(previousFocusSlot)]?.row;
      if (row) row.focus({ preventScroll: true });
    }
  }

  handlePinRowClick(slot) {
    if (this.pinSelection === null) {
      this.pinSelection = slot;
      this.updatePinPanelHelp(`Pin ${slot + 1} dipilih. Pilih pin lain untuk menukar.`);
      this.renderPinPanel();
      this.options.onPinSelect?.(slot, this.pinData?.order?.[slot]);
      return;
    }
    if (this.pinSelection === slot) {
      this.pinSelection = null;
      this.updatePinPanelHelp('Pilihan dibatalkan. Pilih satu pin untuk mulai menukar.');
      this.renderPinPanel();
      this.options.onPinDeselect?.();
      return;
    }
    const from = this.pinSelection;
    this.pinSelection = null;
    this.updatePinPanelHelp(`Pin ${from + 1} dan pin ${slot + 1} ditukar.`);
    this.options.onPinSwap?.(from, slot);
  }

  updatePinPanelHelp(text) {
    this.pinPanelHelp.textContent = text;
  }

  clearPinSelection() {
    this.pinSelection = null;
    if (this.pinPanelOpen) this.renderPinPanel();
    this.options.onPinDeselect?.();
  }

  handleWireClick(info) {
    if (!info.isActive) {
      this.showToast('Ujung ini belum aktif. Selesaikan ujung yang sedang disorot dulu.');
      return;
    }
    this.handlePinRowClick(info.slot);
  }

  handleWireHover(info) {
    if (!info) {
      this.hideWireTooltip();
      return;
    }
    this.showWireTooltip({
      x: info.x,
      y: info.y,
      slot: info.slot,
      colorId: info.colorId,
      isActive: info.isActive
    });
  }

  showWireTooltip({ x, y, slot, colorId, isActive }) {
    const wire = WIRE_COLORS[colorId];
    if (!wire) return;
    this.tooltip.replaceChildren();
    const strong = el('strong', '', `Pin ${slot + 1}: ${wire.name}`);
    this.tooltip.appendChild(strong);
    if (!isActive) {
      this.tooltip.appendChild(el('span', 'tip-warn', 'Ujung ini belum aktif.'));
    }
    this.tooltip.classList.remove('hidden');
    const width = this.tooltip.offsetWidth;
    const height = this.tooltip.offsetHeight;
    const left = Math.min(window.innerWidth - width - 12, Math.max(8, x + 14));
    const top = Math.min(window.innerHeight - height - 8, Math.max(8, y));
    this.tooltip.style.left = `${left}px`;
    this.tooltip.style.top = `${top}px`;
  }

  hideWireTooltip() {
    this.tooltip.classList.add('hidden');
  }

  showToast(message, duration = 2600) {
    if (this.toastTimer) window.clearTimeout(this.toastTimer);
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('hidden');
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.add('hidden');
    }, duration);
  }

  updateAudioButton(muted) {
    const label = muted ? 'Audio: Mati' : 'Audio: Nyala';
    const buttons = [
      document.getElementById('btn-audio'),
      document.getElementById('btn-audio-title')
    ];
    buttons.forEach((button) => {
      if (!button) return;
      button.setAttribute('aria-pressed', muted ? 'true' : 'false');
      const labelNode = button.querySelector('.btn-label');
      if (labelNode) labelNode.textContent = label;
    });
  }

  showFailure(result, options = {}) {
    const body = el('div', 'modal-copy');
    const summary = el('p');
    summary.appendChild(document.createTextNode('Hasil uji belum memenuhi kasus ini. '));
    const strong = el(
      'strong',
      '',
      result.actualType === 'invalid'
        ? 'Urutan kabel belum membentuk standar yang valid.'
        : `Kabel terbaca sebagai ${CABLE_TYPE_LABELS[result.actualType]}.`
    );
    summary.appendChild(strong);
    body.appendChild(summary);

    if (result.diagnosis.length) {
      body.appendChild(el('h3', '', 'Diagnosis tester'));
      const list = el('ul', 'diagnosis-list');
      result.diagnosis.forEach((text) => {
        const item = el('li');
        item.textContent = text;
        list.appendChild(item);
      });
      body.appendChild(list);
    }

    body.appendChild(el('h3', '', 'Peta pin master ke remote'));
    const meter = el('div', 'fail-meter');
    result.mapping.forEach((entry) => {
      const cell = el('span', entry.remotePin ? 'is-ok' : 'is-off');
      cell.textContent = entry.remotePin
        ? `${entry.masterPin} ke ${entry.remotePin}`
        : `${entry.masterPin} mati`;
      cell.title = `${WIRE_COLORS[entry.colorId]?.name || entry.colorId}`;
      meter.appendChild(cell);
    });
    body.appendChild(meter);

    const footer = [
      {
        label: 'Perbaiki Urutan',
        variant: 'btn btn-primary',
        onClick: () => {
          this.closeModal({ silent: true });
          options.onRetry?.();
        }
      }
    ];
    if (result.canChangeType) {
      footer.push({
        label: 'Ganti Tipe Kabel',
        variant: 'btn',
        onClick: () => {
          this.closeModal({ silent: true });
          options.onChangeType?.();
        }
      });
    }
    footer.push({
      label: 'Tutup',
      variant: 'btn btn-ghost',
      onClick: () => this.closeModal()
    });

    this.openModal({
      kicker: 'LAN Tester',
      title: 'Uji belum lolos',
      body,
      footer,
      onClose: options.onClose
    });
  }

  showQuiz(quiz, callbacks = {}) {
    this.selectedQuizOption = null;
    const body = el('div', 'modal-copy');
    const question = el('p', 'quiz-question', quiz.question);
    body.appendChild(question);
    const options = el('div', 'quiz-options');
    const buttons = [];

    quiz.options.forEach((option, index) => {
      const button = el('button', 'quiz-option');
      button.type = 'button';
      button.appendChild(el('span', 'option-key', String.fromCharCode(65 + index)));
      button.appendChild(el('span', '', option.text));
      button.addEventListener('click', () => {
        if (this.selectedQuizOption !== null) return;
        this.selectedQuizOption = index;
        const correct = Boolean(option.correct);
        buttons.forEach((item, itemIndex) => {
          item.disabled = true;
          if (quiz.options[itemIndex].correct) item.classList.add('is-correct');
        });
        if (!correct) button.classList.add('is-wrong');
        const feedback = el('div', 'quiz-feedback');
        feedback.textContent = `${correct ? 'Tepat. ' : 'Belum tepat. '}${quiz.explanation}`;
        body.appendChild(feedback);
        submitButton.classList.remove('hidden');
        submitButton.disabled = false;
        submitButton.focus();
        callbacks.onAnswer?.(correct, index);
      });
      options.appendChild(button);
      buttons.push(button);
    });

    body.appendChild(options);
    const submitButton = el('button', 'btn btn-primary hidden', 'Lihat Hasil');
    submitButton.type = 'button';
    submitButton.disabled = true;
    submitButton.addEventListener('click', () => {
      const correct = quiz.options[this.selectedQuizOption]?.correct;
      this.closeModal();
      callbacks.onDone?.(Boolean(correct));
    });

    this.openModal({
      kicker: 'Kuis Refleksi',
      title: 'Satu pertanyaan sebelum tutup shift',
      body,
      footer: [submitButton],
      closable: false
    });
  }

  showResult(result) {
    const body = el('div', 'modal-copy');
    const summary = el('div', 'result-summary');
    const stars = el('div', 'result-stars');
    stars.setAttribute('aria-label', `${result.stars} dari 3 bintang`);
    for (let index = 0; index < 3; index += 1) {
      const star = el('span', index < result.stars ? 'is-earned' : '', '★');
      star.setAttribute('aria-hidden', 'true');
      stars.appendChild(star);
    }
    summary.appendChild(stars);
    summary.appendChild(el('div', 'result-score', `${result.stars} dari 3 bintang`));
    summary.appendChild(el('p', 'result-copy', result.copy));

    const facts = el('div', 'result-facts');
    const factData = [
      { value: `${result.testAttempts}`, label: 'Uji tester' },
      { value: result.quizCorrect ? 'Benar' : 'Belum tepat', label: 'Kuis refleksi' },
      { value: result.hintUsed ? 'Dipakai' : 'Tidak dipakai', label: 'Hint' }
    ];
    factData.forEach((fact) => {
      const item = el('div', 'result-fact');
      item.appendChild(el('strong', '', fact.value));
      item.appendChild(el('span', '', fact.label));
      facts.appendChild(item);
    });
    summary.appendChild(facts);
    body.appendChild(summary);

    const footer = [];
    if (result.onContinue) {
      footer.push({
        label: result.isLast ? 'Kembali ke Menu' : 'Lanjut Chapter',
        variant: 'btn btn-primary',
        onClick: () => {
          this.closeModal();
          result.onContinue();
        }
      });
    }
    footer.push({
      label: 'Ulangi Chapter',
      variant: 'btn',
      onClick: () => {
        this.closeModal();
        result.onReplay?.();
      }
    });
    footer.push({
      label: 'Menu Utama',
      variant: 'btn btn-ghost',
      onClick: () => {
        this.closeModal();
        result.onMenu?.();
      }
    });

    this.openModal({
      kicker: result.isLast ? 'Shift Selesai' : 'Chapter Selesai',
      title: result.title || 'Hasil Latihan',
      body,
      footer,
      closable: false
    });
  }

  openModal({ kicker = '', title, body, footer = [], closable = true, onClose = null }) {
    if (this.modalState) this.closeModal({ silent: true });
    this.modalPreviousFocus = document.activeElement;
    this.modalState = { onClose, closable };
    this.modalKicker.textContent = kicker;
    this.modalTitle.textContent = title;
    this.modalBody.replaceChildren();
    this.modalFooter.replaceChildren();
    if (body) {
      if (typeof body === 'string') {
        this.modalBody.innerHTML = body;
      } else {
        this.modalBody.appendChild(body);
      }
    }
    footer.forEach((item) => {
      if (item instanceof HTMLElement) {
        this.modalFooter.appendChild(item);
        return;
      }
      const button = el('button', item.variant || 'btn', item.label);
      button.type = 'button';
      button.addEventListener('click', () => item.onClick?.());
      this.modalFooter.appendChild(button);
    });
    this.modalClose.classList.toggle('hidden', !closable);
    this.modalRoot.classList.remove('hidden');
    window.requestAnimationFrame(() => {
      const focusable = this.getFocusableModalElements();
      const target = focusable[0] || this.modal;
      target.focus();
    });
  }

  closeModal(options = {}) {
    if (!this.modalState) return;
    const onClose = !options.silent ? this.modalState.onClose : null;
    this.modalRoot.classList.add('hidden');
    this.modalBody.replaceChildren();
    this.modalFooter.replaceChildren();
    this.modalState = null;
    if (!options.silent && this.modalPreviousFocus?.focus) {
      this.modalPreviousFocus.focus();
    }
    this.modalPreviousFocus = null;
    if (onClose) onClose();
  }

  getFocusableModalElements() {
    return Array.from(
      this.modal.querySelectorAll(
        'button:not(:disabled):not(.hidden), [href], input:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((element) => element.offsetParent !== null);
  }

  isModalOpen() {
    return Boolean(this.modalState);
  }

  updateChapterTitle(chapter) {
    this.chapter = chapter;
    this.chapterKicker.textContent = chapter.kicker;
    this.chapterTitle.textContent = chapter.title;
    document.getElementById('btn-hint').classList.toggle('hidden', !chapter.hintAvailable);
  }
}
