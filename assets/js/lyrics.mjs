const MAX_BYTES = 96 * 1024;
const MAX_TRACKS = 12;
const STORE = 'dance-player:lyrics:v1';
const TIMESTAMP = '(\\d{1,4}):([0-5]?\\d)(?:[.:](\\d{1,3}))?';
const LINE_STAMP = new RegExp(`^\\[${TIMESTAMP}\\]\\s*`);
const WORD_STAMP = new RegExp(`<${TIMESTAMP}>`, 'g');

function lyricsEncodings(bytes) {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return ['utf-16le'];
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return ['utf-16be'];
  return bytes.includes(0) ? ['utf-8', 'utf-16le', 'utf-16be'] : ['utf-8'];
}

function decodeLyrics(bytes) {
  for (const encoding of lyricsEncodings(bytes)) {
    const source = new TextDecoder(encoding).decode(bytes);
    if (source.includes('\0')) continue;
    const cues = parseLrc(source);
    if (cues.some((cue) => cue.text)) return { source, cues };
  }
  throw new Error('no lyrics');
}

function milliseconds(match) {
  return (Number(match[1]) * 60 + Number(match[2])) * 1000
    + Number((match[3] ?? '').padEnd(3, '0'));
}

export function parseLrc(source) {
  const bilingual = /^\s*\[translation\s*:\s*ru\]\s*$/im.test(source);
  const offset = Number(source.match(/^\s*\[offset\s*:\s*([+-]?\d{1,9})\s*\]/im)?.[1] ?? 0);
  const cues = new Map();
  for (const raw of source.split(/\r\n|\r|\n/)) {
    let line = raw.trim();
    const times = [];
    let match;
    while ((match = line.match(LINE_STAMP))) {
      times.push(milliseconds(match));
      line = line.slice(match[0].length);
    }
    if (!times.length) continue;
    const stamps = [...line.matchAll(WORD_STAMP)];
    const text = line.replace(WORD_STAMP, '').trim();
    for (const start of times) {
      const time = Math.max(0, start + offset);
      const previous = cues.get(time);
      if (bilingual && previous?.text) {
        if (text) previous.translation = text;
        else cues.set(time, { time, text: '' });
        continue;
      }
      if (previous?.text && text && previous.text !== text) {
        cues.set(time, { time, text: previous.text + '\n' + text });
      } else if (!previous?.text) {
        const cue = { time, text };
        if (stamps.length && text) {
          const shift = start - times[0] + offset;
          cue.parts = [{ text: line.slice(0, stamps[0].index), time }];
          stamps.forEach((stamp, index) => {
            const part = line.slice(stamp.index + stamp[0].length, stamps[index + 1]?.index);
            if (part) cue.parts.push({ text: part, time: Math.max(time, milliseconds(stamp) + shift) });
          });
          const lastStamp = stamps.at(-1);
          if (lastStamp.index + lastStamp[0].length === line.length) {
            cue.end = Math.max(time, milliseconds(lastStamp) + shift);
          }
        }
        cues.set(time, cue);
      }
    }
  }
  return [...cues.values()].sort((a, b) => a.time - b.time);
}

export function activeCueIndex(cues, seconds) {
  if (!Number.isFinite(seconds)) return -1;
  let low = 0;
  let high = cues.length;
  const milliseconds = seconds * 1000;
  while (low < high) {
    const mid = low + ((high - low) >> 1);
    if (cues[mid].time <= milliseconds) low = mid + 1;
    else high = mid;
  }
  return low - 1;
}

function readTracks() {
  try {
    const records = JSON.parse(localStorage.getItem(STORE) || '[]');
    return Array.isArray(records) ? records.filter((v) =>
      typeof v?.key === 'string' && typeof v.source === 'string' &&
      v.source.length <= MAX_BYTES && typeof v.name === 'string') : [];
  } catch {
    return [];
  }
}

function persist(key, record) {
  try {
    const records = readTracks().filter((v) => v.key !== key);
    if (record) records.unshift({ key, ...record });
    localStorage.setItem(STORE, JSON.stringify(records.slice(0, MAX_TRACKS)));
  } catch {
    // The lyrics still work for this session if storage is unavailable or full.
  }
}

