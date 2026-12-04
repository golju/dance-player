const MAX_BYTES = 96 * 1024;
const MAX_TRACKS = 12;
const STORE = 'dance-player:lyrics:v1';

export function parseLrc(source) {
  const offset = Number(source.match(/^\s*\[offset\s*:\s*([+-]?\d{1,9})\s*\]/im)?.[1] ?? 0);
  const cues = new Map();
  for (const raw of source.split(/\r\n|\r|\n/)) {
    let line = raw.trim();
    const times = [];
    let match;
    while ((match = line.match(/^\[(\d{1,4}):([0-5]?\d)(?:[.:](\d{1,3}))?\]\s*/))) {
      const ms = (Number(match[1]) * 60 + Number(match[2])) * 1000
        + Number((match[3] ?? '').padEnd(3, '0'));
      times.push(Math.max(0, ms + offset));
      line = line.slice(match[0].length);
    }
    // Enhanced LRC can include per-word stamps; this view displays whole lines.
    const text = line.replace(/<\d{1,4}:[0-5]?\d(?:[.:]\d{1,3})?>/g, '').trim();
    for (const time of times) {
      const previous = cues.get(time);
      cues.set(time, previous && text && previous !== text ? previous + '\n' + text : text || previous || '');
    }
  }
  return [...cues].sort(([a], [b]) => a - b).map(([time, text]) => ({ time, text }));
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

export function bindLyrics(audio, audioFile, strings) {
  const panel = document.getElementById('lyrics-panel');
  const input = document.getElementById('lyrics-file');
  const pick = document.getElementById('lyrics-pick');
  const remove = document.getElementById('lyrics-remove');
  const details = document.getElementById('lyrics-details');
  const now = document.getElementById('lyrics-current');
  const next = document.getElementById('lyrics-next');
  const status = document.getElementById('lyrics-status');
  let key = '';
  let cues = [];
  let name = '';
  let error = '';
  let request = 0;

  function setText(el, value) {
    if (el.textContent !== value) el.textContent = value;
  }

  function render() {
    const s = strings();
    const index = activeCueIndex(cues, audio.currentTime);
    const current = audio.ended ? '' : cues[index]?.text || '';
    const upcoming = audio.ended ? '' : cues[index + 1]?.text || '';
    setText(now, current);
    setText(next, upcoming);
    details.hidden = !cues.length;
    remove.hidden = !cues.length;
    panel.hidden = !key;
    setText(pick, cues.length ? s.lyrics_change : s.lyrics_add);
    setText(status, error ? s[error] : name);
    status.hidden = !error && !name;
    status.classList.toggle('lyrics-panel__status--error', Boolean(error));
  }

  function changeTrack() {
    request++;
    const file = audioFile.files?.[0];
    key = file ? JSON.stringify([file.name, file.size, file.lastModified]) : '';
    const saved = key && readTracks().find((record) => record.key === key);
    cues = saved ? parseLrc(saved.source) : [];
    name = cues.length ? saved.name : '';
    error = '';
    input.value = '';
    render();
  }

  pick.addEventListener('click', () => input.click());
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    input.value = '';
    if (!file || !key) return;
    const pending = ++request;
    error = '';
    try {
      if (file.size > MAX_BYTES) throw new Error('size');
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (pending !== request) return;
      let encoding = 'utf-8';
      if (bytes[0] === 0xff && bytes[1] === 0xfe) encoding = 'utf-16le';
      if (bytes[0] === 0xfe && bytes[1] === 0xff) encoding = 'utf-16be';
      const source = new TextDecoder(encoding).decode(bytes);
      const parsed = parseLrc(source);
      if (!parsed.some((cue) => cue.text)) throw new Error('no lyrics');
      cues = parsed;
      name = file.name;
      persist(key, { name, source });
    } catch (e) {
      if (pending !== request) return;
      error = e.message === 'size' ? 'lyrics_too_large' : 'lyrics_invalid';
    }
    render();
  });
  remove.addEventListener('click', () => {
    request++;
    persist(key);
    cues = [];
    name = '';
    error = '';
    render();
    pick.focus();
  });
  audioFile.addEventListener('change', changeTrack);
  for (const event of ['timeupdate', 'seeking', 'seeked', 'loadedmetadata', 'play', 'ended']) {
    audio.addEventListener(event, render);
  }
  document.addEventListener('dance-player:lang', render);
  changeTrack();
}
