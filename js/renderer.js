// 哈基米骑士 - 中世纪战场 & 球体骑士 Canvas 渲染引擎
window.Hakimi = window.Hakimi || {};

window.Hakimi.Renderer = (function () {
  // ---- 工具函数 ----
  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function shadeColor(hex, percent) {
    let num = parseInt(hex.replace('#', ''), 16);
    let r = clamp((num >> 16) + percent, 0, 255);
    let g = clamp(((num >> 8) & 0x00ff) + percent, 0, 255);
    let b = clamp((num & 0x0000ff) + percent, 0, 255);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  // ---- 中世纪背景绘制 ----
  function drawBackground(ctx, w, h, theme, t) {
    // 天空渐变
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
    sky.addColorStop(0, theme.skyTop);
    sky.addColorStop(1, theme.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    // 远方星光/氛围微尘
    ctx.save();
    for (let i = 0; i < 24; i++) {
      const sx = ((i * 137.5) % w);
      const sy = ((i * 59.3) % (h * 0.45));
      const alpha = 0.2 + 0.35 * Math.sin(t * 1.8 + i);
      ctx.fillStyle = `rgba(255,245,210,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 3) * 0.7 + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 月亮/太阳光盘
    ctx.save();
    const moonX = w * 0.78;
    const moonY = h * 0.19;
    const glow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 72);
    glow.addColorStop(0, 'rgba(255,248,215,0.85)');
    glow.addColorStop(0.4, 'rgba(255,230,170,0.22)');
    glow.addColorStop(1, 'rgba(255,230,170,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff5d6';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 远景山丘 + 中世纪城堡剪影
    ctx.fillStyle = theme.hillBack;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.68);
    ctx.quadraticCurveTo(w * 0.22, h * 0.48, w * 0.48, h * 0.62);
    ctx.quadraticCurveTo(w * 0.75, h * 0.44, w, h * 0.62);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // 城堡剪影（中世纪塔楼与城垛）
    drawCastleSilhouette(ctx, w * 0.52, h * 0.56, theme.castle);

    // 近景丘陵
    ctx.fillStyle = theme.hillFront;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.quadraticCurveTo(w * 0.3, h * 0.58, w * 0.62, h * 0.7);
    ctx.quadraticCurveTo(w * 0.85, h * 0.61, w, h * 0.72);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // 地面石板/草地战斗台
    const groundY = h * 0.68;
    const grd = ctx.createLinearGradient(0, groundY, 0, h);
    grd.addColorStop(0, theme.groundEdge);
    grd.addColorStop(0.18, theme.ground);
    grd.addColorStop(1, shadeColor(theme.ground, -28));
    ctx.fillStyle = grd;
    ctx.fillRect(0, groundY, w, h - groundY);

    // 地面透视线/石砖纹理
    ctx.save();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(w, groundY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.lineWidth = 1.5;
    for (let i = 1; i <= 3; i++) {
      const y = groundY + i * ((h - groundY) / 3.5);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();

    // 战场中世纪小旗帜装饰
    drawFieldBanner(ctx, w * 0.08, groundY + 4, '#c94a38', t);
    drawFieldBanner(ctx, w * 0.92, groundY + 4, '#5a189a', t + 1.5);
  }

  function drawCastleSilhouette(ctx, cx, baseY, color) {
    ctx.save();
    ctx.fillStyle = color;
    // 主城墙
    ctx.fillRect(cx - 70, baseY - 38, 140, 46);
    // 左塔
    ctx.fillRect(cx - 88, baseY - 68, 28, 76);
    ctx.beginPath();
    ctx.moveTo(cx - 93, baseY - 68);
    ctx.lineTo(cx - 74, baseY - 96);
    ctx.lineTo(cx - 55, baseY - 68);
    ctx.closePath();
    ctx.fill();
    // 右塔
    ctx.fillRect(cx + 60, baseY - 64, 28, 72);
    ctx.beginPath();
    ctx.moveTo(cx + 55, baseY - 64);
    ctx.lineTo(cx + 74, baseY - 90);
    ctx.lineTo(cx + 93, baseY - 64);
    ctx.closePath();
    ctx.fill();
    // 中央高塔
    ctx.fillRect(cx - 22, baseY - 82, 44, 90);
    ctx.beginPath();
    ctx.moveTo(cx - 28, baseY - 82);
    ctx.lineTo(cx, baseY - 118);
    ctx.lineTo(cx + 28, baseY - 82);
    ctx.closePath();
    ctx.fill();
    // 城垛
    for (let x = -64; x <= 54; x += 16) {
      ctx.fillRect(cx + x, baseY - 46, 9, 9);
    }
    // 暖黄塔楼小窗
    ctx.fillStyle = 'rgba(255,214,102,0.55)';
    ctx.fillRect(cx - 5, baseY - 66, 10, 14);
    ctx.fillRect(cx - 78, baseY - 52, 7, 10);
    ctx.fillRect(cx + 71, baseY - 48, 7, 10);
    ctx.restore();
  }

  function drawFieldBanner(ctx, x, y, color, t) {
    ctx.save();
    ctx.strokeStyle = '#5c4033';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 56);
    ctx.stroke();

    const wave = Math.sin(t * 3.5) * 4;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - 54);
    ctx.quadraticCurveTo(x + 14, y - 50 + wave, x + 28, y - 46 - wave * 0.5);
    ctx.lineTo(x + 22, y - 38);
    ctx.quadraticCurveTo(x + 12, y - 36 + wave * 0.5, x, y - 34);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ---- 球体骑士绘制核心（可供战斗画布 & 选人/升阶预览共用） ----
  function drawKnightBall(ctx, opts) {
    const {
      x,
      y,
      radius = 36,
      color = '#c94a38',
      accent = '#f0b85b',
      helmet = 'greathelm',
      weapon = 'greatsword',
      expression = 'normal',
      facing = 1, // 1 向右（玩家），-1 向左（敌人）
      t = 0,
      hitFlash = 0,
      visual = {}, // 升阶视觉（plume, weaponGlow, helmTrim, aura, crown, cape, halo）
      tier = 1,
      shield = 0,
      isMinion = false,
      isBoss = false,
      isSelected = false,
    } = opts;

    const r = radius;
    const breath = Math.sin(t * 4.2) * 0.04;
    const sx = 1 - breath * 0.7;
    const sy = 1 + breath;

    ctx.save();
    ctx.translate(x, y);

    // 选中目标圈（敌人）
    if (isSelected) {
      ctx.save();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.ellipse(0, r * 0.92, r * 1.28, r * 0.36, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 地面投影
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.94, r * 0.95, r * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();

    // 升阶光环（3阶以上）
    if (visual.aura) {
      ctx.save();
      const auraR = r * (1.42 + 0.08 * Math.sin(t * 5));
      const ag = ctx.createRadialGradient(0, 0, r * 0.6, 0, 0, auraR);
      ag.addColorStop(0, visual.aura + '00');
      ag.addColorStop(0.65, visual.aura + '44');
      ag.addColorStop(1, visual.aura + '00');
      ctx.fillStyle = ag;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 5阶神话头顶圣环
    if (visual.halo) {
      ctx.save();
      ctx.strokeStyle = visual.halo;
      ctx.lineWidth = 3.5;
      ctx.shadowColor = visual.halo;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.ellipse(0, -r * 1.48 + Math.sin(t * 3) * 3, r * 0.65, r * 0.16, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.scale(facing * sx, sy);

    // 披风（4阶以上或 Boss）
    if (visual.cape || isBoss) {
      const capeColor = visual.cape || shadeColor(color, -40);
      const flutter = Math.sin(t * 5.2) * 5;
      ctx.save();
      ctx.fillStyle = capeColor;
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.15);
      ctx.quadraticCurveTo(-r * 1.25, r * 0.25 + flutter, -r * 1.38, r * 0.85 + flutter * 0.6);
      ctx.lineTo(-r * 0.4, r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // 球体主身（带立体中世纪球体高光渐变）
    const bodyGrad = ctx.createRadialGradient(-r * 0.28, -r * 0.3, r * 0.12, 0, 0, r * 1.05);
    if (hitFlash > 0) {
      bodyGrad.addColorStop(0, '#ffffff');
      bodyGrad.addColorStop(0.6, '#ffd6d6');
      bodyGrad.addColorStop(1, '#ff6b6b');
    } else {
      bodyGrad.addColorStop(0, shadeColor(color, 55));
      bodyGrad.addColorStop(0.55, color);
      bodyGrad.addColorStop(1, shadeColor(color, -42));
    }
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // 球体下缘胸甲金属腰带/纹章（避开嘴部表情区域）
    if (!isMinion) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = 'rgba(20,20,30,0.26)';
      ctx.fillRect(-r, r * 0.66, r * 2, r * 0.18);
      ctx.fillStyle = visual.helmTrim || accent;
      ctx.fillRect(r * 0.08, r * 0.66, r * 0.24, r * 0.18);
      ctx.restore();
    }

    // 球体描边
    ctx.strokeStyle = '#1b1b22';
    ctx.lineWidth = isMinion ? 2.2 : 3;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // 绘制面部表情（纯正骑士圆球颜艺，无猫元素）
    drawExpression(ctx, r, expression, t);

    // 绘制头盔（核心中世纪辨识度！）
    drawHelmet(ctx, r, helmet, accent, visual, tier, t);

    // 绘制右手/前侧武器（代表职业！）
    drawWeapon(ctx, r, weapon, accent, visual, tier, t);

    // 护盾透明球罩
    if (shield > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(114, 239, 221, 0.85)';
      ctx.fillStyle = 'rgba(72, 202, 228, 0.16)';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }

  // ---- 表情绘制 ----
  function drawExpression(ctx, r, expr, t) {
    ctx.save();
    const eyeY = r * 0.04;
    const lx = r * 0.02;
    const rx = r * 0.48;
    const mouthX = r * 0.25;
    const mouthY = r * 0.34;

    ctx.strokeStyle = '#14141c';
    ctx.fillStyle = '#14141c';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (expr === 'hurt') {
      // > < 痛痛表情
      ctx.lineWidth = Math.max(2.2, r * 0.08);
      ctx.beginPath();
      ctx.moveTo(lx - r * 0.09, eyeY - r * 0.09);
      ctx.lineTo(lx + r * 0.06, eyeY);
      ctx.lineTo(lx - r * 0.09, eyeY + r * 0.09);
      ctx.moveTo(rx + r * 0.09, eyeY - r * 0.09);
      ctx.lineTo(rx - r * 0.06, eyeY);
      ctx.lineTo(rx + r * 0.09, eyeY + r * 0.09);
      ctx.stroke();
      // 歪嘴
      ctx.beginPath();
      ctx.arc(mouthX, mouthY + r * 0.05, r * 0.12, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (expr === 'dead') {
      // X X 晕倒
      ctx.lineWidth = Math.max(2.2, r * 0.08);
      const s = r * 0.09;
      [lx, rx].forEach((ex) => {
        ctx.beginPath();
        ctx.moveTo(ex - s, eyeY - s);
        ctx.lineTo(ex + s, eyeY + s);
        ctx.moveTo(ex + s, eyeY - s);
        ctx.lineTo(ex - s, eyeY + s);
        ctx.stroke();
      });
      ctx.beginPath();
      ctx.arc(mouthX, mouthY + r * 0.04, r * 0.09, 0, Math.PI * 2);
      ctx.stroke();
    } else if (expr === 'victory') {
      // ^ ^ 开心月牙眼
      ctx.lineWidth = Math.max(2.4, r * 0.085);
      [lx, rx].forEach((ex) => {
        ctx.beginPath();
        ctx.arc(ex, eyeY + r * 0.04, r * 0.1, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      });
      // 大笑嘴
      ctx.fillStyle = '#c94a38';
      ctx.beginPath();
      ctx.arc(mouthX, mouthY - r * 0.02, r * 0.15, 0, Math.PI);
      ctx.fill();
      ctx.stroke();
    } else if (expr === 'attack' || expr === 'cast') {
      // 严肃怒吼/蓄力发亮眼
      const eyeColor = expr === 'cast' ? '#72efdd' : '#ffffff';
      [lx, rx].forEach((ex) => {
        ctx.fillStyle = eyeColor;
        ctx.beginPath();
        ctx.arc(ex, eyeY, r * 0.11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#14141c';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = expr === 'cast' ? '#4361ee' : '#14141c';
        ctx.beginPath();
        ctx.arc(ex + r * 0.03, eyeY, r * 0.055, 0, Math.PI * 2);
        ctx.fill();
      });
      // 霸气斜眉
      ctx.strokeStyle = '#14141c';
      ctx.lineWidth = Math.max(2.6, r * 0.09);
      ctx.beginPath();
      ctx.moveTo(lx - r * 0.11, eyeY - r * 0.16);
      ctx.lineTo(lx + r * 0.12, eyeY - r * 0.07);
      ctx.moveTo(rx + r * 0.11, eyeY - r * 0.16);
      ctx.lineTo(rx - r * 0.12, eyeY - r * 0.07);
      ctx.stroke();
      // 张嘴战吼
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.ellipse(mouthX, mouthY + r * 0.02, r * 0.14, r * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      // normal / lowhp / shield
      const blink = Math.sin(t * 1.4) > 0.97;
      if (blink) {
        ctx.lineWidth = 2.4;
        [lx, rx].forEach((ex) => {
          ctx.beginPath();
          ctx.moveTo(ex - r * 0.1, eyeY);
          ctx.lineTo(ex + r * 0.1, eyeY);
          ctx.stroke();
        });
      } else {
        [lx, rx].forEach((ex) => {
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.ellipse(ex, eyeY, r * 0.11, r * 0.13, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = '#14141c';
          ctx.beginPath();
          ctx.arc(ex + r * 0.03, eyeY, r * 0.06, 0, Math.PI * 2);
          ctx.fill();
          // 眼神高光
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(ex + r * 0.05, eyeY - r * 0.03, r * 0.024, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      // 坚毅眉毛
      ctx.lineWidth = Math.max(2, r * 0.065);
      if (expr === 'lowhp') {
        ctx.beginPath();
        ctx.moveTo(lx - r * 0.1, eyeY - r * 0.12);
        ctx.lineTo(lx + r * 0.09, eyeY - r * 0.17);
        ctx.moveTo(rx + r * 0.1, eyeY - r * 0.12);
        ctx.lineTo(rx - r * 0.09, eyeY - r * 0.17);
        ctx.stroke();
        // 冷汗滴
        ctx.fillStyle = '#72efdd';
        ctx.beginPath();
        ctx.moveTo(-r * 0.35, -r * 0.08);
        ctx.quadraticCurveTo(-r * 0.24, r * 0.1, -r * 0.35, r * 0.16);
        ctx.quadraticCurveTo(-r * 0.46, r * 0.1, -r * 0.35, -r * 0.08);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.moveTo(lx - r * 0.1, eyeY - r * 0.17);
        ctx.lineTo(lx + r * 0.1, eyeY - r * 0.13);
        ctx.moveTo(rx + r * 0.1, eyeY - r * 0.17);
        ctx.lineTo(rx - r * 0.1, eyeY - r * 0.13);
        ctx.stroke();
      }
      // 嘴角
      ctx.lineWidth = Math.max(2, r * 0.065);
      ctx.beginPath();
      if (expr === 'lowhp') {
        ctx.moveTo(mouthX - r * 0.12, mouthY + r * 0.04);
        ctx.quadraticCurveTo(mouthX, mouthY - r * 0.04, mouthX + r * 0.12, mouthY + r * 0.04);
      } else {
        ctx.arc(mouthX, mouthY - r * 0.06, r * 0.12, 0.25, Math.PI - 0.25);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- 中世纪头盔绘制 ----
  function drawHelmet(ctx, r, type, accent, visual, tier, t) {
    ctx.save();
    const steel = '#b8c0cc';
    const steelDark = '#5c6675';
    const trim = visual.helmTrim || accent || '#ffd166';
    const plumeColor = visual.plume || '#e63946';

    ctx.strokeStyle = '#1b1b22';
    ctx.lineWidth = Math.max(2, r * 0.068);

    // 顶部羽饰（指挥官 / 升阶2阶以上均有中世纪马鬃羽饰）
    if (type === 'plumehelm' || visual.plume || tier >= 2) {
      const wave = Math.sin(t * 5) * 3;
      ctx.fillStyle = plumeColor;
      ctx.beginPath();
      ctx.moveTo(-r * 0.1, -r * 0.95);
      ctx.quadraticCurveTo(-r * 0.72, -r * 1.55 + wave, -r * 1.08, -r * 0.9 + wave);
      ctx.quadraticCurveTo(-r * 0.62, -r * 0.95, -r * 0.18, -r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    if (type === 'greathelm') {
      // 重骑士：桶形十字盔顶 + 护鼻铁条
      const g = ctx.createLinearGradient(-r, -r, r, -r * 0.2);
      g.addColorStop(0, steelDark);
      g.addColorStop(0.5, '#e2e8f0');
      g.addColorStop(1, steel);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -r * 0.08, r * 1.03, Math.PI * 1.04, Math.PI * 1.98);
      ctx.lineTo(r * 0.98, -r * 0.28);
      ctx.lineTo(-r * 0.98, -r * 0.28);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 金色十字饰条 + 护鼻
      ctx.fillStyle = trim;
      ctx.fillRect(-r * 0.95, -r * 0.42, r * 1.9, r * 0.14);
      ctx.fillRect(r * 0.18, -r * 0.98, r * 0.14, r * 0.95);
      ctx.strokeRect(r * 0.18, -r * 0.98, r * 0.14, r * 0.95);
    } else if (type === 'arcanehood') {
      // 魔法骑士：秘银星辰尖顶头盔 + 发光蓝宝石
      const g = ctx.createLinearGradient(-r, -r, r, 0);
      g.addColorStop(0, '#3a0ca3');
      g.addColorStop(0.5, '#4361ee');
      g.addColorStop(1, '#7209b7');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -r * 0.06, r * 1.04, Math.PI * 1.02, Math.PI * 1.96);
      ctx.lineTo(r * 0.95, -r * 0.22);
      ctx.quadraticCurveTo(r * 0.25, -r * 0.48, -r * 0.95, -r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 银边饰框 + 发光魔力宝石
      ctx.fillStyle = '#72efdd';
      ctx.beginPath();
      ctx.moveTo(r * 0.25, -r * 0.78);
      ctx.lineTo(r * 0.42, -r * 0.5);
      ctx.lineTo(r * 0.25, -r * 0.28);
      ctx.lineTo(r * 0.08, -r * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (type === 'plumehelm') {
      // 骑士指挥官：皇家鎏金羽冠头盔
      const g = ctx.createLinearGradient(-r, -r, r, -r * 0.2);
      g.addColorStop(0, '#b07d12');
      g.addColorStop(0.5, '#ffd166');
      g.addColorStop(1, '#e9c46a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -r * 0.08, r * 1.04, Math.PI * 1.04, Math.PI * 1.98);
      ctx.lineTo(r * 1.02, -r * 0.26);
      ctx.quadraticCurveTo(r * 0.25, -r * 0.42, -r * 0.98, -r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 额前红宝石徽章
      ctx.fillStyle = '#e63946';
      ctx.beginPath();
      ctx.arc(r * 0.25, -r * 0.48, r * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (type === 'fortress') {
      // 盾卫：超厚重圆顶铆钉堡垒盔 + 护颊
      const g = ctx.createLinearGradient(-r, -r, r, 0);
      g.addColorStop(0, '#495057');
      g.addColorStop(0.5, '#adb5bd');
      g.addColorStop(1, '#6c757d');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -r * 0.05, r * 1.07, Math.PI * 0.95, Math.PI * 2.02);
      ctx.lineTo(r * 1.05, -r * 0.24);
      ctx.lineTo(-r * 1.05, -r * 0.24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 护颊钢板
      ctx.fillStyle = steelDark;
      ctx.beginPath();
      ctx.roundRect(-r * 0.98, -r * 0.24, r * 0.42, r * 0.66, 6);
      ctx.fill();
      ctx.stroke();
      // 额头铆钉
      ctx.fillStyle = trim;
      [-0.55, -0.15, 0.25, 0.65].forEach((ox) => {
        ctx.beginPath();
        ctx.arc(r * ox, -r * 0.36, r * 0.055, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (type === 'jousthelm') {
      // 长矛骑士：流线型比武尖喙盔 + 两侧小翼
      const g = ctx.createLinearGradient(-r, -r, r, -r * 0.2);
      g.addColorStop(0, '#4895ef');
      g.addColorStop(0.5, '#e2e8f0');
      g.addColorStop(1, '#90e0ef');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-r * 1.02, -r * 0.24);
      ctx.arc(0, -r * 0.08, r * 1.03, Math.PI * 1.05, Math.PI * 1.85);
      ctx.lineTo(r * 1.24, -r * 0.26); // 尖喙前伸
      ctx.lineTo(r * 0.85, -r * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 侧边银翼
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-r * 0.35, -r * 0.52);
      ctx.lineTo(-r * 1.15, -r * 0.95);
      ctx.lineTo(-r * 0.88, -r * 0.56);
      ctx.lineTo(-r * 0.42, -r * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (type === 'winghelm') {
      // 圣骑士：圣殿金翼头盔 + 十字光辉
      const g = ctx.createLinearGradient(-r, -r, r, -r * 0.2);
      g.addColorStop(0, '#e9c46a');
      g.addColorStop(0.5, '#fff8d6');
      g.addColorStop(1, '#d4a017');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, -r * 0.08, r * 1.04, Math.PI * 1.03, Math.PI * 1.98);
      ctx.lineTo(r * 1.0, -r * 0.25);
      ctx.lineTo(-r * 1.0, -r * 0.25);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 金白天使小翼
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-r * 0.28, -r * 0.56);
      ctx.quadraticCurveTo(-r * 1.1, -r * 1.25, -r * 1.16, -r * 0.62);
      ctx.quadraticCurveTo(-r * 0.75, -r * 0.45, -r * 0.35, -r * 0.34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 额前神圣十字
      ctx.fillStyle = '#ff9e00';
      ctx.fillRect(r * 0.2, -r * 0.72, r * 0.1, r * 0.38);
      ctx.fillRect(r * 0.1, -r * 0.6, r * 0.3, r * 0.1);
    } else if (type === 'crown' || type === 'darkcrown' || type === 'icecrown') {
      // Boss 王冠
      ctx.fillStyle = type === 'darkcrown' ? '#7b2cbf' : type === 'icecrown' ? '#90e0ef' : '#ffd166';
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, -r * 0.55);
      ctx.lineTo(-r * 0.8, -r * 1.15);
      ctx.lineTo(-r * 0.32, -r * 0.82);
      ctx.lineTo(0, -r * 1.28);
      ctx.lineTo(r * 0.32, -r * 0.82);
      ctx.lineTo(r * 0.8, -r * 1.15);
      ctx.lineTo(r * 0.72, -r * 0.55);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (type === 'viking' || type === 'horns' || type === 'dragonhelm') {
      // 维京角盔 / 魔龙盔
      ctx.fillStyle = type === 'dragonhelm' ? '#2b2d42' : '#6c757d';
      ctx.beginPath();
      ctx.arc(0, -r * 0.1, r * 1.02, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 双角
      ctx.fillStyle = type === 'dragonhelm' ? '#e63946' : '#f1faee';
      ctx.beginPath();
      ctx.moveTo(-r * 0.72, -r * 0.52);
      ctx.quadraticCurveTo(-r * 1.35, -r * 0.9, -r * 1.08, -r * 1.36);
      ctx.quadraticCurveTo(-r * 0.95, -r * 0.85, -r * 0.48, -r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(r * 0.72, -r * 0.52);
      ctx.quadraticCurveTo(r * 1.35, -r * 0.9, r * 1.08, -r * 1.36);
      ctx.quadraticCurveTo(r * 0.95, -r * 0.85, r * 0.48, -r * 0.72);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (type === 'witch') {
      // 女巫尖帽
      ctx.fillStyle = '#3c096c';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.56, r * 1.15, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-r * 0.65, -r * 0.58);
      ctx.lineTo(-r * 0.12, -r * 1.55);
      ctx.lineTo(r * 0.65, -r * 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (type === 'shroom') {
      // 毒菇帽
      ctx.fillStyle = '#9d4edd';
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.52, r * 1.12, r * 0.52, 0, Math.PI, Math.PI * 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c77dff';
      ctx.beginPath();
      ctx.arc(-r * 0.4, -r * 0.75, r * 0.14, 0, Math.PI * 2);
      ctx.arc(r * 0.28, -r * 0.8, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 通用中世纪铁盔（小兵/山贼/侍从）
      ctx.fillStyle = type === 'leather' ? '#8d5b4c' : type === 'bandana' ? '#b5179e' : '#8d99ae';
      ctx.beginPath();
      ctx.arc(0, -r * 0.1, r * 1.02, Math.PI * 1.04, Math.PI * 1.98);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#495057';
      ctx.fillRect(-r * 1.0, -r * 0.26, r * 2.0, r * 0.14);
    }

    // 升阶3~5阶额外头盔王者冠饰
    if (visual.crown === 'royal') {
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.moveTo(-r * 0.52, -r * 0.88);
      ctx.lineTo(-r * 0.58, -r * 1.32);
      ctx.lineTo(-r * 0.2, -r * 1.06);
      ctx.lineTo(0, -r * 1.4);
      ctx.lineTo(r * 0.2, -r * 1.06);
      ctx.lineTo(r * 0.58, -r * 1.32);
      ctx.lineTo(r * 0.52, -r * 0.88);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (visual.crown === 'horns') {
      ctx.fillStyle = '#ffbe0b';
      ctx.beginPath();
      ctx.moveTo(-r * 0.5, -r * 0.85);
      ctx.lineTo(-r * 0.9, -r * 1.35);
      ctx.lineTo(-r * 0.25, -r * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (visual.crown === 'spikes' || visual.crown === 'crest') {
      ctx.fillStyle = trim;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.42);
      ctx.lineTo(-r * 0.22, -r * 0.95);
      ctx.lineTo(r * 0.22, -r * 0.95);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  // ---- 职业武器绘制 ----
  function drawWeapon(ctx, r, weapon, accent, visual, tier, t) {
    ctx.save();
    const bob = Math.sin(t * 4.5) * 2.5;
    const scaleTier = 1 + (tier - 1) * 0.06;
    ctx.translate(r * 0.88, r * 0.18 + bob);
    ctx.scale(scaleTier, scaleTier);

    if (visual.weaponGlow) {
      ctx.shadowColor = visual.weaponGlow;
      ctx.shadowBlur = 12;
    }

    ctx.strokeStyle = '#1b1b22';
    ctx.lineWidth = Math.max(2, r * 0.065);
    ctx.lineJoin = 'round';

    if (weapon === 'greatsword' || weapon === 'darkblade') {
      ctx.rotate(-0.35);
      // 巨剑刃
      ctx.fillStyle = weapon === 'darkblade' ? '#7b2cbf' : visual.weaponGlow ? '#f8f9fa' : '#d8dee9';
      ctx.beginPath();
      ctx.moveTo(-r * 0.13, 0);
      ctx.lineTo(-r * 0.16, -r * 1.45);
      ctx.lineTo(0, -r * 1.75);
      ctx.lineTo(r * 0.16, -r * 1.45);
      ctx.lineTo(r * 0.13, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 剑脊血槽
      ctx.strokeStyle = visual.weaponGlow || '#8d99ae';
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.15);
      ctx.lineTo(0, -r * 1.42);
      ctx.stroke();
      // 护手与剑柄
      ctx.strokeStyle = '#1b1b22';
      ctx.fillStyle = '#e9c46a';
      ctx.fillRect(-r * 0.34, -r * 0.06, r * 0.68, r * 0.14);
      ctx.strokeRect(-r * 0.34, -r * 0.06, r * 0.68, r * 0.14);
      ctx.fillStyle = '#5c4033';
      ctx.fillRect(-r * 0.08, r * 0.08, r * 0.16, r * 0.36);
      ctx.strokeRect(-r * 0.08, r * 0.08, r * 0.16, r * 0.36);
    } else if (weapon === 'runeblade') {
      ctx.rotate(-0.32);
      // 符文法剑
      const bg = ctx.createLinearGradient(0, 0, 0, -r * 1.55);
      bg.addColorStop(0, '#4361ee');
      bg.addColorStop(1, visual.weaponGlow || '#72efdd');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(-r * 0.11, 0);
      ctx.lineTo(-r * 0.14, -r * 1.32);
      ctx.lineTo(0, -r * 1.62);
      ctx.lineTo(r * 0.14, -r * 1.32);
      ctx.lineTo(r * 0.11, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 浮空魔力法球
      ctx.fillStyle = visual.weaponGlow || '#72efdd';
      ctx.beginPath();
      ctx.arc(r * 0.36, -r * 0.85 + Math.sin(t * 7) * 4, r * 0.16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // 护手
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-r * 0.28, -r * 0.05, r * 0.56, r * 0.12);
      ctx.strokeRect(-r * 0.28, -r * 0.05, r * 0.56, r * 0.12);
    } else if (weapon === 'banner') {
      // 骑士指挥官：高耸皇家战旗
      ctx.fillStyle = '#5c4033';
      ctx.fillRect(-r * 0.06, -r * 1.75, r * 0.12, r * 2.15);
      ctx.strokeRect(-r * 0.06, -r * 1.75, r * 0.12, r * 2.15);
      // 矛尖
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(0, -r * 2.05);
      ctx.lineTo(-r * 0.14, -r * 1.74);
      ctx.lineTo(r * 0.14, -r * 1.74);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 飘扬旗面
      const wv = Math.sin(t * 6) * 5;
      ctx.fillStyle = visual.plume || '#c94a38';
      ctx.beginPath();
      ctx.moveTo(r * 0.06, -r * 1.68);
      ctx.quadraticCurveTo(r * 0.55, -r * 1.62 + wv, r * 0.96, -r * 1.54 - wv * 0.5);
      ctx.lineTo(r * 0.78, -r * 1.28);
      ctx.lineTo(r * 0.96, -r * 1.02 + wv * 0.5);
      ctx.quadraticCurveTo(r * 0.55, -r * 1.04 + wv, r * 0.06, -r * 1.0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 旗面金十字
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(r * 0.28, -r * 1.52, r * 0.1, r * 0.34);
      ctx.fillRect(r * 0.18, -r * 1.4, r * 0.32, r * 0.1);
    } else if (weapon === 'towershield') {
      // 盾卫：厚重铁壁塔盾（握在最前侧，霸气十足）
      ctx.translate(-r * 0.05, r * 0.02);
      const sg = ctx.createLinearGradient(-r * 0.4, -r * 0.8, r * 0.4, r * 0.8);
      sg.addColorStop(0, '#495057');
      sg.addColorStop(0.5, '#adb5bd');
      sg.addColorStop(1, '#2a9d8f');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(-r * 0.4, -r * 0.75);
      ctx.lineTo(r * 0.4, -r * 0.75);
      ctx.lineTo(r * 0.42, r * 0.18);
      ctx.quadraticCurveTo(0, r * 0.85, 0, r * 0.85);
      ctx.quadraticCurveTo(0, r * 0.85, -r * 0.42, r * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 盾面金边十字纹
      ctx.fillStyle = visual.helmTrim || '#ffd166';
      ctx.fillRect(-r * 0.08, -r * 0.62, r * 0.16, r * 1.12);
      ctx.fillRect(-r * 0.3, -r * 0.18, r * 0.6, r * 0.16);
    } else if (weapon === 'lance') {
      // 长矛骑士：超长螺旋骑士骑枪
      ctx.rotate(0.18);
      ctx.fillStyle = visual.weaponGlow || '#e2e8f0';
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.18);
      ctx.lineTo(r * 1.55, -r * 0.04);
      ctx.lineTo(-r * 0.55, r * 0.18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 螺旋条纹
      ctx.strokeStyle = '#0096c7';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 4; i++) {
        const lx = -r * 0.25 + i * r * 0.35;
        ctx.beginPath();
        ctx.moveTo(lx, -r * 0.12 + i * 1.2);
        ctx.lineTo(lx + r * 0.12, r * 0.12 - i * 1.2);
        ctx.stroke();
      }
      // 锥形护手
      ctx.strokeStyle = '#1b1b22';
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(-r * 0.55, 0, r * 0.24, -Math.PI * 0.5, Math.PI * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (weapon === 'warhammer') {
      // 圣骑士：圣光战锤
      ctx.rotate(-0.26);
      ctx.fillStyle = '#7f5539';
      ctx.fillRect(-r * 0.08, -r * 1.15, r * 0.16, r * 1.52);
      ctx.strokeRect(-r * 0.08, -r * 1.15, r * 0.16, r * 1.52);
      // 巨型金锤头
      ctx.fillStyle = visual.weaponGlow || '#ffd166';
      ctx.beginPath();
      ctx.roundRect(-r * 0.44, -r * 1.5, r * 0.88, r * 0.52, 6);
      ctx.fill();
      ctx.stroke();
      // 圣光十字刻纹
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-r * 0.06, -r * 1.4, r * 0.12, r * 0.32);
      ctx.fillRect(-r * 0.18, -r * 1.3, r * 0.36, r * 0.12);
    } else if (weapon === 'axe' || weapon === 'greataxe' || weapon === 'cleaver') {
      ctx.rotate(-0.3);
      ctx.fillStyle = '#5c4033';
      ctx.fillRect(-r * 0.07, -r * 1.2, r * 0.14, r * 1.55);
      ctx.strokeRect(-r * 0.07, -r * 1.2, r * 0.14, r * 1.55);
      ctx.fillStyle = '#adb5bd';
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.2);
      ctx.quadraticCurveTo(r * 0.65, -r * 1.35, r * 0.58, -r * 0.62);
      ctx.quadraticCurveTo(r * 0.22, -r * 0.72, 0, -r * 0.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (weapon === 'staff' || weapon === 'orb') {
      ctx.rotate(-0.18);
      ctx.fillStyle = '#6f4e37';
      ctx.fillRect(-r * 0.06, -r * 1.3, r * 0.12, r * 1.65);
      ctx.strokeRect(-r * 0.06, -r * 1.3, r * 0.12, r * 1.65);
      ctx.fillStyle = '#c77dff';
      ctx.beginPath();
      ctx.arc(0, -r * 1.38, r * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (weapon === 'bow') {
      ctx.strokeStyle = '#8d5b4c';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-r * 0.1, -r * 0.2, r * 0.72, -Math.PI * 0.45, Math.PI * 0.45);
      ctx.stroke();
      ctx.strokeStyle = '#f8f9fa';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -r * 0.9);
      ctx.lineTo(0, r * 0.5);
      ctx.stroke();
    } else {
      // 短剑 / 匕首 / 爪
      ctx.rotate(-0.32);
      ctx.fillStyle = '#ced4da';
      ctx.beginPath();
      ctx.moveTo(-r * 0.09, 0);
      ctx.lineTo(0, -r * 1.15);
      ctx.lineTo(r * 0.09, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e9c46a';
      ctx.fillRect(-r * 0.22, -r * 0.04, r * 0.44, r * 0.1);
    }

    ctx.restore();
  }

  // ---- 绘制头顶血条、状态标签与敌人意图 ----
  function drawUnitHUD(ctx, unit, x, y, radius, isPlayer) {
    const barW = Math.max(76, radius * 2.15);
    const barH = 10;
    const barX = x - barW / 2;
    const barY = y + radius + 16;

    // 名称
    ctx.save();
    ctx.font = 'bold 12px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillText(unit.name, x + 1, barY + 25);
    ctx.fillStyle = unit.isBoss ? '#ffd166' : '#f8f9fa';
    ctx.fillText(unit.name, x, barY + 24);

    // 血条底框
    ctx.fillStyle = 'rgba(15,15,22,0.82)';
    ctx.beginPath();
    ctx.roundRect(barX - 2, barY - 2, barW + 4, barH + 4, 5);
    ctx.fill();

    // 血条填充
    const hpPct = clamp(unit.hp / unit.maxHp, 0, 1);
    ctx.fillStyle = isPlayer ? (hpPct > 0.35 ? '#52b788' : '#e63946') : unit.isBoss ? '#d90429' : '#e76f51';
    if (hpPct > 0) {
      ctx.beginPath();
      ctx.roundRect(barX, barY, barW * hpPct, barH, 3);
      ctx.fill();
    }

    // 护盾覆层条
    if (unit.shield > 0) {
      const shPct = clamp(unit.shield / unit.maxHp, 0, 1);
      ctx.fillStyle = 'rgba(114,239,221,0.85)';
      ctx.fillRect(barX, barY, barW * shPct, 3.5);
    }

    // 血量数字
    ctx.font = 'bold 10px Consolas, monospace';
    ctx.fillStyle = '#ffffff';
    const hpText = `${Math.ceil(unit.hp)}/${Math.ceil(unit.maxHp)}${unit.shield > 0 ? ` (+${Math.ceil(unit.shield)})` : ''}`;
    ctx.fillText(hpText, x, barY + 9);

    // 状态图标徽章（在血条下方）
    const badges = [];
    if (unit.statuses) {
      if (unit.statuses.vuln > 0) badges.push({ text: `破甲${unit.statuses.vuln}`, bg: '#e63946' });
      if (unit.statuses.burn > 0) badges.push({ text: `灼烧${unit.statuses.burn}`, bg: '#f77f00' });
      if (unit.statuses.bleed > 0) badges.push({ text: `流血${unit.statuses.bleed}`, bg: '#9d0208' });
      if (unit.statuses.poison > 0) badges.push({ text: `中毒${unit.statuses.poison}`, bg: '#7209b7' });
      if (unit.statuses.stun > 0) badges.push({ text: unit.statuses.stunType === 'freeze' ? '❄️冻结' : '💫眩晕', bg: '#00b4d8' });
      if (unit.statuses.thorns > 0) badges.push({ text: `荆棘${unit.statuses.thorns}`, bg: '#2a9d8f' });
      if (unit.statuses.evade > 0) badges.push({ text: `闪避${unit.statuses.evade}`, bg: '#4895ef' });
      if (unit.statuses.fury > 0) badges.push({ text: `狂暴`, bg: '#ff5400' });
    }
    if (badges.length > 0) {
      let bx = x - (badges.length * 46) / 2 + 23;
      const by = barY + 38;
      ctx.font = 'bold 10px "Microsoft YaHei", sans-serif';
      badges.forEach((b) => {
        ctx.fillStyle = b.bg;
        ctx.beginPath();
        ctx.roundRect(bx - 21, by - 9, 42, 16, 4);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillText(b.text, bx, by + 2.5);
        bx += 46;
      });
    }

    // 敌人头顶“下回合意图”牌
    if (!isPlayer && unit.hp > 0 && unit.nextIntent) {
      const intent = unit.nextIntent;
      const iy = y - radius - 38;
      ctx.font = 'bold 12px "Microsoft YaHei", sans-serif';
      const label = intent.label;
      const tw = ctx.measureText(label).width + 18;
      ctx.fillStyle = intent.bg || 'rgba(20,20,30,0.85)';
      ctx.strokeStyle = intent.border || '#ffd166';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(x - tw / 2, iy - 12, tw, 24, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(label, x, iy + 4);
    }

    ctx.restore();
  }

  // ---- 预览小画布渲染（职业选择卡片 & 升阶选择卡片） ----
  function renderPreview(canvas, cfg) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    // 柔和中世纪盾徽圆底
    const bg = ctx.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w * 0.48);
    bg.addColorStop(0, 'rgba(255,214,102,0.18)');
    bg.addColorStop(1, 'rgba(15,18,28,0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w * 0.48, 0, Math.PI * 2);
    ctx.fill();

    drawKnightBall(ctx, {
      x: w * 0.46,
      y: h * 0.58,
      radius: Math.min(w, h) * 0.25,
      color: cfg.color,
      accent: cfg.accent,
      helmet: cfg.helmet,
      weapon: cfg.weapon,
      expression: cfg.expression || 'normal',
      facing: 1,
      t: cfg.t || 0.6,
      visual: cfg.visual || {},
      tier: cfg.tier || 1,
      shield: cfg.shield || 0,
    });
  }

  // ---- 主战场帧渲染 ----
  function renderBattleFrame(ctx, w, h, state, t) {
    ctx.save();
    // 屏幕震动
    if (state.shake > 0) {
      const dx = (Math.random() - 0.5) * state.shake * 10;
      const dy = (Math.random() - 0.5) * state.shake * 8;
      ctx.translate(dx, dy);
    }

    drawBackground(ctx, w, h, state.theme, t);

    // 指挥官侍从球（排在主角左后/前方下方）
    if (state.minions && state.minions.length > 0) {
      state.minions.forEach((m, idx) => {
        const mx = m.x + (m.lunge || 0);
        const my = m.y;
        drawKnightBall(ctx, {
          x: mx,
          y: my,
          radius: 19,
          color: '#e9c46a',
          accent: '#ffffff',
          helmet: 'bucket',
          weapon: 'lance',
          expression: m.expr || 'normal',
          facing: 1,
          t: t + idx * 0.9,
          isMinion: true,
        });
      });
    }

    // 玩家骑士球
    const p = state.player;
    if (p) {
      const px = p.x + (p.lunge || 0);
      const py = p.y;
      drawKnightBall(ctx, {
        x: px,
        y: py,
        radius: 44,
        color: p.color,
        accent: p.accent,
        helmet: p.helmet,
        weapon: p.weapon,
        expression: p.expr || (p.hp <= 0 ? 'dead' : p.hp / p.maxHp < 0.3 ? 'lowhp' : 'normal'),
        facing: 1,
        t,
        hitFlash: p.hitFlash || 0,
        visual: p.visual || {},
        tier: p.tier || 1,
        shield: p.shield || 0,
      });
      drawUnitHUD(ctx, p, p.x, p.y, 44, true);
    }

    // 敌方球体单位
    state.enemies.forEach((e, idx) => {
      if (e.deadAlpha <= 0) return;
      ctx.save();
      ctx.globalAlpha = clamp(e.deadAlpha, 0, 1);
      const rad = Math.round(38 * (e.size || 1));
      const ex = e.x + (e.lunge || 0);
      const ey = e.y;
      drawKnightBall(ctx, {
        x: ex,
        y: ey,
        radius: rad,
        color: e.color,
        accent: '#ffd166',
        helmet: e.helmet,
        weapon: e.weapon,
        expression: e.hp <= 0 ? 'dead' : e.expr || 'normal',
        facing: -1,
        t: t + idx * 1.1,
        hitFlash: e.hitFlash || 0,
        isBoss: !!e.isBoss,
        shield: e.shield || 0,
        isSelected: idx === state.selectedEnemy && e.hp > 0,
      });
      if (e.hp > 0) {
        drawUnitHUD(ctx, e, e.x, e.y, rad, false);
      }
      ctx.restore();
    });

    // 粒子特效
    state.particles.forEach((pt) => {
      ctx.save();
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      if (pt.shape === 'slash') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = pt.size;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(pt.x - 24, pt.y - 24);
        ctx.lineTo(pt.x + 24, pt.y + 24);
        ctx.stroke();
      } else if (pt.shape === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1.8 - pt.life / pt.maxLife), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    });

    // 飘字伤害/治疗/格挡
    state.floats.forEach((f) => {
      ctx.save();
      ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
      ctx.font = `900 ${f.size || 20}px "Microsoft YaHei", sans-serif`;
      ctx.textAlign = 'center';
      ctx.strokeStyle = '#121218';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color || '#ffffff';
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    });

    ctx.restore();
  }

  return {
    drawKnightBall,
    renderPreview,
    renderBattleFrame,
  };
})();