export function bindLyrics(audio, audioFile, strings, seek) {
  const panel = document.getElementById('lyrics-panel');
  const input = document.getElementById('lyrics-file');
  const pick = document.getElementById('lyrics-pick');
  const pickLabel = document.getElementById('lyrics-pick-label');
  const remove = document.getElementById('lyrics-remove');
  const status = document.getElementById('lyrics-status');
  const browser = document.getElementById('lyrics-browser');
  const scroll = document.getElementById('lyrics-scroll');
  const follow = document.getElementById('lyrics-follow');
  const fileMenu = document.getElementById('lyrics-file-menu');
  const replacementInput = document.getElementById('lyrics-replace-file');
  let key = '';
  let cues = [];
  let error = '';
  let request = 0;
  let following = true;
  let renderedCues;
  let rows = [];
  let activeRow;
  let firstRowIndex;
  let translated = false;
  let previewRow;
  let activeWord;
  let filledWords = 0;
  let animationFrame = null;

  let scrollFrame = null;

  function stopAutoScroll() {
    if (scrollFrame === null) return;
    cancelAnimationFrame(scrollFrame);
    scrollFrame = null;
  }

  function setFollowing(value) {
    scroll.classList.toggle('lyrics-panel__scroll--manual', !value);
    following = value;
    follow.hidden = value;
    if (!value) stopAutoScroll();
  }

  function scrollToCurrentLine(instant = false) {
    stopAutoScroll();
    const centeredRow = activeRow ?? previewRow;
    if (!centeredRow) return;

    const row = centeredRow.element.getBoundingClientRect();
    const viewport = scroll.getBoundingClientRect();
    const start = scroll.scrollTop;
    const centerOffset = (row.top + row.height / 2) - (viewport.top + viewport.height / 2);
    const target = Math.max(0, Math.min(start + centerOffset, scroll.scrollHeight - scroll.clientHeight));
    const distance = target - start;
    if (instant || Math.abs(distance) < 1 || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      scroll.scrollTo({ top: target, behavior: 'instant' });
      return;
    }

    const duration = Math.min(340, 210 + Math.abs(distance) * 0.35);
    let startedAt;
    function animate(now) {
      startedAt ??= now;
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - (1 - progress) ** 3;
      scroll.scrollTop = start + distance * eased;
      scrollFrame = progress < 1 ? requestAnimationFrame(animate) : null;
    }
    scrollFrame = requestAnimationFrame(animate);
  }

  function buildRows() {
    stopAutoScroll();
    renderedCues = cues;
    translated = cues.some(cue => cue.translation);
    scroll.classList.toggle('lyrics-panel__scroll--translated', translated);
    activeRow = previewRow = activeWord = undefined;
    filledWords = 0;
    rows = cues.map((cue, index) => {
      if (!cue.text) return null;
      const element = document.createElement(cue.parts ? 'div' : 'button');
      element.className = 'lyrics-panel__row';
      element.dir = 'auto';
      const words = [];
      if (!cue.parts) {
        element.type = 'button';
        element.classList.add('lyrics-panel__line-button');
        element.addEventListener('click', () => seek(cue.time / 1000));
        const tokens = cue.text.split(/(\s+)/);
        const wordCount = tokens.filter((token) => /\S/.test(token)).length;
        const end = cues[index + 1]?.time ?? cue.time + wordCount * 450;
        const step = (end - cue.time) / wordCount;
        for (const token of tokens) {
          if (/\S/.test(token)) {
            const span = document.createElement('span');
            span.className = 'lyrics-panel__word';
            span.textContent = token;
            element.append(span);
            words.push({ element: span, time: cue.time + words.length * step });
          } else {
            element.append(token);
          }
        }
      }
      for (const part of cue.parts ?? []) {
        const text = part.text.trim();
        if (!text) {
          element.append(part.text);
          continue;
        }
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'lyrics-panel__jump lyrics-panel__word';
        button.textContent = text;
        button.addEventListener('click', () => seek(part.time / 1000));
        element.append(part.text.match(/^\s*/)[0], button, part.text.match(/\s*$/)[0]);
        words.push({ element: button, time: part.time });
      }
      if (cue.translation) {
        const translation = document.createElement('span');
        translation.className = 'lyrics-panel__translation';
        translation.lang = 'ru';
        translation.textContent = cue.translation;
        element.append(translation);
      }
      return { element, words, end: cue.end ?? cues[index + 1]?.time };
    });
    const visibleRows = rows.filter(Boolean);
    firstRowIndex = rows.findIndex(Boolean);
    scroll.replaceChildren(...visibleRows.map(({ element }) => element));
    scroll.scrollTop = 0;
  }

  function renderBrowser(index) {
    const rebuilt = renderedCues !== cues;
    if (rebuilt) buildRows();
    const row = audio.ended ? null : rows[index];
    // Preview the next phrase without activating its words during instrumental breaks.
    let preview;
    if (!audio.ended && !row) {
      if (index < firstRowIndex) preview = rows[firstRowIndex];
      else if (translated) preview = rows.find((candidate, i) => i > index && candidate);
    }
    const wasCentered = row && row === previewRow;
    const previewChanged = preview !== previewRow;
    if (previewChanged) {
      previewRow?.element.removeAttribute('data-lyrics-preview');
      previewRow = preview;
      previewRow?.element.setAttribute('data-lyrics-preview', '');
    }
    const rowChanged = row !== activeRow;
    if (rowChanged) {
      for (const word of activeRow?.words.slice(0, filledWords) ?? []) {
        word.element.classList.remove('is-filled');
      }
      filledWords = 0;
      activeRow?.element.removeAttribute('aria-current');
      activeRow = row;
      activeRow?.element.setAttribute('aria-current', 'true');
    }
    if (following && (rowChanged || previewChanged)) scrollToCurrentLine(rebuilt || Boolean(wasCentered));
    const time = audio.currentTime * 1000;
    const wordIndex = row?.words.findLastIndex((word) => word.time <= time) ?? -1;
    const fillCount = Math.max(0, wordIndex);
    for (let i = Math.min(filledWords, fillCount); i < Math.max(filledWords, fillCount); i++) {
      row.words[i].element.classList.toggle('is-filled', i < fillCount);
    }
    filledWords = fillCount;
    const word = row?.words[wordIndex];
    if (word !== activeWord) {
      activeWord?.element.classList.remove('is-current');
      activeWord = word;
      word?.element.classList.add('is-current');
    }
    if (!word) return;
    const end = row.words[wordIndex + 1]?.time ?? row.end ?? word.time + 450;
    const progress = Math.min(1, (time - word.time) / Math.max(1, end - word.time));
    word.element.style.setProperty('--word-progress', `${progress * 100}%`);
  }

  function updateAnimation() {
    if (!cues.length || audio.paused || audio.ended) {
      if (animationFrame !== null) cancelAnimationFrame(animationFrame);
      animationFrame = null;
    } else if (animationFrame === null) {
      animationFrame = requestAnimationFrame(() => {
        animationFrame = null;
        renderBrowser(activeCueIndex(cues, audio.currentTime));
        updateAnimation();
      });
    }
  }

  function setText(el, value) {
    if (el.textContent !== value) el.textContent = value;
  }

  function render() {
    const s = strings();
    const index = activeCueIndex(cues, audio.currentTime);
    panel.hidden = !key;
    browser.hidden = !cues.length;
    follow.hidden = !cues.length || following;
    renderBrowser(index);
    updateAnimation();
    fileMenu.hidden = !cues.length;
    pick.hidden = Boolean(cues.length);
    setText(pickLabel, s.lyrics_add);
    setText(status, error ? s[error] : '');
    status.hidden = !error;
    status.classList.toggle('lyrics-panel__status--error', Boolean(error));
  }

  follow.addEventListener('click', () => {
    scroll.focus({ preventScroll: true });
    setFollowing(true);
    scrollToCurrentLine();
  });
  for (const event of ['wheel', 'touchmove']) {
    scroll.addEventListener(event, () => setFollowing(false), { passive: true });
  }
  scroll.addEventListener('pointerdown', (event) => {
    if (event.target === scroll && event.pointerType === 'mouse') setFollowing(false);
  });
  scroll.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key)) setFollowing(false);
  });
  globalThis.addEventListener?.('resize', () => {
    if (following) scrollToCurrentLine();
  });

  function loadTrack(trackKey) {
    request++;
    key = trackKey;
    const saved = key && readTracks().find((record) => record.key === key);
    cues = saved ? parseLrc(saved.source) : [];
    fileMenu.open = false;
    error = '';
    setFollowing(true);
    input.value = '';
    render();
    return Boolean(saved);
  }

  function changeTrack() {
    const file = audioFile.files?.[0];
    loadTrack(file ? JSON.stringify([file.name, file.size, file.lastModified]) : '');
  }

  document.addEventListener('click', (event) => {
    if (fileMenu.open && !event.composedPath().includes(fileMenu)) fileMenu.open = false;
  }, { capture: true });

  async function importLyrics(getFile, remember) {
    const pending = ++request;
    error = '';
    try {
      const file = await getFile();
      if (pending !== request) return;
      if (file.size > MAX_BYTES) throw new Error('size');
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (pending !== request) return;
      const { source, cues: parsed } = decodeLyrics(bytes);
      cues = parsed;
      fileMenu.open = false;
      setFollowing(true);
      if (remember) persist(key, { name: file.name, source });
    } catch (e) {
      if (pending !== request) return;
      error = e.message === 'size' ? 'lyrics_too_large' : 'lyrics_invalid';
    }
    render();
    if (remember && !error) scroll.focus({ preventScroll: true });
  }
  for (const picker of [input, replacementInput]) {
    picker.addEventListener('change', () => {
      const file = picker.files?.[0];
      if (file && key) void importLyrics(() => file, true).finally(() => {
        if (picker.files?.[0] === file) picker.value = '';
      });
    });
  }
  remove.addEventListener('click', () => {
    request++;
    persist(key, key.startsWith('project:') ? { name: '', source: '' } : undefined);
    cues = [];
    error = '';
    render();
    input.focus();
  });
  audioFile.addEventListener('change', changeTrack);
  for (const event of ['timeupdate', 'seeking', 'seeked', 'loadedmetadata', 'play', 'pause', 'ended']) {
    audio.addEventListener(event, render);
  }
  document.addEventListener('dance-player:lang', render);
  changeTrack();
  return function loadProjectLyrics(id, url) {
    const hasSavedChoice = loadTrack(`project:${id}`);
    if (!hasSavedChoice && url) void importLyrics(async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error('lyrics fetch failed');
      return new File([await response.blob()], url.split('/').pop());
    }, false);
  };
}
