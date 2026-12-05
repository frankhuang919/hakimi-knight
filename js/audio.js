// 哈基米骑士 - Web Audio 合成音效引擎（零外部音频依赖）
window.Hakimi = window.Hakimi || {};

window.Hakimi.Audio = (function () {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone({
    freq = 440,
    endFreq = null,
    type = 'triangle',
    duration = 0.14,
    gain = 0.14,
    delay = 0,
  }) {
    const c = ensureCtx();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + duration);
    }
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0008, t + duration);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  function playNoise({ duration = 0.1, gain = 0.12, delay = 0, highpass = 600 }) {
    const c = ensureCtx();
    if (!c) return;
    const t = c.currentTime + delay;
    const bufferSize = Math.floor(c.sampleRate * duration);
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = c.createBufferSource();
    noise.buffer = buffer;

    const filter = c.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(highpass, t);

    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + duration);

    noise.connect(filter);
    filter.connect(g);
    g.connect(c.destination);
    noise.start(t);
  }

  return {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    click() {
      playTone({ freq: 520, endFreq: 680, type: 'triangle', duration: 0.06, gain: 0.08 });
    },
    slash() {
      playNoise({ duration: 0.11, gain: 0.13, highpass: 1200 });
      playTone({ freq: 340, endFreq: 130, type: 'sawtooth', duration: 0.12, gain: 0.1 });
    },
    heavyHit() {
      playNoise({ duration: 0.18, gain: 0.18, highpass: 240 });
      playTone({ freq: 140, endFreq: 45, type: 'square', duration: 0.2, gain: 0.16 });
    },
    pierce() {
      playNoise({ duration: 0.08, gain: 0.12, highpass: 2000 });
      playTone({ freq: 880, endFreq: 320, type: 'sawtooth', duration: 0.1, gain: 0.1 });
    },
    magic() {
      playTone({ freq: 520, endFreq: 1040, type: 'sine', duration: 0.16, gain: 0.11 });
      playTone({ freq: 780, endFreq: 1420, type: 'triangle', duration: 0.18, gain: 0.08, delay: 0.04 });
    },
    shield() {
      playTone({ freq: 300, endFreq: 520, type: 'triangle', duration: 0.14, gain: 0.12 });
      playTone({ freq: 620, endFreq: 440, type: 'square', duration: 0.1, gain: 0.07, delay: 0.05 });
    },
    heal() {
      playTone({ freq: 523, type: 'sine', duration: 0.14, gain: 0.1, delay: 0 });
      playTone({ freq: 659, type: 'sine', duration: 0.14, gain: 0.1, delay: 0.07 });
      playTone({ freq: 784, type: 'sine', duration: 0.22, gain: 0.11, delay: 0.14 });
    },
    horn() {
      playTone({ freq: 294, endFreq: 330, type: 'sawtooth', duration: 0.16, gain: 0.09, delay: 0 });
      playTone({ freq: 440, endFreq: 446, type: 'sawtooth', duration: 0.28, gain: 0.1, delay: 0.13 });
    },
    hurt() {
      playTone({ freq: 210, endFreq: 95, type: 'sawtooth', duration: 0.14, gain: 0.12 });
    },
    coin() {
      playTone({ freq: 988, type: 'sine', duration: 0.08, gain: 0.09, delay: 0 });
      playTone({ freq: 1319, type: 'sine', duration: 0.14, gain: 0.09, delay: 0.06 });
    },
    victory() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((f, idx) => {
        playTone({ freq: f, type: 'triangle', duration: 0.18, gain: 0.11, delay: idx * 0.09 });
      });
    },
    ascend() {
      const notes = [392, 494, 587, 784, 988, 1175];
      notes.forEach((f, idx) => {
        playTone({ freq: f, type: 'triangle', duration: 0.24, gain: 0.12, delay: idx * 0.08 });
      });
    },
    defeat() {
      const notes = [330, 294, 247, 196];
      notes.forEach((f, idx) => {
        playTone({ freq: f, type: 'sawtooth', duration: 0.2, gain: 0.08, delay: idx * 0.13 });
      });
    },
    bossRoar() {
      playTone({ freq: 130, endFreq: 55, type: 'sawtooth', duration: 0.42, gain: 0.16 });
      playNoise({ duration: 0.35, gain: 0.12, highpass: 180 });
    },
  };
})();
