// 哈基米骑士 v11.0 - 好莱坞动态交响配乐引擎 2.0（64拍 A-B-A'-C 完整曲式 + 揉弦独奏 + 三层战局自适应混音）
window.Hakimi = window.Hakimi || {};

window.Hakimi.Audio = (function () {
  let ctx = null;
  let masterBus = null;
  let sfxBus = null;
  let bgmBus = null;
  let reverbSend = null;
  let muted = false;
  let bgmEnabled = true;
  let bgmTimer = null;
  let bgmStep = 0;
  let scene = { mode: 'menu', chapter: 'swarm', intensity: 1, erosion: 0 };

  function buildCathedralIR(c, seconds = 2.4, decay = 2.9) {
    const rate = c.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = c.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const early = i < rate * 0.045 ? 1.35 : 1;
        data[i] = (Math.random() * 2 - 1) * env * early * 0.36;
      }
    }
    return impulse;
  }

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -13;
      comp.knee.value = 14;
      comp.ratio.value = 5.5;
      comp.attack.value = 0.004;
      comp.release.value = 0.22;

      masterBus = ctx.createGain();
      masterBus.gain.value = muted ? 0 : 0.94;
      masterBus.connect(comp);
      comp.connect(ctx.destination);

      const convolver = ctx.createConvolver();
      convolver.buffer = buildCathedralIR(ctx, 2.5, 2.8);
      const revLP = ctx.createBiquadFilter();
      revLP.type = 'lowpass';
      revLP.frequency.value = 2600;
      const revGain = ctx.createGain();
      revGain.gain.value = 0.36;
      convolver.connect(revLP);
      revLP.connect(revGain);
      revGain.connect(masterBus);
      reverbSend = convolver;

      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.95;
      sfxBus.connect(masterBus);
      sfxBus.connect(reverbSend);

      bgmBus = ctx.createGain();
      bgmBus.gain.value = bgmEnabled ? 0.36 : 0;
      bgmBus.connect(masterBus);
      bgmBus.connect(reverbSend);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function routePan(c, dest, pan) {
    if (c.createStereoPanner) {
      const p = c.createStereoPanner();
      p.pan.value = Math.max(-0.85, Math.min(0.85, pan || 0));
      p.connect(dest);
      return p;
    }
    return dest;
  }

  // ==================== 7 大电影交响虚拟乐器声部 ====================

  // 1. 哥特教堂管风琴（基频 + 八度 + 五度谐波，自带大教堂庄严底蕴）
  function pipeOrgan(freq, dur = 2.4, vol = 0.11, delay = 0, dest = null) {
    const c = ensure();
    if (!c || !freq) return;
    const t = c.currentTime + delay;
    const flt = c.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(1150, t);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.28, dur * 0.25));
    g.gain.setValueAtTime(vol * 0.88, t + dur * 0.72);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);

    [[1, 0.55, 'sawtooth'], [2, 0.28, 'triangle'], [1.5, 0.14, 'sine']].forEach(([mult, amp, type]) => {
      const osc = c.createOscillator();
      const og = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq * mult, t);
      og.gain.value = amp;
      osc.connect(og);
      og.connect(flt);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
    flt.connect(g);
    g.connect(dest || bgmBus);
  }

  // 2. 歌唱性独奏声部（带真实 5.2Hz 揉弦 LFO + 动态滤镜呼吸：小提琴 / 圆号 / 悲歌大提琴！）
  function soloLead(freq, dur = 0.9, vol = 0.12, timbre = 'violin', delay = 0, pan = 0, dest = null) {
    const c = ensure();
    if (!c || !freq) return;
    const t = c.currentTime + delay;

    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    const vib = c.createOscillator();
    const vibGain = c.createGain();
    const flt = c.createBiquadFilter();
    const g = c.createGain();

    const isHorn = timbre === 'horn';
    const isCelesta = timbre === 'celesta';
    osc1.type = isCelesta ? 'sine' : 'sawtooth';
    osc2.type = isHorn ? 'triangle' : isCelesta ? 'triangle' : 'sawtooth';
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(isCelesta ? freq * 2 : freq, t);
    osc2.detune.value = isCelesta ? 2 : 7;

    // 真实乐手揉弦（延音 0.12s 后渐入 5.2Hz 揉弦！）
    vib.frequency.value = isHorn ? 4.6 : 5.4;
    vibGain.gain.setValueAtTime(0, t);
    vibGain.gain.linearRampToValueAtTime(isCelesta ? 0 : freq * 0.0085, t + Math.min(0.28, dur * 0.45));
    vib.connect(vibGain);
    vibGain.connect(osc1.frequency);
    vibGain.connect(osc2.frequency);

    flt.type = 'lowpass';
    const peakCut = isHorn ? 1450 : isCelesta ? 4200 : 2550;
    flt.Q.value = isHorn ? 1.8 : 1.3;
    flt.frequency.setValueAtTime(peakCut * 0.42, t);
    flt.frequency.linearRampToValueAtTime(peakCut, t + Math.min(0.18, dur * 0.3));
    flt.frequency.exponentialRampToValueAtTime(peakCut * 0.55, t + dur);

    const atk = isCelesta ? 0.008 : Math.min(0.14, dur * 0.25);
    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(vol, t + atk);
    g.gain.setValueAtTime(vol * (isCelesta ? 0.35 : 0.82), t + dur * 0.62);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);

    osc1.connect(flt);
    osc2.connect(flt);
    flt.connect(g);
    g.connect(routePan(c, dest || bgmBus, pan));

    osc1.start(t);
    osc2.start(t);
    vib.start(t);
    osc1.stop(t + dur + 0.05);
    osc2.stop(t + dur + 0.05);
    vib.stop(t + dur + 0.05);
  }

  // 3. 史诗弦乐群（合奏铺底 / 紧张急促大提琴顿弓）
  function stringSection(freq, dur = 1.6, vol = 0.13, cutoff = 1100, delay = 0, dest = null) {
    const c = ensure();
    if (!c || !freq) return;
    const t = c.currentTime + delay;
    const flt = c.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(cutoff, t);
    flt.Q.value = 1.1;

    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.18, dur * 0.28));
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    [-7, 0, 8].forEach((det) => {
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

  // 4. 哥特圣咏合唱团（双共振峰人声）
  function gothicChoir(freq, dur = 2.0, vol = 0.11, delay = 0, dest = null) {
    const c = ensure();
    if (!c || !freq) return;
    const t = c.currentTime + delay;
    const f1 = c.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.value = 660;
    f1.Q.value = 4.0;
    const f2 = c.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.value = 1220;
    f2.Q.value = 4.5;

    const g = c.createGain();
    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.45, dur * 0.35));
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    [-6, 5].forEach((det) => {
      const osc = c.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      osc.detune.value = det;
      osc.connect(f1);
      osc.connect(f2);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
    f1.connect(g);
    f2.connect(g);
    g.connect(dest || bgmBus);
  }

  // 5. 汉斯·季默式铜管低鸣 BRAAAM
  function zimmerBraaam(freq = 58.27, dur = 1.25, vol = 0.28, delay = 0, dest = null) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const flt = c.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(175, t);
    flt.frequency.exponentialRampToValueAtTime(980, t + 0.18);
    flt.frequency.exponentialRampToValueAtTime(220, t + dur);
    flt.Q.value = 2.6;

    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    [[-10, 'sawtooth'], [0, 'sawtooth'], [9, 'square']].forEach(([det, wave]) => {
      const osc = c.createOscillator();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, t);
      osc.detune.value = det;
      osc.connect(flt);
      osc.start(t);
      osc.stop(t + dur + 0.04);
    });
    flt.connect(g);
    g.connect(dest || sfxBus);
  }

  // 6. 中世纪鲁特琴 / 哥特羽管键琴 / 玻璃竖琴（带拨弦清脆泛音）
  function lutePluck(freq, dur = 0.85, vol = 0.095, style = 'harp', delay = 0, pan = 0, dest = null) {
    const c = ensure();
    if (!c || !freq) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const over = c.createOscillator();
    const flt = c.createBiquadFilter();
    const g = c.createGain();
    const og = c.createGain();

    osc.type = style === 'harpsichord' ? 'sawtooth' : 'triangle';
    over.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    over.frequency.setValueAtTime(freq * 2, t);
    og.gain.setValueAtTime(style === 'celesta' ? 0.35 : 0.18, t);
    og.gain.exponentialRampToValueAtTime(0.001, t + Math.min(0.25, dur * 0.4));

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(style === 'harpsichord' ? 3200 : 2100, t);
    flt.frequency.exponentialRampToValueAtTime(520, t + dur);

    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.007);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);

    osc.connect(flt);
    over.connect(og);
    og.connect(flt);
    flt.connect(g);
    g.connect(routePan(c, dest || bgmBus, pan));

    osc.start(t);
    over.start(t);
    osc.stop(t + dur + 0.04);
    over.stop(t + dur + 0.04);
  }

  // 7. 三层史诗战鼓打击组（太古重鼓 / 中世纪军鼓 / 金属链钹切分）
  function warTimpani(freq = 82, vol = 0.26, delay = 0, dest = null) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.55, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.52, t + 0.24);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.34);
    osc.connect(g);
    g.connect(dest || bgmBus);
    osc.start(t);
    osc.stop(t + 0.38);
  }

  function percHit(kind, vol = 0.12, delay = 0, pan = 0, dest = null) {
    const c = ensure();
    if (!c) return;
    const t = c.currentTime + delay;
    const dur = kind === 'cym' ? 0.22 : 0.11;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = kind === 'cym' ? 'highpass' : 'bandpass';
    flt.frequency.value = kind === 'cym' ? 5600 : 1450;
    flt.Q.value = kind === 'cym' ? 0.9 : 1.6;
    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(routePan(c, dest || bgmBus, pan));
    src.start(t);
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

  // ==================== 完整 64 拍 A-B-A'-C 电影交响乐谱（统一 D 小调体系） ====================
  const F1 = 43.65, G1 = 49.0, Ab1 = 51.91, A1 = 55.0, Bb1 = 58.27, C2 = 65.41, D2 = 73.42, Eb2 = 77.78, E2 = 82.41, F2 = 87.31, G2 = 98.0;
  const A2 = 110.0, Bb2 = 116.54, B2 = 123.47, C3 = 130.81, Cs3 = 138.59, D3 = 146.83, Eb3 = 155.56, E3 = 164.81, F3 = 174.61, G3 = 196.0, Ab3 = 207.65, A3 = 220.0, Bb3 = 233.08;
  const C4 = 261.63, Cs4 = 277.18, D4 = 293.66, Eb4 = 311.13, E4 = 329.63, F4 = 349.23, G4 = 392.0, Ab4 = 415.3, A4 = 440.0, Bb4 = 466.16, C5 = 523.25, D5 = 587.33;

  // 和弦表（每个和弦含低音 + 内声部三音，支撑 16 小节丰富色彩变幻！）
  const CHORD_MENU = [
    [D2, A2, D3, F3], [Bb1, F2, Bb2, D3], [F1, C2, F2, A2], [C2, G2, C3, E3],
    [G1, D2, G2, Bb2], [A1, E2, A2, Cs3], [Bb1, F2, Bb2, D3], [A1, E2, A2, Cs3],
  ];
  // 序曲 64 拍歌唱主旋律（0 为呼吸休止符！A段庄严圆号 → B段高音小提琴跃升 → 落回主音）
  const MEL_MENU = [
    D4,0,0,F4, A4,0,G4,0, F4,0,E4,0, D4,0,0,0,
    F4,0,0,A4, C5,0,Bb4,0, A4,0,G4,0, A4,0,0,0,
    Bb4,0,A4,0, G4,0,F4,0, E4,0,F4,G4, A4,0,0,0,
    D5,0,C5,0, Bb4,0,A4,G4, F4,0,E4,0, D4,0,0,0,
  ];

  // 第 1 章 虫族：64 拍弗里吉亚行军（低音切分 + 高音紧张对位）
  const CHORD_SWARM = [
    [D2, A2, D3, Eb3], [Eb2, Bb2, Eb3, G3], [D2, A2, D3, F3], [C2, G2, C3, Eb3],
    [Bb1, F2, Bb2, D3], [A1, E2, A2, Cs3], [Eb2, Bb2, D3, G3], [A1, E2, A2, Cs3],
  ];
  const MEL_SWARM = [
    D4,0,Eb4,D4, A3,0,0,0, D4,0,F4,Eb4, D4,0,0,0,
    G4,0,F4,Eb4, D4,0,C4,0, Eb4,0,D4,C4, A3,0,0,0,
    A4,0,Bb4,A4, G4,0,F4,0, Eb4,0,D4,Eb4, F4,0,0,0,
    G4,0,F4,Eb4, D4,0,Cs4,0, D4,0,0,0, A3,0,0,0,
  ];

  // 第 2 章 鬼魂：64 拍多利亚凄美夜曲（八音盒分解 + 揉弦小提琴悲歌）
  const CHORD_GHOST = [
    [D2, A2, D3, F3], [C2, G2, C3, E3], [G1, D2, G2, B2], [A1, E2, A2, C3],
    [Bb1, F2, Bb2, D3], [G1, D2, G2, Bb2], [C2, G2, C3, E3], [A1, E2, A2, Cs3],
  ];
  const MEL_GHOST = [
    A4,0,0,G4, F4,0,E4,0, D4,0,0,0, 0,0,E4,F4,
    G4,0,0,F4, E4,0,D4,0, A3,0,0,0, 0,0,0,0,
    D5,0,0,C5, Bb4,0,A4,0, G4,0,F4,G4, A4,0,0,0,
    F4,0,E4,0, D4,0,Cs4,0, D4,0,0,0, 0,0,0,0,
  ];

  // 第 3 章 深渊：64 拍克苏鲁压迫律动（心跳 + 增四度不安旋律）
  const CHORD_ABYSS = [
    [D2, Ab3/2, D3, F3], [Eb2, A2, Eb3, G3], [Bb1, E2, Bb2, D3], [A1, Eb2, A2, Cs3],
    [Ab1, D2, Ab3/2, C3], [G1, Cs3/2, G2, Bb2], [Eb2, A2, D3, F3], [A1, Eb2, A2, Cs3],
  ];
  const MEL_ABYSS = [
    D4,0,0,0, Ab4,0,G4,0, 0,0,Eb4,0, D4,0,0,0,
    F4,0,0,Eb4, D4,0,Ab3,0, 0,0,0,0, A3,0,0,0,
    Bb4,0,A4,0, Ab4,0,G4,0, F4,0,Eb4,0, D4,0,0,0,
    Ab4,0,0,G4, Eb4,0,Cs4,0, D4,0,0,0, 0,0,0,0,
  ];

  // 第 4 章 血族与魔族：48 拍真 3/4 哥特血月圆舞曲！（每 3 拍为 1 小节，共 16 小节！）
  const WALTZ_CHORDS = [
    [D2, A2, D3, F3], [D2, A2, D3, F3], [Bb1, F2, Bb2, D3], [Bb1, F2, Bb2, D3],
    [G1, D2, G2, Bb2], [A1, E2, A2, Cs3], [D2, A2, D3, F3], [A1, E2, A2, Cs3],
    [F1, C2, F2, A2], [C2, G2, C3, E3], [Bb1, F2, Bb2, D3], [G1, D2, G2, Bb2],
    [A1, E2, A2, Cs3], [Bb1, F2, Bb2, D3], [A1, E2, A2, Cs3], [D2, A2, D3, F3],
  ];
  const WALTZ_MEL = [
    A4,0,F4, D4,0,E4, F4,G4,A4, Bb4,0,0,
    G4,0,A4, E4,0,Cs4, D4,0,0, A3,0,0,
    C5,0,Bb4, A4,0,G4, F4,0,G4, Bb4,0,A4,
    A4,G4,F4, E4,0,F4, E4,0,Cs4, D4,0,0,
  ];

  // 第 5 章 终局：《末日经》与《英雄主题》64 拍全编制交响对决！
  const CHORD_FINALE = [
    [D2, A2, D3, F3], [Bb1, F2, Bb2, D3], [C2, G2, C3, E3], [A1, E2, A2, Cs3],
    [G1, D2, G2, Bb2], [Eb2, Bb2, Eb3, G3], [Bb1, F2, Bb2, D3], [A1, E2, A2, Cs3],
  ];
  const MEL_FINALE = [
    D4,Cs4,D4,0, Bb3,C4,A3,0, D4,C4,D4,F4, E4,0,0,0,
    G4,F4,G4,0, A4,0,Bb4,0, A4,G4,F4,E4, D4,0,0,0,
    D5,0,C5,Bb4, A4,0,G4,F4, G4,0,A4,Bb4, A4,0,0,0,
    D5,0,F4,A4, G4,0,E4,Cs4, D4,0,0,0, D5,0,0,0,
  ];

  function tickOrchestra() {
    if (muted || !bgmEnabled || !ctx || ctx.state !== 'running') return;
    const s = bgmStep++;
    const isBoss = scene.mode === 'boss';
    const intensity = Math.max(isBoss ? 2 : 1, scene.intensity || 1);
    const ch = scene.chapter;

    // 1. 封面 / 选人祭坛：《哈基米圣殿交响序曲》（64 拍完整乐章）
    if (scene.mode === 'menu') {
      const idx = s % 64;
      const bar = Math.floor(idx / 8);
      const chord = CHORD_MENU[bar];
      if (idx % 8 === 0) {
        pipeOrgan(chord[0], 3.1, 0.12, 0, bgmBus);
        stringSection(chord[0] * 2, 3.0, 0.08, 720, 0, bgmBus);
        if (bar >= 4) gothicChoir(chord[3] * 2, 3.0, 0.11, 0.05, bgmBus);
      }
      if (idx % 2 === 0) {
        const arpNote = chord[(idx / 2) % 4];
        lutePluck(arpNote * 2, 1.1, 0.065, 'harp', 0, (idx % 4 - 1.5) * 0.25, bgmBus);
      }
      const mel = MEL_MENU[idx];
      if (mel) {
        const isSectionB = idx >= 32;
        soloLead(mel, 0.95, isSectionB ? 0.115 : 0.095, isSectionB ? 'violin' : 'horn', 0, isSectionB ? 0.15 : -0.15, bgmBus);
      }
      if (idx % 32 === 0) steelClang(587.33, 2.0, 65, 1.8, 0.032, 0.25);
      return;
    }

    // 2. 第四章 血族与魔族：真 3/4 拍 48 拍哥特血月圆舞曲！
    if (ch === 'blood') {
      const idx = s % 48;
      const bar = Math.floor(idx / 3);
      const beat = idx % 3;
      const chord = WALTZ_CHORDS[bar];
      if (beat === 0) {
        // 华尔兹重拍：低音大提琴 + 战鼓
        stringSection(chord[0], 0.9, 0.18, 560, 0, bgmBus);
        warTimpani(chord[0] * 1.15, intensity >= 2 ? 0.24 : 0.16, 0, bgmBus);
        if (bar % 4 === 0 && intensity >= 2) gothicChoir(chord[3] * 2, 2.1, 0.11, 0, bgmBus);
      } else {
        // 华尔兹第 2、3 拍：羽管键琴立体分解和弦
        lutePluck(chord[beat], 0.42, 0.075, 'harpsichord', 0, beat === 1 ? -0.3 : 0.3, bgmBus);
        lutePluck(chord[3] * 2, 0.38, 0.055, 'harpsichord', 0.015, beat === 1 ? 0.25 : -0.25, bgmBus);
        if (intensity >= 2) percHit('cym', 0.045, 0, 0.2, bgmBus);
      }
      const mel = WALTZ_MEL[idx];
      if (mel) {
        soloLead(mel, 0.82, intensity >= 3 ? 0.13 : 0.105, 'violin', 0, 0.12, bgmBus);
      }
      if (intensity >= 3 && idx % 12 === 0) zimmerBraaam(chord[0], 0.85, 0.14, 0, bgmBus);
      return;
    }

    // 其余 4 章统一 64 拍 A-B-A'-C 交响编排
    const idx = s % 64;
    const bar = Math.floor(idx / 8);

    if (ch === 'swarm') {
      const chord = CHORD_SWARM[bar];
      // 大提琴急促弗里吉亚顿弓
      const ost = chord[idx % 4] * (idx % 2 === 0 ? 2 : 1);
      stringSection(ost, 0.2, 0.095 + intensity * 0.015, 1100 + intensity * 350, 0, bgmBus);
      // 不对称部落战鼓律动（1, 4, 7 拍强击 + 军鼓切分）
      if (idx % 8 === 0 || idx % 8 === 3 || idx % 8 === 6) {
        warTimpani(idx % 8 === 0 ? 84 : 68, 0.18 + intensity * 0.04, 0, bgmBus);
      }
      if (idx % 4 === 2 || (intensity >= 2 && idx % 2 === 1)) {
        percHit(idx % 4 === 2 ? 'snare' : 'cym', idx % 4 === 2 ? 0.085 : 0.04, 0, (idx % 2 ? -0.2 : 0.2), bgmBus);
      }
      if (idx % 8 === 0) {
        pipeOrgan(chord[0], 1.8, 0.09, 0, bgmBus);
        if (intensity >= 3) zimmerBraaam(chord[0], 0.85, 0.14, 0, bgmBus);
      }
      const mel = MEL_SWARM[idx];
      if (mel) soloLead(mel, 0.56, 0.095 + intensity * 0.015, idx >= 32 ? 'violin' : 'horn', 0, 0.14, bgmBus);
      return;
    }

    if (ch === 'ghost') {
      const chord = CHORD_GHOST[bar];
      if (idx % 2 === 0) {
        const note = chord[(idx / 2) % 4] * (idx % 4 === 0 ? 2 : 4);
        lutePluck(note, 0.95, 0.068, 'celesta', 0, ((idx % 4) - 1.5) * 0.28, bgmBus);
      }
      if (idx % 8 === 0) {
        gothicChoir(chord[3] * 2, 2.5, 0.09 + intensity * 0.02, 0, bgmBus);
        stringSection(chord[0], 2.4, 0.12, 520, 0, bgmBus);
      }
      if (idx % 16 === 0) steelClang(isBoss ? 440 : 587.33, 2.0, 85, 1.6, 0.045, -0.25);
      if (intensity >= 2 && idx % 4 === 0) warTimpani(66, 0.14, 0, bgmBus);
      const mel = MEL_GHOST[idx];
      if (mel) soloLead(mel, 1.05, 0.11, 'violin', 0, 0.1, bgmBus);
      return;
    }

    if (ch === 'abyss') {
      const chord = CHORD_ABYSS[bar];
      const er = Math.min(15, scene.erosion || 0);
      // 模拟心跳双脉冲低音（侵蚀层数越高越压迫！）
      if (idx % 4 === 0) warTimpani(54 + er * 1.4, 0.22 + er * 0.008, 0, bgmBus);
      if (idx % 4 === 1) warTimpani(48 + er * 1.2, 0.14 + er * 0.006, 0.05, bgmBus);
      if (idx % 8 === 0) {
        zimmerBraaam(chord[0], 1.5, 0.13 + intensity * 0.025, 0, bgmBus);
        gothicChoir(chord[2] * 2, 2.2, 0.09, 0.08, bgmBus);
      }
      if (idx % 4 === 2) {
        lutePluck(chord[3] * (2 + (er >= 8 ? 0.04 : 0)), 0.7, 0.055, 'celesta', 0, -0.3, bgmBus);
      }
      const mel = MEL_ABYSS[idx];
      if (mel) soloLead(mel * (1 + er * 0.003), 0.9, 0.1, 'horn', 0, 0.15, bgmBus);
      return;
    }

    // 第 5 章 终局：《末日经》与《英雄主题》史诗全编交响
    const chord = CHORD_FINALE[bar];
    if (idx % 8 === 0) {
      pipeOrgan(chord[0], 2.1, 0.14, 0, bgmBus);
      gothicChoir(chord[3] * 2, 2.1, 0.13 + intensity * 0.018, 0, bgmBus);
      if (intensity >= 2) zimmerBraaam(chord[0], 0.95, 0.16, 0, bgmBus);
    }
    stringSection(chord[idx % 4] * 2, 0.24, 0.1, 1750, 0, bgmBus);
    if (idx % 2 === 0) warTimpani(idx % 4 === 0 ? 86 : 68, 0.22, 0, bgmBus);
    if (idx % 2 === 1) percHit(idx % 4 === 3 ? 'snare' : 'cym', idx % 4 === 3 ? 0.1 : 0.05, 0, 0.15, bgmBus);
    const mel = MEL_FINALE[idx];
    if (mel) soloLead(mel, 0.68, 0.125, idx >= 32 ? 'violin' : 'horn', 0, 0, bgmBus);
  }

  function getTempoMs() {
    if (scene.mode === 'menu') return 320;
    const isBoss = scene.mode === 'boss';
    if (scene.chapter === 'blood') return isBoss ? 255 : 285; // 华尔兹 3/4 优雅拍速
    if (scene.chapter === 'ghost') return isBoss ? 275 : 315;
    if (scene.chapter === 'abyss') return Math.max(210, (isBoss ? 265 : 295) - (scene.erosion || 0) * 3.5);
    if (scene.chapter === 'finale') return isBoss ? 195 : 215;
    return isBoss ? 205 : 228; // swarm
  }

  function startBGM() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    if (!bgmEnabled || muted) return;
    bgmTimer = setInterval(tickOrchestra, getTempoMs());
  }

  function stopBGM() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
  }

  // ==================== 对外接口（100% 兼容原有调用 + 新增动态强度/解锁接口） ====================
  return {
    unlock() {
      const c = ensure();
      if (c && bgmEnabled && !muted && !bgmTimer) startBGM();
    },
    isMuted: () => muted,
    isBgmOn: () => bgmEnabled,
    toggleMute() {
      muted = !muted;
      ensure();
      if (masterBus && ctx) masterBus.gain.setValueAtTime(muted ? 0 : 0.94, ctx.currentTime);
      if (muted) stopBGM();
      else if (bgmEnabled) startBGM();
      return muted;
    },
    toggleBgm() {
      bgmEnabled = !bgmEnabled;
      ensure();
      if (bgmBus && ctx) bgmBus.gain.setValueAtTime(bgmEnabled ? 0.36 : 0.0001, ctx.currentTime);
      if (bgmEnabled) startBGM();
      else stopBGM();
      return bgmEnabled;
    },
    setScene(mode, chapter) {
      const changed = (mode && mode !== scene.mode) || (chapter && chapter !== scene.chapter);
      if (mode) scene.mode = mode;
      if (chapter) scene.chapter = chapter;
      if (changed) bgmStep = 0;
      ensure();
      startBGM();
    },
    setBGMMode(mode, chapter) {
      this.setScene(mode, chapter);
    },
    setIntensity(level, erosion) {
      const nextLv = Math.max(1, Math.min(3, level || 1));
      const nextEr = erosion !== undefined ? erosion : scene.erosion;
      const tempoShift = scene.chapter === 'abyss' && Math.abs(nextEr - scene.erosion) >= 3;
      scene.intensity = nextLv;
      scene.erosion = nextEr;
      if (tempoShift && bgmTimer) startBGM();
    },

    // ---- 电影级战斗与事件音效 ----
    click: () => steelClang(920, 1.5, 90, 0.07, 0.07, 0),
    chapterSting(chapterKey) {
      const root = chapterKey === 'abyss' ? 55 : chapterKey === 'blood' ? 65.41 : 73.42;
      zimmerBraaam(root, 1.5, 0.28, 0);
      gothicChoir(root * 4, 1.8, 0.16, 0.15, sfxBus);
      steelClang(root * 8, 2.0, 120, 1.4, 0.08, 0, 0.1);
    },
    breakShatter() {
      subDrop(150, 28, 0.45, 0.48, 0.15);
      whooshNoise({ dur: 0.3, fStart: 5800, fEnd: 900, q: 2.5, vol: 0.3, pan: 0.15 });
      [1174, 1568, 2093].forEach((f, i) => steelClang(f, 2.31, 680, 0.36, 0.14, (i - 1) * 0.25, i * 0.035));
      zimmerBraaam(146.83, 0.55, 0.2, 0.04);
    },
    parryClang() {
      steelClang(1046, 2.12, 720, 0.42, 0.24, -0.2);
      steelClang(1568, 1.65, 320, 0.35, 0.16, -0.1, 0.03);
      subDrop(110, 44, 0.2, 0.28, -0.2);
    },
    soulReady() {
      [587.33, 880, 1174.66].forEach((f, i) => {
        steelClang(f, 1.8, 160, 0.55, 0.13, (i - 1) * 0.2, i * 0.055);
      });
      gothicChoir(587.33, 0.8, 0.12, 0.04, sfxBus);
    },
    overchargeCast() {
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
        soloLead(f, 0.85, 0.13, 'horn', i * 0.095, 0, sfxBus);
        if (i === 3) gothicChoir(f, 1.2, 0.16, i * 0.095, sfxBus);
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
      [293.66, 261.63, 233.08, 196].forEach((f, i) => soloLead(f, 0.72, 0.13, 'violin', i * 0.18, 0, sfxBus));
    },
    bossRoar() {
      zimmerBraaam(58.27, 1.35, 0.38, 0);
      subDrop(95, 24, 0.78, 0.5, 0.25);
      whooshNoise({ dur: 0.62, fStart: 680, fEnd: 95, q: 1.5, vol: 0.32, pan: 0.25 });
    },
  };
})();
