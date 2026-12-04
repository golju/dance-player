import test from 'node:test';
import assert from 'node:assert/strict';
import { amplitudePeaks, bindWaveform, waveformScrollLeft } from '../assets/js/waveform.mjs';

test('waveform uses absolute peaks across the whole track and all channels', () => {
  const channels = [[0.1, -0.5, 0.1, 0.4, 0.7], [0.2, 0.25, -0.9, 0.3, -0.2]]
    .map((channel) => Float32Array.from(channel));
  const decoded = { length: 5, numberOfChannels: 2, getChannelData: (index) => channels[index] };
  assert.deepEqual([...amplitudePeaks(decoded, 2)].map((peak) => peak.toFixed(1)), ['0.5', '0.9']);
  assert.equal(amplitudePeaks(decoded).length, 5);
});

test('waveform stays put until playback approaches the edge', () => {
  assert.equal(waveformScrollLeft(10, 100, 1600, 400, 0), 0);
  assert.equal(waveformScrollLeft(20, 100, 1600, 400, 0), 0);
  assert.equal(waveformScrollLeft(25, 100, 1600, 400, 0), 80);
  assert.equal(waveformScrollLeft(100, 100, 1600, 400, 1000), 1200);
  assert.ok(Math.abs(waveformScrollLeft(10, 100, 1600, 400, 300) - 80) < 0.001);
  assert.equal(waveformScrollLeft(35, 100, 1600, 400, 200, 0.9), 200);
});

test('decoded waveform seeks without changing playback and hides for unsupported audio', async (t) => {
  class Element extends EventTarget {
    hidden = true;
    value = '0';
    width = 720;
    height = 208;
    style = new Map();
    clientWidth = 400;
    scrollWidth = 1600;
    scrollLeft = 0;
    getAttribute() { return null; }
    setAttribute() {}
    setPointerCapture() {}
    getBoundingClientRect() { return { left: -200, width: 1600 }; }
    getContext() { return { canvas: this, clearRect() {}, fillRect() {} }; }
  }
  const doc = new Element();
  const elements = new Map();
  doc.getElementById = (id) => {
    if (!elements.has(id)) {
      const element = new Element();
      element.style.setProperty = element.style.set;
      elements.set(id, element);
    }
    return elements.get(id);
  };
  const globals = {
    document: doc,
    OfflineAudioContext: class {
      async decodeAudioData(bytes) {
        if (bytes.byteLength === 0) throw new Error('Unsupported codec');
        return { length: 2, numberOfChannels: 1, getChannelData: () => Float32Array.of(0.3, -0.8) };
      }
    },
    requestAnimationFrame: () => 1,
    cancelAnimationFrame: () => {},
  };
  for (const [key, value] of Object.entries(globals)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => previous ? Object.defineProperty(globalThis, key, previous) : delete globalThis[key]);
  }

  const audio = Object.assign(new Element(), { duration: 90, currentTime: 50, paused: true });
  const load = bindWaveform(audio, (time) => { audio.currentTime = time; }, String);
  const wave = doc.getElementById('track-wave');
  const range = doc.getElementById('wave-seek');
  await load(new Blob(['audio']));
  assert.equal(wave.hidden, false);
  assert.equal(range.max, '90');
  assert.equal(range.value, '50');

  range.value = '62';
  range.dispatchEvent(new Event('input'));
  assert.equal(audio.currentTime, 62);
  assert.equal(audio.paused, true);
  audio.paused = false;
  audio.dispatchEvent(new Event('play'));
  range.value = '70';
  range.dispatchEvent(new Event('input'));
  assert.equal(audio.currentTime, 70);
  assert.equal(audio.paused, false);

  const plot = doc.getElementById('wave-plot');
  const scroller = doc.getElementById('wave-scroller');
  assert.equal(plot.style.get('--wave-progress'), `${100 * 70 / 90}%`);
  const fire = (element, type, fields) => element.dispatchEvent(Object.assign(new Event(type), fields));
  fire(scroller, 'pointerdown', { isPrimary: true, button: 0, pointerId: 7, clientX: 100 });
  const previousScroll = scroller.scrollLeft;
  fire(scroller, 'pointermove', { pointerType: 'mouse', pointerId: 7, clientX: 80 });
  assert.equal(scroller.scrollLeft, previousScroll + 20);
  fire(doc, 'pointerup', { pointerId: 7 });
  fire(plot, 'click', { clientX: 200 });
  assert.equal(audio.currentTime, 70);
  audio.currentTime = 71;
  audio.dispatchEvent(new Event('timeupdate'));
  assert.equal(scroller.scrollLeft, previousScroll + 20);

  scroller.scrollLeft = 200;
  fire(scroller, 'pointerdown', { isPrimary: true, button: 0, pointerId: 8, clientX: 380 });
  fire(doc, 'pointerup', { pointerId: 8 });
  fire(plot, 'click', { clientX: 380 });
  assert.equal(audio.currentTime, 32.625);
  assert.equal(scroller.scrollLeft, 200);
  assert.equal(audio.paused, false);

  await load(new Blob([]));
  assert.equal(wave.hidden, true);
  assert.equal(audio.paused, false);
});
