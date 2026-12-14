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
    attributes = {};
    children = [];
    setAttribute(name, value) { this.attributes[name] = value; }
    removeAttribute(name) { delete this.attributes[name]; }
    append(child) { this.children.push(child); }
    replaceChildren(...children) { this.children = children; }
    scrollTo() {}
    getBoundingClientRect() { return { top: 0, height: 100 }; }
    focus() { this.focused = true; }
    click() { this.dispatchEvent(new Event('click')); }
  }
  const ids = ['lyrics-panel','lyrics-file','lyrics-pick','lyrics-pick-label','lyrics-remove','lyrics-status','lyrics-browser','lyrics-scroll','lyrics-follow','lyrics-file-menu','lyrics-replace-file'];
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
  const rows = () => elements['lyrics-scroll'].children;
  const text = (row) => row?.children.map((child) => typeof child === 'string' ? child : child.textContent).join('') ?? '';
  const current = () => text(rows().find((row) => row.attributes['aria-current']));
  try {
    bindLyrics(audio, file, () => ({
      lyrics_add: 'Add', lyrics_change: 'Replace', lyrics_invalid: 'Invalid',
    }));
    assert.equal(elements['lyrics-panel'].hidden, true);
    selectTrack(track);
    assert.equal(elements['lyrics-panel'].hidden, false);
    await selectLyrics('[00:01.00]First\n[00:02.00]Second\n[00:03.00]\n[00:04.00]Third');
    assert.equal(rows()[0].attributes['data-lyrics-preview'], '');
    assert.equal(text(rows()[0]), 'First');
    seek(1.04, 'timeupdate');
    assert.equal(current(), 'First');
    seek(3.2, 'seeking');
    assert.equal(current(), '');
    assert.equal(text(rows().at(-1)), 'Third');
    seek(2.2, 'seeked');
    assert.equal(current(), 'Second');
    await selectLyrics('[translation:ru]\n[00:00]\n[00:02]Un\n[00:02]Один\n[00:03]\n[00:04]Deux\n[00:04]Два');
    assert.equal(rows().length, 2);
    seek(0, 'seeked');
    assert.equal(rows()[0].attributes['data-lyrics-preview'], '');
    assert.equal(current(), '');
    seek(2, 'timeupdate');
    assert.equal(rows()[0].attributes['data-lyrics-preview'], undefined);
    assert.equal(current(), 'UnОдин');
    seek(3.2, 'seeking');
    assert.equal(current(), '');
    assert.equal(rows()[0].attributes['data-lyrics-preview'], undefined);
    assert.equal(rows()[1].attributes['data-lyrics-preview'], '');
    assert.equal(text(rows()[1]), 'DeuxДва');
    seek(4, 'timeupdate');
    assert.equal(rows()[1].attributes['data-lyrics-preview'], undefined);
    assert.equal(current(), 'DeuxДва');
    seek(3.2, 'seeked');
    assert.equal(rows()[1].attributes['data-lyrics-preview'], '');
    elements['lyrics-scroll'].dispatchEvent(new Event('touchmove'));
    assert.equal(elements['lyrics-follow'].hidden, false);
    elements['lyrics-follow'].click();
    assert.equal(elements['lyrics-follow'].hidden, true);
    seek(2.2, 'seeked');
    assert.equal(current(), 'UnОдин');
    const utf16le = Buffer.from('\uFEFF[00:02.00]Вторая строка', 'utf16le');
    await selectLyrics(utf16le);
    assert.equal(current(), 'Вторая строка');
    await selectLyrics(Buffer.from(utf16le).swap16());
    assert.equal(current(), 'Вторая строка');
    await selectLyrics(Buffer.from('[00:02.00]Без метки', 'utf16le'));
    assert.equal(current(), 'Без метки');
    await selectLyrics(Buffer.from('[00:02.00]Другая кодировка', 'utf16le').swap16());
    assert.equal(current(), 'Другая кодировка');
    await selectLyrics('[00:02.00]Second');
    await selectLyrics('invalid');
    assert.equal(elements['lyrics-status'].textContent, 'Invalid');
    assert.equal(current(), 'Second');
    selectTrack({ ...track, name: 'another.mp3' });
    assert.equal(elements['lyrics-browser'].hidden, true);
    selectTrack(track);
    assert.equal(current(), 'Second');
    elements['lyrics-remove'].click();
    assert.equal(elements['lyrics-browser'].hidden, true);
    selectTrack(track);
    assert.equal(elements['lyrics-browser'].hidden, true);
  } finally {
    if (oldDoc === undefined) delete globalThis.document;
    else globalThis.document = oldDoc;
    if (oldMatchMedia === undefined) delete globalThis.matchMedia;
    else globalThis.matchMedia = oldMatchMedia;
    if (oldStorage) Object.defineProperty(globalThis, 'localStorage', oldStorage);
    else delete globalThis.localStorage;
  }
});

test('Russian translations stay separate from timed words and clear on pauses', () => {
  const source = '[00:01]<00:01>Un <00:02>deux<00:03>\n[00:01]Раз два\n[00:03]';
  const [original] = parseLrc(source.split('\n')[0]);
  assert.deepEqual(parseLrc('[translation:ru]\n' + source), [
    { ...original, translation: 'Раз два' },
    { time: 3000, text: '' },
  ]);
  assert.deepEqual(parseLrc(source)[0], { time: 1000, text: 'Un deux\nРаз два' });
});
