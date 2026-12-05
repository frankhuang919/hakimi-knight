// 哈基米骑士 5.0 - 好莱坞剧情交响配乐引擎（全剧 D 小调主旋律统一和谐，按 5 大章节与场景切换配器与节奏）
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
  // 场景状态：{ mode: 'menu'|'battle'|'boss'|'victory', chapter: 'swarm'|'ghost'|'abyss'|'blood'|'finale' }
  let scene = { mode: 'menu', chapter: 'blood' };
  let bgmStep = 0;

  function createCathedralIR(c, seconds = 2.4, decay = 2.5) {
    const rate = c.sampleRate;
    const len = Math.floor(rate * seconds);
    const buf = c.createBuffer(2, len, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) {
        const env = Math.pow(1 - i / len, decay);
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

  // ---- 好莱坞管弦乐合成器组 ----
  function zimmerBraaam(freq = 73.42, dur = 1.15, vol = 0.28, delay = 0, dest = null) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const flt = c.createBiquadFilter();
    flt.type = 'lowpass';
    flt.Q.value = 3.0;
    flt.frequency.setValueAtTime(140, t);
    flt.frequency.exponentialRampToValueAtTime(980, t + 0.14);
    flt.frequency.exponentialRampToValueAtTime(220, t + dur);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.07);
    g.gain.setValueAtTime(vol * 0.85, t + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    [-10, -3, 0, 4, 11].forEach((det) => {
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

  function gothicChoir(freq, dur = 1.4, vol = 0.14, delay = 0, dest = null) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const out = c.createGain();
    out.gain.setValueAtTime(0.0008, t);
    out.gain.linearRampToValueAtTime(vol, t + dur * 0.25);
    out.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    [600, 1080].forEach((formant, idx) => {
      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(formant, t);
      bp.Q.value = idx === 0 ? 4.5 : 5.5;
      bp.connect(out);
      [-7, 0, 7].forEach((det) => {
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

  function stringSection(freq, dur = 0.65, vol = 0.13, cutoff = 1650, delay = 0, dest = null, wave = 'sawtooth') {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const flt = c.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(cutoff, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(220, cutoff * 0.4), t + dur);

    const g = c.createGain();
    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    [-6, 6].forEach((det) => {
      const osc = c.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, t);
      osc.detune.value = det;
      osc.connect(flt);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    });
    flt.connect(g);
    g.connect(dest || bgmBus);
  }

  // 哥特羽管键琴 / 玻璃竖琴（血族圆舞曲 & 鬼魂空灵音色）
  function harpPluck(freq, dur = 0.7, vol = 0.1, delay = 0, dest = null) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    osc.connect(g);
    g.connect(dest || bgmBus);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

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

  // =====================================================================
  // 全剧和谐统一乐理：统一 D 小调根音体系 + “哈基米骑士主题动机 (D-F-A-G)”
  // 随 5 大剧情章节 + 菜单/Boss 场景无缝变换配器、音阶色彩与律动！
  // =====================================================================
  const D2 = 73.42, Eb2 = 77.78, G1 = 49.0, A1 = 55.0, Bb1 = 58.27, C2 = 65.41, Ab1 = 51.91;
  const A2 = 110.0, Bb2 = 116.54, C3 = 130.81, Cs3 = 138.59, D3 = 146.83, Eb3 = 155.56, E3 = 164.81, F3 = 174.61, G3 = 196.0, Ab3 = 207.65, A3 = 220.0, Bb3 = 233.08, C4 = 261.63, Cs4 = 277.18, D4 = 293.66, Eb4 = 311.13, E4 = 329.63, F4 = 349.23, G4 = 392.0, A4 = 440.0;

  // 统一主旋律动机变奏（确保切章如同一张电影原声带的不同乐章，毫不割裂！）
  const HERO_MOTIF = [D4, F4, A4, G4, F4, E4, D4, A3];
  const SWARM_OST = [D3, Eb3, D3, A2, D3, F3, Eb3, D3, C3, D3, Eb3, G3, F3, Eb3, D3, A2]; // 紧张弗里吉亚虫巢脉动
  const GHOST_ARP = [D4, A3, F4, E4, D4, C4, A3, G3]; // 空灵多利亚冥界竖琴
  const ABYSS_DRONE = [D2, Ab1, Bb1, A1]; // 克苏鲁增四度深渊压迫
  const BLOOD_WALTZ_BASS = [D2, A2, F3, Bb1, F3, D3, G1, D3, Bb2, A1, E3, Cs3]; // 3/4 哥特血族圆舞曲！
  const DIES_IRAE = [D4, Cs4, D4, Bb3, C4, A3, Bb3, G3, D4, C4, D4, F4, E4, D4, Cs4, A3]; // 终焉圣咏

  function tickOrchestra() {
    if (muted || !bgmEnabled || !ctx || ctx.state !== 'running') return;
    const s = bgmStep++;
    const isBoss = scene.mode === 'boss';
    const ch = scene.chapter;

    // 1. 主菜单/选人祭坛：《暗夜圣殿挽歌》（统一全剧序曲）
    if (scene.mode === 'menu') {
      if (s % 8 === 0) {
        const b = [D2, Bb1, G1, A1][(s / 8) % 4 | 0];
        gothicChoir(b * 4, 2.7, 0.14, 0, bgmBus);
        stringSection(b, 2.7, 0.18, 420, 0, bgmBus);
      }
      if (s % 4 === 0) {
        const m = HERO_MOTIF[(s / 4) % HERO_MOTIF.length | 0];
        harpPluck(m, 1.35, 0.085, 0, bgmBus);
      }
      if (s % 16 === 0) steelClang(587.33, 2.0, 70, 1.5, 0.035, 0.25);
      return;
    }

    // 2. 第一章 · 虫族入侵：弗里吉亚急促弦乐虫潮 + 部落战鼓
    if (ch === 'swarm') {
      const n = SWARM_OST[s % SWARM_OST.length];
      stringSection(n, 0.24, isBoss ? 0.14 : 0.11, isBoss ? 1900 : 1400, 0, bgmBus);
      if (s % 4 === 0 || (isBoss && s % 4 === 2)) {
        warTimpani(s % 8 === 0 ? 84 : 70, isBoss ? 0.28 : 0.18, 0, bgmBus);
      }
      if (s % 8 === 0) {
        const b = [D2, Eb2, C2, A1][(s / 8) % 4 | 0];
        stringSection(b, 1.8, 0.18, 480, 0, bgmBus);
        if (isBoss) zimmerBraaam(b, 0.9, 0.14, 0, bgmBus);
      }
      return;
    }

    // 3. 第二章 · 鬼魂降临：幽灵玻璃竖琴 + 凄美冥界圣咏 + 教堂丧钟
    if (ch === 'ghost') {
      if (s % 2 === 0) {
        const h = GHOST_ARP[(s / 2) % GHOST_ARP.length | 0];
        harpPluck(h, 0.95, 0.095, 0, bgmBus);
      }
      if (s % 8 === 0) {
        const b = [D2, C2, Bb1, A1][(s / 8) % 4 | 0];
        gothicChoir(b * 4, 2.4, isBoss ? 0.16 : 0.12, 0, bgmBus);
        stringSection(b, 2.4, 0.16, 460, 0, bgmBus);
      }
      if (s % 12 === 0) {
        steelClang(isBoss ? 440 : 587.33, 2.0, 90, 1.4, 0.055, -0.2);
      }
      if (isBoss && s % 4 === 0) warTimpani(78, 0.22, 0, bgmBus);
      return;
    }

    // 4. 第三章 · 深渊污染：极低频深渊压迫 + 心跳重鼓 + 诡异高音合唱
    if (ch === 'abyss') {
      if (s % 8 === 0) {
        const b = ABYSS_DRONE[(s / 8) % ABYSS_DRONE.length | 0];
        zimmerBraaam(b, 2.2, isBoss ? 0.22 : 0.16, 0, bgmBus);
        gothicChoir(b * 4, 2.3, 0.13, 0.1, bgmBus);
      }
      // 心跳倒计时双鼓点（呼应 15 层深渊必死压迫感！）
      if (s % 4 === 0) warTimpani(68, isBoss ? 0.3 : 0.22, 0, bgmBus);
      if (s % 4 === 1) warTimpani(60, isBoss ? 0.2 : 0.14, 0.05, bgmBus);
      if (s % 6 === 0) {
        const eerie = [D4, Ab3, F4, Eb4][(s / 6) % 4 | 0];
        harpPluck(eerie, 1.1, 0.075, 0, bgmBus);
      }
      return;
    }

    // 5. 第四章 · 魔族与血族：华丽暗黑 3/4 哥特圆舞曲（血月古堡贵族风范！）
    if (ch === 'blood') {
      const wStep = s % 12;
      const wNote = BLOOD_WALTZ_BASS[wStep];
      const beatInBar = wStep % 3; // 0 = 强拍低音，1,2 = 轻盈弦乐与键琴和弦
      if (beatInBar === 0) {
        stringSection(wNote, 0.85, 0.19, 600, 0, bgmBus);
        if (isBoss) warTimpani(wNote * 1.25, 0.24, 0, bgmBus);
      } else {
        harpPluck(wNote * 2, 0.45, 0.095, 0, bgmBus);
        stringSection(wNote, 0.32, 0.09, 1550, 0, bgmBus);
      }
      if (s % 6 === 0) {
        const mel = HERO_MOTIF[(s / 6) % HERO_MOTIF.length | 0];
        gothicChoir(mel, 1.4, isBoss ? 0.15 : 0.1, 0, bgmBus);
      }
      return;
    }

    // 6. 第五章 · 终局：全剧《Dies Irae》终极交响大合唱 + 英雄动机合流 + 双倍战鼓！
    const ost = SWARM_OST[s % SWARM_OST.length];
    stringSection(ost, 0.26, 0.14, 2100, 0, bgmBus);
    if (s % 2 === 0) warTimpani(s % 4 === 0 ? 96 : 74, isBoss ? 0.32 : 0.22, 0, bgmBus);
    if (s % 4 === 0) {
      const note = (s % 32 < 16 ? DIES_IRAE : HERO_MOTIF)[(s / 4) % 8 | 0];
      gothicChoir(note, 1.2, 0.16, 0, bgmBus);
      if (s % 8 === 0) zimmerBraaam(note / 4, 1.0, isBoss ? 0.2 : 0.14, 0, bgmBus);
    }
  }

  function startBGM() {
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
    setScene(mode, chapter) {
      if (mode) scene.mode = mode;
      if (chapter) scene.chapter = chapter;
      ensure();
      startBGM();
    },
    setBGMMode(mode, chapter) {
      this.setScene(mode, chapter);
    },

    // ---- 电影级场景化战斗音效 ----
    click: () => steelClang(920, 1.5, 90, 0.07, 0.07, 0),
    chapterSting(chapterKey) {
      // 章节黑幕过场专属定音和弦！
      const root = chapterKey === 'abyss' ? 55 : chapterKey === 'blood' ? 65.41 : 73.42;
      zimmerBraaam(root, 1.5, 0.28, 0);
      gothicChoir(root * 4, 1.8, 0.16, 0.15, sfxBus);
      steelClang(root * 8, 2.0, 120, 1.4, 0.08, 0, 0.1);
    },
    breakShatter() {
      // 💥 BREAK 破防瞬间：水晶钢甲碎裂 + 史诗铜管高光定音！
      subDrop(150, 28, 0.45, 0.48, 0.15);
      whooshNoise({ dur: 0.3, fStart: 5800, fEnd: 900, q: 2.5, vol: 0.3, pan: 0.15 });
      [1174, 1568, 2093].forEach((f, i) => steelClang(f, 2.31, 680, 0.36, 0.14, (i - 1) * 0.25, i * 0.035));
      zimmerBraaam(146.83, 0.55, 0.2, 0.04);
    },
    parryClang() {
      // 🛡️ 铁壁架势精准弹反：清越金属招架火星碰撞声！
      steelClang(1046, 2.12, 720, 0.42, 0.24, -0.2);
      steelClang(1568, 1.65, 320, 0.35, 0.16, -0.1, 0.03);
      subDrop(110, 44, 0.2, 0.28, -0.2);
    },
    soulReady() {
      // 🔥 战魂满载（5/5）：神圣高鸣和弦 + 金焰燃起！
      [587.33, 880, 1174.66].forEach((f, i) => {
        steelClang(f, 1.8, 160, 0.55, 0.13, (i - 1) * 0.2, i * 0.055);
      });
      gothicChoir(587.33, 0.8, 0.12, 0.04, sfxBus);
    },
    overchargeCast() {
      // ⚡ 战魂超载爆发：双层重低音震爆 + 史诗铜管 + 大教堂圣咏！
      subDrop(180, 24, 0.58, 0.56, 0);
      zimmerBraaam(73.42, 0.95, 0.32, 0);
      gothicChoir(440, 1.15, 0.18, 0.05, sfxBus);
      whooshNoise({ dur: 0.45, fStart: 5400, fEnd: 240, q: 1.5, vol: 0.36, pan: 0 });
      [880, 1174.66, 1760].forEach((f, i) => steelClang(f, 2.05, 480, 0.48, 0.14, (i - 1) * 0.25, i * 0.04));
    },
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
      zimmerBraaam(58.27, 0.9, 0.22, 0.04);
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
      zimmerBraaam(58.27, 1.35, 0.38, 0);
      subDrop(95, 24, 0.78, 0.5, 0.25);
      whooshNoise({ dur: 0.62, fStart: 680, fEnd: 95, q: 1.5, vol: 0.32, pan: 0.25 });
    },
  };
})();
