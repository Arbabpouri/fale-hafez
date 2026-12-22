/**
 * Audio manager for Fale-Hafez (Shab-e Yalda):
 * - Traditional Persian ambient track (Bayat-e Esfahan / Nava, seamlessly looped)
 * - Lightweight procedural Web Audio sound effects (page ticks, flips, santur chime)
 */
const AMBIENT_TRACK_URL = './assets/audio/yalda_persian_ambient.wav';
const DEFAULT_MUSIC_VOLUME = 0.28;

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = false;
    this.lastTickTime = 0;

    // Ambient Persian background music starts enabled (awaiting first user gesture)
    this.musicEnabled = true;
    this.musicTargetVolume = DEFAULT_MUSIC_VOLUME;
    this.bgMusic = null;
    this.musicUnlocked = false;
    this._fadeTimer = null;
    this._unlockListenerAttached = false;
    this._onFirstGesture = () => {
      this._detachUnlockListeners();
      if (this.musicEnabled) {
        this.unlock();
      }
    };
  }

  ensureContext() {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  initBackgroundMusic() {
    if (this.bgMusic) return this.bgMusic;
    if (typeof Audio === 'undefined') return null;
    const audio = new Audio(AMBIENT_TRACK_URL);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = 0;
    this.bgMusic = audio;
    return audio;
  }

  _isMusicActuallyPlaying() {
    return Boolean(this.bgMusic && !this.bgMusic.paused && !this.bgMusic.ended);
  }

  _clearFade() {
    if (this._fadeTimer !== null) {
      clearInterval(this._fadeTimer);
      this._fadeTimer = null;
    }
  }

  _attachUnlockListeners() {
    if (this._unlockListenerAttached || typeof window === 'undefined') return;
    this._unlockListenerAttached = true;
    const opts = { passive: true };
    window.addEventListener('pointerdown', this._onFirstGesture, opts);
    window.addEventListener('keydown', this._onFirstGesture, opts);
    window.addEventListener('touchstart', this._onFirstGesture, opts);
  }

  _detachUnlockListeners() {
    if (!this._unlockListenerAttached || typeof window === 'undefined') return;
    this._unlockListenerAttached = false;
    window.removeEventListener('pointerdown', this._onFirstGesture);
    window.removeEventListener('keydown', this._onFirstGesture);
    window.removeEventListener('touchstart', this._onFirstGesture);
  }

  /** Smoothly fade the ambient music element toward targetVolume [0..1]. */
  fadeTo(targetVolume, durationMs = 1200, pauseAtZero = false) {
    const audio = this.initBackgroundMusic();
    if (!audio) return;

    this._clearFade();
    const target = Math.max(0, Math.min(1, targetVolume));
    const startVol = audio.volume;
    const delta = target - startVol;

    if (durationMs <= 0 || Math.abs(delta) < 0.002) {
      audio.volume = target;
      if (pauseAtZero && target <= 0.001) {
        audio.pause();
      }
      return;
    }

    const startTime =
      typeof performance !== 'undefined' ? performance.now() : Date.now();

    this._fadeTimer = setInterval(() => {
      const now =
        typeof performance !== 'undefined' ? performance.now() : Date.now();
      const t = Math.min(1, (now - startTime) / durationMs);
      // Soft cosine ease-in-out
      const eased = 0.5 - 0.5 * Math.cos(Math.PI * t);
      audio.volume = Math.max(0, Math.min(1, startVol + delta * eased));

      if (t >= 1) {
        this._clearFade();
        audio.volume = target;
        if (pauseAtZero && target <= 0.001) {
          audio.pause();
        }
      }
    }, 28);
  }

  /** Start looping Persian ambient track softly, safely handling autoplay blocks. */
  startBackgroundMusic({ force = false, fadeMs = 1400 } = {}) {
    if (force) {
      this.musicEnabled = true;
    }
    if (!this.musicEnabled) return false;

    const audio = this.initBackgroundMusic();
    if (!audio) return false;

    if (!audio.paused) {
      this.musicUnlocked = true;
      this.fadeTo(this.musicTargetVolume, fadeMs, false);
      return true;
    }

    try {
      const playResult = audio.play();
      Promise.resolve(playResult)
        .then(() => {
          this.musicUnlocked = true;
          this._detachUnlockListeners();
          if (!this.musicEnabled) {
            this._clearFade();
            audio.volume = 0;
            audio.pause();
            return;
          }
          this.fadeTo(this.musicTargetVolume, fadeMs, false);
        })
        .catch(() => {
          // Autoplay blocked — wait silently for the first user gesture
          if (this.musicEnabled) {
            this._attachUnlockListeners();
          }
        });
    } catch {
      if (this.musicEnabled) {
        this._attachUnlockListeners();
      }
      return false;
    }
    return true;
  }

  /** Smoothly fade out and pause the ambient music track. */
  stopBackgroundMusic(fadeMs = 700) {
    this._detachUnlockListeners();
    if (!this.bgMusic) return;
    if (this.bgMusic.paused) {
      this._clearFade();
      this.bgMusic.volume = 0;
      return;
    }
    this.fadeTo(0, fadeMs, true);
  }

  /** Unlock audio playback on the first user gesture (resumes SFX ctx + starts music if enabled). */
  unlock() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.musicEnabled) {
      this.startBackgroundMusic({ fadeMs: 1600 });
    }
    return this.musicEnabled;
  }

  /** Whether ambient background music is currently enabled by user preference. */
  isMusicEnabled() {
    return this.musicEnabled;
  }

  /** Toggle only the traditional Persian background music track. */
  toggleMusic() {
    this.musicEnabled = !this.musicEnabled;
    if (this.musicEnabled) {
      this.startBackgroundMusic({ fadeMs: 1000 });
    } else {
      this.stopBackgroundMusic(650);
    }
    return this.musicEnabled;
  }

  /** Toggle only procedural Web Audio SFX (page ticks, flips, chimes). */
  toggleSfx() {
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.ensureContext();
      this.playChime(0.45);
    }
    return this.enabled;
  }

  /** Toggle both ambient Persian music and gentle SFX together. */
  toggle() {
    const next = !(this.enabled || this._isMusicActuallyPlaying());
    this.enabled = next;
    this.musicEnabled = next;
    if (next) {
      this.ensureContext();
      this.startBackgroundMusic({ fadeMs: 1100 });
      this.playChime(0.45);
    } else {
      this.stopBackgroundMusic(650);
    }
    return next;
  }

  /** Soft wooden page-edge tick while the finger glides. */
  playPageTick() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (now - this.lastTickTime < 0.068) return;
    this.lastTickTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640 + Math.random() * 140, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.028);

    gain.gain.setValueAtTime(0.032, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  /** Filtered pink-ish noise sweep evoking paper leaves turning. */
  playPageFlip(duration = 0.42) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.sin((i / bufferSize) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.45;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + duration * 0.55);
    filter.frequency.exponentialRampToValueAtTime(900, now + duration);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + duration * 0.25);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.02);
  }

  /** Warm santur-like Esfahan/Nava-harmonized chime chord. */
  playChime(volume = 0.8) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Harmonizes smoothly with the D-anchored Bayat-e Esfahan ambient track
    const notes = [293.66, 349.23, 440.0, 523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.042 * volume, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.55);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.6);
    });
  }
}
