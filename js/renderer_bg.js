// 哈基米骑士 2.0 - 3A级 2D 暗黑奇幻场景烘焙与动态电影光影渲染引擎
window.Hakimi = window.Hakimi || {};

window.Hakimi.BgRenderer = (function () {
  const cache = {};
  // 支持外部 3A 原画热替换（由 js/assets_manifest.js 驱动，无图时零 404 报错兜底）
  const customImages = {};
  const customTried = {};
  window.Hakimi.CUSTOM_BG_MANIFEST = window.Hakimi.CUSTOM_BG_MANIFEST || {};
  // v25.0 真·按需懒加载：首屏仅加载标题封面图，其余章节背景进入对应场景时再加载，首登提速 80%+！
  function ensureBgLoaded(key) {
    const path = window.Hakimi.CUSTOM_BG_MANIFEST[key];
    if (!path || customTried[key]) return;
    customTried[key] = true;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => { customImages[key] = img; };
    img.src = path;
  }
  ensureBgLoaded('title');

  // v26.3 极简暗黑哥特渐变兜底（原画 WebP 加载前的 0.3s 平滑底色，省去 400 行闲置手绘代码）
  function drawFallbackBackdrop(ctx, w, h, chapterKey) {
    const palettes = {
      swarm: ['#0d1812', '#060a08'],
      ghost: ['#0b1324', '#050810'],
      abyss: ['#1a0b2e', '#080312'],
      blood: ['#280912', '#0b0306'],
      finale: ['#1e0824', '#06030a'],
      sanctum: ['#241a0b', '#090604'],
      altar: ['#1b1128', '#07050c'],
      title: ['#1b0e26', '#06040a'],
    };
    const [c1, c2] = palettes[chapterKey] || palettes.title;
    const g = ctx.createRadialGradient(w * 0.5, h * 0.36, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.85);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  // ---- 实时动态氛围叠层（旋涡、蝙蝠、鬼火、孢子、深渊侵蚀触须边缘警告） ----
  function render(ctx, w, h, chapterKey, t, erosionStacks) {
    ensureBgLoaded(chapterKey);
    const customImg = customImages[chapterKey];
    const hasCustom = !!(customImg && customImg.complete && customImg.naturalWidth > 0);
    if (hasCustom) {
      // 3A 原画贴图铺满（cover 裁剪保持比例不拉伸）+ 柔和暗角与地面压暗，突出前景角色与 HUD
      const ir = customImg.naturalWidth / customImg.naturalHeight;
      const cr = w / h;
      let dw = w, dh = h, dx = 0, dy = 0;
      if (ir > cr) {
        dw = h * ir;
        dx = (w - dw) / 2;
      } else {
        dh = w / ir;
        dy = (h - dh) / 2;
      }
      ctx.drawImage(customImg, dx, dy, dw, dh);
      const cacheKey = `${chapterKey}:${Math.round(w)}:${Math.round(h)}`;
      if (!cache[cacheKey]) {
        const b1 = ctx.createLinearGradient(0, h * 0.58, 0, h);
        b1.addColorStop(0, 'rgba(6,4,10,0)');
        b1.addColorStop(1, chapterKey === 'altar' ? 'rgba(6,4,10,0.62)' : chapterKey === 'title' ? 'rgba(5,3,10,0.48)' : 'rgba(6,4,10,0.44)');
        const b2 = ctx.createLinearGradient(0, 0, 0, h * 0.16);
        b2.addColorStop(0, chapterKey === 'title' ? 'rgba(6,4,10,0.22)' : 'rgba(6,4,10,0.45)');
        b2.addColorStop(1, 'rgba(6,4,10,0)');
        cache[cacheKey] = { b1, b2 };
      }
      ctx.fillStyle = cache[cacheKey].b1;
      ctx.fillRect(0, h * 0.58, w, h * 0.42);
      ctx.fillStyle = cache[cacheKey].b2;
      ctx.fillRect(0, 0, w, h * 0.16);
    } else {
      drawFallbackBackdrop(ctx, w, h, chapterKey);
    }

    // 首页封面专属：大教堂烛火暖金余烬缓慢升腾（克制 24 颗，轻盈不卡）
    if (chapterKey === 'title') {
      ctx.save();
      for (let i = 0; i < 24; i++) {
        const px = ((i * 97 + Math.sin(t * 0.7 + i * 1.3) * 24 + t * (i % 2 ? 7 : -5) + w * 2) % w);
        const py = h - ((i * 71 + t * (16 + (i % 4) * 6)) % (h * 0.85));
        const alpha = (0.18 + 0.52 * Math.abs(Math.sin(t * 1.8 + i))) * Math.min(1, py / (h * 0.35));
        const col = i % 3 === 0 ? '255,120,70' : '255,214,112';
        ctx.fillStyle = `rgba(${col},${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, 1.1 + (i % 3) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    // 选人祭坛专属：圣光金色尘埃漂浮
    if (chapterKey === 'altar') {
      ctx.save();
      for (let i = 0; i < 36; i++) {
        const px = ((i * 97 + t * (12 + (i % 4) * 4)) % (w + 40)) - 20;
        const py = ((i * 61 + t * (8 + (i % 3) * 5)) % h);
        const alpha = 0.25 + 0.45 * Math.sin(t * 2.4 + i);
        ctx.fillStyle = `rgba(255, 224, 130, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, 1.3 + (i % 3) * 0.85, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      return;
    }

    const gy = hasCustom ? h * 0.745 : h * 0.68;

    // 1. 深渊旋涡裂隙（仅程序化回退时绘制，避免覆盖 3A 原画自带的史诗黑洞与日食）
    if (!hasCustom && (chapterKey === 'abyss' || chapterKey === 'finale')) {
      ctx.save();
      const vx = chapterKey === 'abyss' ? w * 0.5 : w * 0.3;
      const vy = h * 0.24;
      const vg = ctx.createRadialGradient(vx, vy, 4, vx, vy, 96);
      vg.addColorStop(0, 'rgba(255,0,110,0.65)');
      vg.addColorStop(0.45, 'rgba(123,44,191,0.35)');
      vg.addColorStop(1, 'rgba(123,44,191,0)');
      ctx.fillStyle = vg;
      ctx.beginPath();
      ctx.arc(vx, vy, 96, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(vx, vy);
      for (let i = 0; i < 4; i++) {
        ctx.save();
        ctx.rotate(t * (0.45 + i * 0.16) * (i % 2 ? -1 : 1));
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(224,170,255,0.62)' : 'rgba(255,0,110,0.48)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 74 - i * 13, 22 - i * 3.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }

    // 2. 血月飞翔蝙蝠剪影（Ch.4 & Ch.5）
    if (chapterKey === 'blood' || chapterKey === 'finale') {
      ctx.save();
      ctx.fillStyle = 'rgba(12,3,8,0.85)';
      for (let i = 0; i < 7; i++) {
        const bx = ((i * 155 + t * (28 + (i % 3) * 10)) % (w + 60)) - 30;
        const by = 45 + (i % 4) * 32 + Math.sin(t * 4 + i) * 10;
        const flap = Math.sin(t * 11 + i * 2) * 5;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx - 7, by - 7 + flap, bx - 14, by + 2 - flap);
        ctx.quadraticCurveTo(bx - 5, by + 3, bx, by + 4);
        ctx.quadraticCurveTo(bx + 5, by + 3, bx + 14, by + 2 - flap);
        ctx.quadraticCurveTo(bx + 7, by - 7 + flap, bx, by);
        ctx.fill();
      }
      ctx.restore();
    }

    // 3. 地面流动雾气层
    ctx.save();
    const mistCol =
      chapterKey === 'swarm' ? '158,240,26' :
      chapterKey === 'ghost' ? '114,239,221' :
      chapterKey === 'abyss' ? '199,125,255' :
      chapterKey === 'blood' ? '230,57,70' : '255,158,0';
    for (let i = 0; i < 5; i++) {
      const mx = ((i * 240 + t * (14 + i * 3)) % (w + 320)) - 160;
      const mg = ctx.createRadialGradient(mx, gy + 12, 10, mx, gy + 12, 165);
      mg.addColorStop(0, `rgba(${mistCol},0.13)`);
      mg.addColorStop(1, `rgba(${mistCol},0)`);
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.ellipse(mx, gy + 14, 175, 34, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 4. 环境漂浮发光微粒（孢子 / 鬼火 / 侵蚀余烬 / 火星）
    ctx.save();
    for (let i = 0; i < 26; i++) {
      const px = (i * 89 + Math.sin(t * 0.9 + i) * 28 + t * (i % 2 ? 12 : -9) + w * 2) % w;
      const py = h - ((i * 47 + t * (16 + (i % 4) * 6)) % h);
      const alpha = 0.25 + 0.55 * Math.abs(Math.sin(t * 2.2 + i));
      const sz = chapterKey === 'ghost' ? 2.5 + (i % 3) * 1.1 : 1.5 + (i % 3) * 0.9;
      ctx.fillStyle = `rgba(${mistCol},${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(px, py, sz, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 4.5 五章专属动态灾难天气（孢子飘散 / 幽冥冷雨 / 深渊裂隙闪电 / 血月飘雪 / 末日金红余烬风暴！）
    ctx.save();
    if (chapterKey === 'swarm') {
      // 🌿 第1章：荧光孢子飘散 + 毒雾流风
      ctx.strokeStyle = 'rgba(158,240,26,0.2)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i < 16; i++) {
        const wx = ((i * 89 + t * 185) % (w + 140)) - 70;
        const wy = ((i * 43 + t * 55) % (gy + 20));
        ctx.moveTo(wx, wy);
        ctx.lineTo(wx + 24, wy + 5);
      }
      ctx.stroke();
      for (let i = 0; i < 34; i++) {
        const sx = ((i * 67 + Math.sin(t * 1.1 + i) * 32 + t * 22) % (w + 40)) - 20;
        const sy = h - ((i * 41 + t * (14 + (i % 4) * 5)) % (h + 20));
        const pulse = 0.45 + 0.55 * Math.abs(Math.sin(t * 2.5 + i * 0.9));
        const rad = 2.0 + (i % 3) * 1.3;
        const g = ctx.createRadialGradient(sx, sy, 0.2, sx, sy, rad * 3.2);
        g.addColorStop(0, `rgba(217,255,90,${(0.75 * pulse).toFixed(2)})`);
        g.addColorStop(0.5, `rgba(158,240,26,${(0.28 * pulse).toFixed(2)})`);
        g.addColorStop(1, 'rgba(158,240,26,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, rad * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (chapterKey === 'ghost') {
      // 🌧️ 第2章：幽冥斜风冷雨 + 石桥涟漪
      ctx.strokeStyle = 'rgba(144,224,239,0.4)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let i = 0; i < 54; i++) {
        const rx = ((i * 47 + t * 210) % (w + 120)) - 60;
        const ry = ((i * 31 + t * 560) % (h + 60)) - 30;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 10, ry + 26);
      }
      ctx.stroke();
      ctx.strokeStyle = 'rgba(114,239,221,0.34)';
      for (let i = 0; i < 10; i++) {
        const phase = (t * 2.4 + i * 0.37) % 1;
        const sx = ((i * 117 + Math.floor(t * 2.4 + i) * 73) % (w - 80)) + 40;
        const sy = gy + 10 + (i % 4) * 17;
        ctx.globalAlpha = (1 - phase) * 0.55;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 4 + phase * 18, 1.5 + phase * 5, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (chapterKey === 'abyss') {
      // ⚡ 第3章：反重力虚空碎石 + 密集深渊裂隙分叉闪电
      for (let i = 0; i < 20; i++) {
        const sx = (i * 67 + Math.sin(t * 1.2 + i) * 22 + w) % w;
        const sy = h - ((i * 49 + t * (52 + (i % 3) * 18)) % (h + 40));
        ctx.fillStyle = i % 2 ? 'rgba(199,125,255,0.52)' : 'rgba(28,8,48,0.88)';
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(t * 1.8 + i);
        ctx.fillRect(-3.8, -3.8, 7.6, 7.6);
        ctx.restore();
      }
    } else if (chapterKey === 'blood') {
      // ❄️ 第4章：血月绯红飘雪（苍白与猩红雪片随夜风旋落 + 零星火星）
      for (let i = 0; i < 48; i++) {
        const drift = Math.sin(t * 1.4 + i * 0.85) * 24;
        const fx = ((i * 59 + drift - t * (28 + (i % 3) * 10)) % (w + 80) + (w + 80)) % (w + 80) - 40;
        const fy = ((i * 43 + t * (48 + (i % 4) * 16)) % (h + 40)) - 20;
        const sz = 1.8 + (i % 4) * 1.05;
        const isCrimson = i % 3 === 0;
        ctx.fillStyle = isCrimson ? 'rgba(255,95,126,0.72)' : 'rgba(255,235,240,0.68)';
        ctx.beginPath();
        ctx.arc(fx, fy, sz, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (chapterKey === 'finale') {
      // 🔥 第5章：末日金红与虚空紫余烬风暴
      for (let i = 0; i < 46; i++) {
        const ex = ((i * 53 + t * (95 + (i % 4) * 28)) % (w + 80)) - 40;
        const ey = h - ((i * 39 + t * (62 + (i % 3) * 24)) % (h + 40));
        const col = i % 3 === 0 ? 'rgba(255,209,102,0.82)' : i % 3 === 1 ? 'rgba(255,77,109,0.72)' : 'rgba(199,125,255,0.68)';
        ctx.fillStyle = col;
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(-0.55);
        ctx.fillRect(-4.5, -1.3, 9, 2.6);
        ctx.restore();
      }
    }

    // 间歇性分叉闪电（Ch.2 幽冥远空冷电 / Ch.3 深渊高频裂隙紫电 / Ch.5 末日圣金天雷！）
    if (chapterKey === 'ghost' || chapterKey === 'abyss' || chapterKey === 'finale') {
      const period = chapterKey === 'abyss' ? 2.4 : chapterKey === 'finale' ? 2.9 : 4.2;
      const cycle = (t * 0.55) % period;
      if (cycle < 0.16) {
        const flashAlpha = (0.16 - cycle) / 0.16;
        const boltColor = chapterKey === 'ghost' ? '#caf0f8' : chapterKey === 'abyss' ? '#e0aaff' : '#ffd166';
        const tint = chapterKey === 'abyss' ? '199,125,255' : chapterKey === 'finale' ? '255,209,102' : '202,240,248';
        ctx.fillStyle = `rgba(${tint},${(flashAlpha * 0.16).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = boltColor;
        ctx.shadowColor = boltColor;
        ctx.shadowBlur = 20;
        ctx.lineWidth = chapterKey === 'abyss' ? 2.8 : 2.3;
        const seed = Math.floor(t * 0.55 / period);
        const bx = w * (0.24 + ((seed * 41) % 52) / 100);
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx - 22, h * 0.15);
        ctx.lineTo(bx + 18, h * 0.29);
        ctx.lineTo(bx - 16, h * 0.47);
        ctx.lineTo(bx + 10, gy);
        ctx.stroke();
        // 分叉支脉闪电
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(bx + 18, h * 0.29);
        ctx.lineTo(bx + 54, h * 0.42);
        ctx.lineTo(bx + 42, h * 0.56);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 5. 深渊侵蚀危险氛围红紫边框压迫（随 0~15 层递增！）
    if (erosionStacks > 0) {
      const ratio = Math.min(1, erosionStacks / 15);
      const pulse = 0.72 + 0.28 * Math.sin(t * (4 + ratio * 6));
      const eg = ctx.createRadialGradient(w / 2, h / 2, w * (0.48 - ratio * 0.22), w / 2, h / 2, w * 0.65);
      eg.addColorStop(0, 'rgba(0,0,0,0)');
      eg.addColorStop(1, `rgba(${erosionStacks >= 12 ? '255,0,90' : '138,43,226'},${(ratio * 0.62 * pulse).toFixed(3)})`);
      ctx.fillStyle = eg;
      ctx.fillRect(0, 0, w, h);
    }
  }

  return { render };
})();
