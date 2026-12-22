// 哈基米骑士 v29.0 - 常驻 NPC「裂隙行脚 · 乌鸦执秤者」（位面秘商）& 神炉圣衣铸造台
window.Hakimi = window.Hakimi || {};

window.Hakimi.createMerchantController = function (appCtx) {
  const {
    CLASSES, CLASS_ORDER, ARTIFACTS, RARITIES,
    SKIN_TIERS, SKIN_TIER_ORDER, SKIN_EMBER_BOX_COST,
    SKINS, CUSTOM_SKIN_QUIZ, buildCustomSkinFromAnswers, getSkinById, getSkinsForClass,
    SUPER_ARTIFACTS, SPECIAL_POTIONS, WHEEL_COST, WHEEL_PRIZES,
    rollWheelPrize, rollMerchantBag, getSuperArtifactById, getSpecialPotionById,
    Loot, Audio, Renderer, PlayerStats,
  } = window.Hakimi;

  const $ = (id) => document.getElementById(id);

  let merchantTab = 'wheel';
  let wheelAngle = 0;
  let spinning = false;
  let handPull = 0; // 0 = 悬停待机, 0..1 = 行商浮空圆手扣住并猛拨转盘
  let handGlow = 0; // 停盘大奖时圆手金芒
  let wheelIdleRaf = null;
  let wheelIdleLastTs = 0;
  let quizAnswers = {};
  let quizClassId = 'heavy';
  let skinShopFilter = null;
  let pickerClassFilter = 'all';

  const CROW_QUOTES_IDLE = [
    '“黄铜天平从不偏心——偏心的是命运本身。”',
    '“一万金币换一次喘息，听起来很贵，但总比烂在棺材里强。”',
    '“放心，秤砣没动过手脚，动过手脚的是你这一世的运气。”',
    '“好货都在袋底，废铜烂铁归铁匠。掏钱吧，骑士。”',
  ];
  const CROW_QUOTES_MISS = [
    '“空盘。别盯着我，那只乌鸦也只是路过。”',
    '“恭喜，你成功替下一位倒霉蛋垫了底。”',
    '“命运说：今天风大，下次再把金币抛高些。”',
    '“谢谢惠顾，这些响声听着挺悦耳的。”',
  ];
  const CROW_QUOTES_WIN = [
    '“……见鬼，秤杆真的歪向你那边了。”',
    '“拿走吧，别让人知道我是从哪条裂隙里顺来的。”',
    '“你这手气，连乌鸦都想把羽翼押给你了。”',
  ];

  function pickQuote(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function ensureMerchantState() {
    const rs = appCtx.getRunState();
    const codex = PlayerStats.ensureCodexFields(appCtx.getCodex());
    if (rs) {
      if (!rs.specialPotions || typeof rs.specialPotions !== 'object') {
        rs.specialPotions = { elixir_gold: 0, elixir_godslayer: 0, elixir_chrono: 0, elixir_revive: 0 };
      }
      if (!Array.isArray(rs.merchantBag) || rs.merchantBag.length !== 5) {
        const ch = PlayerStats.stageIndexToCoords(rs.currentStage || 0).chapterIdx;
        rs.merchantBag = rollMerchantBag(ch);
      }
      if (rs.merchantRefreshCount === undefined) rs.merchantRefreshCount = 0;
      if (rs.reforgeTokens === undefined) rs.reforgeTokens = 0;
      if (rs.merchantCoupons === undefined) rs.merchantCoupons = 0;
      if (rs.bountyRefreshCount === undefined) rs.bountyRefreshCount = 0;
      if (!Array.isArray(rs.merchantBounties) || rs.merchantBounties.length !== 3) {
        rs.merchantBounties = rollMerchantBounties();
      }
    }
    return { rs, codex };
  }

  function rollMerchantBounties() {
    const pool = (window.Hakimi.UNIQUE_GEAR || []).slice();
    const picks = [];
    const used = new Set();
    while (picks.length < 3 && used.size < pool.length) {
      const tpl = pool[Math.floor(Math.random() * pool.length)];
      if (!tpl || used.has(tpl.name)) continue;
      used.add(tpl.name);
      const rRank = (RARITIES[tpl.rarity] && RARITIES[tpl.rarity].rank) || 1;
      const rewardGold = Math.round(900 * rRank + Math.random() * 600);
      const rewardDust = Math.round(120 * rRank + Math.random() * 80);
      const rewardCoupon = rRank >= 4 ? 2 : rRank >= 3 ? 1 : (Math.random() < 0.5 ? 1 : 0);
      picks.push({
        id: 'bounty_' + Date.now() + '_' + picks.length + '_' + Math.floor(Math.random() * 999),
        targetName: tpl.name,
        rarity: tpl.rarity,
        slot: tpl.slot,
        rewardGold,
        rewardDust,
        rewardCoupon,
        accepted: false,
        completed: false,
      });
    }
    return picks;
  }

  function getEffectiveWheelCost(rs) {
    if (!rs) return WHEEL_COST;
    return (rs.merchantCoupons || 0) > 0 ? Math.round(WHEEL_COST * 0.8) : WHEEL_COST;
  }

  function getRefreshCost(count) {
    return Math.min(8000, Math.round(500 * Math.pow(1.65, count || 0)));
  }

  function syncPlayerAndUi() {
    const rs = appCtx.getRunState();
    if (rs) appCtx.saveRun();
    appCtx.saveCodex();
    if (appCtx.updateTopBar) appCtx.updateTopBar();
    const b = appCtx.getBattle && appCtx.getBattle();
    if (b && b.syncAppearance && rs) b.syncAppearance(rs);
  }

  function getEffectiveGold() {
    const rs = appCtx.getRunState();
    return rs ? (rs.gold || 0) : 0;
  }

  let activeIntroCleanup = null;
  let crowImgCache = null;
  let crowImgLoading = false;

  function ensureCrowPortraitLoaded() {
    if (crowImgCache || crowImgLoading) return crowImgCache;
    crowImgLoading = true;
    const img = new Image();
    img.onload = () => {
      crowImgCache = img;
      crowImgLoading = false;
    };
    img.onerror = () => {
      crowImgLoading = false;
    };
    img.src = 'assets/merchant_crow.webp';
    return null;
  }
  // 控制器启动时静默预加载，点击时零闪烁秒显
  try { ensureCrowPortraitLoaded(); } catch {}

  function playMerchantIntroSfx() {
    try {
      if (Audio && typeof Audio.isMuted === 'function' && Audio.isMuted()) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ac = new AC();
      const now = ac.currentTime;

      // 低沉暗金钟鸣
      const osc = ac.createOscillator();
      const osc2 = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc2.type = 'sine';
      osc.frequency.setValueAtTime(112, now);
      osc.frequency.exponentialRampToValueAtTime(68, now + 1.35);
      osc2.frequency.setValueAtTime(224, now);
      osc2.frequency.exponentialRampToValueAtTime(136, now + 1.35);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 2.0);
      osc2.stop(now + 2.0);

      // 裂隙撕开 + 鸦翼掠过的滤波噪声
      const dur = 1.15;
      const bufSize = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, bufSize, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      }
      const noise = ac.createBufferSource();
      noise.buffer = buf;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(280, now);
      filter.frequency.exponentialRampToValueAtTime(1600, now + dur * 0.45);
      filter.frequency.exponentialRampToValueAtTime(380, now + dur);
      filter.Q.value = 1.3;
      const nGain = ac.createGain();
      nGain.gain.setValueAtTime(0.001, now);
      nGain.gain.linearRampToValueAtTime(0.065, now + 0.12);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(ac.destination);
      noise.start(now);
      setTimeout(() => { try { ac.close(); } catch {} }, 2300);
    } catch {}
  }

  function playMerchantRiftIntro(onPickTab) {
    if (activeIntroCleanup) {
      activeIntroCleanup();
      activeIntroCleanup = null;
    }
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      if (onPickTab) onPickTab('wheel');
      return;
    }

    playMerchantIntroSfx();
    const introDur = 1950; // 从容有节奏的 1.95s 裂隙降临动画，随后定格在交互舞台

    const overlay = document.createElement('div');
    overlay.id = 'merchant-intro-overlay';
    overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:auto;background:transparent;overflow:hidden;';

    const canvas = document.createElement('canvas');
    canvas.style.cssText = 'display:block;width:100%;height:100%;';
    overlay.appendChild(canvas);

    // 三个精准透明交互按钮（随尾帧天秤/悬赏牌位置实时同步）
    const hotWheel = document.createElement('button');
    const hotBag = document.createElement('button');
    const hotBounty = document.createElement('button');
    const hotStyle = 'position:fixed;background:transparent;border:none;cursor:pointer;padding:0;margin:0;opacity:0;pointer-events:none;outline:none;';
    hotWheel.type = 'button';
    hotBag.type = 'button';
    hotBounty.type = 'button';
    hotWheel.style.cssText = hotStyle;
    hotBag.style.cssText = hotStyle;
    hotBounty.style.cssText = hotStyle;
    hotWheel.setAttribute('aria-label', '进入命运奖盘');
    hotBag.setAttribute('aria-label', '进入百宝袋');
    hotBounty.setAttribute('aria-label', '进入悬赏榜');
    overlay.appendChild(hotWheel);
    overlay.appendChild(hotBag);
    overlay.appendChild(hotBounty);

    // 顶部暗金引语（随悬停切换低语）与右上角离开按钮
    const HOVER_QUOTES = {
      default: '“黄铜天平从不偏心——请择一而入。”',
      wheel: '“放下金币，看看今晚天平偏向哪一边。”',
      bag: '“好货都在袋底，掏钱吧，骑士。”',
      bounty: '“替我跑一趟，赏金与星尘少不了你。”',
    };
    const caption = document.createElement('div');
    caption.textContent = HOVER_QUOTES.default;
    caption.style.cssText = 'position:fixed;bottom:22px;left:50%;transform:translateX(-50%);max-width:calc(100vw - 24px);font-size:clamp(12px,3.5vw,15px);letter-spacing:1.5px;color:#f0d48a;font-family:"STZhongsong","Microsoft YaHei",serif;pointer-events:none;opacity:0;transition:opacity 0.35s ease;text-shadow:0 2px 14px rgba(0,0,0,0.95);text-align:center;line-height:1.45;padding:6px 14px;border-radius:6px;background:rgba(10,6,18,0.64);border:1px solid rgba(212,160,23,0.28);';
    overlay.appendChild(caption);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = '离开';
    closeBtn.style.cssText = 'position:fixed;top:20px;right:24px;padding:6px 16px;font-size:13px;letter-spacing:1.5px;color:#e8c973;background:rgba(16,11,24,0.82);border:1px solid rgba(212,160,23,0.48);border-radius:4px;cursor:pointer;opacity:0;transition:opacity 0.35s ease;font-family:"Microsoft YaHei",sans-serif;';
    overlay.appendChild(closeBtn);

    document.body.appendChild(overlay);
    ensureCrowPortraitLoaded();

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = window.innerWidth;
    let H = window.innerHeight;
    function resize() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(W * dpr));
      canvas.height = Math.max(1, Math.floor(H * dpr));
    }
    resize();
    window.addEventListener('resize', resize);
    const ctx = canvas.getContext('2d');

    // 预生成裂隙锯齿折线
    const riftSegs = 18;
    const riftJitter = [];
    for (let i = 0; i <= riftSegs; i++) {
      const edgeFade = Math.sin((i / riftSegs) * Math.PI);
      riftJitter.push((Math.random() - 0.5) * 28 * edgeFade);
    }

    // 预生成乌鸦群
    const crows = [];
    for (let i = 0; i < 14; i++) {
      const ang = (Math.random() - 0.5) * Math.PI * 1.45 + (i % 2 === 0 ? 0 : Math.PI);
      const speed = 210 + Math.random() * 440;
      crows.push({
        vx: Math.cos(ang) * speed,
        vy: Math.sin(ang) * speed * 0.62 - 40 - Math.random() * 130,
        size: 13 + Math.random() * 20,
        flapSpeed: 9 + Math.random() * 6,
        phase: Math.random() * Math.PI * 2,
        delay: Math.random() * 0.16,
      });
    }

    // 预生成漂浮黑羽与金色余烬（尾帧持续慢飘）
    const ambientFeathers = [];
    for (let i = 0; i < 18; i++) {
      ambientFeathers.push({
        x: Math.random(),
        y: Math.random(),
        vy: 0.018 + Math.random() * 0.025,
        sway: 0.012 + Math.random() * 0.02,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        len: 7 + Math.random() * 12,
      });
    }
    const burstSparks = [];
    for (let i = 0; i < 46; i++) {
      const ang = Math.random() * Math.PI * 2;
      burstSparks.push({
        vx: Math.cos(ang) * (70 + Math.random() * 340),
        vy: Math.sin(ang) * (70 + Math.random() * 260),
        r: 1.2 + Math.random() * 2.6,
        hue: Math.random() > 0.3 ? '#ffd166' : '#fff3c4',
        delay: Math.random() * 0.18,
      });
    }

    let hovered = null; // 'wheel' | 'bag' | 'bounty' | null
    let tiltCurrent = 0;
    let interactive = false;
    let rafId = null;
    let closed = false;
    let exiting = false;
    let exitStart = 0;
    const startTs = performance.now();

    function updateHoverQuote() {
      caption.textContent = (hovered && HOVER_QUOTES[hovered]) || HOVER_QUOTES.default;
    }

    function bindHot(el, key) {
      el.addEventListener('mouseenter', () => { hovered = key; updateHoverQuote(); });
      el.addEventListener('mouseleave', () => { if (hovered === key) { hovered = null; updateHoverQuote(); } });
      el.addEventListener('focus', () => { hovered = key; updateHoverQuote(); });
      el.addEventListener('blur', () => { if (hovered === key) { hovered = null; updateHoverQuote(); } });
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!interactive || exiting) return;
        Audio.click();
        exiting = true;
        exitStart = performance.now();
        setTimeout(() => {
          finish();
          if (onPickTab) onPickTab(key);
        }, 210);
      });
    }
    bindHot(hotWheel, 'wheel');
    bindHot(hotBag, 'bag');
    bindHot(hotBounty, 'bounty');

    closeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      Audio.click();
      finish();
    });

    function finish() {
      if (closed) return;
      closed = true;
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (activeIntroCleanup === finish) activeIntroCleanup = null;
    }
    activeIntroCleanup = finish;

    function easeOutCubic(x) { return 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3); }
    function easeInCubic(x) { const c = Math.max(0, Math.min(1, x)); return c * c * c; }

    function drawCrowSilhouette(x, y, size, flap, angle, alpha) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.fillStyle = '#08050d';
      ctx.strokeStyle = 'rgba(218, 175, 72, 0.34)';
      ctx.lineWidth = 1;
      const wy = Math.sin(flap) * size * 0.72;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(-size * 0.55, -size * 0.65 + wy, -size * 1.35, -size * 0.1 + wy * 1.25);
      ctx.quadraticCurveTo(-size * 0.55, size * 0.12, -size * 0.2, size * 0.18);
      ctx.lineTo(0, size * 0.42);
      ctx.lineTo(size * 0.2, size * 0.18);
      ctx.quadraticCurveTo(size * 0.55, size * 0.12, size * 1.35, -size * 0.1 + wy * 1.25);
      ctx.quadraticCurveTo(size * 0.55, -size * 0.65 + wy, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    function drawHangingSign(x, y, w, h, title, isActive, accentKind) {
      ctx.save();
      ctx.translate(x, y);
      const sc = isActive ? 1.07 : 1;
      ctx.scale(sc, sc);

      if (isActive) {
        ctx.shadowColor = '#ffd166';
        ctx.shadowBlur = 22;
      } else {
        ctx.shadowColor = 'rgba(0,0,0,0.65)';
        ctx.shadowBlur = 12;
      }

      // 暗金铭牌底板
      const bg = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
      if (isActive) {
        bg.addColorStop(0, '#3a2912');
        bg.addColorStop(1, '#1c1208');
      } else {
        bg.addColorStop(0, '#1e1629');
        bg.addColorStop(1, '#0e0916');
      }
      ctx.fillStyle = bg;
      ctx.strokeStyle = isActive ? '#ffe082' : '#c8a14c';
      ctx.lineWidth = isActive ? 2.4 : 1.7;
      ctx.beginPath();
      ctx.roundRect(-w / 2, -h / 2, w, h, 8);
      ctx.fill();
      ctx.stroke();

      // 内细蚀刻线
      ctx.shadowBlur = 0;
      ctx.strokeStyle = isActive ? 'rgba(255, 224, 130, 0.55)' : 'rgba(200, 161, 76, 0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 5);
      ctx.stroke();

      // 顶部装饰菱形或红漆蜡封
      if (accentKind === 'seal') {
        ctx.fillStyle = '#9e2a2b';
        ctx.strokeStyle = '#e0a96d';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, -h / 2 + 1, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = isActive ? '#ffe082' : '#d6b05c';
        ctx.beginPath();
        ctx.moveTo(0, -h / 2 - 4);
        ctx.lineTo(4.5, -h / 2);
        ctx.lineTo(0, -h / 2 + 4);
        ctx.lineTo(-4.5, -h / 2);
        ctx.closePath();
        ctx.fill();
      }

      // 标题文字
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = isActive ? '#fff4cf' : '#efd48f';
      ctx.font = `800 ${Math.max(14, Math.round(h * 0.34))}px "STZhongsong","Microsoft YaHei",serif`;
      ctx.fillText(title, 0, 1);

      ctx.restore();
    }

    function placeHotButton(el, cx, cy, w, h, enable) {
      el.style.left = `${Math.round(cx - w / 2)}px`;
      el.style.top = `${Math.round(cy - h / 2)}px`;
      el.style.width = `${Math.round(w)}px`;
      el.style.height = `${Math.round(h)}px`;
      el.style.pointerEvents = enable ? 'auto' : 'none';
    }

    function drawCrowMerchantStage(cx, cy, s, timeSec, alpha) {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const breath = Math.sin(timeSec * 1.9) * 3.5 * s;

      // 背景缓慢旋转的暗金大星盘光环
      ctx.save();
      ctx.translate(cx, cy - 30 * s);
      ctx.rotate(timeSec * 0.14);
      const rAst = Math.min(W, H) * 0.34;
      ctx.strokeStyle = 'rgba(218, 175, 72, 0.22)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, rAst, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(218, 175, 72, 0.11)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, rAst * 0.8, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * rAst * 0.8, Math.sin(a) * rAst * 0.8);
        ctx.lineTo(Math.cos(a) * rAst, Math.sin(a) * rAst);
        ctx.stroke();
      }
      ctx.restore();

      // 计算精绘立绘的自适应居中尺寸（兼顾宽屏桌面与窄屏手机）
      const drawH = Math.min(H * 0.86, W * 0.68);
      const drawW = drawH * (4 / 3);
      const imgX = cx - drawW / 2;
      const imgY = cy - drawH * 0.50 + breath * 0.7;

      // 角色背后柔和金紫背光
      const backGlow = ctx.createRadialGradient(cx, cy - drawH * 0.08, drawH * 0.05, cx, cy - drawH * 0.02, drawH * 0.52);
      backGlow.addColorStop(0, 'rgba(218, 175, 72, 0.18)');
      backGlow.addColorStop(0.55, 'rgba(84, 48, 128, 0.14)');
      backGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = backGlow;
      ctx.fillRect(cx - drawW * 0.65, cy - drawH * 0.6, drawW * 1.3, drawH * 1.2);

      // 精绘「乌鸦执秤者」透明羽化立绘
      const portrait = crowImgCache;
      if (portrait) {
        ctx.drawImage(portrait, imgX, imgY, drawW, drawH);

        // 帽檐下呼吸微亮的幽金双瞳光晕
        const eyePulse = 0.55 + 0.45 * Math.sin(timeSec * 2.4);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = `rgba(255, 214, 102, ${0.42 * eyePulse * alpha})`;
        ctx.shadowColor = '#ffb703';
        ctx.shadowBlur = 12;
        const exL = imgX + drawW * 0.493;
        const eyL = imgY + drawH * 0.214;
        const exR = imgX + drawW * 0.520;
        const eyR = imgY + drawH * 0.210;
        ctx.beginPath();
        ctx.arc(exL, eyL, Math.max(2.5, drawW * 0.0052), 0, Math.PI * 2);
        ctx.arc(exR, eyR, Math.max(2.2, drawW * 0.0046), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // 立绘未加载完成时的优雅暗金光晕兜底
        const ph = ctx.createRadialGradient(cx, cy, 18, cx, cy, 140 * s);
        ph.addColorStop(0, 'rgba(218,175,72,0.28)');
        ph.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = ph;
        ctx.beginPath();
        ctx.arc(cx, cy, 140 * s, 0, Math.PI * 2);
        ctx.fill();
      }

      // 精准对齐原图左右手掌心挂点
      const scaleHandX = imgX + drawW * 0.275;
      const scaleHandY = imgY + drawH * 0.455;
      const signHandX = imgX + drawW * 0.725;
      const signHandY = imgY + drawH * 0.455;

      // ========== 1. 左手黄铜天秤（左盘：命运奖盘 / 右盘：百宝袋） ==========
      const targetTilt = hovered === 'wheel' ? -0.15 : (hovered === 'bag' ? 0.15 : Math.sin(timeSec * 1.1) * 0.025);
      tiltCurrent += (targetTilt - tiltCurrent) * 0.12;

      const isCompact = W < 540;
      const uScale = Math.max(0.56, Math.min(1.18, drawH / (isCompact ? 440 : 540)));
      const signW = isCompact ? Math.round(Math.max(82, Math.min(102, W * 0.24))) : Math.max(106, 116 * uScale);
      const signH = isCompact ? 38 : Math.max(40, 44 * uScale);
      const bSignW = isCompact ? Math.round(Math.max(90, Math.min(110, W * 0.26))) : Math.max(116, 128 * uScale);
      const bSignH = isCompact ? 48 : Math.max(54, 60 * uScale);
      const edgePad = isCompact ? 12 : 18;
      const halfBeam = isCompact
        ? Math.max(signW * 0.56, Math.min(84 * uScale, (W - edgePad * 2 - signW - bSignW - 22) * 0.5))
        : 84 * uScale;
      const minPivotX = edgePad + halfBeam + signW * 0.54;
      const pivotX = Math.max(minPivotX, scaleHandX - (isCompact ? 4 : 18) * uScale);
      const pivotY = scaleHandY - (isCompact ? 50 : 58) * uScale;

      // 掌心承托光环 + 暗金立柱
      ctx.save();
      ctx.strokeStyle = '#e8c775';
      ctx.lineWidth = 3.2 * uScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(scaleHandX, scaleHandY + 4 * uScale);
      ctx.quadraticCurveTo(scaleHandX - 16 * uScale, scaleHandY - 18 * uScale, pivotX, pivotY);
      ctx.stroke();

      // 立柱底座宝珠
      ctx.fillStyle = '#ffe599';
      ctx.shadowColor = '#ffb703';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(scaleHandX, scaleHandY + 2 * uScale, 4.5 * uScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 倾斜横梁
      const lx = pivotX - Math.cos(tiltCurrent) * halfBeam;
      const ly = pivotY - Math.sin(tiltCurrent) * halfBeam;
      const rx = pivotX + Math.cos(tiltCurrent) * halfBeam;
      const ry = pivotY + Math.sin(tiltCurrent) * halfBeam;

      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3.6 * uScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(rx, ry);
      ctx.stroke();

      // 中心支点宝石
      ctx.fillStyle = '#ffe599';
      ctx.beginPath();
      ctx.arc(pivotX, pivotY, 5.5 * uScale, 0, Math.PI * 2);
      ctx.fill();

      // 左秤盘 + 挂牌「命运奖盘」
      const panDrop = 54 * uScale;
      const lPanX = lx;
      const lPanY = ly + panDrop;
      ctx.strokeStyle = 'rgba(232, 198, 114, 0.78)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(lx, ly);
      ctx.lineTo(lPanX - 24 * uScale, lPanY);
      ctx.moveTo(lx, ly);
      ctx.lineTo(lPanX + 24 * uScale, lPanY);
      ctx.stroke();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.6 * uScale;
      ctx.beginPath();
      ctx.moveTo(lPanX - 28 * uScale, lPanY);
      ctx.quadraticCurveTo(lPanX, lPanY + 14 * uScale, lPanX + 28 * uScale, lPanY);
      ctx.stroke();

      const lSignY = lPanY + 34 * uScale;
      ctx.strokeStyle = 'rgba(232, 198, 114, 0.58)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(lPanX, lPanY + 7 * uScale);
      ctx.lineTo(lPanX, lSignY - signH / 2);
      ctx.stroke();
      drawHangingSign(lPanX, lSignY, signW, signH, '命运奖盘', hovered === 'wheel', 'diamond');

      // 右秤盘 + 挂牌「百宝袋」
      const rPanX = rx;
      const rPanY = ry + panDrop;
      ctx.strokeStyle = 'rgba(232, 198, 114, 0.78)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rPanX - 24 * uScale, rPanY);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rPanX + 24 * uScale, rPanY);
      ctx.stroke();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2.6 * uScale;
      ctx.beginPath();
      ctx.moveTo(rPanX - 28 * uScale, rPanY);
      ctx.quadraticCurveTo(rPanX, rPanY + 14 * uScale, rPanX + 28 * uScale, rPanY);
      ctx.stroke();

      const rSignY = rPanY + 34 * uScale;
      ctx.strokeStyle = 'rgba(232, 198, 114, 0.58)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(rPanX, rPanY + 7 * uScale);
      ctx.lineTo(rPanX, rSignY - signH / 2);
      ctx.stroke();
      drawHangingSign(rPanX, rSignY, signW, signH, '百宝袋', hovered === 'bag', 'diamond');

      // ========== 2. 右手悬垂牌子「悬赏榜」 ==========
      const bountySway = hovered === 'bounty' ? Math.sin(timeSec * 8) * 0.036 : Math.sin(timeSec * 1.4 + 1) * 0.018;
      const minBSignX = rPanX + signW * 0.52 + bSignW * 0.52 + (isCompact ? 10 : 14);
      const maxBSignX = W - edgePad - bSignW * 0.54;
      const rawBSignX = signHandX + (isCompact ? 10 : 18) * uScale;
      const bSignX = Math.min(maxBSignX, Math.max(minBSignX, rawBSignX));
      const bSignY = signHandY + 66 * uScale;

      // 掌心托起的暗金横杆 + 双挂链
      ctx.save();
      ctx.strokeStyle = '#e8c775';
      ctx.lineWidth = 2.8 * uScale;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(Math.min(signHandX - 10 * uScale, bSignX - 28 * uScale), signHandY + 2 * uScale);
      ctx.lineTo(Math.min(W - 8, Math.max(signHandX + 12 * uScale, bSignX + (isCompact ? 32 : 46) * uScale)), signHandY + 2 * uScale);
      ctx.stroke();
      ctx.fillStyle = '#ffe599';
      ctx.shadowColor = '#ffb703';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(signHandX, signHandY + 2 * uScale, 4.5 * uScale, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(bSignX, signHandY + 2 * uScale);
      ctx.rotate(bountySway);
      ctx.strokeStyle = 'rgba(232, 198, 114, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-24 * uScale, 0);
      ctx.lineTo(-24 * uScale, bSignY - (signHandY + 2 * uScale) - bSignH / 2);
      ctx.moveTo(24 * uScale, 0);
      ctx.lineTo(24 * uScale, bSignY - (signHandY + 2 * uScale) - bSignH / 2);
      ctx.stroke();
      drawHangingSign(0, bSignY - (signHandY + 2 * uScale), bSignW, bSignH, '悬赏榜', hovered === 'bounty', 'seal');
      ctx.restore();

      // 同步透明点击热区
      const hitPadX = isCompact ? 6 : 16;
      const hitPadY = isCompact ? 12 : 18;
      placeHotButton(hotWheel, lPanX, lSignY, signW + hitPadX, signH + hitPadY, interactive && !exiting);
      placeHotButton(hotBag, rPanX, rSignY, signW + hitPadX, signH + hitPadY, interactive && !exiting);
      placeHotButton(hotBounty, bSignX, bSignY, bSignW + hitPadX, bSignH + hitPadY, interactive && !exiting);

      ctx.restore();
    }

    function frame(now) {
      if (closed) return;
      const elapsed = now - startTs;
      const timeSec = elapsed * 0.001;
      const t = Math.min(1, elapsed / introDur);
      const cx = W / 2;
      const cy = H / 2;
      const s = Math.max(0.62, Math.min(1.12, Math.min(W / 760, H / 560)));

      // 退出淡出系数
      let exitAlpha = 1;
      if (exiting) {
        exitAlpha = Math.max(0, 1 - (now - exitStart) / 210);
      }

      if (!interactive && t >= 0.88) {
        interactive = true;
        caption.style.opacity = '1';
        closeBtn.style.opacity = '1';
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, W, H);
      ctx.globalAlpha = exitAlpha;

      // 1. 深渊暗紫黑背景帷幕（始终保底衬托尾帧角色）
      const bgGrad = ctx.createRadialGradient(cx, cy - 30 * s, 40, cx, cy, Math.max(W, H) * 0.72);
      bgGrad.addColorStop(0, '#1a1128');
      bgGrad.addColorStop(0.58, '#0c0715');
      bgGrad.addColorStop(1, '#050309');
      const curtainAlpha = t < 0.14 ? easeOutCubic(t / 0.14) : 1;
      ctx.save();
      ctx.globalAlpha = curtainAlpha * 0.96 * exitAlpha;
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();

      // 2. 裂隙撕开与推开光幕（0.0 ~ 0.68）
      if (t < 0.78) {
        const openStart = 0.36;
        const splitP = t < 0.14 ? 0 : (t < openStart ? easeOutCubic((t - 0.14) / (openStart - 0.14)) * 0.12 : 0.12 + easeInCubic((t - openStart) / (0.78 - openStart)) * 1.1);
        const halfW = splitP * Math.max(W * 0.56, 320);
        const seamLen = easeOutCubic(Math.min(1, t / 0.24));
        const seamAlpha = t < openStart ? 1 : Math.max(0, 1 - (t - openStart) / (0.78 - openStart));
        ctx.save();
        ctx.globalAlpha = seamAlpha * exitAlpha;
        ctx.shadowColor = '#ffb703';
        ctx.shadowBlur = 24;
        const y0 = cy - H * 0.52 * seamLen;
        const y1 = cy + H * 0.52 * seamLen;
        [-1, 1].forEach((side) => {
          ctx.strokeStyle = '#ffd166';
          ctx.lineWidth = t < openStart ? 3.4 : 4.2;
          ctx.beginPath();
          for (let i = 0; i <= riftSegs; i++) {
            const py = y0 + (y1 - y0) * (i / riftSegs);
            const px = cx + side * halfW + riftJitter[i] * Math.max(0.25, seamAlpha);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.strokeStyle = '#fff9df';
          ctx.lineWidth = 1.2;
          ctx.stroke();
        });
        ctx.restore();
      }

      // 3. 持续缓慢飘落的黑羽（营造神秘氛围）
      ambientFeathers.forEach((ft) => {
        const py = ((ft.y + timeSec * ft.vy) % 1.12) - 0.06;
        const px = ft.x + Math.sin(timeSec * 0.9 + ft.phase) * ft.sway;
        ctx.save();
        ctx.globalAlpha = Math.min(1, t * 2) * 0.42 * exitAlpha;
        ctx.translate(px * W, py * H);
        ctx.rotate(ft.rot + Math.sin(timeSec + ft.phase) * 0.4);
        ctx.fillStyle = '#120b1c';
        ctx.strokeStyle = 'rgba(218, 175, 72, 0.28)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.ellipse(0, 0, ft.len, ft.len * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      });

      // 4. 乌鸦执秤者定格舞台（0.34 起从暗金迷雾中缓缓显现）
      if (t >= 0.34) {
        const stageAlpha = easeOutCubic((t - 0.34) / 0.42);
        drawCrowMerchantStage(cx, cy + 16 * s, s, timeSec, stageAlpha * exitAlpha);
      }

      // 5. 鸦群惊飞与余烬爆发（0.36 ~ 0.96）
      if (t >= 0.36 && t <= 0.98) {
        const bt = (t - 0.36) / 0.62;
        burstSparks.forEach((sp) => {
          const p = Math.max(0, (bt - sp.delay) / (1 - sp.delay));
          if (p <= 0 || p >= 1) return;
          const e = easeOutCubic(p);
          ctx.save();
          ctx.globalAlpha = (1 - p) * 0.88 * exitAlpha;
          ctx.fillStyle = sp.hue;
          ctx.beginPath();
          ctx.arc(cx + sp.vx * e * 1.15, cy + sp.vy * e * 1.15, sp.r * (1 - p * 0.45), 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        });
        crows.forEach((cr) => {
          const p = Math.max(0, (bt - cr.delay) / (1 - cr.delay));
          if (p <= 0 || p >= 1) return;
          const e = easeOutCubic(p);
          drawCrowSilhouette(
            cx + cr.vx * e * 1.25,
            cy + cr.vy * e * 1.25,
            cr.size * (0.75 + p * 0.95),
            cr.phase + timeSec * cr.flapSpeed,
            Math.atan2(cr.vy, cr.vx) * 0.22,
            Math.min(1, p * 4) * (1 - p * 0.8) * exitAlpha
          );
        });
      }

      ctx.restore();
      rafId = requestAnimationFrame(frame);
    }
    rafId = requestAnimationFrame(frame);
  }

  function openMerchantModal(defaultTab, skipIntro) {
    ensureMerchantState();
    if (defaultTab) merchantTab = defaultTab;
    Audio.click();
    if (skipIntro) {
      renderMerchantModal();
      const modalEl = $('modal-merchant');
      if (modalEl) {
        modalEl.classList.remove('hidden');
        modalEl.classList.remove('merchant-reveal');
        void modalEl.offsetWidth;
        modalEl.classList.add('merchant-reveal');
      }
      return;
    }
    // 播完裂隙撕开动画后，定格在「乌鸦执秤者」三选一舞台，点到哪个进哪个页签
    playMerchantRiftIntro((pickedTab) => {
      merchantTab = pickedTab || 'wheel';
      renderMerchantModal();
      const modalEl = $('modal-merchant');
      if (modalEl) {
        modalEl.classList.remove('hidden');
        modalEl.classList.remove('merchant-reveal');
        void modalEl.offsetWidth;
        modalEl.classList.add('merchant-reveal');
      }
    });
  }

  function renderMerchantModal() {
    const { rs, codex } = ensureMerchantState();
    const goldEl = $('merchant-gold');
    const dustEl = $('merchant-dust');
    const hasRun = !!rs;
    if (goldEl) goldEl.textContent = hasRun ? `金币 ${rs.gold}` : '需先出征携金';
    if (dustEl) dustEl.textContent = hasRun ? `星尘 ${rs.dust || 0}` : '星尘 --';

    const tWheel = $('tab-merchant-wheel');
    const tBag = $('tab-merchant-bag');
    const tBounty = $('tab-merchant-bounty');
    if (tWheel) tWheel.className = 'btn btn-sm ' + (merchantTab === 'wheel' ? 'btn-gold' : 'btn-outline');
    if (tBag) tBag.className = 'btn btn-sm ' + (merchantTab === 'bag' ? 'btn-gold' : 'btn-outline');
    if (tBounty) tBounty.className = 'btn btn-sm ' + (merchantTab === 'bounty' ? 'btn-gold' : 'btn-outline');
    $('merchant-pane-wheel').classList.toggle('hidden', merchantTab !== 'wheel');
    $('merchant-pane-bag').classList.toggle('hidden', merchantTab !== 'bag');
    if ($('merchant-pane-bounty')) $('merchant-pane-bounty').classList.toggle('hidden', merchantTab !== 'bounty');

    const quoteEl = $('merchant-quote');
    if (quoteEl && !quoteEl.dataset.locked) {
      quoteEl.textContent = pickQuote(CROW_QUOTES_IDLE);
    }

    const supTag = $('merchant-super-status');
    if (supTag) {
      if (PlayerStats.hasSuperArtifact(codex)) {
        const sup = getSuperArtifactById(codex.superArtifact.id);
        supTag.textContent = `唯一超神器已得：${sup ? sup.name : codex.superArtifact.name}`;
        supTag.classList.add('has-super');
      } else {
        supTag.textContent = '唯一超神器：尚未现世';
        supTag.classList.remove('has-super');
      }
    }

    if (merchantTab === 'wheel') {
      drawWheelCanvas(wheelAngle);
      startWheelIdleLoop();
      const spinBtn = $('btn-wheel-spin');
      if (spinBtn) {
        const cost = getEffectiveWheelCost(rs);
        const hasCoupon = hasRun && (rs.merchantCoupons || 0) > 0;
        const afford = hasRun && rs.gold >= cost;
        spinBtn.disabled = spinning || !afford;
        spinBtn.textContent = spinning
          ? '天平倾斜中…'
          : !hasRun
          ? '请先踏入征途'
          : afford
          ? (hasCoupon ? `转动奖盘  ·  ${cost} 金（8折券）` : `转动奖盘  ·  ${cost} 金`)
          : `金币不足  ·  需 ${cost} 金`;
      }
    } else if (merchantTab === 'bag') {
      renderMerchantBagPane();
    } else if (merchantTab === 'bounty') {
      renderMerchantBountyPane();
    }
  }

  function buildSectorAngles() {
    // 3A 暗黑星盘视觉法则：9 个扇区均等对称（每格 40°），彻底杜绝 62% 死灰大饼图！
    // 后台 rollWheelPrize 仍严格按 100.0% 真实概率表执行，点击「查看奖池明细」可随时透明核验。
    const n = WHEEL_PRIZES.length;
    const span = (Math.PI * 2) / n;
    let cursor = -Math.PI / 2 - span / 2;
    return WHEEL_PRIZES.map((p) => {
      const start = cursor;
      const end = cursor + span;
      cursor = end;
      return { prize: p, start, end, mid: (start + end) / 2, span };
    });
  }

  function drawWheelCanvas(angleOffset, highlightId) {
    const canvas = $('merchant-wheel-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const cx = 206; // 精确居中星盘区，右侧留出完整行商宽袖与抓取空间
    const cy = H / 2;
    const r = Math.min(W, H) * 0.36;
    ctx.clearRect(0, 0, W, H);

    ctx.save();
    // 1. 深邃双层圣盘光晕
    const halo = ctx.createRadialGradient(cx, cy, r * 0.55, cx, cy, r + 42);
    halo.addColorStop(0, 'rgba(226,186,102,0.28)');
    halo.addColorStop(0.58, 'rgba(200,164,92,0.11)');
    halo.addColorStop(1, 'rgba(11,9,16,0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 42, 0, Math.PI * 2);
    ctx.fill();

    // 2. 古铜罗马刻度外圈 + 36 颗黄铜铆钉
    ctx.fillStyle = '#09070d';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 26, 0, Math.PI * 2);
    ctx.fill();

    const rimGrad = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
    rimGrad.addColorStop(0, '#fff0c2');
    rimGrad.addColorStop(0.32, '#9e7a3a');
    rimGrad.addColorStop(0.65, '#e8c474');
    rimGrad.addColorStop(1, '#4f3a19');
    ctx.strokeStyle = rimGrad;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(200,164,92,0.38)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, r + 9, 0, Math.PI * 2);
    ctx.stroke();

    const romans = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    ctx.font = '600 9px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2 - Math.PI / 2;
      if (i % 3 === 0) {
        const tx = cx + Math.cos(a) * (r + 16.5);
        const ty = cy + Math.sin(a) * (r + 16.5);
        ctx.fillStyle = '#e5c884';
        ctx.fillText(romans[i / 3], tx, ty);
      } else {
        const rx = cx + Math.cos(a) * (r + 16.5);
        const ry = cy + Math.sin(a) * (r + 16.5);
        ctx.fillStyle = 'rgba(200,164,92,0.48)';
        ctx.beginPath();
        ctx.arc(rx, ry, 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. 均等 9 格暗黑星盘扇区（每格配色深邃层次分明 + 文字永远正向可读！）
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angleOffset);
    const sectors = buildSectorAngles();
    const WHEEL_PALETTE = {
      nothing: { inner: '#14101c', outer: '#282136', text: '#bfb3c9', glyph: '◆' },
      gold_1000: { inner: '#241a0d', outer: '#63481d', text: '#f7d88b', glyph: '✦' },
      dust_1000: { inner: '#0f1f26', outer: '#1d4a57', text: '#90edf2', glyph: '◇' },
      free_spin: { inner: '#102419', outer: '#21543a', text: '#9ef0bf', glyph: '↻' },
      special_potion: { inner: '#1c122e', outer: '#45286e', text: '#d8b8ff', glyph: '◈' },
      pick_artifact: { inner: '#2b190c', outer: '#7a451a', text: '#ffd38c', glyph: '✧' },
      pick_skin: { inner: '#0f1d33', outer: '#1d4375', text: '#a3d5ff', glyph: '❖' },
      custom_skin: { inner: '#291022', outer: '#6e2155', text: '#ffb0e2', glyph: '❈' },
      random_super: { inner: '#2e0b12', outer: '#871828', text: '#ff96a3', glyph: '☀' },
    };
    const WHEEL_LABELS = {
      nothing: '再试',
      gold_1000: '金币',
      dust_1000: '星尘',
      free_spin: '重转',
      special_potion: '秘药',
      pick_artifact: '神器',
      pick_skin: '圣衣',
      custom_skin: '私铸',
      random_super: '超神',
    };

    sectors.forEach((sec) => {
      const style = WHEEL_PALETTE[sec.prize.id] || WHEEL_PALETTE.nothing;
      const isWin = highlightId && sec.prize.id === highlightId;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, sec.start, sec.end);
      ctx.closePath();

      const sg = ctx.createRadialGradient(0, 0, r * 0.18, 0, 0, r);
      sg.addColorStop(0, style.inner);
      sg.addColorStop(0.75, style.outer);
      sg.addColorStop(1, isWin ? '#f3d28f' : style.outer);
      ctx.fillStyle = sg;
      ctx.fill();

      ctx.strokeStyle = isWin ? '#fff6d1' : 'rgba(216,182,108,0.62)';
      ctx.lineWidth = isWin ? 2.8 : 1.3;
      ctx.stroke();

      // 外缘细微星弧装饰
      ctx.strokeStyle = isWin ? '#fff6d1' : style.text + '55';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, r - 6, sec.start + 0.08, sec.end - 0.08);
      ctx.stroke();

      // 正向文字与符号（根据屏幕绝对角度自动翻转，绝不倒栽葱！）
      const absAngle = sec.mid + angleOffset;
      const normA = ((absAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const isBottomHalf = normA > 0 && normA < Math.PI;
      ctx.save();
      ctx.rotate(sec.mid);
      ctx.translate(r * 0.67, 0);
      ctx.rotate(Math.PI / 2 + (isBottomHalf ? Math.PI : 0));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = style.text;
      if (isWin || sec.prize.id === 'random_super' || sec.prize.id === 'pick_artifact') {
        ctx.shadowColor = style.text;
        ctx.shadowBlur = 10;
      }
      ctx.font = '700 13px STZhongsong, serif';
      ctx.fillText(WHEEL_LABELS[sec.prize.id] || sec.prize.short, 0, isBottomHalf ? 6 : -6);
      ctx.font = '13px Georgia, serif';
      ctx.fillText(style.glyph, 0, isBottomHalf ? -11 : 11);
      ctx.restore();
    });

    // 内圈星轨虚环
    ctx.strokeStyle = 'rgba(235,226,205,0.28)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 4. 中心日蚀罗盘轴心
    const hubGrad = ctx.createRadialGradient(-8, -8, 4, 0, 0, 38);
    hubGrad.addColorStop(0, '#4a3620');
    hubGrad.addColorStop(0.52, '#140e1a');
    hubGrad.addColorStop(1, '#08060c');
    ctx.fillStyle = hubGrad;
    ctx.strokeStyle = '#e8c474';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = 'rgba(243,210,143,0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 27, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#f3d28f';
    ctx.shadowColor = '#c8a45c';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(0, -16); ctx.lineTo(14, 0); ctx.lineTo(0, 16); ctx.lineTo(-14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#0b0910';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 5. 顶部固定镂空黄铜箭翎指针
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#f5d996';
    ctx.strokeStyle = '#3b2911';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - r + 16);
    ctx.lineTo(cx - 14, cy - r - 24);
    ctx.lineTo(cx, cy - r - 14);
    ctx.lineTo(cx + 14, cy - r - 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // 6. 黄铜外环摇柄 + 右侧悬停的「乌鸦执秤者 · 暗黑浮空圆手」（与哈基米骑士球体世界观统一，拨动时精确扣死摇柄球）
    const knobAngle = -0.18 + handPull * 0.62;
    const knobBaseX = cx + Math.cos(knobAngle) * (r + 18);
    const knobBaseY = cy + Math.sin(knobAngle) * (r + 18);
    const ballX = cx + Math.cos(knobAngle) * (r + 36);
    const ballY = cy + Math.sin(knobAngle) * (r + 36);
    ctx.save();
    ctx.strokeStyle = '#d8b66c';
    ctx.lineWidth = 4.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(knobBaseX, knobBaseY);
    ctx.lineTo(ballX, ballY);
    ctx.stroke();
    const bg = ctx.createRadialGradient(ballX - 2.5, ballY - 2.5, 1.5, ballX, ballY, 8.5);
    bg.addColorStop(0, '#fff3cc');
    bg.addColorStop(0.55, '#d8b66c');
    bg.addColorStop(1, '#5a411a');
    ctx.fillStyle = bg;
    ctx.strokeStyle = '#2d1e0a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(ballX, ballY, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    drawMerchantHand(ctx, ballX, ballY, knobAngle, handPull, handGlow);
    ctx.restore();
  }

  function startWheelIdleLoop() {
    if (wheelIdleRaf) return;
    wheelIdleLastTs = 0;
    const tick = (now) => {
      const modal = $('modal-merchant');
      if (!modal || modal.classList.contains('hidden') || merchantTab !== 'wheel' || spinning) {
        wheelIdleRaf = null;
        return;
      }
      if (!wheelIdleLastTs || now - wheelIdleLastTs >= 42) {
        wheelIdleLastTs = now;
        drawWheelCanvas(wheelAngle, lastWinHighlightId);
      }
      wheelIdleRaf = requestAnimationFrame(tick);
    };
    wheelIdleRaf = requestAnimationFrame(tick);
  }

  let lastWinHighlightId = null;

  // 哈基米骑士同款「乌鸦执秤者 · 暗黑浮空圆手」（黑曜锻铁圆手 + 乌鸦羽饰 + 古铜指环微光 + 飘浮链环与虚影袖口）
  function drawMerchantHand(ctx, ballX, ballY, knobAngle, pull, glowAmt) {
    const nowSec = performance.now() * 0.001;
    const idleBob = Math.sin(nowSec * 2.4) * 3.8 * (1 - pull * 0.85);
    const cuffBob = Math.sin(nowSec * 2.4 - 0.85) * 4.2;

    // 圆手中心：待机悬停于摇柄球右上方呼吸；拨动时扣紧摇柄球外侧，让 8.5px 黄铜球与暗金指环精确咬合不穿帮
    const dirX = Math.cos(knobAngle);
    const dirY = Math.sin(knobAngle);
    const grabX = ballX + dirX * 11.5;
    const grabY = ballY + dirY * 11.5;
    const idleX = ballX + 36;
    const idleY = ballY - 6 + idleBob;
    const hx = idleX * (1 - pull) + grabX * pull;
    const hy = idleY * (1 - pull) + grabY * pull;
    const hr = 19;

    // 1. 中奖金芒光晕（围绕摇柄球与圆手泛出暖金圣辉）
    if (glowAmt > 0) {
      ctx.save();
      const hg = ctx.createRadialGradient(ballX + 10, ballY, 4, ballX + 10, ballY, 72);
      hg.addColorStop(0, `rgba(255, 224, 138, ${(glowAmt * 0.56).toFixed(2)})`);
      hg.addColorStop(0.55, `rgba(216, 172, 86, ${(glowAmt * 0.22).toFixed(2)})`);
      hg.addColorStop(1, 'rgba(216, 172, 86, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(ballX + 10, ballY, 72, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. 摇柄接触微光环（拨动时在黄铜摇柄球外缘亮起暗金扣合光弧）
    if (pull > 0.08) {
      ctx.save();
      ctx.strokeStyle = `rgba(245, 214, 130, ${(Math.min(1, pull * 1.15) * 0.88).toFixed(2)})`;
      ctx.shadowColor = '#f5d682';
      ctx.shadowBlur = 10 * pull;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(ballX, ballY, 11.5, knobAngle - 1.35, knobAngle + 1.35);
      ctx.stroke();
      ctx.restore();
    }

    // 3. 右侧飘浮黑袍虚影袖口（悬空不相连，尾端自然融入暗夜虚影，绝不画死板金边封口）
    const cuffX = hx + 70 + (1 - pull) * 3;
    const cuffY = (ballY - 6) * 0.35 + hy * 0.65 + cuffBob * 0.65;
    ctx.save();
    ctx.translate(cuffX, cuffY);
    ctx.rotate(-0.06 + pull * 0.14);

    // 虚影外烟晕
    const shroudGlow = ctx.createRadialGradient(20, 0, 6, 22, 0, 56);
    shroudGlow.addColorStop(0, 'rgba(20, 14, 32, 0.78)');
    shroudGlow.addColorStop(0.55, 'rgba(12, 9, 20, 0.32)');
    shroudGlow.addColorStop(1, 'rgba(9, 7, 13, 0)');
    ctx.fillStyle = shroudGlow;
    ctx.beginPath();
    ctx.arc(22, 0, 56, 0, Math.PI * 2);
    ctx.fill();

    // 袍袖本体（左端微张袖口，右端渐隐入裂隙暗雾，无生硬封尾描边）
    const sleeveGrad = ctx.createLinearGradient(-12, 0, 54, 0);
    sleeveGrad.addColorStop(0, '#221a30');
    sleeveGrad.addColorStop(0.38, '#130e1d');
    sleeveGrad.addColorStop(0.78, 'rgba(12, 9, 18, 0.45)');
    sleeveGrad.addColorStop(1, 'rgba(9, 7, 13, 0)');
    ctx.fillStyle = sleeveGrad;
    ctx.beginPath();
    ctx.moveTo(-10, -19);
    ctx.quadraticCurveTo(14, -25, 52, -17);
    ctx.lineTo(54, 18);
    ctx.quadraticCurveTo(14, 26, -10, 19);
    ctx.quadraticCurveTo(-2, 0, -10, -19);
    ctx.closePath();
    ctx.fill();

    // 上下袖缘渐隐金线（右端随袍袖自然淡出）
    const edgeFade = ctx.createLinearGradient(-10, 0, 44, 0);
    edgeFade.addColorStop(0, glowAmt > 0 ? '#ffe59c' : 'rgba(216, 182, 108, 0.72)');
    edgeFade.addColorStop(0.55, 'rgba(200, 164, 92, 0.34)');
    edgeFade.addColorStop(1, 'rgba(200, 164, 92, 0)');
    ctx.strokeStyle = edgeFade;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10, -19);
    ctx.quadraticCurveTo(12, -24, 44, -18);
    ctx.moveTo(-10, 19);
    ctx.quadraticCurveTo(12, 25, 44, 19);
    ctx.stroke();

    // 古铜暗金袖口主绣弧
    ctx.strokeStyle = glowAmt > 0 ? '#ffe59c' : '#d4b064';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-8, -17);
    ctx.quadraticCurveTo(1, 0, -8, 17);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(200, 164, 92, 0.36)';
    ctx.lineWidth = 1.0;
    ctx.beginPath();
    ctx.moveTo(-2, -16);
    ctx.quadraticCurveTo(6, 0, -2, 16);
    ctx.stroke();

    // 袖口上下两束舒展乌鸦黑羽（蓝紫幽光羽锋）
    [
      { x: -3, y: -16, rot: -2.42, len: 25, w: 5.8 },
      { x: 6, y: -20, rot: -2.62, len: 19, w: 4.5 },
      { x: -2, y: 16, rot: 2.4, len: 26, w: 5.8 },
      { x: 7, y: 20, rot: 2.6, len: 19, w: 4.5 },
    ].forEach((f) => {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.rot);
      const fg = ctx.createLinearGradient(0, 0, f.len, 0);
      fg.addColorStop(0, '#0d0b14');
      fg.addColorStop(0.55, '#2b324b');
      fg.addColorStop(1, '#5d6688');
      ctx.fillStyle = fg;
      ctx.strokeStyle = 'rgba(12, 10, 16, 0.88)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(f.len * 0.48, -f.w, f.len, 0);
      ctx.quadraticCurveTo(f.len * 0.48, f.w, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = 'rgba(200, 164, 92, 0.45)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.moveTo(2, 0);
      ctx.lineTo(f.len * 0.84, 0);
      ctx.stroke();
      ctx.restore();
    });
    ctx.restore();

    // 4. 飘浮古铜暗金链环（虚悬于圆手与袖口之间，错相轻浮不拥挤）
    const lStartX = hx + hr + 5;
    const lEndX = cuffX - 10;
    [
      { t: 0.34, rx: 6.8, ry: 3.3, rot: 0.28 + pull * 0.22, ph: 0.4 },
      { t: 0.72, rx: 7.2, ry: 3.5, rot: -0.28 - pull * 0.16, ph: 1.4 },
    ].forEach((lk) => {
      const lx = lStartX + (lEndX - lStartX) * lk.t;
      const ly = hy + (cuffY - hy) * lk.t + Math.sin(nowSec * 3.1 + lk.ph) * 2.2;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(lk.rot);
      ctx.strokeStyle = glowAmt > 0 ? '#ffe7a6' : '#d8b66c';
      ctx.shadowColor = glowAmt > 0 ? '#ffd26f' : 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = glowAmt > 0 ? 10 : 5;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, lk.rx, lk.ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#3e2d14';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, lk.rx - 1.1, lk.ry - 0.9, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // 5. 圆手上下背侧一对斜掠乌鸦羽饰（避开中央链环，轮廓更舒展凌厉）
    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate(-0.08 + pull * 0.26);
    [
      { angle: -0.82, len: hr + 15, spread: 4.8 },
      { angle: 0.74, len: hr + 14, spread: 4.8 },
    ].forEach((wf) => {
      ctx.save();
      ctx.rotate(wf.angle);
      const wg = ctx.createLinearGradient(hr * 0.45, 0, wf.len, 0);
      wg.addColorStop(0, '#0a0810');
      wg.addColorStop(0.62, '#2d3452');
      wg.addColorStop(1, glowAmt > 0 ? '#e8c474' : '#657096');
      ctx.fillStyle = wg;
      ctx.strokeStyle = 'rgba(10, 8, 14, 0.94)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(hr * 0.52, -wf.spread * 0.48);
      ctx.quadraticCurveTo(wf.len * 0.76, -wf.spread, wf.len, 0);
      ctx.quadraticCurveTo(wf.len * 0.76, wf.spread, hr * 0.52, wf.spread * 0.48);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    });

    // 6. 骑士同款立体暗黑浮空圆手主球（黑曜锻铁四层金属体积光）
    ctx.shadowColor = glowAmt > 0 ? 'rgba(255, 214, 118, 0.78)' : 'rgba(0, 0, 0, 0.86)';
    ctx.shadowBlur = glowAmt > 0 ? 18 : 14;
    const og = ctx.createRadialGradient(-hr * 0.34, -hr * 0.36, hr * 0.08, 0, 0, hr * 1.06);
    if (glowAmt > 0) {
      og.addColorStop(0, '#fff4cf');
      og.addColorStop(0.32, '#8b7258');
      og.addColorStop(0.68, '#282034');
      og.addColorStop(1, '#0b0811');
    } else {
      og.addColorStop(0, '#78718c');
      og.addColorStop(0.28, '#363046');
      og.addColorStop(0.68, '#14101d');
      og.addColorStop(1, '#07050c');
    }
    ctx.fillStyle = og;
    ctx.strokeStyle = 'rgba(12, 9, 18, 0.95)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, hr, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 顶部暗金边缘反光月牙（呼应星盘与骑士头盔环境光）
    ctx.strokeStyle = glowAmt > 0 ? '#fff0c2' : 'rgba(232, 196, 116, 0.72)';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.arc(0, 0, hr - 1.5, -Math.PI * 0.92, -Math.PI * 0.16);
    ctx.stroke();

    // 古铜暗金指环护带（横贯圆手腰线的锻铁金环）
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, hr - 0.8, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = glowAmt > 0 ? '#ffe7a3' : '#c8a45c';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.ellipse(2, 1, hr * 0.96, hr * 0.44, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(42, 28, 12, 0.85)';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(2, 2.5, hr * 0.96, hr * 0.44, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 指环正中菱形微光宝印 + 骑士圆手左上角金属高光点
    ctx.fillStyle = glowAmt > 0 ? '#fff7d4' : '#f3d28f';
    ctx.shadowColor = '#e8c474';
    ctx.shadowBlur = glowAmt > 0 ? 14 : 7;
    ctx.beginPath();
    ctx.moveTo(-1, -4.4);
    ctx.lineTo(3.6, 0.2);
    ctx.lineTo(-1, 4.8);
    ctx.lineTo(-5.6, 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = 'rgba(255, 245, 222, 0.85)';
    ctx.beginPath();
    ctx.arc(-hr * 0.34, -hr * 0.34, hr * 0.14, 0, Math.PI * 2);
    ctx.fill();

    // 拨动时朝向摇柄球侧绘出微型护指扣环
    if (pull > 0.2) {
      ctx.strokeStyle = '#e8c474';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-hr * 0.72, 0, 5.2, Math.PI * 0.55, Math.PI * 1.45);
      ctx.stroke();
    }
    ctx.restore();
  }

  function setMerchantResult(text, toneColor) {
    const box = $('merchant-wheel-result');
    if (!box) return;
    box.style.borderColor = toneColor || '#c8a45c';
    box.style.color = toneColor || '#ebe2cd';
    box.textContent = text;
  }

  function spinWheel(isFree) {
    if (spinning) return;
    const { rs, codex } = ensureMerchantState();
    if (!rs) return;
    if (!isFree) {
      const cost = getEffectiveWheelCost(rs);
      if (rs.gold < cost) return;
      rs.gold -= cost;
      if ((rs.merchantCoupons || 0) > 0) rs.merchantCoupons -= 1;
      syncPlayerAndUi();
    }
    spinning = true;
    lastWinHighlightId = null;
    const spinBtn = $('btn-wheel-spin');
    if (spinBtn) {
      spinBtn.disabled = true;
      spinBtn.textContent = isFree ? '免费再转一盘…' : '天平倾斜中…';
    }
    const { prize, redirected } = rollWheelPrize(codex);
    // 计算让对应扇区落到顶部指针（-PI/2）的角度
    const sectors = buildSectorAngles();
    const targetSec = sectors.find((s) => s.prize.id === prize.id) || sectors[0];
    // 当 redirected 时，视觉上指向自选神器（或超神器槽后转自选神器），清晰明示
    const jitter = (Math.random() - 0.5) * targetSec.span * 0.65;
    const desired = -Math.PI / 2 - (targetSec.mid + jitter);
    const fullTurns = (4 + Math.floor(Math.random() * 2)) * Math.PI * 2;
    const startAngle = wheelAngle;
    const delta = fullTurns + (((desired - startAngle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const duration = 2750;
    const t0 = performance.now();
    Audio.click();

    function step(now) {
      const elapsed = now - t0;
      const u = Math.min(1, elapsed / duration);
      // 0..0.16 秒：行商之手迅速探出扣住摇柄向下猛拨；0.16..0.48 秒：收回悬停
      if (u < 0.16) {
        handPull = Math.sin((u / 0.16) * (Math.PI / 2));
      } else if (u < 0.48) {
        handPull = Math.max(0, 1 - (u - 0.16) / 0.32);
      } else {
        handPull = 0;
      }
      // 转盘在手刚拨到摇柄时加速起转
      const spinU = Math.max(0, Math.min(1, (u - 0.08) / 0.92));
      const ease = 1 - Math.pow(1 - spinU, 3);
      wheelAngle = startAngle + delta * ease;
      drawWheelCanvas(wheelAngle);
      if (u < 1) {
        requestAnimationFrame(step);
      } else {
        handPull = 0;
        spinning = false;
        handGlow = prize.id === 'nothing' ? 0 : 1;
        lastWinHighlightId = prize.id;
        resolveWheelPrize(prize, redirected);
        startWheelIdleLoop();
        setTimeout(() => { handGlow = 0; drawWheelCanvas(wheelAngle, prize.id); }, 1200);
      }
    }
    requestAnimationFrame(step);
  }

  function resolveWheelPrize(prize, redirected) {
    const { rs, codex } = ensureMerchantState();
    const quoteEl = $('merchant-quote');
    if (prize.id === 'nothing') {
      Audio.click();
      if (quoteEl) quoteEl.textContent = pickQuote(CROW_QUOTES_MISS);
      setMerchantResult('祝你下次好运——这一万金币化作黑曜炉里的青烟。', '#a89f91');
      syncPlayerAndUi(); // P0：确保 10/50 保底计数落盘不丢失！
      renderMerchantModal();
      return;
    }

    if (quoteEl) quoteEl.textContent = pickQuote(CROW_QUOTES_WIN);

    if (prize.id === 'gold_1000') {
      rs.gold += 1000;
      Audio.coin();
      setMerchantResult('抽中：1000 金币，已入袋。', '#f2cf84');
    } else if (prize.id === 'dust_1000') {
      rs.dust = (rs.dust || 0) + 1000;
      Audio.loot();
      setMerchantResult('抽中：1000 星魂粉尘，已入袋。', '#8ae3e8');
    } else if (prize.id === 'free_spin') {
      Audio.ascend();
      setMerchantResult('再抽一次。黄铜天平立即为你免费重转。', '#9be0b5');
      syncPlayerAndUi(); // P0：免费重转前同样持久化保底计数
      renderMerchantModal();
      setTimeout(() => spinWheel(true), 650);
      return;
    } else if (prize.id === 'special_potion') {
      const pot = SPECIAL_POTIONS[Math.floor(Math.random() * SPECIAL_POTIONS.length)];
      rs.specialPotions[pot.id] = (rs.specialPotions[pot.id] || 0) + 1;
      Audio.loot();
      setMerchantResult(`抽中特殊药水：${pot.name}，已收入特殊药匣。`, pot.color);
    } else if (prize.id === 'pick_artifact') {
      Audio.artifact();
      setMerchantResult(
        redirected
          ? '命中超神器格。因存档已拥有唯一超神器，已自动转为自选神器。'
          : '抽中自选神器，请在圣典中挑选一件传说神器。',
        '#ffd084'
      );
      openArtifactPickerModal();
    } else if (prize.id === 'pick_skin') {
      Audio.ascend();
      setMerchantResult('抽中自选圣衣，请在全 60 款圣衣中挑选一款永久解锁。', '#9cd2ff');
      openSkinPickerModal();
    } else if (prize.id === 'custom_skin') {
      Audio.ascend();
      setMerchantResult('抽中定制圣衣，完成五问仪式铸造你的专属外观。', '#ffa8dc');
      openCustomSkinModal(rs.classId || 'heavy');
    } else if (prize.id === 'random_super') {
      const picked = SUPER_ARTIFACTS[Math.floor(Math.random() * SUPER_ARTIFACTS.length)];
      if (PlayerStats.grantSuperArtifact(codex, picked.id)) {
        Audio.artifact();
        setMerchantResult(`抽中唯一超神器：${picked.name}，已永久刻入圣殿图鉴。`, '#ff6477');
        openSuperRevealModal(picked);
      } else {
        openArtifactPickerModal();
      }
    }
    syncPlayerAndUi();
    renderMerchantModal();
    drawWheelCanvas(wheelAngle, prize.id);
  }

  function getBagItemSvg(item) {
    const id = item && item.id;
    if (id === 'elixir_gold') return '<svg viewBox="0 0 24 24"><path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M12 13v6M8 19h8"/></svg>';
    if (id === 'elixir_godslayer') return '<svg viewBox="0 0 24 24"><path d="M14 3l7 7-9 9-7-7z"/><path d="M4 20l5-5"/><path d="M11 6l7 7"/></svg>';
    if (id === 'elixir_chrono') return '<svg viewBox="0 0 24 24"><path d="M6 3h12M6 21h12"/><path d="M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/></svg>';
    if (id === 'elixir_revive') return '<svg viewBox="0 0 24 24"><path d="M12 2l7 10-7 10-7-10z"/><circle cx="12" cy="12" r="2.2"/></svg>';
    if (item && item.kind === 'dust_pack') return '<svg viewBox="0 0 24 24"><path d="M4 9l8-4 8 4v9l-8 4-8-4z"/><path d="M4 9l8 4 8-4M12 13v9"/></svg>';
    if (item && item.kind === 'reforge_token') return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 6l4 6-4 6-4-6z"/></svg>';
    return '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v6c0 5-3.2 8.2-7 9.5C8.2 20.2 5 17 5 12V6z"/><path d="M12 8v8M8.5 11.5h7"/></svg>';
  }

  // ---- 百宝袋 5 件黑市秘宝橱窗渲染与购买 ----
  function renderMerchantBagPane() {
    const { rs } = ensureMerchantState();
    const grid = $('merchant-bag-grid');
    if (!grid) return;
    grid.innerHTML = '';
    if (!rs) {
      grid.innerHTML = '<div class="merchant-result-box" style="grid-column:1/-1;text-align:center;">请先择主出征以携带金币，乌鸦执秤者不收赊账。</div>';
      const refBtn = $('btn-merchant-refresh');
      if (refBtn) { refBtn.disabled = true; refBtn.textContent = '请先踏入征途后再刷新'; }
      return;
    }
    const bag = rs.merchantBag || [];
    bag.forEach((item) => {
      const afford = !item.sold && rs.gold >= item.cost;
      const ownedCnt =
        item.kind === 'special_potion' ? ((rs.specialPotions && rs.specialPotions[item.id]) || 0)
        : item.kind === 'reforge_token' ? (rs.reforgeTokens || 0)
        : null;
      const card = document.createElement('div');
      card.className = 'm-bag-card' + (item.sold ? ' is-sold' : '');
      card.style.setProperty('--mb-col', item.color || '#c8a45c');
      card.style.borderColor = item.sold ? 'rgba(130,120,140,0.28)' : (item.color || '#c8a45c');
      const kindLbl =
        item.kind === 'special_potion' ? '特殊药水'
        : item.kind === 'dust_pack' ? '星尘秘匣'
        : item.kind === 'reforge_token' ? '重铸印记'
        : '越级圣装';
      card.innerHTML = `
        <div class="mbc-icon-stage">
          <div class="mbc-icon-svg" style="color:${item.color || '#c8a45c'}">${getBagItemSvg(item)}</div>
          ${ownedCnt !== null ? `<span class="mbc-owned-badge num-font">持有 ${ownedCnt}</span>` : ''}
        </div>
        <div class="mbc-kicker" style="color:${item.color || '#c8a45c'}">${kindLbl}</div>
        <div class="mbc-name">${item.name}</div>
        <div class="mbc-desc">${item.desc}</div>
        <button class="btn btn-sm ${item.sold ? 'btn-muted' : afford ? 'btn-gold' : 'btn-muted'}" style="width:100%" ${afford ? '' : 'disabled'}>
          ${item.sold ? '已售罄' : `金币 ${item.cost}`}
        </button>
      `;
      card.querySelector('button').onclick = () => {
        if (item.sold || rs.gold < item.cost) return;
        rs.gold -= item.cost;
        item.sold = true;
        if (item.kind === 'special_potion') {
          rs.specialPotions[item.id] = (rs.specialPotions[item.id] || 0) + 1;
          Audio.loot();
          setMerchantBagMsg(`购入【${item.name}】，战斗中可直接生效或饮用。`, item.color);
        } else if (item.kind === 'dust_pack') {
          rs.dust = (rs.dust || 0) + (item.amount || 800);
          Audio.coin();
          setMerchantBagMsg(`开启【${item.name}】，获得 ${item.amount} 星魂粉尘。`, item.color);
        } else if (item.kind === 'reforge_token') {
          rs.reforgeTokens = (rs.reforgeTokens || 0) + 1;
          Audio.loot();
          setMerchantBagMsg('购入【定向洗练印记】，神炉重铸套装时可免除本轮花费。', item.color);
        } else if (item.kind === 'high_gear') {
          const ch = Math.min(5, PlayerStats.stageIndexToCoords(rs.currentStage || 0).chapterIdx + 2);
          const gear = Loot.rollGuaranteedHighItem
            ? Loot.rollGuaranteedHighItem(ch, ch, 1.5, rs)
            : Loot.rollBaseItem(ch, true, rs);
          if (gear) {
            rs.bag.unshift(gear);
            Audio.artifact();
            setMerchantBagMsg(`购入越级坯子，铸出【${RARITIES[gear.rarity].name}】${gear.name}，已放入背包。`, RARITIES[gear.rarity].color);
          }
        }
        syncPlayerAndUi();
        renderMerchantModal();
      };
      grid.appendChild(card);
    });

    const refCost = getRefreshCost(rs.merchantRefreshCount || 0);
    const refBtn = $('btn-merchant-refresh');
    const sh1Btn = $('btn-buy-shard-1');
    const sh5Btn = $('btn-buy-shard-5');
    const chIdx = PlayerStats.stageIndexToCoords(rs.currentStage || 0).chapterIdx;
    const boughtMap = (rs.shardBoughtByCh && typeof rs.shardBoughtByCh === 'object') ? rs.shardBoughtByCh : {};
    const boughtThisCh = boughtMap[chIdx] || 0;
    const remainShard = Math.max(0, 10 - boughtThisCh);
    if (sh1Btn) {
      sh1Btn.disabled = !rs || rs.gold < 2000 || remainShard < 1;
      sh1Btn.textContent = remainShard < 1 ? '本章已兑满(10)' : `2000 金 → +1 碎片（余${remainShard}）`;
    }
    if (sh5Btn) {
      sh5Btn.disabled = !rs || rs.gold < 8000 || remainShard < 5;
      sh5Btn.textContent = remainShard < 5 ? '本章余额不足5' : `8000 金 → +5 碎片（余${remainShard}）`;
    }
    if (refBtn) {
      refBtn.disabled = rs.gold < refCost;
      refBtn.textContent = `手动刷新百宝袋（金币 ${refCost}）`;
    }
    const ownBox = $('merchant-owned-elixirs');
    if (ownBox) {
      ownBox.innerHTML = SPECIAL_POTIONS.map((p) => {
        const cnt = (rs.specialPotions && rs.specialPotions[p.id]) || 0;
        return `<span class="elixir-chip" style="border-color:${cnt > 0 ? p.color : 'rgba(120,110,130,0.28)'}"><span>${p.name}</span><b class="num-font">${cnt}</b></span>`;
      }).join('') + `<span class="elixir-chip"><span>洗练印记</span><b class="num-font">${rs.reforgeTokens || 0}</b></span>`;
    }
  }

  function setMerchantBagMsg(text, color) {
    const el = $('merchant-bag-msg');
    if (!el) return;
    el.textContent = text;
    el.style.color = color || '#ebe2cd';
  }

  function refreshMerchantBag() {
    const { rs } = ensureMerchantState();
    if (!rs) return;
    const cost = getRefreshCost(rs.merchantRefreshCount || 0);
    if (rs.gold < cost) return;
    rs.gold -= cost;
    rs.merchantRefreshCount = (rs.merchantRefreshCount || 0) + 1;
    const ch = PlayerStats.stageIndexToCoords(rs.currentStage || 0).chapterIdx;
    rs.merchantBag = rollMerchantBag(ch);
    Audio.click();
    setMerchantBagMsg('乌鸦翻了翻麻袋，摆出了五件新货。', '#c8a45c');
    syncPlayerAndUi();
    renderMerchantModal();
  }

  // ---- 通用弹窗：自选神器 ----
  function openArtifactPickerModal() {
    const { rs, codex } = ensureMerchantState();
    $('picker-title').textContent = '自选传说神器';
    $('picker-sub').textContent = '命运奖盘赐予的圣权：从下列神器中任选 1 件永久收入囊中。';
    const body = $('picker-body');
    body.innerHTML = '';
    const owned = Loot.collectOwnedArtifactNames ? Loot.collectOwnedArtifactNames(rs, []) : new Set();
    const grid = document.createElement('div');
    grid.className = 'picker-grid';
    (ARTIFACTS || []).forEach((art) => {
      const card = document.createElement('div');
      card.className = 'picker-card';
      const isOwned = owned.has(art.name);
      card.innerHTML = `
        <div class="pk-top">
          <span class="pk-name" style="color:#dfa44f">${art.name}</span>
          <span class="pk-tag">${isOwned ? '本局已有' : art.slot}</span>
        </div>
        <div class="pk-desc">${PlayerStats.formatStatBrief(art.stats)}</div>
        <div class="pk-sub">${(art.skills || []).map((s) => s.name).join('、')}</div>
        <button class="btn btn-gold btn-sm" style="width:100%">选择此神器</button>
      `;
      card.querySelector('button').onclick = () => {
        const built = Loot.buildArtifactItem(art);
        if (rs) rs.bag.unshift(built);
        if (!codex.artifactsFound.includes(art.name)) codex.artifactsFound.push(art.name);
        Audio.artifact();
        syncPlayerAndUi();
        $('modal-picker').classList.add('hidden');
        setMerchantResult(`已领取自选神器：【${art.name}】放入行囊。`, '#ffd084');
      };
      grid.appendChild(card);
    });
    body.appendChild(grid);
    $('modal-picker').classList.remove('hidden');
  }

  // ---- 通用弹窗：自选皮肤（全 60 款） ----
  function openSkinPickerModal() {
    const { rs, codex } = ensureMerchantState();
    if (pickerClassFilter === 'all' && rs && rs.classId) pickerClassFilter = rs.classId;
    renderSkinPickerContent(codex);
    $('modal-picker').classList.remove('hidden');
  }

  function renderSkinPickerContent(codex) {
    $('picker-title').textContent = '自选圣衣皮肤（全 60 款）';
    $('picker-sub').textContent = '可筛选任意职业并自选 1 款永久解锁（含特级、史诗、神话）。';
    const body = $('picker-body');
    body.innerHTML = '';

    const tabs = document.createElement('div');
    tabs.className = 'skin-filter-tabs';
    const opts = [{ id: 'all', label: '全部职业' }].concat(CLASS_ORDER.map((cid) => ({ id: cid, label: CLASSES[cid].name })));
    opts.forEach((o) => {
      const b = document.createElement('button');
      b.className = 'btn btn-sm ' + (pickerClassFilter === o.id ? 'btn-gold' : 'btn-outline');
      b.textContent = o.label;
      b.onclick = () => { pickerClassFilter = o.id; renderSkinPickerContent(codex); };
      tabs.appendChild(b);
    });
    body.appendChild(tabs);

    const grid = document.createElement('div');
    grid.className = 'skin-card-grid';
    const list = SKINS.filter((s) => pickerClassFilter === 'all' || s.classId === pickerClassFilter);
    list.forEach((sk) => {
      const tInfo = SKIN_TIERS[sk.tier];
      const unlocked = codex.skins.includes(sk.id);
      const card = document.createElement('div');
      card.className = 'skin-card';
      card.style.borderColor = tInfo.border;
      card.innerHTML = `
        <canvas class="skin-preview-canvas" width="96" height="96"></canvas>
        <div class="sk-tier" style="color:${tInfo.color}">${sk.roleLabel} · ${tInfo.name}</div>
        <div class="sk-name">${sk.name}</div>
        ${sk.mythicPerk ? `<div class="sk-perk">${sk.mythicPerk.label}</div>` : `<div class="sk-perk muted">${tInfo.desc.slice(0, 16)}</div>`}
        <button class="btn btn-sm ${unlocked ? 'btn-muted' : 'btn-gold'}" style="width:100%" ${unlocked ? 'disabled' : ''}>${unlocked ? '已永久拥有' : '选择解锁'}</button>
      `;
      Renderer.renderPreview(card.querySelector('canvas'), {
        color: sk.palette.mid, accent: sk.palette.accent, eyeColor: sk.palette.eyeColor,
        helmet: sk.helmet, weapon: sk.weapon, tier: Math.min(5, sk.rank), skin: sk, skinOverride: true, t: 0.5,
      });
      card.querySelector('button').onclick = () => {
        if (unlocked) return;
        PlayerStats.unlockSkin(codex, sk.id);
        codex.activeSkin[sk.classId] = sk.id;
        Audio.ascend();
        syncPlayerAndUi();
        $('modal-picker').classList.add('hidden');
        setMerchantResult(`永久解锁并穿戴圣衣：【${sk.roleLabel} · ${sk.name}】！`, tInfo.color);
      };
      grid.appendChild(card);
    });
    body.appendChild(grid);
  }

  // ---- 通用弹窗：超神器现世揭晓 ----
  function openSuperRevealModal(sup) {
    $('picker-title').textContent = '唯一超神器 · 现世';
    $('picker-sub').textContent = '整个存档仅能拥有此 1 件超神器，已永久刻入圣殿图鉴并默认携入远征。';
    const body = $('picker-body');
    body.innerHTML = `
      <div class="super-reveal-box" style="border-color:${sup.color}">
        <div class="sr-slot" style="color:${sup.color}">槽位：${sup.slotName} · ${sup.tag}</div>
        <h3 class="sr-name">${sup.name}</h3>
        <p class="sr-desc">${sup.desc}</p>
        <div class="sr-stats">${PlayerStats.formatStatBrief(sup.stats)}</div>
        <div class="sr-skills">
          ${(sup.skills || []).map((s) => `
            <div class="sr-sk-row">
              <span class="sr-sk-kind ${s.type === 'active' ? 'is-act' : ''}">${s.type === 'active' ? '主动' : '被动'}</span>
              <div><b>${s.name}</b>：${s.desc}</div>
            </div>
          `).join('')}
        </div>
        <button id="btn-sr-ok" class="btn btn-gold" style="margin-top:14px">收下唯一圣物</button>
      </div>
    `;
    $('btn-sr-ok').onclick = () => $('modal-picker').classList.add('hidden');
    $('modal-picker').classList.remove('hidden');
  }

  // ---- 定制皮肤：5 题 × 3 选 1 仪式弹窗 ----
  function openCustomSkinModal(defaultClassId) {
    quizClassId = defaultClassId || 'heavy';
    quizAnswers = {};
    CUSTOM_SKIN_QUIZ.forEach((q) => { quizAnswers[q.id] = q.options[0].id; });
    renderCustomSkinQuiz();
    $('modal-custom-skin').classList.remove('hidden');
  }

  function renderCustomSkinQuiz() {
    const previewSkin = buildCustomSkinFromAnswers(quizClassId, quizAnswers);
    const canvas = $('custom-skin-canvas');
    if (canvas) {
      Renderer.renderPreview(canvas, {
        color: previewSkin.palette.mid, accent: previewSkin.palette.accent, eyeColor: previewSkin.palette.eyeColor,
        helmet: previewSkin.helmet, weapon: previewSkin.weapon, tier: 5, skin: previewSkin, skinOverride: true, t: 0.7,
      });
    }
    const nameEl = $('custom-skin-preview-name');
    if (nameEl) nameEl.textContent = previewSkin.name;

    const clsSel = $('custom-skin-class-select');
    if (clsSel) {
      clsSel.innerHTML = CLASS_ORDER.map((cid) => `<option value="${cid}" ${cid === quizClassId ? 'selected' : ''}>${CLASSES[cid].name}</option>`).join('');
      clsSel.onchange = () => { quizClassId = clsSel.value; renderCustomSkinQuiz(); };
    }

    const qWrap = $('custom-skin-questions');
    if (!qWrap) return;
    qWrap.innerHTML = '';
    CUSTOM_SKIN_QUIZ.forEach((q) => {
      const block = document.createElement('div');
      block.className = 'csq-block';
      block.innerHTML = `<div class="csq-title">${q.title}</div><div class="csq-sub">${q.subtitle}</div><div class="csq-opts"></div>`;
      const row = block.querySelector('.csq-opts');
      q.options.forEach((opt) => {
        const b = document.createElement('button');
        const active = quizAnswers[q.id] === opt.id;
        b.className = 'csq-opt-btn' + (active ? ' is-active' : '');
        b.innerHTML = `<b>${opt.name}</b><span>${opt.desc}</span>`;
        b.onclick = () => {
          Audio.click();
          quizAnswers[q.id] = opt.id;
          renderCustomSkinQuiz();
        };
        row.appendChild(b);
      });
      qWrap.appendChild(block);
    });
  }

  function confirmCustomSkin() {
    const { codex } = ensureMerchantState();
    const finalSkin = buildCustomSkinFromAnswers(quizClassId, quizAnswers);
    PlayerStats.addCustomSkin(codex, finalSkin);
    Audio.ascend();
    syncPlayerAndUi();
    $('modal-custom-skin').classList.add('hidden');
    setMerchantResult(`专属定制圣衣【${finalSkin.name}】已刻入永久图鉴并穿戴！`, '#ffa8dc');
  }

  // ---- 暗黑神炉第 4 页签：「圣衣铸造台」（普通/中级/高级直购 + 余烬盲匣） ----
  function renderFurnaceSkinsTab(container) {
    if (!container) return;
    const { rs, codex } = ensureMerchantState();
    if (!skinShopFilter) skinShopFilter = (rs && rs.classId) || 'heavy';
    const clsSkins = getSkinsForClass(skinShopFilter, codex);
    const shopTiers = clsSkins.filter((s) => s.source === 'furnace');
    const allShopOwned = shopTiers.length > 0 && shopTiers.every((s) => codex.skins.includes(s.id));

    container.innerHTML = '';

    // 顶部控制条：10 职业暗黑黄铜徽章切换排（彻底告别丑陋系统原生白底下拉框） + 操作按钮栏
    const classBar = document.createElement('div');
    classBar.className = 'furnace-class-pills';
    CLASS_ORDER.forEach((cid) => {
      const btn = document.createElement('button');
      const active = cid === skinShopFilter;
      btn.type = 'button';
      btn.className = 'furnace-class-pill' + (active ? ' is-active' : '');
      btn.textContent = CLASSES[cid].name;
      btn.onclick = () => {
        if (skinShopFilter === cid) return;
        Audio.click();
        skinShopFilter = cid;
        renderFurnaceSkinsTab(container);
      };
      classBar.appendChild(btn);
    });
    container.appendChild(classBar);

    const topBar = document.createElement('div');
    topBar.className = 'furnace-skin-toolbar';

    const toggleBtn = document.createElement('button');
    toggleBtn.className = 'btn btn-sm ' + (codex.skinOverride !== false ? 'btn-gold' : 'btn-outline');
    toggleBtn.textContent = codex.skinOverride !== false ? '当前：圣衣完全覆盖装备' : '当前：显示装备原貌';
    toggleBtn.onclick = () => {
      codex.skinOverride = codex.skinOverride === false;
      Audio.click();
      syncPlayerAndUi();
      renderFurnaceSkinsTab(container);
    };

    const goMerc = document.createElement('button');
    goMerc.className = 'btn btn-sm btn-outline';
    goMerc.textContent = '前往位面秘商获取特级/史诗/神话';
    goMerc.onclick = () => {
      $('modal-shop').classList.add('hidden');
      openMerchantModal('wheel');
    };

    topBar.appendChild(toggleBtn);
    topBar.appendChild(goMerc);
    container.appendChild(topBar);

    const statusMsg = document.createElement('div');
    statusMsg.id = 'furnace-skin-msg';
    statusMsg.className = 'forge-result-box';
    container.appendChild(statusMsg);

    // 若本职业普通/中级/高级已买齐，展示「余烬盲匣」
    if (allShopOwned) {
      const box = document.createElement('div');
      box.className = 'ember-box-card';
      const afford = rs && rs.gold >= SKIN_EMBER_BOX_COST;
      box.innerHTML = `
        <div>
          <div class="mbc-kicker">本职业常规圣衣已购齐</div>
          <div class="mbc-name">余烬盲匣</div>
          <div class="mbc-desc">消耗 ${SKIN_EMBER_BOX_COST} 金币开启，随机开出星魂粉尘、高阶药水或高阶圣装。</div>
        </div>
        <button id="btn-ember-box" class="btn ${afford ? 'btn-gold' : 'btn-muted'}" ${afford ? '' : 'disabled'}>开启余烬盲匣（金币 ${SKIN_EMBER_BOX_COST}）</button>
      `;
      box.querySelector('#btn-ember-box').onclick = () => {
        if (!rs || rs.gold < SKIN_EMBER_BOX_COST) return;
        rs.gold -= SKIN_EMBER_BOX_COST;
        const r = Math.random();
        let text = '';
        if (r < 0.4) {
          const dust = 450 + Math.floor(Math.random() * 450);
          rs.dust = (rs.dust || 0) + dust;
          text = `余烬盲匣开出：${dust} 星魂粉尘。`;
        } else if (r < 0.75) {
          const ch = PlayerStats.stageIndexToCoords(rs.currentStage || 0).chapterIdx;
          const gear = Loot.rollBaseItem(ch, true, rs);
          rs.bag.unshift(gear);
          text = `余烬盲匣开出：【${RARITIES[gear.rarity].name}】${gear.name}。`;
        } else {
          rs.potions.fury = (rs.potions.fury || 0) + 1;
          rs.potions.haste = (rs.potions.haste || 0) + 1;
          text = '余烬盲匣开出：狂战药剂 +1、迅捷沙漏 +1。';
        }
        Audio.loot();
        syncPlayerAndUi();
        $('shop-gold').textContent = `金币 ${rs.gold}`;
        $('shop-dust').textContent = `星尘 ${rs.dust || 0}`;
        const msgEl = $('furnace-skin-msg');
        if (msgEl) msgEl.textContent = text;
        renderFurnaceSkinsTab(container);
        const msgEl2 = $('furnace-skin-msg');
        if (msgEl2) msgEl2.textContent = text;
      };
      container.appendChild(box);
    }

    // 6 档 + 定制皮肤展示网格
    const grid = document.createElement('div');
    grid.className = 'skin-card-grid';
    clsSkins.forEach((sk) => {
      const tInfo = SKIN_TIERS[sk.tier] || SKIN_TIERS.epic;
      const owned = codex.skins.includes(sk.id);
      const equipped = codex.activeSkin[sk.classId] === sk.id;
      const canBuy = !owned && sk.source === 'furnace' && rs && rs.gold >= sk.shopCost;
      const card = document.createElement('div');
      card.className = 'skin-card tier-' + sk.tier + (equipped ? ' is-equipped' : '');
      card.style.borderColor = equipped ? '#fff2cc' : tInfo.border;
      card.style.setProperty('--sk-glow', sk.palette.eyeColor || tInfo.color);

      let btnLabel = '';
      let btnCls = 'btn-outline';
      let disabled = false;
      if (equipped) {
        btnLabel = '当前穿戴中';
        btnCls = 'btn-muted';
        disabled = true;
      } else if (owned) {
        btnLabel = '立即穿戴';
        btnCls = 'btn-gold';
      } else if (sk.source === 'furnace') {
        btnLabel = `金币 ${sk.shopCost} 购买`;
        btnCls = canBuy ? 'btn-gold' : 'btn-muted';
        disabled = !canBuy;
      } else {
        btnLabel = '位面秘商获取';
        btnCls = 'btn-muted';
        disabled = true;
      }

      card.innerHTML = `
        <div class="skin-stage-wrap">
          <canvas class="skin-preview-canvas" width="132" height="132"></canvas>
          <span class="sk-rank-badge" style="color:${tInfo.color};border-color:${tInfo.border}">${sk.isCustom ? '定制' : tInfo.name}</span>
        </div>
        <div class="sk-name">${sk.name}</div>
        <div class="sk-perk ${sk.mythicPerk ? '' : 'muted'}">${sk.mythicPerk ? sk.mythicPerk.label : tInfo.desc}</div>
        <button class="btn btn-sm ${btnCls}" style="width:100%" ${disabled ? 'disabled' : ''}>${btnLabel}</button>
      `;
      const cvs = card.querySelector('canvas');
      cvs._skinData = sk;
      Renderer.renderPreview(cvs, {
        color: sk.palette.mid, accent: sk.palette.accent, eyeColor: sk.palette.eyeColor,
        helmet: sk.helmet, weapon: sk.weapon, tier: Math.min(5, sk.rank), skin: sk, skinOverride: true, t: 0.6,
      });
      card.querySelector('button').onclick = () => {
        if (equipped) return;
        if (owned) {
          codex.activeSkin[sk.classId] = sk.id;
          codex.skinOverride = true;
          Audio.click();
          syncPlayerAndUi();
          renderFurnaceSkinsTab(container);
        } else if (canBuy) {
          rs.gold -= sk.shopCost;
          PlayerStats.unlockSkin(codex, sk.id);
          codex.activeSkin[sk.classId] = sk.id;
          codex.skinOverride = true;
          Audio.coin();
          syncPlayerAndUi();
          $('shop-gold').textContent = `金币 ${rs.gold}`;
          renderFurnaceSkinsTab(container);
          const msgEl = $('furnace-skin-msg');
          if (msgEl) msgEl.textContent = `已购入并穿戴圣衣：【${sk.name}】。`;
        }
      };
      grid.appendChild(card);
    });
    container.appendChild(grid);
    ensureSkinPreviewLoop();
  }

  let skinPreviewRaf = null;
  let skinPreviewLast = 0;
  function ensureSkinPreviewLoop() {
    if (skinPreviewRaf) return;
    function tick(now) {
      const shopOpen = $('modal-shop') && !$('modal-shop').classList.contains('hidden');
      const pickerOpen = $('modal-picker') && !$('modal-picker').classList.contains('hidden');
      const customOpen = $('modal-custom-skin') && !$('modal-custom-skin').classList.contains('hidden');
      if (!shopOpen && !pickerOpen && !customOpen) {
        skinPreviewRaf = null;
        return;
      }
      skinPreviewRaf = requestAnimationFrame(tick);
      if (now - skinPreviewLast < 42) return; // ~24fps 活体动态预览，流畅不卡！
      skinPreviewLast = now;
      const t = now * 0.0014;
      document.querySelectorAll('canvas.skin-preview-canvas').forEach((cvs, i) => {
        const sk = cvs._skinData;
        if (!sk) return;
        Renderer.renderPreview(cvs, {
          color: sk.palette.mid, accent: sk.palette.accent, eyeColor: sk.palette.eyeColor,
          helmet: sk.helmet, weapon: sk.weapon, tier: Math.min(5, sk.rank), skin: sk, skinOverride: true, t: t + i * 0.4,
        });
      });
    }
    skinPreviewRaf = requestAnimationFrame(tick);
  }

  function renderMerchantBountyPane() {
    const { rs } = ensureMerchantState();
    const grid = $('merchant-bounty-grid');
    const badge = $('merchant-coupon-badge');
    const refBtn = $('btn-bounty-refresh');
    if (badge) badge.textContent = `秘商折扣券 ×${rs ? (rs.merchantCoupons || 0) : 0}（奖盘单次 8 折）`;
    if (refBtn) {
      const refCost = 600 + (rs ? (rs.bountyRefreshCount || 0) * 300 : 0);
      refBtn.disabled = !rs || rs.gold < refCost;
      refBtn.textContent = rs ? `刷新悬赏榜（${refCost} 金）` : '需先出征';
    }
    if (!grid) return;
    if (!rs) {
      grid.innerHTML = '<div class="merchant-result-box">请先踏入征途，乌鸦执秤者才会摊开悬赏令。</div>';
      return;
    }
    const inv = Array.isArray(rs.bag) ? rs.bag : [];
    grid.innerHTML = '';
    rs.merchantBounties.forEach((b) => {
      const rInfo = RARITIES[b.rarity] || { name: b.rarity, color: '#e8c776' };
      const matchIdx = inv.findIndex((it) => it && it.name === b.targetName);
      const hasItem = matchIdx >= 0;
      const card = document.createElement('div');
      card.className = 'bounty-card'
        + (b.completed ? ' is-done' : b.accepted && hasItem ? ' is-ready' : b.accepted ? ' is-accepted' : '');
      const iconHtml = window.Hakimi.ItemIcons
        ? window.Hakimi.ItemIcons.renderImgHtml({ name: b.targetName, slot: b.slot, rarity: b.rarity }, 'item-art-icon', 40)
        : '';
      let btnText = '揭榜接取';
      let btnCls = 'btn-gold';
      let disabled = false;
      if (b.completed) {
        btnText = '已兑奖完成';
        btnCls = 'btn-muted';
        disabled = true;
      } else if (b.accepted && hasItem) {
        btnText = '提交装备换奖';
        btnCls = 'btn-gold';
      } else if (b.accepted) {
        btnText = '追寻中（爆率降低）';
        btnCls = 'btn-muted';
        disabled = true;
      }
      card.innerHTML = `
        <div class="bounty-card-head">
          <div class="bounty-icon-box">${iconHtml}</div>
          <div>
            <div class="bounty-title" style="color:${rInfo.color}">${b.targetName}</div>
            <div class="bounty-meta">${rInfo.name} · ${b.accepted ? (b.completed ? '已结案' : '已揭榜 · 掉落 -65%') : '待揭榜'}</div>
          </div>
        </div>
        <div class="bounty-rewards">悬赏：金币 +${b.rewardGold} ｜ 粉尘 +${b.rewardDust} ｜ 折扣券 ×${b.rewardCoupon}</div>
        <button class="btn btn-sm ${btnCls}" style="width:100%" ${disabled ? 'disabled' : ''}>${btnText}</button>
      `;
      card.querySelector('button').onclick = () => {
        if (b.completed) return;
        const msgEl = $('merchant-bounty-msg');
        if (!b.accepted) {
          b.accepted = true;
          Audio.click();
          if (msgEl) msgEl.textContent = `已揭榜【${b.targetName}】！从此它在裂隙中的掉落变得更加稀有。`;
          syncPlayerAndUi();
          renderMerchantBountyPane();
        } else if (hasItem) {
          const idxNow = rs.bag.findIndex((it) => it && it.name === b.targetName);
          if (idxNow < 0) return;
          rs.bag.splice(idxNow, 1);
          rs.gold += b.rewardGold;
          rs.dust = (rs.dust || 0) + b.rewardDust;
          rs.merchantCoupons = (rs.merchantCoupons || 0) + b.rewardCoupon;
          b.completed = true;
          Audio.coin();
          if (msgEl) msgEl.textContent = `提交【${b.targetName}】成功！获得金币 +${b.rewardGold}、星尘 +${b.rewardDust}、折扣券 ×${b.rewardCoupon}。`;
          syncPlayerAndUi();
          if ($('merchant-gold')) $('merchant-gold').textContent = `金币 ${rs.gold}`;
          if ($('merchant-dust')) $('merchant-dust').textContent = `星尘 ${rs.dust}`;
          renderMerchantBountyPane();
        }
      };
      grid.appendChild(card);
    });
  }

  function refreshMerchantBounties() {
    const { rs } = ensureMerchantState();
    if (!rs) return;
    const cost = 600 + (rs.bountyRefreshCount || 0) * 300;
    if (rs.gold < cost) return;
    rs.gold -= cost;
    rs.bountyRefreshCount = (rs.bountyRefreshCount || 0) + 1;
    rs.merchantBounties = rollMerchantBounties();
    Audio.coin();
    const msgEl = $('merchant-bounty-msg');
    if (msgEl) msgEl.textContent = '乌鸦抖了抖披风，换上了一批新的悬赏令。';
    syncPlayerAndUi();
    if ($('merchant-gold')) $('merchant-gold').textContent = `金币 ${rs.gold}`;
    renderMerchantBountyPane();
  }

  function bindEvents() {
    const tW = $('tab-merchant-wheel');
    const tB = $('tab-merchant-bag');
    const tBn = $('tab-merchant-bounty');
    if (tW) tW.addEventListener('click', () => { Audio.click(); merchantTab = 'wheel'; renderMerchantModal(); });
    if (tB) tB.addEventListener('click', () => { Audio.click(); merchantTab = 'bag'; renderMerchantModal(); });
    if (tBn) tBn.addEventListener('click', () => { Audio.click(); merchantTab = 'bounty'; renderMerchantModal(); });
    const spinBtn = $('btn-wheel-spin');
    if (spinBtn) spinBtn.addEventListener('click', () => spinWheel(false));
    const wheelCvs = $('merchant-wheel-canvas');
    if (wheelCvs) {
      wheelCvs.style.cursor = 'pointer';
      wheelCvs.addEventListener('click', () => {
        if (!spinning) spinWheel(false);
      });
    }
    const buyShards = (cost, gain) => {
      const { rs, codex } = ensureMerchantState();
      if (!rs || rs.gold < cost) return;
      const chIdx = PlayerStats.stageIndexToCoords(rs.currentStage || 0).chapterIdx;
      if (!rs.shardBoughtByCh || typeof rs.shardBoughtByCh !== 'object') rs.shardBoughtByCh = {};
      const used = rs.shardBoughtByCh[chIdx] || 0;
      if (used + gain > 10) return;
      rs.gold -= cost;
      rs.shardBoughtByCh[chIdx] = used + gain;
      codex.starShards = (codex.starShards || 0) + gain;
      Audio.coin();
      const msgEl = $('merchant-bag-msg');
      if (msgEl) msgEl.textContent = `星盘共鸣！消耗 ${cost} 金币，永久获得 ★ 星辰碎片 +${gain}（当前总计 ${codex.starShards}，本章还可兑 ${10 - rs.shardBoughtByCh[chIdx]} 片）。`;
      syncPlayerAndUi();
      if ($('merchant-gold')) $('merchant-gold').textContent = `金币 ${rs.gold}`;
      renderMerchantBagPane();
    };
    const sh1 = $('btn-buy-shard-1');
    const sh5 = $('btn-buy-shard-5');
    if (sh1) sh1.addEventListener('click', () => buyShards(2000, 1));
    if (sh5) sh5.addEventListener('click', () => buyShards(8000, 5));
    const refBtn = $('btn-merchant-refresh');
    if (refBtn) refBtn.addEventListener('click', refreshMerchantBag);
    const refBnBtn = $('btn-bounty-refresh');
    if (refBnBtn) refBnBtn.addEventListener('click', refreshMerchantBounties);
    const csOk = $('btn-custom-skin-confirm');
    if (csOk) csOk.addEventListener('click', confirmCustomSkin);
  }

  return {
    openMerchantModal,
    renderMerchantModal,
    renderFurnaceSkinsTab,
    openCustomSkinModal,
    openArtifactPickerModal,
    openSkinPickerModal,
    bindEvents,
  };
};
