// 哈基米骑士 v30.0 - 暗黑奇幻荣耀战绩分享海报生成器（离线 Canvas 导出高精 PNG）
// 全量矢量蚀刻徽记（零系统彩色 emoji）· 动态高度 · 2×3 装备卡片格 · 暗金菱形盾徽印章 · 无尽裂隙专属标题
window.Hakimi = window.Hakimi || {};

window.Hakimi.Poster = (function () {
  function loadImage(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function wrapLines(ctx, text, maxW) {
    const chars = Array.from(String(text || ''));
    const lines = [];
    let cur = '';
    for (const ch of chars) {
      if (ctx.measureText(cur + ch).width > maxW && cur) {
        lines.push(cur);
        cur = ch;
      } else {
        cur += ch;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function truncateText(ctx, text, maxW) {
    const s = String(text || '');
    if (ctx.measureText(s).width <= maxW) return s;
    const chars = Array.from(s);
    while (chars.length > 1 && ctx.measureText(chars.join('') + '…').width > maxW) {
      chars.pop();
    }
    return chars.join('') + '…';
  }

  // ---- 矢量蚀刻几何徽记（替代所有系统彩色 emoji）----
  function drawDiamond(ctx, x, y, r, fill, stroke, lineWidth) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = lineWidth || 1.2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFourPointStar(ctx, x, y, outerR, innerR, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4 - Math.PI / 2;
      const rad = i % 2 === 0 ? outerR : innerR;
      const px = x + Math.cos(ang) * rad;
      const py = y + Math.sin(ang) * rad;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawVectorCrown(ctx, cx, cy, scale, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.6;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-12, 8);
    ctx.lineTo(-14, -5);
    ctx.lineTo(-6, 1);
    ctx.lineTo(0, -10);
    ctx.lineTo(6, 1);
    ctx.lineTo(14, -5);
    ctx.lineTo(12, 8);
    ctx.closePath();
    ctx.fill();
    // 底座横条
    ctx.fillRect(-11, 10, 22, 2.6);
    ctx.restore();
  }

  function drawStatGlyph(ctx, type, cx, cy, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (type === 'hp') {
      // 蚀刻心形
      ctx.beginPath();
      ctx.moveTo(0, 5);
      ctx.bezierCurveTo(-6.5, 0.5, -6.5, -5.5, -2.8, -5.5);
      ctx.bezierCurveTo(-1, -5.5, 0, -4, 0, -2.6);
      ctx.bezierCurveTo(0, -4, 1, -5.5, 2.8, -5.5);
      ctx.bezierCurveTo(6.5, -5.5, 6.5, 0.5, 0, 5);
      ctx.stroke();
    } else if (type === 'atk') {
      // 斜剑
      ctx.beginPath();
      ctx.moveTo(-5, 5);
      ctx.lineTo(5, -5);
      ctx.moveTo(2, -5);
      ctx.lineTo(5, -5);
      ctx.lineTo(5, -2);
      ctx.moveTo(-3.8, 1.2);
      ctx.lineTo(-1.2, 3.8);
      ctx.stroke();
    } else if (type === 'def') {
      // 纹章盾
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.lineTo(5, -3.5);
      ctx.lineTo(4.2, 2);
      ctx.lineTo(0, 5.8);
      ctx.lineTo(-4.2, 2);
      ctx.lineTo(-5, -3.5);
      ctx.closePath();
      ctx.stroke();
    } else if (type === 'crit') {
      // 四角芒星
      drawFourPointStar(ctx, 0, 0, 6, 2, color);
    } else if (type === 'dodge') {
      // 疾风弧线
      ctx.beginPath();
      ctx.moveTo(-5, -2);
      ctx.quadraticCurveTo(0, -5, 4.5, -1.5);
      ctx.moveTo(-4, 2.2);
      ctx.quadraticCurveTo(1, 0, 5.5, 2.6);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSlotGlyph(ctx, slotId, cx, cy, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (slotId === 'helmet') {
      // 骑士头盔
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, Math.PI, 0, false);
      ctx.lineTo(6.2, 5.5);
      ctx.lineTo(2.2, 6.5);
      ctx.lineTo(2.2, 2.5);
      ctx.lineTo(-2.2, 2.5);
      ctx.lineTo(-2.2, 6.5);
      ctx.lineTo(-6.2, 5.5);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-4.5, 0.2);
      ctx.lineTo(4.5, 0.2);
      ctx.stroke();
    } else if (slotId === 'armor') {
      // 胸甲
      ctx.beginPath();
      ctx.moveTo(-4, -6.5);
      ctx.lineTo(4, -6.5);
      ctx.lineTo(7, -3.5);
      ctx.lineTo(5, -0.5);
      ctx.lineTo(4.5, 6.5);
      ctx.lineTo(0, 5.2);
      ctx.lineTo(-4.5, 6.5);
      ctx.lineTo(-5, -0.5);
      ctx.lineTo(-7, -3.5);
      ctx.closePath();
      ctx.stroke();
    } else if (slotId === 'pants') {
      // 护腿/战裙
      ctx.beginPath();
      ctx.moveTo(-5.2, -6.2);
      ctx.lineTo(5.2, -6.2);
      ctx.lineTo(6, 6.2);
      ctx.lineTo(1.6, 6.2);
      ctx.lineTo(0, -0.5);
      ctx.lineTo(-1.6, 6.2);
      ctx.lineTo(-6, 6.2);
      ctx.closePath();
      ctx.stroke();
    } else if (slotId === 'boots') {
      // 战靴
      ctx.beginPath();
      ctx.moveTo(-3.5, -6.2);
      ctx.lineTo(1.8, -6.2);
      ctx.lineTo(1.8, 1.8);
      ctx.lineTo(6.5, 3.2);
      ctx.lineTo(6.5, 6.2);
      ctx.lineTo(-4.2, 6.2);
      ctx.closePath();
      ctx.stroke();
    } else if (slotId === 'weapon') {
      // 利剑
      ctx.beginPath();
      ctx.moveTo(-5.8, 5.8);
      ctx.lineTo(5.8, -5.8);
      ctx.moveTo(2.4, -5.8);
      ctx.lineTo(5.8, -5.8);
      ctx.lineTo(5.8, -2.4);
      ctx.moveTo(-4.4, 1.4);
      ctx.lineTo(-1.4, 4.4);
      ctx.stroke();
    } else if (slotId === 'backpack') {
      // 行囊/背包
      ctx.beginPath();
      ctx.roundRect(-5.4, -4, 10.8, 10.4, 2.2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -4, 2.8, Math.PI, 0, false);
      ctx.moveTo(-5.4, -0.2);
      ctx.lineTo(5.4, -0.2);
      ctx.moveTo(-1.5, -0.2);
      ctx.lineTo(-1.5, 2.4);
      ctx.lineTo(1.5, 2.4);
      ctx.lineTo(1.5, -0.2);
      ctx.stroke();
    } else {
      drawDiamond(ctx, 0, 0, 5, null, color, 1.4);
    }
    ctx.restore();
  }

  function drawCornerOrnament(ctx, x, y, dx, dy, color) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x + dx * 18, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * 18);
    ctx.stroke();
    drawDiamond(ctx, x + dx * 7, y + dy * 7, 3, color, null);
    ctx.restore();
  }

  function drawSealBadge(ctx, sx, sy, mode, gradeText) {
    // 暗金菱形盾徽印章（替代系统 emoji 皇冠圆章）
    ctx.save();
    const isTop = mode === 'final' || mode === 'endless' || gradeText === 'S';

    // 外层柔光
    const glow = ctx.createRadialGradient(sx, sy, 12, sx, sy, 60);
    glow.addColorStop(0, isTop ? 'rgba(218, 175, 72, 0.34)' : 'rgba(130, 102, 180, 0.22)');
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(sx, sy, 60, 0, Math.PI * 2);
    ctx.fill();

    // 旋转暗金菱形底座
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.PI / 4);

    // 外框
    const outerGrad = ctx.createLinearGradient(-34, -34, 34, 34);
    outerGrad.addColorStop(0, '#f3d786');
    outerGrad.addColorStop(0.5, '#b88628');
    outerGrad.addColorStop(1, '#6f4b10');
    ctx.fillStyle = isTop ? 'rgba(34, 21, 10, 0.96)' : 'rgba(24, 18, 36, 0.96)';
    ctx.strokeStyle = outerGrad;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(-34, -34, 68, 68, 6);
    ctx.fill();
    ctx.stroke();

    // 内蚀刻细框
    ctx.strokeStyle = isTop ? 'rgba(243, 215, 134, 0.52)' : 'rgba(190, 170, 220, 0.42)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(-27, -27, 54, 54, 4);
    ctx.stroke();
    ctx.restore();

    // 上下左右微星点
    const starColor = isTop ? '#f2d37f' : '#c9bce0';
    drawDiamond(ctx, sx, sy - 49, 3.2, starColor, null);
    drawDiamond(ctx, sx - 49, sy, 2.8, starColor, null);
    drawDiamond(ctx, sx + 49, sy, 2.8, starColor, null);

    // 中心徽记
    if (mode === 'final') {
      drawVectorCrown(ctx, sx, sy - 3, 1.12, '#f5d782');
    } else if (mode === 'endless') {
      // 裂隙双菱星芒 + 层数标识
      drawFourPointStar(ctx, sx, sy - 4, 15, 5.5, '#f5d782');
      drawDiamond(ctx, sx, sy - 4, 6.5, '#2b1a0c', '#f5d782', 1.4);
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#f5d782';
      ctx.font = '900 32px Georgia, "Microsoft YaHei", serif';
      ctx.fillText(gradeText || 'S', sx, sy + 11);
    }

    // 底部铭牌丝带
    const ribbonText = mode === 'final' ? '传说通关' : (mode === 'endless' ? '裂隙突破' : '战绩评级');
    ctx.fillStyle = 'rgba(20, 13, 28, 0.96)';
    ctx.strokeStyle = isTop ? 'rgba(243, 215, 134, 0.72)' : 'rgba(170, 150, 200, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(sx - 40, sy + 36, 80, 22, 4);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2dca0';
    ctx.font = '800 12px "Microsoft YaHei", sans-serif';
    ctx.fillText(ribbonText, sx, sy + 51);
    ctx.restore();
  }

  async function downloadBattlePoster(runState, stageName, report, isFinalClear) {
    if (!runState) return false;
    const { CLASSES, RARITIES, EQUIP_SLOTS, HERO_PORTRAITS, computePlayerStats } = window.Hakimi;
    const cls = CLASSES[runState.classId];
    const comp = computePlayerStats(runState);

    const endlessFloor = (runState && runState.endlessFloor > 0) ? Math.floor(runState.endlessFloor) : 0;
    const isEndless = endlessFloor > 0;
    const badgeMode = isEndless ? 'endless' : (isFinalClear ? 'final' : 'normal');

    // 先创建测量用离屏上下文计算动态高度（进化路径 1 行紧凑、2 行自适应撑开）
    const W = 720;
    const measureCanvas = document.createElement('canvas');
    const mCtx = measureCanvas.getContext('2d');
    mCtx.font = '700 15px "Microsoft YaHei", sans-serif';
    const evoText = (runState.evolutionNames || [cls.name]).join('  ›  ');
    const evoLines = wrapLines(mCtx, evoText, W - 144).slice(0, 2);
    const evoLineCount = Math.max(1, evoLines.length);

    // 动态垂直布局坐标计算
    const evoY = 486;
    const evoH = evoLineCount === 1 ? 66 : 92;
    const kpiY = evoY + evoH + 18;
    const kpiH = 64;
    const kpiGapY = 12;
    const equipY = kpiY + kpiH * 2 + kpiGapY + 18;
    const equipCardH = 56;
    const equipGapY = 10;
    const equipHeaderH = 44;
    const equipH = equipHeaderH + equipCardH * 3 + equipGapY * 2 + 18;
    const footerY = equipY + equipH + 34;
    const H = footerY + 56;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const [bgImg, heroImg] = await Promise.all([
      loadImage('assets/bg_title.webp'),
      loadImage(HERO_PORTRAITS && HERO_PORTRAITS[runState.classId]),
    ]);

    // 1. 深渊黑金基底 + 顶部日蚀大教堂原画羽化背景
    const baseBg = ctx.createLinearGradient(0, 0, 0, H);
    baseBg.addColorStop(0, '#120a1d');
    baseBg.addColorStop(0.5, '#0b0713');
    baseBg.addColorStop(1, '#06030a');
    ctx.fillStyle = baseBg;
    ctx.fillRect(0, 0, W, H);

    if (bgImg) {
      ctx.save();
      const bh = 420;
      const ir = bgImg.naturalWidth / bgImg.naturalHeight;
      const dw = Math.max(W, bh * ir);
      ctx.globalAlpha = 0.72;
      ctx.drawImage(bgImg, (W - dw) / 2, 0, dw, bh);
      const fade = ctx.createLinearGradient(0, 120, 0, bh);
      fade.addColorStop(0, 'rgba(10,6,18,0.1)');
      fade.addColorStop(1, 'rgba(11,7,19,1)');
      ctx.fillStyle = fade;
      ctx.fillRect(0, 0, W, bh);
      ctx.restore();
    }

    // 2. 双层鎏金装饰画框 + 四角蚀刻角花（联动当前圣衣皮肤稀有度色板）
    const skinTierInfo = comp.activeSkin && window.Hakimi.SKIN_TIERS ? window.Hakimi.SKIN_TIERS[comp.activeSkin.tier] : null;
    const frameMain = (skinTierInfo && skinTierInfo.border) || 'rgba(212, 160, 23, 0.72)';
    const frameSub = (comp.activeSkin && comp.activeSkin.palette && comp.activeSkin.palette.eyeColor) || 'rgba(255, 224, 130, 0.28)';
    ctx.strokeStyle = frameMain;
    ctx.lineWidth = skinTierInfo && skinTierInfo.rank >= 5 ? 4 : 2.6;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.strokeStyle = frameSub;
    ctx.lineWidth = 1.2;
    ctx.strokeRect(26, 26, W - 52, H - 52);

    drawCornerOrnament(ctx, 32, 32, 1, 1, frameMain);
    drawCornerOrnament(ctx, W - 32, 32, -1, 1, frameMain);
    drawCornerOrnament(ctx, 32, H - 32, 1, -1, frameMain);
    drawCornerOrnament(ctx, W - 32, H - 32, -1, -1, frameMain);

    // 3. 顶部史诗标题与关卡徽记
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e6c87a';
    ctx.font = '800 13px "Segoe UI", "Microsoft YaHei", sans-serif';
    const topTag = isEndless
      ? 'ENDLESS RIFT · 裂界征途 · 突破认证'
      : (isFinalClear ? 'TRUE ENDING · 破晓传火 · 终局通关认证' : 'DARK MEDIEVAL EXPEDITION · 远征荣耀战报');
    ctx.fillText(topTag, W / 2, 64);

    const tg = ctx.createLinearGradient(W / 2, 78, W / 2, 128);
    tg.addColorStop(0, '#fffdf0');
    tg.addColorStop(0.55, '#ffd166');
    tg.addColorStop(1, '#a86e10');
    ctx.fillStyle = tg;
    ctx.font = '900 42px "Microsoft YaHei", serif';
    ctx.fillText('哈 基 米 骑 士', W / 2, 116);

    const subTitle = isEndless
      ? `无尽裂隙 · 第 ${endlessFloor} 层突破`
      : (isFinalClear ? '斩灭终焉吞世魔王 · 终结三百年日蚀' : `胜果关卡：${stageName || '圣殿远征'}`);
    ctx.fillStyle = '#e3d9f0';
    ctx.font = '700 16px "Microsoft YaHei", sans-serif';
    const subW = ctx.measureText(subTitle).width;
    ctx.fillText(subTitle, W / 2, 150);
    // 副标题两侧蚀刻短线 + 菱形点缀
    ctx.strokeStyle = 'rgba(218, 175, 72, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - subW / 2 - 42, 145);
    ctx.lineTo(W / 2 - subW / 2 - 14, 145);
    ctx.moveTo(W / 2 + subW / 2 + 14, 145);
    ctx.lineTo(W / 2 + subW / 2 + 42, 145);
    ctx.stroke();
    drawDiamond(ctx, W / 2 - subW / 2 - 10, 145, 2.8, '#e6c87a', null);
    drawDiamond(ctx, W / 2 + subW / 2 + 10, 145, 2.8, '#e6c87a', null);

    // 4. 中央圆形骑士立绘 + 右侧暗金菱形/盾徽印章
    const cx = W / 2;
    const cy = 282;
    const r = 100;
    const halo = ctx.createRadialGradient(cx, cy, r * 0.72, cx, cy, r * 1.56);
    halo.addColorStop(0, 'rgba(255, 209, 102, 0.4)');
    halo.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.56, 0, Math.PI * 2);
    ctx.fill();

    if (heroImg) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(heroImg, cx - r * 1.04, cy - r * 1.04, r * 2.08, r * 2.08);
      ctx.restore();
    }
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 232, 165, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 7, 0, Math.PI * 2);
    ctx.stroke();

    const grade = (report && report.grade) || 'S';
    drawSealBadge(ctx, cx + 178, cy - 26, badgeMode, grade);

    // 骑士称号
    ctx.fillStyle = '#ffd166';
    ctx.font = '900 26px "Microsoft YaHei", sans-serif';
    ctx.fillText(`${runState.currentTitle || cls.name}  ·  Lv.${runState.level || 1}（${runState.tier || 1}阶）`, W / 2, 422);

    // 5 项核心属性（矢量蚀刻小徽记，等宽分栏）
    const stats = [
      { key: 'hp', label: '生命', val: `${comp.maxHp}`, color: '#e5989b' },
      { key: 'atk', label: '攻击', val: `${comp.atk}`, color: '#f2cc8f' },
      { key: 'def', label: '防御', val: `${comp.def}`, color: '#90c2e7' },
      { key: 'crit', label: '暴击', val: `${comp.crit}%`, color: '#ffd166' },
      { key: 'dodge', label: '闪避', val: `${comp.dodge}%`, color: '#9be7c4' },
    ];
    const statRowW = 580;
    const statCellW = statRowW / stats.length;
    const statStartX = (W - statRowW) / 2;
    const statY = 456;
    stats.forEach((st, idx) => {
      const cellX = statStartX + idx * statCellW;
      const midX = cellX + statCellW / 2;
      drawStatGlyph(ctx, st.key, midX - 38, statY - 4, st.color);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#b4a7c4';
      ctx.font = '700 13px "Microsoft YaHei", sans-serif';
      ctx.fillText(st.label, midX - 27, statY);
      ctx.fillStyle = '#f5effa';
      ctx.font = '800 14px "Segoe UI", "Microsoft YaHei", sans-serif';
      ctx.fillText(st.val, midX + 5, statY);
      if (idx < stats.length - 1) {
        ctx.strokeStyle = 'rgba(212, 160, 23, 0.22)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cellX + statCellW, statY - 12);
        ctx.lineTo(cellX + statCellW, statY + 4);
        ctx.stroke();
      }
    });

    // 5. 独立血统进化链卡片（动态高度：1 行紧凑、2 行自适应撑开）
    ctx.fillStyle = 'rgba(24, 17, 36, 0.9)';
    ctx.strokeStyle = 'rgba(212, 160, 23, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(48, evoY, W - 96, evoH, 10);
    ctx.fill();
    ctx.stroke();

    drawDiamond(ctx, 71, evoY + 21, 4, '#ffd166', null);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8c973';
    ctx.font = '800 13px "Microsoft YaHei", sans-serif';
    ctx.fillText('720 独立血统进化路径', 82, evoY + 25);

    ctx.fillStyle = '#f3ecf8';
    ctx.font = '700 15px "Microsoft YaHei", sans-serif';
    const evoTextStartY = evoLineCount === 1 ? evoY + 50 : evoY + 52;
    evoLines.forEach((ln, i) => {
      ctx.fillText(ln, 68, evoTextStartY + i * 24);
    });

    // 6. 战斗高光四宫格
    const bestFloor = (typeof localStorage !== 'undefined')
      ? ((JSON.parse(localStorage.getItem('hakimi_knight_v2_codex') || '{}') || {}).bestEndlessFloor || 0)
      : 0;
    const kpis = [
      { lbl: '最高单次伤害', val: `${(report && report.maxHit) || comp.atk * 3}` },
      { lbl: '本战回合 / 破防', val: `${(report && report.turns) || '-'} 回合 · ${(report && report.breaks) || 0} 次` },
      { lbl: comp.superArtifact ? '唯一超神器' : '精准弹反次数', val: comp.superArtifact ? comp.superArtifact.name : `${(report && report.parries) || 0} 次` },
      { lbl: isEndless ? '当前突破层数' : (bestFloor > 0 ? '无尽裂隙最高层' : '佩戴独立饰品 (∞)'), val: isEndless ? `第 ${endlessFloor} 层` : (bestFloor > 0 ? `第 ${bestFloor} 层` : `${(runState.accessories || []).length} 件`) },
    ];
    kpis.forEach((k, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = 48 + col * 318;
      const by = kpiY + row * (kpiH + kpiGapY);
      ctx.fillStyle = 'rgba(22, 16, 34, 0.9)';
      ctx.strokeStyle = '#47395e';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(bx, by, 306, kpiH, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#a99db8';
      ctx.font = '700 12px "Microsoft YaHei", sans-serif';
      ctx.fillText(k.lbl, bx + 16, by + 23);
      ctx.fillStyle = '#ffd166';
      ctx.font = '900 19px "Microsoft YaHei", sans-serif';
      ctx.fillText(truncateText(ctx, k.val, 274), bx + 16, by + 49);
    });

    // 7. 6 槽核心装备展示栏（2×3 精致卡片格 + 单色蚀刻槽位徽记）
    ctx.fillStyle = 'rgba(20, 14, 30, 0.92)';
    ctx.strokeStyle = 'rgba(212, 160, 23, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(48, equipY, W - 96, equipH, 12);
    ctx.fill();
    ctx.stroke();

    drawSlotGlyph(ctx, 'armor', 74, equipY + 24, '#e8c973');
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e8c973';
    ctx.font = '800 14px "Microsoft YaHei", sans-serif';
    ctx.fillText('骑士神装与神器配置', 89, equipY + 29);

    const cardW = 286;
    const cardGapX = 16;
    const cardsStartX = 66;
    const cardsStartY = equipY + equipHeaderH;

    EQUIP_SLOTS.slice(0, 6).forEach((sl, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cxCard = cardsStartX + col * (cardW + cardGapX);
      const cyCard = cardsStartY + row * (equipCardH + equipGapY);
      const it = runState.equipped && runState.equipped[sl.id];
      const rInfo = it ? (RARITIES[it.rarity] || RARITIES.iron) : null;

      // 卡片底色与描边
      ctx.fillStyle = it ? 'rgba(30, 22, 46, 0.94)' : 'rgba(18, 13, 27, 0.72)';
      ctx.strokeStyle = it ? `${rInfo.color}66` : 'rgba(92, 81, 110, 0.38)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.roundRect(cxCard, cyCard, cardW, equipCardH, 8);
      ctx.fill();
      ctx.stroke();

      // 左侧稀有度色条
      if (it) {
        ctx.fillStyle = rInfo.color;
        ctx.beginPath();
        ctx.roundRect(cxCard, cyCard + 8, 3, equipCardH - 16, 2);
        ctx.fill();
      }

      // 左侧槽位矢量图标框
      const iconBoxX = cxCard + 12;
      const iconBoxY = cyCard + 11;
      const iconBoxSize = 34;
      ctx.fillStyle = it ? 'rgba(218, 175, 72, 0.08)' : 'rgba(255, 255, 255, 0.02)';
      ctx.strokeStyle = it ? 'rgba(218, 175, 72, 0.3)' : 'rgba(92, 81, 110, 0.25)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(iconBoxX, iconBoxY, iconBoxSize, iconBoxSize, 6);
      ctx.fill();
      ctx.stroke();
      drawSlotGlyph(ctx, sl.id, iconBoxX + iconBoxSize / 2, iconBoxY + iconBoxSize / 2, it ? '#e8c973' : '#655878');

      // 右侧文字信息
      const tx = cxCard + 56;
      const maxTextW = cardW - 68;
      ctx.textAlign = 'left';

      // 第一行：槽位名 + 品阶/神器小标签
      ctx.fillStyle = '#9f93b0';
      ctx.font = '700 11px "Microsoft YaHei", sans-serif';
      ctx.fillText(sl.name, tx, cyCard + 21);

      if (it) {
        const enh = it.enhance > 0 ? ` +${it.enhance}` : '';
        const tag = `${rInfo.name}${it.isArtifact ? ' · 神器' : ''}`;
        ctx.fillStyle = rInfo.color;
        ctx.font = '700 11px "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(tag, cxCard + cardW - 11, cyCard + 21);

        // 神器右上星芒微标
        if (it.isArtifact) {
          const tagW = ctx.measureText(tag).width;
          drawFourPointStar(ctx, cxCard + cardW - 16 - tagW, cyCard + 17, 4.2, 1.5, '#ffd166');
        }

        // 第二行：装备名
        ctx.textAlign = 'left';
        ctx.fillStyle = '#f5effa';
        ctx.font = '800 13px "Microsoft YaHei", sans-serif';
        ctx.fillText(truncateText(ctx, `${it.name}${enh}`, maxTextW), tx, cyCard + 42);
      } else {
        ctx.fillStyle = '#5c516e';
        ctx.font = '700 12px "Microsoft YaHei", sans-serif';
        ctx.fillText('空缺', tx, cyCard + 42);
      }
    });

    // 8. 底部在线游玩署名
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e2c57a';
    ctx.font = '800 14px "Microsoft YaHei", sans-serif';
    ctx.fillText('在线免费直玩：https://frankhuang919.github.io/hakimi-knight/', W / 2, footerY);
    ctx.fillStyle = '#9689a8';
    ctx.font = '700 12px "Microsoft YaHei", sans-serif';
    ctx.fillText('哈基米骑士 v30.0 · 10 职业进化树 · 六境灾厄 & 无尽裂隙 · 电脑/手机打开即战', W / 2, footerY + 23);

    // 触发浏览器无感下载 PNG，同时返回 dataUrl 供预览
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `哈基米骑士_${isEndless ? `无尽裂隙${endlessFloor}层` : (runState.currentTitle || '荣耀战报')}_${Date.now().toString().slice(-4)}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return dataUrl;
  }

  return { downloadBattlePoster };
})();
