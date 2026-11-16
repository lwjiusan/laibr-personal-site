(() => {
  const byId = id => document.getElementById(id);
  const status = message => { byId('aiStatus').textContent = message; };
  let source = null, draft = null, generation = 0, busy = false;
  const urlKey = 'beadsAIEndpointV1';
  const defaultEndpoint = 'https://beads-ai.wangwang-xiaoxiao-su.workers.dev';
  byId('aiEndpoint').value = defaultEndpoint;
  try {
    const saved = localStorage.getItem(urlKey);
    if (saved) byId('aiEndpoint').value = saved;
    if (saved && saved !== defaultEndpoint) status('保留了此浏览器之前保存的服务地址。要连接已部署的 beads-ai，请点击「使用已部署服务地址」，再输入对应体验口令并检查连接。');
  } catch {}
  byId('aiDefaultEndpoint').addEventListener('click', () => {
    byId('aiEndpoint').value = defaultEndpoint;
    byId('aiToken').value = '';
    try { localStorage.setItem(urlKey, defaultEndpoint); } catch {}
    status('已选择 beads-ai，请输入对应体验口令并检查连接。');
  });
  function config() {
    let url;
    try { url = new URL(byId('aiEndpoint').value.trim()); } catch { throw new Error('请展开连接设置，填入你的重绘服务地址。'); }
    if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) throw new Error('请填写不含账号、参数的 HTTPS 服务地址。');
    if (url.pathname !== '/' && url.pathname !== '') throw new Error('只填写服务域名，例如 https://你的服务.workers.dev。');
    const token = byId('aiToken').value.trim();
    if (/^sk-/i.test(token)) throw new Error('这里填写体验口令；百炼 API Key 只填在 Cloudflare 后台。');
    if (token.length < 16) throw new Error('请填入你在后端设置的至少16位体验口令。');
    try { localStorage.setItem(urlKey, url.origin); } catch {}
    return {origin: url.origin, token};
  }
  async function call(path, options = {}) {
    const {origin, token} = config();
    let response;
    try { response = await fetch(origin + path, {...options, headers: {'Authorization': `Bearer ${token}`, ...(options.body ? {'Content-Type': 'application/json'} : {})}, credentials: 'omit', signal: AbortSignal.timeout(path === '/health' ? 15000 : 130000)}); }
    catch (error) { throw new Error(error.name === 'TimeoutError' ? '等待超时。请先查看百炼调用记录，避免重复生成扣费。' : '无法连接服务，请核对地址、Cloudflare 配置和 ALLOWED_ORIGIN。'); }
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.error || '服务返回异常，请检查后端配置。');
    return result;
  }
  function setBusy(value) {
    busy = value;
    ['aiRedraw','aiUse','aiRestore','aiCheck','aiLevel','aiEndpoint','aiToken','aiDefaultEndpoint'].forEach(id => { byId(id).disabled = value; });
    byId('aiRedraw').textContent = value ? '正在简化画面…' : '生成 AI 草稿';
  }
  function loadImage(data) { return new Promise((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = () => reject(new Error('图片无法读取，请重新上传。')); img.src = data; }); }
  async function uploadImage(data) {
    const img = await loadImage(data);
    const ratio = Math.min(1, 1536 / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas'); canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio)); canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio));
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', .9);
  }
  window.beadsAIReset = () => {
    generation++; source = null; draft = null;
    window.dispatchEvent(new Event('beads:ai-reset'));
    byId('aiPreview').hidden = true; byId('aiRestore').hidden = true; byId('aiDraft').removeAttribute('src');
    if (busy) status('已切换图片；上次生成仍可能计费，返回后会丢弃旧草稿。');
    else status('');
  };
  byId('aiCheck').addEventListener('click', async () => {
    if (busy) return;
    setBusy(true); status('正在检查连接，不会生成图片…');
    try { await call('/health'); status('连接成功，可以上传原图并生成草稿。'); } catch (error) { status(error.message); byId('aiConnection').open = true; } finally { setBusy(false); }
  });
  byId('aiRedraw').addEventListener('click', async () => {
    if (busy) return;
    if (!originalImage || !originalImageData) { status('请先上传一张图片。'); return; }
    try { config(); } catch (error) { status(error.message); byId('aiConnection').open = true; return; }
    const current = ++generation; const sourceData = source || originalImageData;
    setBusy(true); status('正在生成草稿，请保持页面打开。每次只生成一张，不会自动重试。');
    try {
      const image = await uploadImage(sourceData);
      if (current !== generation) return;
      const result = await call('/redraw', {method: 'POST', body: JSON.stringify({image, level: byId('aiLevel').value})});
      if (current !== generation) return;
      if (typeof result.image !== 'string' || !/^data:image\/(png|jpeg|webp);base64,/.test(result.image)) throw new Error('服务未返回有效图片，请检查百炼调用记录。');
      await loadImage(result.image);
      source = sourceData; draft = result.image; byId('aiDraft').src = draft; byId('aiPreview').hidden = false;
      window.dispatchEvent(new CustomEvent('beads:ai-draft', {detail: {source, draft}}));
      status('草稿已生成。满意后点击使用，再用下方按钮生成图纸；颜色数最终由图纸设置控制。');
    } catch (error) { if (current === generation) status(error.message); }
    finally { setBusy(false); }
  });
  byId('aiUse').addEventListener('click', async () => {
    if (!draft || busy) return;
    const current = generation; const chosen = draft;
    try {
      const img = await loadImage(chosen); if (current !== generation) return;
      originalImage = img; originalImageData = chosen;
      byId('detailMode').value = 'lineart'; byId('aiRestore').hidden = false;
      window.dispatchEvent(new CustomEvent('beads:ai-used', {detail: {source, draft: chosen}}));
      status('已使用 AI 草稿。接下来选择格数和颜色上限，点击「生成拼豆图纸」。');
      if (innerWidth <= 760) generateBtn.scrollIntoView({behavior: 'smooth', block: 'center'});
    } catch (error) { status(error.message); }
  });
  byId('aiRestore').addEventListener('click', async () => {
    if (!source || busy) return;
    const current = generation; const data = source;
    try { const img = await loadImage(data); if (current !== generation) return; originalImage = img; originalImageData = data; byId('aiRestore').hidden = true; window.dispatchEvent(new CustomEvent('beads:ai-restored', {detail: data})); status('已恢复原图。需要更新图纸时，请重新点击生成拼豆图纸。'); } catch (error) { status(error.message); }
  });
  byId('aiDownload').addEventListener('click', () => {
    if (!draft) return;
    const link = document.createElement('a'); link.href = draft; link.download = '拼豆-AI简化草稿.png'; link.click();
  });
})();
