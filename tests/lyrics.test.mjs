import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseLrc, activeCueIndex } from '../assets/js/lyrics.mjs';

test('parses sorted LRC milliseconds and repeated timestamps with metadata', () => {
  assert.deepEqual(parseLrc('\uFEFF[ar:Artist]\r\n[offset:+250]\r\n[00:04.25][00:01.2] First\r\n[00:02.123]Second'), [
    { time: 1450, text: 'First' },
    { time: 2373, text: 'Second' },
    { time: 4500, text: 'First' },
  ]);
});

test('accepts empty cues for instrumental gaps and removes word tags', () => {
  assert.deepEqual(parseLrc('[offset:-150]\n[00:00.010]<00:00.00>Word <00:00.50>two\n[00:05.00]\n[00:99.1]Invalid\nuntimed'), [
    { time: 0, text: 'Word two', parts: [
      { time: 0, text: '' }, { time: 0, text: 'Word ' }, { time: 350, text: 'two' },
    ] }, { time: 4850, text: '' },
  ]);
});

test('keeps text literal and combines concurrent lines', () => {
  assert.deepEqual(parseLrc('[0:1.0]<img src=x>\n[00:01.00]Translated'), [
    { time: 1000, text: '<img src=x>\nTranslated' },
  ]);
});

test('finds the active line at, before and after each boundary, including rewinds', () => {
  const cues = parseLrc('[00:01.00]a\n[00:03.00]b\n[00:05.00]');
  for (const [seconds, expected] of [[0,-1],[1,0],[4.999,1],[5,2],[60,2],[3,1],[.5,-1]]) {
    assert.equal(activeCueIndex(cues, seconds), expected);
  }
  assert.equal(activeCueIndex([], 1), -1);
  assert.equal(activeCueIndex(cues, NaN), -1);
});

test('player binds imports, media events, errors, persistence and track changes', async () => {
  const { bindLyrics } = await import('../assets/js/lyrics.mjs');
  class FakeElement extends EventTarget {
    hidden = false;
    textContent = '';
    files = [];
    currentTime = 0;
    paused = true;
    style = { setProperty() {} };
    classList = { toggle() {}, add() {}, remove() {} };
    setAttribute() {}
    removeAttribute() {}
    append() {}
    replaceChildren() {}
    scrollTo() {}
    getBoundingClientRect() { return { top: 0, height: 100 }; }
    focus() { this.focused = true; }
    click() { this.dispatchEvent(new Event('click')); }
  }
  const ids = ['lyrics-panel','lyrics-file','lyrics-pick','lyrics-remove','lyrics-details','lyrics-current','lyrics-next','lyrics-status','lyrics-toggle','lyrics-browser','lyrics-scroll','lyrics-follow','lyrics-file-menu','lyrics-replace'];
  const elements = Object.fromEntries(ids.map((id) => [id, new FakeElement()]));
  const doc = new FakeElement();
  doc.getElementById = (id) => elements[id];
  doc.createElement = () => new FakeElement();
  const storage = new Map();
  const oldDoc = globalThis.document;
  const oldMatchMedia = globalThis.matchMedia;
  const oldStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  globalThis.document = doc;
  globalThis.matchMedia = () => ({ matches: true });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, value: {
      getItem: (key) => storage.get(key),
      setItem: (key, value) => storage.set(key, value),
    },
  });
  const audio = new FakeElement();
  const file = new FakeElement();
  const track = { name: 'rehearsal.mp3', size: 100, lastModified: 1 };
  const emit = (node, type) => node.dispatchEvent(new Event(type));
  const selectTrack = (value) => { file.files = [value]; emit(file, 'change'); };
  const selectLyrics = async (value, name = 'rehearsal.lrc') => {
    elements['lyrics-file'].files = [new File([value], name)];
    emit(elements['lyrics-file'], 'change');
    await new Promise(setImmediate);
  };
  const seek = (seconds, type) => { audio.currentTime = seconds; emit(audio, type); };
  try {
    bindLyrics(audio, file, () => ({
      lyrics_add: 'Add', lyrics_change: 'Replace', lyrics_invalid: 'Invalid',
    }));
    assert.equal(elements['lyrics-panel'].hidden, true);
    selectTrack(track);
    assert.equal(elements['lyrics-panel'].hidden, false);
    await selectLyrics('[00:01.00]First\n[00:02.00]Second\n[00:03.00]\n[00:04.00]Third');
    assert.equal(elements['lyrics-next'].textContent, 'First');
    seek(1.04, 'timeupdate');
    assert.equal(elements['lyrics-current'].textContent, 'First');
    seek(3.2, 'seeking');
    assert.equal(elements['lyrics-current'].textContent, '');
    assert.equal(elements['lyrics-next'].textContent, 'Third');
    seek(2.2, 'seeked');
    assert.equal(elements['lyrics-current'].textContent, 'Second');
    const utf16le = Buffer.from('\uFEFF[00:02.00]Вторая строка', 'utf16le');
    await selectLyrics(utf16le);
    assert.equal(elements['lyrics-current'].textContent, 'Вторая строка');
    await selectLyrics(Buffer.from(utf16le).swap16());
    assert.equal(elements['lyrics-current'].textContent, 'Вторая строка');
    await selectLyrics('[00:02.00]Second');
    await selectLyrics('invalid');
    assert.equal(elements['lyrics-status'].textContent, 'Invalid');
    assert.equal(elements['lyrics-current'].textContent, 'Second');
    selectTrack({ ...track, name: 'another.mp3' });
    assert.equal(elements['lyrics-details'].hidden, true);
    selectTrack(track);
    assert.equal(elements['lyrics-current'].textContent, 'Second');
    elements['lyrics-remove'].click();
    assert.equal(elements['lyrics-details'].hidden, true);
    selectTrack(track);
    assert.equal(elements['lyrics-details'].hidden, true);
  } finally {
    if (oldDoc === undefined) delete globalThis.document;
    else globalThis.document = oldDoc;
    if (oldMatchMedia === undefined) delete globalThis.matchMedia;
    else globalThis.matchMedia = oldMatchMedia;
    if (oldStorage) Object.defineProperty(globalThis, 'localStorage', oldStorage);
    else delete globalThis.localStorage;
  }
});
