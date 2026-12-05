// 哈基米骑士 3.0 - 3A级多层物理合成音效 + 石厅混响 + 中世纪哥特动态 BGM 引擎
window.Hakimi = window.Hakimi || {};

window.Hakimi.Audio = (function () {
  let ctx = null;
  let masterGain = null;
  let sfxBus = null;
  let reverbNode = null;
  let bgmGain = null;
  let muted = false;
  let bgmEnabled = true;
  let bgmTimer = null;
  let bgmMode = 'menu'; // 'menu' | 'battle' | 'boss'
  let bgmStep = 0;

  // 生成中世纪石厅自然混响脉冲响应（Impulse Response），瞬间赋予声音厚重空间感！
  function createHallImpulse(c, seconds = 1.6, decay = 2.6) {
    const rate = c.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = c.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        data[i] = (Math.random() * 2 - 1) * env * 0.55;
      }
    }
    return buf;
  }

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      // 主压缩器防破音，拉满厚重影院响度
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 18;
      comp.ratio.value = 5;
      comp.attack.value = 0.005;
      comp.release.value = 0.18;

      masterGain = ctx.createGain();
      masterGain.gain.value = 0.85;

      sfxBus = ctx.createGain();
      sfxBus.gain.value = 1.0;

      reverbNode = ctx.createConvolver();
      reverbNode.buffer = createHallImpulse(ctx, 1.5, 2.8);
      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.34;

      bgmGain = ctx.createGain();
      bgmGain.gain.value = bgmEnabled ? 0.24 : 0.0001;

      sfxBus.connect(comp);
      sfxBus.connect(reverbNode);
      reverbNode.connect(wetGain);
      wetGain.connect(comp);

      bgmGain.connect(reverbNode);
      bgmGain.connect(comp);

      comp.connect(masterGain);
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  // ---- 基础高级音频原语 ----
  function subBoom(freqStart = 115, freqEnd = 34, dur = 0.28, vol = 0.32, delay = 0) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freqStart, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, freqEnd), t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(g);
    g.connect(sfxBus);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  // FM 金属碰撞谐波（真钢剑、铁盾、战锤的铿锵金属感！）
  function metalRing(baseFreq = 520, modRatio = 2.76, modDepth = 420, dur = 0.32, vol = 0.14, delay = 0) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const car = c.createOscillator();
    const mod = c.createOscillator();
    const modGain = c.createGain();
    const g = c.createGain();

    car.type = 'triangle';
    mod.type = 'sine';
    car.frequency.setValueAtTime(baseFreq, t);
    mod.frequency.setValueAtTime(baseFreq * modRatio, t);
    modGain.gain.setValueAtTime(modDepth, t);
    modGain.gain.exponentialRampToValueAtTime(8, t + dur);

    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    mod.connect(modGain);
    modGain.connect(car.frequency);
    car.connect(g);
    g.connect(sfxBus);
    car.start(t);
    mod.start(t);
    car.stop(t + dur + 0.03);
    mod.stop(t + dur + 0.03);
  }

  // 带通扫频噪音（凌厉风刃破空声、火焰爆裂、冰晶碎裂）
  function filteredNoise({ dur = 0.22, fStart = 2200, fEnd = 420, q = 2.2, vol = 0.2, type = 'bandpass', delay = 0 }) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = type;
    flt.Q.value = q;
    flt.frequency.setValueAtTime(fStart, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), t + dur);

    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    src.connect(flt);
    flt.connect(g);
    g.connect(sfxBus);
    src.start(t);
  }

  // 失谐和弦合成音色（圣歌、魔法共鸣、升阶、神器降世）
  function richVoice(freq, dur = 0.35, vol = 0.1, type = 'sawtooth', cutoff = 1800, delay = 0, dest = null) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const flt = c.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(cutoff, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(160, cutoff * 0.35), t + dur);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    [-6, 6].forEach((det) => {
      const osc = c.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      osc.detune.value = det;
      osc.connect(flt);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    });

    flt.connect(g);
    g.connect(dest || sfxBus);
  }

  // ---- 中世纪暗黑奇幻动态 BGM（D 多利亚调式大提琴低音 + 古竖琴琶音 + Boss 战鼓） ----
  const DORIAN_SCALE = [146.83, 164.81, 174.61, 196.0, 220.0, 246.94, 261.63, 293.66]; // D3 Dorian
  const BASS_SEQ = [73.42, 73.42, 65.41, 87.31, 73.42, 82.41, 65.41, 55.0]; // D2 C2 F2 E2 A1

  function tickBGM() {
    if (muted || !bgmEnabled || !ctx || ctx.state !== 'running') return;
    const step = bgmStep++;
    const isBoss = bgmMode === 'boss';
    const isBattle = bgmMode === 'battle' || isBoss;

    // 每 4 拍换一次低音大提琴/风琴铺底
    if (step % 4 === 0) {
      const bassF = BASS_SEQ[(step / 4) % BASS_SEQ.length | 0];
      richVoice(bassF, 1.55, isBoss ? 0.24 : 0.16, 'sawtooth', isBoss ? 480 : 320, 0, bgmGain);
      richVoice(bassF * 2, 1.4, 0.07, 'triangle', 600, 0, bgmGain);
    }

    // 中世纪古竖琴/鲁特琴忧郁分解和弦
    const arpIdx = [0, 2, 4, 3, 5, 4, 2, 1][step % 8];
    const noteF = DORIAN_SCALE[arpIdx] * (step % 16 >= 8 ? 2 : 1);
    if (step % 2 === 0 || isBattle) {
      richVoice(noteF, 0.55, isBattle ? 0.085 : 0.06, 'triangle', 1650, 0, bgmGain);
    }

    // 战斗/Boss 战鼓低频脉冲
    if (isBattle) {
      if (step % 4 === 0 || (isBoss && step % 4 === 2)) {
        const c = ctx;
        const t = c.currentTime;
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(isBoss ? 92 : 76, t);
        o.frequency.exponentialRampToValueAtTime(34, t + 0.22);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(isBoss ? 0.26 : 0.15, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0008, t + 0.24);
        o.connect(g);
        g.connect(bgmGain);
        o.start(t);
        o.stop(t + 0.26);
      }
    }
  }

  function startBGM(mode) {
    if (mode) bgmMode = mode;
    if (bgmTimer) return;
    bgmTimer = setInterval(tickBGM, 360);
  }

  function setBGMMode(mode) {
    bgmMode = mode;
    ensure();
    startBGM(mode);
  }

  return {
    isMuted: () => muted,
    isBgmOn: () => bgmEnabled,
    toggleMute() {
      muted = !muted;
      if (masterGain && ctx) masterGain.gain.setValueAtTime(muted ? 0.0001 : 0.85, ctx.currentTime);
      return muted;
    },
    toggleBgm() {
      bgmEnabled = !bgmEnabled;
      ensure();
      if (bgmGain && ctx) bgmGain.gain.setValueAtTime(bgmEnabled ? 0.24 : 0.0001, ctx.currentTime);
      if (bgmEnabled) startBGM();
      return bgmEnabled;
    },
    setBGMMode,

    // ---- 3A 分层质感战斗音效 ----
    click() {
      metalRing(780, 1.5, 90, 0.06, 0.07);
    },
    slash() {
      filteredNoise({ dur: 0.18, fStart: 3200, fEnd: 480, q: 1.8, vol: 0.26 });
      metalRing(680, 2.71, 520, 0.22, 0.15, 0.02);
      subBoom(110, 42, 0.15, 0.2, 0.03);
    },
    heavyHit() {
      subBoom(135, 30, 0.34, 0.42);
      filteredNoise({ dur: 0.28, fStart: 1400, fEnd: 160, q: 1.1, vol: 0.32 });
      metalRing(260, 2.93, 620, 0.36, 0.18, 0.02);
    },
    pierce() {
      filteredNoise({ dur: 0.12, fStart: 5400, fEnd: 1200, q: 3.0, vol: 0.22 });
      metalRing(1120, 2.15, 680, 0.18, 0.14);
      subBoom(140, 55, 0.12, 0.18);
    },
    magic() {
      filteredNoise({ dur: 0.34, fStart: 600, fEnd: 3600, q: 2.5, vol: 0.16 });
      [440, 554.37, 659.25, 880].forEach((f, i) => richVoice(f, 0.36, 0.09, 'triangle', 2600, i * 0.045));
    },
    shield() {
      metalRing(390, 2.41, 460, 0.38, 0.22);
      metalRing(820, 1.82, 240, 0.26, 0.12, 0.03);
      subBoom(95, 40, 0.18, 0.25);
    },
    heal() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => richVoice(f, 0.45, 0.09, 'sine', 2400, i * 0.07));
    },
    horn() {
      richVoice(220, 0.45, 0.16, 'sawtooth', 980, 0);
      richVoice(329.63, 0.65, 0.16, 'sawtooth', 1200, 0.15);
      subBoom(110, 68, 0.32, 0.22, 0.15);
    },
    hurt() {
      subBoom(105, 36, 0.22, 0.32);
      filteredNoise({ dur: 0.16, fStart: 950, fEnd: 180, q: 1.5, vol: 0.22 });
    },
    coin() {
      metalRing(1318, 1.5, 180, 0.16, 0.1);
      metalRing(1760, 1.5, 200, 0.24, 0.1, 0.06);
    },
    hatch() {
      filteredNoise({ dur: 0.24, fStart: 1800, fEnd: 340, q: 3.2, vol: 0.22 });
      subBoom(160, 62, 0.2, 0.22);
    },
    revive() {
      filteredNoise({ dur: 0.42, fStart: 320, fEnd: 2600, q: 2.0, vol: 0.18 });
      [293.66, 349.23, 440, 587.33].forEach((f, i) => richVoice(f, 0.48, 0.095, 'triangle', 1900, i * 0.075));
    },
    abyss() {
      subBoom(82, 26, 0.55, 0.4);
      richVoice(110, 0.55, 0.14, 'sawtooth', 420, 0);
      richVoice(116.54, 0.55, 0.12, 'sawtooth', 460, 0.04); // 诡异小二度不协和音！
    },
    blood() {
      filteredNoise({ dur: 0.28, fStart: 1200, fEnd: 260, q: 2.6, vol: 0.2 });
      richVoice(246.94, 0.35, 0.12, 'sawtooth', 900, 0);
      richVoice(369.99, 0.35, 0.1, 'sine', 1600, 0.08);
    },
    loot() {
      [587.33, 880, 1174.66].forEach((f, i) => metalRing(f, 1.5, 140, 0.26, 0.1, i * 0.07));
    },
    artifact() {
      subBoom(98, 36, 0.5, 0.38);
      [293.66, 440, 554.37, 659.25, 880, 1174.66].forEach((f, i) => {
        richVoice(f, 0.72, 0.11, 'triangle', 3000, i * 0.075);
        metalRing(f * 2, 1.5, 160, 0.35, 0.07, i * 0.075);
      });
    },
    victory() {
      [293.66, 369.99, 440, 587.33].forEach((f, i) => richVoice(f, 0.52, 0.12, 'triangle', 2200, i * 0.095));
      subBoom(110, 55, 0.35, 0.24, 0.28);
    },
    ascend() {
      subBoom(110, 44, 0.5, 0.32);
      [261.63, 329.63, 392, 523.25, 659.25, 783.99].forEach((f, i) =>
        richVoice(f, 0.65, 0.11, 'triangle', 2800, i * 0.085)
      );
    },
    defeat() {
      [293.66, 261.63, 233.08, 196].forEach((f, i) => richVoice(f, 0.5, 0.12, 'sawtooth', 720, i * 0.16));
      subBoom(73, 30, 0.6, 0.35, 0.45);
    },
    bossRoar() {
      subBoom(95, 28, 0.65, 0.45);
      filteredNoise({ dur: 0.55, fStart: 620, fEnd: 110, q: 1.6, vol: 0.3 });
      richVoice(82.41, 0.62, 0.16, 'sawtooth', 360, 0.03);
      richVoice(87.31, 0.62, 0.14, 'sawtooth', 400, 0.06);
    },
  };
})();
