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

  // 确定性伪随机（保证每章山脉、砖缝、云层笔触构图稳重精致）
  function mulberry32(a) {
    return function () {
      let t = (a += 0x6d2b79f5);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 绘制厚涂质感哥特城堡剪影（尖塔、飞扶壁、发光玫瑰花窗）
  function drawGothicCathedral(ctx, cx, baseY, scale, color, windowGlow) {
    ctx.save();
    ctx.translate(cx, baseY);
    ctx.scale(scale, scale);
    ctx.fillStyle = color;

    // 底座城墙与飞扶壁
    ctx.beginPath();
    ctx.moveTo(-145, 10);
    ctx.lineTo(-135, -52);
    ctx.lineTo(-98, -72);
    ctx.lineTo(-98, -112);
    ctx.lineTo(-82, -162);
    ctx.lineTo(-66, -112);
    ctx.lineTo(-66, -68);
    ctx.lineTo(-42, -88);
    ctx.lineTo(-42, -148);
    ctx.lineTo(0, -238); // 中央主尖塔
    ctx.lineTo(42, -148);
    ctx.lineTo(42, -88);
    ctx.lineTo(66, -68);
    ctx.lineTo(66, -118);
    ctx.lineTo(82, -172);
    ctx.lineTo(98, -118);
    ctx.lineTo(98, -70);
    ctx.lineTo(138, -50);
    ctx.lineTo(148, 10);
    ctx.closePath();
    ctx.fill();

    // 侧翼小尖针
    [-118, -54, 54, 118].forEach((sx) => {
      ctx.beginPath();
      ctx.moveTo(sx - 9, -56);
      ctx.lineTo(sx, -108);
      ctx.lineTo(sx + 9, -56);
      ctx.closePath();
      ctx.fill();
    });

    // 发光哥特拱窗与中央玫瑰窗
    ctx.save();
    ctx.fillStyle = windowGlow;
    ctx.shadowColor = windowGlow;
    ctx.shadowBlur = 12;
    // 玫瑰花窗
    ctx.beginPath();
    ctx.arc(0, -105, 13, 0, Math.PI * 2);
    ctx.fill();
    // 高耸窄拱窗
    [
      [-82, -96, 7, 22],
      [82, -98, 7, 22],
      [-22, -62, 6, 20],
      [22, -62, 6, 20],
      [0, -148, 6, 24],
    ].forEach(([wx, wy, ww, wh]) => {
      ctx.beginPath();
      ctx.moveTo(wx - ww / 2, wy + wh / 2);
      ctx.lineTo(wx - ww / 2, wy - wh / 4);
      ctx.quadraticCurveTo(wx, wy - wh * 0.72, wx + ww / 2, wy - wh / 4);
      ctx.lineTo(wx + ww / 2, wy + wh / 2);
      ctx.closePath();
      ctx.fill();
    });
    ctx.restore();
    ctx.restore();
  }

  // 绘制写实厚涂质感月亮（带环形山暗纹与多层体积光晕）
  function drawPaintedMoon(ctx, x, y, r, coreColor, craterColor, haloColor, rand) {
    ctx.save();
    // 巨大外层体积大气光晕
    const halo = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 3.4);
    halo.addColorStop(0, haloColor + 'aa');
    halo.addColorStop(0.35, haloColor + '38');
    halo.addColorStop(1, haloColor + '00');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, r * 3.4, 0, Math.PI * 2);
    ctx.fill();

    // 月球本体
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    const mg = ctx.createRadialGradient(x - r * 0.25, y - r * 0.25, r * 0.1, x, y, r * 1.1);
    mg.addColorStop(0, '#fff5f0');
    mg.addColorStop(0.5, coreColor);
    mg.addColorStop(1, craterColor);
    ctx.fillStyle = mg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);

    // 月面阴影纹路
    for (let i = 0; i < 14; i++) {
      const cx = x + (rand() - 0.5) * r * 1.5;
      const cy = y + (rand() - 0.5) * r * 1.5;
      const cr = r * (0.09 + rand() * 0.24);
      ctx.fillStyle = craterColor + '55';
      ctx.beginPath();
      ctx.arc(cx, cy, cr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.restore();
  }

  // 绘制厚涂云层笔触
  function drawPaintedClouds(ctx, w, h, color1, color2, rand) {
    ctx.save();
    for (let i = 0; i < 38; i++) {
      const cx = rand() * w;
      const cy = rand() * h * 0.52;
      const rx = 55 + rand() * 145;
      const ry = 18 + rand() * 44;
      const g = ctx.createRadialGradient(cx, cy, rx * 0.1, cx, cy, rx);
      g.addColorStop(0, (i % 2 === 0 ? color1 : color2) + '45');
      g.addColorStop(1, color2 + '00');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, (rand() - 0.5) * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // 绘制 3A 透视湿润古石桥战场地面（带透视石砖缝、裂纹与冷暖天光反射！）
  function drawStoneBridgeFloor(ctx, w, h, groundY, baseCol, reflectCol, edgeCol, rand) {
    ctx.save();
    const g = ctx.createLinearGradient(0, groundY, 0, h);
    g.addColorStop(0, edgeCol);
    g.addColorStop(0.14, baseCol);
    g.addColorStop(1, '#09070d');
    ctx.fillStyle = g;
    ctx.fillRect(0, groundY, w, h - groundY);

    // 透视石板横线 + 纵缝
    const rows = 7;
    for (let r = 0; r < rows; r++) {
      const t0 = Math.pow(r / rows, 1.45);
      const t1 = Math.pow((r + 1) / rows, 1.45);
      const y0 = groundY + t0 * (h - groundY);
      const y1 = groundY + t1 * (h - groundY);
      const cols = 10 + r;
      for (let c = 0; c < cols; c++) {
        const offset = (r % 2) * 0.5;
        const x0 = ((c - offset) / cols) * w;
        const x1 = ((c + 1 - offset) / cols) * w;
        const shade = (rand() - 0.5) * 0.14;
        ctx.fillStyle = shade > 0 ? `rgba(255,255,255,${shade.toFixed(3)})` : `rgba(0,0,0,${(-shade * 1.6).toFixed(3)})`;
        ctx.fillRect(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2);

        // 中央湿石板高光反射天光（瞬间拉高 3A 电影感！）
        const distCenter = Math.abs((x0 + x1) / 2 - w * 0.52) / (w * 0.5);
        if (distCenter < 0.7 && rand() > 0.35) {
          ctx.fillStyle = reflectCol + Math.round((0.18 * (1 - distCenter)) * 255).toString(16).padStart(2, '0');
          ctx.fillRect(x0 + 3, y0 + 2, (x1 - x0) * 0.65, Math.max(2, (y1 - y0) * 0.35));
        }

        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
      }
    }

    // 顶部残破石桥护栏齿垛
    ctx.fillStyle = '#14111b';
    for (let x = 0; x < w; x += 68) {
      const bh = 12 + Math.floor(rand() * 14);
      ctx.fillRect(x, groundY - bh, 46, bh + 3);
      ctx.fillStyle = reflectCol + '30';
      ctx.fillRect(x, groundY - bh, 46, 2);
      ctx.fillStyle = '#14111b';
    }
    ctx.restore();
  }

  // 绘制前景暗影悬崖/石柱画框（电影景深构图）
  function drawForegroundFraming(ctx, w, h) {
    ctx.save();
    // 左侧暗石柱
    ctx.fillStyle = '#09070e';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(36, 0);
    ctx.lineTo(22, h * 0.35);
    ctx.lineTo(44, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
    // 右侧锯齿岩柱
    ctx.beginPath();
    ctx.moveTo(w, 0);
    ctx.lineTo(w - 38, 0);
    ctx.lineTo(w - 24, h * 0.4);
    ctx.lineTo(w - 50, h);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ---- 离线烘焙单章 3A 静态主画卷 ----
  function getBakedChapter(key, w, h) {
    const cacheKey = `${key}_${w}_${h}`;
    if (cache[cacheKey]) return cache[cacheKey];

    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d');
    const rand = mulberry32(key.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
    const gy = Math.round(h * 0.68);

    if (key === 'swarm') {
      // 第一章：虫族入侵（毒绿孢子夜空 + 被菌毯吞噬的哥特堡垒 + 发光虫卵丘）
      const sky = ctx.createLinearGradient(0, 0, 0, gy);
      sky.addColorStop(0, '#0a1410');
      sky.addColorStop(0.55, '#173021');
      sky.addColorStop(1, '#2b4d29');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      drawPaintedClouds(ctx, w, h, '#52b788', '#14291d', rand);
      drawPaintedMoon(ctx, w * 0.72, h * 0.22, 34, '#d8f3dc', '#40916c', '#9ef01a', rand);

      // 远方锯齿群山
      ctx.fillStyle = '#112119';
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let x = 0; x <= w; x += 45) ctx.lineTo(x, gy - 40 - rand() * 75);
      ctx.lineTo(w, gy);
      ctx.closePath();
      ctx.fill();

      drawGothicCathedral(ctx, w * 0.46, gy - 8, 0.72, '#0c1712', '#9ef01a');
      drawStoneBridgeFloor(ctx, w, h, gy, '#1d2b1c', '#9ef01a', '#406b34', rand);

      // 桥边发光脉动虫巢菌毯与虫卵囊
      for (let i = 0; i < 9; i++) {
        const ex = 60 + i * ((w - 120) / 8) + (rand() - 0.5) * 30;
        const ey = gy + 4 + (rand() - 0.5) * 14;
        const eg = ctx.createRadialGradient(ex, ey, 2, ex, ey, 22);
        eg.addColorStop(0, '#ccff33');
        eg.addColorStop(0.5, '#4f772d');
        eg.addColorStop(1, 'rgba(20,40,18,0)');
        ctx.fillStyle = eg;
        ctx.beginPath();
        ctx.ellipse(ex, ey, 16 + rand() * 10, 10 + rand() * 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (key === 'ghost') {
      // 第二章：鬼魂降临（冷青孤月 + 哥特教堂墓园 + 十字碑林 + 幽冥灵雾）
      const sky = ctx.createLinearGradient(0, 0, 0, gy);
      sky.addColorStop(0, '#070c18');
      sky.addColorStop(0.55, '#12243d');
      sky.addColorStop(1, '#234563');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      drawPaintedClouds(ctx, w, h, '#4895ef', '#0b1526', rand);
      drawPaintedMoon(ctx, w * 0.52, h * 0.22, 46, '#e0fbfc', '#457b9d', '#72efdd', rand);

      // 远景墓园山丘 + 哥特教堂
      ctx.fillStyle = '#0c1726';
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.quadraticCurveTo(w * 0.25, gy - 85, w * 0.52, gy - 45);
      ctx.quadraticCurveTo(w * 0.78, gy - 95, w, gy - 35);
      ctx.lineTo(w, gy);
      ctx.closePath();
      ctx.fill();

      drawGothicCathedral(ctx, w * 0.52, gy - 12, 0.82, '#08101c', '#72efdd');

      // 倾斜十字墓碑剪影
      ctx.fillStyle = '#09121f';
      for (let i = 0; i < 12; i++) {
        const tx = 70 + i * 72 + (rand() - 0.5) * 20;
        const th = 22 + rand() * 24;
        ctx.save();
        ctx.translate(tx, gy - 2);
        ctx.rotate((rand() - 0.5) * 0.25);
        ctx.fillRect(-3, -th, 6, th);
        ctx.fillRect(-10, -th * 0.7, 20, 5);
        ctx.restore();
      }

      drawStoneBridgeFloor(ctx, w, h, gy, '#162233', '#72efdd', '#2d4d6b', rand);
    } else if (key === 'abyss') {
      // 第三章：深渊污染（紫黑虚空天穹 + 反重力浮空尖石 + 堕落尖塔）
      const sky = ctx.createLinearGradient(0, 0, 0, gy);
      sky.addColorStop(0, '#090312');
      sky.addColorStop(0.5, '#210938');
      sky.addColorStop(1, '#480e6b');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      drawPaintedClouds(ctx, w, h, '#9d4edd', '#180529', rand);

      // 远景深渊裂谷
      ctx.fillStyle = '#120621';
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let x = 0; x <= w; x += 50) ctx.lineTo(x, gy - 30 - rand() * 95);
      ctx.lineTo(w, gy);
      ctx.closePath();
      ctx.fill();

      // 反重力悬浮黑曜碎石柱
      for (let i = 0; i < 10; i++) {
        const fx = 90 + rand() * (w - 180);
        const fy = 45 + rand() * (gy - 110);
        const fw = 12 + rand() * 20;
        const fh = 26 + rand() * 44;
        ctx.fillStyle = '#1b092e';
        ctx.beginPath();
        ctx.moveTo(fx, fy - fh / 2);
        ctx.lineTo(fx + fw / 2, fy);
        ctx.lineTo(fx, fy + fh / 2);
        ctx.lineTo(fx - fw / 2, fy);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(199,125,255,0.45)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      drawGothicCathedral(ctx, w * 0.5, gy - 10, 0.78, '#0c0317', '#ff006e');
      drawStoneBridgeFloor(ctx, w, h, gy, '#1d0d2b', '#c77dff', '#5a189a', rand);
    } else if (key === 'blood') {
      // 第四章：魔族与血族（巨型猩红血月 + 哥特血族古堡 + 暗红火云）
      const sky = ctx.createLinearGradient(0, 0, 0, gy);
      sky.addColorStop(0, '#140307');
      sky.addColorStop(0.5, '#420a14');
      sky.addColorStop(1, '#7a1220');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      drawPaintedClouds(ctx, w, h, '#e63946', '#2b050b', rand);
      // 史诗巨型猩红血月！
      drawPaintedMoon(ctx, w * 0.42, h * 0.25, 62, '#ff4d6d', '#800f2f', '#e63946', rand);

      // 锯齿暗黑峭壁
      ctx.fillStyle = '#18070c';
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let x = 0; x <= w; x += 48) ctx.lineTo(x, gy - 35 - rand() * 90);
      ctx.lineTo(w, gy);
      ctx.closePath();
      ctx.fill();

      drawGothicCathedral(ctx, w * 0.42, gy - 6, 0.9, '#12050a', '#ff9e00');
      drawStoneBridgeFloor(ctx, w, h, gy, '#241118', '#ff4d6d', '#6e1624', rand);
    } else {
      // 第五章：终局（血月与深渊裂隙撕裂交融 + 崩塌终焉黄金神殿）
      const sky = ctx.createLinearGradient(0, 0, w, gy);
      sky.addColorStop(0, '#14041f');
      sky.addColorStop(0.48, '#38093b');
      sky.addColorStop(1, '#5c0c19');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      drawPaintedClouds(ctx, w, h, '#ff4d6d', '#7b2cbf', rand);
      drawPaintedMoon(ctx, w * 0.68, h * 0.24, 54, '#ff758f', '#590d22', '#ff0054', rand);

      ctx.fillStyle = '#10051a';
      ctx.beginPath();
      ctx.moveTo(0, gy);
      for (let x = 0; x <= w; x += 44) ctx.lineTo(x, gy - 45 - rand() * 100);
      ctx.lineTo(w, gy);
      ctx.closePath();
      ctx.fill();

      drawGothicCathedral(ctx, w * 0.5, gy - 8, 0.96, '#0b0312', '#ffd166');
      drawStoneBridgeFloor(ctx, w, h, gy, '#1d1024', '#ffd166', '#6b1d3d', rand);
    }

    drawForegroundFraming(ctx, w, h);

    // 电影级暗角（Vignette）
    const vig = ctx.createRadialGradient(w * 0.5, h * 0.48, w * 0.28, w * 0.5, h * 0.5, w * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(4,2,8,0.68)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);

    cache[cacheKey] = off;
    return off;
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
      const blend = ctx.createLinearGradient(0, h * 0.58, 0, h);
      blend.addColorStop(0, 'rgba(6,4,10,0)');
      blend.addColorStop(1, chapterKey === 'altar' ? 'rgba(6,4,10,0.62)' : chapterKey === 'title' ? 'rgba(5,3,10,0.48)' : 'rgba(6,4,10,0.44)');
      ctx.fillStyle = blend;
      ctx.fillRect(0, h * 0.58, w, h * 0.42);
      // 顶部轻压暗保证 HUD 清晰
      const topShade = ctx.createLinearGradient(0, 0, 0, h * 0.16);
      topShade.addColorStop(0, chapterKey === 'title' ? 'rgba(6,4,10,0.22)' : 'rgba(6,4,10,0.45)');
      topShade.addColorStop(1, 'rgba(6,4,10,0)');
      ctx.fillStyle = topShade;
      ctx.fillRect(0, 0, w, h * 0.16);
    } else {
      const fallbackKey = (chapterKey === 'altar' || chapterKey === 'title') ? 'blood' : chapterKey;
      const baked = getBakedChapter(fallbackKey, w, h);
      ctx.drawImage(baked, 0, 0, w, h);
    }

    // 首页封面专属：大教堂烛火暖金余烬缓慢升腾（不遮挡上方日蚀玫瑰花窗！）
    if (chapterKey === 'title') {
      ctx.save();
      for (let i = 0; i < 42; i++) {
        const px = ((i * 73 + Math.sin(t * 0.7 + i * 1.3) * 26 + t * (i % 2 ? 7 : -5) + w * 2) % w);
        const py = h - ((i * 53 + t * (16 + (i % 4) * 7)) % (h * 0.85));
        const alpha = (0.2 + 0.55 * Math.abs(Math.sin(t * 1.9 + i))) * Math.min(1, py / (h * 0.35));
        const col = i % 3 === 0 ? '255,120,70' : '255,214,112';
        ctx.fillStyle = `rgba(${col},${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(px, py, 1.2 + (i % 3) * 0.8, 0, Math.PI * 2);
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
