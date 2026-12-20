// 哈基米骑士 v15.0 封神版 - 3A 暗黑奇幻荣耀战绩分享海报生成器（离线 Canvas 导出高精 PNG）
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

  async function downloadBattlePoster(runState, stageName, report, isFinalClear) {
    if (!runState) return false;
    const { CLASSES, RARITIES, EQUIP_SLOTS, HERO_PORTRAITS, computePlayerStats } = window.Hakimi;
    const cls = CLASSES[runState.classId];
    const comp = computePlayerStats(runState);

    const W = 720;
    const H = 1076;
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

    // 2. 双层鎏金装饰画框（v29.0 联动当前圣衣皮肤稀有度色板）
    const skinTierInfo = comp.activeSkin && window.Hakimi.SKIN_TIERS ? window.Hakimi.SKIN_TIERS[comp.activeSkin.tier] : null;
    const frameMain = (skinTierInfo && skinTierInfo.border) || 'rgba(212, 160, 23, 0.72)';
    const frameSub = (comp.activeSkin && comp.activeSkin.palette && comp.activeSkin.palette.eyeColor) || 'rgba(255, 224, 130, 0.28)';
    ctx.strokeStyle = frameMain;
    ctx.lineWidth = skinTierInfo && skinTierInfo.rank >= 5 ? 4.5 : 3;
    ctx.strokeRect(18, 18, W - 36, H - 36);
    ctx.strokeStyle = frameSub;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(26, 26, W - 52, H - 52);

    // 3. 顶部史诗标题与关卡徽记
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e6c87a';
    ctx.font = '800 14px "Segoe UI", sans-serif';
    ctx.fillText(isFinalClear ? 'TRUE ENDING · 破晓传火 · 终局通关认证' : 'DARK MEDIEVAL EXPEDITION · 远征荣耀战报', W / 2, 66);

    const tg = ctx.createLinearGradient(W / 2, 80, W / 2, 130);
    tg.addColorStop(0, '#fffdf0');
    tg.addColorStop(0.55, '#ffd166');
    tg.addColorStop(1, '#a86e10');
    ctx.fillStyle = tg;
    ctx.font = '900 44px "Microsoft YaHei", serif';
    ctx.fillText('哈 基 米 骑 士', W / 2, 120);

    ctx.fillStyle = '#d8cee8';
    ctx.font = '700 17px "Microsoft YaHei", sans-serif';
    ctx.fillText(isFinalClear ? '⚔️ 斩灭终焉吞世魔王 · 终结三百年日蚀' : `⚔️ 胜果关卡：${stageName || '圣殿远征'}`, W / 2, 154);

    // 4. 中央 Gemini 3A 圆形骑士立绘 + 右侧评级印章
    const cx = W / 2;
    const cy = 290;
    const r = 104;
    const halo = ctx.createRadialGradient(cx, cy, r * 0.7, cx, cy, r * 1.55);
    halo.addColorStop(0, 'rgba(255, 209, 102, 0.45)');
    halo.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.55, 0, Math.PI * 2);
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
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    // 评级大印章
    const grade = isFinalClear ? '👑' : (report && report.grade) || 'S';
    const sx = cx + 155;
    const sy = cy - 42;
    ctx.fillStyle = isFinalClear || grade === 'S' ? 'rgba(84, 52, 12, 0.94)' : 'rgba(34, 24, 54, 0.94)';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.font = '900 36px "Microsoft YaHei", sans-serif';
    ctx.fillText(grade, sx, sy + 13);
    ctx.font = '700 12px "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#e9d8a6';
    ctx.fillText(isFinalClear ? '传说通关' : '战绩评级', sx, sy + 58);

    // 骑士称号与基础属性
    ctx.fillStyle = '#ffd166';
    ctx.font = '900 28px "Microsoft YaHei", sans-serif';
    ctx.fillText(`${runState.currentTitle || cls.name}  ·  Lv.${runState.level || 1}（${runState.tier || 1}阶）`, W / 2, 434);

    ctx.fillStyle = '#90e0ef';
    ctx.font = '700 16px "Microsoft YaHei", sans-serif';
    ctx.fillText(`❤️生命 ${comp.maxHp}   ⚔️攻击 ${comp.atk}   🛡️防御 ${comp.def}   💥暴击 ${comp.crit}%   💨闪避 ${comp.dodge}%`, W / 2, 466);

    // 5. 独立血统进化链卡片
    ctx.fillStyle = 'rgba(26, 19, 38, 0.88)';
    ctx.strokeStyle = 'rgba(212, 160, 23, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(48, 492, W - 96, 86, 12);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 14px "Microsoft YaHei", sans-serif';
    ctx.fillText('👑 720 独立血统进化路径', 68, 520);
    ctx.fillStyle = '#f3ecf8';
    ctx.font = '700 16px "Microsoft YaHei", sans-serif';
    const evoText = (runState.evolutionNames || [cls.name]).join(' ➔ ');
    wrapLines(ctx, evoText, W - 136).slice(0, 2).forEach((ln, i) => {
      ctx.fillText(ln, 68, 548 + i * 22);
    });

    // 6. 战斗高光四宫格（v30.0：新增超神器/无尽裂隙最高层荣誉展示）
    const bestFloor = (typeof localStorage !== 'undefined')
      ? ((JSON.parse(localStorage.getItem('hakimi_knight_v2_codex') || '{}') || {}).bestEndlessFloor || 0)
      : 0;
    const kpis = [
      { lbl: '最高单次伤害', val: `${(report && report.maxHit) || comp.atk * 3}` },
      { lbl: '本战回合 / 破防', val: `${(report && report.turns) || '-'} 回合 · ${(report && report.breaks) || 0} 次` },
      { lbl: comp.superArtifact ? '唯一超神器' : '精准弹反次数', val: comp.superArtifact ? comp.superArtifact.name : `${(report && report.parries) || 0} 次` },
      { lbl: bestFloor > 0 ? '无尽裂隙最高层' : '佩戴独立饰品 (∞)', val: bestFloor > 0 ? `第 ${bestFloor} 层` : `${(runState.accessories || []).length} 件` },
    ];
    kpis.forEach((k, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = 48 + col * 318;
      const by = 598 + row * 78;
      ctx.fillStyle = 'rgba(22, 16, 34, 0.9)';
      ctx.strokeStyle = '#47395e';
      ctx.beginPath();
      ctx.roundRect(bx, by, 306, 66, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#a99db8';
      ctx.font = '700 13px "Microsoft YaHei", sans-serif';
      ctx.fillText(k.lbl, bx + 16, by + 24);
      ctx.fillStyle = '#ffd166';
      ctx.font = '900 20px "Microsoft YaHei", sans-serif';
      ctx.fillText(k.val, bx + 16, by + 51);
    });

    // 7. 6 槽核心装备展示栏（v30.0：扩高至 206px，彻底告别第 6 槽压底）
    ctx.fillStyle = 'rgba(22, 16, 34, 0.9)';
    ctx.strokeStyle = 'rgba(212, 160, 23, 0.45)';
    ctx.beginPath();
    ctx.roundRect(48, 766, W - 96, 206, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd166';
    ctx.font = '800 15px "Microsoft YaHei", sans-serif';
    ctx.fillText('🛡️ 骑士神装与神器配置', 68, 796);

    EQUIP_SLOTS.forEach((sl, idx) => {
      const it = runState.equipped && runState.equipped[sl.id];
      const y = 826 + idx * 24;
      ctx.fillStyle = '#9f93b0';
      ctx.font = '700 14px "Microsoft YaHei", sans-serif';
      ctx.fillText(`${sl.icon} ${sl.name}：`, 68, y);
      if (it) {
        const rInfo = RARITIES[it.rarity] || RARITIES.iron;
        ctx.fillStyle = rInfo.color;
        ctx.font = '800 14px "Microsoft YaHei", sans-serif';
        const enh = it.enhance > 0 ? ` +${it.enhance}` : '';
        ctx.fillText(`[${rInfo.name}] ${it.name}${enh}${it.isArtifact ? ' 🌟神话神器' : ''}`, 152, y);
      } else {
        ctx.fillStyle = '#5c516e';
        ctx.font = '700 14px "Microsoft YaHei", sans-serif';
        ctx.fillText('空缺', 152, y);
      }
    });

    // 8. 底部在线游玩署名
    ctx.textAlign = 'center';
    ctx.fillStyle = '#e2c57a';
    ctx.font = '800 15px "Microsoft YaHei", sans-serif';
    ctx.fillText('在线免费直玩：https://frankhuang919.github.io/hakimi-knight/', W / 2, 1006);
    ctx.fillStyle = '#9689a8';
    ctx.font = '700 12px "Microsoft YaHei", sans-serif';
    ctx.fillText('哈基米骑士 v30.0 · 10 职业进化树 · 六境灾厄 & 无尽裂隙 · 电脑/手机打开即战', W / 2, 1030);

    // 触发浏览器无感下载 PNG，同时返回 dataUrl 供预览
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.download = `哈基米骑士_${runState.currentTitle || '荣耀战报'}_${Date.now().toString().slice(-4)}.png`;
    link.href = dataUrl;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    return dataUrl;
  }

  return { downloadBattlePoster };
})();
