// 哈基米骑士 v11.0 - 好莱坞动态交响配乐引擎 2.0（64拍 A-B-A'-C 完整曲式 + 揉弦独奏 + 三层战局自适应混音）
window.Hakimi = window.Hakimi || {};

window.Hakimi.Audio = (function () {
  let ctx = null;
  let masterBus = null;
  let sfxBus = null;
  let bgmBus = null;
  let bgmDuckGain = null;
  let bgmVolGain = null;
  let muted = false;
  let bgmEnabled = true;
  let bgmTimer = null;
  let bgmStep = 0;
  let scene = { mode: 'menu', chapter: 'swarm', intensity: 1, erosion: 0 };

  function buildCathedralIR(c, seconds = 1.6, decay = 3.2) {
    const rate = c.sampleRate;
    const length = Math.floor(rate * seconds);
    const impulse = c.createBuffer(2, length, rate);
    for (let ch = 0; ch < 2; ch++) {
      const data = impulse.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const env = Math.pow(1 - i / length, decay);
        const early = i < rate * 0.032 ? 1.2 : 1;
        data[i] = (Math.random() * 2 - 1) * env * early * 0.3;
      }
    }
    return impulse;
  }

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();

      // 母带柔和透明压缩限制器（杜绝泵浦与失真）
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -8;
      comp.knee.value = 18;
      comp.ratio.value = 3.0;
      comp.attack.value = 0.008;
      comp.release.value = 0.18;

      masterBus = ctx.createGain();
      masterBus.gain.value = muted ? 0 : 0.92;
      masterBus.connect(comp);
      comp.connect(ctx.destination);

      // 独立 BGM 音乐厅混响（1.6s 温润空气感，不串入战斗打击音效！）
      const bgmRev = ctx.createConvolver();
      bgmRev.buffer = buildCathedralIR(ctx, 1.6, 3.3);
      const bgmRevLP = ctx.createBiquadFilter();
      bgmRevLP.type = 'lowpass';
      bgmRevLP.frequency.value = 1900;
      const bgmRevGain = ctx.createGain();
      bgmRevGain.gain.value = 0.2;
      bgmRev.connect(bgmRevLP);
      bgmRevLP.connect(bgmRevGain);
      bgmRevGain.connect(masterBus);

      // 独立 SFX 极短空间泛音（0.42s 仅 6% 湿度，打击音效干脆利落绝不糊！）
      const sfxRoom = ctx.createConvolver();
      sfxRoom.buffer = buildCathedralIR(ctx, 0.42, 4.2);
      const sfxRoomGain = ctx.createGain();
      sfxRoomGain.gain.value = 0.06;
      sfxRoom.connect(sfxRoomGain);
      sfxRoomGain.connect(masterBus);

      // SFX 总线：前沿清晰、高通滤除 65Hz 以下淤泥
      sfxBus = ctx.createGain();
      sfxBus.gain.value = 0.78;
      const sfxHP = ctx.createBiquadFilter();
      sfxHP.type = 'highpass';
      sfxHP.frequency.value = 65;
      sfxBus.connect(sfxHP);
      sfxHP.connect(masterBus);
      sfxHP.connect(sfxRoom);

      // BGM 总线：分频让路（2.1kHz 中频凹槽 -6.5dB 让位给音效）+ 温润低通 + 自动侧链闪避节点！
      bgmBus = ctx.createGain();
      bgmBus.gain.value = 1.0;

      const bgmHP = ctx.createBiquadFilter();
      bgmHP.type = 'highpass';
      bgmHP.frequency.value = 48;

      const bgmPocket = ctx.createBiquadFilter();
      bgmPocket.type = 'peaking';
      bgmPocket.frequency.value = 2100;
      bgmPocket.Q.value = 0.9;
      bgmPocket.gain.value = -6.5;

      const bgmLP = ctx.createBiquadFilter();
      bgmLP.type = 'lowpass';
      bgmLP.frequency.value = 2350;

      bgmDuckGain = ctx.createGain();
      bgmDuckGain.gain.value = 1.0;

      bgmVolGain = ctx.createGain();
      bgmVolGain.gain.value = bgmEnabled ? 0.28 : 0.0001;

      bgmBus.connect(bgmHP);
      bgmHP.connect(bgmPocket);
      bgmPocket.connect(bgmLP);
      bgmLP.connect(bgmDuckGain);
      bgmDuckGain.connect(bgmVolGain);
      bgmVolGain.connect(masterBus);
      bgmVolGain.connect(bgmRev);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // 🎵 真实交响 MP3 混合引擎状态（v25.1 防卡顿缓冲兜底 + 全点击自动唤醒 + 切页不中断！）
  const trackAudioCache = {};
  const missingTrackUrls = new Set();
  let activeRealAudio = null;
  let activeRealUrl = null;
  let realDuckFactor = 1.0;
  let realDuckTimer = null;
  let bufferWatchdog = null;
  let userActivatedAudio = false; // v26.4 首屏极速：首次点击前绝不提前拉取 1.1MB MP3 抢占首屏带宽！

  function clearBufferWatchdog() {
    if (bufferWatchdog) {
      clearTimeout(bufferWatchdog);
      bufferWatchdog = null;
    }
  }

  function getDesiredTrackUrl() {
    const map = (window.Hakimi && window.Hakimi.BGM_TRACKS) || {};
    const key = scene.mode === 'menu' ? 'menu' : (scene.chapter || 'swarm');
    return map[key] || null;
  }

  function getRealTargetVol() {
    if (muted || !bgmEnabled) return 0;
    if (scene.mode === 'menu') return 0.38;
    return scene.mode === 'boss' ? 0.48 : 0.42;
  }

  function cancelElementFade(el) {
    if (el && el._fadeId) {
      clearInterval(el._fadeId);
      el._fadeId = null;
    }
  }

  function syncRealVolume() {
    if (activeRealAudio) {
      cancelElementFade(activeRealAudio);
      activeRealAudio.volume = Math.max(0, Math.min(1, getRealTargetVol() * realDuckFactor));
    }
  }

  function fadeAudioElement(el, toVol, durMs, pauseAtZero) {
    if (!el) return;
    cancelElementFade(el);
    const clampedTo = Math.max(0, Math.min(1, toVol));
    const steps = Math.max(4, Math.round(durMs / 35));
    const startVol = el.volume;
    if (Math.abs(startVol - clampedTo) < 0.008) {
      el.volume = clampedTo;
      if (pauseAtZero && clampedTo <= 0.005) {
        try { el.pause(); } catch {}
      }
      return;
    }
    let step = 0;
    el._fadeId = setInterval(() => {
      step++;
      const ratio = step / steps;
      const v = startVol + (clampedTo - startVol) * ratio;
      el.volume = Math.max(0, Math.min(1, v));
      if (step >= steps) {
        cancelElementFade(el);
        if (pauseAtZero && clampedTo <= 0.005) {
          try { el.pause(); } catch {}
        }
      }
    }, 35);
  }

  // 🎚️ 侧链闪避：仅对重击/破防/大招等重音效温和压低真 MP3（杜绝轻点击导致音乐忽大忽小！）
  function duckBGM(holdMs = 240, depth = 0.36) {
    if (!bgmEnabled || muted) return;
    const clampedDepth = Math.max(0.22, Math.min(0.85, depth));
    if (ctx && bgmDuckGain) {
      const now = ctx.currentTime;
      const g = bgmDuckGain.gain;
      g.cancelScheduledValues(now);
      g.setTargetAtTime(clampedDepth, now, 0.018);
      g.setTargetAtTime(1.0, now + Math.max(0.08, holdMs / 1000), 0.16);
    }
    // 真实交响 MP3 仅在明显重音效（depth <= 0.34 且持续 >= 260ms）时温和压低至 0.62，避免频繁抽搐
    if (activeRealAudio && !activeRealAudio.paused && clampedDepth <= 0.34 && holdMs >= 260) {
      realDuckFactor = Math.max(0.58, clampedDepth + 0.34);
      fadeAudioElement(activeRealAudio, getRealTargetVol() * realDuckFactor, 110, false);
      if (realDuckTimer) clearTimeout(realDuckTimer);
      realDuckTimer = setTimeout(() => {
        realDuckFactor = 1.0;
        if (activeRealAudio && !activeRealAudio.paused) {
          fadeAudioElement(activeRealAudio, getRealTargetVol(), 360, false);
        }
      }, Math.max(180, holdMs));
    }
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
    flt.frequency.setValueAtTime(860, t);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.28, dur * 0.25));
    g.gain.setValueAtTime(vol * 0.85, t + dur * 0.72);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);

    [[1, 0.56, 'triangle'], [2, 0.24, 'sine'], [1.5, 0.12, 'sine'], [1, 0.14, 'sawtooth']].forEach(([mult, amp, type]) => {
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
    osc1.type = isCelesta ? 'sine' : 'triangle';
    osc2.type = isCelesta ? 'triangle' : 'sawtooth';
    const osc2Gain = c.createGain();
    osc2Gain.gain.value = isCelesta ? 0.3 : isHorn ? 0.22 : 0.28;
    osc1.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(isCelesta ? freq * 2 : freq, t);
    osc2.detune.value = isCelesta ? 2 : 5;

    // 真实乐手揉弦（延音 0.12s 后渐入 5.2Hz 揉弦！）
    vib.frequency.value = isHorn ? 4.6 : 5.2;
    vibGain.gain.setValueAtTime(0, t);
    vibGain.gain.linearRampToValueAtTime(isCelesta ? 0 : freq * 0.007, t + Math.min(0.28, dur * 0.45));
    vib.connect(vibGain);
    vibGain.connect(osc1.frequency);
    vibGain.connect(osc2.frequency);

    flt.type = 'lowpass';
    const peakCut = isHorn ? 1150 : isCelesta ? 3400 : 1850;
    flt.Q.value = isHorn ? 1.4 : 1.0;
    flt.frequency.setValueAtTime(peakCut * 0.45, t);
    flt.frequency.linearRampToValueAtTime(peakCut, t + Math.min(0.18, dur * 0.3));
    flt.frequency.exponentialRampToValueAtTime(peakCut * 0.55, t + dur);

    const atk = isCelesta ? 0.008 : Math.min(0.14, dur * 0.25);
    g.gain.setValueAtTime(0.0008, t);
    g.gain.linearRampToValueAtTime(vol, t + atk);
    g.gain.setValueAtTime(vol * (isCelesta ? 0.35 : 0.8), t + dur * 0.62);
    g.gain.exponentialRampToValueAtTime(0.0006, t + dur);

    osc1.connect(flt);
    osc2.connect(osc2Gain);
    osc2Gain.connect(flt);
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
    flt.frequency.setValueAtTime(Math.min(1350, cutoff * 0.78), t);
    flt.Q.value = 0.85;

    const g = c.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.18, dur * 0.28));
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);

    [[-6, 'triangle', 0.58], [0, 'triangle', 0.52], [7, 'sawtooth', 0.24]].forEach(([det, wave, amp]) => {
      const osc = c.createOscillator();
      const og = c.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, t);
      osc.detune.value = det;
      og.gain.value = amp;
      osc.connect(og);
      og.connect(flt);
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

  function steelClang(base = 560, ratio = 2.76, depth = 520, dur = 0.34, vol = 0.16, pan = 0, delay = 0, dest = null) {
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
    g.connect(routePan(c, dest || sfxBus, pan));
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
      // 大提琴克制弗里吉亚节奏（每 2 拍呼吸，杜绝密不透风的嗡嗡杂音！）
      if (idx % 2 === 0) {
        const ost = chord[(idx / 2) % 4] * (idx % 4 === 0 ? 1 : 2);
        stringSection(ost, 0.36, 0.08 + intensity * 0.012, 950 + intensity * 260, 0, bgmBus);
      }
      // 不对称部落战鼓律动（1, 4, 7 拍强击 + 轻军鼓）
      if (idx % 8 === 0 || idx % 8 === 3 || idx % 8 === 6) {
        warTimpani(idx % 8 === 0 ? 82 : 66, 0.16 + intensity * 0.03, 0, bgmBus);
      }
      if (idx % 4 === 2 || (intensity >= 2 && idx % 4 === 3)) {
        percHit(idx % 4 === 2 ? 'snare' : 'cym', idx % 4 === 2 ? 0.065 : 0.03, 0, (idx % 2 ? -0.2 : 0.2), bgmBus);
      }
      if (idx % 8 === 0) {
        pipeOrgan(chord[0], 1.7, 0.085, 0, bgmBus);
        if (intensity >= 3) zimmerBraaam(chord[0], 0.85, 0.11, 0, bgmBus);
      }
      const mel = MEL_SWARM[idx];
      if (mel) soloLead(mel, 0.56, 0.09 + intensity * 0.012, idx >= 32 ? 'violin' : 'horn', 0, 0.14, bgmBus);
      return;
    }

    if (ch === 'ghost') {
      const chord = CHORD_GHOST[bar];
      if (idx % 2 === 0) {
        const note = chord[(idx / 2) % 4] * (idx % 4 === 0 ? 2 : 4);
        lutePluck(note, 0.95, 0.068, 'celesta', 0, ((idx % 4) - 1.5) * 0.28, bgmBus);
      }
      if (idx % 8 === 0) {
        gothicChoir(chord[3] * 2, 2.4, 0.085 + intensity * 0.016, 0, bgmBus);
        stringSection(chord[0], 2.2, 0.11, 520, 0, bgmBus);
      }
      if (idx % 16 === 0) steelClang(isBoss ? 440 : 587.33, 2.0, 85, 1.4, 0.038, -0.25, 0, bgmBus);
      if (intensity >= 2 && idx % 4 === 0) warTimpani(66, 0.13, 0, bgmBus);
      const mel = MEL_GHOST[idx];
      if (mel) soloLead(mel, 1.05, 0.1, 'violin', 0, 0.1, bgmBus);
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

    // 第 6 章 隐藏境《原初星庭》：神圣天界高音合唱 + 黄金管风琴弑神圣咏
    if (ch === 'sanctum') {
      const chord = CHORD_FINALE[bar];
      if (idx % 8 === 0) {
        pipeOrgan(chord[0] * 2, 2.2, 0.12, 0, bgmBus);
        gothicChoir(chord[3] * 4, 2.2, 0.12 + intensity * 0.015, 0, bgmBus);
      }
      if (idx % 2 === 0) {
        lutePluck(chord[(idx / 2) % 4] * 4, 0.72, 0.06, 'celesta', 0, ((idx % 4) - 1.5) * 0.3, bgmBus);
        warTimpani(idx % 4 === 0 ? 92 : 72, 0.17, 0, bgmBus);
      }
      if (idx % 4 === 2) percHit('cym', 0.04, 0, 0.2, bgmBus);
      const mel = MEL_FINALE[idx];
      if (mel) soloLead(mel * 1.5, 0.72, 0.1, 'violin', 0, 0.1, bgmBus);
      return;
    }

    // 第 5 章 终局：《末日经》与《英雄主题》史诗全编交响
    const chord = CHORD_FINALE[bar];
    if (idx % 8 === 0) {
      pipeOrgan(chord[0], 2.0, 0.12, 0, bgmBus);
      gothicChoir(chord[3] * 2, 2.0, 0.11 + intensity * 0.015, 0, bgmBus);
      if (intensity >= 2) zimmerBraaam(chord[0], 0.9, 0.13, 0, bgmBus);
    }
    if (idx % 2 === 0) {
      stringSection(chord[(idx / 2) % 4] * 2, 0.36, 0.085, 1350, 0, bgmBus);
      warTimpani(idx % 4 === 0 ? 84 : 66, 0.18, 0, bgmBus);
    }
    if (idx % 4 === 2 || (intensity >= 2 && idx % 4 === 3)) {
      percHit(idx % 4 === 2 ? 'snare' : 'cym', idx % 4 === 2 ? 0.075 : 0.035, 0, 0.15, bgmBus);
    }
    const mel = MEL_FINALE[idx];
    if (mel) soloLead(mel, 0.68, 0.11, idx >= 32 ? 'violin' : 'horn', 0, 0, bgmBus);
  }

  function getTempoMs() {
    if (scene.mode === 'menu') return 320;
    const isBoss = scene.mode === 'boss';
    if (scene.chapter === 'blood') return isBoss ? 255 : 285; // 华尔兹 3/4 优雅拍速
    if (scene.chapter === 'ghost') return isBoss ? 275 : 315;
    if (scene.chapter === 'abyss') return Math.max(210, (isBoss ? 265 : 295) - (scene.erosion || 0) * 3.5);
    if (scene.chapter === 'sanctum') return isBoss ? 185 : 205;
    if (scene.chapter === 'finale') return isBoss ? 195 : 215;
    return isBoss ? 205 : 228; // swarm
  }

  function startSynthFallback() {
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    if (!bgmEnabled || muted) return;
    bgmTimer = setInterval(tickOrchestra, getTempoMs());
  }

  function startBGM() {
    if (!bgmEnabled || muted) {
      stopBGM();
      return;
    }
    if (!userActivatedAudio) return; // 等用户首次点击屏幕后再拉取 MP3，不与首屏封面抢带宽！
    const url = getDesiredTrackUrl();
    if (url && !missingTrackUrls.has(url)) {
      // 同曲目已在播放或缓冲中：绝不归零音量、绝不中断，平滑维持当前连贯播放！
      if (activeRealUrl === url && activeRealAudio) {
        if (!activeRealAudio.paused && activeRealAudio.readyState >= 2) {
          if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
          fadeAudioElement(activeRealAudio, getRealTargetVol() * realDuckFactor, 320, false);
          return;
        }
        if (activeRealAudio.paused) {
          activeRealAudio.play().then(() => {
            if (activeRealAudio && activeRealUrl === url && bgmEnabled && !muted) {
              clearBufferWatchdog();
              if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
              fadeAudioElement(activeRealAudio, getRealTargetVol() * realDuckFactor, 350, false);
            }
          }).catch(() => {});
        }
        return;
      }
      let el = trackAudioCache[url];
      if (!el) {
        el = new Audio();
        el.loop = true;
        el.preload = 'auto';
        el.volume = 0;
        el.addEventListener('playing', () => {
          if (activeRealAudio === el && bgmEnabled && !muted) {
            clearBufferWatchdog();
            if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
            fadeAudioElement(el, getRealTargetVol() * realDuckFactor, 650, false);
          }
        });
        el.addEventListener('error', () => {
          clearBufferWatchdog();
          missingTrackUrls.add(url);
          if (activeRealUrl === url) {
            activeRealUrl = null;
            activeRealAudio = null;
          }
          startSynthFallback();
        });
        el.src = url;
        trackAudioCache[url] = el;
      }
      const prevEl = activeRealAudio && activeRealAudio !== el ? activeRealAudio : null;
      activeRealAudio = el;
      activeRealUrl = url;
      if (el.paused) el.volume = 0;
      clearBufferWatchdog();
      // ⏱️ 弱网防静音看门狗：若 2.8 秒内真实 MP3 仍在远程缓冲未出声，先自动响起内置交响合成器；待 MP3 缓冲就绪触发 playing 后无缝切回真交响！
      bufferWatchdog = setTimeout(() => {
        if (activeRealAudio === el && bgmEnabled && !muted && (el.paused || el.readyState < 2 || el.currentTime === 0)) {
          if (!bgmTimer) startSynthFallback();
        }
      }, 2800);

      const playPromise = el.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise.then(() => {
          if (activeRealAudio !== el || !bgmEnabled || muted) {
            try { el.pause(); } catch {}
            return;
          }
          clearBufferWatchdog();
          if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
          if (prevEl) fadeAudioElement(prevEl, 0, 750, true);
          fadeAudioElement(el, getRealTargetVol() * realDuckFactor, 750, false);
        }).catch(() => {
          // 浏览器策略拦截自动播放时：保持轨道引用，等待下一次真实点击（click/touchend）立刻唤醒！
          if (activeRealAudio === el && !el.paused) return;
          if (!missingTrackUrls.has(url) && !bgmTimer && ctx && ctx.state === 'running') {
            startSynthFallback();
          }
        });
      }
      return;
    }
    clearBufferWatchdog();
    if (activeRealAudio) {
      fadeAudioElement(activeRealAudio, 0, 600, true);
      activeRealAudio = null;
      activeRealUrl = null;
    }
    startSynthFallback();
  }

  function stopBGM() {
    clearBufferWatchdog();
    if (bgmTimer) {
      clearInterval(bgmTimer);
      bgmTimer = null;
    }
    if (realDuckTimer) {
      clearTimeout(realDuckTimer);
      realDuckTimer = null;
    }
    realDuckFactor = 1.0;
    Object.values(trackAudioCache).forEach((el) => {
      cancelElementFade(el);
      try {
        el.volume = 0;
        el.pause();
      } catch {}
    });
  }

  // ==================== 对外接口（100% 兼容原有调用 + 支持真 MP3 混合交响与动态强度） ====================
  return {
    unlock() {
      userActivatedAudio = true;
      const c = ensure();
      if (!bgmEnabled || muted) return;
      const desired = getDesiredTrackUrl();
      if (activeRealAudio && activeRealUrl === desired) {
        if (activeRealAudio.paused) {
          activeRealAudio.play().then(() => {
            if (activeRealAudio && activeRealUrl === desired && bgmEnabled && !muted) {
              clearBufferWatchdog();
              if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
              fadeAudioElement(activeRealAudio, getRealTargetVol() * realDuckFactor, 380, false);
            }
          }).catch(() => {});
        } else if (activeRealAudio.volume < 0.05) {
          fadeAudioElement(activeRealAudio, getRealTargetVol() * realDuckFactor, 350, false);
        }
        return;
      }
      if (c || desired) {
        startBGM();
      }
    },
    isMuted: () => muted,
    isBgmOn: () => bgmEnabled,
    toggleMute() {
      muted = !muted;
      ensure();
      if (masterBus && ctx) masterBus.gain.setValueAtTime(muted ? 0 : 0.92, ctx.currentTime);
      if (muted) stopBGM();
      else if (bgmEnabled) startBGM();
      return muted;
    },
    toggleBgm() {
      bgmEnabled = !bgmEnabled;
      ensure();
      if (bgmVolGain && ctx) bgmVolGain.gain.setValueAtTime(bgmEnabled ? 0.28 : 0.0001, ctx.currentTime);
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
    setIntensity(level, erosion) {
      const nextLv = Math.max(1, Math.min(3, level || 1));
      const nextEr = erosion !== undefined ? erosion : scene.erosion;
      const tempoShift = scene.chapter === 'abyss' && Math.abs(nextEr - scene.erosion) >= 3;
      scene.intensity = nextLv;
      scene.erosion = nextEr;
      if (tempoShift && bgmTimer) startBGM();
    },

    // ---- v26.7 电影级音画卡点音效（meteor 陨星冲击 / eyes 暗影皇睁眼闷雷 / bell 大教堂古钟，纯柔波不刺耳不打断交响！） ----
    cinemaImpact(kind) {
      const c = ensure();
      if (!c || muted) return;
      const t = c.currentTime;
      if (kind === 'meteor') {
        // 深沉次声波冲击（纯正弦 92Hz -> 28Hz）
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(92, t);
        osc.frequency.exponentialRampToValueAtTime(28, t + 1.35);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.22, t + 0.04);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 1.45);
        osc.connect(g);
        g.connect(sfxBus);
        osc.start(t);
        osc.stop(t + 1.5);
      } else if (kind === 'eyes') {
        // 绯红闪电金属低鸣（双正弦微失谐 110Hz + 111.8Hz）
        [110, 111.8, 220].forEach((f, i) => {
          const osc = c.createOscillator();
          const g = c.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(i === 2 ? 0.05 : 0.11, t + 0.06);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
          osc.connect(g);
          g.connect(sfxBus);
          osc.start(t);
          osc.stop(t + 1.65);
        });
      } else if (kind === 'bell') {
        // 庄严大教堂古钟独鸣（D3 + A3 + D4 纯泛音衰减）
        [[146.83, 0.12, 2.8], [220.0, 0.06, 2.2], [293.66, 0.045, 1.9], [440.0, 0.02, 1.4]].forEach(([f, amp, dur]) => {
          const osc = c.createOscillator();
          const g = c.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.0001, t);
          g.gain.linearRampToValueAtTime(amp, t + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          osc.connect(g);
          g.connect(sfxBus);
          osc.start(t);
          osc.stop(t + dur + 0.05);
        });
      }
    },

    // ---- 电影级开场柔波转场音效（纯正弦低频呼吸 + 远景大教堂泛音，温润不刺耳且绝不打断交响 BGM！） ----
    cinemaTransition(sceneIdx = 0) {
      const c = ensure();
      if (!c || muted) return;
      const t = c.currentTime;
      const notes = [146.83, 130.81, 110.0, 164.81, 196.0]; // D3, C3, A2, E3, G3
      const base = notes[sceneIdx % notes.length];

      // 1. 极温和的电影级低频心跳脉冲（纯正弦，无锯齿毛刺）
      const sub = c.createOscillator();
      const subG = c.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(base * 0.5, t);
      sub.frequency.exponentialRampToValueAtTime(base * 0.36, t + 1.1);
      subG.gain.setValueAtTime(0.0001, t);
      subG.gain.linearRampToValueAtTime(0.085, t + 0.14);
      subG.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);
      sub.connect(subG);
      subG.connect(sfxBus);
      sub.start(t);
      sub.stop(t + 1.3);

      // 2. 远景教堂钟声泛音（纯正弦五度叠音，空灵轻柔）
      [base * 2, base * 3].forEach((freq, i) => {
        const bell = c.createOscillator();
        const bg = c.createGain();
        bell.type = 'sine';
        bell.frequency.setValueAtTime(freq, t + i * 0.06);
        bg.gain.setValueAtTime(0.0001, t + i * 0.06);
        bg.gain.linearRampToValueAtTime(i === 0 ? 0.042 : 0.022, t + i * 0.06 + 0.08);
        bg.gain.exponentialRampToValueAtTime(0.0001, t + 1.9);
        bell.connect(bg);
        bg.connect(sfxBus);
        bell.start(t + i * 0.06);
        bell.stop(t + 1.95);
      });
    },

    // ---- 电影级战斗与事件音效（全部自带侧链闪避 duckBGM，音乐与打击永不打架！） ----
    click: () => steelClang(920, 1.5, 90, 0.06, 0.06, 0),
    chapterSting(chapterKey) {
      duckBGM(1200, 0.22);
      const root = chapterKey === 'abyss' ? 55 : chapterKey === 'blood' ? 65.41 : 73.42;
      zimmerBraaam(root, 1.3, 0.24, 0);
      gothicChoir(root * 4, 1.5, 0.13, 0.14, sfxBus);
      steelClang(root * 8, 2.0, 100, 1.1, 0.07, 0, 0.08);
    },
    breakShatter() {
      duckBGM(420, 0.26);
      subDrop(150, 28, 0.38, 0.42, 0.15);
      whooshNoise({ dur: 0.26, fStart: 5400, fEnd: 900, q: 2.5, vol: 0.26, pan: 0.15 });
      [1174, 1568, 2093].forEach((f, i) => steelClang(f, 2.31, 520, 0.3, 0.12, (i - 1) * 0.25, i * 0.035));
      zimmerBraaam(146.83, 0.48, 0.18, 0.04);
    },
    parryClang() {
      duckBGM(320, 0.3);
      steelClang(1046, 2.12, 580, 0.36, 0.2, -0.2);
      steelClang(1568, 1.65, 280, 0.28, 0.14, -0.1, 0.03);
      subDrop(110, 44, 0.18, 0.24, -0.2);
    },
    soulReady() {
      duckBGM(360, 0.36);
      [587.33, 880, 1174.66].forEach((f, i) => {
        steelClang(f, 1.8, 140, 0.46, 0.11, (i - 1) * 0.2, i * 0.055);
      });
      gothicChoir(587.33, 0.65, 0.1, 0.04, sfxBus);
    },
    overchargeCast() {
      duckBGM(620, 0.22);
      subDrop(180, 24, 0.5, 0.48, 0);
      zimmerBraaam(73.42, 0.85, 0.26, 0);
      gothicChoir(440, 0.95, 0.14, 0.05, sfxBus);
      whooshNoise({ dur: 0.38, fStart: 5000, fEnd: 240, q: 1.5, vol: 0.3, pan: 0 });
      [880, 1174.66, 1760].forEach((f, i) => steelClang(f, 2.05, 420, 0.4, 0.12, (i - 1) * 0.25, i * 0.04));
    },
    slash() {
      duckBGM(200, 0.4);
      whooshNoise({ dur: 0.18, fStart: 4200, fEnd: 460, q: 1.7, vol: 0.24, pan: -0.2 });
      steelClang(740, 2.74, 480, 0.22, 0.14, 0.15, 0.02);
      subDrop(120, 40, 0.16, 0.2, 0.15, 0.03);
    },
    heavyHit() {
      duckBGM(300, 0.3);
      subDrop(145, 26, 0.36, 0.42, 0.1);
      whooshNoise({ dur: 0.28, fStart: 1600, fEnd: 140, q: 1.0, vol: 0.28, pan: 0.1 });
      steelClang(240, 2.91, 580, 0.36, 0.17, 0.2, 0.02);
      zimmerBraaam(73.42, 0.4, 0.14, 0.02);
    },
    pierce() {
      duckBGM(180, 0.42);
      whooshNoise({ dur: 0.13, fStart: 6200, fEnd: 1300, q: 3.2, vol: 0.22, pan: 0.1 });
      steelClang(1240, 2.18, 620, 0.2, 0.14, 0.22);
      subDrop(155, 52, 0.13, 0.18, 0.2);
    },
    magic() {
      duckBGM(340, 0.34);
      whooshNoise({ dur: 0.36, fStart: 520, fEnd: 4000, q: 2.2, vol: 0.16, pan: 0 });
      [440, 554.37, 659.25, 880, 1108.73].forEach((f, i) => {
        stringSection(f, 0.4, 0.08, 2200, i * 0.045, sfxBus);
        steelClang(f * 2, 1.5, 110, 0.22, 0.045, (i - 2) * 0.25, i * 0.045);
      });
    },
    shield() {
      duckBGM(280, 0.36);
      steelClang(360, 2.41, 440, 0.38, 0.2, -0.25);
      steelClang(780, 1.82, 220, 0.28, 0.12, -0.25, 0.03);
      subDrop(100, 38, 0.2, 0.24, -0.25);
    },
    heal() {
      duckBGM(420, 0.36);
      gothicChoir(523.25, 0.65, 0.11, 0, sfxBus);
      gothicChoir(659.25, 0.7, 0.1, 0.08, sfxBus);
      gothicChoir(783.99, 0.8, 0.1, 0.16, sfxBus);
    },
    horn() {
      duckBGM(560, 0.28);
      zimmerBraaam(146.83, 0.48, 0.18, 0);
      zimmerBraaam(220.0, 0.72, 0.19, 0.16);
      warTimpani(92, 0.26, 0.16, sfxBus);
    },
    hurt() {
      duckBGM(220, 0.38);
      subDrop(115, 32, 0.22, 0.32, -0.35);
      whooshNoise({ dur: 0.16, fStart: 900, fEnd: 160, q: 1.4, vol: 0.22, pan: -0.35 });
    },
    coin() {
      steelClang(1396, 1.5, 140, 0.16, 0.1, 0);
      steelClang(1760, 1.5, 160, 0.24, 0.1, 0.1, 0.065);
    },
    hatch() {
      duckBGM(220, 0.42);
      whooshNoise({ dur: 0.22, fStart: 2100, fEnd: 320, q: 3.4, vol: 0.2, pan: 0.35 });
      subDrop(175, 58, 0.2, 0.2, 0.35);
    },
    revive() {
      duckBGM(500, 0.3);
      whooshNoise({ dur: 0.42, fStart: 280, fEnd: 2900, q: 2.2, vol: 0.18, pan: 0.35 });
      gothicChoir(293.66, 0.75, 0.12, 0, sfxBus);
      gothicChoir(440.0, 0.85, 0.11, 0.12, sfxBus);
    },
    abyss() {
      duckBGM(560, 0.25);
      zimmerBraaam(55.0, 0.78, 0.22, 0);
      zimmerBraaam(58.27, 0.78, 0.18, 0.04);
      subDrop(78, 22, 0.56, 0.38, 0.2);
    },
    blood() {
      duckBGM(280, 0.36);
      whooshNoise({ dur: 0.3, fStart: 1350, fEnd: 240, q: 2.8, vol: 0.2, pan: 0.2 });
      stringSection(233.08, 0.36, 0.12, 920, 0, sfxBus);
      stringSection(349.23, 0.4, 0.1, 1450, 0.09, sfxBus);
    },
    loot() {
      duckBGM(260, 0.44);
      [587.33, 880, 1174.66].forEach((f, i) => steelClang(f, 1.5, 130, 0.26, 0.1, (i - 1) * 0.2, i * 0.075));
    },
    artifact() {
      duckBGM(920, 0.2);
      zimmerBraaam(73.42, 1.05, 0.26, 0);
      gothicChoir(587.33, 1.15, 0.13, 0.12, sfxBus);
      [440, 554.37, 659.25, 880, 1108.73, 1318.5].forEach((f, i) =>
        steelClang(f, 1.5, 150, 0.4, 0.08, (i - 2.5) * 0.22, i * 0.08)
      );
    },
    victory() {
      duckBGM(1250, 0.18);
      warTimpani(98, 0.28, 0, sfxBus);
      [293.66, 369.99, 440, 587.33].forEach((f, i) => {
        soloLead(f, 0.78, 0.12, 'horn', i * 0.095, 0, sfxBus);
        if (i === 3) gothicChoir(f, 1.05, 0.14, i * 0.095, sfxBus);
      });
    },
    ascend() {
      duckBGM(950, 0.22);
      zimmerBraaam(73.42, 0.85, 0.22, 0);
      gothicChoir(293.66, 1.15, 0.12, 0.08, sfxBus);
      gothicChoir(440.0, 1.15, 0.12, 0.18, sfxBus);
      gothicChoir(587.33, 1.25, 0.13, 0.3, sfxBus);
    },
    defeat() {
      duckBGM(1350, 0.18);
      zimmerBraaam(73.42, 1.1, 0.24, 0);
      [293.66, 261.63, 233.08, 196].forEach((f, i) => soloLead(f, 0.65, 0.12, 'violin', i * 0.18, 0, sfxBus));
    },
    bossRoar() {
      duckBGM(860, 0.2);
      zimmerBraaam(58.27, 1.15, 0.3, 0);
      subDrop(95, 24, 0.68, 0.42, 0.25);
      whooshNoise({ dur: 0.52, fStart: 680, fEnd: 95, q: 1.5, vol: 0.26, pan: 0.25 });
    },
  };
})();

// 📱 全端持久音频激活（click/touchend/keydown + iOS/微信切后台自动唤醒，彻底根治刷新后打几关都无声！）
(function bindAudioResumeLifecycle() {
  const wake = () => {
    if (document.visibilityState && document.visibilityState !== 'visible') return;
    if (window.Hakimi && window.Hakimi.Audio && !window.Hakimi.Audio.isMuted() && window.Hakimi.Audio.isBgmOn()) {
      try {
        window.Hakimi.Audio.unlock();
      } catch {}
    }
  };
  document.addEventListener('visibilitychange', wake);
  window.addEventListener('pageshow', wake);
  window.addEventListener('focus', wake);
  window.addEventListener('click', wake, { passive: true });
  window.addEventListener('touchend', wake, { passive: true });
  window.addEventListener('keydown', wake, { passive: true });
})();
