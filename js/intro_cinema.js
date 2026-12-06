// 哈基米骑士 v14.0 - 60帧电影级三幕实时 Canvas 动态开场动画引擎（日蚀吞日 → 王座断链 → 圣光唤醒星核）
window.Hakimi = window.Hakimi || {};

window.Hakimi.IntroCinema = (function () {
  let rafId = null;
  let running = false;
  let elapsed = 0;
  let lastTs = 0;
  let onCompleteCb = null;
  let activeClassId = 'heavy';
  let stageTriggered = [false, false, false, false];

  const TOTAL_DUR = 12.6;
  const titleImg = new Image();
  titleImg.src = 'assets/bg_title.jpg';

  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function easeOutCubic(x) {
    return 1 - Math.pow(1 - clamp(x, 0, 1), 3);
  }

  function drawJaggedBolt(ctx, x1, y1, x2, y2, color, width, seed) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 18;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    const steps = 6;
    for (let i = 1; i < steps; i++) {
      const f = i / steps;
      const jitter = Math.sin(seed * 13.7 + i * 7.3) * 24;
      const mx = x1 + (x2 - x1) * f + jitter;
      const my = y1 + (y2 - y1) * f + Math.cos(seed * 9.1 + i * 5.1) * 16;
      ctx.lineTo(mx, my);
    }
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.restore();
  }

  function drawAct1Eclipse(ctx, w, h, lt) {
    // 1. 肯·伯恩斯推镜头（bg_title.jpg 缓慢拉近）
    const p = clamp(lt / 4.2, 0, 1);
    const zoom = 1.02 + p * 0.14;
    ctx.save();
    if (titleImg.complete && titleImg.naturalWidth > 0) {
      const ir = titleImg.naturalWidth / titleImg.naturalHeight;
      const cr = w / h;
      let dw = w * zoom, dh = h * zoom;
      if (cr > ir) dh = dw / ir;
      else dw = dh * ir;
      ctx.drawImage(titleImg, (w - dw) / 2, (h - dh) / 2 - p * 18, dw, dh);
    } else {
      ctx.fillStyle = '#0c0714';
      ctx.fillRect(0, 0, w, h);
    }
    // 渐暗电影色调
    ctx.fillStyle = `rgba(8, 4, 16, ${(0.28 + p * 0.22).toFixed(3)})`;
    ctx.fillRect(0, 0, w, h);

    // 2. 玫瑰花窗位置：金日被绯红暗月实时吞噬成日蚀！
    const cx = w * 0.5;
    const cy = h * 0.34;
    const sunR = Math.min(w, h) * 0.095;
    const eclipseP = easeOutCubic(clamp((lt - 0.35) / 2.2, 0, 1));

    // 外日冕光晕
    const corona = ctx.createRadialGradient(cx, cy, sunR * 0.65, cx, cy, sunR * (2.6 + eclipseP * 1.4));
    corona.addColorStop(0, eclipseP > 0.7 ? 'rgba(255,60,90,0.92)' : 'rgba(255,220,115,0.92)');
    corona.addColorStop(0.45, eclipseP > 0.7 ? 'rgba(180,18,58,0.42)' : 'rgba(255,165,40,0.35)');
    corona.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(cx, cy, sunR * (2.6 + eclipseP * 1.4), 0, Math.PI * 2);
    ctx.fill();

    // 烈日本体
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(cx, cy, sunR, 0, Math.PI * 2);
    ctx.fill();

    // 侵袭而来的暗红黑月圆盘
    const moonOffset = (1 - eclipseP) * sunR * 2.15;
    ctx.fillStyle = '#0b030c';
    ctx.beginPath();
    ctx.arc(cx + moonOffset, cy - moonOffset * 0.25, sunR * 0.96, 0, Math.PI * 2);
    ctx.fill();

    // 食既瞬间：炽红日蚀金环 + 四道五境灾厄雷光劈落！
    if (lt > 2.25) {
      const burstP = clamp((lt - 2.25) / 1.4, 0, 1);
      ctx.strokeStyle = '#ff4d6d';
      ctx.shadowColor = '#ff0054';
      ctx.shadowBlur = 24;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy, sunR * 0.98, 0, Math.PI * 2);
      ctx.stroke();

      const rays = [
        { tx: w * 0.12, ty: h * 0.85, col: '#9ef01a' }, // 虫族毒绿
        { tx: w * 0.34, ty: h * 0.88, col: '#72efdd' }, // 幽冥青火
        { tx: w * 0.66, ty: h * 0.88, col: '#c77dff' }, // 深渊紫电
        { tx: w * 0.88, ty: h * 0.85, col: '#ff4d6d' }, // 血魔绯红
      ];
      rays.forEach((r, i) => {
        const rp = clamp((burstP - i * 0.08) * 1.6, 0, 1);
        if (rp <= 0) return;
        const ex = cx + (r.tx - cx) * rp;
        const ey = cy + (r.ty - cy) * rp;
        drawJaggedBolt(ctx, cx, cy, ex, ey, r.col, 3.2 * (1 - burstP * 0.35), lt * 4 + i);
      });
    }
    ctx.restore();
  }

  function drawAct2Throne(ctx, w, h, lt) {
    // 1. 崩塌虚空王座猩红紫背景
    const p = clamp(lt / 4.2, 0, 1);
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.44, 30, w * 0.5, h * 0.44, Math.max(w, h) * 0.75);
    bg.addColorStop(0, '#36082c');
    bg.addColorStop(0.5, '#15051c');
    bg.addColorStop(1, '#050208');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 震屏效果（锁链断裂 + 冲击波）
    const shake = lt > 2.2 && lt < 3.4 ? (3.4 - lt) * 9 : lt > 0.7 && lt < 2.2 ? Math.abs(Math.sin(lt * 16)) * 3.5 : 0;
    ctx.save();
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);

    const cx = w * 0.5;
    const cy = h * 0.43;
    const rad = Math.min(w, h) * (0.145 + p * 0.035);

    // 四根封印星核的鎏金锁链逐根崩断！
    const anchors = [
      [w * 0.08, h * 0.14],
      [w * 0.92, h * 0.14],
      [w * 0.1, h * 0.82],
      [w * 0.9, h * 0.82],
    ];
    anchors.forEach(([ax, ay], idx) => {
      const snapTime = 0.75 + idx * 0.42;
      const snapped = lt >= snapTime;
      ctx.save();
      ctx.strokeStyle = snapped ? 'rgba(255,140,40,0.45)' : '#ffd166';
      ctx.shadowColor = '#ff9e00';
      ctx.shadowBlur = snapped ? 8 : 16;
      ctx.lineWidth = snapped ? 2.5 : 5;
      ctx.setLineDash([14, 7]);
      if (!snapped) {
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(cx, cy);
        ctx.stroke();
      } else {
        const sp = clamp((lt - snapTime) * 2.2, 0, 1);
        const mx = ax + (cx - ax) * (0.45 - sp * 0.25);
        const my = ay + (cy - ay) * (0.45 - sp * 0.25);
        ctx.globalAlpha = Math.max(0, 1 - sp);
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(mx, my);
        ctx.stroke();
        // 崩链火花
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2 + idx;
          const dist = sp * 85;
          ctx.fillStyle = k % 2 ? '#ffd166' : '#ff4d6d';
          ctx.beginPath();
          ctx.arc(mx + Math.cos(ang) * dist, my + Math.sin(ang) * dist, 3.2 * (1 - sp), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    });

    // 初代王·暗影皇巨型球体剪影 + 碎裂王冠 + 血红双眸骤亮！
    const orbG = ctx.createRadialGradient(cx - rad * 0.25, cy - rad * 0.25, rad * 0.1, cx, cy, rad);
    orbG.addColorStop(0, '#2c1438');
    orbG.addColorStop(0.65, '#0e0414');
    orbG.addColorStop(1, '#040107');
    ctx.fillStyle = orbG;
    ctx.strokeStyle = '#ff0054';
    ctx.shadowColor = '#ff0054';
    ctx.shadowBlur = 28;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 锯齿暗黑王冠
    ctx.fillStyle = '#18061c';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(cx - rad * 0.72, cy - rad * 0.65);
    ctx.lineTo(cx - rad * 0.88, cy - rad * 1.28);
    ctx.lineTo(cx - rad * 0.34, cy - rad * 0.94);
    ctx.lineTo(cx, cy - rad * 1.48);
    ctx.lineTo(cx + rad * 0.34, cy - rad * 0.94);
    ctx.lineTo(cx + rad * 0.88, cy - rad * 1.28);
    ctx.lineTo(cx + rad * 0.72, cy - rad * 0.65);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 血红面甲双眸
    const eyeGlow = clamp(lt / 1.1, 0.15, 1);
    ctx.fillStyle = `rgba(255, 16, 84, ${eyeGlow.toFixed(2)})`;
    ctx.shadowColor = '#ff0054';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.moveTo(cx - rad * 0.45, cy - rad * 0.08);
    ctx.lineTo(cx - rad * 0.1, cy + rad * 0.04);
    ctx.lineTo(cx - rad * 0.36, cy + rad * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + rad * 0.45, cy - rad * 0.08);
    ctx.lineTo(cx + rad * 0.1, cy + rad * 0.04);
    ctx.lineTo(cx + rad * 0.36, cy + rad * 0.12);
    ctx.closePath();
    ctx.fill();

    // 锁链尽断后的全屏紫红冲击波！
    if (lt > 2.3) {
      const bp = clamp((lt - 2.3) / 1.5, 0, 1);
      ctx.strokeStyle = `rgba(255, 0, 84, ${(1 - bp).toFixed(3)})`;
      ctx.lineWidth = 10 * (1 - bp);
      ctx.beginPath();
      ctx.arc(cx, cy, rad + bp * Math.max(w, h) * 0.65, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawAct3Awakening(ctx, w, h, lt) {
    const p = clamp(lt / 4.2, 0, 1);
    const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, 10, w * 0.5, h * 0.42, Math.max(w, h) * 0.7);
    bg.addColorStop(0, '#2a1d0d');
    bg.addColorStop(0.5, '#120a18');
    bg.addColorStop(1, '#040207');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // 垂直贯落的炙金圣光天柱
    const beamP = easeOutCubic(clamp(lt / 1.1, 0, 1));
    const bw = Math.min(w, h) * 0.34 * beamP;
    const beamG = ctx.createLinearGradient(w * 0.5 - bw, 0, w * 0.5 + bw, 0);
    beamG.addColorStop(0, 'rgba(255,209,102,0)');
    beamG.addColorStop(0.5, 'rgba(255,224,130,0.34)');
    beamG.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = beamG;
    ctx.fillRect(w * 0.5 - bw, 0, bw * 2, h);

    // 升腾金色星魂余烬
    for (let i = 0; i < 42; i++) {
      const ex = w * 0.5 + Math.sin(i * 4.7 + lt * 1.3) * (w * 0.34);
      const ey = h - ((i * 53 + lt * (65 + (i % 4) * 28)) % h);
      ctx.fillStyle = `rgba(255,220,120,${(0.35 + 0.5 * Math.abs(Math.sin(lt * 3 + i))).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(ex, ey, 1.5 + (i % 3) * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // 中央觉醒的骑士 3A Gemini 肖像（伴随圣光光环浮现！）
    const cx = w * 0.5;
    const cy = h * 0.42;
    const heroR = Math.min(w, h) * 0.19;
    const revP = easeOutCubic(clamp((lt - 0.35) / 1.35, 0, 1));
    const img = window.Hakimi.Renderer && window.Hakimi.Renderer.getHeroPortrait(activeClassId);

    ctx.save();
    ctx.globalAlpha = revP;
    const scale = 0.86 + revP * 0.16 + Math.sin(lt * 2.5) * 0.015;
    ctx.translate(cx, cy);
    ctx.scale(scale, scale);

    // 外光晕
    const halo = ctx.createRadialGradient(0, 0, heroR * 0.7, 0, 0, heroR * 1.65);
    halo.addColorStop(0, 'rgba(255,209,102,0.55)');
    halo.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, heroR * 1.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, heroR, 0, Math.PI * 2);
    ctx.clip();
    if (img) {
      ctx.drawImage(img, -heroR, -heroR, heroR * 2, heroR * 2);
    } else {
      ctx.fillStyle = '#251a30';
      ctx.fillRect(-heroR, -heroR, heroR * 2, heroR * 2);
    }
    ctx.restore();

    ctx.strokeStyle = '#ffd166';
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 24;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, heroR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 剑鸣金光横闪（t = 1.6s）
    if (lt > 1.5 && lt < 2.35) {
      const fp = (lt - 1.5) / 0.85;
      const fa = Math.sin(fp * Math.PI);
      const fg = ctx.createLinearGradient(0, cy, w, cy);
      fg.addColorStop(0, 'rgba(255,243,176,0)');
      fg.addColorStop(0.5, `rgba(255,248,210,${(fa * 0.9).toFixed(3)})`);
      fg.addColorStop(1, 'rgba(255,243,176,0)');
      ctx.fillStyle = fg;
      ctx.fillRect(0, cy - 3.5, w, 7);
    }
  }

  function updateCaption(t) {
    const kEl = document.getElementById('intro-kicker');
    const sEl = document.getElementById('intro-sub');
    const barEl = document.getElementById('intro-progress-fill');
    if (barEl) barEl.style.width = `${clamp((t / TOTAL_DUR) * 100, 0, 100)}%`;

    if (t < 4.2) {
      if (kEl) kEl.textContent = 'ACT I · 绯红日蚀 · 五境灾厄降临';
      if (sEl) sEl.textContent = '三百年前，初代哈基米骑士王以血肉铸成「星核铁球」，独自将四大灾厄钉入胸口换来喘息……';
    } else if (t < 8.4) {
      if (kEl) kEl.textContent = 'ACT II · 封印崩塌 · 暗影皇苏醒';
      if (sEl) sEl.textContent = '三百年大限已至，日蚀重临圣殿。锁链尽断，昔日孤王终被反噬为「吞世暗影皇」……';
    } else {
      if (kEl) kEl.textContent = 'ACT III · 孤光降临 · 最后的星核骑士';
      if (sEl) sEl.textContent = '“醒了，铁壳子？前面五座大桥后头，躺着你的兄弟，和把你们全关进铁壳里的王。”';
    }
  }

  function frame(ts) {
    if (!running) return;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    elapsed += dt;

    const Audio = window.Hakimi.Audio;
    if (elapsed >= 0.05 && !stageTriggered[0]) {
      stageTriggered[0] = true;
      if (Audio && Audio.chapterSting) Audio.chapterSting('blood');
    }
    if (elapsed >= 2.3 && !stageTriggered[1]) {
      stageTriggered[1] = true;
      if (Audio && Audio.abyss) Audio.abyss();
    }
    if (elapsed >= 4.25 && !stageTriggered[2]) {
      stageTriggered[2] = true;
      if (Audio && Audio.bossRoar) Audio.bossRoar();
    }
    if (elapsed >= 8.45 && !stageTriggered[3]) {
      stageTriggered[3] = true;
      if (Audio && Audio.ascend) Audio.ascend();
    }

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

      if (elapsed < 4.2) {
        drawAct1Eclipse(ctx, cw, ch, elapsed);
      } else if (elapsed < 8.4) {
        drawAct2Throne(ctx, cw, ch, elapsed - 4.2);
      } else {
        drawAct3Awakening(ctx, cw, ch, elapsed - 8.4);
      }

      // 幕间电影级黑场淡入淡出过渡
      const fadeEdges = [0, 4.2, 8.4, TOTAL_DUR];
      let fadeAlpha = 0;
      fadeEdges.forEach((edge) => {
        const dist = Math.abs(elapsed - edge);
        if (dist < 0.36) fadeAlpha = Math.max(fadeAlpha, 1 - dist / 0.36);
      });
      if (fadeAlpha > 0) {
        ctx.fillStyle = `rgba(4, 2, 8, ${clamp(fadeAlpha, 0, 1).toFixed(3)})`;
        ctx.fillRect(0, 0, cw, ch);
      }
    }

    updateCaption(elapsed);

    if (elapsed >= TOTAL_DUR) {
      stop();
      return;
    }
    rafId = requestAnimationFrame(frame);
  }

  function play(classId, onDone) {
    const ov = document.getElementById('intro-cinema-overlay');
    if (!ov) {
      if (onDone) onDone();
      return;
    }
    activeClassId = classId || 'heavy';
    onCompleteCb = onDone || null;
    elapsed = 0;
    stageTriggered = [false, false, false, false];
    running = true;
    lastTs = performance.now();
    if (window.Hakimi.Audio && window.Hakimi.Audio.unlock) window.Hakimi.Audio.unlock();
    ov.classList.remove('hidden');
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(frame);
  }

  function stop() {
    running = false;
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

  return { play, stop, isRunning: () => running };
})();
