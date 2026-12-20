// 哈基米骑士 2.0 - 3A级纯球体骑士(无手脚!)厚涂金属着色、真骑士头盔与史诗特效渲染器
window.Hakimi = window.Hakimi || {};

window.Hakimi.Renderer = (function () {
  // ---- v25.0 按需懒加载职业立绘（首屏零预载，进入选人/战斗时按需加载，极大加速首次打开！） ----
  const heroPortraitImgs = {};
  const heroPortraitTried = {};
  function ensureHeroPortrait(classId) {
    if (!classId || heroPortraitTried[classId]) return;
    const manifest = window.Hakimi.HERO_PORTRAITS || {};
    const src = manifest[classId];
    if (!src) return;
    heroPortraitTried[classId] = true;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { heroPortraitImgs[classId] = img; };
    img.src = src;
  }

  function getHeroPortrait(classId) {
    ensureHeroPortrait(classId);
    return heroPortraitImgs[classId] || null;
  }

  // 在圆形/圣殿画框内高清渲染 Gemini 3A 骑士立绘（严格按逻辑 CSS 尺寸 + DPR 重置变换，100% 完整展示全图绝不裁切！）
  function renderHeroPortrait(canvas, classId, opts) {
    if (!canvas) return false;
    ensureHeroPortrait(classId);
    const img = heroPortraitImgs[classId];
    if (!img) {
      if (opts && opts.fallback) renderPreview(canvas, opts.fallback);
      return false;
    }
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || parseInt(canvas.getAttribute('width'), 10) || 110;
    const h = canvas.clientHeight || parseInt(canvas.getAttribute('height'), 10) || 110;
    const targetW = Math.max(1, Math.round(w * dpr));
    const targetH = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const t = (opts && opts.t) || 0;
    const rimCol = (opts && opts.rimColor) || '#d4af37';
    const isCircle = opts && opts.circle !== false;
    const pad = opts && opts.large ? 3 : 2;
    const rad = opts && opts.large ? 16 : 10;

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    if (isCircle) {
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, Math.min(w, h) / 2 - pad, 0, Math.PI * 2);
      ctx.clip();
    } else {
      ctx.beginPath();
      ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, rad);
      ctx.clip();
    }

    // 极克制的呼吸微光缩放（确保左右悬空圆手与兵器 100% 完整入镜！）
    const zoom = (isCircle ? 1.02 : 1.0) + Math.sin(t * 1.8) * 0.012;
    const floatY = Math.sin(t * 2.0) * (h * 0.008);
    const dw = w * zoom;
    const dh = h * zoom;
    ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2 + floatY, dw, dh);

    // 柔和暗角融合边，突出角色立体厚涂质感
    const vig = ctx.createRadialGradient(w / 2, h * 0.46, Math.min(w, h) * 0.34, w / 2, h / 2, Math.min(w, h) * 0.64);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(5,3,10,0.46)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();

    // 殿堂级细锻金外框 + 内极细高光线
    ctx.save();
    if (isCircle) {
      ctx.strokeStyle = rimCol;
      ctx.shadowColor = rimCol;
      ctx.shadowBlur = opts && opts.large ? 14 : 6;
      ctx.lineWidth = opts && opts.large ? 2.4 : 1.6;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, Math.min(w, h) / 2 - pad, 0, Math.PI * 2);
      ctx.stroke();
    } else {
      const frameGrad = ctx.createLinearGradient(0, 0, w, h);
      frameGrad.addColorStop(0, '#f3dca0');
      frameGrad.addColorStop(0.35, rimCol);
      frameGrad.addColorStop(0.7, '#9e7a2b');
      frameGrad.addColorStop(1, '#f3dca0');
      ctx.strokeStyle = frameGrad;
      ctx.shadowColor = rimCol;
      ctx.shadowBlur = 16;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, rad);
      ctx.stroke();

      // 内层极细暗金刻线
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255, 232, 174, 0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(pad + 5, pad + 5, w - (pad + 5) * 2, h - (pad + 5) * 2, Math.max(4, rad - 4));
      ctx.stroke();
    }
    ctx.restore();
    return true;
  }

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function shade(hex, amt) {
    const n = parseInt(hex.replace('#', ''), 16);
    const r = clamp((n >> 16) + amt, 0, 255);
    const g = clamp(((n >> 8) & 255) + amt, 0, 255);
    const b = clamp((n & 255) + amt, 0, 255);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  // ---- 离屏拉丝金属噪点纹理（彻底告别塑料平面感！） ----
  let metalPattern = null;
  function getMetalPattern(ctx) {
    if (metalPattern) return metalPattern;
    const p = document.createElement('canvas');
    p.width = 64;
    p.height = 64;
    const pc = p.getContext('2d');
    for (let y = 0; y < 64; y++) {
      for (let x = 0; x < 64; x++) {
        const v = Math.random();
        if (v > 0.72) {
          pc.fillStyle = 'rgba(255,255,255,0.06)';
          pc.fillRect(x, y, 3, 1);
        } else if (v < 0.25) {
          pc.fillStyle = 'rgba(0,0,0,0.09)';
          pc.fillRect(x, y, 2, 1);
        }
      }
    }
    metalPattern = ctx.createPattern(p, 'repeat');
    return metalPattern;
  }

  // 6 大章节动态环境边缘光与地面漫反射配色（让角色彻底融进 3A 油画场景，消除贴纸感！）
  const CHAPTER_AMBIENT = {
    swarm: { rim: '#9ef01a', bounce: 'rgba(130, 235, 45, 0.22)', stroke: 'rgba(14, 30, 12, 0.82)' },
    ghost: { rim: '#72efdd', bounce: 'rgba(95, 225, 240, 0.24)', stroke: 'rgba(10, 26, 40, 0.82)' },
    abyss: { rim: '#c77dff', bounce: 'rgba(185, 85, 255, 0.26)', stroke: 'rgba(28, 10, 44, 0.84)' },
    blood: { rim: '#ff5c77', bounce: 'rgba(255, 72, 92, 0.26)', stroke: 'rgba(40, 9, 16, 0.84)' },
    finale: { rim: '#ffd166', bounce: 'rgba(255, 205, 85, 0.28)', stroke: 'rgba(34, 22, 8, 0.84)' },
    sanctum: { rim: '#ffe29a', bounce: 'rgba(232, 188, 92, 0.26)', stroke: 'rgba(26, 18, 10, 0.84)' },
  };

  // ---- 根据当前穿戴的 5 槽装备与独立饰品，实时合成角色纸娃娃外观数据 ----
  function buildGearVisual(runState) {
    if (!runState || !runState.equipped || !window.Hakimi.ItemIcons) return null;
    const II = window.Hakimi.ItemIcons;
    const eq = runState.equipped;
    const parse = (item) => (item ? II.detectVisualStyle(item) : null);
    const accs = (runState.accessories || []).slice(-6).map((a) => II.getPalette(a.rarity).gem);
    const maxEnhance = Math.max(0, ...Object.values(eq).map((it) => (it && it.enhance) || 0));
    const hasAny = !!(eq.helmet || eq.armor || eq.pants || eq.boots || eq.weapon || accs.length > 0);
    if (!hasAny) return null;
    return {
      helmet: parse(eq.helmet),
      armor: parse(eq.armor),
      pants: parse(eq.pants),
      boots: parse(eq.boots),
      weapon: parse(eq.weapon),
      accOrbs: accs,
      maxEnhance,
    };
  }

  // ---- 绘制 3A 级纯球体角色（统一圆球骑士矢量渲染 + 10 职业专属动态图腾与光效） ----
  function drawKnightOrb(ctx, opts) {
    const {
      x, y,
      radius = 40,
      color = '#b83227',
      accent = '#f0b85b',
      eyeColor = '#ffd166',
      helmet = 'greathelm',
      weapon = 'greatsword',
      expression = 'normal',
      facing = 1,
      t = 0,
      hitFlash = 0,
      visual = {},
      gearVisual = null,
      tier = 1,
      shield = 0,
      setAura = null,
      chapterKey = null,
      overcharged = false,
      style = 'knight', // 'knight' | 'swarm' | 'ghost' | 'abyss' | 'demon' | 'vampire' | 'finale'
      isMinion = false,
      isBoss = false,
      isSelected = false,
      skin = null,
      skinOverride = true,
    } = opts;

    const amb = chapterKey ? CHAPTER_AMBIENT[chapterKey] : null;
    const activeSkin = (style === 'knight' && !isMinion && skin && skinOverride !== false) ? skin : null;
    const skinPal = activeSkin && activeSkin.palette ? activeSkin.palette : null;
    // 皮肤系统铁律：开启覆盖时，完全覆盖当前装备造型！
    const gv = (style === 'knight' && !isMinion && !activeSkin) ? gearVisual : null;
    const effColor = skinPal ? skinPal.mid : color;
    const effAccent = skinPal ? skinPal.accent : accent;
    const effEye = skinPal ? skinPal.eyeColor : eyeColor;
    const effVisual = skinPal
      ? Object.assign({}, visual, {
          aura: skinPal.aura || visual.aura,
          halo: skinPal.halo || null,
          cape: skinPal.cape || null,
          helmTrim: skinPal.trim || effAccent,
          eyeColor: effEye,
          weaponGlow: skinPal.weaponGlow || null,
        })
      : visual;
    const effTier = activeSkin ? Math.max(tier || 1, Math.min(5, activeSkin.rank || 1)) : tier;

    // 🥚 专属脉动发光虫卵 / BOSS 虫卵造型（1回合后破壳孵化！）
    if (style === 'egg' || style === 'boss_egg') {
      const isBossEgg = style === 'boss_egg';
      const r = radius;
      const throb = Math.sin(t * (isBossEgg ? 7.5 : 5.5)) * 0.065;
      ctx.save();
      ctx.translate(x, y + r * 0.14);
      if (isSelected) {
        ctx.save();
        ctx.strokeStyle = '#ffd166';
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = 10;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([7, 4]);
        ctx.beginPath();
        ctx.ellipse(0, r * 0.85, r * 1.25, r * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // 接地阴影
      ctx.fillStyle = 'rgba(0,0,0,0.68)';
      ctx.beginPath();
      ctx.ellipse(0, r * 0.86, r * 1.05, r * 0.24, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.scale(1 + throb, 1 - throb * 0.7);
      // 外部毒光脉冲
      const glowCol = isBossEgg ? '#c77dff' : '#9ef01a';
      const eg = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.45);
      eg.addColorStop(0, isBossEgg ? 'rgba(199,125,255,0.45)' : 'rgba(158,240,26,0.38)');
      eg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // BOSS 虫卵棘刺甲壳
      if (isBossEgg) {
        ctx.fillStyle = '#3c096c';
        ctx.strokeStyle = '#12061e';
        ctx.lineWidth = 1.6;
        [[-0.78, -0.35, -1.2, -0.78], [0.78, -0.35, 1.2, -0.78], [0, -0.95, 0, -1.42]].forEach(([x1, y1, x2, y2]) => {
          ctx.beginPath();
          ctx.moveTo(r * (x1 - 0.14), r * y1);
          ctx.lineTo(r * x2, r * y2);
          ctx.lineTo(r * (x1 + 0.14), r * y1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        });
      }

      // 卵壳本体（上尖下圆有机卵形）
      const shellG = ctx.createRadialGradient(-r * 0.25, -r * 0.28, r * 0.1, 0, 0, r * 1.15);
      if (hitFlash > 0) {
        shellG.addColorStop(0, '#ffffff');
        shellG.addColorStop(1, '#ff758f');
      } else if (isBossEgg) {
        shellG.addColorStop(0, '#e0aaff');
        shellG.addColorStop(0.45, '#5a189a');
        shellG.addColorStop(1, '#1b0633');
      } else {
        shellG.addColorStop(0, '#d9ed92');
        shellG.addColorStop(0.48, '#4f772d');
        shellG.addColorStop(1, '#132a13');
      }
      ctx.fillStyle = shellG;
      ctx.strokeStyle = isBossEgg ? '#c77dff' : '#1b4332';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.05);
      ctx.bezierCurveTo(r * 0.92, -r * 0.85, r * 1.0, r * 0.72, 0, r * 0.88);
      ctx.bezierCurveTo(-r * 1.0, r * 0.72, -r * 0.92, -r * 0.85, 0, -r * 1.05);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 发光孵化脉络与即将破壳裂纹
      ctx.strokeStyle = glowCol;
      ctx.shadowColor = glowCol;
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2.1;
      ctx.beginPath();
      ctx.moveTo(-r * 0.32, -r * 0.45);
      ctx.lineTo(0, -r * 0.08);
      ctx.lineTo(r * 0.35, -r * 0.22);
      ctx.moveTo(0, -r * 0.08);
      ctx.lineTo(-r * 0.15, r * 0.38);
      ctx.stroke();

      // 堆叠卵群数字角标（防爆屏溢出叠层）
      if (opts.eggStack && opts.eggStack > 1) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = '#ffd166';
        ctx.strokeStyle = '#120816';
        ctx.lineWidth = 2.5;
        ctx.font = '900 13px Consolas, monospace';
        ctx.textAlign = 'center';
        ctx.strokeText(`×${opts.eggStack}`, r * 0.75, -r * 0.55);
        ctx.fillText(`×${opts.eggStack}`, r * 0.75, -r * 0.55);
      }
      ctx.restore();
      return;
    }
    const bodyColor = gv && gv.armor ? gv.armor.palette.mid : color;
    const bodyAccent = gv && gv.armor ? gv.armor.palette.trim : (gv && gv.helmet ? gv.helmet.palette.trim : accent);
    const r = radius;
    const hover = style === 'ghost' || style === 'abyss' || style === 'finale' ? Math.sin(t * 3.4) * 5 : 0;
    const breath = Math.sin(t * 3.8) * 0.028;

    ctx.save();
    ctx.translate(x, y + hover);

    // 选中目标魔法圈
    if (isSelected) {
      ctx.save();
      ctx.strokeStyle = '#ffd166';
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 10;
      ctx.lineWidth = 2.4;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.ellipse(0, r * 0.96 - hover, r * 1.32, r * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 底部厚重落地接触阴影（双层 AO 投影 + 章节桥面环境反光，让角色稳稳融进油画石桥！）
    ctx.save();
    const shY = r * 0.96 - hover;
    if (amb) {
      const bGrad = ctx.createRadialGradient(0, shY, r * 0.2, 0, shY, r * 1.55);
      bGrad.addColorStop(0, amb.bounce);
      bGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.ellipse(0, shY, r * 1.55, r * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const shOuter = ctx.createRadialGradient(0, shY, r * 0.12, 0, shY, r * 1.24);
    shOuter.addColorStop(0, 'rgba(0,0,0,0.82)');
    shOuter.addColorStop(0.55, 'rgba(0,0,0,0.46)');
    shOuter.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shOuter;
    ctx.beginPath();
    ctx.ellipse(0, shY, r * 1.24, r * 0.31, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.58)';
    ctx.beginPath();
    ctx.ellipse(0, shY, r * 0.68, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();

    // 装备【靴子】外观（严格无脚纯球体！改为脚底悬空锻铁战纹踏环 + 疾风小翼/流光粒子）
    if (gv && gv.boots) {
      const bp = gv.boots.palette;
      const by = r * 0.96 - hover;
      ctx.strokeStyle = bp.trim;
      ctx.shadowColor = bp.gem;
      ctx.shadowBlur = gv.boots.isArtifact ? 14 : 8;
      ctx.lineWidth = gv.boots.isArtifact ? 2.8 : 2.1;
      ctx.beginPath();
      ctx.ellipse(0, by, r * 0.92, r * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();
      // 疾风/星辰翼靴：底部两侧金属悬空光翼
      if (gv.boots.subtype === 'winged' || gv.boots.rarity === 'star' || gv.boots.isArtifact) {
        ctx.fillStyle = bp.hi;
        [-1, 1].forEach((side) => {
          const flutter = Math.sin(t * 7 + side) * 2.5;
          ctx.beginPath();
          ctx.moveTo(side * r * 0.78, by);
          ctx.lineTo(side * r * 1.24, by - r * 0.28 + flutter);
          ctx.lineTo(side * r * 1.08, by + r * 0.04 + flutter * 0.5);
          ctx.closePath();
          ctx.fill();
        });
      }
      // 踏环上升火星/冰晶微粒
      ctx.fillStyle = bp.gem;
      for (let i = 0; i < 4; i++) {
        const ang = t * 2.8 + (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.arc(Math.cos(ang) * r * 0.88, by + Math.sin(ang) * r * 0.18 - ((t * 14 + i * 7) % 10), 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 升阶/套装/Boss/皮肤 旋转符文光环
    const auraColor = effVisual.aura || setAura || (isBoss ? effEye : null);
    if (auraColor) {
      ctx.save();
      const pulse = activeSkin && activeSkin.rank >= 3 ? (0.88 + 0.14 * Math.sin(t * 4.2)) : 1;
      const ag = ctx.createRadialGradient(0, 0, r * 0.45, 0, 0, r * 1.6 * pulse);
      ag.addColorStop(0, auraColor + '00');
      ag.addColorStop(0.55, auraColor + (activeSkin && activeSkin.rank >= 5 ? '58' : '42'));
      ag.addColorStop(1, auraColor + '00');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.6 * pulse, 0, Math.PI * 2);
      ctx.fill();

      if (effTier >= 3 || isBoss || setAura || (activeSkin && activeSkin.rank >= 3)) {
        ctx.rotate(t * 0.7 * facing);
        ctx.strokeStyle = auraColor + (activeSkin && activeSkin.rank >= 6 ? 'cc' : '88');
        ctx.lineWidth = activeSkin && activeSkin.rank >= 6 ? 2.1 : 1.6;
        ctx.setLineDash(activeSkin && activeSkin.rank >= 5 ? [14, 5] : [10, 7]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.32, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (activeSkin && activeSkin.rank >= 6) {
        ctx.rotate(-t * 1.8 * facing);
        ctx.strokeStyle = effAccent + 'b5';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 🔥 骑士战魂超载就绪：周身燃起炽金白焰双旋法阵与升腾圣火粒子！
    if (overcharged) {
      ctx.save();
      const pulse = 0.85 + 0.15 * Math.sin(t * 11);
      const og = ctx.createRadialGradient(0, 0, r * 0.55, 0, 0, r * 1.82 * pulse);
      og.addColorStop(0, 'rgba(255,248,200,0.08)');
      og.addColorStop(0.5, 'rgba(255,190,40,0.45)');
      og.addColorStop(0.8, 'rgba(255,95,20,0.22)');
      og.addColorStop(1, 'rgba(255,158,0,0)');
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.82 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#fff3b0';
      ctx.shadowColor = '#ff9e00';
      ctx.shadowBlur = 18;
      ctx.lineWidth = 2.6;
      ctx.save();
      ctx.rotate(t * 2.6);
      ctx.setLineDash([14, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // 上升炽金战魂火点
      for (let i = 0; i < 8; i++) {
        const phase = (t * 1.9 + i * 0.37) % 1;
        const fx = Math.sin(i * 2.4 + t * 3) * r * 1.15;
        const fy = r * 0.85 - phase * r * 2.3;
        ctx.globalAlpha = (1 - phase) * 0.92;
        ctx.fillStyle = i % 2 === 0 ? '#fffbeb' : '#ffd166';
        ctx.beginPath();
        ctx.arc(fx, fy, (1 - phase) * 4.2 + 1.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 5阶神话 / 皮肤头顶圣环
    if (effVisual.halo) {
      ctx.save();
      ctx.strokeStyle = effVisual.halo;
      ctx.shadowColor = effVisual.halo;
      ctx.shadowBlur = 14;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.ellipse(0, -r * 1.52 + Math.sin(t * 3.2) * 3, r * 0.65, r * 0.15, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 幽灵半透明处理
    if (style === 'ghost') {
      ctx.globalAlpha = 0.86;
    }

    ctx.scale(facing * (1 - breath * 0.5), 1 + breath);

    // 皮肤专属后景轮廓饰件（特级/史诗/神话 & 定制皮肤）
    if (activeSkin && activeSkin.ornament) {
      drawSkinOrnament(ctx, r, activeSkin.ornament, effAccent, effEye, t);
    }

    // 1. 后景动态飘逸披风 / 血族蝙蝠魔翼 / 深渊触须（穿戴护甲或皮肤立即换色战袍披风！）
    if (style === 'vampire' || style === 'demon' || style === 'finale') {
      drawDemonBatWings(ctx, r, style === 'finale' ? '#4a0d5c' : '#6e0d25', effEye, t);
    } else if (style === 'abyss') {
      drawAbyssTentacles(ctx, r, '#480e6b', effEye, t);
    } else if (activeSkin && skinPal.cape) {
      drawBattleCape(ctx, r, skinPal.cape, skinPal.capeTrim || effAccent, t, activeSkin.rank || 1);
    } else if ((gv && gv.armor) || effVisual.cape || effTier >= 2 || isBoss) {
      const capeCol = gv && gv.armor ? gv.armor.palette.dark : (effVisual.cape || shade(effColor, -38));
      const capeTrim = gv && gv.armor ? gv.armor.palette.trim : (effVisual.helmTrim || effAccent);
      drawBattleCape(ctx, r, capeCol, capeTrim, t, Math.min(4, effTier || 1));
    }

    // 2. 纯球体主身：v21 暗黑厚涂伪 PBR 四层金属体积光 + 皮肤完全覆盖材质
    const bg = ctx.createRadialGradient(-r * 0.36, -r * 0.36, r * 0.06, r * 0.04, r * 0.04, r * 1.08);
    if (hitFlash > 0) {
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.55, '#ffd8d8');
      bg.addColorStop(1, activeSkin && activeSkin.rank >= 3 ? effEye : '#ff4d6d');
    } else if (activeSkin && skinPal) {
      bg.addColorStop(0, skinPal.hi);
      bg.addColorStop(activeSkin.rank === 1 ? 0.48 : 0.32, skinPal.mid);
      bg.addColorStop(0.75, skinPal.dark);
      bg.addColorStop(0.93, '#0b0910');
      bg.addColorStop(1, skinPal.trim);
    } else if (gv && gv.armor) {
      bg.addColorStop(0, gv.armor.palette.hi);
      bg.addColorStop(0.32, gv.armor.palette.mid);
      bg.addColorStop(0.72, gv.armor.palette.dark);
      bg.addColorStop(0.92, '#0c0a12');
      bg.addColorStop(1, gv.armor.palette.trim);
    } else if (helmet === 'wuwanghelm') {
      bg.addColorStop(0, '#4a5568');
      bg.addColorStop(0.35, '#1f2533');
      bg.addColorStop(0.78, '#0c0f18');
      bg.addColorStop(1, '#00c4b4');
    } else if (helmet === 'popecrown') {
      bg.addColorStop(0, '#fff2ba');
      bg.addColorStop(0.34, '#c7932c');
      bg.addColorStop(0.74, '#5e3d0a');
      bg.addColorStop(0.92, '#291704');
      bg.addColorStop(1, '#ffaa33');
    } else if (helmet === 'priestmitre') {
      bg.addColorStop(0, '#ffffff');
      bg.addColorStop(0.38, '#e3dccb');
      bg.addColorStop(0.78, '#8a8174');
      bg.addColorStop(1, '#d4af37');
    } else if (helmet === 'alchemisthelm') {
      bg.addColorStop(0, '#5a9477');
      bg.addColorStop(0.38, '#234a3c');
      bg.addColorStop(0.78, '#0f211b');
      bg.addColorStop(1, '#b88a36');
    } else {
      bg.addColorStop(0, shade(bodyColor, 86));
      bg.addColorStop(0.34, bodyColor);
      bg.addColorStop(0.74, shade(bodyColor, -52));
      bg.addColorStop(0.92, shade(bodyColor, -78));
      bg.addColorStop(1, shade(bodyAccent, -8)); // 边缘环境反光 Rim Light
    }
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // 叠加锻造金属拉丝纹理 + 厚涂战损/铆钉/职业甲胄浮雕（剪裁在球内）
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();

    const pat = getMetalPattern(ctx);
    if (pat) {
      ctx.fillStyle = pat;
      ctx.fillRect(-r, -r, r * 2, r * 2);
    }

    // 厚涂分层镜面高光（外柔晕 + 内锐利金属高光点）+ 底部暗暖地面漫反射
    const specG = ctx.createRadialGradient(-r * 0.36, -r * 0.32, r * 0.04, -r * 0.32, -r * 0.24, r * 0.56);
    specG.addColorStop(0, 'rgba(255,252,240,0.34)');
    specG.addColorStop(0.45, 'rgba(255,255,255,0.11)');
    specG.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = specG;
    ctx.beginPath();
    ctx.ellipse(-r * 0.34, -r * 0.24, r * 0.42, r * 0.54, -0.45, 0, Math.PI * 2);
    ctx.fill();

    const groundWarm = ctx.createLinearGradient(0, r * 0.35, 0, r);
    groundWarm.addColorStop(0, 'rgba(0,0,0,0)');
    groundWarm.addColorStop(1, amb ? amb.bounce : 'rgba(212,155,66,0.22)');
    ctx.fillStyle = groundWarm;
    ctx.fillRect(-r, r * 0.35, r * 2, r * 0.65);

    // 10 职业专属厚涂胸甲工艺细节（即便未穿装备也自带 3A 暗黑厚涂辨识度！）
    if (!isMinion && style === 'knight' && hitFlash <= 0) {
      if (helmet === 'wuwanghelm') {
        // 无妄骑士：黑曜碎裂铠甲 + 发光幽蓝虚空裂纹
        ctx.save();
        ctx.strokeStyle = '#00f5d4';
        ctx.shadowColor = '#00f5d4';
        ctx.shadowBlur = 8;
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-r * 0.55, r * 0.25); ctx.lineTo(r * 0.14, r * 0.52); ctx.lineTo(r * 0.66, r * 0.22);
        ctx.moveTo(r * 0.14, r * 0.52); ctx.lineTo(-r * 0.22, r * 0.88);
        ctx.moveTo(r * 0.14, r * 0.52); ctx.lineTo(r * 0.44, r * 0.9);
        ctx.stroke();
        ctx.restore();
      } else if (helmet === 'alchemisthelm') {
        // 炼金术士：斜挎铆钉皮带 + 3 支发光迷你炼金药管
        ctx.save();
        ctx.strokeStyle = '#1d120a';
        ctx.fillStyle = '#5c361c';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-r * 0.78, r * 0.12); ctx.lineTo(r * 0.65, r * 0.82);
        ctx.lineTo(r * 0.52, r * 0.96); ctx.lineTo(-r * 0.88, r * 0.28);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // 3 支小药瓶挂在皮带上
        [[-0.08, 0.54, '#72efdd'], [0.16, 0.66, '#ff9e00'], [0.38, 0.77, '#9ef01a']].forEach(([vx, vy, vc]) => {
          ctx.fillStyle = vc;
          ctx.beginPath(); ctx.arc(r * vx, r * vy, r * 0.085, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#e8d8b0'; ctx.lineWidth = 1.1; ctx.stroke();
        });
        ctx.restore();
      } else if (helmet === 'popecrown') {
        // 帝国教皇：猩红鎏金双圣带 + 金丝浮雕纹
        ctx.save();
        [-0.36, 0.52].forEach((sx) => {
          const sg = ctx.createLinearGradient(r * sx, r * 0.1, r * (sx + 0.22), r * 0.95);
          sg.addColorStop(0, '#9d0208'); sg.addColorStop(0.5, '#d00000'); sg.addColorStop(1, '#5a0810');
          ctx.fillStyle = sg;
          ctx.fillRect(r * sx, r * 0.15, r * 0.22, r * 0.88);
          ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.4;
          ctx.strokeRect(r * sx, r * 0.15, r * 0.22, r * 0.88);
        });
        ctx.restore();
      } else if (helmet === 'priestmitre') {
        // 牧师：象牙白板甲 + 哥特鎏金拱形花丝纹饰
        ctx.save();
        ctx.strokeStyle = '#c89b3c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(r * 0.22, r * 0.2); ctx.lineTo(r * 0.22, r * 0.95);
        ctx.moveTo(-r * 0.52, r * 0.56); ctx.quadraticCurveTo(r * 0.22, r * 0.26, r * 0.82, r * 0.56);
        ctx.stroke();
        ctx.restore();
      } else if (helmet === 'greathelm') {
        // 重骑士：十字军厚重铆钉战带 + 猩红鎏金剑盾胸纹
        ctx.save();
        ctx.strokeStyle = '#181014'; ctx.fillStyle = '#4a2518'; ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-r * 0.84, r * 0.26); ctx.lineTo(r * 0.84, r * 0.62);
        ctx.lineTo(r * 0.78, r * 0.76); ctx.lineTo(-r * 0.9, r * 0.4);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#e8c168';
        ctx.fillRect(r * 0.16, r * 0.34, r * 0.12, r * 0.48);
        ctx.fillRect(r * 0.04, r * 0.46, r * 0.36, r * 0.1);
        ctx.restore();
      } else if (helmet === 'arcanearmet') {
        // 魔法骑士：暗蓝秘银胸甲 + 发光奥术星轨刻纹
        ctx.save();
        ctx.strokeStyle = 'rgba(114, 239, 221, 0.78)';
        ctx.shadowColor = '#72efdd'; ctx.shadowBlur = 7; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(r * 0.2, r * 0.6, r * 0.26, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(-r * 0.24, r * 0.6); ctx.lineTo(r * 0.64, r * 0.6); ctx.stroke();
        ctx.restore();
      } else if (helmet === 'royalhelm') {
        // 骑士指挥官：皇家鎏金肩穗绶带 + 狮心红宝石胸章
        ctx.save();
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-r * 0.78, r * 0.22); ctx.quadraticCurveTo(r * 0.18, r * 0.68, r * 0.88, r * 0.24);
        ctx.stroke();
        ctx.fillStyle = '#e63946'; ctx.shadowColor = '#ff4d6d'; ctx.shadowBlur = 6;
        ctx.beginPath(); ctx.arc(r * 0.22, r * 0.56, r * 0.12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.restore();
      } else if (helmet === 'bascinet') {
        // 盾卫：重装叠片铁壁板甲 + 翠蓝符文槽 + 双排铆钉
        ctx.save();
        ctx.strokeStyle = 'rgba(12, 16, 22, 0.72)'; ctx.lineWidth = 2.2;
        [0.44, 0.68].forEach((yy) => {
          ctx.beginPath(); ctx.arc(0, r * (yy - 0.55), r * 0.92, 0.35, Math.PI - 0.35); ctx.stroke();
        });
        ctx.fillStyle = '#72efdd'; ctx.shadowColor = '#72efdd'; ctx.shadowBlur = 6;
        [-0.36, -0.06, 0.24, 0.54].forEach((rx) => {
          ctx.beginPath(); ctx.arc(r * rx, r * 0.52, r * 0.045, 0, Math.PI * 2); ctx.fill();
        });
        ctx.restore();
      } else if (helmet === 'hounskull') {
        // 长矛骑士：白银流线燕尾骑枪甲缝 + 钴蓝披纹
        ctx.save();
        ctx.strokeStyle = '#e2f1ff'; ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(-r * 0.55, r * 0.32); ctx.lineTo(r * 0.22, r * 0.78); ctx.lineTo(r * 0.82, r * 0.32);
        ctx.stroke();
        ctx.strokeStyle = '#4cc9f0'; ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-r * 0.42, r * 0.44); ctx.lineTo(r * 0.22, r * 0.86); ctx.lineTo(r * 0.74, r * 0.44);
        ctx.stroke();
        ctx.restore();
      } else if (helmet === 'wingedhelm') {
        // 圣骑士：圣殿暖金十字胸甲浮雕 + 圣光微辉
        ctx.save();
        ctx.fillStyle = '#ffe599'; ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 7;
        ctx.fillRect(r * 0.16, r * 0.28, r * 0.13, r * 0.6);
        ctx.fillRect(-r * 0.04, r * 0.46, r * 0.52, r * 0.12);
        ctx.strokeStyle = '#7a520d'; ctx.lineWidth = 1.1;
        ctx.strokeRect(r * 0.16, r * 0.28, r * 0.13, r * 0.6);
        ctx.restore();
      }
      // 通用暗黑厚涂战损金属划痕 + 铠甲接缝浮雕（高光+暗影双线）
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,0.42)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, r * 0.42); ctx.lineTo(-r * 0.16, r * 0.54);
      ctx.moveTo(r * 0.44, r * 0.36); ctx.lineTo(r * 0.62, r * 0.48);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,250,235,0.28)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, r * 0.44); ctx.lineTo(-r * 0.16, r * 0.56);
      ctx.moveTo(r * 0.44, r * 0.38); ctx.lineTo(r * 0.62, r * 0.5);
      ctx.stroke();
      ctx.restore();
    }

    // 装备【护甲】表面精雕纹饰（鳞甲/教团战袍/重板胸甲宝石）
    if (gv && gv.armor) {
      const ap = gv.armor.palette;
      if (gv.armor.subtype === 'scale') {
        ctx.strokeStyle = 'rgba(10,8,16,0.45)';
        ctx.lineWidth = 1.6;
        for (let sy = r * 0.22; sy <= r * 0.85; sy += r * 0.22) {
          for (let sx = -r * 0.8; sx <= r * 0.8; sx += r * 0.28) {
            ctx.beginPath();
            ctx.arc(sx, sy, r * 0.14, 0, Math.PI);
            ctx.stroke();
          }
        }
      } else if (gv.armor.subtype === 'robe') {
        ctx.fillStyle = ap.gem;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(-r * 0.08, r * 0.28, r * 0.58, r * 0.72);
        ctx.globalAlpha = 1;
      }
      // 胸甲金边与镶嵌宝石
      ctx.strokeStyle = ap.trim;
      ctx.lineWidth = Math.max(2.2, r * 0.065);
      ctx.beginPath();
      ctx.arc(0, r * 0.94, r * 0.68, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.fillStyle = ap.gem;
      ctx.shadowColor = ap.gem;
      ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.moveTo(r * 0.24, r * 0.44);
      ctx.lineTo(r * 0.38, r * 0.64);
      ctx.lineTo(r * 0.24, r * 0.84);
      ctx.lineTo(r * 0.1, r * 0.64);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
    } else if (!isMinion && style === 'knight') {
      ctx.strokeStyle = (visual.helmTrim || bodyAccent) + 'cc';
      ctx.lineWidth = Math.max(1.8, r * 0.055);
      ctx.beginPath();
      ctx.arc(0, r * 0.92, r * 0.62, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();

      // 胸甲浮雕十字/菱徽
      ctx.fillStyle = visual.helmTrim || bodyAccent;
      ctx.beginPath();
      ctx.moveTo(r * 0.24, r * 0.52);
      ctx.lineTo(r * 0.34, r * 0.68);
      ctx.lineTo(r * 0.24, r * 0.84);
      ctx.lineTo(r * 0.14, r * 0.68);
      ctx.closePath();
      ctx.fill();
    }

    // 装备【裤子】外观（贴合球体下缘的中世纪金属战腰带 + 护腿裙甲片！）
    if (gv && gv.pants) {
      const pp = gv.pants.palette;
      // 护腿裙甲底摆
      ctx.fillStyle = pp.dark;
      ctx.fillRect(-r, r * 0.66, r * 2, r * 0.4);
      ctx.strokeStyle = pp.trim;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r, r * 0.66);
      ctx.lineTo(r, r * 0.66);
      ctx.stroke();
      // 铆钉裙甲分片
      ctx.fillStyle = pp.mid;
      for (let px = -r * 0.72; px <= r * 0.72; px += r * 0.36) {
        ctx.fillRect(px - r * 0.12, r * 0.7, r * 0.24, r * 0.3);
        ctx.strokeRect(px - r * 0.12, r * 0.7, r * 0.24, r * 0.3);
      }
      // 中央发光腰带扣
      ctx.fillStyle = pp.trim;
      ctx.fillRect(r * 0.1, r * 0.57, r * 0.28, r * 0.2);
      ctx.fillStyle = pp.gem;
      ctx.beginPath();
      ctx.arc(r * 0.24, r * 0.67, r * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }

    if (style === 'abyss' || style === 'finale') {
      // 深渊/终局魔物：厚涂黑曜碎甲裂纹 + 内部暗紫发光脉络
      ctx.save();
      ctx.strokeStyle = 'rgba(0,0,0,0.62)'; ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, r * 0.36); ctx.lineTo(-r * 0.16, r * 0.52); ctx.lineTo(r * 0.42, r * 0.78);
      ctx.moveTo(-r * 0.16, r * 0.52); ctx.lineTo(r * 0.24, r * 0.26);
      ctx.stroke();
      ctx.strokeStyle = eyeColor + 'dd'; ctx.shadowColor = eyeColor; ctx.shadowBlur = 7; ctx.lineWidth = 1.7;
      ctx.stroke();
      ctx.restore();
    } else if (style === 'swarm') {
      // 虫族魔物：厚涂暗绿甲壳立体分节 + 冷绿背光脊线 + 毒斑质感
      ctx.save();
      [-0.24, 0.26, 0.62].forEach((yy) => {
        ctx.strokeStyle = 'rgba(8,18,6,0.72)'; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.arc(0, r * yy, r * 0.92, 0.18, Math.PI - 0.18); ctx.stroke();
        ctx.strokeStyle = 'rgba(181, 228, 140, 0.42)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0, r * yy + 2.2, r * 0.9, 0.24, Math.PI - 0.24); ctx.stroke();
      });
      ctx.restore();
    } else if (style === 'ghost') {
      // 亡灵魔物：厚涂幽蓝魂骨肋纹 + 灵火内辉
      ctx.save();
      ctx.strokeStyle = 'rgba(114, 239, 221, 0.55)'; ctx.shadowColor = '#72efdd'; ctx.shadowBlur = 6; ctx.lineWidth = 1.6;
      [0.34, 0.54, 0.74].forEach((yy) => {
        ctx.beginPath(); ctx.moveTo(-r * 0.42, r * yy); ctx.quadraticCurveTo(0, r * (yy + 0.08), r * 0.48, r * yy); ctx.stroke();
      });
      ctx.restore();
    } else if (style === 'demon' || style === 'vampire') {
      // 魔族/血族魔物：暗红锻铁胸甲接缝 + 炽热魔纹烙印
      ctx.save();
      ctx.strokeStyle = 'rgba(16, 4, 10, 0.65)'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, r * 0.9, r * 0.68, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
      ctx.strokeStyle = (eyeColor || '#ff4d6d') + 'aa'; ctx.shadowColor = eyeColor || '#ff4d6d'; ctx.shadowBlur = 6; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.34); ctx.lineTo(r * 0.22, r * 0.56); ctx.lineTo(0, r * 0.78); ctx.lineTo(-r * 0.22, r * 0.56);
      ctx.closePath(); ctx.stroke();
      ctx.restore();
    }
    // 章节环境边缘光（Directional Rim Light：让球体表面自然吃进月光/火盆/深渊/日食环境光！）
    if (amb && hitFlash <= 0) {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const rimG = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.52, 0, 0, r * 1.04);
      rimG.addColorStop(0, 'rgba(0,0,0,0)');
      rimG.addColorStop(0.76, 'rgba(0,0,0,0)');
      rimG.addColorStop(1, amb.rim);
      ctx.globalAlpha = 0.56;
      ctx.fillStyle = rimG;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // 柔化后的章节染色外轮廓（彻底告别生硬黑粗描边贴纸感！）
    ctx.strokeStyle = amb ? amb.stroke : 'rgba(18,14,24,0.78)';
    ctx.lineWidth = isMinion ? 1.5 : 1.85;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // 顶部外沿细微环境反光月牙
    if (amb && hitFlash <= 0) {
      ctx.save();
      ctx.strokeStyle = amb.rim;
      ctx.globalAlpha = 0.52;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r - 0.6, -Math.PI * 0.88, -Math.PI * 0.16);
      ctx.stroke();
      ctx.restore();
    }

    // 2.8 圣衣皮肤六阶实体盔甲结构升级（肩甲/护胸浮雕/垂甲片/肩穗链，关掉光效也能一眼看出阶差！）
    if (activeSkin && (activeSkin.rank || 1) >= 2 && hitFlash <= 0) {
      drawSkinArmorGear(ctx, r, activeSkin, t);
    }

    // 3. 真·中世纪金属骑士头盔 + 面甲内凌厉发光表情（皮肤完全覆盖头盔配色）
    drawArmoredHelmetAndEyes(ctx, r, helmet, effAccent, effVisual, effEye, expression, effTier, style, t, gv && gv.helmet);

    // 3.2 圣衣皮肤六阶实体头盔冠冕与翼耳重铸（盔脊/护羽/双角/五尖王冠/日蚀七芒天冕）
    if (activeSkin && (activeSkin.rank || 1) >= 2 && hitFlash <= 0) {
      drawSkinHelmetCrest(ctx, r, activeSkin, t);
    }

    // 3.5 后手（悬空圆球小手·左手）：待机呼吸微浮，蓄力/施法抬起
    const lhX = -r * 0.94;
    const lhY = r * 0.32 - (opts.castCharge || 0) * r * 0.35 + Math.sin(t * 4.4 + 1.2) * 3.5;
    drawFloatingHandOrb(ctx, lhX, lhY, r * 0.22, effColor, effAccent, effVisual, hitFlash);
    if (!isMinion && style === 'knight' && hitFlash <= 0) {
      if (helmet === 'popecrown') {
        // 教皇左手上方悬浮发光黄金天秤
        ctx.save();
        ctx.translate(lhX, lhY - r * 0.56);
        ctx.strokeStyle = '#ffd166'; ctx.shadowColor = '#ffbe0b'; ctx.shadowBlur = 10; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(0, -r * 0.22); ctx.lineTo(0, r * 0.22); ctx.moveTo(-r * 0.28, -r * 0.08); ctx.lineTo(r * 0.28, -r * 0.08); ctx.stroke();
        ctx.beginPath(); ctx.arc(-r * 0.28, r * 0.06, r * 0.11, 0, Math.PI); ctx.stroke();
        ctx.beginPath(); ctx.arc(r * 0.28, r * 0.06, r * 0.11, 0, Math.PI); ctx.stroke();
        ctx.restore();
      } else if (helmet === 'priestmitre') {
        // 牧师左手上方悬浮暖金小十字圣光
        ctx.save();
        ctx.translate(lhX, lhY - r * 0.52);
        ctx.fillStyle = '#ffe599'; ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 10;
        ctx.fillRect(-r * 0.05, -r * 0.24, r * 0.1, r * 0.42);
        ctx.fillRect(-r * 0.16, -r * 0.14, r * 0.32, r * 0.09);
        ctx.restore();
      } else if (helmet === 'alchemisthelm') {
        // 炼金左手上方升腾翠绿炼金符文烟雾
        ctx.save();
        ctx.strokeStyle = 'rgba(82, 224, 120, 0.78)'; ctx.shadowColor = '#52e078'; ctx.shadowBlur = 8; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(lhX, lhY - r * 0.26);
        ctx.quadraticCurveTo(lhX - r * 0.22, lhY - r * 0.55, lhX + Math.sin(t * 4) * 5, lhY - r * 0.85);
        ctx.stroke();
        ctx.restore();
      } else if (helmet === 'wuwanghelm') {
        // 无妄左手缠绕幽蓝虚空电弧
        ctx.save();
        ctx.strokeStyle = '#00f5d4'; ctx.shadowColor = '#00f5d4'; ctx.shadowBlur = 10; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(lhX - r * 0.22, lhY - r * 0.28);
        ctx.lineTo(lhX - r * 0.04, lhY - r * 0.48 + Math.sin(t * 14) * 3);
        ctx.lineTo(lhX + r * 0.16, lhY - r * 0.32);
        ctx.lineTo(lhX + r * 0.24, lhY - r * 0.56);
        ctx.stroke();
        ctx.restore();
      } else if (helmet === 'greathelm') {
        // 重骑士左手：赤金战魂火星环绕重护手
        ctx.save();
        ctx.strokeStyle = '#ff9e00'; ctx.shadowColor = '#ff5400'; ctx.shadowBlur = 9; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(lhX, lhY, r * 0.29, -Math.PI * 0.8, Math.PI * 0.25); ctx.stroke();
        ctx.restore();
      } else if (helmet === 'arcanearmet') {
        // 魔法骑士左手上方悬浮旋转奥术蓝晶菱钻
        ctx.save();
        ctx.translate(lhX, lhY - r * 0.52 + Math.sin(t * 5) * 3);
        ctx.fillStyle = '#72efdd'; ctx.shadowColor = '#4cc9f0'; ctx.shadowBlur = 11;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.22); ctx.lineTo(r * 0.14, 0); ctx.lineTo(0, r * 0.22); ctx.lineTo(-r * 0.14, 0);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.1; ctx.stroke();
        ctx.restore();
      } else if (helmet === 'royalhelm') {
        // 骑士指挥官左手上方悬浮镀金战号角
        ctx.save();
        ctx.translate(lhX, lhY - r * 0.46);
        ctx.rotate(-0.35);
        ctx.fillStyle = '#ffd166'; ctx.strokeStyle = '#472c05'; ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(-r * 0.24, r * 0.04); ctx.lineTo(r * 0.2, -r * 0.14); ctx.lineTo(r * 0.24, r * 0.14); ctx.lineTo(-r * 0.24, r * 0.1);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else if (helmet === 'bascinet') {
        // 盾卫左手：铆钉钢制小圆副盾 + 翠蓝符文核
        ctx.save();
        ctx.translate(lhX, lhY);
        ctx.fillStyle = '#334155'; ctx.strokeStyle = '#cbd5e1'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#72efdd'; ctx.shadowColor = '#72efdd'; ctx.shadowBlur = 7;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      } else if (helmet === 'hounskull') {
        // 长矛骑士左手：白银疾风羽翼臂盾
        ctx.save();
        ctx.translate(lhX, lhY - r * 0.18);
        ctx.fillStyle = '#e2f1ff'; ctx.strokeStyle = '#334155'; ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.moveTo(0, r * 0.14); ctx.quadraticCurveTo(-r * 0.38, -r * 0.24, -r * 0.12, -r * 0.44);
        ctx.lineTo(r * 0.08, -r * 0.1); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      } else if (helmet === 'wingedhelm') {
        // 圣骑士左手上方悬浮温暖圣光球
        ctx.save();
        const oy = lhY - r * 0.5 + Math.sin(t * 4.6) * 2.5;
        ctx.fillStyle = '#fff4cc'; ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.arc(lhX, oy, r * 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.3;
        ctx.beginPath(); ctx.arc(lhX, oy, r * 0.23, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
    }

    // 4. 浮空精雕兵器 + 前手（皮肤按阶升级真实护手/浮空副刃/圣星盘与兵器尺度）
    drawFloatingWeapon(ctx, r, weapon, effAccent, effVisual, effEye, effTier, t, opts.weaponSwing || 0, effColor, hitFlash, gv && gv.weapon, activeSkin);

    // 4.1 圣衣皮肤阶梯氛围特效（微尘 / 武器异象 / 余烬 / 光羽 / 神话星火）
    if (activeSkin && hitFlash <= 0) {
      drawSkinEffects(ctx, r, activeSkin, t);
    }

    // 4.2 无上限独立饰品 + 强化 +5/+10 璀璨星辉：周身环绕悬浮魔晶微光！
    if (gv && gv.maxEnhance >= 5) {
      ctx.save();
      const isMax10 = gv.maxEnhance >= 10;
      const starCnt = isMax10 ? 4 : 2;
      ctx.strokeStyle = isMax10 ? '#fff3b0' : '#ffd166';
      ctx.shadowColor = isMax10 ? '#ff9e00' : '#ffd166';
      ctx.shadowBlur = isMax10 ? 16 : 9;
      ctx.lineWidth = isMax10 ? 2 : 1.3;
      ctx.globalAlpha = isMax10 ? 0.85 : 0.55;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 1.44, r * 0.44, -0.25, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < starCnt; i++) {
        const ang = t * 2.5 + (i / starCnt) * Math.PI * 2;
        const sx = Math.cos(ang) * r * 1.44;
        const sy = Math.sin(ang) * r * 0.44;
        ctx.fillStyle = isMax10 ? '#fffbeb' : '#ffd166';
        ctx.beginPath();
        ctx.arc(sx, sy, isMax10 ? 4 : 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (gv && gv.accOrbs && gv.accOrbs.length > 0) {
      ctx.save();
      gv.accOrbs.forEach((gemCol, i) => {
        const ang = t * 1.9 + (i / gv.accOrbs.length) * Math.PI * 2;
        const ox = Math.cos(ang) * r * 1.26;
        const oy = Math.sin(ang) * r * 0.42 - r * 0.18;
        ctx.fillStyle = gemCol;
        ctx.shadowColor = gemCol;
        ctx.shadowBlur = 9;
        ctx.beginPath();
        ctx.moveTo(ox, oy - 4.5);
        ctx.lineTo(ox + 3.8, oy);
        ctx.lineTo(ox, oy + 4.5);
        ctx.lineTo(ox - 3.8, oy);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
    }

    // 4.5 技能蓄力聚能光环（释放技能前摇清晰可见！）
    if (opts.castCharge > 0) {
      ctx.save();
      const ch = clamp(opts.castCharge, 0, 1);
      const rad = r * (1.85 - ch * 0.65);
      ctx.strokeStyle = eyeColor;
      ctx.shadowColor = eyeColor;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(t * 9);
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, rad * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 5. 护盾魔法六角能量球罩 & 铁壁架势精准弹反金环
    if (opts.guarding) {
      ctx.save();
      ctx.strokeStyle = '#ffd166';
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.24, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.32, -Math.PI * 0.55, Math.PI * 0.55);
      ctx.stroke();
      ctx.restore();
    }
    if (shield > 0) {
      ctx.save();
      const sg = ctx.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.18);
      sg.addColorStop(0, 'rgba(114,239,221,0)');
      sg.addColorStop(0.8, 'rgba(72,202,228,0.22)');
      sg.addColorStop(1, 'rgba(144,224,239,0.75)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(144,224,239,0.88)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawSkinOrnament(ctx, r, ornament, accent, glow, t) {
    ctx.save();
    const bob = Math.sin(t * 2.8) * 3.5;
    if (ornament === 'bone_wings') {
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.scale(side, 1);
        ctx.translate(-r * 0.42, -r * 0.08 + bob);
        ctx.rotate(-0.2 + Math.sin(t * 3.4) * 0.11);
        const bg = ctx.createLinearGradient(0, -r * 1.1, -r * 1.45, r * 0.5);
        bg.addColorStop(0, '#f0e6d6');
        bg.addColorStop(0.6, '#c7b8a3');
        bg.addColorStop(1, '#5e4f44');
        ctx.fillStyle = bg;
        ctx.strokeStyle = glow;
        ctx.shadowColor = glow;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-r * 0.78, -r * 1.18, -r * 1.42, -r * 0.74);
        ctx.lineTo(-r * 0.98, -r * 0.22);
        ctx.lineTo(-r * 1.28, r * 0.08);
        ctx.lineTo(-r * 0.76, r * 0.2);
        ctx.lineTo(-r * 0.94, r * 0.56);
        ctx.quadraticCurveTo(-r * 0.42, r * 0.3, 0, r * 0.32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
    } else if (ornament === 'seraph_wings') {
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.scale(side, 1);
        ctx.translate(-r * 0.38, -r * 0.16 + bob);
        ctx.rotate(-0.14 + Math.sin(t * 2.9) * 0.1);
        const wg = ctx.createLinearGradient(0, -r * 1.15, -r * 1.5, r * 0.5);
        wg.addColorStop(0, '#fffdf2');
        wg.addColorStop(0.42, accent);
        wg.addColorStop(0.85, glow);
        wg.addColorStop(1, glow + '44');
        ctx.fillStyle = wg;
        ctx.shadowColor = glow;
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-r * 0.85, -r * 1.28, -r * 1.54, -r * 0.82);
        ctx.quadraticCurveTo(-r * 1.16, -r * 0.25, -r * 1.38, r * 0.16);
        ctx.quadraticCurveTo(-r * 0.95, r * 0.26, -r * 1.05, r * 0.58);
        ctx.quadraticCurveTo(-r * 0.54, r * 0.35, 0, r * 0.36);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#fff9df';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      });
    } else if (ornament === 'rune_ring') {
      ctx.save();
      ctx.rotate(t * 1.05);
      ctx.strokeStyle = glow;
      ctx.shadowColor = glow;
      ctx.shadowBlur = 18;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = accent + 'aa';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const rx = Math.cos(a) * r * 1.56;
        const ry = Math.sin(a) * r * 1.56;
        ctx.fillStyle = '#fff7e0';
        ctx.beginPath();
        ctx.moveTo(rx, ry - 6.5);
        ctx.lineTo(rx + 4.8, ry);
        ctx.lineTo(rx, ry + 6.5);
        ctx.lineTo(rx - 4.8, ry);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    } else if (ornament === 'thorn_crown') {
      ctx.save();
      ctx.translate(0, -r * 1.22 + bob * 0.55);
      ctx.fillStyle = accent;
      ctx.strokeStyle = glow;
      ctx.shadowColor = glow;
      ctx.shadowBlur = 16;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, r * 0.22);
      for (let i = -2; i <= 2; i++) {
        ctx.lineTo(i * r * 0.29, i % 2 === 0 ? -r * 0.54 : -r * 0.28);
        if (i < 2) ctx.lineTo((i + 0.5) * r * 0.29, r * 0.05);
      }
      ctx.lineTo(r * 0.72, r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (ornament === 'tattered_banner') {
      ctx.save();
      ctx.translate(-r * 0.68, -r * 1.32);
      ctx.strokeStyle = accent;
      ctx.shadowColor = glow;
      ctx.shadowBlur = 10;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(0, r * 2.05);
      ctx.lineTo(0, 0);
      ctx.stroke();
      const wave = Math.sin(t * 4.4) * 10;
      const bGrad = ctx.createLinearGradient(0, 0, -r * 0.85, r * 1.1);
      bGrad.addColorStop(0, accent);
      bGrad.addColorStop(0.5, glow);
      bGrad.addColorStop(1, '#2a0e16');
      ctx.fillStyle = bGrad;
      ctx.globalAlpha = 0.92;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(-r * 0.82, 12 + wave * 0.4);
      ctx.lineTo(-r * 0.58, r * 0.55 + wave * 0.6);
      ctx.lineTo(-r * 0.8, r * 1.05 + wave);
      ctx.lineTo(-r * 0.3, r * 0.78 + wave * 0.5);
      ctx.lineTo(0, r * 1.1);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (ornament === 'eclipse_halo') {
      ctx.save();
      ctx.translate(0, -r * 0.14);
      // 炽亮神光背晕（v29.2：略收透明度与外发光半径，让眼部与轮廓更锐利）
      const eg = ctx.createRadialGradient(0, 0, r * 0.95, 0, 0, r * 1.88);
      eg.addColorStop(0, glow + '8a');
      eg.addColorStop(0.45, accent + '48');
      eg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = eg;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.88, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#fff5d4';
      ctx.shadowColor = glow;
      ctx.shadowBlur = 16;
      ctx.lineWidth = 2.9;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.46, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#09070d';
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.28, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 12; i++) {
        const a = t * 0.65 + (i / 12) * Math.PI * 2;
        ctx.strokeStyle = i % 2 === 0 ? '#fff5d4' : glow;
        ctx.lineWidth = i % 2 === 0 ? 2.6 : 1.6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 1.42, Math.sin(a) * r * 1.42);
        ctx.lineTo(Math.cos(a) * r * (i % 2 === 0 ? 1.84 : 1.66), Math.sin(a) * r * (i % 2 === 0 ? 1.84 : 1.66));
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawClassSkinSignature(ctx, r, skin, t) {
    const pal = skin.palette || {};
    const glow = pal.eyeColor || '#c8a45c';
    const accent = pal.accent || '#ebe2cd';
    const rank = skin.rank || 1;
    const cid = skin.classId || 'heavy';
    const power = rank >= 6 ? 0.62 : rank >= 5 ? 0.72 : rank >= 4 ? 0.64 : rank >= 3 ? 0.52 : rank >= 2 ? 0.38 : 0.24;

    ctx.save();
    ctx.globalAlpha = power;
    ctx.shadowColor = glow;
    ctx.shadowBlur = rank >= 5 ? 12 : rank >= 3 ? 9 : 5;

    if (cid === 'heavy') {
      ctx.strokeStyle = glow;
      ctx.lineWidth = rank >= 5 ? 2.8 : 2.1;
      const a0 = -0.8 + Math.sin(t * 2.4) * 0.22;
      ctx.beginPath();
      ctx.arc(r * 0.08, 0, r * 1.38, a0, a0 + 1.45);
      ctx.stroke();
      ctx.strokeStyle = '#ffdf9e';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(r * 0.08, 0, r * 1.5, a0 + 0.15, a0 + 1.15);
      ctx.stroke();
    } else if (cid === 'magic') {
      ctx.save();
      ctx.rotate(t * 0.75);
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.8;
      for (let tri = 0; tri < 2; tri++) {
        ctx.beginPath();
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2 + tri * Math.PI;
          const x = Math.cos(a) * r * 1.46;
          const y = Math.sin(a) * r * 1.46;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
    } else if (cid === 'commander') {
      for (let i = 0; i < 2; i++) {
        const ph = (t * 0.7 + i * 0.5) % 1;
        ctx.globalAlpha = power * (1 - ph) * 0.85;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.ellipse(0, r * 0.78, r * (0.7 + ph * 0.95), r * (0.18 + ph * 0.2), 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (cid === 'shield') {
      ctx.save();
      ctx.rotate(-t * 0.22);
      ctx.strokeStyle = glow;
      ctx.lineWidth = rank >= 5 ? 3 : 2;
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const x = Math.cos(a) * r * 1.4;
        const y = Math.sin(a) * r * 1.4;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    } else if (cid === 'spear') {
      ctx.strokeStyle = glow;
      for (let i = 0; i < 4; i++) {
        const y = -r * 0.72 + i * r * 0.48;
        const shift = ((t * 140 + i * 55) % (r * 2.2)) - r * 1.1;
        ctx.globalAlpha = power * (1 - Math.abs(shift) / (r * 1.3)) * 0.9;
        ctx.lineWidth = i % 2 === 0 ? 2.4 : 1.4;
        ctx.beginPath();
        ctx.moveTo(shift - r * 0.65, y);
        ctx.lineTo(shift + r * 0.45, y - 4);
        ctx.stroke();
      }
    } else if (cid === 'paladin') {
      const cg = ctx.createLinearGradient(0, -r * 1.8, 0, r * 1.2);
      cg.addColorStop(0, 'rgba(255,246,200,0)');
      cg.addColorStop(0.5, glow + 'bb');
      cg.addColorStop(1, 'rgba(255,246,200,0)');
      ctx.fillStyle = cg;
      ctx.fillRect(-r * 0.14, -r * 1.8, r * 0.28, r * 2.9);
      ctx.fillRect(-r * 1.1, -r * 0.26, r * 2.2, r * 0.24);
    } else if (cid === 'alchemist') {
      ctx.strokeStyle = glow;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.save();
      ctx.rotate(t * 0.6);
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
        const x = Math.cos(a) * r * 1.36;
        const y = Math.sin(a) * r * 1.36;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 4; i++) {
        const ph = (t * 0.9 + i * 0.25) % 1;
        ctx.beginPath();
        ctx.arc(Math.sin(t * 2 + i * 1.8) * r * 1.1, r * 0.9 - ph * r * 2.1, 3 + ph * 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (cid === 'priest') {
      for (let i = 0; i < 5; i++) {
        const ph = (t * 0.55 + i * 0.2) % 1;
        const fx = Math.sin(i * 1.9 + t * 1.7) * r * 1.35;
        const fy = r * 0.9 - ph * r * 2.4;
        ctx.globalAlpha = power * (1 - Math.abs(ph - 0.5) * 2);
        ctx.fillStyle = i % 2 === 0 ? '#fff9e6' : glow;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 3.2, 8.5, Math.sin(t * 2.5 + i) * 0.55, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cid === 'wuwang') {
      ctx.strokeStyle = '#d9fff7';
      ctx.lineWidth = rank >= 5 ? 3 : 2;
      const pulse = 0.72 + Math.sin(t * 5) * 0.28;
      ctx.globalAlpha = power * pulse;
      ctx.beginPath();
      ctx.moveTo(-r * 1.4, -r * 0.9);
      ctx.lineTo(r * 1.35, r * 0.85);
      ctx.moveTo(-r * 1.25, r * 0.95);
      ctx.lineTo(r * 1.3, -r * 0.8);
      ctx.stroke();
    } else if (cid === 'pope') {
      ctx.save();
      ctx.translate(0, -r * 1.48 + Math.sin(t * 2.6) * 3.5);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.75, 0);
      ctx.lineTo(r * 0.75, 0);
      ctx.moveTo(0, -r * 0.2);
      ctx.lineTo(0, r * 0.26);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-r * 0.75, r * 0.16, r * 0.14, 0, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(r * 0.75, r * 0.16, r * 0.14, 0, Math.PI);
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function drawSkinEffects(ctx, r, skin, t) {
    const pal = skin.palette || {};
    const glow = pal.eyeColor || '#c8a45c';
    const accent = pal.accent || '#ebe2cd';
    drawClassSkinSignature(ctx, r, skin, t);
    ctx.save();

    // 2档+ 明显升腾能量微尘
    if (skin.hasDust) {
      const cnt = skin.rank >= 6 ? 16 : skin.rank >= 5 ? 12 : skin.rank >= 4 ? 9 : 6;
      for (let i = 0; i < cnt; i++) {
        const phase = (t * (0.55 + (i % 3) * 0.16) + i * 0.23) % 1;
        const px = Math.sin(i * 2.1 + t * 2.0) * r * 1.38;
        const py = r * 1.0 - phase * r * 2.5;
        ctx.globalAlpha = (1 - phase) * (skin.rank >= 5 ? 0.45 : 0.42);
        ctx.fillStyle = i % 2 === 0 ? glow : '#fff4d4';
        ctx.shadowColor = glow;
        ctx.shadowBlur = skin.rank >= 4 ? 5 : 3;
        ctx.beginPath();
        ctx.arc(px, py, (1 - phase) * (skin.rank >= 6 ? 3.2 : skin.rank >= 5 ? 2.8 : 2.2) + 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3档+ 呼吸双弧刀光残影（v29.2：扩至外环 r*1.38 并压低前景透明度，绝不遮挡头盔与眼神！）
    if (skin.rank >= 3) {
      ctx.globalAlpha = skin.rank >= 5 ? 0.34 : 0.28;
      ctx.strokeStyle = glow;
      ctx.shadowColor = glow;
      ctx.shadowBlur = skin.rank >= 5 ? 8 : 6;
      ctx.lineWidth = skin.rank >= 5 ? 1.8 : 1.4;
      const start = t * (skin.rank >= 5 ? 2.8 : 1.7);
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.38, start, start + Math.PI * 0.6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.38, start + Math.PI, start + Math.PI * 1.6);
      ctx.stroke();
    }

    // 5档+ 环绕悬浮菱形能量星晶
    if (skin.rank >= 5) {
      const gems = skin.rank >= 6 ? 6 : 4;
      for (let i = 0; i < gems; i++) {
        const a = t * 1.85 + (i / gems) * Math.PI * 2;
        const ox = Math.cos(a) * r * 1.48;
        const oy = Math.sin(a) * r * 0.56 - r * 0.05;
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = i % 2 === 0 ? '#fff9e6' : glow;
        ctx.shadowColor = glow;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(ox, oy - 6);
        ctx.lineTo(ox + 4.5, oy);
        ctx.lineTo(ox, oy + 6);
        ctx.lineTo(ox - 4.5, oy);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 6档神话专属：神性底盘光环 + 冲天圣光背柱
    if (skin.rank >= 6) {
      ctx.save();
      const pillar = ctx.createLinearGradient(0, -r * 2.1, 0, r * 1.15);
      pillar.addColorStop(0, 'rgba(255,244,200,0)');
      pillar.addColorStop(0.55, glow + '55');
      pillar.addColorStop(1, 'rgba(255,244,200,0)');
      ctx.fillStyle = pillar;
      ctx.fillRect(-r * 0.62, -r * 2.1, r * 1.24, r * 3.25);
      ctx.restore();

      ctx.globalAlpha = 0.88;
      ctx.strokeStyle = accent;
      ctx.shadowColor = glow;
      ctx.shadowBlur = 24;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.ellipse(0, r * 0.88, r * 1.5, r * 0.32, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 4档+ 动态斜向金属扫光带（在球体甲面掠过炽亮鎏金高光）
    if (skin.rank >= 4) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
      ctx.clip();
      const sweep = ((t * 0.72) % 2.4) - 1.2;
      const sx = sweep * r * 1.8;
      const shg = ctx.createLinearGradient(sx - r * 0.35, -r, sx + r * 0.35, r);
      shg.addColorStop(0, 'rgba(255,255,255,0)');
      shg.addColorStop(0.5, skin.rank >= 6 ? 'rgba(255,248,214,0.42)' : 'rgba(255,255,255,0.24)');
      shg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = shg;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }

    // 定制武器光效
    if (skin.weaponFx === 'thunder') {
      ctx.strokeStyle = '#d9f4ff';
      ctx.shadowColor = glow;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(r * 0.6, -r * 0.7);
      ctx.lineTo(r * 0.92, -r * 0.42 + Math.sin(t * 22) * 5);
      ctx.lineTo(r * 0.74, -r * 0.1);
      ctx.lineTo(r * 1.05, r * 0.2 + Math.cos(t * 19) * 5);
      ctx.stroke();
    } else if (skin.weaponFx === 'frost') {
      ctx.fillStyle = '#c8f6ff';
      for (let i = 0; i < 4; i++) {
        const a = t * 2.4 + i * 1.57;
        ctx.beginPath();
        ctx.arc(r * 0.9 + Math.cos(a) * 14, -r * 0.2 + Math.sin(a) * 18, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (skin.weaponFx === 'hellfire') {
      ctx.fillStyle = '#ff964f';
      ctx.shadowColor = '#ff4d2e';
      ctx.shadowBlur = 10;
      for (let i = 0; i < 5; i++) {
        const ph = (t * 2.2 + i * 0.22) % 1;
        ctx.globalAlpha = (1 - ph) * 0.85;
        ctx.beginPath();
        ctx.arc(r * 0.85 + Math.sin(i * 3 + t * 5) * 9, r * 0.2 - ph * r * 1.25, (1 - ph) * 4 + 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 定制周身氛围：光羽 / 余烬
    if (skin.ambientFx === 'feathers') {
      for (let i = 0; i < 5; i++) {
        const ph = (t * 0.65 + i * 0.21) % 1;
        const fx = Math.sin(i * 1.7 + t * 2.2) * r * 1.3;
        const fy = -r * 1.35 + ph * r * 2.4;
        ctx.globalAlpha = (1 - Math.abs(ph - 0.5) * 2) * 0.85;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 2.4, 6.2, Math.sin(t * 3 + i) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (skin.ambientFx === 'embers') {
      for (let i = 0; i < 7; i++) {
        const ph = (t * 1.1 + i * 0.15) % 1;
        ctx.globalAlpha = (1 - ph) * 0.9;
        ctx.fillStyle = '#ffaa4f';
        ctx.beginPath();
        ctx.arc(Math.sin(i * 2.6 + t * 3.1) * r * 1.25, r * 0.9 - ph * r * 2.2, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawSkinArmorGear(ctx, r, skin, t) {
    const rank = skin.rank || 1;
    const pal = skin.palette || {};
    const mid = pal.mid || '#5a5568';
    const hi = pal.hi || '#c8c0d4';
    const dark = pal.dark || '#1a1524';
    const trim = pal.accent || pal.trim || '#e8c776';
    const glow = pal.eyeColor || trim;
    const sway = Math.sin(t * 3.8) * 1.6;

    ctx.save();
    // Rank 2+: 护喉金属领环 + 胸前锻铁V字护甲带
    ctx.strokeStyle = 'rgba(10,8,14,0.9)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.62, r * 0.28);
    ctx.quadraticCurveTo(0, r * 0.56, r * 0.62, r * 0.28);
    ctx.strokeStyle = trim;
    ctx.lineWidth = rank >= 4 ? 2.4 : 1.7;
    ctx.stroke();

    // Rank 3+: 胸甲中央盾徽 + 两侧铆钉弧形肩甲
    if (rank >= 3) {
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.scale(side, 1);
        const pg = ctx.createLinearGradient(-r * 1.08, r * 0.02, -r * 0.44, r * 0.55);
        pg.addColorStop(0, hi);
        pg.addColorStop(0.5, mid);
        pg.addColorStop(1, dark);
        ctx.fillStyle = pg;
        ctx.strokeStyle = rank >= 5 ? trim : 'rgba(12,10,16,0.92)';
        ctx.lineWidth = rank >= 5 ? 2.0 : 1.6;
        ctx.beginPath();
        ctx.moveTo(-r * 0.52, r * 0.14);
        if (rank >= 5) {
          // 史诗/神话：夸张展翼双层浮雕皇室肩甲
          ctx.quadraticCurveTo(-r * 1.18, -r * 0.22, -r * 1.24, r * 0.12);
          ctx.lineTo(-r * 1.08, r * 0.44);
          ctx.quadraticCurveTo(-r * 0.82, r * 0.56, -r * 0.54, r * 0.42);
        } else if (rank >= 4) {
          // 特级：尖刺折角重肩甲
          ctx.lineTo(-r * 1.14, -r * 0.06);
          ctx.lineTo(-r * 1.02, r * 0.42);
          ctx.quadraticCurveTo(-r * 0.78, r * 0.52, -r * 0.52, r * 0.36);
        } else {
          // 高级：弧形铆钉骑士肩甲
          ctx.quadraticCurveTo(-r * 1.04, r * 0.04, -r * 0.98, r * 0.36);
          ctx.quadraticCurveTo(-r * 0.78, r * 0.48, -r * 0.52, r * 0.34);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 肩甲上缘金边高光 & 史诗二层叠甲片
        ctx.strokeStyle = trim;
        ctx.lineWidth = rank >= 5 ? 1.8 : 1.2;
        ctx.beginPath();
        ctx.moveTo(-r * 0.56, r * 0.16);
        ctx.quadraticCurveTo(-r * 0.92, rank >= 5 ? -r * 0.1 : r * 0.06, -r * (rank >= 5 ? 1.18 : 0.98), r * (rank >= 5 ? 0.14 : 0.28));
        ctx.stroke();

        if (rank >= 5) {
          ctx.fillStyle = shade(dark, 18);
          ctx.strokeStyle = trim;
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(-r * 0.62, r * 0.28);
          ctx.lineTo(-r * 1.06, r * 0.24);
          ctx.lineTo(-r * 0.96, r * 0.48);
          ctx.lineTo(-r * 0.58, r * 0.44);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        // 铆钉 / 宝石嵌扣
        ctx.fillStyle = rank >= 4 ? glow : trim;
        ctx.beginPath();
        ctx.arc(-r * 0.78, r * 0.27, rank >= 5 ? r * 0.065 : r * 0.042, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // 胸前护心甲片 / 圣徽
      const cg = ctx.createLinearGradient(0, r * 0.32, 0, r * 0.88);
      cg.addColorStop(0, hi);
      cg.addColorStop(0.55, mid);
      cg.addColorStop(1, dark);
      ctx.fillStyle = cg;
      ctx.strokeStyle = trim;
      ctx.lineWidth = rank >= 5 ? 2.0 : 1.4;
      ctx.beginPath();
      ctx.moveTo(0, r * 0.32);
      ctx.lineTo(r * (rank >= 5 ? 0.3 : 0.22), r * 0.48);
      ctx.lineTo(r * (rank >= 5 ? 0.22 : 0.16), r * 0.74);
      ctx.lineTo(0, r * 0.9);
      ctx.lineTo(-r * (rank >= 5 ? 0.22 : 0.16), r * 0.74);
      ctx.lineTo(-r * (rank >= 5 ? 0.3 : 0.22), r * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // 胸徽核心宝石（特级+ 明显发光）
      ctx.fillStyle = rank >= 4 ? glow : trim;
      if (rank >= 4) { ctx.shadowColor = glow; ctx.shadowBlur = rank >= 6 ? 12 : 7; }
      ctx.beginPath();
      ctx.moveTo(0, r * 0.45);
      ctx.lineTo(r * (rank >= 6 ? 0.12 : 0.08), r * 0.58);
      ctx.lineTo(0, r * 0.72);
      ctx.lineTo(-r * (rank >= 6 ? 0.12 : 0.08), r * 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Rank 4+: 前襟垂挂式锻铁战裙甲片（tassets）
    if (rank >= 4) {
      [-0.38, 0.38].forEach((tx) => {
        ctx.fillStyle = dark;
        ctx.strokeStyle = trim;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(r * (tx - 0.14), r * 0.74);
        ctx.lineTo(r * (tx + 0.14), r * 0.74);
        ctx.lineTo(r * (tx + 0.11), r * 0.98 + sway * 0.3);
        ctx.lineTo(r * tx, r * 1.06 + sway * 0.35);
        ctx.lineTo(r * (tx - 0.11), r * 0.98 + sway * 0.3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    }

    // Rank 6 (神话): 胸前左右悬垂双弧鎏金礼链
    if (rank >= 6) {
      ctx.strokeStyle = trim;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(-r * 0.62, r * 0.34);
      ctx.quadraticCurveTo(-r * 0.32, r * 0.62 + sway * 0.5, 0, r * 0.56);
      ctx.quadraticCurveTo(r * 0.32, r * 0.62 + sway * 0.5, r * 0.62, r * 0.34);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  function drawSkinHelmetCrest(ctx, r, skin, t) {
    const rank = skin.rank || 1;
    const pal = skin.palette || {};
    const trim = pal.accent || pal.trim || '#e8c776';
    const glow = pal.eyeColor || trim;
    const hi = pal.hi || '#f5f0ff';
    const dark = pal.dark || '#161120';
    const breathe = Math.sin(t * 4.2) * 1.8;

    ctx.save();
    // Rank 2: 挺拔金属盔脊
    if (rank === 2) {
      ctx.fillStyle = trim;
      ctx.strokeStyle = 'rgba(10,8,14,0.9)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, -r * 0.92);
      ctx.lineTo(r * 0.08, -r * 1.18);
      ctx.lineTo(r * 0.22, -r * 0.88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Rank 3: 盔侧翼状护耳金属鳍 + 额心铜菱饰
    if (rank === 3) {
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.scale(side, 1);
        ctx.fillStyle = trim;
        ctx.strokeStyle = 'rgba(10,8,14,0.9)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(r * 0.52, -r * 0.42);
        ctx.lineTo(r * 0.88, -r * 0.78);
        ctx.lineTo(r * 0.72, -r * 0.28);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.moveTo(r * 0.08, -r * 0.66); ctx.lineTo(r * 0.16, -r * 0.54);
      ctx.lineTo(r * 0.08, -r * 0.42); ctx.lineTo(0, -r * 0.54);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      return;
    }

    // Rank 4 (特级): 弯曲双角/重刃双冠羽 + 发光额心宝石
    if (rank === 4) {
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.scale(side, 1);
        const hg = ctx.createLinearGradient(r * 0.2, -r * 0.6, r * 0.95, -r * 1.38);
        hg.addColorStop(0, dark);
        hg.addColorStop(0.55, hi);
        hg.addColorStop(1, trim);
        ctx.fillStyle = hg;
        ctx.strokeStyle = 'rgba(10,8,14,0.92)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(r * 0.28, -r * 0.76);
        ctx.quadraticCurveTo(r * 0.78, -r * 0.95, r * 0.88, -r * 1.38 + breathe * 0.4);
        ctx.quadraticCurveTo(r * 0.58, -r * 1.08, r * 0.48, -r * 0.66);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      ctx.fillStyle = glow;
      ctx.shadowColor = glow;
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.moveTo(r * 0.08, -r * 0.74); ctx.lineTo(r * 0.18, -r * 0.56);
      ctx.lineTo(r * 0.08, -r * 0.38); ctx.lineTo(-r * 0.02, -r * 0.56);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
      return;
    }

    // Rank 5 (史诗): 五尖哥特浮雕王冠 + 展翼金盔耳
    if (rank === 5) {
      [-1, 1].forEach((side) => {
        ctx.save();
        ctx.scale(side, 1);
        ctx.fillStyle = trim;
        ctx.strokeStyle = 'rgba(10,8,14,0.92)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(r * 0.56, -r * 0.35);
        ctx.lineTo(r * 1.08, -r * 0.92 + breathe * 0.5);
        ctx.lineTo(r * 0.92, -r * 0.56);
        ctx.lineTo(r * 1.12, -r * 0.52);
        ctx.lineTo(r * 0.74, -r * 0.22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });
      const cg = ctx.createLinearGradient(-r * 0.5, -r * 1.32, r * 0.5, -r * 0.76);
      cg.addColorStop(0, shade(trim, -28));
      cg.addColorStop(0.5, '#fff6d6');
      cg.addColorStop(1, trim);
      ctx.fillStyle = cg;
      ctx.strokeStyle = 'rgba(12,9,14,0.92)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, -r * 0.8);
      ctx.lineTo(-r * 0.48, -r * 1.16);
      ctx.lineTo(-r * 0.24, -r * 0.96);
      ctx.lineTo(-r * 0.14, -r * 1.24);
      ctx.lineTo(r * 0.04, -r * 0.98);
      ctx.lineTo(r * 0.2, -r * 1.32);
      ctx.lineTo(r * 0.34, -r * 0.96);
      ctx.lineTo(r * 0.54, -r * 1.12);
      ctx.lineTo(r * 0.46, -r * 0.78);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = glow;
      ctx.shadowColor = glow;
      ctx.shadowBlur = 11;
      ctx.beginPath();
      ctx.arc(r * 0.18, -r * 0.98, r * 0.075, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
      return;
    }

    // Rank 6 (神话): 日蚀七芒圣冕 + 宏大双层天使翼盔耳 + 璀璨额芯菱晶
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.scale(side, 1);
      const wg = ctx.createLinearGradient(r * 0.5, -r * 0.2, r * 1.3, -r * 1.15);
      wg.addColorStop(0, trim);
      wg.addColorStop(0.55, '#fff8dd');
      wg.addColorStop(1, glow);
      ctx.fillStyle = wg;
      ctx.strokeStyle = 'rgba(12,9,14,0.92)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(r * 0.52, -r * 0.34);
      ctx.quadraticCurveTo(r * 1.12, -r * 1.18 + breathe * 0.6, r * 1.34, -r * 0.88 + breathe * 0.6);
      ctx.lineTo(r * 1.04, -r * 0.58);
      ctx.lineTo(r * 1.24, -r * 0.48 + breathe * 0.3);
      ctx.lineTo(r * 0.88, -r * 0.28);
      ctx.lineTo(r * 1.02, -r * 0.14);
      ctx.lineTo(r * 0.66, -r * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // 七芒日蚀天冕
    ctx.shadowColor = trim;
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#fff5cf';
    ctx.strokeStyle = 'rgba(20,12,8,0.9)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    const rays = [
      [-0.58, -0.84], [-0.66, -1.24], [-0.36, -0.96], [-0.28, -1.36],
      [-0.08, -1.0], [0.06, -1.48], [0.22, -1.0], [0.38, -1.32],
      [0.44, -0.94], [0.64, -1.16], [0.56, -0.8],
    ];
    ctx.moveTo(r * rays[0][0], r * rays[0][1]);
    for (let i = 1; i < rays.length; i++) {
      ctx.lineTo(r * rays[i][0], r * rays[i][1]);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = glow;
    ctx.shadowColor = glow;
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(r * 0.06, -r * 1.12);
    ctx.lineTo(r * 0.17, -r * 0.96);
    ctx.lineTo(r * 0.06, -r * 0.8);
    ctx.lineTo(-r * 0.05, -r * 0.96);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  function drawSkinWeaponUpgrade(ctx, r, skin, t) {
    const rank = skin.rank || 1;
    if (rank < 2) return;
    const pal = skin.palette || {};
    const trim = pal.accent || pal.trim || '#e8c776';
    const glow = pal.eyeColor || trim;
    const pulse = Math.sin(t * 5.2) * 2.2;

    ctx.save();
    // 强化护手（跨武器通用的立体双翼/星盘护手）
    ctx.strokeStyle = 'rgba(10,8,14,0.92)';
    ctx.lineWidth = 1.4;
    ctx.fillStyle = trim;

    if (rank === 2) {
      // 中级：加宽锻铁十字护手
      ctx.beginPath();
      ctx.roundRect(-r * 0.34, -r * 0.18, r * 0.68, r * 0.14, 3);
      ctx.fill(); ctx.stroke();
    } else if (rank === 3) {
      // 高级：镂空翼形精雕护手 + 尾端配重晶球
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, -r * 0.24);
      ctx.lineTo(0, -r * 0.06);
      ctx.lineTo(r * 0.44, -r * 0.24);
      ctx.lineTo(r * 0.22, -r * 0.02);
      ctx.lineTo(-r * 0.22, -r * 0.02);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = glow;
      ctx.beginPath(); ctx.arc(0, r * 0.36, r * 0.09, 0, Math.PI * 2); ctx.fill();
    } else if (rank >= 4) {
      // 特级 / 史诗 / 神话：倒刺双翼护手 + 宝石核 + 史诗双副刃 + 神话日蚀星盘
      if (rank >= 6) {
        ctx.save();
        ctx.translate(0, -r * 0.72);
        ctx.rotate(t * 0.9);
        ctx.strokeStyle = trim;
        ctx.shadowColor = glow;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      const wSpan = rank >= 6 ? 0.68 : (rank >= 5 ? 0.58 : 0.48);
      ctx.fillStyle = trim;
      if (rank >= 5) { ctx.shadowColor = glow; ctx.shadowBlur = 10; }
      ctx.beginPath();
      ctx.moveTo(-r * wSpan, -r * 0.36);
      ctx.quadraticCurveTo(-r * (wSpan * 0.5), -r * 0.14, 0, -r * 0.02);
      ctx.quadraticCurveTo(r * (wSpan * 0.5), -r * 0.14, r * wSpan, -r * 0.36);
      ctx.lineTo(r * (wSpan * 0.62), -r * 0.04);
      ctx.lineTo(0, r * 0.08);
      ctx.lineTo(-r * (wSpan * 0.62), -r * 0.04);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // 护手核心菱晶
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.28); ctx.lineTo(r * 0.11, -r * 0.12);
      ctx.lineTo(0, r * 0.04); ctx.lineTo(-r * 0.11, -r * 0.12);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // 史诗/神话：武器两侧悬空伴生副刃（真正拉开神兵剪影！）
      if (rank >= 5) {
        const pairs = rank >= 6 ? [[-0.44, -0.95, 0.56], [0.44, -0.95, 0.56], [-0.56, -0.52, 0.42], [0.56, -0.52, 0.42]] : [[-0.44, -0.88, 0.48], [0.44, -0.88, 0.48]];
        pairs.forEach(([px, py, len], idx) => {
          const s = px < 0 ? -1 : 1;
          ctx.save();
          ctx.translate(r * px, r * py + pulse * (idx % 2 === 0 ? 1 : -1));
          ctx.rotate(s * 0.18);
          ctx.fillStyle = idx < 2 ? '#fff6dc' : trim;
          ctx.strokeStyle = glow;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(0, -r * len);
          ctx.lineTo(r * 0.09, 0);
          ctx.lineTo(0, r * 0.16);
          ctx.lineTo(-r * 0.09, 0);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
          ctx.restore();
        });
      }
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }

  function drawBattleCape(ctx, r, capeColor, trimColor, t, rank) {
    const rk = Math.max(1, rank || 1);
    const wv = Math.sin(t * 5.2) * (rk >= 5 ? 7 : 5);
    ctx.save();
    const spanX = rk >= 6 ? 1.88 : (rk >= 5 ? 1.74 : (rk >= 4 ? 1.62 : (rk >= 2 ? 1.52 : 1.32)));
    const dropY = rk >= 6 ? 1.06 : (rk >= 5 ? 0.98 : (rk >= 4 ? 0.94 : (rk >= 2 ? 0.86 : 0.72)));

    // 史诗/神话：外层宏伟双层圣袍底幕
    if (rk >= 5) {
      const og = ctx.createLinearGradient(-r * spanX, -r * 0.35, -r * 0.25, r * dropY);
      og.addColorStop(0, shade(capeColor, -18));
      og.addColorStop(1, '#08060d');
      ctx.fillStyle = og;
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = rk >= 6 ? 2.2 : 1.6;
      ctx.beginPath();
      ctx.moveTo(-r * 0.38, -r * 0.26);
      ctx.quadraticCurveTo(-r * (spanX * 0.88), -r * 0.16 + wv * 0.6, -r * (spanX + 0.1), r * (dropY * 0.74) + wv * 0.7);
      ctx.lineTo(-r * (spanX * 0.78), r * dropY + wv * 0.5);
      ctx.lineTo(-r * (spanX * 0.56), r * (dropY * 0.82) + wv * 0.3);
      ctx.lineTo(-r * 0.38, r * 0.82);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const cg = ctx.createLinearGradient(-r * spanX, -r * 0.2, -r * 0.2, r * dropY);
    cg.addColorStop(0, shade(capeColor, rk >= 4 ? 32 : 22));
    cg.addColorStop(1, shade(capeColor, -34));
    ctx.fillStyle = cg;
    ctx.strokeStyle = 'rgba(10,8,14,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -r * 0.14);
    ctx.quadraticCurveTo(-r * (spanX * 0.82), r * 0.08 + wv, -r * spanX, r * (dropY * 0.84) + wv * 0.6);
    if (rk >= 3) {
      // 高级+ 三齿/燕尾剪裁
      ctx.lineTo(-r * (spanX * 0.82), r * (dropY * 0.68) + wv * 0.4);
      ctx.lineTo(-r * (spanX * 0.72), r * dropY + wv * 0.35);
      ctx.lineTo(-r * (spanX * 0.54), r * (dropY * 0.76) + wv * 0.25);
    } else if (rk === 2) {
      ctx.lineTo(-r * (spanX * 0.78), r * (dropY * 0.72) + wv * 0.4);
      ctx.lineTo(-r * (spanX * 0.68), r * dropY + wv * 0.3);
    } else {
      ctx.lineTo(-r * 0.96, r * dropY + wv * 0.25);
    }
    ctx.lineTo(-r * 0.42, r * 0.74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 披风金边 & 金属肩扣
    ctx.strokeStyle = rk >= 4 ? trimColor : (trimColor + '99');
    ctx.lineWidth = rk >= 5 ? 2.4 : 1.6;
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, -r * 0.14);
    ctx.quadraticCurveTo(-r * (spanX * 0.8), r * 0.08 + wv, -r * (spanX - 0.04), r * (dropY * 0.82) + wv * 0.6);
    ctx.stroke();
    if (rk >= 3) {
      ctx.fillStyle = trimColor;
      ctx.beginPath(); ctx.arc(-r * 0.52, -r * 0.06, r * 0.085, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(12,10,16,0.9)'; ctx.lineWidth = 1.2; ctx.stroke();
    }
    ctx.restore();
  }

  function drawDemonBatWings(ctx, r, wingColor, glowColor, t) {
    const flap = Math.sin(t * 4.6) * 0.14;
    ctx.save();
    [-1, 1].forEach((side) => {
      ctx.save();
      ctx.scale(side, 1);
      ctx.rotate(flap);
      const wg = ctx.createLinearGradient(-r * 0.3, -r * 0.9, -r * 1.65, r * 0.45);
      wg.addColorStop(0, shade(wingColor, 34));
      wg.addColorStop(0.55, wingColor);
      wg.addColorStop(1, '#0e0512');
      ctx.fillStyle = wg;
      ctx.strokeStyle = '#12080e';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.3, -r * 0.25);
      ctx.quadraticCurveTo(-r * 1.15, -r * 1.2, -r * 1.68, -r * 0.52);
      ctx.quadraticCurveTo(-r * 1.35, -r * 0.08, -r * 1.38, r * 0.45);
      ctx.quadraticCurveTo(-r * 1.0, r * 0.18, -r * 0.72, r * 0.42);
      ctx.quadraticCurveTo(-r * 0.52, r * 0.15, -r * 0.32, r * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 厚涂翼骨高光筋络 + 魔能边缘光
      ctx.strokeStyle = shade(wingColor, 65);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.38, -r * 0.24); ctx.quadraticCurveTo(-r * 1.08, -r * 0.92, -r * 1.6, -r * 0.52);
      ctx.moveTo(-r * 0.42, -r * 0.14); ctx.quadraticCurveTo(-r * 1.02, -r * 0.32, -r * 1.34, r * 0.38);
      ctx.moveTo(-r * 0.4, -r * 0.06); ctx.quadraticCurveTo(-r * 0.75, r * 0.04, -r * 0.74, r * 0.38);
      ctx.stroke();
      ctx.strokeStyle = (glowColor || '#ff4d6d') + '77';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-r * 0.38, -r * 0.24); ctx.quadraticCurveTo(-r * 1.12, -r * 1.14, -r * 1.66, -r * 0.52);
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();
  }

  function drawAbyssTentacles(ctx, r, col, glow, t) {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const ang = -2.4 + i * 0.45;
      const sway = Math.sin(t * 3.6 + i * 1.3) * 10;
      ctx.strokeStyle = col;
      ctx.lineWidth = 7 - i * 0.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * r * 0.65, Math.sin(ang) * r * 0.65);
      ctx.quadraticCurveTo(
        Math.cos(ang) * r * 1.25,
        Math.sin(ang) * r * 1.25 + sway,
        Math.cos(ang) * r * 1.65,
        Math.sin(ang) * r * 1.45 - sway * 0.6
      );
      ctx.stroke();
      ctx.strokeStyle = glow + '66';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- 真·中世纪金属头盔 + 面甲内发光表情（彻底无帽子感！支持穿戴头盔实时变材与换饰！） ----
  function drawArmoredHelmetAndEyes(ctx, r, type, accent, visual, eyeCol, expr, tier, style, t, gearHelmet) {
    ctx.save();
    const ghPal = gearHelmet ? gearHelmet.palette : null;
    const trim = (ghPal && ghPal.trim) || visual.helmTrim || accent || '#ffd166';
    const eColor = (ghPal && (gearHelmet.rarity === 'star' || gearHelmet.isArtifact) ? ghPal.gem : null) || visual.eyeColor || eyeCol || '#ffd166';

    // 1. 后侧多层骑士马鬃/羽饰（穿戴头盔后羽饰跟随品质宝石变色！）
    if (gearHelmet || type === 'royalhelm' || type === 'greathelm' || (style === 'knight' && tier >= 2)) {
      const wv = Math.sin(t * 5.2) * 3.5;
      const plumeCol = (ghPal && ghPal.gem) || visual.plume || (type === 'royalhelm' ? '#d90429' : '#c92a2a');
      const pg = ctx.createLinearGradient(-r * 1.2, -r * 1.5, 0, -r * 0.8);
      pg.addColorStop(0, shade(plumeCol, -25));
      pg.addColorStop(0.55, plumeCol);
      pg.addColorStop(1, trim);
      ctx.fillStyle = pg;
      ctx.strokeStyle = 'rgba(14,10,16,0.9)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-r * 0.05, -r * 0.94);
      ctx.quadraticCurveTo(-r * 0.78, -r * 1.72 + wv, -r * 1.28, -r * 0.82 + wv);
      ctx.quadraticCurveTo(-r * 0.72, -r * 0.96, -r * 0.22, -r * 0.64);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 2. 深邃面甲眼槽底色（让金属面甲和灵动双眸融为一体）
    ctx.fillStyle = '#0c0b12';
    ctx.beginPath();
    ctx.roundRect(-r * 0.16, -r * 0.16, r * 0.92, r * 0.38, r * 0.14);
    ctx.fill();

    // 3. 金属盔体与重甲面颊（若穿戴头盔，优先应用该头盔的真实 7 档品质金属材质！）
    const steel = ctx.createLinearGradient(-r, -r * 1.1, r, r * 0.35);
    if (ghPal) {
      steel.addColorStop(0, ghPal.dark);
      steel.addColorStop(0.32, ghPal.hi);
      steel.addColorStop(0.68, ghPal.mid);
      steel.addColorStop(1, ghPal.dark);
    } else if (type === 'royalhelm' || type === 'wingedhelm' || type === 'darkcrown' || type === 'bloodcrown') {
      if (type === 'darkcrown' || type === 'bloodcrown') {
        steel.addColorStop(0, '#1e1026');
        steel.addColorStop(0.45, '#590d22');
        steel.addColorStop(0.75, '#a4133c');
        steel.addColorStop(1, '#120514');
      } else {
        steel.addColorStop(0, '#7a5912');
        steel.addColorStop(0.35, '#fff4cc');
        steel.addColorStop(0.65, '#dfa834');
        steel.addColorStop(1, '#61430a');
      }
    } else if (type === 'arcanearmet') {
      steel.addColorStop(0, '#1d2747');
      steel.addColorStop(0.38, '#e2edff');
      steel.addColorStop(0.7, '#5871b8');
      steel.addColorStop(1, '#151c36');
    } else if (type === 'carapace' || type === 'beetlehorn' || type === 'hivecrown') {
      steel.addColorStop(0, '#182b12');
      steel.addColorStop(0.45, '#6a994e');
      steel.addColorStop(1, '#13240f');
    } else {
      steel.addColorStop(0, '#334155');
      steel.addColorStop(0.34, '#f8fafc');
      steel.addColorStop(0.66, '#94a3b8');
      steel.addColorStop(1, '#1e293b');
    }

    ctx.fillStyle = steel;
    ctx.strokeStyle = 'rgba(12,10,16,0.92)';
    ctx.lineWidth = 2.1;
    ctx.lineJoin = 'round';

    if (type === 'greathelm') {
      // 重骑士：十字军平顶锻铁桶盔 + 呼吸孔面甲
      ctx.beginPath();
      ctx.moveTo(-r * 1.03, r * 0.34);
      ctx.lineTo(-r * 0.96, -r * 0.86);
      ctx.quadraticCurveTo(0, -r * 1.18, r * 0.96, -r * 0.86);
      ctx.lineTo(r * 1.04, r * 0.28);
      ctx.quadraticCurveTo(r * 0.35, r * 0.42, -r * 0.18, r * 0.36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 挖出黑色 T 字眼缝
      ctx.fillStyle = '#09080e';
      ctx.fillRect(-r * 0.08, -r * 0.13, r * 0.82, r * 0.26);
      // 十字金钢梁 + 呼吸气孔
      ctx.fillStyle = trim;
      ctx.fillRect(r * 0.24, -r * 0.98, r * 0.14, r * 1.32);
      ctx.strokeRect(r * 0.24, -r * 0.98, r * 0.14, r * 1.32);
      ctx.fillRect(-r * 0.94, -r * 0.32, r * 1.88, r * 0.12);
      ctx.strokeRect(-r * 0.94, -r * 0.32, r * 1.88, r * 0.12);
      // 呼吸孔点阵
      ctx.fillStyle = '#0d0c14';
      [0.02, 0.13, 0.48, 0.6].forEach((bx) => {
        [0.2, 0.3].forEach((by) => {
          ctx.beginPath();
          ctx.arc(r * bx, r * by, r * 0.032, 0, Math.PI * 2);
          ctx.fill();
        });
      });
    } else if (type === 'hounskull') {
      // 长矛骑士：比武尖喙金属面甲盔 + 银翼
      ctx.beginPath();
      ctx.moveTo(-r * 1.04, r * 0.3);
      ctx.arc(0, -r * 0.06, r * 1.05, Math.PI * 0.9, Math.PI * 1.86);
      ctx.lineTo(r * 1.34, r * 0.02); // 标志性前突尖喙面甲
      ctx.lineTo(r * 0.84, r * 0.22);
      ctx.lineTo(-r * 0.18, r * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#09080e';
      ctx.beginPath();
      ctx.roundRect(-r * 0.08, -r * 0.13, r * 0.76, r * 0.24, 6);
      ctx.fill();
      // 侧边分层银翼
      drawHelmetWing(ctx, r, '#e2f1ff', '#94a3b8');
    } else if (type === 'wingedhelm') {
      // 圣骑士：圣殿天使羽翼全盔
      ctx.beginPath();
      ctx.moveTo(-r * 1.03, r * 0.34);
      ctx.arc(0, -r * 0.06, r * 1.06, Math.PI * 0.88, Math.PI * 1.94);
      ctx.lineTo(r * 1.02, r * 0.24);
      ctx.lineTo(r * 0.72, r * 0.24);
      ctx.lineTo(r * 0.72, -r * 0.18);
      ctx.lineTo(-r * 0.16, -r * 0.18);
      ctx.lineTo(-r * 0.16, r * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 圣十字护额
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(r * 0.24, -r * 0.78, r * 0.11, r * 0.44);
      ctx.fillRect(r * 0.12, -r * 0.64, r * 0.35, r * 0.11);
      drawHelmetWing(ctx, r, '#fff8d6', '#e9c46a');
    } else if (type === 'bascinet') {
      // 盾卫：重装堡垒护颊铁盔 + 粗护鼻钢梁 + 铆钉
      ctx.beginPath();
      ctx.moveTo(-r * 1.05, r * 0.4);
      ctx.arc(0, -r * 0.06, r * 1.07, Math.PI * 0.85, Math.PI * 1.96);
      ctx.lineTo(r * 1.02, r * 0.24);
      ctx.lineTo(r * 0.74, r * 0.24);
      ctx.lineTo(r * 0.74, -r * 0.16);
      ctx.lineTo(-r * 0.18, -r * 0.16);
      ctx.lineTo(-r * 0.18, r * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = trim;
      ctx.fillRect(r * 0.24, -r * 0.36, r * 0.13, r * 0.58);
      ctx.strokeRect(r * 0.24, -r * 0.36, r * 0.13, r * 0.58);
      [-0.8, -0.58, -0.36].forEach((rx) => {
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(r * rx, r * 0.1, r * 0.055, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (type === 'arcanearmet') {
      // 魔法骑士：秘银尖顶全盔 + 发光符文棱晶
      ctx.beginPath();
      ctx.moveTo(-r * 1.03, r * 0.32);
      ctx.quadraticCurveTo(-r * 0.96, -r * 0.72, 0, -r * 1.24); // 锐利尖顶钢脊
      ctx.quadraticCurveTo(r * 0.96, -r * 0.72, r * 1.02, r * 0.22);
      ctx.lineTo(r * 0.72, r * 0.22);
      ctx.lineTo(r * 0.72, -r * 0.18);
      ctx.lineTo(-r * 0.16, -r * 0.18);
      ctx.lineTo(-r * 0.16, r * 0.32);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 额心发光奥术宝石
      ctx.save();
      ctx.fillStyle = '#72efdd';
      ctx.shadowColor = '#72efdd';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(r * 0.28, -r * 0.86);
      ctx.lineTo(r * 0.44, -r * 0.52);
      ctx.lineTo(r * 0.28, -r * 0.24);
      ctx.lineTo(r * 0.12, -r * 0.52);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    } else if (type === 'royalhelm') {
      // 骑士指挥官：皇家鎏金面甲盔
      ctx.beginPath();
      ctx.moveTo(-r * 1.03, r * 0.34);
      ctx.arc(0, -r * 0.06, r * 1.06, Math.PI * 0.88, Math.PI * 1.94);
      ctx.lineTo(r * 1.02, r * 0.22);
      ctx.lineTo(r * 0.74, r * 0.22);
      ctx.lineTo(r * 0.74, -r * 0.18);
      ctx.lineTo(-r * 0.18, -r * 0.18);
      ctx.lineTo(-r * 0.18, r * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.arc(r * 0.28, -r * 0.52, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (type === 'demonhorns' || type === 'abysshorns' || type === 'beetlehorn') {
      // 恶魔双角盔 / 深渊角盔 / 圣甲虫巨角
      ctx.beginPath();
      ctx.arc(0, -r * 0.06, r * 1.04, Math.PI * 0.96, Math.PI * 2.02);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = type === 'beetlehorn' ? '#2d4a22' : type === 'abysshorns' ? '#c77dff' : '#e63946';
      [-1, 1].forEach((s) => {
        ctx.beginPath();
        ctx.moveTo(s * r * 0.58, -r * 0.62);
        ctx.quadraticCurveTo(s * r * 1.38, -r * 0.95, s * r * 1.08, -r * 1.52);
        ctx.quadraticCurveTo(s * r * 0.95, -r * 0.95, s * r * 0.38, -r * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    } else if (type === 'darkcrown' || type === 'bloodcrown' || type === 'abysscrown' || type === 'spiritcrown' || type === 'hivecrown') {
      // 厚涂领主 / 魔王立体锻造王冠盔（多面金属渐变 + 镶嵌发光魔石！）
      ctx.beginPath();
      ctx.arc(0, -r * 0.06, r * 1.04, Math.PI * 0.98, Math.PI * 2.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const cg = ctx.createLinearGradient(-r * 0.8, -r * 1.5, r * 0.8, -r * 0.6);
      if (type === 'hivecrown') {
        cg.addColorStop(0, '#386641'); cg.addColorStop(0.5, '#b5e48c'); cg.addColorStop(1, '#1b4332');
      } else if (type === 'spiritcrown') {
        cg.addColorStop(0, '#0077b6'); cg.addColorStop(0.5, '#caf0f8'); cg.addColorStop(1, '#03045e');
      } else if (type === 'abysscrown') {
        cg.addColorStop(0, '#3c096c'); cg.addColorStop(0.5, '#e0aaff'); cg.addColorStop(1, '#10002b');
      } else {
        cg.addColorStop(0, '#5a3a08'); cg.addColorStop(0.35, '#fff0b3'); cg.addColorStop(0.68, '#d49a22'); cg.addColorStop(1, '#3b2404');
      }
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(-r * 0.74, -r * 0.62);
      ctx.lineTo(-r * 0.86, -r * 1.38);
      ctx.lineTo(-r * 0.34, -r * 0.94);
      ctx.lineTo(0, -r * 1.54);
      ctx.lineTo(r * 0.34, -r * 0.94);
      ctx.lineTo(r * 0.86, -r * 1.38);
      ctx.lineTo(r * 0.74, -r * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 王冠暗影底座压边 + 中心发光魔王宝石
      ctx.fillStyle = 'rgba(10,6,14,0.45)';
      ctx.fillRect(-r * 0.74, -r * 0.74, r * 1.48, r * 0.12);
      ctx.save();
      const gemCol = type === 'hivecrown' ? '#9ef01a' : type === 'spiritcrown' ? '#72efdd' : type === 'abysscrown' ? '#c77dff' : '#ff0054';
      ctx.fillStyle = gemCol;
      ctx.shadowColor = gemCol;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.18); ctx.lineTo(r * 0.14, -r * 0.96); ctx.lineTo(0, -r * 0.78); ctx.lineTo(-r * 0.14, -r * 0.96);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    } else if (type === 'alchemisthelm') {
      // 炼金术士：厚涂铆钉黄铜穹顶盔 + 皮革护目带 + 3D 翡翠玻璃双护目镜
      const alcG = ctx.createLinearGradient(-r, -r * 1.1, r, r * 0.1);
      alcG.addColorStop(0, '#3e2d10'); alcG.addColorStop(0.35, '#d9ab52'); alcG.addColorStop(0.68, '#8a6220'); alcG.addColorStop(1, '#261a08');
      ctx.fillStyle = alcG;
      ctx.beginPath();
      ctx.arc(0, -r * 0.06, r * 1.04, Math.PI * 0.94, Math.PI * 2.04);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 顶部小铜钮 + 铆钉暗线
      ctx.fillStyle = '#c89b3c';
      ctx.beginPath(); ctx.arc(0, -r * 1.1, r * 0.11, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // 皮革护目绑带
      ctx.fillStyle = '#4a2a14';
      ctx.fillRect(-r * 1.0, -r * 0.42, r * 2.0, r * 0.22);
      ctx.strokeRect(-r * 1.0, -r * 0.42, r * 2.0, r * 0.22);
      // 双枚 3D 发光玻璃翡翠护目镜
      [0.06, 0.5].forEach((gx) => {
        ctx.save();
        const gg = ctx.createRadialGradient(r * (gx - 0.05), -r * 0.48, r * 0.02, r * gx, -r * 0.44, r * 0.2);
        gg.addColorStop(0, '#e8ffd6'); gg.addColorStop(0.42, '#52e078'); gg.addColorStop(1, '#0c4a2e');
        ctx.fillStyle = gg;
        ctx.shadowColor = '#52e078'; ctx.shadowBlur = 9;
        ctx.beginPath(); ctx.arc(r * gx, -r * 0.44, r * 0.19, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = '#c89b3c'; ctx.lineWidth = 2.6; ctx.stroke();
        // 玻璃镜面弧形反光
        ctx.fillStyle = 'rgba(255,255,255,0.72)';
        ctx.beginPath(); ctx.ellipse(r * (gx - 0.06), -r * 0.51, r * 0.055, r * 0.032, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      ctx.strokeStyle = 'rgba(12,10,16,0.92)';
      ctx.lineWidth = 2.1;
    } else if (type === 'priestmitre') {
      // 牧师：厚涂象牙白鎏金哥特主教冠 + 背后暖金圣环 + 额心翡翠菱钻
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 224, 130, 0.78)';
      ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 12;
      ctx.lineWidth = 2.8;
      ctx.beginPath(); ctx.arc(0, -r * 0.72, r * 0.88, Math.PI * 0.92, Math.PI * 2.08); ctx.stroke();
      ctx.restore();
      const ivG = ctx.createLinearGradient(-r * 0.9, -r * 1.4, r * 0.9, -r * 0.1);
      ivG.addColorStop(0, '#ffffff'); ivG.addColorStop(0.45, '#ebe4d4'); ivG.addColorStop(0.82, '#aba08e'); ivG.addColorStop(1, '#6e6558');
      ctx.fillStyle = ivG;
      ctx.beginPath();
      ctx.moveTo(-r * 0.96, -r * 0.12);
      ctx.quadraticCurveTo(-r * 0.84, -r * 1.24, r * 0.1, -r * 1.44);
      ctx.quadraticCurveTo(r * 0.98, -r * 1.08, r * 0.96, -r * 0.12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 鎏金花丝边带与中轴脊线
      const gBand = ctx.createLinearGradient(-r, -r * 0.3, r, -r * 0.15);
      gBand.addColorStop(0, '#8c6215'); gBand.addColorStop(0.45, '#fff0b3'); gBand.addColorStop(1, '#7a520d');
      ctx.fillStyle = gBand;
      ctx.fillRect(-r * 0.95, -r * 0.32, r * 1.9, r * 0.16);
      ctx.strokeRect(-r * 0.95, -r * 0.32, r * 1.9, r * 0.16);
      ctx.fillRect(r * 0.04, -r * 1.36, r * 0.12, r * 1.04);
      // 额心发光青晶菱石
      ctx.save();
      ctx.fillStyle = '#72efdd'; ctx.shadowColor = '#72efdd'; ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.moveTo(r * 0.1, -r * 0.44); ctx.lineTo(r * 0.2, -r * 0.24); ctx.lineTo(r * 0.1, -r * 0.08); ctx.lineTo(0, -r * 0.24);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
    } else if (type === 'wuwanghelm') {
      // 无妄骑士：厚涂黑曜锻铁鬼面盔 + 弯月金属魔角 + 幽蓝金属脊线
      const wwG = ctx.createLinearGradient(-r, -r * 1.1, r, r * 0.3);
      wwG.addColorStop(0, '#0d1018'); wwG.addColorStop(0.35, '#4b5568'); wwG.addColorStop(0.7, '#1b202e'); wwG.addColorStop(1, '#090b10');
      ctx.fillStyle = wwG;
      ctx.beginPath();
      ctx.moveTo(-r * 1.02, r * 0.3);
      ctx.arc(0, -r * 0.06, r * 1.05, Math.PI * 0.9, Math.PI * 1.98);
      ctx.lineTo(r * 1.14, r * 0.12);
      ctx.lineTo(r * 0.82, r * 0.26);
      ctx.lineTo(-r * 0.18, r * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 眉心暗钢棱脊
      ctx.fillStyle = '#64748b';
      ctx.beginPath();
      ctx.moveTo(r * 0.22, -r * 0.92); ctx.lineTo(r * 0.38, -r * 0.28); ctx.lineTo(r * 0.22, -r * 0.18); ctx.lineTo(r * 0.08, -r * 0.28);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // 立体弯月黑钢双角（带冷钢高光脊）
      [-1, 1].forEach((s) => {
        const hg = ctx.createLinearGradient(s * r * 0.4, -r * 0.6, s * r * 1.2, -r * 1.5);
        hg.addColorStop(0, '#1e2433'); hg.addColorStop(0.45, '#94a3b8'); hg.addColorStop(1, '#0f172a');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.moveTo(s * r * 0.42, -r * 0.72);
        ctx.quadraticCurveTo(s * r * 1.38, -r * 0.96, s * r * 0.86, -r * 1.56);
        ctx.quadraticCurveTo(s * r * 0.94, -r * 1.02, s * r * 0.26, -r * 0.88);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });
    } else if (type === 'popecrown') {
      // 帝国教皇：厚涂锻金三重帝国教皇高冕 + 镶嵌深红宝石 + 哥特金十字
      const pcG = ctx.createLinearGradient(-r * 0.9, -r * 1.5, r * 0.9, -r * 0.1);
      pcG.addColorStop(0, '#6e490b'); pcG.addColorStop(0.32, '#fff0b3'); pcG.addColorStop(0.62, '#c89226'); pcG.addColorStop(1, '#472c05');
      ctx.fillStyle = pcG;
      ctx.beginPath();
      ctx.moveTo(-r * 0.94, -r * 0.14);
      ctx.quadraticCurveTo(-r * 0.84, -r * 1.42, r * 0.06, -r * 1.58);
      ctx.quadraticCurveTo(r * 0.96, -r * 1.36, r * 0.94, -r * 0.14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 三重鎏金雕花冠环 + 冠缘金珠 + 深红宝石
      [-0.36, -0.74, -1.1].forEach((yy, idx) => {
        const w = (1.84 - idx * 0.36) * r;
        const rg = ctx.createLinearGradient(-w / 2, r * yy, w / 2, r * yy);
        rg.addColorStop(0, '#7a520d'); rg.addColorStop(0.38, '#fff4c2'); rg.addColorStop(0.7, '#d49a22'); rg.addColorStop(1, '#5c3b07');
        ctx.fillStyle = rg;
        ctx.fillRect(-w / 2, r * yy, w, r * 0.16);
        ctx.strokeRect(-w / 2, r * yy, w, r * 0.16);
        // 嵌中央红宝石
        ctx.save();
        ctx.fillStyle = '#c1121f';
        ctx.shadowColor = '#ff4d6d'; ctx.shadowBlur = 6;
        ctx.beginPath(); ctx.ellipse(r * 0.06, r * (yy + 0.08), r * 0.075, r * 0.055, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,220,220,0.85)';
        ctx.beginPath(); ctx.arc(r * 0.04, r * (yy + 0.065), r * 0.022, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      });
      // 顶部厚涂鎏金十字
      ctx.fillStyle = '#ffe599';
      ctx.fillRect(r * 0.0, -r * 1.9, r * 0.12, r * 0.36);
      ctx.strokeRect(r * 0.0, -r * 1.9, r * 0.12, r * 0.36);
      ctx.fillRect(-r * 0.12, -r * 1.8, r * 0.36, r * 0.11);
      ctx.strokeRect(-r * 0.12, -r * 1.8, r * 0.36, r * 0.11);
    } else {
      // 精简骑士铁盔（侍从 / 小怪）
      ctx.beginPath();
      ctx.arc(0, -r * 0.06, r * 1.04, Math.PI * 0.96, Math.PI * 2.02);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = trim;
      ctx.fillRect(-r * 0.96, -r * 0.24, r * 1.92, r * 0.11);
    }

    // 4. 面甲眼槽内凌厉发光表情（战意 / 怒吼 / 受击 / 胜利 / 死亡）
    drawVisorEyes(ctx, r, expr, eColor, t);

    // 5. 升阶 3~5 阶额外王者冠饰
    if (visual.crown === 'royal') {
      ctx.fillStyle = '#ffd700';
      ctx.strokeStyle = '#141018';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-r * 0.48, -r * 0.96);
      ctx.lineTo(-r * 0.56, -r * 1.42);
      ctx.lineTo(-r * 0.18, -r * 1.14);
      ctx.lineTo(0, -r * 1.5);
      ctx.lineTo(r * 0.18, -r * 1.14);
      ctx.lineTo(r * 0.56, -r * 1.42);
      ctx.lineTo(r * 0.48, -r * 0.96);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (visual.crown === 'horns') {
      ctx.fillStyle = '#ffbe0b';
      ctx.beginPath();
      ctx.moveTo(-r * 0.46, -r * 0.9);
      ctx.lineTo(-r * 0.92, -r * 1.42);
      ctx.lineTo(-r * 0.22, -r * 0.98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (visual.crown === 'spikes' || visual.crown === 'crest') {
      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.44);
      ctx.lineTo(-r * 0.2, -r * 0.98);
      ctx.lineTo(r * 0.2, -r * 0.98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 穿戴【头盔装备】专属顶饰（双角 / 王冠圣翼 / 额心镶宝，换不同头盔一眼看出差别！）
    if (gearHelmet && ghPal) {
      ctx.strokeStyle = 'rgba(12,10,16,0.92)';
      ctx.lineWidth = 1.8;
      if (gearHelmet.subtype === 'horned') {
        ctx.fillStyle = ghPal.hi;
        ctx.beginPath();
        ctx.moveTo(-r * 0.45, -r * 0.88);
        ctx.quadraticCurveTo(-r * 1.18, -r * 1.18, -r * 0.98, -r * 1.62);
        ctx.quadraticCurveTo(-r * 0.72, -r * 1.18, -r * 0.18, -r * 0.98);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(r * 0.45, -r * 0.86);
        ctx.quadraticCurveTo(r * 1.15, -r * 1.12, r * 0.96, -r * 1.56);
        ctx.quadraticCurveTo(r * 0.7, -r * 1.15, r * 0.22, -r * 0.96);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else if (gearHelmet.subtype === 'crowned' || gearHelmet.isArtifact) {
        ctx.fillStyle = ghPal.trim;
        ctx.beginPath();
        ctx.moveTo(-r * 0.52, -r * 0.96);
        ctx.lineTo(-r * 0.44, -r * 1.42);
        ctx.lineTo(-r * 0.14, -r * 1.16);
        ctx.lineTo(r * 0.08, -r * 1.54);
        ctx.lineTo(r * 0.3, -r * 1.16);
        ctx.lineTo(r * 0.56, -r * 1.38);
        ctx.lineTo(r * 0.52, -r * 0.96);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        drawHelmetWing(ctx, r * 0.92, ghPal.hi, ghPal.mid);
      } else if (gearHelmet.subtype === 'beaked') {
        ctx.fillStyle = ghPal.trim;
        ctx.beginPath();
        ctx.moveTo(r * 0.12, -r * 1.05);
        ctx.lineTo(r * 0.34, -r * 1.48);
        ctx.lineTo(r * 0.54, -r * 0.96);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      // 额心品质魔石
      ctx.save();
      ctx.fillStyle = ghPal.gem;
      ctx.shadowColor = ghPal.gem;
      ctx.shadowBlur = gearHelmet.isArtifact ? 12 : 7;
      ctx.beginPath();
      ctx.moveTo(r * 0.31, -r * 0.78);
      ctx.lineTo(r * 0.44, -r * 0.62);
      ctx.lineTo(r * 0.31, -r * 0.46);
      ctx.lineTo(r * 0.18, -r * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function drawHelmetWing(ctx, r, lightCol, darkCol) {
    ctx.save();
    const wg = ctx.createLinearGradient(-r * 1.3, -r * 1.2, -r * 0.3, -r * 0.2);
    wg.addColorStop(0, lightCol);
    wg.addColorStop(1, darkCol);
    ctx.fillStyle = wg;
    ctx.strokeStyle = '#141018';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-r * 0.34, -r * 0.52);
    ctx.quadraticCurveTo(-r * 1.28, -r * 1.45, -r * 1.32, -r * 0.58);
    ctx.lineTo(-r * 1.0, -r * 0.5);
    ctx.lineTo(-r * 1.16, -r * 0.24);
    ctx.quadraticCurveTo(-r * 0.65, -r * 0.18, -r * 0.38, -r * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawVisorEyes(ctx, r, expr, eColor, t) {
    ctx.save();
    const ey = 0;
    const lx = r * 0.08;
    const rx = r * 0.52;
    ctx.shadowColor = eColor;
    ctx.shadowBlur = expr === 'attack' || expr === 'cast' ? 14 : 7;
    ctx.lineCap = 'round';

    if (expr === 'hurt') {
      ctx.strokeStyle = '#ffccd5';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(lx - 5, ey - 5); ctx.lineTo(lx + 4, ey); ctx.lineTo(lx - 5, ey + 5);
      ctx.moveTo(rx + 5, ey - 5); ctx.lineTo(rx - 4, ey); ctx.lineTo(rx + 5, ey + 5);
      ctx.stroke();
    } else if (expr === 'dead') {
      ctx.strokeStyle = '#94a3b8';
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2.4;
      [lx, rx].forEach((ex) => {
        ctx.beginPath();
        ctx.moveTo(ex - 4, ey - 4); ctx.lineTo(ex + 4, ey + 4);
        ctx.moveTo(ex + 4, ey - 4); ctx.lineTo(ex - 4, ey + 4);
        ctx.stroke();
      });
    } else if (expr === 'victory') {
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.8;
      [lx, rx].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, ey + 2, r * 0.1, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      });
    } else {
      // 3A 凌厉发光面甲双眸（带怒眉角度）
      ctx.fillStyle = expr === 'cast' ? '#72efdd' : eColor;
      const hScale = expr === 'attack' ? 0.075 : 0.095;
      // 左眼（斜切锐利战意眼）
      ctx.beginPath();
      ctx.moveTo(lx - r * 0.12, ey - r * hScale);
      ctx.lineTo(lx + r * 0.12, ey - r * 0.02);
      ctx.lineTo(lx + r * 0.08, ey + r * hScale);
      ctx.lineTo(lx - r * 0.1, ey + r * 0.04);
      ctx.closePath();
      ctx.fill();
      // 右眼
      ctx.beginPath();
      ctx.moveTo(rx + r * 0.12, ey - r * hScale);
      ctx.lineTo(rx - r * 0.12, ey - r * 0.02);
      ctx.lineTo(rx - r * 0.08, ey + r * hScale);
      ctx.lineTo(rx + r * 0.1, ey + r * 0.04);
      ctx.closePath();
      ctx.fill();
      // 瞳心白光点
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(lx + 1, ey, r * 0.032, 0, Math.PI * 2);
      ctx.arc(rx - 1, ey, r * 0.032, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // ---- 悬空立体装甲圆球手（Rayman / Kirby 风格悬空圆点手，带金属立体高光！） ----
  function drawFloatingHandOrb(ctx, hx, hy, hr, color, accent, visual, hitFlash) {
    ctx.save();
    ctx.translate(hx, hy);
    const hg = ctx.createRadialGradient(-hr * 0.32, -hr * 0.32, hr * 0.1, 0, 0, hr * 1.05);
    if (hitFlash > 0) {
      hg.addColorStop(0, '#ffffff');
      hg.addColorStop(1, '#ff758f');
    } else {
      hg.addColorStop(0, '#f8fafc');
      hg.addColorStop(0.45, shade(color, 26));
      hg.addColorStop(1, shade(color, -45));
    }
    ctx.fillStyle = hg;
    ctx.strokeStyle = 'rgba(12,10,16,0.92)';
    ctx.lineWidth = Math.max(1.5, hr * 0.18);
    ctx.beginPath();
    ctx.arc(0, 0, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 护手金边高光点
    ctx.fillStyle = (visual && visual.helmTrim) || accent || '#ffd166';
    ctx.beginPath();
    ctx.arc(-hr * 0.28, -hr * 0.28, hr * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ---- 浮空精雕职业兵器 + 悬空圆手握柄（支持穿戴武器与 6 档圣衣重铸结构！） ----
  function drawFloatingWeapon(ctx, r, weapon, accent, visual, eyeCol, tier, t, weaponSwing, bodyColor, hitFlash, gearWeapon, activeSkin) {
    ctx.save();
    const skinRank = activeSkin ? (activeSkin.rank || 1) : 1;
    const bob = Math.sin(t * 4.2) * 3.5;
    const sc = (1 + (tier - 1) * 0.055) * (1 + Math.max(0, skinRank - 1) * 0.048);
    ctx.translate(r * 1.04 + (weaponSwing > 0 ? weaponSwing * 14 : 0), r * 0.16 + bob);
    if (weaponSwing) ctx.rotate(weaponSwing * 1.15);
    ctx.scale(sc, sc);

    const gwPal = gearWeapon ? gearWeapon.palette : null;
    const glow = (gwPal && (gearWeapon.rarity === 'gold' || gearWeapon.rarity === 'diamond' || gearWeapon.rarity === 'star' || gearWeapon.isArtifact) ? gwPal.gem : null)
      || visual.weaponGlow || (tier >= 2 ? eyeCol : null);
    if (glow) {
      ctx.shadowColor = glow;
      ctx.shadowBlur = (gearWeapon && gearWeapon.isArtifact) || tier >= 4 ? 18 : 10;
    }

    ctx.strokeStyle = 'rgba(12,10,16,0.92)';
    ctx.lineWidth = 2;
    ctx.lineJoin = 'round';

    // 若已穿戴【武器装备】，按该武器实际品类 + 7 档材质实时绘制！
    if (gearWeapon && gwPal) {
      const sub = gearWeapon.subtype;
      if (sub === 'axe') {
        ctx.rotate(-0.24);
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(-r * 0.08, -r * 1.55, r * 0.16, r * 2.0);
        ctx.strokeRect(-r * 0.08, -r * 1.55, r * 0.16, r * 2.0);
        const ag = ctx.createLinearGradient(-r * 0.72, -r * 1.5, r * 0.72, -r * 0.75);
        ag.addColorStop(0, gwPal.hi); ag.addColorStop(0.5, gwPal.mid); ag.addColorStop(1, gwPal.dark);
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.moveTo(0, -r * 1.48);
        ctx.quadraticCurveTo(r * 0.76, -r * 1.62, r * 0.78, -r * 1.05);
        ctx.quadraticCurveTo(r * 0.56, -r * 0.65, r * 0.08, -r * 0.82);
        ctx.lineTo(-r * 0.08, -r * 0.82);
        ctx.quadraticCurveTo(-r * 0.56, -r * 0.65, -r * 0.78, -r * 1.05);
        ctx.quadraticCurveTo(-r * 0.76, -r * 1.62, 0, -r * 1.48);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = gwPal.gem;
        ctx.beginPath(); ctx.arc(0, -r * 1.18, r * 0.13, 0, Math.PI * 2); ctx.fill();
      } else if (sub === 'hammer') {
        ctx.rotate(-0.24);
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(-r * 0.08, -r * 1.32, r * 0.16, r * 1.78);
        ctx.strokeRect(-r * 0.08, -r * 1.32, r * 0.16, r * 1.78);
        const hg = ctx.createLinearGradient(-r * 0.56, -r * 1.66, r * 0.56, -r * 1.0);
        hg.addColorStop(0, gwPal.hi); hg.addColorStop(0.5, gwPal.mid); hg.addColorStop(1, gwPal.dark);
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.roundRect(-r * 0.56, -r * 1.64, r * 1.12, r * 0.62, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = gwPal.trim;
        ctx.fillRect(-r * 0.14, -r * 1.68, r * 0.28, r * 0.7);
        ctx.strokeRect(-r * 0.14, -r * 1.68, r * 0.28, r * 0.7);
        ctx.fillStyle = gwPal.gem;
        ctx.beginPath(); ctx.arc(0, -r * 1.33, r * 0.13, 0, Math.PI * 2); ctx.fill();
      } else if (sub === 'spear') {
        ctx.rotate(0.18);
        ctx.fillStyle = '#5c3a21';
        ctx.fillRect(-r * 0.78, -r * 0.06, r * 1.75, r * 0.12);
        ctx.strokeRect(-r * 0.78, -r * 0.06, r * 1.75, r * 0.12);
        // 绯红/品质战旗
        ctx.fillStyle = gwPal.gem;
        ctx.beginPath();
        ctx.moveTo(r * 0.56, r * 0.06);
        ctx.lineTo(r * 0.34, r * 0.44 + Math.sin(t * 7) * 3);
        ctx.lineTo(r * 0.14, r * 0.28);
        ctx.lineTo(r * 0.04, r * 0.06);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        // 枪头
        const sg = ctx.createLinearGradient(r * 0.85, -r * 0.2, r * 1.9, r * 0.2);
        sg.addColorStop(0, gwPal.hi); sg.addColorStop(0.55, gwPal.mid); sg.addColorStop(1, gwPal.dark);
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(r * 0.86, -r * 0.2); ctx.lineTo(r * 1.92, 0); ctx.lineTo(r * 0.86, r * 0.2);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = gwPal.trim;
        ctx.fillRect(r * 0.78, -r * 0.24, r * 0.12, r * 0.48);
      } else if (sub === 'scythe') {
        ctx.rotate(-0.22);
        ctx.fillStyle = '#3d281f';
        ctx.fillRect(-r * 0.07, -r * 1.52, r * 0.14, r * 1.95);
        ctx.strokeRect(-r * 0.07, -r * 1.52, r * 0.14, r * 1.95);
        const cg = ctx.createLinearGradient(0, -r * 1.65, r * 1.05, -r * 0.5);
        cg.addColorStop(0, gwPal.hi); cg.addColorStop(0.55, gwPal.mid); cg.addColorStop(1, gwPal.dark);
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.moveTo(-r * 0.12, -r * 1.48);
        ctx.quadraticCurveTo(r * 1.08, -r * 1.66, r * 0.92, -r * 0.52);
        ctx.quadraticCurveTo(r * 0.48, -r * 1.12, -r * 0.08, -r * 1.05);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = gwPal.gem;
        ctx.beginPath(); ctx.arc(0, -r * 1.35, r * 0.13, 0, Math.PI * 2); ctx.fill();
      } else if (sub === 'staff') {
        ctx.rotate(-0.22);
        ctx.fillStyle = gwPal.dark;
        ctx.fillRect(-r * 0.07, -r * 1.25, r * 0.14, r * 1.72);
        ctx.strokeRect(-r * 0.07, -r * 1.25, r * 0.14, r * 1.72);
        ctx.strokeStyle = gwPal.trim;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, -r * 1.48, r * 0.34, 0.2 * Math.PI, 0.8 * Math.PI, true); ctx.stroke();
        ctx.fillStyle = gwPal.gem;
        ctx.shadowColor = gwPal.gem;
        ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.arc(0, -r * 1.5 + Math.sin(t * 6) * 3, r * 0.24, 0, Math.PI * 2); ctx.fill();
      } else if (sub === 'rapier') {
        ctx.rotate(-0.28);
        const rg = ctx.createLinearGradient(-r * 0.1, -r * 1.9, r * 0.1, 0);
        rg.addColorStop(0, gwPal.hi); rg.addColorStop(0.6, gwPal.mid); rg.addColorStop(1, gwPal.dark);
        ctx.fillStyle = rg;
        ctx.beginPath(); ctx.moveTo(-r * 0.08, 0); ctx.lineTo(0, -r * 1.98); ctx.lineTo(r * 0.08, 0); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = gwPal.trim; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.ellipse(0, r * 0.05, r * 0.3, r * 0.16, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = gwPal.gem;
        ctx.beginPath(); ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2); ctx.fill();
      } else {
        // 斩马巨剑（按装备 7 档材质双面刃！）
        ctx.rotate(-0.28);
        ctx.fillStyle = gwPal.hi;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-r * 0.2, -r * 1.56); ctx.lineTo(0, -r * 1.95); ctx.closePath(); ctx.fill();
        ctx.fillStyle = gwPal.mid;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.2, -r * 1.56); ctx.lineTo(0, -r * 1.95); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-r * 0.17, 0); ctx.lineTo(-r * 0.2, -r * 1.56); ctx.lineTo(0, -r * 1.95); ctx.lineTo(r * 0.2, -r * 1.56); ctx.lineTo(r * 0.17, 0); ctx.closePath(); ctx.stroke();
        ctx.fillStyle = gwPal.trim;
        ctx.fillRect(-r * 0.42, -r * 0.06, r * 0.84, r * 0.16);
        ctx.strokeRect(-r * 0.42, -r * 0.06, r * 0.84, r * 0.16);
        ctx.fillStyle = gwPal.gem;
        ctx.beginPath(); ctx.arc(0, r * 0.02, r * 0.12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#4a2c1d';
        ctx.fillRect(-r * 0.08, r * 0.1, r * 0.16, r * 0.38);
        ctx.strokeRect(-r * 0.08, r * 0.1, r * 0.16, r * 0.38);
      }
      // 右侧悬空圆点手握柄
      ctx.shadowBlur = 0;
      drawFloatingHandOrb(ctx, 0, r * 0.14, r * 0.21, bodyColor || '#94a3b8', accent, visual, hitFlash || 0);
      ctx.restore();
      return;
    }

    if (weapon === 'greatsword' || weapon === 'darkblade' || weapon === 'bloodblade' || weapon === 'ghostblade') {
      ctx.rotate(-0.28);
      const leftCol = weapon === 'darkblade' ? '#c77dff' : weapon === 'bloodblade' ? '#ff4d6d' : weapon === 'ghostblade' ? '#90e0ef' : '#f8fafc';
      const rightCol = weapon === 'darkblade' ? '#3c096c' : weapon === 'bloodblade' ? '#800f2f' : weapon === 'ghostblade' ? '#0077b6' : '#94a3b8';
      ctx.fillStyle = leftCol;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-r * 0.16, -r * 1.48); ctx.lineTo(0, -r * 1.82); ctx.closePath(); ctx.fill();
      ctx.fillStyle = rightCol;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.16, -r * 1.48); ctx.lineTo(0, -r * 1.82); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-r * 0.14, 0); ctx.lineTo(-r * 0.16, -r * 1.48); ctx.lineTo(0, -r * 1.82); ctx.lineTo(r * 0.16, -r * 1.48); ctx.lineTo(r * 0.14, 0); ctx.closePath(); ctx.stroke();
      // 鎏金雕花护手
      ctx.fillStyle = '#e9c46a';
      ctx.fillRect(-r * 0.36, -r * 0.05, r * 0.72, r * 0.14);
      ctx.strokeRect(-r * 0.36, -r * 0.05, r * 0.72, r * 0.14);
      ctx.fillStyle = '#4a2c1d';
      ctx.fillRect(-r * 0.08, r * 0.09, r * 0.16, r * 0.38);
      ctx.strokeRect(-r * 0.08, r * 0.09, r * 0.16, r * 0.38);
    } else if (weapon === 'runeblade') {
      ctx.rotate(-0.26);
      const bg = ctx.createLinearGradient(0, 0, 0, -r * 1.7);
      bg.addColorStop(0, '#3b5bdb');
      bg.addColorStop(1, visual.weaponGlow || '#72efdd');
      ctx.fillStyle = bg;
      ctx.beginPath(); ctx.moveTo(-r * 0.13, 0); ctx.lineTo(-r * 0.15, -r * 1.38); ctx.lineTo(0, -r * 1.72); ctx.lineTo(r * 0.15, -r * 1.38); ctx.lineTo(r * 0.13, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      // 浮空魔晶球
      ctx.fillStyle = '#72efdd';
      ctx.beginPath(); ctx.arc(r * 0.34, -r * 0.92 + Math.sin(t * 7) * 4, r * 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-r * 0.3, -r * 0.05, r * 0.6, r * 0.12);
      ctx.strokeRect(-r * 0.3, -r * 0.05, r * 0.6, r * 0.12);
    } else if (weapon === 'banner') {
      ctx.fillStyle = '#5c4033';
      ctx.fillRect(-r * 0.06, -r * 1.8, r * 0.12, r * 2.2);
      ctx.strokeRect(-r * 0.06, -r * 1.8, r * 0.12, r * 2.2);
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.moveTo(0, -r * 2.12); ctx.lineTo(-r * 0.14, -r * 1.8); ctx.lineTo(r * 0.14, -r * 1.8); ctx.closePath(); ctx.fill(); ctx.stroke();
      const wv = Math.sin(t * 6) * 5;
      ctx.fillStyle = visual.plume || '#b81d24';
      ctx.beginPath();
      ctx.moveTo(r * 0.06, -r * 1.72);
      ctx.quadraticCurveTo(r * 0.58, -r * 1.66 + wv, r * 1.0, -r * 1.56 - wv * 0.5);
      ctx.lineTo(r * 0.82, -r * 1.28);
      ctx.lineTo(r * 1.0, -r * 1.0 + wv * 0.5);
      ctx.quadraticCurveTo(r * 0.58, -r * 1.04 + wv, r * 0.06, -r * 0.98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(r * 0.3, -r * 1.56, r * 0.1, r * 0.36);
      ctx.fillRect(r * 0.18, -r * 1.44, r * 0.34, r * 0.1);
    } else if (weapon === 'towershield') {
      ctx.translate(-r * 0.12, r * 0.04);
      const sg = ctx.createLinearGradient(-r * 0.44, -r * 0.8, r * 0.44, r * 0.8);
      sg.addColorStop(0, '#1e293b');
      sg.addColorStop(0.45, '#cbd5e1');
      sg.addColorStop(1, '#1f7a6f');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(-r * 0.44, -r * 0.78);
      ctx.lineTo(r * 0.44, -r * 0.78);
      ctx.lineTo(r * 0.46, r * 0.22);
      ctx.quadraticCurveTo(0, r * 0.92, 0, r * 0.92);
      ctx.quadraticCurveTo(0, r * 0.92, -r * 0.46, r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = visual.helmTrim || '#ffd166';
      ctx.fillRect(-r * 0.08, -r * 0.66, r * 0.16, r * 1.22);
      ctx.fillRect(-r * 0.32, -r * 0.18, r * 0.64, r * 0.16);
    } else if (weapon === 'lance') {
      ctx.rotate(0.14);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath(); ctx.moveTo(-r * 0.56, -r * 0.19); ctx.lineTo(r * 1.62, 0); ctx.lineTo(-r * 0.56, r * 0.19); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 4; i++) {
        const lx = -r * 0.25 + i * r * 0.36;
        ctx.beginPath(); ctx.moveTo(lx, -r * 0.12 + i * 1.4); ctx.lineTo(lx + r * 0.12, r * 0.12 - i * 1.4); ctx.stroke();
      }
      ctx.strokeStyle = '#141018';
      ctx.fillStyle = '#e9c46a';
      ctx.beginPath(); ctx.arc(-r * 0.56, 0, r * 0.25, -Math.PI / 2, Math.PI / 2); ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (weapon === 'warhammer') {
      ctx.rotate(-0.24);
      ctx.fillStyle = '#6c4932';
      ctx.fillRect(-r * 0.08, -r * 1.2, r * 0.16, r * 1.56);
      ctx.strokeRect(-r * 0.08, -r * 1.2, r * 0.16, r * 1.56);
      const hg = ctx.createLinearGradient(-r * 0.45, -r * 1.55, r * 0.45, -r * 1.0);
      hg.addColorStop(0, '#fff4cc');
      hg.addColorStop(0.5, '#ffd166');
      hg.addColorStop(1, '#b8860b');
      ctx.fillStyle = hg;
      ctx.beginPath(); ctx.roundRect(-r * 0.46, -r * 1.54, r * 0.92, r * 0.54, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-r * 0.06, -r * 1.42, r * 0.12, r * 0.32);
      ctx.fillRect(-r * 0.18, -r * 1.32, r * 0.36, r * 0.12);
    } else if (weapon === 'scythe' || weapon === 'greataxe') {
      ctx.rotate(-0.24);
      ctx.fillStyle = '#3d281f';
      ctx.fillRect(-r * 0.07, -r * 1.35, r * 0.14, r * 1.72);
      ctx.strokeRect(-r * 0.07, -r * 1.35, r * 0.14, r * 1.72);
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.35);
      ctx.quadraticCurveTo(r * 0.88, -r * 1.45, r * 0.72, -r * 0.52);
      ctx.quadraticCurveTo(r * 0.35, -r * 0.95, 0, -r * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (weapon === 'alchemyflask') {
      // 炼金术士：厚涂 3D 玻璃烧瓶 + 沸腾翡翠魔药 + 动态升腾气泡 + 瓶口黄铜塞
      ctx.rotate(-0.16);
      // 瓶身玻璃暗底与荧光翠液
      const flG = ctx.createRadialGradient(-r * 0.12, -r * 0.48, r * 0.05, 0, -r * 0.4, r * 0.48);
      flG.addColorStop(0, 'rgba(220,255,235,0.45)');
      flG.addColorStop(0.65, 'rgba(20,55,40,0.68)');
      flG.addColorStop(1, 'rgba(10,25,18,0.88)');
      ctx.fillStyle = flG;
      ctx.beginPath(); ctx.arc(0, -r * 0.4, r * 0.46, 0, Math.PI * 2); ctx.fill();
      // 发光沸腾翡翠药液
      ctx.save();
      ctx.beginPath(); ctx.arc(0, -r * 0.4, r * 0.41, 0, Math.PI * 2); ctx.clip();
      const liqG = ctx.createLinearGradient(0, -r * 0.5, 0, r * 0.05);
      liqG.addColorStop(0, '#9ef01a'); liqG.addColorStop(0.45, '#38b000'); liqG.addColorStop(1, '#004b23');
      ctx.fillStyle = liqG;
      ctx.shadowColor = '#52e078'; ctx.shadowBlur = 10;
      ctx.fillRect(-r * 0.5, -r * 0.42 + Math.sin(t * 5) * 2.5, r, r * 0.65);
      // 上升亮绿气泡
      ctx.fillStyle = '#e8ffd6';
      for (let i = 0; i < 3; i++) {
        const bp = (t * 1.4 + i * 0.34) % 1;
        ctx.beginPath(); ctx.arc((i - 1) * r * 0.14, -r * 0.12 - bp * r * 0.34, r * (0.045 + (1 - bp) * 0.02), 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
      // 玻璃外缘与月牙反光
      ctx.strokeStyle = 'rgba(224,251,252,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -r * 0.4, r * 0.46, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.beginPath(); ctx.ellipse(-r * 0.18, -r * 0.56, r * 0.09, r * 0.18, 0.5, 0, Math.PI * 2); ctx.fill();
      // 瓶颈与黄铜塞
      ctx.fillStyle = '#c89b3c';
      ctx.fillRect(-r * 0.15, -r * 1.08, r * 0.3, r * 0.28);
      ctx.strokeStyle = '#141018'; ctx.strokeRect(-r * 0.15, -r * 1.08, r * 0.3, r * 0.28);
    } else if (weapon === 'holystaff') {
      // 牧师：厚涂鎏金哥特圣杖 + 切面发光青晶十字
      ctx.rotate(-0.18);
      const stG = ctx.createLinearGradient(-r * 0.08, 0, r * 0.08, 0);
      stG.addColorStop(0, '#6e490b'); stG.addColorStop(0.45, '#fff0b3'); stG.addColorStop(1, '#7a520d');
      ctx.fillStyle = stG;
      ctx.fillRect(-r * 0.075, -r * 1.44, r * 0.15, r * 1.86);
      ctx.strokeRect(-r * 0.075, -r * 1.44, r * 0.15, r * 1.86);
      // 哥特金花托与发光青晶十字
      ctx.save();
      ctx.fillStyle = '#72efdd'; ctx.shadowColor = '#72efdd'; ctx.shadowBlur = 14;
      ctx.fillRect(-r * 0.09, -r * 1.92, r * 0.18, r * 0.62);
      ctx.fillRect(-r * 0.28, -r * 1.72, r * 0.56, r * 0.16);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
      ctx.strokeRect(-r * 0.09, -r * 1.92, r * 0.18, r * 0.62);
      ctx.strokeRect(-r * 0.28, -r * 1.72, r * 0.56, r * 0.16);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(0, -r * 1.64, r * 0.08, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (weapon === 'voidblade') {
      // 无妄骑士：厚涂玄黑断界魔刃 + 炽亮青蓝能量刃锋与血槽
      ctx.rotate(-0.26);
      ctx.save();
      ctx.shadowColor = '#00f5d4'; ctx.shadowBlur = 16;
      const vbG = ctx.createLinearGradient(-r * 0.25, -r * 1.8, r * 0.25, 0);
      vbG.addColorStop(0, '#00f5d4'); vbG.addColorStop(0.28, '#1a2236'); vbG.addColorStop(0.72, '#0b0e18'); vbG.addColorStop(1, '#00f5d4');
      ctx.fillStyle = vbG;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.92);
      ctx.lineTo(r * 0.25, -r * 1.32);
      ctx.lineTo(r * 0.16, r * 0.08);
      ctx.lineTo(-r * 0.16, r * 0.08);
      ctx.lineTo(-r * 0.25, -r * 1.32);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#72efdd'; ctx.lineWidth = 1.8; ctx.stroke();
      // 中央炽白电弧能量血槽
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.moveTo(0, -r * 1.76); ctx.lineTo(0, -r * 0.06); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#2d3748';
      ctx.strokeStyle = '#141018';
      ctx.beginPath();
      ctx.moveTo(-r * 0.42, r * 0.04); ctx.lineTo(0, -r * 0.1); ctx.lineTo(r * 0.42, r * 0.04); ctx.lineTo(0, r * 0.16);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (weapon === 'judgestaff') {
      // 帝国教皇：厚涂锻金十二芒太阳日轮圣杖 + 琥珀核心太阳石
      ctx.rotate(-0.16);
      const jsG = ctx.createLinearGradient(-r * 0.09, 0, r * 0.09, 0);
      jsG.addColorStop(0, '#5e3c07'); jsG.addColorStop(0.45, '#fff0b3'); jsG.addColorStop(1, '#6e490b');
      ctx.fillStyle = jsG;
      ctx.fillRect(-r * 0.08, -r * 1.46, r * 0.16, r * 1.9);
      ctx.strokeRect(-r * 0.08, -r * 1.46, r * 0.16, r * 1.9);
      // 十二芒黄金日轮尖刺
      ctx.save();
      ctx.translate(0, -r * 1.62);
      ctx.fillStyle = '#ffd166'; ctx.shadowColor = '#ffbe0b'; ctx.shadowBlur = 12;
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const tipR = i % 2 === 0 ? r * 0.56 : r * 0.42;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a - 0.14) * r * 0.28, Math.sin(a - 0.14) * r * 0.28);
        ctx.lineTo(Math.cos(a) * tipR, Math.sin(a) * tipR);
        ctx.lineTo(Math.cos(a + 0.14) * r * 0.28, Math.sin(a + 0.14) * r * 0.28);
        ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = '#fff0b3'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.stroke();
      const sunOrb = ctx.createRadialGradient(-r * 0.06, -r * 0.06, r * 0.02, 0, 0, r * 0.18);
      sunOrb.addColorStop(0, '#ffffff'); sunOrb.addColorStop(0.45, '#ffbe0b'); sunOrb.addColorStop(1, '#c1121f');
      ctx.fillStyle = sunOrb;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.18, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    } else if (weapon === 'voidorb' || weapon === 'soulflame' || weapon === 'acid' || weapon === 'staff') {
      ctx.fillStyle = eyeCol;
      ctx.shadowColor = eyeCol;
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, -r * 0.55 + Math.sin(t * 6) * 4, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    } else {
      // 虫族毒刺 / 镰牙
      ctx.rotate(0.2);
      ctx.fillStyle = '#9ef01a';
      ctx.beginPath();
      ctx.moveTo(-r * 0.2, -r * 0.16);
      ctx.lineTo(r * 0.85, 0);
      ctx.lineTo(-r * 0.2, r * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // 圣衣皮肤六阶实体护手、宝石星盘与伴生浮空副刃
    if (activeSkin && (activeSkin.rank || 1) >= 2 && (hitFlash || 0) <= 0) {
      drawSkinWeaponUpgrade(ctx, r, activeSkin, t);
    }

    // 右侧悬空圆点手（稳稳握在兵器握柄处，随武器旋转挥舞！）
    ctx.shadowBlur = 0;
    drawFloatingHandOrb(ctx, 0, r * 0.14, r * 0.21, bodyColor || '#94a3b8', accent, visual, hitFlash || 0);

    ctx.restore();
  }

  // ---- 角色血条、状态与怪物特性徽章（含鬼魂复活次数 / 吸血率 / 意图） ----
  function drawUnitHUD(ctx, unit, x, y, radius, isPlayer) {
    const barW = Math.max(82, radius * 2.25);
    const barH = 10;
    const barX = x - barW / 2;
    const barY = y + radius + 9;

    // 名称（敌方位于韧性条下方，紧贴桥沿且彻底告别重叠！）
    const nameY = !isPlayer && unit.maxStagger > 0 ? barY + 29 : barY + 22;
    ctx.save();
    ctx.font = 'bold 12px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.85)';
    ctx.fillText(unit.name, x + 1, nameY + 1);
    ctx.fillStyle = unit.isBoss ? '#ffd166' : '#f4efe6';
    ctx.fillText(unit.name, x, nameY);

    // 锻铁血条框
    ctx.fillStyle = 'rgba(10,8,15,0.88)';
    ctx.strokeStyle = unit.isBoss ? '#d4a017' : '#4a4058';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(barX - 2, barY - 2, barW + 4, barH + 4, 5);
    ctx.fill();
    ctx.stroke();

    const hpPct = clamp(unit.hp / unit.maxHp, 0, 1);
    const hpGrad = ctx.createLinearGradient(barX, barY, barX + barW, barY);
    if (isPlayer) {
      hpGrad.addColorStop(0, hpPct > 0.35 ? '#2d6a4f' : '#9d0208');
      hpGrad.addColorStop(1, hpPct > 0.35 ? '#52b788' : '#ff4d6d');
    } else {
      hpGrad.addColorStop(0, unit.isBoss ? '#800f2f' : '#9b2226');
      hpGrad.addColorStop(1, unit.isBoss ? '#ff4d6d' : '#e76f51');
    }
    ctx.fillStyle = hpGrad;
    if (hpPct > 0) {
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW * hpPct, barH, 3);
      ctx.fill();
    }

    if (unit.shield > 0) {
      const shPct = clamp(unit.shield / unit.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(114,239,221,0.9)';
      ctx.fillRect(barX, barY, barW * shPct, 3.5);
    }

    ctx.font = 'bold 10px Consolas, monospace';
    ctx.fillStyle = '#ffffff';
    const hpTxt = `${Math.ceil(unit.hp)}/${Math.ceil(unit.maxHp)}${unit.shield > 0 ? ` (+${Math.ceil(unit.shield)})` : ''}`;
    ctx.fillText(hpTxt, x, barY + 9);

    // 敌方金色「破防韧性槽」（位于血条与名字之间，整齐分层零遮挡！）
    let badgeOffsetY = 38;
    if (!isPlayer && unit.maxStagger > 0) {
      const sy = barY + barH + 4;
      const sh = 5;
      const broken = unit.brokenTurns > 0;
      ctx.fillStyle = 'rgba(12,10,18,0.88)';
      ctx.fillRect(barX, sy, barW, sh);
      if (broken) {
        ctx.fillStyle = '#ff4d6d';
        ctx.fillRect(barX, sy, barW, sh);
        ctx.font = '900 10px "Microsoft YaHei", sans-serif';
        ctx.fillStyle = '#ffd166';
        ctx.fillText('⚡ BREAK 易伤+50%', x, barY - 6);
      } else {
        const segW = barW / unit.maxStagger;
        for (let i = 0; i < unit.maxStagger; i++) {
          ctx.fillStyle = i < unit.stagger ? '#ffd166' : 'rgba(255,209,102,0.16)';
          ctx.fillRect(barX + i * segW + 0.8, sy + 0.6, Math.max(2, segW - 1.6), sh - 1.2);
        }
      }
      badgeOffsetY = 43;
    }

    // 特性/异常徽章
    const badges = [];
    if (!isPlayer && unit.traits) {
      if (unit.isNemesis) badges.push({ text: '🔥宿敌', bg: '#d00000' });
      if (unit.stance === 'radiant') badges.push({ text: '☀️圣光减伤', bg: '#b5830a' });
      if (unit.stance === 'eclipse') badges.push({ text: '🌑日蚀狂暴', bg: '#5a189a' });
      if (unit.isEgg) badges.push({ text: `🥚${unit.hatchTurns || 1}回合${unit.eggStack > 1 ? `×${unit.eggStack}` : ''}`, bg: unit.isBossEgg ? '#7209b7' : '#386641' });
      if (unit.isThrall) badges.push({ text: '🛡️代伤', bg: '#9d0208' });
      if (unit.traits.ghost) badges.push({ text: `👻${unit.revivesUsed || 0}/${unit.traits.maxRevives || 3}`, bg: '#1d4e89' });
      if (unit.isGhostSoldier) badges.push({ text: '👻鬼兵', bg: '#235789' });
      if (unit.traits.vampire && !unit.isThrall) {
        const vr = unit._liveVampRatio || unit.traits.vampRatio || 0.6;
        badges.push({ text: `🩸吸${Math.round(vr * 100)}%`, bg: '#800f2f' });
      }
      if (unit.traits.abyss) badges.push({ text: '👁️侵蚀', bg: '#5a189a' });
      if (unit.traits.swarm && !unit.isEgg) badges.push({ text: `🥚产${unit.traits.eggPerTurn || 1}卵`, bg: '#2d6a4f' });
    }
    if (unit.statuses) {
      if (unit.statuses.vuln > 0) badges.push({ text: `破甲${unit.statuses.vuln}`, bg: '#e63946' });
      if (unit.statuses.burn > 0) badges.push({ text: `灼烧${unit.statuses.burn}`, bg: '#e85d04' });
      if (unit.statuses.bleed > 0) badges.push({ text: `流血${unit.statuses.bleed}`, bg: '#9d0208' });
      if (unit.statuses.poison > 0) badges.push({ text: `中毒${unit.statuses.poison}`, bg: '#7209b7' });
      if (unit.statuses.curse > 0) badges.push({ text: `诅咒${unit.statuses.curse}`, bg: '#3c096c' });
      if (unit.statuses.sleep > 0) badges.push({ text: '💤沉睡', bg: '#7209b7' });
      if (unit.statuses.grievous > 0) badges.push({ text: `🩸重伤${unit.statuses.grievous}`, bg: '#c1121f' });
      if (unit.statuses.sin > 0) badges.push({ text: `⚖️罪${unit.statuses.sin}`, bg: '#b5830a' });
      if (unit.statuses.stun > 0) badges.push({ text: unit.statuses.stunType === 'freeze' ? '❄️冻结' : unit.statuses.stunType === 'sleep' ? '💤沉睡' : '💫眩晕', bg: '#0096c7' });
      if (unit.statuses.thorns > 0) badges.push({ text: `荆棘${unit.statuses.thorns}`, bg: '#2a9d8f' });
      if (unit.statuses.evade > 0) badges.push({ text: `闪避${unit.statuses.evade}`, bg: '#4361ee' });
      if (unit.statuses.fury > 0) badges.push({ text: '🔥狂暴', bg: '#ff5400' });
    }
    if (badges.length > 0) {
      const show = badges.slice(0, 4);
      let bx = x - (show.length * 48) / 2 + 24;
      const by = barY + (typeof badgeOffsetY === 'number' ? badgeOffsetY : 38);
      ctx.font = 'bold 9.5px "Microsoft YaHei", sans-serif';
      show.forEach((b) => {
        ctx.fillStyle = b.bg;
        ctx.beginPath();
        ctx.roundRect(bx - 22, by - 9, 44, 16, 4);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(b.text, bx, by + 2.5);
        bx += 48;
      });
    }

    // 敌人头顶行动意图牌
    if (!isPlayer && unit.hp > 0 && unit.nextIntent) {
      const intent = unit.nextIntent;
      const iy = y - radius - 38;
      ctx.font = 'bold 11.5px "Microsoft YaHei", sans-serif';
      const tw = ctx.measureText(intent.label).width + 18;
      ctx.fillStyle = intent.bg || 'rgba(18,14,26,0.92)';
      ctx.strokeStyle = intent.border || '#ffd166';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(x - tw / 2, iy - 12, tw, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(intent.label, x, iy + 4);
    }

    ctx.restore();
  }

  // ---- 预览画布（选职业与升阶卡片，高清 DPR） ----
  function renderPreview(canvas, cfg) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssW = canvas.clientWidth || 110;
    const cssH = canvas.clientHeight || 110;
    if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    // 暗黑光晕底盘
    const bg = ctx.createRadialGradient(cssW / 2, cssH / 2, 4, cssW / 2, cssH / 2, cssW * 0.5);
    bg.addColorStop(0, (cfg.eyeColor || '#ffd166') + '2c');
    bg.addColorStop(1, 'rgba(12,10,18,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cssW / 2, cssH / 2, cssW * 0.5, 0, Math.PI * 2);
    ctx.fill();

    // v29.2：神话档（如焚天日蚀巨像）在展柜画布内微缩至 0.86× 并下移中心，保证剑尖与日蚀天冕完整不贴边
    const skinRank = (cfg.skin && cfg.skin.rank) ? cfg.skin.rank : 0;
    const isMythicPreview = skinRank >= 6;
    const previewScale = isMythicPreview ? 0.86 : 1.0;

    drawKnightOrb(ctx, {
      x: cssW * (isMythicPreview ? 0.46 : 0.45),
      y: cssH * (isMythicPreview ? 0.61 : 0.58),
      radius: Math.min(cssW, cssH) * 0.25 * previewScale,
      color: cfg.color,
      accent: cfg.accent,
      eyeColor: cfg.eyeColor,
      helmet: cfg.helmet,
      weapon: cfg.weapon,
      expression: cfg.expression || 'normal',
      facing: 1,
      t: cfg.t || 0.5,
      visual: cfg.visual || {},
      gearVisual: cfg.gearVisual || null,
      tier: cfg.tier || 1,
      setAura: cfg.setAura || null,
      skin: cfg.skin || null,
      skinOverride: cfg.skinOverride !== false,
    });
  }

    // ---- 主战场全屏高清帧渲染（自适应 100vw × 100vh 满画幅电影视口 + 手机竖屏防压扁智能特写！） ----
  function renderBattleFrame(canvas, state, t) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cw = Math.max(320, Math.round(rect.width || window.innerWidth));
    const ch = Math.max(420, Math.round(rect.height || window.innerHeight));
    if (canvas.width !== cw * dpr || canvas.height !== ch * dpr) {
      canvas.width = cw * dpr;
      canvas.height = ch * dpr;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake * 12, (Math.random() - 0.5) * state.shake * 10);
    }

    // 1. 满屏铺满 3A 暗黑奇幻灾难场景（无黑边！）
    window.Hakimi.BgRenderer.render(ctx, cw, ch, state.chapterKey, t, state.erosionStacks || 0);

    // 手机竖屏检测：避免球体压扁，同时智能拉近放大 1.24 倍居中构图，让骑士与 BOSS 在手机上依然大而霸气！
    const isPortrait = ch > cw * 1.08;
    const baseScale = isPortrait
      ? Math.min(cw / 810, (ch * 0.5) / 390)
      : Math.min(cw / 940, (ch * 0.68) / 390);
    const camZ = state.cameraZoom || 1;
    const scale = baseScale * camZ;
    const baseFocusX = state.cameraFocusX !== undefined ? state.cameraFocusX : 460;
    const focusX = isPortrait ? baseFocusX + 42 : baseFocusX;
    const focusY = state.cameraFocusY !== undefined ? state.cameraFocusY : 240;
    const offsetX = cw / 2 - focusX * scale;
    const offsetY = ch * (isPortrait ? 0.52 : 0.575) - focusY * scale;
    state._view = { scale, offsetX, offsetY, cw, ch };

    // 1.5 释放技能/神器大招时的全屏电影聚光压暗层
    if (state.screenDim > 0) {
      ctx.fillStyle = `rgba(5, 2, 12, ${(clamp(state.screenDim, 0, 1) * 0.58).toFixed(3)})`;
      ctx.fillRect(0, 0, cw, ch);
    }
    if (state.critFlashAlpha > 0) {
      ctx.save();
      ctx.fillStyle = state.critFlashColor || '#fff2c2';
      ctx.globalAlpha = clamp(state.critFlashAlpha, 0, 0.42);
      ctx.fillRect(0, 0, cw, ch);
      ctx.restore();
    }

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);
    const w = 920;
    const h = 390;

    // 2. 爆装品质冲天光柱（胜利或怪物死亡时升起）
    (state.lootBeams || []).forEach((bm) => {
      ctx.save();
      const alpha = clamp(bm.life / bm.maxLife, 0, 1);
      const bg = ctx.createLinearGradient(bm.x, 0, bm.x, bm.y);
      bg.addColorStop(0, bm.color + '00');
      bg.addColorStop(0.65, bm.color + Math.round(alpha * 165).toString(16).padStart(2, '0'));
      bg.addColorStop(1, '#ffffff' + Math.round(alpha * 220).toString(16).padStart(2, '0'));
      ctx.fillStyle = bg;
      ctx.fillRect(bm.x - bm.width / 2, 0, bm.width, bm.y);
      ctx.restore();
    });

    // 3. 指挥官侍从纯球体
    (state.minions || []).forEach((m, idx) => {
      drawKnightOrb(ctx, {
        x: m.x + (m.lunge || 0),
        y: m.y,
        radius: 18,
        color: '#d4a017',
        accent: '#ffffff',
        eyeColor: '#ffd166',
        helmet: 'bascinet',
        weapon: 'lance',
        expression: m.expr || 'normal',
        facing: 1,
        t: t + idx * 0.9,
        chapterKey: state.chapterKey,
        isMinion: true,
      });
    });

    // 4. 玩家纯球体骑士
    const p = state.player;
    if (p) {
      // 史诗/神话皮肤待机悬浮残影
      if (p.skin && p.skinOverride !== false && (p.skin.hasAfterimage || p.skin.rank >= 5) && Math.abs(p.lunge || 0) <= 14) {
        const ghostX = p.x - 14 + Math.sin(t * 2.4) * 8;
        const ghostY = p.y - 6 + Math.cos(t * 1.9) * 5;
        ctx.save();
        ctx.globalAlpha = 0.24;
        drawKnightOrb(ctx, {
          x: ghostX, y: ghostY, radius: 41,
          color: p.color, accent: p.accent, eyeColor: p.eyeColor,
          helmet: p.helmet, weapon: p.weapon, expression: 'normal', facing: 1, t: t - 0.35,
          visual: p.visual || {}, tier: p.tier || 1,
          skin: p.skin, skinOverride: p.skinOverride,
        });
        ctx.restore();
      }
      // 4.5 高速冲锋 3 层半透明残影（大幅强化速度感与打击爽感！）
      if (Math.abs(p.lunge || 0) > 14) {
        for (let g = 3; g >= 1; g--) {
          ctx.save();
          ctx.globalAlpha = 0.14 * (4 - g) * 0.55;
          const gx = p.x + (p.lunge || 0) * (1 - g * 0.28);
          drawKnightOrb(ctx, {
            x: gx, y: p.y, radius: 43,
            color: p.eyeColor || p.color, accent: p.accent, eyeColor: p.eyeColor,
            helmet: p.helmet, weapon: p.weapon, expression: 'attack', facing: 1, t,
            visual: p.visual || {}, tier: p.tier || 1, weaponSwing: (p.weaponSwing || 0) * 0.7,
            skin: p.skin || null, skinOverride: p.skinOverride !== false,
          });
          ctx.restore();
        }
      }
      drawKnightOrb(ctx, {
        x: p.x + (p.lunge || 0) - (p.knockback || 0),
        y: p.y,
        radius: 43,
        color: p.color,
        accent: p.accent,
        eyeColor: p.eyeColor,
        helmet: p.helmet,
        weapon: p.weapon,
        expression: p.expr || (p.hp <= 0 ? 'dead' : p.hp / p.maxHp < 0.3 ? 'lowhp' : 'normal'),
        facing: 1,
        t,
        hitFlash: p.hitFlash || 0,
        visual: p.visual || {},
        gearVisual: p.gearVisual || null,
        tier: p.tier || 1,
        shield: p.shield || 0,
        setAura: p.setAura || null,
        chapterKey: state.chapterKey,
        overcharged: !!p.overcharged,
        weaponSwing: p.weaponSwing || 0,
        castCharge: p.castCharge || 0,
        guarding: !!p.guarding,
        skin: p.skin || null,
        skinOverride: p.skinOverride !== false,
      });
      drawUnitHUD(ctx, p, p.x, p.y, 43, true);
    }

    // 4.8 血族主仆猩红代伤血脉连线（清晰指示：打血族主人的伤害会优先由眷族吸收！）
    const aliveThralls = state.enemies.filter((u) => u.hp > 0 && u.isThrall);
    if (aliveThralls.length > 0) {
      const masters = state.enemies.filter((u) => u.hp > 0 && u.traits && u.traits.vampire && !u.isThrall);
      ctx.save();
      masters.forEach((m) => {
        aliveThralls.forEach((th, ti) => {
          ctx.strokeStyle = 'rgba(255, 0, 84, 0.72)';
          ctx.shadowColor = '#ff0054';
          ctx.shadowBlur = 12;
          ctx.lineWidth = 2.6;
          ctx.setLineDash([8, 6]);
          ctx.lineDashOffset = -t * 48;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.quadraticCurveTo((m.x + th.x) / 2, Math.min(m.y, th.y) - 34, th.x, th.y);
          ctx.stroke();
          // 沿血链流动的猩红血珠
          const pFlow = (t * 0.9 + ti * 0.35) % 1;
          const fx = (1 - pFlow) * (1 - pFlow) * m.x + 2 * (1 - pFlow) * pFlow * ((m.x + th.x) / 2) + pFlow * pFlow * th.x;
          const fy = (1 - pFlow) * (1 - pFlow) * m.y + 2 * (1 - pFlow) * pFlow * (Math.min(m.y, th.y) - 34) + pFlow * pFlow * th.y;
          ctx.fillStyle = '#ff758f';
          ctx.beginPath();
          ctx.arc(fx, fy, 4, 0, Math.PI * 2);
          ctx.fill();
        });
      });
      ctx.restore();
    }

    // 5. 敌方纯球体单位（按 y 排序实现前后排自然景深！）
    const sortedEnemies = state.enemies
      .map((e, idx) => ({ e, idx }))
      .sort((a, b) => a.e.y - b.e.y);
    sortedEnemies.forEach(({ e, idx }) => {
      if (e.deadAlpha <= 0) return;
      ctx.save();
      ctx.globalAlpha = clamp(e.deadAlpha, 0, 1);
      const rad = Math.round(37 * (e.size || 1));
      const ex = e.x + (e.lunge || 0) + (e.knockback || 0);
      if (e.isProp) {
        // v26.2 战场可破坏机关专属矢量造型（红木烈焰火药桶 / 黑曜诅咒图腾柱 / 浮空棱晶星石）
        ctx.save();
        const bob = Math.sin(t * 3.2 + idx) * (e.propKind === 'barrel' ? 1.5 : 5.5);
        const py = e.y + bob;
        // 地面投影
        ctx.fillStyle = 'rgba(0,0,0,0.48)';
        ctx.beginPath();
        ctx.ellipse(ex, e.y + rad * 1.12, rad * 0.92, rad * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();

        if (e.propKind === 'barrel') {
          // 🧨 暗黑铁箍烈焰火药桶
          const bw = rad * 1.32, bh = rad * 1.58;
          const grad = ctx.createLinearGradient(ex - bw / 2, py, ex + bw / 2, py);
          grad.addColorStop(0, '#4a1c12');
          grad.addColorStop(0.45, '#9b331b');
          grad.addColorStop(1, '#3b140c');
          ctx.fillStyle = grad;
          ctx.strokeStyle = '#240b06';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.roundRect(ex - bw / 2, py - bh / 2, bw, bh, 12);
          ctx.fill();
          ctx.stroke();
          // 双道锻铁箍
          ctx.fillStyle = '#3c3f4a';
          ctx.fillRect(ex - bw / 2 - 2, py - bh * 0.28, bw + 4, 6);
          ctx.fillRect(ex - bw / 2 - 2, py + bh * 0.16, bw + 4, 6);
          // 中央火焰危险印记
          ctx.fillStyle = '#ffbe0b';
          ctx.shadowColor = '#ff5400';
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.moveTo(ex, py - 10);
          ctx.quadraticCurveTo(ex + 9, py + 2, ex, py + 11);
          ctx.quadraticCurveTo(ex - 9, py + 2, ex, py - 10);
          ctx.fill();
          // 顶部燃烧引信与火花
          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#d4a373';
          ctx.lineWidth = 2.6;
          ctx.beginPath();
          ctx.moveTo(ex, py - bh / 2);
          ctx.quadraticCurveTo(ex + 8, py - bh / 2 - 12, ex + 14, py - bh / 2 - 10);
          ctx.stroke();
          const spk = 4 + Math.sin(t * 18) * 2;
          ctx.fillStyle = '#fff3b0';
          ctx.shadowColor = '#ff6b35';
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(ex + 15, py - bh / 2 - 10, spk, 0, Math.PI * 2);
          ctx.fill();
        } else if (e.propKind === 'totem') {
          // 🔮 浮空黑曜石诅咒祭坛图腾柱
          const tw = rad * 0.96, th = rad * 1.95;
          const tg = ctx.createLinearGradient(ex - tw / 2, py - th / 2, ex + tw / 2, py + th / 2);
          tg.addColorStop(0, '#3c096c');
          tg.addColorStop(0.5, '#1a0b2e');
          tg.addColorStop(1, '#10041c');
          ctx.fillStyle = tg;
          ctx.strokeStyle = '#c77dff';
          ctx.lineWidth = 2;
          ctx.shadowColor = '#9d4edd';
          ctx.shadowBlur = 14;
          ctx.beginPath();
          ctx.moveTo(ex, py - th / 2 - 8);
          ctx.lineTo(ex + tw / 2, py - th / 2 + 12);
          ctx.lineTo(ex + tw * 0.42, py + th / 2);
          ctx.lineTo(ex - tw * 0.42, py + th / 2);
          ctx.lineTo(ex - tw / 2, py - th / 2 + 12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // 发光诅咒之眼符文
          ctx.fillStyle = '#e0aaff';
          ctx.beginPath();
          ctx.ellipse(ex, py - 6, 9, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#240046';
          ctx.beginPath();
          ctx.arc(ex, py - 6, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // ⚡ 浮空青金棱晶充能星石
          const cw = rad * 0.95, ch = rad * 1.72;
          const cg = ctx.createLinearGradient(ex - cw, py - ch / 2, ex + cw, py + ch / 2);
          cg.addColorStop(0, '#caf0f8');
          cg.addColorStop(0.45, '#48cae4');
          cg.addColorStop(1, '#023e8a');
          ctx.fillStyle = cg;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.shadowColor = '#72efdd';
          ctx.shadowBlur = 18;
          ctx.beginPath();
          ctx.moveTo(ex, py - ch / 2);
          ctx.lineTo(ex + cw * 0.72, py - ch * 0.08);
          ctx.lineTo(ex, py + ch / 2);
          ctx.lineTo(ex - cw * 0.72, py - ch * 0.08);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          // 棱晶内部折射高光
          ctx.fillStyle = 'rgba(255,255,255,0.45)';
          ctx.beginPath();
          ctx.moveTo(ex, py - ch / 2 + 4);
          ctx.lineTo(ex + cw * 0.28, py - ch * 0.08);
          ctx.lineTo(ex, py + ch * 0.16);
          ctx.closePath();
          ctx.fill();
        }
        if (e.hitFlash > 0) {
          ctx.fillStyle = `rgba(255,255,255,${Math.min(0.7, e.hitFlash * 2.5)})`;
          ctx.beginPath();
          ctx.arc(ex, py, rad * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      } else {
        drawKnightOrb(ctx, {
          x: ex,
          y: e.y,
          radius: rad,
          color: e.color,
          accent: '#ffd166',
          eyeColor: e.eyeColor || '#ff4d6d',
          helmet: e.helmet,
          weapon: e.weapon,
          expression: e.hp <= 0 ? 'dead' : e.expr || 'normal',
          facing: -1,
          t: t + idx * 1.1,
          hitFlash: e.hitFlash || 0,
          style: e.style || 'demon',
          eggStack: e.eggStack || 1,
          isBoss: !!e.isBoss || !!e.isNemesis,
          setAura: e.isNemesis ? '#ff0054' : (e.style === 'demon' ? '#ff6d00' : null),
          shield: e.shield || 0,
          chapterKey: state.chapterKey,
          isSelected: idx === state.selectedEnemy && e.hp > 0,
          weaponSwing: e.weaponSwing || 0,
          castCharge: e.castCharge || 0,
        });
      }
      // v26.1 显性动态锁定红金准星 + 精英词缀/战场机关紫金铭牌！
      if (idx === state.selectedEnemy && e.hp > 0) {
        ctx.save();
        const rBase = 44 * (e.size || 1);
        const pulse = 1 + Math.sin(t * 6.2) * 0.06;
        ctx.translate(e.x, e.y + 42 * (e.size || 1));
        ctx.scale(1, 0.34);
        ctx.rotate(t * 1.4);
        ctx.strokeStyle = e.isProp ? '#72efdd' : '#ff4d6d';
        ctx.shadowColor = e.isProp ? '#72efdd' : '#ff4d6d';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 3.2;
        ctx.setLineDash([12, 8]);
        ctx.beginPath();
        ctx.arc(0, 0, rBase * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // 头顶跳动红色锁定三角准星
        ctx.save();
        const arrowY = e.y - 64 * (e.size || 1) - Math.abs(Math.sin(t * 5.2)) * 6;
        ctx.fillStyle = e.isProp ? '#72efdd' : '#ff4d6d';
        ctx.shadowColor = e.isProp ? '#72efdd' : '#ff4d6d';
        ctx.shadowBlur = 10;
        ctx.beginPath();
        ctx.moveTo(e.x, arrowY + 11);
        ctx.lineTo(e.x - 8, arrowY);
        ctx.lineTo(e.x + 8, arrowY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      if (e.eliteTag && e.hp > 0) {
        ctx.save();
        const tagY = e.y - 76 * (e.size || 1);
        ctx.font = 'bold 11px "Microsoft YaHei", sans-serif';
        const tw = ctx.measureText(e.eliteTag).width + 14;
        ctx.fillStyle = e.isProp ? 'rgba(12, 38, 46, 0.92)' : 'rgba(52, 12, 72, 0.92)';
        ctx.strokeStyle = e.isProp ? '#72efdd' : '#ffd166';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(e.x - tw / 2, tagY - 12, tw, 18, 9);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = e.isProp ? '#95f2d8' : '#ffe8a3';
        ctx.textAlign = 'center';
        ctx.fillText(e.eliteTag, e.x, tagY + 1);
        ctx.restore();
      }
      // 受击残留发光斩痕（打击感利器！）
      if (e.woundTimer > 0 && e.hp > 0) {
        ctx.save();
        ctx.globalAlpha = clamp(e.woundTimer / 0.36, 0, 1);
        ctx.strokeStyle = e.woundColor || '#fff3b0';
        ctx.shadowColor = e.woundColor || '#ffd166';
        ctx.shadowBlur = 14;
        ctx.lineWidth = 4.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - rad * 0.72, e.y - rad * 0.62);
        ctx.lineTo(ex + rad * 0.72, e.y + rad * 0.56);
        ctx.stroke();
        ctx.restore();
      }
      if (e.hp > 0) drawUnitHUD(ctx, e, e.x, e.y, rad, false);
      ctx.restore();
    });

    // 6. 吸血/深渊光流连线特效
    (state.beams || []).forEach((b) => {
      ctx.save();
      ctx.globalAlpha = clamp(b.life / b.maxLife, 0, 1);
      ctx.strokeStyle = b.color;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 14;
      ctx.lineWidth = b.width || 4;
      ctx.beginPath();
      ctx.moveTo(b.x1, b.y1);
      ctx.quadraticCurveTo((b.x1 + b.x2) / 2, Math.min(b.y1, b.y2) - 48, b.x2, b.y2);
      ctx.stroke();
      ctx.restore();
    });

    // 6.5 10套全屏级 2D 史诗技能视觉特效演出（VFX Engine！）
    (state.vfx || []).forEach((v) => drawSkillVFX(ctx, w, h, v));

    // 7. 刀光弧影与魔法粒子
    state.particles.forEach((pt) => {
      ctx.save();
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      if (pt.shape === 'slash') {
        ctx.strokeStyle = pt.color;
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 14;
        ctx.lineWidth = pt.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 46, -Math.PI * 0.68, Math.PI * 0.38);
        ctx.stroke();
      } else if (pt.shape === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.shadowColor = pt.color;
        ctx.shadowBlur = 12;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (2.1 - pt.life / pt.maxLife), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // 8. 伤害/状态飘字（带弹出缩放缓动，清晰易读！）
    state.floats.forEach((f) => {
      ctx.save();
      const prog = 1 - f.life / f.maxLife;
      const pop = prog < 0.16 ? 0.7 + (prog / 0.16) * 0.45 : 1.0;
      ctx.globalAlpha = clamp(f.life / (f.maxLife * 0.45), 0, 1);
      ctx.translate(f.x, f.y);
      ctx.scale(pop, pop);
      ctx.font = `900 ${f.size || 21}px "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#0a0710';
      ctx.lineWidth = 4.6;
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.color || '#ffffff';
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    });

    // 9. 史诗招式名横幅（施放主动技能/神器大招/Boss重击时华丽横扫！）
    if (state.skillBanner && state.skillBanner.life > 0) {
      const b = state.skillBanner;
      const prog = 1 - b.life / b.maxLife;
      const alpha = prog < 0.15 ? prog / 0.15 : prog > 0.78 ? (1 - prog) / 0.22 : 1;
      const slideX = prog < 0.15 ? (1 - prog / 0.15) * -70 : 0;
      ctx.save();
      ctx.globalAlpha = clamp(alpha, 0, 1);
      const by = 104;
      const grad = ctx.createLinearGradient(0, by - 22, w, by + 22);
      grad.addColorStop(0, 'rgba(12,8,20,0)');
      grad.addColorStop(0.22, b.isArtifact ? 'rgba(89,13,34,0.92)' : b.isEnemy ? 'rgba(65,10,22,0.9)' : 'rgba(20,16,32,0.9)');
      grad.addColorStop(0.78, b.isArtifact ? 'rgba(60,9,108,0.92)' : b.isEnemy ? 'rgba(65,10,22,0.9)' : 'rgba(34,24,14,0.9)');
      grad.addColorStop(1, 'rgba(12,8,20,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, by - 24, w, 48);
      ctx.strokeStyle = b.color || '#ffd166';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.14, by - 24); ctx.lineTo(w * 0.86, by - 24);
      ctx.moveTo(w * 0.14, by + 24); ctx.lineTo(w * 0.86, by + 24);
      ctx.stroke();

      ctx.font = '900 22px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.shadowColor = b.color || '#ffd166';
      ctx.shadowBlur = 14;
      ctx.fillStyle = '#fff8dc';
      ctx.fillText(b.text, w / 2 + slideX, by + 8);
      ctx.restore();
    }

    ctx.restore(); // 结束逻辑坐标系变换
    ctx.restore(); // 结束震屏变换
  }

  // ---- 10 套定制全屏级 2D 技能特效渲染实现 ----
  function drawSkillVFX(ctx, w, h, v) {
    const p = clamp(1 - v.life / v.maxLife, 0, 1); // 0 -> 1 播放进度
    const fade = p < 0.72 ? 1 : clamp((1 - p) / 0.28, 0, 1);
    ctx.save();
    ctx.globalAlpha = fade;

    if (v.type === 'heavy_cleave') {
      // 巨型炽金弯月剑气 + 裂地冲击波
      const sweep = -Math.PI * 0.85 + p * Math.PI * 1.1;
      ctx.translate(v.tx, v.ty);
      ctx.shadowColor = v.color || '#ff9e00';
      ctx.shadowBlur = 24;
      // 外层金色巨弧
      ctx.strokeStyle = v.color || '#ffd166';
      ctx.lineWidth = 22 * (1 - p * 0.55);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(-20, 0, 92 + p * 34, sweep - 0.9, sweep);
      ctx.stroke();
      // 内层炽白刀锋
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 8 * (1 - p * 0.5);
      ctx.beginPath();
      ctx.arc(-20, 0, 92 + p * 34, sweep - 0.7, sweep);
      ctx.stroke();
      // 地面冲击波环
      ctx.strokeStyle = '#ff5400';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 44, 24 + p * 110, 8 + p * 26, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (v.type === 'whirlwind') {
      // 旋风大斩：高速多层旋转风刃龙卷横扫整个敌阵
      const cx = v.sx + (v.tx - v.sx) * Math.min(1, p * 1.35);
      const cy = v.ty;
      ctx.translate(cx, cy);
      ctx.shadowColor = v.color || '#ffd166';
      ctx.shadowBlur = 18;
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate(p * 14 + i * 1.57);
        ctx.strokeStyle = i % 2 === 0 ? (v.color || '#ffd166') : '#ffffff';
        ctx.lineWidth = 7 - i;
        ctx.beginPath();
        ctx.ellipse(0, (i - 1.5) * 14, 75 + i * 18, 22 + i * 5, 0, 0, Math.PI * 1.5);
        ctx.stroke();
        ctx.restore();
      }
    } else if (v.type === 'fire_blast') {
      // 冲天火柱 + 爆裂火环
      const colW = (54 + p * 46) * fade;
      const g = ctx.createLinearGradient(v.tx - colW, v.ty + 55, v.tx + colW, 0);
      g.addColorStop(0, 'rgba(208,0,0,0.9)');
      g.addColorStop(0.5, 'rgba(255,158,0,0.95)');
      g.addColorStop(1, 'rgba(255,243,176,0.95)');
      ctx.fillStyle = g;
      ctx.shadowColor = '#ff5400';
      ctx.shadowBlur = 26;
      ctx.beginPath();
      ctx.moveTo(v.tx - colW, v.ty + 55);
      ctx.quadraticCurveTo(v.tx - colW * 0.5, v.ty - 90, v.tx, v.ty - 210 * Math.min(1, p * 1.8));
      ctx.quadraticCurveTo(v.tx + colW * 0.5, v.ty - 90, v.tx + colW, v.ty + 55);
      ctx.closePath();
      ctx.fill();
      // 扩散烈焰波
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(v.tx, v.ty + 42, 30 + p * 130, 10 + p * 32, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (v.type === 'frost_nova') {
      // 破土尖锐冰晶阵列 + 寒霜六角冰环
      ctx.shadowColor = '#72efdd';
      ctx.shadowBlur = 20;
      const rise = Math.min(1, p * 2.2);
      ctx.strokeStyle = '#90e0ef';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(v.tx, v.ty + 40, 30 + p * 155, 12 + p * 34, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = -3; i <= 3; i++) {
        const ix = v.tx + i * 36;
        const ih = (72 + (3 - Math.abs(i)) * 24) * rise;
        const ig = ctx.createLinearGradient(ix, v.ty + 48, ix, v.ty + 48 - ih);
        ig.addColorStop(0, '#0077b6');
        ig.addColorStop(0.6, '#90e0ef');
        ig.addColorStop(1, '#ffffff');
        ctx.fillStyle = ig;
        ctx.beginPath();
        ctx.moveTo(ix - 13, v.ty + 48);
        ctx.lineTo(ix, v.ty + 48 - ih);
        ctx.lineTo(ix + 13, v.ty + 48);
        ctx.closePath();
        ctx.fill();
      }
    } else if (v.type === 'meteor_rain') {
      // 天降陨星剑雨（5道璀璨光剑/陨石从斜上方砸落炸裂！）
      ctx.shadowColor = v.color || '#c77dff';
      ctx.shadowBlur = 22;
      for (let i = 0; i < 5; i++) {
        const localP = clamp((p - i * 0.08) * 1.5, 0, 1);
        if (localP <= 0) continue;
        const endX = v.tx - 110 + i * 55;
        const endY = v.ty + 32;
        const startX = endX - 180;
        const startY = -40;
        const cx = startX + (endX - startX) * localP;
        const cy = startY + (endY - startY) * localP;
        // 尾迹
        const tg = ctx.createLinearGradient(cx - 70, cy - 90, cx, cy);
        tg.addColorStop(0, 'rgba(199,125,255,0)');
        tg.addColorStop(1, v.color || '#72efdd');
        ctx.strokeStyle = tg;
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(cx - 70, cy - 90);
        ctx.lineTo(cx, cy);
        ctx.stroke();
        // 陨星核
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, 10, 0, Math.PI * 2);
        ctx.fill();
        if (localP > 0.85) {
          ctx.strokeStyle = '#ffd166';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.ellipse(endX, endY, (localP - 0.85) * 320, (localP - 0.85) * 90, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    } else if (v.type === 'spear_flurry') {
      // 高速连刺枪芒残影
      ctx.shadowColor = v.color || '#72efdd';
      ctx.shadowBlur = 18;
      for (let i = 0; i < 5; i++) {
        const lp = clamp((p - i * 0.09) * 1.9, 0, 1);
        if (lp <= 0) continue;
        const oy = (i - 2) * 22;
        const x1 = v.sx + 40 + lp * (v.tx - v.sx - 120);
        const x2 = x1 + 150;
        const lg = ctx.createLinearGradient(x1, v.ty + oy, x2, v.ty + oy);
        lg.addColorStop(0, 'rgba(114,239,221,0)');
        lg.addColorStop(0.7, v.color || '#48cae4');
        lg.addColorStop(1, '#ffffff');
        ctx.strokeStyle = lg;
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(x1, v.ty + oy);
        ctx.lineTo(x2, v.ty + oy);
        ctx.stroke();
      }
    } else if (v.type === 'holy_smite') {
      // 苍穹圣光天柱 + 地面金色十字法阵
      const bw = 64 * Math.sin(Math.min(1, p * 1.2) * Math.PI);
      const hg = ctx.createLinearGradient(v.tx - 50, 0, v.tx + 50, 0);
      hg.addColorStop(0, 'rgba(255,209,102,0)');
      hg.addColorStop(0.35, 'rgba(255,209,102,0.85)');
      hg.addColorStop(0.5, 'rgba(255,255,255,0.98)');
      hg.addColorStop(0.65, 'rgba(255,209,102,0.85)');
      hg.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = hg;
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 30;
      ctx.fillRect(v.tx - bw, 0, bw * 2, v.ty + 50);
      // 圣十字地面法阵
      ctx.strokeStyle = '#fff3b0';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(v.tx, v.ty + 42, 35 + p * 95, 12 + p * 26, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (v.type === 'shield_slam') {
      // 巨型蓝色符文盾影前冲 + 裂地震荡波
      const cx = v.sx + 50 + (v.tx - v.sx - 60) * Math.min(1, p * 1.4);
      ctx.shadowColor = '#72efdd';
      ctx.shadowBlur = 22;
      ctx.strokeStyle = '#72efdd';
      ctx.fillStyle = 'rgba(72,202,228,0.28)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 34, v.ty - 58);
      ctx.lineTo(cx + 34, v.ty - 58);
      ctx.lineTo(cx + 38, v.ty + 18);
      ctx.quadraticCurveTo(cx, v.ty + 66, cx, v.ty + 66);
      ctx.quadraticCurveTo(cx, v.ty + 66, cx - 38, v.ty + 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        ctx.ellipse(v.tx, v.ty + 44, (p * 130) + k * 28, (p * 32) + k * 8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (v.type === 'war_horn') {
      // 金色号角扩散波 + 皇家箭雨斜射
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 16;
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(v.sx, v.sy, 25 + p * 120, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const lp = clamp((p - i * 0.05) * 1.6, 0, 1);
        if (lp <= 0) continue;
        const ax = v.tx - 110 + i * 32;
        const ay = -30 + lp * (v.ty + 65);
        ctx.strokeStyle = '#fff3b0';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(ax - 24, ay - 36);
        ctx.lineTo(ax, ay);
        ctx.stroke();
      }
    } else if (v.type === 'break_shatter') {
      // 💥 BREAK 破防金色琉璃碎裂爆发！
      ctx.shadowColor = '#ffd166';
      ctx.shadowBlur = 26;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 5 * fade;
      ctx.beginPath();
      ctx.arc(v.tx, v.ty, 22 + p * 125, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + p * 0.4;
        const dist = 18 + p * 115;
        const sx = v.tx + Math.cos(ang) * dist;
        const sy = v.ty + Math.sin(ang) * dist;
        ctx.fillStyle = i % 2 === 0 ? '#ffd166' : '#ffffff';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 9);
        ctx.lineTo(sx + 7, sy);
        ctx.lineTo(sx, sy + 9);
        ctx.lineTo(sx - 7, sy);
        ctx.closePath();
        ctx.fill();
      }
    } else if (v.type === 'abyss_curse') {
      // 深渊诅咒紫黑法阵与冲天魔眼漩涡
      ctx.shadowColor = '#c77dff';
      ctx.shadowBlur = 24;
      ctx.strokeStyle = '#c77dff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(v.tx, v.ty + 40, 28 + p * 120, 10 + p * 28, 0, 0, Math.PI * 2);
      ctx.stroke();
      const vg = ctx.createRadialGradient(v.tx, v.ty, 4, v.tx, v.ty, 30 + p * 110);
      vg.addColorStop(0, 'rgba(255,0,110,0.85)');
      vg.addColorStop(0.5, 'rgba(123,44,191,0.55)');
      vg.addColorStop(1, 'rgba(30,0,60,0)');
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.arc(v.tx, v.ty, 30 + p * 110, 0, Math.PI * 2);
      ctx.fill();
    } else if (v.type === 'artifact_ult') {
      // 神器七彩烈阳全屏十字终极裁决！
      ctx.shadowColor = '#ff9e00';
      ctx.shadowBlur = 32;
      const r = 30 + p * 220;
      const g = ctx.createRadialGradient(v.tx, v.ty, 5, v.tx, v.ty, r);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(0.35, 'rgba(255,209,102,0.75)');
      g.addColorStop(0.7, 'rgba(199,125,255,0.4)');
      g.addColorStop(1, 'rgba(255,0,110,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(v.tx, v.ty, r, 0, Math.PI * 2);
      ctx.fill();
      // 全屏巨大交叉光斩
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 14 * fade;
      ctx.beginPath();
      ctx.moveTo(v.tx - 190, v.ty - 140); ctx.lineTo(v.tx + 190, v.ty + 140);
      ctx.moveTo(v.tx + 190, v.ty - 140); ctx.lineTo(v.tx - 190, v.ty + 140);
      ctx.stroke();
    } else if (v.type === 'pope_judgement') {
      // 👑 帝国教皇专属【天穹黄金审判】：苍穹裂金光 + 巨型垂直神圣审判光柱 + 旋转金色天平印记！
      const colW = (44 + Math.sin(p * Math.PI) * 56) * fade;
      ctx.shadowColor = '#ffd700';
      ctx.shadowBlur = 32;
      const g = ctx.createLinearGradient(v.tx - colW, 0, v.tx + colW, 0);
      g.addColorStop(0, 'rgba(255,215,0,0)');
      g.addColorStop(0.28, 'rgba(255,209,102,0.85)');
      g.addColorStop(0.5, 'rgba(255,253,235,0.98)');
      g.addColorStop(0.72, 'rgba(255,209,102,0.85)');
      g.addColorStop(1, 'rgba(255,215,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(v.tx - colW, 0, colW * 2, v.ty + 65);
      // 地面圣座审判星环
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(v.tx, v.ty + 46, 36 + p * 145, 11 + p * 34, 0, 0, Math.PI * 2);
      ctx.stroke();
      // 头顶金色十字天平印记
      ctx.strokeStyle = '#fffbeb';
      ctx.lineWidth = 3.2;
      const scY = v.ty - 92 - p * 18;
      ctx.beginPath();
      ctx.moveTo(v.tx, scY - 26); ctx.lineTo(v.tx, scY + 26);
      ctx.moveTo(v.tx - 38, scY - 6); ctx.lineTo(v.tx + 38, scY - 6);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(v.tx - 38, scY + 10, 10, 0, Math.PI);
      ctx.arc(v.tx + 38, scY + 10, 10, 0, Math.PI);
      ctx.stroke();
    } else if (v.type === 'wuwang_rift') {
      // 🗡️ 无妄骑士专属【青蓝次元真伤裂斩】：全屏斜切空间裂痕 + 碎晶能量爆散！
      ctx.shadowColor = '#00f5d4';
      ctx.shadowBlur = 28;
      const len = 185 * Math.min(1, p * 2.4);
      // 暗黑虚空裂口
      ctx.strokeStyle = '#070b18';
      ctx.lineWidth = 22 * fade;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(v.tx - len, v.ty + len * 0.45);
      ctx.lineTo(v.tx + len, v.ty - len * 0.45);
      ctx.stroke();
      // 青蓝电光真伤刃锋
      ctx.strokeStyle = '#00f5d4';
      ctx.lineWidth = 10 * fade;
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.6 * fade;
      ctx.stroke();
      // 空间菱形碎晶飞溅
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + 0.3;
        const dist = 20 + p * 135;
        const sx = v.tx + Math.cos(ang) * dist;
        const sy = v.ty + Math.sin(ang) * dist * 0.72;
        ctx.fillStyle = i % 2 === 0 ? '#00f5d4' : '#e0fbfc';
        ctx.beginPath();
        ctx.moveTo(sx, sy - 8); ctx.lineTo(sx + 5, sy); ctx.lineTo(sx, sy + 8); ctx.lineTo(sx - 5, sy);
        ctx.closePath(); ctx.fill();
      }
    } else if (v.type === 'alchemy_bomb') {
      // ⚗️ 炼金术士专属【翡翠炼金药瓶爆轰】：抛物线药瓶飞掷 + 地面旋转炼金法阵 + 翠绿酸液爆散！
      ctx.shadowColor = '#9ef01a';
      ctx.shadowBlur = 24;
      if (p < 0.36) {
        const fp = p / 0.36;
        const fx = v.sx + (v.tx - v.sx) * fp;
        const fy = v.sy + (v.ty - v.sy) * fp - Math.sin(fp * Math.PI) * 140;
        ctx.fillStyle = '#9ef01a';
        ctx.beginPath();
        ctx.arc(fx, fy, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3;
        ctx.stroke();
      } else {
        const bp = (p - 0.36) / 0.64;
        // 旋转黄金翡翠炼金阵
        ctx.strokeStyle = '#9ef01a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(v.tx, v.ty + 42, 34 + bp * 136, 12 + bp * 32, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(v.tx, v.ty + 42, 22 + bp * 92, 8 + bp * 22, 0, 0, Math.PI * 2);
        ctx.stroke();
        // 翡翠酸液飞溅气泡
        for (let i = 0; i < 14; i++) {
          const ang = (i / 14) * Math.PI * 2 + bp * 1.4;
          const dist = 16 + bp * 125;
          ctx.fillStyle = i % 3 === 0 ? '#ffd166' : '#9ef01a';
          ctx.beginPath();
          ctx.arc(v.tx + Math.cos(ang) * dist, v.ty + Math.sin(ang) * dist * 0.65 - bp * 38, (1 - bp) * 9 + 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (v.type === 'priest_seraph') {
      // 🕊️ 牧师专属【天使圣羽神恩】：金青圣堂光幕 + 飘升圣羽 + 三重圣环扩散！
      ctx.shadowColor = '#72efdd';
      ctx.shadowBlur = 24;
      for (let i = 0; i < 3; i++) {
        ctx.strokeStyle = i % 2 === 0 ? '#72efdd' : '#ffd166';
        ctx.lineWidth = 3.5 - i * 0.6;
        ctx.beginPath();
        ctx.arc(v.tx, v.ty, 24 + p * (85 + i * 42), 0, Math.PI * 2);
        ctx.stroke();
      }
      // 飘升金青圣羽
      for (let i = 0; i < 10; i++) {
        const fx = v.tx + Math.sin(i * 1.9 + p * 5) * (40 + i * 11);
        const fy = v.ty + 45 - p * 170 - (i % 3) * 24;
        ctx.fillStyle = i % 2 === 0 ? '#fffbeb' : '#72efdd';
        ctx.beginPath();
        ctx.ellipse(fx, fy, 4, 11, Math.sin(i + p * 4) * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (v.type === 'ult_shockwave') {
      // 🌌 3号终极大招 & 战魂超载专属：全屏扩散双环星爆冲击波！
      ctx.shadowColor = v.color || '#ffd166';
      ctx.shadowBlur = 32;
      ctx.strokeStyle = v.color || '#ffd166';
      ctx.lineWidth = 8 * fade;
      ctx.beginPath();
      ctx.arc(v.tx, v.ty, 28 + p * 260, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3.5 * fade;
      ctx.beginPath();
      ctx.arc(v.tx, v.ty, 16 + p * 185, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }

  return { drawKnightOrb, renderPreview, renderHeroPortrait, getHeroPortrait, renderBattleFrame, buildGearVisual };
})();
