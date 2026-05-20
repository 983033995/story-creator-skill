// ==UserScript==
// @name         ChatGPT Original Image Downloader for Story Creator
// @namespace    https://codex.local/story-creator
// @version      0.3.0
// @description  Download original ChatGPT generated comic images from the current conversation for story-creator assets.
// @match        https://chatgpt.com/*
// @grant        GM_download
// @connect      chatgpt.com
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const PANEL_ID = 'story-creator-image-downloader';
  const DEFAULT_PREFIX = 'CHXX_P01';
  const MIN_ORIGINAL_WIDTH = 1000;
  const STORAGE_PREFIX = 'storyCreatorImagePrefix';
  const STORAGE_SUBDIR = 'storyCreatorImageSubdir';
  const STORAGE_START = 'storyCreatorImageStart';
  const STORAGE_COUNT = 'storyCreatorImageCount';
  let pickedDirectoryHandle = null;

  function getImageRecords() {
    const seen = new Map();
    const images = Array.from(document.images)
      .map((img, index) => {
        const src = img.currentSrc || img.src || '';
        let fileId = '';
        try {
          fileId = new URL(src).searchParams.get('id') || '';
        } catch (_) {}
        return {
          index,
          src,
          fileId,
          alt: img.alt || '',
          naturalWidth: img.naturalWidth || 0,
          naturalHeight: img.naturalHeight || 0,
          width: img.width || 0,
          height: img.height || 0,
          visible: Boolean(img.offsetWidth || img.offsetHeight || img.getClientRects().length)
        };
      })
      .filter((item) => {
        return item.src.includes('/backend-api/estuary/content') &&
          item.naturalWidth >= MIN_ORIGINAL_WIDTH &&
          item.naturalHeight >= 700;
      });

    for (const item of images) {
      const key = item.fileId || item.src;
      if (!seen.has(key)) {
        seen.set(key, { ...item, occurrences: 0 });
      }
      seen.get(key).occurrences += 1;
    }

    return Array.from(seen.values());
  }

  function pad2(value) {
    return String(value).padStart(2, '0');
  }

  function getPrefix() {
    const input = document.querySelector(`#${PANEL_ID} input[data-role="prefix"]`);
    const value = input && input.value.trim();
    return value || localStorage.getItem(STORAGE_PREFIX) || DEFAULT_PREFIX;
  }

  function sanitizeSubdir(value) {
    return String(value || '')
      .trim()
      .replace(/\\/g, '/')
      .split('/')
      .map((part) => part.trim())
      .filter((part) => part && part !== '.' && part !== '..' && !part.includes(':'))
      .join('/');
  }

  function getSubdir() {
    const input = document.querySelector(`#${PANEL_ID} input[data-role="subdir"]`);
    return sanitizeSubdir((input && input.value) || localStorage.getItem(STORAGE_SUBDIR) || '');
  }

  function buildFilename(prefix, index) {
    const baseName = `${prefix}_${pad2(index)}_original.png`;
    const subdir = getSubdir();
    return subdir ? `${subdir}/${baseName}` : baseName;
  }

  function splitSafePath(filename) {
    return String(filename || '')
      .replace(/\\/g, '/')
      .split('/')
      .map((part) => part.trim())
      .filter((part) => part && part !== '.' && part !== '..' && !part.includes(':'));
  }

  function supportsDirectorySave() {
    return typeof window.showDirectoryPicker === 'function';
  }

  async function pickDirectory() {
    if (!supportsDirectorySave()) {
      updateStatus('folder picker unsupported');
      return;
    }
    pickedDirectoryHandle = await window.showDirectoryPicker({
      id: 'story-creator-images',
      mode: 'readwrite'
    });
    const ok = await ensureDirectoryPermission(pickedDirectoryHandle);
    updateStatus(ok ? `folder ready: ${pickedDirectoryHandle.name}` : 'folder permission denied');
  }

  async function ensureDirectoryPermission(handle) {
    if (!handle) return false;
    const options = { mode: 'readwrite' };
    if ((await handle.queryPermission(options)) === 'granted') return true;
    return (await handle.requestPermission(options)) === 'granted';
  }

  async function getTargetDirectory(rootHandle, pathParts) {
    let current = rootHandle;
    for (const part of pathParts) {
      current = await current.getDirectoryHandle(part, { create: true });
    }
    return current;
  }

  async function saveUrlToPickedDirectory(url, filename) {
    if (!pickedDirectoryHandle) return false;
    const permitted = await ensureDirectoryPermission(pickedDirectoryHandle);
    if (!permitted) {
      updateStatus('folder permission denied');
      return false;
    }

    const parts = splitSafePath(filename);
    if (parts.length === 0) return false;
    const fileName = parts.at(-1);
    const directory = await getTargetDirectory(pickedDirectoryHandle, parts.slice(0, -1));
    const response = await fetch(url, { credentials: 'include' });
    if (!response.ok) {
      throw new Error(`fetch failed ${response.status}`);
    }
    const blob = await response.blob();
    const fileHandle = await directory.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(blob);
    await writable.close();
    return true;
  }

  async function downloadRecords(records, prefix, label) {
    if (pickedDirectoryHandle) {
      let saved = 0;
      for (const [index, record] of records.entries()) {
        const filename = buildFilename(prefix, index + 1);
        await saveUrlToPickedDirectory(record.src, filename);
        saved += 1;
        updateStatus(`saved ${saved}/${records.length}`);
      }
      updateStatus(`saved ${label}: ${records.length}`);
      return;
    }

    records.forEach((record, index) => {
      const filename = buildFilename(prefix, index + 1);
      setTimeout(() => downloadUrl(record.src, filename), index * 700);
    });
    updateStatus(`started ${label}: ${records.length}`);
  }

  function downloadUrl(url, filename) {
    if (typeof GM_download === 'function') {
      try {
        GM_download({
          url,
          name: filename,
          saveAs: false,
          onerror: () => fallbackDownload(url, filename)
        });
        return;
      } catch (_) {}
    }
    fallbackDownload(url, filename);
  }

  function fallbackDownload(url, filename) {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => link.remove(), 2000);
  }

  async function downloadLatest(count) {
    const prefix = getPrefix();
    const subdir = getSubdir();
    localStorage.setItem(STORAGE_PREFIX, prefix);
    localStorage.setItem(STORAGE_SUBDIR, subdir);
    const records = getImageRecords().slice(-count);
    await downloadRecords(records, prefix, 'latest');
  }

  function getRangeInput(name, fallback) {
    const input = document.querySelector(`#${PANEL_ID} input[data-role="${name}"]`);
    const value = Number.parseInt(input && input.value, 10);
    return Number.isFinite(value) && value > 0 ? value : fallback;
  }

  async function downloadRange() {
    const prefix = getPrefix();
    const subdir = getSubdir();
    const start = getRangeInput('start', 1);
    const count = getRangeInput('range-count', 4);
    localStorage.setItem(STORAGE_PREFIX, prefix);
    localStorage.setItem(STORAGE_SUBDIR, subdir);
    localStorage.setItem(STORAGE_START, String(start));
    localStorage.setItem(STORAGE_COUNT, String(count));

    const records = getImageRecords().slice(start - 1, start - 1 + count);
    await downloadRecords(records, prefix, `range ${start}-${start + records.length - 1}`);
  }

  async function copyLatest(count) {
    const prefix = getPrefix();
    const records = getImageRecords().slice(-count);
    const lines = records.map((record, index) => {
      return [
        buildFilename(prefix, index + 1),
        record.fileId,
        `${record.naturalWidth}x${record.naturalHeight}`,
        record.src
      ].join('\t');
    });
    await navigator.clipboard.writeText(lines.join('\n'));
    updateStatus(`copied ${records.length} image URLs`);
  }

  function updateStatus(text) {
    const status = document.querySelector(`#${PANEL_ID} [data-role="status"]`);
    if (status) status.textContent = text;
  }

  function refreshCount() {
    const count = getImageRecords().length;
    const countNode = document.querySelector(`#${PANEL_ID} [data-role="count"]`);
    if (countNode) countNode.textContent = `${count} originals`;
  }

  function createPanel() {
    if (document.getElementById(PANEL_ID)) return;

    const panel = document.createElement('div');
    panel.id = PANEL_ID;
    panel.innerHTML = `
      <div class="scid-title">Story Creator Images</div>
      <label class="scid-label">
        prefix
        <input data-role="prefix" value="${localStorage.getItem(STORAGE_PREFIX) || DEFAULT_PREFIX}" />
      </label>
      <label class="scid-label">
        download subdir
        <input data-role="subdir" placeholder="story-creator/{project_slug}/{chapter}/images" value="${localStorage.getItem(STORAGE_SUBDIR) || ''}" />
      </label>
      <div class="scid-range">
        <label>
          start
          <input data-role="start" type="number" min="1" value="${localStorage.getItem(STORAGE_START) || '1'}" />
        </label>
        <label>
          count
          <input data-role="range-count" type="number" min="1" value="${localStorage.getItem(STORAGE_COUNT) || '4'}" />
        </label>
      </div>
      <div class="scid-row">
        <button type="button" data-action="download-range">Download range</button>
        <button type="button" data-action="download-latest-4">Download latest 4</button>
      </div>
      <div class="scid-row">
        <button type="button" data-action="copy-latest-4">Copy list</button>
        <button type="button" data-action="download-all">Download all</button>
      </div>
      <div class="scid-row single">
        <button type="button" data-action="pick-folder">Pick folder for dirs</button>
      </div>
      <div class="scid-row single">
        <button type="button" data-action="refresh">Refresh</button>
      </div>
      <div class="scid-meta">
        <span data-role="count">0 originals</span>
        <span data-role="status">ready</span>
      </div>
    `;

    const style = document.createElement('style');
    style.textContent = `
      #${PANEL_ID} {
        position: fixed;
        right: 16px;
        bottom: 84px;
        z-index: 2147483647;
        width: 260px;
        padding: 10px;
        border: 1px solid rgba(15, 23, 42, 0.18);
        border-radius: 8px;
        background: rgba(255, 255, 255, 0.96);
        color: #111827;
        box-shadow: 0 12px 32px rgba(15, 23, 42, 0.22);
        font: 12px/1.35 system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }
      #${PANEL_ID} .scid-title {
        font-weight: 700;
        margin-bottom: 8px;
      }
      #${PANEL_ID} .scid-label {
        display: grid;
        gap: 4px;
        margin-bottom: 8px;
        color: #475569;
      }
      #${PANEL_ID} input {
        box-sizing: border-box;
        width: 100%;
        height: 28px;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        padding: 0 7px;
        font: inherit;
      }
      #${PANEL_ID} .scid-row {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
        margin-bottom: 6px;
      }
      #${PANEL_ID} .scid-row.single {
        grid-template-columns: 1fr;
      }
      #${PANEL_ID} .scid-range {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 6px;
        margin-bottom: 8px;
        color: #475569;
      }
      #${PANEL_ID} .scid-range label {
        display: grid;
        gap: 4px;
      }
      #${PANEL_ID} button {
        height: 28px;
        border: 1px solid #94a3b8;
        border-radius: 6px;
        background: #f8fafc;
        color: #0f172a;
        cursor: pointer;
        font: inherit;
      }
      #${PANEL_ID} button:hover {
        background: #e2e8f0;
      }
      #${PANEL_ID} .scid-meta {
        display: flex;
        justify-content: space-between;
        gap: 8px;
        color: #64748b;
        font-size: 11px;
      }
    `;

    document.documentElement.appendChild(style);
    document.body.appendChild(panel);

    panel.addEventListener('click', (event) => {
      const button = event.target.closest('button[data-action]');
      if (!button) return;
      const action = button.dataset.action;
      if (action === 'pick-folder') pickDirectory().catch((error) => updateStatus(error.message));
      if (action === 'download-range') downloadRange().catch((error) => updateStatus(error.message));
      if (action === 'download-latest-4') downloadLatest(4).catch((error) => updateStatus(error.message));
      if (action === 'copy-latest-4') copyLatest(4).catch((error) => updateStatus(error.message));
      if (action === 'download-all') downloadLatest(getImageRecords().length).catch((error) => updateStatus(error.message));
      if (action === 'refresh') {
        refreshCount();
        updateStatus('refreshed');
      }
    });

    refreshCount();
    setInterval(refreshCount, 3000);
  }

  createPanel();
})();
