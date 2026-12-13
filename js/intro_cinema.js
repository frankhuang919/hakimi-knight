// 哈基米骑士 v15.0 封神版 - 5幕 38秒 3A 电影级史诗片头引擎（100% 高精3A油画原画 + 交叉叠化 + 胶片颗粒 + 自主控速）
window.Hakimi = window.Hakimi || {};

window.Hakimi.IntroCinema = (function () {
  let rafId = null;
  let running = false;
  let paused = false;
  let elapsed = 0;
  let lastTs = 0;
  let onCompleteCb = null;
  let currentSceneIdx = -1;
  let grainCanvas = null;

  const SCENES = [
    {
      dur: 7.4,
      layout: 'center',
      kicker: 'ACT I · 日蚀与沦陷 · 三百年前',
      title: '永 恒 日 蚀 与 四 境 沦 陷',
      lines: [
        '三百年前，陨星「原初星核」坠落帝国大圣堂，白昼凝固为永恒日蚀。',
        '虫巢、亡魂、深渊、血月四股灾厄涌出，接连攻占了通往圣堂的四座外围古桥。',
      ],
      quote: '',
    },
    {
      dur: 7.8,
      layout: 'center',
      kicker: 'ACT II · 十脉圣甲 · 远征败退',
      title: '十 脉 星 核 圣 甲 与 封 印',
      lines: [
        '为夺回被占领的四境，人类以陨星碎片铸出十脉无血肉的铁甲——「哈基米骑士」。',
        '首批六支主力团踏桥远征、尽数战死；圣堂高层恐慌避世，借日蚀之力将剩余四脉禁忌圣甲锁入封印。',
      ],
      quote: '',
    },
    {
      dur: 7.8,
      layout: 'lower',
      kicker: 'ACT III · 王座孤王 · 日蚀之源',
      title: '第 五 桥 尽 头 的 暗 影 皇',
      lines: [
        '穿过四境，第五座黑曜石神桥尽头，盘踞着令日蚀永不散去的「哈基米暗影皇」。',
        '无人知晓他黑盔眼缝中为何燃着与骑士同源的金火，只知不斩碎王座，永夜便永无尽头。',
      ],
      quote: '—— 暗影皇低语：“三百年了……又一具铁壳，敢走上这五座断桥吗？”',
    },
    {
      dur: 7.6,
      layout: 'lower',
      kicker: 'ACT IV · 星火重燃 · 备甲苏醒',
      title: '六 脉 备 甲 与 禁 忌 密 印',
      lines: [
        '今夜日蚀暴走，先辈遗落的最后一缕星火，隔空点亮了祭坛中尘封的六具备用圣甲。',
        '踏破四境、斩碎终焉王座，不仅能终结永夜，更能震碎日蚀封印，唤醒四支禁忌血脉！',
      ],
      quote: '',
    },
    {
      dur: 5.8,
      layout: 'center',
      isFinaleCard: true,
      kicker: 'ACT V · 破晓远征 · 踏入圣殿',
      title: '哈  基  米  骑  士',
      lines: [
        '去祭坛择定你的星核，踏上第一座古桥。',
      ],
      quote: 'DARK MEDIEVAL TURN-BASED EXPEDITION',
    },
  ];

  const SCENE_STARTS = [];
  let TOTAL_DUR = 0;
  SCENES.forEach((sc) => {
    SCENE_STARTS.push(TOTAL_DUR);
    TOTAL_DUR += sc.dur;
  });

  // v26.2 按幕序优先级队列加载 + 标题页空闲静默预取（彻底解决序幕放完图还没出！）
  const imgPaths = {
    title: 'assets/bg_title.webp',
    swarm: 'assets/bg_swarm.webp',
    ghost: 'assets/bg_ghost.webp',
    abyss: 'assets/bg_abyss.webp',
    blood: 'assets/bg_blood.webp',
    boss: 'assets/boss_final_emperor.webp',
    altar: 'assets/bg_altar.webp',
    heavy: 'assets/hero_heavy.webp',
    magic: 'assets/hero_magic.webp',
    commander: 'assets/hero_commander.webp',
    shield: 'assets/hero_shield.webp',
    spear: 'assets/hero_spear.webp',
    paladin: 'assets/hero_paladin.webp',
  };
  const PRIORITY_ORDER = ['title', 'swarm', 'ghost', 'abyss', 'blood', 'boss', 'altar', 'heavy', 'magic', 'commander', 'shield', 'spear', 'paladin'];
  const imgs = {};
  const loadedKeys = new Set();
  let queueStarted = false;

  function loadKey(k) {
    return new Promise((resolve) => {
      if (loadedKeys.has(k) || !imgPaths[k]) { resolve(); return; }
      loadedKeys.add(k);
      const im = new Image();
      im.decoding = 'async';
      im.onload = () => resolve();
      im.onerror = () => resolve();
      im.src = imgPaths[k];
      imgs[k] = im;
    });
  }

  // 严格按幕次 2 路并发顺序加载：确保第 1~3 幕大图绝对优先于第 4~5 幕 6 张职业立绘！
  function ensureIntroImages() {
    if (queueStarted) return;
    queueStarted = true;
    const queue = PRIORITY_ORDER.slice();
    const worker = async () => {
      while (queue.length > 0) {
        const k = queue.shift();
        await loadKey(k);
      }
    };
    worker();
    worker();
  }

  // 标题页首屏画完 3.5 秒后，利用空闲带宽悄悄预热前 4 幕核心图，既不抢首屏带宽又保证进序幕秒出图！
  setTimeout(() => {
    if (queueStarted) return;
    const idleRun = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
    idleRun(() => {
      ensureIntroImages();
    });
  }, 3500);

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function easeInOutSine(x) {
    return -(Math.cos(Math.PI * clamp(x, 0, 1)) - 1) / 2;
  }

  // 35mm 胶片柔和颗粒纹理（离线缓存，零性能负担，瞬间提升电影高级感！）
  function getFilmGrain() {
    if (grainCanvas) return grainCanvas;
    grainCanvas = document.createElement('canvas');
    grainCanvas.width = 160;
    grainCanvas.height = 160;
    const gctx = grainCanvas.getContext('2d');
    const idata = gctx.createImageData(160, 160);
    const d = idata.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() > 0.5 ? 255 : 0;
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = Math.floor(Math.random() * 11);
    }
    gctx.putImageData(idata, 0, 0);
    return grainCanvas;
  }

  // 高精原画 Cover 填充 + Ken Burns 慢推与轻移镜头
  function drawCoverKenBurns(ctx, img, w, h, zoom, panX, panY, alpha) {
    if (!img || !img.complete || img.naturalWidth <= 0) return;
    ctx.save();
    if (alpha !== undefined) ctx.globalAlpha = clamp(alpha, 0, 1);
    const ir = img.naturalWidth / img.naturalHeight;
    const cr = w / h;
    let dw = w * zoom;
    let dh = h * zoom;
    if (cr > ir) dh = dw / ir;
    else dw = dh * ir;
    const dx = (w - dw) / 2 + (panX || 0);
    const dy = (h - dh) / 2 + (panY || 0);
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  }

  function drawDriftingEmbers(ctx, w, h, t, colorRGB, count, dirY) {
    ctx.save();
    for (let i = 0; i < count; i++) {
      const px = ((i * 83 + Math.sin(t * 0.55 + i * 1.4) * 32 + t * (i % 2 ? 11 : -8) + w * 3) % w);
      const rawY = (i * 59 + t * (18 + (i % 4) * 8)) % (h + 40);
      const py = dirY < 0 ? h - rawY : rawY - 20;
      const a = 0.18 + 0.48 * Math.abs(Math.sin(t * 1.6 + i));
      const r = 1.1 + (i % 3) * 0.85;
      ctx.fillStyle = `rgba(${colorRGB},${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCinemaVignetteAndGrain(ctx, w, h, t) {
    // 电影深暗角与底部字幕阅读暗垫
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.44, Math.min(w, h) * 0.24, w * 0.5, h * 0.48, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(6,4,12,0.04)');
    vig.addColorStop(0.68, 'rgba(5,3,10,0.44)');
    vig.addColorStop(1, 'rgba(3,1,7,0.88)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    // 底部柔和电影渐变承托大段文学旁白（清晰易读，不抢画！）
    const bot = ctx.createLinearGradient(0, h * 0.52, 0, h);
    bot.addColorStop(0, 'rgba(4,2,8,0)');
    bot.addColorStop(0.55, 'rgba(4,2,8,0.68)');
    bot.addColorStop(1, 'rgba(4,2,8,0.96)');
    ctx.fillStyle = bot;
    ctx.fillRect(0, h * 0.52, w, h * 0.48);

    // 35mm 胶片呼吸微颗粒
    const g = getFilmGrain();
    ctx.save();
    ctx.globalAlpha = 0.45;
    const ox = -Math.floor((t * 180) % 160);
    const oy = -Math.floor((t * 110) % 160);
    for (let x = ox; x < w; x += 160) {
      for (let y = oy; y < h; y += 160) {
        ctx.drawImage(g, x, y);
      }
    }
    ctx.restore();
  }

  // ---- ACT I：星陨圣殿 · 慢推日蚀大教堂 + 柔和金色体积圣光 ----
  function renderScene1(ctx, w, h, lt, dur) {
    const p = clamp(lt / dur, 0, 1);
    const zoom = 1.03 + easeInOutSine(p) * 0.13;
    drawCoverKenBurns(ctx, imgs.title, w, h, zoom, 0, -p * 18, 1);

    // 玫瑰花窗处柔和金红呼吸圣光
    const cx = w * 0.5;
    const cy = h * 0.28;
    const pulse = 0.78 + 0.22 * Math.sin(lt * 1.5);
    const glow = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.min(w, h) * 0.42);
    glow.addColorStop(0, `rgba(255,214,120,${(0.28 * pulse).toFixed(3)})`);
    glow.addColorStop(0.5, `rgba(210,70,80,${(0.12 * pulse).toFixed(3)})`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    drawDriftingEmbers(ctx, w, h, lt, '255,216,125', 38, -1);
  }

  // ---- ACT II：四境灾厄 · 4张真实3A战场原画电影级交叉叠化蒙太奇 ----
  function renderScene2(ctx, w, h, lt, dur) {
    const keys = ['swarm', 'ghost', 'abyss', 'blood'];
    const tints = ['158,240,26', '114,239,221', '199,125,255', '255,77,109'];
    const labels = ['腐巢前线 · 虫卵潮汐', '迷雾坟场 · 五死亡魂', '裂隙回廊 · 侵蚀深渊', '血月魔殿 · 猩红魔宴'];
    const seg = dur / keys.length;
    const raw = lt / seg;
    const idx = Math.min(keys.length - 1, Math.floor(raw));
    const localP = raw - idx;

    // 当前主场景缓慢横向摇镜
    drawCoverKenBurns(ctx, imgs[keys[idx]], w, h, 1.06 + localP * 0.06, (idx % 2 === 0 ? -1 : 1) * (localP - 0.5) * 36, 0, 1);

    // 末段 35% 与下一章原画做电影交叉叠化（Cross-Dissolve）
    if (idx < keys.length - 1 && localP > 0.65) {
      const blend = easeInOutSine((localP - 0.65) / 0.35);
      drawCoverKenBurns(ctx, imgs[keys[idx + 1]], w, h, 1.05 + blend * 0.03, 0, 0, blend);
    }

    drawDriftingEmbers(ctx, w, h, lt, tints[idx], 34, idx === 1 ? 1 : -1);

    // 左上低调电影地名注记（增强纪实史诗感）
    ctx.save();
    ctx.font = '700 13px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = 'rgba(255,232,170,0.86)';
    ctx.shadowColor = '#000';
    ctx.shadowBlur = 8;
    ctx.fillText(`✦ ${labels[idx]}`, 30, h * 0.16);
    ctx.restore();
  }

  // ---- ACT III：孤王负罪 · 暗影皇3A原画深沉慢推 + 古金星象符文环（彻底告别廉价虚线！） ----
  function renderScene3(ctx, w, h, lt, dur) {
    const p = clamp(lt / dur, 0, 1);
    // 暗沉猩红虚空底幕
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.4, 20, w * 0.5, h * 0.44, Math.max(w, h) * 0.72);
    bg.addColorStop(0, '#2a0718');
    bg.addColorStop(0.55, '#100310');
    bg.addColorStop(1, '#040106');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 暗影皇原画以柔和羽化蒙版大画幅居中慢推（无生硬边框、无虚线！）
    const boss = imgs.boss;
    const cx = w * 0.5;
    const cy = h * 0.4;
    const size = Math.min(w * 0.72, h * 0.74) * (0.94 + easeInOutSine(p) * 0.14);

    // 背后微弱旋转的古老星象圣环（极克制、高雅）
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(lt * 0.14);
    ctx.strokeStyle = 'rgba(255, 198, 92, 0.22)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.54, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-lt * 0.24);
    ctx.strokeStyle = 'rgba(255, 60, 105, 0.26)';
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.48, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    if (boss && boss.complete && boss.naturalWidth > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(lt / 1.1, 0, 1);
      ctx.drawImage(boss, cx - size / 2, cy - size / 2, size, size);
      // 四周柔黑羽化，让暗影皇原画与深邃银幕浑然一体！
      const mask = ctx.createRadialGradient(cx, cy, size * 0.24, cx, cy, size * 0.52);
      mask.addColorStop(0, 'rgba(6,2,10,0)');
      mask.addColorStop(0.75, 'rgba(6,2,10,0.42)');
      mask.addColorStop(1, 'rgba(6,2,10,0.98)');
      ctx.fillStyle = mask;
      ctx.fillRect(cx - size / 2 - 2, cy - size / 2 - 2, size + 4, size + 4);
      ctx.restore();
    }

    drawDriftingEmbers(ctx, w, h, lt, '255,95,120', 44, -1);
  }

  // ---- ACT IV：六大星核苏醒 · 圣殿祭坛 + 6 张 Gemini 3A 骑士立绘逐一点亮画廊 ----
  function renderScene4(ctx, w, h, lt, dur) {
    const p = clamp(lt / dur, 0, 1);
    drawCoverKenBurns(ctx, imgs.altar, w, h, 1.04 + p * 0.08, (p - 0.5) * 28, 0, 0.82);

    const roster = [
      { key: 'heavy', name: '重骑士', col: '#ffae42' },
      { key: 'magic', name: '魔法骑士', col: '#72efdd' },
      { key: 'commander', name: '指挥官', col: '#ffd166' },
      { key: 'shield', name: '盾卫', col: '#95d5b2' },
      { key: 'spear', name: '长矛骑士', col: '#90e0ef' },
      { key: 'paladin', name: '圣骑士', col: '#fff3b0' },
    ];

    const isNarrow = w < 640;
    const cols = isNarrow ? 3 : 6;
    const cardW = isNarrow ? Math.min(98, (w - 56) / 3) : Math.min(138, (w - 140) / 6);
    const gap = isNarrow ? 12 : 18;

    roster.forEach((hero, i) => {
      const revealAt = 0.45 + i * 0.65;
      const alpha = easeInOutSine(clamp((lt - revealAt) / 0.85, 0, 1));
      if (alpha <= 0.01) return;

      const row = isNarrow ? Math.floor(i / 3) : 0;
      const col = i % cols;
      const totalRowW = cols * cardW + (cols - 1) * gap;
      const startX = (w - totalRowW) / 2;
      const cx = startX + col * (cardW + gap) + cardW / 2;
      const archOffset = isNarrow ? 0 : Math.abs(i - 2.5) * 14;
      const cy = isNarrow
        ? h * 0.28 + row * (cardW + 26)
        : h * 0.39 + archOffset - (1 - alpha) * 18;
      const r = cardW * 0.47;

      // 圣光垂落光束
      ctx.save();
      ctx.globalAlpha = alpha * 0.32;
      const beam = ctx.createLinearGradient(cx, 0, cx, cy + r);
      beam.addColorStop(0, 'rgba(255,224,130,0)');
      beam.addColorStop(0.7, hero.col);
      beam.addColorStop(1, 'rgba(255,224,130,0)');
      ctx.fillStyle = beam;
      ctx.fillRect(cx - r * 0.65, 0, r * 1.3, cy + r);
      ctx.restore();

      // 圆形精裱 Gemini 3A 骑士立绘
      ctx.save();
      ctx.globalAlpha = alpha;
      const im = imgs[hero.key];
      if (im && im.complete && im.naturalWidth > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(im, cx - r * 1.04, cy - r * 1.04, r * 2.08, r * 2.08);
        ctx.restore();
      }
      ctx.strokeStyle = hero.col;
      ctx.shadowColor = hero.col;
      ctx.shadowBlur = 16;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.shadowBlur = 6;
      ctx.shadowColor = '#000';
      ctx.fillStyle = '#fff5d6';
      ctx.font = `800 ${isNarrow ? 11 : 12.5}px "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(hero.name, cx, cy + r + 18);
      ctx.restore();
    });

    drawDriftingEmbers(ctx, w, h, lt, '255,225,130', 36, -1);
  }

  // ---- ACT V：圣殿祭坛缓推（片名由正中电影字卡呈现，彻底消除上下重影！） ----
  function renderScene5(ctx, w, h, lt, dur) {
    const p = clamp(lt / dur, 0, 1);
    drawCoverKenBurns(ctx, imgs.altar, w, h, 1.06 + p * 0.08, 0, -p * 12, 0.92);
    drawDriftingEmbers(ctx, w, h, lt, '255,214,120', 46, -1);
  }

  function findSceneIndex(t) {
    for (let i = SCENES.length - 1; i >= 0; i--) {
      if (t >= SCENE_STARTS[i]) return i;
    }
    return 0;
  }

  function triggerSceneSfx(sceneIdx) {
    const Audio = window.Hakimi.Audio;
    if (!Audio) return;
    if (Audio.cinemaTransition) Audio.cinemaTransition(sceneIdx || 0);
  }

  function syncSceneCaption(idx) {
    const sc = SCENES[idx];
    if (!sc) return;
    const kEl = document.getElementById('intro-kicker');
    const tEl = document.getElementById('intro-scene-title');
    const lEl = document.getElementById('intro-lines');
    const qEl = document.getElementById('intro-quote');
    const dotsEl = document.getElementById('intro-scene-dots');

    const stageEl = document.getElementById('intro-story-stage');
    if (stageEl) {
      stageEl.classList.toggle('is-center', sc.layout !== 'lower');
      stageEl.classList.toggle('is-lower', sc.layout === 'lower');
      stageEl.classList.toggle('is-finale-card', !!sc.isFinaleCard);
    }
    if (kEl) kEl.textContent = sc.kicker;
    if (tEl) tEl.textContent = sc.title;
    if (lEl) {
      lEl.innerHTML = sc.lines
        .map((line, li) => `<p class="intro-line" style="animation-delay:${(0.18 + li * 0.48).toFixed(2)}s">${line}</p>`)
        .join('');
    }
    if (qEl) {
      if (sc.quote) {
        qEl.style.display = '';
        qEl.textContent = sc.quote;
        qEl.style.animation = 'none';
        void qEl.offsetWidth;
        qEl.style.animation = '';
      } else {
        qEl.style.display = 'none';
        qEl.textContent = '';
      }
    }
    if (dotsEl) {
      dotsEl.innerHTML = SCENES.map((_, i) => `<span class="ic-dot ${i === idx ? 'on' : i < idx ? 'done' : ''}"></span>`).join('');
    }
    const prevBtn = document.getElementById('btn-intro-prev');
    const nextBtn = document.getElementById('btn-intro-next');
    if (prevBtn) prevBtn.disabled = idx <= 0;
    if (nextBtn) nextBtn.textContent = idx >= SCENES.length - 1 ? '踏入祭坛 ➔' : '下一幕 ➔';
  }

  function frame(ts) {
    if (!running) return;
    const dt = paused ? 0 : Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    elapsed += dt;

    if (elapsed >= TOTAL_DUR) {
      stop();
      return;
    }

    const idx = findSceneIndex(elapsed);
    const lt = elapsed - SCENE_STARTS[idx];
    const dur = SCENES[idx].dur;

    if (idx !== currentSceneIdx) {
      currentSceneIdx = idx;
      syncSceneCaption(idx);
      triggerSceneSfx(idx);
    }

    const barEl = document.getElementById('intro-progress-fill');
    if (barEl) barEl.style.width = `${clamp((elapsed / TOTAL_DUR) * 100, 0, 100)}%`;

    const canvas = document.getElementById('intro-anim-canvas');
    if (canvas) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(320, window.innerWidth);
      const ch = Math.max(420, window.innerHeight);
      if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
        canvas.width = cw * dpr;
        canvas.height = ch * dpr;
      }
      const ctx = canvas.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.fillStyle = '#040208';
      ctx.fillRect(0, 0, cw, ch);

      if (idx === 0) renderScene1(ctx, cw, ch, lt, dur);
      else if (idx === 1) renderScene2(ctx, cw, ch, lt, dur);
      else if (idx === 2) renderScene3(ctx, cw, ch, lt, dur);
      else if (idx === 3) renderScene4(ctx, cw, ch, lt, dur);
      else renderScene5(ctx, cw, ch, lt, dur);

      drawCinemaVignetteAndGrain(ctx, cw, ch, elapsed);

      // 丝滑电影幕间黑场淡入淡出（0.65s 呼吸转场）
      let fadeA = 0;
      if (lt < 0.65) fadeA = Math.max(fadeA, 1 - lt / 0.65);
      if (dur - lt < 0.65) fadeA = Math.max(fadeA, 1 - (dur - lt) / 0.65);
      if (fadeA > 0) {
        ctx.fillStyle = `rgba(3, 1, 7, ${clamp(fadeA, 0, 1).toFixed(3)})`;
        ctx.fillRect(0, 0, cw, ch);
      }
    }

    rafId = requestAnimationFrame(frame);
  }

  function jumpToScene(idx) {
    if (!running) return;
    if (idx < 0) idx = 0;
    if (idx >= SCENES.length) {
      stop();
      return;
    }
    elapsed = SCENE_STARTS[idx] + 0.02;
    currentSceneIdx = -1;
    lastTs = performance.now();
  }

  function togglePause() {
    if (!running) return paused;
    paused = !paused;
    lastTs = performance.now();
    const pBtn = document.getElementById('btn-intro-pause');
    if (pBtn) pBtn.textContent = paused ? '▶ 继续播放' : '⏸ 暂停阅读';
    return paused;
  }

  function play(onDone) {
    const ov = document.getElementById('intro-cinema-overlay');
    if (!ov) {
      if (onDone) onDone();
      return;
    }
    onCompleteCb = typeof onDone === 'function' ? onDone : null;
    ensureIntroImages();
    elapsed = 0;
    paused = false;
    currentSceneIdx = -1;
    running = true;
    lastTs = performance.now();
    const pBtn = document.getElementById('btn-intro-pause');
    if (pBtn) pBtn.textContent = '⏸ 暂停阅读';
    if (window.Hakimi.Audio && window.Hakimi.Audio.unlock) window.Hakimi.Audio.unlock();
    if (window.Hakimi.Audio && window.Hakimi.Audio.setScene) window.Hakimi.Audio.setScene('menu', 'swarm');
    ov.classList.remove('hidden');
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
    paused = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    const ov = document.getElementById('intro-cinema-overlay');
    if (ov) ov.classList.add('hidden');
    const cb = onCompleteCb;
    onCompleteCb = null;
    if (cb) cb();
  }

  return {
    play,
    stop,
    togglePause,
    nextScene: () => jumpToScene(currentSceneIdx + 1),
    prevScene: () => jumpToScene(currentSceneIdx - 1),
    isRunning: () => running,
  };
})();
