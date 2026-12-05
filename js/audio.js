// 哈基米骑士 2.0 - Web Audio 史诗暗黑奇幻合成音效引擎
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
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone({ freq = 440, endFreq = null, type = 'triangle', dur = 0.14, gain = 0.13, delay = 0 }) {
    const c = ensureCtx();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(22, endFreq), t + dur);
    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  function noise({ dur = 0.12, gain = 0.12, delay = 0, hp = 600 }) {
    const c = ensureCtx();
    if (!c) return;
    const t = c.currentTime + delay;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = 'highpass';
    flt.frequency.setValueAtTime(hp, t);
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(c.destination);
    src.start(t);
  }

  return {
    isMuted: () => muted,
    toggleMute: () => ((muted = !muted), muted),
    click: () => tone({ freq: 540, endFreq: 720, type: 'triangle', dur: 0.06, gain: 0.08 }),
    slash: () => {
      noise({ dur: 0.12, gain: 0.14, hp: 1300 });
      tone({ freq: 380, endFreq: 120, type: 'sawtooth', dur: 0.13, gain: 0.1 });
    },
    heavyHit: () => {
      noise({ dur: 0.2, gain: 0.19, hp: 200 });
      tone({ freq: 135, endFreq: 42, type: 'square', dur: 0.22, gain: 0.16 });
    },
    pierce: () => {
      noise({ dur: 0.09, gain: 0.13, hp: 2200 });
      tone({ freq: 920, endFreq: 310, type: 'sawtooth', dur: 0.11, gain: 0.1 });
    },
    magic: () => {
      tone({ freq: 520, endFreq: 1120, type: 'sine', dur: 0.18, gain: 0.11 });
      tone({ freq: 780, endFreq: 1520, type: 'triangle', dur: 0.2, gain: 0.08, delay: 0.04 });
    },
    shield: () => {
      tone({ freq: 290, endFreq: 540, type: 'triangle', dur: 0.15, gain: 0.13 });
      tone({ freq: 640, endFreq: 420, type: 'square', dur: 0.1, gain: 0.07, delay: 0.05 });
    },
    heal: () => {
      [523, 659, 784].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 0.16, gain: 0.1, delay: i * 0.065 }));
    },
    horn: () => {
      tone({ freq: 262, endFreq: 311, type: 'sawtooth', dur: 0.18, gain: 0.09 });
      tone({ freq: 392, endFreq: 415, type: 'sawtooth', dur: 0.3, gain: 0.1, delay: 0.12 });
    },
    hurt: () => tone({ freq: 195, endFreq: 80, type: 'sawtooth', dur: 0.16, gain: 0.13 }),
    coin: () => {
      tone({ freq: 988, type: 'sine', dur: 0.08, gain: 0.09 });
      tone({ freq: 1319, type: 'sine', dur: 0.14, gain: 0.09, delay: 0.06 });
    },
    hatch: () => {
      noise({ dur: 0.14, gain: 0.12, hp: 900 });
      tone({ freq: 240, endFreq: 460, type: 'sawtooth', dur: 0.15, gain: 0.09 });
    },
    revive: () => {
      tone({ freq: 220, endFreq: 660, type: 'sine', dur: 0.32, gain: 0.12 });
      tone({ freq: 330, endFreq: 880, type: 'triangle', dur: 0.28, gain: 0.09, delay: 0.08 });
    },
    abyss: () => {
      tone({ freq: 110, endFreq: 52, type: 'sawtooth', dur: 0.36, gain: 0.14 });
      tone({ freq: 165, endFreq: 74, type: 'triangle', dur: 0.32, gain: 0.1, delay: 0.05 });
    },
    blood: () => {
      tone({ freq: 310, endFreq: 145, type: 'sawtooth', dur: 0.2, gain: 0.11 });
      tone({ freq: 440, endFreq: 620, type: 'sine', dur: 0.18, gain: 0.08, delay: 0.07 });
    },
    loot: () => {
      [587, 784, 1046].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.18, gain: 0.1, delay: i * 0.06 }));
    },
    artifact: () => {
      [440, 554, 659, 880, 1108, 1319].forEach((f, i) =>
        tone({ freq: f, type: 'triangle', dur: 0.32, gain: 0.13, delay: i * 0.07 })
      );
    },
    victory: () => {
      [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.2, gain: 0.11, delay: i * 0.085 }));
    },
    ascend: () => {
      [392, 494, 587, 784, 988, 1175].forEach((f, i) =>
        tone({ freq: f, type: 'triangle', dur: 0.25, gain: 0.12, delay: i * 0.075 })
      );
    },
    defeat: () => {
      [311, 277, 233, 185].forEach((f, i) => tone({ freq: f, type: 'sawtooth', dur: 0.24, gain: 0.09, delay: i * 0.14 }));
    },
    bossRoar: () => {
      tone({ freq: 118, endFreq: 46, type: 'sawtooth', dur: 0.48, gain: 0.17 });
      noise({ dur: 0.38, gain: 0.14, hp: 160 });
    },
  };
})();
