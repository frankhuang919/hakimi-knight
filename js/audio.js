// 哈基米骑士 4.0 - 好莱坞史诗管弦配乐（Hans Zimmer / Elden Ring 风格）+ 立体声物理打击音效引擎
window.Hakimi = window.Hakimi || {};

window.Hakimi.Audio = (function () {
  let ctx = null;
  let masterGain = null;
  let sfxBus = null;
  let reverbNode = null;
  let bgmBus = null;
  let muted = false;
  let bgmEnabled = true;
  let bgmTimer = null;
  let bgmMode = 'menu'; // 'menu' | 'battle' | 'boss'
  let bgmStep = 0;

  // 生成哥特大教堂长尾混响脉冲响应（2.4秒宽广电影声场）
  function createCathedralIR(c, seconds = 2.4, decay = 2.5) {
    const rate = c.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = c.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
        // 早期反射 + 温暖低通衰减质感
        const early = i < rate * 0.04 && i % 430 < 6 ? 0.55 : 1.0;
        data[i] = (Math.random() * 2 - 1) * env * early * 0.48;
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

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 20;
      comp.ratio.value = 6;
      comp.attack.value = 0.004;
      comp.release.value = 0.2;

      masterGain = ctx.createGain();
      masterGain.gain.value = 0.88;

      sfxBus = ctx.createGain();
      sfxBus.gain.value = 1.0;

      reverbNode = ctx.createConvolver();
      reverbNode.buffer = createCathedralIR(ctx, 2.3, 2.4);
      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.42;

      bgmBus = ctx.createGain();
      bgmBus.gain.value = bgmEnabled ? 0.3 : 0.0001;

      sfxBus.connect(comp);
      sfxBus.connect(reverbNode);
      reverbNode.connect(wetGain);
      wetGain.connect(comp);

      bgmBus.connect(reverbNode);
      bgmBus.connect(comp);

      comp.connect(masterGain);
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function routePan(c, dest, pan) {
    if (typeof c.createStereoPanner === 'function' && pan) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      p.connect(dest);
      return p;
    }
    return dest;
  }

  // ---- 好莱坞级管弦乐器合成原语 ----

  // 1. Hans Zimmer 式低音铜管 "BRAAAM"（三叠失谐锯齿 + 饱和低通扫频 + 极低频冲击）
  function zimmerBraaam(freq = 73.42, dur = 1.15, vol = 0.28, delay = 0, dest = null) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const flt = c.createBiquadFilter();
    flt.type = 'lowpass';
    flt.Q.value = 3.2;
    flt.frequency.setValueAtTime(140, t);
    flt.frequency.exponentialRampToValueAtTime(980, t + 0.14);
    flt.frequency.exponentialRampToValueAtTime(220, t + dur);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.07);
    g.gain.setValueAtTime(vol * 0.85, t + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    [-11, -3, 0, 4, 12].forEach((det) => {
      const osc = c.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.detune.value = det;
      osc.connect(flt);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });

    flt.connect(g);
    g.connect(dest || sfxBus);
  }

  // 2. 哥特人声合唱团（双共振峰滤波模拟真圣咏 "Ah/Oh" 元音！）
  function gothicChoir(freq, dur = 1.4, vol = 0.14, delay = 0, dest = null) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const out = c.createGain();
    out.gain.setValueAtTime(0.0008, t);
    out.gain.linearRampToValueAtTime(vol, t + dur * 0.25);
    out.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    // 人声元音共振峰 F1 (600Hz) + F2 (1050Hz)
    [600, 1080].forEach((formant, idx) => {
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(formant, t);
      bp.Q.value = idx === 0 ? 4.5 : 5.5;
      bp.connect(out);
      [-8, 0, 8].forEach((det) => {
        const osc = c.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        osc.detune.value = det;
        osc.connect(bp);
        osc.start(t);
        osc.stop(t + dur + 0.06);
      });
    });

    out.connect(dest || bgmBus);
  }

  // 3. 史诗弦乐拨奏/大提琴（带弓弦起音包络）
  function stringSection(freq, dur = 0.65, vol = 0.13, cutoff = 1650, delay = 0, dest = null) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const flt = c.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(cutoff, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(240, cutoff * 0.4), t + dur);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.045);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    [-7, 7].forEach((det) => {
      const osc = c.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.detune.value = det;
      osc.connect(flt);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    });
    flt.connect(g);
    g.connect(dest || bgmBus);
  }

  // 4. 电影级定音鼓/太古战鼓（Timpani War Drum）
  function warTimpani(freq = 86, vol = 0.28, delay = 0, dest = null) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.45, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.55, t + 0.26);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.009);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.34);
    osc.connect(g);
    g.connect(dest || bgmBus);
    osc.start(t);
    osc.stop(t + 0.38);
  }

  // 5. LFE 电影重低音冲击 + 立体声金属/风刃 Foley
  function subDrop(f0 = 125, f1 = 28, dur = 0.32, vol = 0.38, pan = 0, delay = 0) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(22, f1), t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(g);
    g.connect(routePan(c, sfxBus, pan));
    osc.start(t);
    osc.stop(t + dur + 0.04);
  }

  function steelClang(base = 560, ratio = 2.76, depth = 520, dur = 0.34, vol = 0.16, pan = 0, delay = 0) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const car = c.createOscillator();
    const mod = c.createOscillator();
    const mg = c.createGain();
    const g = c.createGain();
    car.type = 'triangle';
    mod.type = 'sine';
    car.frequency.setValueAtTime(base, t);
    mod.frequency.setValueAtTime(base * ratio, t);
    mg.gain.setValueAtTime(depth, t);
    mg.gain.exponentialRampToValueAtTime(10, t + dur);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    mod.connect(mg);
    mg.connect(car.frequency);
    car.connect(g);
    g.connect(routePan(c, sfxBus, pan));
    car.start(t);
    mod.start(t);
    car.stop(t + dur + 0.04);
    mod.stop(t + dur + 0.04);
  }

  function whooshNoise({ dur = 0.24, fStart = 3600, fEnd = 360, q = 2.0, vol = 0.24, pan = 0, delay = 0 }) {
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
    flt.type = 'bandpass';
    flt.Q.value = q;
    flt.frequency.setValueAtTime(fStart, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(45, fEnd), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.016);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(routePan(c, sfxBus, pan));
    src.start(t);
  }

  // ---- 三乐章好莱坞动态交响配乐（菜单大教堂挽歌 / 战斗铁骑行军 / BOSS 《Dies Irae》末日圣咏！） ----
  // D 小调音阶频率表
  const D2 = 73.42, Bb1 = 58.27, C2 = 65.41, A1 = 55.0, G1 = 49.0;
  const D3 = 146.83, Cs3 = 138.59, C3 = 130.81, Bb2 = 116.54, A2 = 110.0, F3 = 174.61, E3 = 164.81, G3 = 196.0, A3 = 220.0;
  const D4 = 293.66, Cs4 = 277.18, C4 = 261.63, Bb3 = 233.08, F4 = 349.23, E4 = 329.63;
  // 经典中世纪末日圣咏《Dies Irae》动机（法环/魔戒/暗黑最爱的史诗主题）
  const DIES_IRAE = [D4, Cs4, D4, Bb3, C4, A3, Bb3, G3, D4, C4, D4, F4, E4, D4, Cs4, A3];
  const MENU_MELODY = [D4, F4, E4, D4, C4, A3, Bb3, A3];
  const BATTLE_OSTINATO = [D3, A2, D3, F3, D3, A2, E3, C3, Bb2, F3, Bb2, D3, A2, E3, Cs3, A2];

  function tickOrchestra() {
    if (muted || !bgmEnabled || !ctx || ctx.state !== 'running') return;
    const s = bgmStep++;

    if (bgmMode === 'menu') {
      // 第一乐章：大教堂挽歌（慢速、深沉、神圣合唱 + 独奏大提琴）
      if (s % 8 === 0) {
        const chord = [D2, Bb1, G1, A1][(s / 8) % 4 | 0];
        gothicChoir(chord * 4, 2.7, 0.14, 0, bgmBus);
        stringSection(chord, 2.7, 0.18, 420, 0, bgmBus);
      }
      if (s % 4 === 0) {
        const mel = MENU_MELODY[(s / 4) % MENU_MELODY.length | 0];
        stringSection(mel, 1.3, 0.085, 1450, 0, bgmBus);
      }
      if (s % 16 === 0) {
        steelClang(587.33, 2.0, 80, 1.4, 0.04, 0.25); // 远方教堂钟声
      }
    } else if (bgmMode === 'battle') {
      // 第二乐章：铁骑行军（紧迫 8 分大提琴驱动低音 + 史诗铜管五度 + 定音鼓）
      const ost = BATTLE_OSTINATO[s % BATTLE_OSTINATO.length];
      stringSection(ost, 0.32, 0.13, 1300, 0, bgmBus);
      if (s % 4 === 0) {
        const bass = [D2, D2, Bb1, A1][(s / 4) % 4 | 0];
        warTimpani(bass * 1.15, 0.22, 0, bgmBus);
        stringSection(bass, 1.35, 0.18, 520, 0, bgmBus);
      }
      if (s % 8 === 0) {
        const cho = [D4, C4, Bb3, A3][(s / 8) % 4 | 0];
        gothicChoir(cho, 1.8, 0.09, 0, bgmBus);
      }
    } else {
      // 第三乐章：BOSS 战《Dies Irae》末日交响（双倍战鼓 + 末日圣咏合唱 + 铜管重音！）
      const ost = BATTLE_OSTINATO[s % BATTLE_OSTINATO.length];
      stringSection(ost, 0.28, 0.15, 1900, 0, bgmBus);
      if (s % 2 === 0) {
        warTimpani(s % 4 === 0 ? 96 : 74, s % 4 === 0 ? 0.3 : 0.18, 0, bgmBus);
      }
      if (s % 4 === 0) {
        const note = DIES_IRAE[(s / 4) % DIES_IRAE.length | 0];
        gothicChoir(note, 1.25, 0.16, 0, bgmBus);
        if (s % 8 === 0) zimmerBraaam(note / 4, 0.95, 0.15, 0, bgmBus);
      }
    }
  }

  function startBGM(mode) {
    if (mode) bgmMode = mode;
    if (bgmTimer) return;
    bgmTimer = setInterval(tickOrchestra, 320);
  }

  return {
    isMuted: () => muted,
    isBgmOn: () => bgmEnabled,
    toggleMute() {
      muted = !muted;
      if (masterGain && ctx) masterGain.gain.setValueAtTime(muted ? 0.0001 : 0.88, ctx.currentTime);
      return muted;
    },
    toggleBgm() {
      bgmEnabled = !bgmEnabled;
      ensure();
      if (bgmBus && ctx) bgmBus.gain.setValueAtTime(bgmEnabled ? 0.3 : 0.0001, ctx.currentTime);
      if (bgmEnabled) startBGM();
      return bgmEnabled;
    },
    setBGMMode(mode) {
      bgmMode = mode;
      ensure();
      startBGM(mode);
    },

    // ---- 好莱坞级立体声战斗 Foley 音效 ----
    click: () => steelClang(920, 1.5, 90, 0.07, 0.07, 0),
    slash() {
      whooshNoise({ dur: 0.2, fStart: 4200, fEnd: 460, q: 1.7, vol: 0.28, pan: -0.2 });
      steelClang(740, 2.74, 580, 0.26, 0.17, 0.15, 0.02);
      subDrop(120, 40, 0.18, 0.24, 0.15, 0.03);
    },
    heavyHit() {
      subDrop(145, 26, 0.42, 0.48, 0.1);
      whooshNoise({ dur: 0.32, fStart: 1600, fEnd: 140, q: 1.0, vol: 0.34, pan: 0.1 });
      steelClang(240, 2.91, 720, 0.42, 0.2, 0.2, 0.02);
      zimmerBraaam(73.42, 0.45, 0.16, 0.02);
    },
    pierce() {
      whooshNoise({ dur: 0.14, fStart: 6200, fEnd: 1300, q: 3.2, vol: 0.25, pan: 0.1 });
      steelClang(1240, 2.18, 760, 0.22, 0.16, 0.22);
      subDrop(155, 52, 0.14, 0.2, 0.2);
    },
    magic() {
      whooshNoise({ dur: 0.42, fStart: 520, fEnd: 4200, q: 2.2, vol: 0.18, pan: 0 });
      [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
        stringSection(f, 0.46, 0.09, 2800, i * 0.045, sfxBus);
        steelClang(f * 2, 1.5, 120, 0.26, 0.05, (i - 2) * 0.25, i * 0.045);
      });
    },
    shield() {
      steelClang(360, 2.41, 520, 0.46, 0.25, -0.25);
      steelClang(780, 1.82, 260, 0.32, 0.14, -0.25, 0.03);
      subDrop(100, 38, 0.22, 0.28, -0.25);
    },
    heal() {
      gothicChoir(523.25, 0.72, 0.13, 0, sfxBus);
      gothicChoir(659.25, 0.78, 0.12, 0.08, sfxBus);
      gothicChoir(783.99, 0.9, 0.12, 0.16, sfxBus);
    },
    horn() {
      zimmerBraaam(146.83, 0.55, 0.2, 0);
      zimmerBraaam(220.0, 0.85, 0.22, 0.18);
      warTimpani(92, 0.3, 0.18, sfxBus);
    },
    hurt() {
      subDrop(115, 32, 0.26, 0.38, -0.35);
      whooshNoise({ dur: 0.18, fStart: 900, fEnd: 160, q: 1.4, vol: 0.26, pan: -0.35 });
    },
    coin() {
      steelClang(1396, 1.5, 160, 0.18, 0.11, 0);
      steelClang(1760, 1.5, 180, 0.28, 0.11, 0.1, 0.065);
    },
    hatch() {
      whooshNoise({ dur: 0.26, fStart: 2100, fEnd: 320, q: 3.4, vol: 0.24, pan: 0.35 });
      subDrop(175, 58, 0.22, 0.24, 0.35);
    },
    revive() {
      whooshNoise({ dur: 0.5, fStart: 280, fEnd: 3100, q: 2.2, vol: 0.22, pan: 0.35 });
      gothicChoir(293.66, 0.85, 0.14, 0, sfxBus);
      gothicChoir(440.0, 0.95, 0.13, 0.12, sfxBus);
    },
    abyss() {
      zimmerBraaam(55.0, 0.9, 0.26, 0);
      zimmerBraaam(58.27, 0.9, 0.22, 0.04); // 极度不安的克苏鲁小二度深渊共鸣
      subDrop(78, 22, 0.65, 0.45, 0.2);
    },
    blood() {
      whooshNoise({ dur: 0.34, fStart: 1350, fEnd: 240, q: 2.8, vol: 0.24, pan: 0.2 });
      stringSection(233.08, 0.42, 0.14, 980, 0, sfxBus);
      stringSection(349.23, 0.45, 0.12, 1600, 0.09, sfxBus);
    },
    loot() {
      [587.33, 880, 1174.66].forEach((f, i) => steelClang(f, 1.5, 150, 0.3, 0.11, (i - 1) * 0.2, i * 0.075));
    },
    artifact() {
      zimmerBraaam(73.42, 1.25, 0.32, 0);
      gothicChoir(587.33, 1.4, 0.15, 0.12, sfxBus);
      [440, 554.37, 659.25, 880, 1108.73, 1318.5].forEach((f, i) =>
        steelClang(f, 1.5, 180, 0.48, 0.09, (i - 2.5) * 0.22, i * 0.08)
      );
    },
    victory() {
      warTimpani(98, 0.32, 0, sfxBus);
      [293.66, 369.99, 440, 587.33].forEach((f, i) => {
        stringSection(f, 0.65, 0.12, 2400, i * 0.095, sfxBus);
        if (i === 3) gothicChoir(f, 1.1, 0.15, i * 0.095, sfxBus);
      });
    },
    ascend() {
      zimmerBraaam(73.42, 1.0, 0.26, 0);
      gothicChoir(293.66, 1.4, 0.14, 0.08, sfxBus);
      gothicChoir(440.0, 1.4, 0.14, 0.18, sfxBus);
      gothicChoir(587.33, 1.5, 0.15, 0.3, sfxBus);
    },
    defeat() {
      zimmerBraaam(73.42, 1.35, 0.28, 0);
      [293.66, 261.63, 233.08, 196].forEach((f, i) => stringSection(f, 0.6, 0.13, 680, i * 0.18, sfxBus));
    },
    bossRoar() {
      zimmerBraaam(58.27, 1.25, 0.38, 0);
      subDrop(95, 24, 0.78, 0.5, 0.25);
      whooshNoise({ dur: 0.62, fStart: 680, fEnd: 95, q: 1.5, vol: 0.32, pan: 0.25 });
    },
  };
})();
