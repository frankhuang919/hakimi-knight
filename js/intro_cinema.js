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

  // v26.8 院线级精修：14~21字黄金断句 + 音画字精准卡点（陨星落地/闪电现身/天光劈落同步浮字）！
  const SCENES = [
    {
      dur: 6.8,
      layout: 'center',
      kicker: 'I',
      title: '',
      lines: [
        '三百年前，原初星核坠落圣堂',
        '白昼死去，永恒日蚀降临。',
      ],
      lineDelays: [0.22, 1.68], // 第2句精准卡在 1.45s 陨星砸落白光闪切后！
      quote: '',
    },
    {
      dur: 7.8,
      layout: 'center',
      kicker: 'II',
      title: '',
      lines: [
        '虫、鬼、深渊、血月，吞没通往圣堂的四座古桥。',
        '人类以星核铸甲反攻，六支主力团有去无回；',
        '圣堂高层恐慌避世，借日蚀锁死余甲、封门沉寂。',
      ],
      lineDelays: [0.25, 1.55, 2.95],
      quote: '',
    },
    {
      dur: 7.6,
      layout: 'lower',
      kicker: 'III',
      title: '',
      lines: [
        '第五座桥尽头，暗影皇盘踞在日蚀之下。',
        '他黑盔眼缝中，却燃着与骑士同源的金火。',
      ],
      lineDelays: [1.18, 2.05], // 前 0.95s 零文字纯黑幕亮金眼，闪电照出王座瞬间同步浮字！
      quote: '—— “三百年了……又一具铁壳，敢走上断桥吗？”',
      quoteDelay: 3.15,
    },
    {
      dur: 6.8,
      layout: 'lower',
      kicker: 'IV',
      title: '',
      lines: [
        '今夜日蚀暴走，先辈遗落的最后一缕星火，',
        '隔空点亮了祭坛中尘封的六具备用圣甲。',
      ],
      lineDelays: [0.85, 1.75], // 随天光劈落与光波点亮六甲同步浮现！
      quote: '',
    },
    {
      dur: 5.6,
      layout: 'center',
      isFinaleCard: true,
      kicker: 'V',
      title: '哈  基  米  骑  士',
      lines: [
        '斩碎王座，终结永夜。',
      ],
      lineDelays: [0.95],
      quote: 'ECLIPSE OF THE STAR CORE',
      quoteDelay: 1.55,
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

  let sceneCueFlags = {};
  function fireCueOnce(key, kind) {
    if (sceneCueFlags[key]) return;
    sceneCueFlags[key] = true;
    if (window.Hakimi.Audio && window.Hakimi.Audio.cinemaImpact) {
      window.Hakimi.Audio.cinemaImpact(kind);
    }
  }

  // ---- ACT I：星陨砸落大教堂 → 0.18s 白光闪切 → 血金日蚀日冕诞生！ ----
  function renderScene1(ctx, w, h, lt, dur) {
    const p = clamp(lt / dur, 0, 1);
    const impactT = 1.45;
    const shakeAmt = lt >= impactT && lt < impactT + 0.55 ? (1 - (lt - impactT) / 0.55) * 10 : 0;
    const sx = shakeAmt ? (Math.random() - 0.5) * shakeAmt : 0;
    const sy = shakeAmt ? (Math.random() - 0.5) * shakeAmt : 0;

    ctx.save();
    ctx.translate(sx, sy);
    const zoom = 1.03 + easeInOutSine(p) * 0.13;
    drawCoverKenBurns(ctx, imgs.title, w, h, zoom, 0, -p * 18, lt < impactT ? 0.65 : 1);

    const cx = w * 0.5;
    const cy = h * 0.27;

    if (lt < impactT) {
      // 炽金陨星从右上划破夜空直坠圣堂穹顶！
      const mp = easeInOutSine(clamp(lt / impactT, 0, 1));
      const mx = w * 0.86 + (cx - w * 0.86) * mp;
      const my = -30 + (cy + 30) * mp;
      const tailX = mx + (w * 0.86 - cx) * 0.24;
      const tailY = my - (cy + 30) * 0.24;
      const grad = ctx.createLinearGradient(mx, my, tailX, tailY);
      grad.addColorStop(0, 'rgba(255,250,220,0.98)');
      grad.addColorStop(0.35, 'rgba(255,180,60,0.75)');
      grad.addColorStop(1, 'rgba(255,60,30,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(mx, my);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();

      ctx.fillStyle = '#fffdf0';
      ctx.shadowColor = '#ffae42';
      ctx.shadowBlur = 28;
      ctx.beginPath();
      ctx.arc(mx, my, 8 + mp * 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      fireCueOnce('act1_meteor', 'meteor');
      // 黑月吞日 · 燃烧的血金日蚀日冕！
      const post = clamp((lt - impactT) / 1.4, 0, 1);
      const rSun = Math.min(w, h) * 0.095;
      const pulse = 0.88 + 0.12 * Math.sin(lt * 2.2);
      const corona = ctx.createRadialGradient(cx, cy, rSun * 0.72, cx, cy, rSun * 3.1);
      corona.addColorStop(0, `rgba(255,220,130,${(0.75 * post * pulse).toFixed(3)})`);
      corona.addColorStop(0.35, `rgba(230,65,70,${(0.34 * post * pulse).toFixed(3)})`);
      corona.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = corona;
      ctx.fillRect(0, 0, w, h);

      // 漆黑日蚀核 + 炽金细环
      ctx.fillStyle = `rgba(6,2,10,${(0.92 * post).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, rSun * 0.82, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(255,224,140,${(0.85 * post).toFixed(3)})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, rSun * 0.85, 0, Math.PI * 2);
      ctx.stroke();

      // 陨星砸落瞬间 0.24s 白金闪切（Flash Cut）
      if (lt < impactT + 0.26) {
        const fa = 1 - (lt - impactT) / 0.26;
        ctx.fillStyle = `rgba(255,244,214,${(fa * 0.88).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
      }
    }

    drawDriftingEmbers(ctx, w, h, lt, '255,216,125', 38, -1);
    ctx.restore();
  }

  // ---- ACT II：四境气候急切蒙太奇（砍掉景点地名牌！4 种专属气候粒子 + 电影交叉叠化） ----
  function renderScene2(ctx, w, h, lt, dur) {
    const keys = ['swarm', 'ghost', 'abyss', 'blood'];
    const tints = ['158,240,26', '114,239,221', '199,125,255', '255,77,109'];
    const seg = dur / keys.length;
    const raw = lt / seg;
    const idx = Math.min(keys.length - 1, Math.floor(raw));
    const localP = raw - idx;

    drawCoverKenBurns(ctx, imgs[keys[idx]], w, h, 1.06 + localP * 0.07, (idx % 2 === 0 ? -1 : 1) * (localP - 0.5) * 42, 0, 1);

    if (idx < keys.length - 1 && localP > 0.68) {
      const blend = easeInOutSine((localP - 0.68) / 0.32);
      drawCoverKenBurns(ctx, imgs[keys[idx + 1]], w, h, 1.05 + blend * 0.04, 0, 0, blend);
    }

    // 专属气候特效：鬼墓冷雨 / 深渊紫雷 / 血月血雨 / 虫巢孢子
    if (idx === 1 || idx === 3) {
      ctx.save();
      ctx.strokeStyle = idx === 3 ? 'rgba(255,70,95,0.28)' : 'rgba(170,220,255,0.22)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 36; i++) {
        const rx = ((i * 67 + lt * 120) % (w + 80)) - 40;
        const ry = ((i * 91 + lt * 460) % (h + 80)) - 40;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 8, ry + 26);
        ctx.stroke();
      }
      ctx.restore();
    } else if (idx === 2 && Math.sin(lt * 19) > 0.92) {
      ctx.fillStyle = 'rgba(180,100,255,0.16)';
      ctx.fillRect(0, 0, w, h);
    }

    drawDriftingEmbers(ctx, w, h, lt, tints[idx], 36, idx === 1 ? 1 : -1);
  }

  // ---- ACT III：暗影皇黑幕亮金眼 → 0.95s 绯红闪电撕裂黑幕照出王座轮廓！ ----
  function renderScene3(ctx, w, h, lt, dur) {
    const p = clamp(lt / dur, 0, 1);
    const revealT = 0.95;
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.38, 20, w * 0.5, h * 0.44, Math.max(w, h) * 0.72);
    bg.addColorStop(0, lt < revealT ? '#0c0208' : '#2a0718');
    bg.addColorStop(0.55, '#09020a');
    bg.addColorStop(1, '#030105');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    const boss = imgs.boss;
    const cx = w * 0.5;
    const cy = h * 0.38;
    const size = Math.min(w * 0.7, h * 0.72) * (0.94 + easeInOutSine(p) * 0.14);

    if (lt < revealT) {
      // 黑幕中骤然燃起两道炽金星火眼眸！
      const eyeAlpha = easeInOutSine(clamp((lt - 0.18) / 0.55, 0, 1));
      const eyeSpread = Math.min(w, h) * 0.042;
      const eyeY = cy - size * 0.06;
      ctx.save();
      ctx.globalAlpha = eyeAlpha;
      ctx.fillStyle = '#ffd166';
      ctx.shadowColor = '#ff9e00';
      ctx.shadowBlur = 24;
      [-1, 1].forEach((dir) => {
        ctx.beginPath();
        ctx.moveTo(cx + dir * (eyeSpread - 12), eyeY);
        ctx.quadraticCurveTo(cx + dir * eyeSpread, eyeY - 6, cx + dir * (eyeSpread + 14), eyeY - 2);
        ctx.quadraticCurveTo(cx + dir * eyeSpread, eyeY + 5, cx + dir * (eyeSpread - 12), eyeY);
        ctx.fill();
      });
      ctx.restore();
    } else {
      fireCueOnce('act3_eyes', 'eyes');
      // 背后缓慢旋转的古老星象圣环
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(lt * 0.14);
      ctx.strokeStyle = 'rgba(255, 198, 92, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.54, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(-lt * 0.24);
      ctx.strokeStyle = 'rgba(255, 60, 105, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      if (boss && boss.complete && boss.naturalWidth > 0) {
        ctx.save();
        ctx.globalAlpha = clamp((lt - revealT) / 0.55, 0, 1);
        ctx.drawImage(boss, cx - size / 2, cy - size / 2, size, size);
        const mask = ctx.createRadialGradient(cx, cy, size * 0.24, cx, cy, size * 0.52);
        mask.addColorStop(0, 'rgba(6,2,10,0)');
        mask.addColorStop(0.75, 'rgba(6,2,10,0.44)');
        mask.addColorStop(1, 'rgba(6,2,10,0.98)');
        ctx.fillStyle = mask;
        ctx.fillRect(cx - size / 2 - 2, cy - size / 2 - 2, size + 4, size + 4);
        ctx.restore();
      }
      // 绯红闪电闪切瞬间
      if (lt < revealT + 0.22) {
        const fa = 1 - (lt - revealT) / 0.22;
        ctx.fillStyle = `rgba(255,75,115,${(fa * 0.55).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
      }
      drawDriftingEmbers(ctx, w, h, lt, '255,95,120', 44, -1);
    }
  }

  // ---- ACT IV：炽金孤光劈落圣殿祭坛 → 光波扩散点亮 6 具备用圣甲！ ----
  function renderScene4(ctx, w, h, lt, dur) {
    const p = clamp(lt / dur, 0, 1);
    drawCoverKenBurns(ctx, imgs.altar, w, h, 1.04 + p * 0.08, (p - 0.5) * 26, 0, 0.85);

    // 开场 0.2~1.1s：一道金色天光从穹顶垂直劈落祭坛中央！
    if (lt < 1.35) {
      const bp = clamp(lt / 0.45, 0, 1);
      const fade = lt > 0.65 ? clamp(1 - (lt - 0.65) / 0.7, 0, 1) : 1;
      const beamW = 36 * fade + 10;
      const gBeam = ctx.createLinearGradient(w * 0.5 - beamW, 0, w * 0.5 + beamW, 0);
      gBeam.addColorStop(0, 'rgba(255,220,120,0)');
      gBeam.addColorStop(0.5, `rgba(255,244,196,${(0.82 * fade).toFixed(3)})`);
      gBeam.addColorStop(1, 'rgba(255,220,120,0)');
      ctx.fillStyle = gBeam;
      ctx.fillRect(w * 0.5 - beamW, 0, beamW * 2, h * 0.52 * bp);

      if (lt > 0.35) {
        const ringP = clamp((lt - 0.35) / 0.85, 0, 1);
        ctx.save();
        ctx.strokeStyle = `rgba(255,218,120,${((1 - ringP) * 0.7).toFixed(3)})`;
        ctx.lineWidth = 3 * (1 - ringP);
        ctx.beginPath();
        ctx.ellipse(w * 0.5, h * 0.42, ringP * w * 0.42, ringP * h * 0.14, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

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
    const cardW = isNarrow ? Math.min(94, (w - 56) / 3) : Math.min(132, (w - 140) / 6);
    const gap = isNarrow ? 12 : 18;

    roster.forEach((hero, i) => {
      const revealAt = 0.55 + i * 0.45;
      const alpha = easeInOutSine(clamp((lt - revealAt) / 0.75, 0, 1));
      if (alpha <= 0.01) return;

      const row = isNarrow ? Math.floor(i / 3) : 0;
      const col = i % cols;
      const totalRowW = cols * cardW + (cols - 1) * gap;
      const startX = (w - totalRowW) / 2;
      const cx = startX + col * (cardW + gap) + cardW / 2;
      const archOffset = isNarrow ? 0 : Math.abs(i - 2.5) * 18;
      const cy = isNarrow
        ? h * 0.27 + row * (cardW + 24)
        : h * 0.37 + archOffset - (1 - alpha) * 16;
      const r = cardW * 0.46;

      ctx.save();
      ctx.globalAlpha = alpha * 0.28;
      const beam = ctx.createLinearGradient(cx, 0, cx, cy + r);
      beam.addColorStop(0, 'rgba(255,224,130,0)');
      beam.addColorStop(0.7, hero.col);
      beam.addColorStop(1, 'rgba(255,224,130,0)');
      ctx.fillStyle = beam;
      ctx.fillRect(cx - r * 0.6, 0, r * 1.2, cy + r);
      ctx.restore();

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
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.shadowBlur = 6;
      ctx.shadowColor = '#000';
      ctx.fillStyle = '#fff5d6';
      ctx.font = `800 ${isNarrow ? 11 : 12}px "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(hero.name, cx, cy + r + 18);
      ctx.restore();
    });

    drawDriftingEmbers(ctx, w, h, lt, '255,225,130', 36, -1);
  }

  // ---- ACT V：大教堂古钟独鸣 + 唯一片名庄严落版 ----
  function renderScene5(ctx, w, h, lt, dur) {
    if (lt >= 0.25) fireCueOnce('act5_bell', 'bell');
    const p = clamp(lt / dur, 0, 1);
    drawCoverKenBurns(ctx, imgs.altar, w, h, 1.06 + p * 0.08, 0, -p * 12, 0.88);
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
    if (kEl) kEl.textContent = '';
    if (tEl) {
      if (sc.title) {
        tEl.style.display = '';
        tEl.textContent = sc.title;
        tEl.style.animation = 'none';
        void tEl.offsetWidth;
        tEl.style.animation = '';
      } else {
        tEl.style.display = 'none';
        tEl.textContent = '';
      }
    }
    if (lEl) {
      const delays = sc.lineDelays || [];
      lEl.innerHTML = sc.lines
        .map((line, li) => {
          const d = delays[li] !== undefined ? delays[li] : (0.2 + li * 0.65);
          return `<p class="intro-line" style="animation-delay:${d.toFixed(2)}s">${line}</p>`;
        })
        .join('');
    }
    if (qEl) {
      if (sc.quote) {
        qEl.style.display = '';
        qEl.textContent = sc.quote;
        qEl.style.animation = 'none';
        void qEl.offsetWidth;
        qEl.style.animation = '';
        if (sc.quoteDelay !== undefined) {
          qEl.style.animationDelay = `${sc.quoteDelay.toFixed(2)}s`;
        }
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
    sceneCueFlags = {};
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
