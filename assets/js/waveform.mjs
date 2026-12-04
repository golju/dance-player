export function amplitudePeaks(buffer, bins = 720) {
  const count = Math.min(buffer.length, bins);
  const peaks = new Float32Array(count);
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let bin = 0; bin < count; bin++) {
      const start = Math.floor(bin * samples.length / count);
      const end = Math.floor((bin + 1) * samples.length / count);
      for (let i = start; i < end; i++) {
        peaks[bin] = Math.max(peaks[bin], Math.abs(samples[i]));
      }
    }
  }
  return peaks;
}

const fraction = (value) => Math.min(1, Math.max(0, value));

const FOLLOW_EDGE = 0.8;

export function waveformScrollLeft(time, duration, totalWidth, viewportWidth, scrollLeft, followEdge = FOLLOW_EDGE) {
  const position = totalWidth * fraction(time / duration);
  const localPosition = position - scrollLeft;
  if (localPosition >= 0 && localPosition <= viewportWidth * followEdge) return scrollLeft;
  const offset = viewportWidth * (localPosition < 0 ? 1 - FOLLOW_EDGE : followEdge);
  return Math.max(0, Math.min(totalWidth - viewportWidth, position - offset));
}

export function bindWaveform(audio, seek, formatTime) {
  const wave = document.getElementById('track-wave');
  const scroller = document.getElementById('wave-scroller');
  const plot = document.getElementById('wave-plot');
  const base = document.getElementById('wave-peaks').getContext('2d');
  const played = document.getElementById('wave-played').getContext('2d');
  const range = document.getElementById('wave-seek');
  const startLabel = document.getElementById('wave-start');
  const endLabel = document.getElementById('wave-end');
  const theme = globalThis.matchMedia?.('(prefers-color-scheme: dark)');
  let peaks;
  let job;
  let frame = null;
  let following = true;
  let followEdge = FOLLOW_EDGE;
  let pointer;
  let dragged = false;

  function draw(context, color, maxPeak) {
    const { width, height } = context.canvas;
    const stride = width / peaks.length;
    context.clearRect(0, 0, width, height);
    context.fillStyle = color;
    peaks.forEach((peak, i) => {
      const level = Math.min(1, (peak / maxPeak) ** 0.4 * 1.24);
      const heightPx = Math.max(2, level * (height - 8));
      context.fillRect(i * stride, (height - heightPx) / 2, Math.max(1, stride * 0.72), heightPx);
    });
  }

  function drawWave() {
    if (!peaks?.length) return;
    const maxPeak = Math.max(0.01, ...peaks);
    draw(base, '#7396d9', maxPeak);
    draw(played, theme?.matches ? '#ffb878' : '#a65327', maxPeak);
  }

  function updateBounds() {
    if (wave.hidden || !scroller.scrollWidth) return;
    const start = fraction(scroller.scrollLeft / scroller.scrollWidth) * audio.duration;
    const end = fraction((scroller.scrollLeft + scroller.clientWidth) / scroller.scrollWidth) * audio.duration;
    startLabel.textContent = formatTime(start);
    endLabel.textContent = formatTime(end);
  }

  function update() {
    const duration = audio.duration;
    wave.hidden = !peaks?.length || !Number.isFinite(duration) || duration <= 0 || Boolean(audio.error);
    if (wave.hidden) return;
    const time = Math.max(0, Math.min(duration, audio.currentTime));
    range.max = String(duration);
    range.value = String(time);
    const label = formatTime(time);
    if (range.getAttribute('aria-valuetext') !== label) range.setAttribute('aria-valuetext', label);
    plot.style.setProperty('--wave-progress', `${100 * time / duration}%`);
    if (following) {
      scroller.scrollLeft = waveformScrollLeft(
        time, duration, scroller.scrollWidth, scroller.clientWidth, scroller.scrollLeft, followEdge,
      );
    }
    updateBounds();
  }

  function animate() {
    frame = null;
    update();
    if (!wave.hidden && !audio.paused && !audio.ended) frame = requestAnimationFrame(animate);
  }

  function syncMotion() {
    if (frame !== null) cancelAnimationFrame(frame);
    animate();
  }

  async function loadWaveform(source) {
    job?.abort();
    const currentJob = new AbortController();
    job = currentJob;
    peaks = undefined;
    following = true;
    followEdge = FOLLOW_EDGE;
    pointer = undefined;
    dragged = false;
    syncMotion();
    try {
      const Decoder = globalThis.OfflineAudioContext || globalThis.webkitOfflineAudioContext;
      if (!source || !Decoder || !base || !played) return;
      const bytes = typeof source === 'string'
        ? await fetch(source, { signal: currentJob.signal }).then((response) => {
          if (!response.ok) throw new Error('Audio unavailable');
          return response.arrayBuffer();
        })
        : await source.arrayBuffer();
      if (currentJob.signal.aborted) return;
      const decoded = await new Decoder(1, 1, 44100).decodeAudioData(bytes);
      if (currentJob.signal.aborted) return;
      peaks = amplitudePeaks(decoded);
      drawWave();
      syncMotion();
    } catch {
      // The regular seek bar remains usable without the decoded waveform.
    }
  }

  function goTo(time) {
    const position = fraction(time / audio.duration) * scroller.scrollWidth - scroller.scrollLeft;
    const relative = scroller.clientWidth ? position / scroller.clientWidth : 0;
    followEdge = relative <= 1 ? Math.max(FOLLOW_EDGE, relative) : FOLLOW_EDGE;
    following = true;
    seek(time);
    update();
  }

  range.addEventListener('input', () => goTo(Number(range.value)));
  plot.addEventListener('click', (event) => {
    if (dragged) return;
    const bounds = plot.getBoundingClientRect();
    if (bounds.width > 0) goTo(fraction((event.clientX - bounds.left) / bounds.width) * audio.duration);
  });

  scroller.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    following = false;
    dragged = false;
    pointer = { id: event.pointerId, x: event.clientX, left: scroller.scrollLeft };
  });
  scroller.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer?.id) return;
    const offset = pointer.x - event.clientX;
    if (!dragged && Math.abs(offset) < 6) return;
    if (!dragged && event.pointerType === 'mouse') scroller.setPointerCapture(event.pointerId);
    dragged = true;
    if (event.pointerType === 'mouse') scroller.scrollLeft = pointer.left + offset;
  });
  document.addEventListener('pointerup', (event) => {
    if (event.pointerId === pointer?.id) pointer = undefined;
  });
  scroller.addEventListener('pointercancel', (event) => {
    if (event.pointerId !== pointer?.id) return;
    pointer = undefined;
    dragged = true;
  });
  scroller.addEventListener('wheel', (event) => {
    if (event.deltaX || event.shiftKey) following = false;
  }, { passive: true });
  scroller.addEventListener('scroll', updateBounds, { passive: true });
  globalThis.addEventListener?.('resize', update);
  theme?.addEventListener('change', drawWave);
  for (const event of ['loadedmetadata', 'durationchange', 'emptied', 'play', 'pause', 'ended', 'error']) {
    audio.addEventListener(event, syncMotion);
  }
  for (const event of ['timeupdate', 'seeking', 'seeked']) audio.addEventListener(event, update);
  return loadWaveform;
}
