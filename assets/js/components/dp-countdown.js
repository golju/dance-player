/**
 * <dp-countdown> — full-screen "Starting in N" countdown with ring, beeps and cancel.
 *
 * Light DOM on purpose: existing CSS classes and data-i18n attributes keep working.
 *
 * API
 *   el.start({ seconds, resumeLabel, sound })  begin counting down
 *   el.stop()                                  go idle silently (no event)
 *   el.unlock(sound?)                          resume the audio context from a user gesture
 *   el.active                                  true while counting
 *   event "countdown-end"    — the time ran out
 *   event "countdown-cancel" — the user cancelled (button or Esc)
 */
import { haptic } from '../core/haptics.js?v=ui-8';

export class DpCountdown extends HTMLElement {
  #dialog = null;
  #num = null;
  #pill = null;
  #raf = null;
  #endMs = 0;
  #totalSec = 0;
  #lastSec = null;
  #sound = false;
  #idleTimer = 0;
  /** @type {AudioContext | null} */
  #audioCtx = null;
  #onVisible = () => {
    if (document.visibilityState !== 'visible') return;
    if (!this.#dialog?.classList.contains('countdown--ticking')) return;
    void this.unlock();
    const leftMs = Math.max(0, this.#endMs - Date.now());
    this.#updateRing(leftMs);
    if (this.#raf === null && leftMs > 0) this.#raf = requestAnimationFrame(this.#loop);
  };

  connectedCallback() {
    if (this.#dialog) {
      document.addEventListener('visibilitychange', this.#onVisible);
      return;
    }
    this.innerHTML = `
      <dialog class="countdown countdown--stage" aria-labelledby="countdown-heading">
        <div class="countdown__active" aria-live="polite">
          <div class="countdown__header">
            <span class="countdown__header-rule" aria-hidden="true"></span>
            <h2 class="dp-heading dp-heading--eyebrow" id="countdown-heading" data-i18n="countdown_starting_in">Starting in</h2>
            <span class="countdown__header-rule" aria-hidden="true"></span>
          </div>
          <div class="countdown__body">
            <div class="countdown__ring-shell">
              <svg class="countdown__ring" viewBox="0 0 120 120" aria-hidden="true">
                <defs>
                  <linearGradient id="countdown-ring-grad" x1="60" y1="120" x2="60" y2="0" gradientUnits="userSpaceOnUse">
                    <stop class="countdown-stop-a" offset="0%" />
                    <stop class="countdown-stop-b" offset="100%" />
                  </linearGradient>
                </defs>
                <circle class="countdown__ring-track" cx="60" cy="60" r="52" fill="none" pathLength="100" />
                <circle class="countdown__ring-progress" cx="60" cy="60" r="52" fill="none" pathLength="100" />
              </svg>
              <div class="countdown__ring-center">
                <span class="countdown-num" data-role="num">3</span>
              </div>
            </div>
            <p class="countdown__unit" data-i18n="countdown_seconds_label">seconds</p>
          </div>
          <div class="countdown__pill">
            <span class="countdown__pill-prefix" data-i18n="countdown_will_start_prefix">Will start from</span>
            <span class="countdown__pill-divider" aria-hidden="true"></span>
            <span class="countdown__pill-time" data-role="pill">0:00</span>
          </div>
        </div>
        <button class="countdown__toggle" type="button" aria-label="Cancel countdown" data-i18n-attr="aria-label:countdown_cancel" autofocus></button>
      </dialog>`;
    this.#dialog = this.querySelector('dialog');
    this.#num = this.querySelector('[data-role="num"]');
    this.#pill = this.querySelector('[data-role="pill"]');
    this.querySelector('.countdown__toggle').addEventListener('click', () => this.#cancel());
    this.#dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      this.#cancel();
    });
    document.addEventListener('visibilitychange', this.#onVisible);
  }

  disconnectedCallback() {
    document.removeEventListener('visibilitychange', this.#onVisible);
  }

  get active() {
    return this.#raf !== null;
  }

  /** @param {{ seconds: number, resumeLabel: string, sound?: boolean }} options */
  start({ seconds, resumeLabel, sound = false }) {
    this.#sound = sound;
    clearTimeout(this.#idleTimer);
    const soundReady = this.unlock();
    this.#cancelFrame();
    this.#totalSec = seconds;
    this.#endMs = Date.now() + seconds * 1000;
    const deadline = this.#endMs;

    this.#pill.textContent = resumeLabel;
    if (!this.#dialog.open) this.#dialog.showModal();
    this.#dialog.classList.add('countdown--ticking');
    this.#num.classList.add('is-ticking');
    this.#updateRing(seconds * 1000);
    this.#showSeconds(seconds);
    this.#lastSec = seconds;
    this.#raf = requestAnimationFrame(this.#loop);

    void soundReady.then(() => {
      if (this.#raf !== null && this.#endMs === deadline && Date.now() < deadline - (seconds - 1) * 1000) {
        this.#beep();
      }
    });
  }

  stop() {
    this.#cancelFrame();
    this.#totalSec = 0;
    this.#lastSec = null;
    if (!this.#dialog) return;
    if (this.#dialog.open) this.#dialog.close();
    // Keep the "ticking" look until the fade-out is over, or the layout jumps mid-fade.
    clearTimeout(this.#idleTimer);
    this.#idleTimer = setTimeout(() => this.#resetLook(), 320);
  }

  #resetLook() {
    if (this.#dialog.open) return;
    this.#dialog.style.removeProperty('--countdown-pct');
    this.#dialog.classList.remove('countdown--ticking');
    this.#num.classList.remove('is-ticking', 'countdown-num--double', 'is-pulse');
  }

  /** Call from a user gesture so the browser lets the beeps play. */
  async unlock(sound = this.#sound) {
    this.#sound = sound;
    if (!this.#sound) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      if (!this.#audioCtx || this.#audioCtx.state === 'closed') this.#audioCtx = new Ctx();
      if (this.#audioCtx.state !== 'running') await this.#audioCtx.resume();
    } catch {
      // The timer remains usable if the browser blocks audio.
    }
  }

  #cancel() {
    this.stop();
    this.dispatchEvent(new CustomEvent('countdown-cancel', { bubbles: true }));
  }

  #cancelFrame() {
    if (this.#raf !== null) {
      cancelAnimationFrame(this.#raf);
      this.#raf = null;
    }
  }

  #updateRing(leftMs) {
    const pct = this.#totalSec > 0 ? Math.min(1, Math.max(0, 1 - leftMs / (this.#totalSec * 1000))) : 0;
    this.#dialog.style.setProperty('--countdown-pct', String(pct));
  }

  /** Two-digit values (e.g. 10s) need a smaller headline or they clip inside the ring. */
  #showSeconds(n) {
    const s = String(n);
    this.#num.textContent = s;
    this.#num.classList.toggle('countdown-num--double', s.length >= 2);
    // Restart the little "thump" animation on every new digit.
    this.#num.classList.remove('is-pulse');
    void this.#num.offsetWidth;
    this.#num.classList.add('is-pulse');
  }

  #loop = () => {
    const leftMs = Math.max(0, this.#endMs - Date.now());
    const left = Math.ceil(leftMs / 1000);
    this.#updateRing(leftMs);

    if (left > 0 && left !== this.#lastSec) {
      this.#lastSec = left;
      this.#showSeconds(left);
      this.#beep(left === 1);
      haptic(left === 1 ? 40 : 12);
    }

    if (Date.now() >= this.#endMs) {
      this.#raf = null;
      this.stop();
      this.dispatchEvent(new CustomEvent('countdown-end', { bubbles: true }));
      return;
    }
    this.#raf = requestAnimationFrame(this.#loop);
  };

  #beep(isFinal = false) {
    const ctx = this.#audioCtx;
    if (!this.#sound || ctx?.state !== 'running') return;
    try {
    const now = ctx.currentTime;
    const duration = isFinal ? 0.34 : 0.17;
    const pulseFreq = isFinal ? 104 : 87;
    const shimmerFreq = isFinal ? 880 : 740;
    const pulsePeak = isFinal ? 0.36 : 0.28;
    const shimmerPeak = isFinal ? 0.095 : 0.072;
    const master = ctx.createGain();
    master.connect(ctx.destination);

    const pulse = ctx.createOscillator();
    const pulseFilter = ctx.createBiquadFilter();
    const pulseGain = ctx.createGain();
    pulse.type = 'sine';
    pulse.frequency.setValueAtTime(pulseFreq * 1.12, now);
    pulse.frequency.exponentialRampToValueAtTime(pulseFreq * 0.76, now + duration);
    pulseFilter.type = 'lowpass';
    pulseFilter.frequency.value = 240;
    pulseFilter.Q.value = 0.75;
    pulseGain.gain.setValueAtTime(0, now);
    pulseGain.gain.linearRampToValueAtTime(pulsePeak, now + 0.009);
    pulseGain.gain.exponentialRampToValueAtTime(0.0005, now + duration);
    pulse.connect(pulseFilter);
    pulseFilter.connect(pulseGain);
    pulseGain.connect(master);

    const mid = ctx.createOscillator();
    const midGain = ctx.createGain();
    mid.type = 'sine';
    mid.frequency.setValueAtTime(pulseFreq * 3.4, now);
    mid.frequency.exponentialRampToValueAtTime(pulseFreq * 2.35, now + duration * 0.72);
    midGain.gain.setValueAtTime(0, now);
    midGain.gain.linearRampToValueAtTime(pulsePeak * 0.24, now + 0.006);
    midGain.gain.exponentialRampToValueAtTime(0.0005, now + duration * 0.68);
    mid.connect(midGain);
    midGain.connect(master);

    const shimmer = ctx.createOscillator();
    const shimmerFilter = ctx.createBiquadFilter();
    const shimmerGain = ctx.createGain();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(shimmerFreq * 1.01, now);
    shimmer.frequency.exponentialRampToValueAtTime(shimmerFreq * 0.92, now + duration * 0.5);
    shimmerFilter.type = 'lowpass';
    shimmerFilter.frequency.setValueAtTime(isFinal ? 1450 : 1180, now);
    shimmerFilter.frequency.exponentialRampToValueAtTime(520, now + duration * 0.58);
    shimmerFilter.Q.value = 0.5;
    shimmerGain.gain.setValueAtTime(0, now);
    shimmerGain.gain.linearRampToValueAtTime(shimmerPeak, now + 0.014);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0004, now + duration * 0.62);
    shimmer.connect(shimmerFilter);
    shimmerFilter.connect(shimmerGain);
    shimmerGain.connect(master);

    pulse.start(now);
    pulse.stop(now + duration + 0.05);
    mid.start(now);
    mid.stop(now + duration * 0.72 + 0.05);
    shimmer.start(now);
    shimmer.stop(now + duration * 0.62 + 0.05);
    } catch {
      /* Web Audio may be unavailable */
    }
  }
}

if (!customElements.get('dp-countdown')) {
  customElements.define('dp-countdown', DpCountdown);
}
