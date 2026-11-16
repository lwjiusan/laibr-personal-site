(() => {
  const el = id => document.getElementById(id);
  let sourceData = originalImageData || null;
  let draftData = null;
  let usingAI = false;
  let view = 'pattern';
  const viewButtons = [...document.querySelectorAll('[data-view]')];
  const paneButtons = [...document.querySelectorAll('[data-pane]')];
  function showPane(id, focus = false) {
    paneButtons.forEach(button => {
      const selected = button.dataset.pane === id;
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
      el(button.dataset.pane).hidden = !selected;
      if (selected && focus) button.focus();
    });
  }
  function sizeCanvas() {
    const canvas = el('pixelCanvas');
    if (!canvas || view !== 'pattern') return;
    const box = el('canvasContainer');
    const padding = innerWidth <= 760 ? 30 : 48;
    const base = Math.min(Math.max(1, box.clientWidth - padding) / gridWidth, Math.max(1, box.clientHeight - padding) / gridHeight);
    canvas.style.width = `${Math.max(1, gridWidth * base * zoom / 15)}px`;
    canvas.style.setProperty('height', `${Math.max(1, gridHeight * base * zoom / 15)}px`, 'important');
  }
  function showView(next) {
    if (next === 'original' && !sourceData) return;
    if (next === 'draft' && !draftData) return;
    view = next;
    viewButtons.forEach(button => {
      button.setAttribute('aria-selected', String(button.dataset.view === next));
      button.tabIndex = button.dataset.view === next ? 0 : -1;
    });
    el('canvasContainer').hidden = next !== 'pattern';
    el('previewImage').hidden = next === 'pattern';
    if (next !== 'pattern') {
      el('previewImage').src = next === 'original' ? sourceData : draftData;
      el('previewImage').alt = next === 'original' ? '本次上传的原图' : 'AI 简化草稿';
    }
    el('zoomControls').style.display = next === 'pattern' && pixelData.length ? 'flex' : 'none';
    document.querySelectorAll('.display-tools button').forEach(button => { button.disabled = next !== 'pattern' || !pixelData.length; });
    sizeCanvas();
  }
  function sync() {
    const currentData = usingAI && draftData ? draftData : (sourceData || originalImageData);
    el('sourceThumbnail').hidden = !currentData;
    el('sourcePlaceholder').hidden = !!currentData;
    if (currentData) el('sourceThumbnail').src = currentData;
    el('sourceLabel').textContent = currentData ? (usingAI ? '当前使用：AI 草稿' : '当前使用：原图') : '还没有选择图片';
    el('uploadText').textContent = currentData ? '替换图片' : '上传图片';
    el('viewOriginal').disabled = !sourceData;
    el('viewDraft').disabled = !draftData;
    el('gridDimensions').textContent = `${gridWidth} × ${gridHeight}`;
    const counts = new Map(); let total = 0;
    for (const row of pixelData) for (const id of row) if (id) { counts.set(id, (counts.get(id) || 0) + 1); total++; }
    el('quickSummary').textContent = total ? `${gridWidth} × ${gridHeight} · ${total.toLocaleString()} 颗 · ${counts.size} 色` : '选择尺寸，开始制作';
    const chips = el('materialChips'); chips.replaceChildren();
    for (const [id, count] of [...counts].sort((a,b) => b[1] - a[1]).slice(0, 6)) {
      const color = colorLibrary.find(c => c.id === id); if (!color) continue;
      const chip = document.createElement('div'); chip.className = 'material-chip';
      const swatch = document.createElement('span'); swatch.className = 'swatch'; swatch.style.backgroundColor = color.hex;
      const label = document.createElement('div'); label.className = 'chip-title'; label.textContent = `${color.id} ${color.name}`;
      const number = document.createElement('small'); number.textContent = `${count.toLocaleString()} 颗`; label.append(number); chip.append(swatch, label); chips.append(chip);
    }
    if (!total) { const hint = document.createElement('p'); hint.className = 'helper-copy'; hint.textContent = '你的用豆配色会显示在这里'; chips.append(hint); }
    for (const [id, checked] of [['gridToggle', showGrid], ['codeToggle', showCode], ['editToggle', editMode]]) {
      el(id).classList.toggle('active', checked); el(id).setAttribute('aria-checked', String(checked));
    }
    if (el('pixelCanvas')) el('pixelCanvas').classList.toggle('editing', editMode);
    el('keepRatio').checked = el('ratioMode').value !== 'stretch';
    el('zoomLevel').textContent = `${Math.round(zoom / 15 * 100)}%`;
    showView(view);
  }
  window.beadsLayoutSync = sync;
  paneButtons.forEach(button => button.addEventListener('click', () => showPane(button.dataset.pane)));
  viewButtons.forEach(button => button.addEventListener('click', () => showView(button.dataset.view)));
  function arrowTabs(buttons, activate) {
    buttons.forEach(button => button.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault(); const available = buttons.filter(b => !b.disabled); let index = available.indexOf(button);
      index = event.key === 'Home' ? 0 : event.key === 'End' ? available.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + available.length) % available.length;
      activate(available[index]); available[index].focus();
    }));
  }
  arrowTabs(paneButtons, b => showPane(b.dataset.pane)); arrowTabs(viewButtons, b => showView(b.dataset.view));
  el('optionalAI').addEventListener('click', () => { showPane('aiPane', true); if (innerWidth <= 760) el('settingsHeading').scrollIntoView({behavior:'smooth',block:'start'}); });
  el('stepUpload').addEventListener('click', () => fileInput.click());
  el('emptyUpload')?.addEventListener('click', () => fileInput.click());
  el('stepGenerate').addEventListener('click', () => { showPane('basicPane', true); if (innerWidth <= 760) el('settingsHeading').scrollIntoView({behavior:'smooth',block:'start'}); });
  el('uploadArea').addEventListener('keydown', event => { if (event.target === el('uploadArea') && ['Enter',' '].includes(event.key)) { event.preventDefault(); fileInput.click(); } });
  el('keepRatio').addEventListener('change', () => { el('ratioMode').value = el('keepRatio').checked ? 'fit' : 'stretch'; });
  el('ratioMode').addEventListener('change', () => { el('keepRatio').checked = el('ratioMode').value !== 'stretch'; });
  el('showAllColors').addEventListener('click', () => openModal('statsModal'));
  for (const id of ['gridToggle','codeToggle','editToggle']) el(id).addEventListener('click', sync);
  window.addEventListener('beads:source', event => { sourceData = event.detail; draftData = null; usingAI = false; sync(); showView(pixelData.length ? 'pattern' : 'original'); });
  window.addEventListener('beads:ai-reset', () => { sourceData = null; draftData = null; usingAI = false; if (view !== 'pattern') showView('pattern'); sync(); });
  window.addEventListener('beads:ai-draft', event => { sourceData = event.detail.source; draftData = event.detail.draft; sync(); showView('draft'); });
  window.addEventListener('beads:ai-used', event => { sourceData = event.detail.source; draftData = event.detail.draft; usingAI = true; sync(); showPane('basicPane'); showView('draft'); });
  window.addEventListener('beads:ai-restored', event => { sourceData = event.detail; usingAI = false; sync(); showView('original'); });
  window.addEventListener('beads:pattern', () => { sync(); showView('pattern'); });
  window.addEventListener('resize', sizeCanvas);
  new ResizeObserver(sizeCanvas).observe(el('previewStage'));
  document.addEventListener('keydown', event => { if (event.key === 'Escape') document.querySelectorAll('.modal-overlay.active').forEach(modal => closeModal(modal.id)); });
  showPane('basicPane'); sync();
})();
