// 哈基米骑士 2.0 - 主控协调层（核心数值/存档已拆至 js/player_stats.js，大型弹窗已拆至 js/ui_modals.js）
window.Hakimi = window.Hakimi || {};

window.Hakimi.App = (function () {
  const {
    CLASSES, CLASS_ORDER, CHAPTERS, CHAPTER_LORE, BOSS_QUOTES, RARITIES, EQUIP_SLOTS, POTIONS,
    Loot, Audio, Renderer, Battle, ItemIcons, Events, PlayerStats,
    getEvolutionChoices, xpForNextLevel, SKILL_UNLOCK_LEVELS,
  } = window.Hakimi;
  const {
    loadCodex, loadRun, clearRun, stageIndexToCoords, formatStatBrief, formatStatDeltaHtml,
    canSpendAnySkillPoint, decodeSaveCode,
  } = PlayerStats;

  let runState = null;
  let currentBattle = null;
  let codex = loadCodex();
  let titleAnimId = null;
  let selectAnimId = null;
  let selectedClassId = 'heavy';
  let touchInspectMode = false;

  // 全通关统一解封规则：开局仅可使用旧日六锋（6 初始职业，一周目纯净 0 异变）；
  // 通关第 5 章（5-8 暗影皇）后统一解封 4 大隐藏职业（需从 1-1 重新开始培养）+ 隐藏第六章 + 多周目每关日蚀异变！
  function getBestStageReached() {
    const saved = loadRun();
    return Math.max(
      codex.maxStageReached || 0,
      runState ? runState.maxUnlockedStage || 0 : 0,
      saved ? saved.maxUnlockedStage || 0 : 0,
      (codex.wins || 0) > 0 ? 40 : 0
    );
  }
  function isClassUnlocked(cid) {
    if (codex.devUnlockAll) return true;
    const lockMeta = window.Hakimi.Story && window.Hakimi.Story.LOCKED_CLASS_LORE && window.Hakimi.Story.LOCKED_CLASS_LORE[cid];
    if (!lockMeta) return true;
    return (codex.wins || 0) >= 1;
  }
  function isSanctumUnlocked() {
    return !!codex.devUnlockAll || (codex.wins || 0) >= 1;
  }
  function isEndlessUnlocked() {
    return !!codex.devUnlockAll || (codex.trueWins || 0) >= 1 || (codex.maxStageReached || 0) >= 44 || (codex.bestEndlessFloor || 0) >= 1;
  }
  function canRunEnterEndless(rs) {
    const target = rs || runState;
    return !!(target && CLASSES[target.classId] && (codex.devUnlockAll || target.completed || (target.maxUnlockedStage || 0) >= 44 || (target.endlessFloor || 0) > 0));
  }
  function getActiveEndlessFloorLabel(rs) {
    if (!rs || !(rs.endlessFloor > 0)) return 0;
    return rs.endlessFloorCleared ? rs.endlessFloor + 1 : rs.endlessFloor;
  }
  // 周目数：0 = 一周目（纯净无异变），1 = 二周目（每关 1 异变），2+ = 三周目+（每关 2 异变叠加）
  function getCycleCount() {
    const w = codex.wins || 0;
    if (w > 0) return w;
    return codex.devUnlockAll ? 1 : 0;
  }
  function getNextStageNum(stageNum) {
    return Math.min(43, stageNum + 1);
  }

  const $ = (id) => document.getElementById(id);

  function showTooltip(title, meta, desc) {
    if (currentBattle && currentBattle.state.phase !== 'player') {
      hideTooltip();
      return;
    }
    const tt = $('rpg-tooltip');
    if (!tt) return;
    $('tt-title').textContent = title;
    $('tt-meta').textContent = meta || '';
    $('tt-desc').textContent = desc || '';
    tt.classList.remove('hidden');
  }

  function hideTooltip() {
    const tt = $('rpg-tooltip');
    if (tt) tt.classList.add('hidden');
  }

  const SVG_SND_ON = '<svg class="svg-ico" viewBox="0 0 24 24"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
  const SVG_SND_OFF = '<svg class="svg-ico" viewBox="0 0 24 24"><path d="M11 5L6 9H3v6h3l5 4z"/><path d="M16 9l5 6M21 9l-5 6"/></svg>';
  const SVG_BGM_ON = '<svg class="svg-ico" viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/></svg>';
  const SVG_BGM_OFF = '<svg class="svg-ico" viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><path d="M4 4l16 16"/></svg>';

  function syncAudioButtons() {
    const m = Audio.isMuted();
    const bgm = Audio.isBgmOn();
    ['btn-mute', 'btn-mute-home', 'btn-mute-title'].forEach((id) => {
      const el = $(id);
      if (el) {
        if (id === 'btn-mute-title') {
          el.textContent = m ? '✕' : '◈';
          el.title = m ? '已静音（点击开启音效）' : '音效已开启';
        } else {
          el.innerHTML = `${m ? SVG_SND_OFF : SVG_SND_ON}<span>${m ? '静音' : '音效'}</span>`;
        }
        el.classList.toggle('off', m);
      }
    });
    ['btn-bgm', 'btn-bgm-home', 'btn-bgm-title'].forEach((id) => {
      const el = $(id);
      if (el) {
        if (id === 'btn-bgm-title') {
          el.textContent = bgm ? '♪' : '♪';
          el.title = bgm ? '音乐已开启' : '音乐已关闭';
        } else {
          el.innerHTML = `${bgm ? SVG_BGM_ON : SVG_BGM_OFF}<span>${bgm ? '音乐' : '关乐'}</span>`;
        }
        el.classList.toggle('off', !bgm);
      }
    });
  }


  function saveCodex() {
    PlayerStats.saveCodex(codex);
  }
  function saveRun() {
    PlayerStats.saveRun(runState);
  }

  function showScreen(name) {
    hideTooltip();
    const titleEl = $('screen-title');
    if (titleEl) titleEl.classList.toggle('hidden', name !== 'title');
    $('screen-select').classList.toggle('hidden', name !== 'select');
    $('screen-battle').classList.toggle('hidden', name !== 'battle');

    if (name !== 'title' && titleAnimId) {
      cancelAnimationFrame(titleAnimId);
      titleAnimId = null;
    }
    if (name !== 'select' && selectAnimId) {
      cancelAnimationFrame(selectAnimId);
      selectAnimId = null;
    }
    if (name === 'title' || name === 'select') {
      if (currentBattle) {
        currentBattle.destroy();
        currentBattle = null;
      }
    }

    if (name === 'title') {
      renderTitleScreen();
    } else if (name === 'select') {
      renderClassSelect();
    }
  }

  // ---- 殿堂级暗黑哥特标题封面页（Title Screen） ----
  function renderTitleScreen() {
    Audio.setScene('menu', 'swarm');
    syncAudioButtons();

    const saved = loadRun();
    const contBtn = $('btn-title-continue');
    const contSub = $('title-continue-sub');
    if (contBtn) {
      if (saved && CLASSES[saved.classId]) {
        const c = stageIndexToCoords(saved.currentStage);
        contBtn.classList.remove('hidden');
        if (contSub) {
          const activeEndless = getActiveEndlessFloorLabel(saved);
          contSub.textContent = activeEndless > 0
            ? `${saved.currentTitle} 神域第 ${activeEndless} 层`
            : `${saved.currentTitle} 第${c.chapterIdx + 1}章 ${c.chapterIdx + 1}-${c.groupIdx * 4 + c.stageIdx + 1}`;
        }
      } else {
        contBtn.classList.add('hidden');
      }
    }
    const endlessTitleBtn = $('btn-title-endless');
    const endlessTitleSub = $('title-endless-sub');
    if (endlessTitleBtn) {
      const ready = canRunEnterEndless(saved);
      const unlocked = ready || isEndlessUnlocked();
      if (unlocked) {
        endlessTitleBtn.classList.remove('hidden');
        endlessTitleBtn.classList.toggle('is-locked-hint', !ready);
        const best = codex.bestEndlessFloor || 0;
        if (endlessTitleSub) {
          if (ready) {
            const activeF = getActiveEndlessFloorLabel(saved);
            const recTxt = best > 0 ? `（最高第 ${best} 层）` : '';
            endlessTitleSub.textContent = activeF > 0
              ? `${saved.currentTitle} 续战第 ${activeF} 层${recTxt}`
              : `${saved.currentTitle} 直达第 1 层${recTxt}`;
          } else {
            endlessTitleSub.textContent = best > 0
              ? `最高第 ${best} 层（当前骑士通关第 44 关后开启）`
              : '当前骑士通关第 44 关后开启';
          }
        }
      } else {
        endlessTitleBtn.classList.add('hidden');
      }
    }

    if (titleAnimId) cancelAnimationFrame(titleAnimId);
    let tt = 0;
    let lastTitleFrame = 0;
    const bgCanvas = $('title-bg-canvas');
    if (!bgCanvas) return;
    const bgCtx = bgCanvas.getContext('2d');

    function animTitle(now) {
      titleAnimId = requestAnimationFrame(animTitle);
      if (document.hidden) return;
      if (now && now - lastTitleFrame < 33) return; // v29.1 节流至 ~30fps，显著降低首屏 CPU/GPU 占用
      lastTitleFrame = now || 0;
      tt += 0.032;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const bw = Math.max(320, window.innerWidth);
      const bh = Math.max(420, window.innerHeight);
      if (bgCanvas.width !== Math.round(bw * dpr) || bgCanvas.height !== Math.round(bh * dpr)) {
        bgCanvas.width = Math.round(bw * dpr);
        bgCanvas.height = Math.round(bh * dpr);
      }
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      window.Hakimi.BgRenderer.render(bgCtx, bw, bh, 'title', tt, 0);
    }
    titleAnimId = requestAnimationFrame(animTitle);
  }

  // ---- 3A 全屏角色选择祭坛 ----
  function renderClassSelect() {
    Audio.setScene('menu');
    syncAudioButtons();

    const saved = loadRun();
    const resumeBtn = $('btn-resume');
    if (saved && CLASSES[saved.classId]) {
      const c = stageIndexToCoords(saved.currentStage);
      const activeEndless = getActiveEndlessFloorLabel(saved);
      resumeBtn.classList.remove('hidden');
      resumeBtn.textContent = activeEndless > 0
        ? `▶ 继续：${saved.currentTitle}（神域第 ${activeEndless} 层）`
        : `▶ 继续：${saved.currentTitle} (${c.chapterIdx + 1}-${c.groupIdx * 4 + c.stageIdx + 1})`;
    } else {
      resumeBtn.classList.add('hidden');
    }

    // 底部 6 骑士锻铁徽章坞
    const dock = $('class-dock');
    dock.innerHTML = '';
    const dockCanvases = [];

    function paintDockPortraits() {
      dockCanvases.forEach((d, idx) => {
        Renderer.renderHeroPortrait(d.canvas, d.cls.id, {
          t: 0.4 + idx * 0.6,
          rimColor: d.cls.id === selectedClassId ? '#ffd166' : d.cls.eyeColor,
          fallback: {
            color: d.cls.color, accent: d.cls.accent, eyeColor: d.cls.eyeColor,
            helmet: d.cls.helmet, weapon: d.cls.weapon, t: 0.4 + idx * 0.6, tier: 1,
          },
        });
      });
    }

    CLASS_ORDER.forEach((cid) => {
      const cls = CLASSES[cid];
      const unlocked = isClassUnlocked(cid);
      const btn = document.createElement('button');
      btn.className = 'dock-medallion' + (cid === selectedClassId ? ' selected' : '') + (unlocked ? '' : ' is-locked');
      btn.dataset.cid = cid;
      btn.innerHTML = `${unlocked ? '' : '<i class="dock-lock-seal">🔒</i>'}<canvas width="64" height="64"></canvas><span>${cls.name}</span>`;
      btn.addEventListener('click', () => {
        selectedClassId = cid;
        Audio.click();
        dock.querySelectorAll('.dock-medallion').forEach((b) => b.classList.toggle('selected', b.dataset.cid === cid));
        updateSelectDossier(cid);
        paintDockPortraits();
      });
      dock.appendChild(btn);
      dockCanvases.push({ canvas: btn.querySelector('canvas'), cls });
    });
    paintDockPortraits();

    const tagEl = document.querySelector('.select-topbar .game-tagline');
    if (tagEl) {
      const cyc = getCycleCount();
      tagEl.textContent =
        cyc >= 2
          ? `第 ${cyc + 1} 周目 · 双重日蚀异变与隐藏第六章`
          : cyc === 1
          ? '二周目 · 隐藏职业与第六章已解封'
          : '择一星核骑士，步入日蚀圣殿';
    }

    updateSelectDossier(selectedClassId);

    // v29.1 实时动态祭坛背景 + 大主角展示（节流至 ~24fps，底部 10 徽章仅切换时重绘，GPU 负载骤降 85%！）
    if (selectAnimId) cancelAnimationFrame(selectAnimId);
    let st = 0;
    let lastSelectFrame = 0;
    const bgCanvas = $('select-bg-canvas');
    const heroCanvas = $('hero-showcase-canvas');
    const bgCtx = bgCanvas.getContext('2d');

    function anim(now) {
      selectAnimId = requestAnimationFrame(anim);
      if (document.hidden) return;
      if (now && now - lastSelectFrame < 42) return;
      lastSelectFrame = now || 0;
      st += 0.042;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const bw = Math.max(320, window.innerWidth);
      const bh = Math.max(420, window.innerHeight);
      if (bgCanvas.width !== Math.round(bw * dpr) || bgCanvas.height !== Math.round(bh * dpr)) {
        bgCanvas.width = Math.round(bw * dpr);
        bgCanvas.height = Math.round(bh * dpr);
      }
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      window.Hakimi.BgRenderer.render(bgCtx, bw, bh, 'altar', st, 0);

      const curCls = CLASSES[selectedClassId];
      Renderer.renderHeroPortrait(heroCanvas, selectedClassId, {
        t: st,
        rimColor: curCls.eyeColor,
        large: true,
        circle: false,
        fallback: {
          color: curCls.color, accent: curCls.accent, eyeColor: curCls.eyeColor,
          helmet: curCls.helmet, weapon: curCls.weapon, t: st, tier: 1,
        },
      });
    }
    selectAnimId = requestAnimationFrame(anim);
  }

  function highlightSkillNumbers(text) {
    return String(text || '').replace(/(\+?\d+(?:\.\d+)?%?(?:\s*回合|\s*层)?|【[^】]+】)/g, '<span class="hl-num">$1</span>');
  }

  function updateSelectDossier(cid) {
    const cls = CLASSES[cid];
    const unlocked = isClassUnlocked(cid);
    const lockMeta = window.Hakimi.Story && window.Hakimi.Story.LOCKED_CLASS_LORE && window.Hakimi.Story.LOCKED_CLASS_LORE[cid];
    $('showcase-caption').textContent = unlocked ? `${cls.name} · ${cls.role}` : `禁忌血脉 · ${cls.name}`;
    $('dossier-name').textContent = cls.name;
    $('dossier-role').textContent = unlocked ? cls.role : (lockMeta ? lockMeta.faction : '封印血脉');
    $('dossier-desc').textContent = cls.desc;
    $('dossier-stats').innerHTML = `
      <div class="dossier-stat-cell"><span class="ds-lbl">生命</span><span class="ds-val">${cls.stats.hp}</span></div>
      <div class="dossier-stat-cell is-accent"><span class="ds-lbl">攻击</span><span class="ds-val">${cls.stats.atk}</span></div>
      <div class="dossier-stat-cell"><span class="ds-lbl">防御</span><span class="ds-val">${cls.stats.def}</span></div>
      <div class="dossier-stat-cell is-accent"><span class="ds-lbl">暴击</span><span class="ds-val">${cls.stats.crit}%</span></div>
      <div class="dossier-stat-cell"><span class="ds-lbl">闪避</span><span class="ds-val">${cls.stats.dodge}%</span></div>
    `;
    if (!unlocked && lockMeta) {
      $('dossier-passive').innerHTML = `
        <div class="dossier-lock-scroll">
          <div><b>◆ 教廷封印密卷：</b>${lockMeta.whisper}</div>
          <div style="margin-top:4px">✦ 解封条件：<b>${lockMeta.milestone}</b></div>
        </div>
      `;
    } else {
      $('dossier-passive').innerHTML = `<b>◆ 被动 · ${cls.passive.name}</b> — ${highlightSkillNumbers(cls.passive.desc)}`;
    }
    const roman = ['I', 'II', 'III'];
    const basicRow = `
      <div class="d-skill-row d-basic-row">
        <div class="d-sk-sigil">普</div>
        <div class="d-sk-main">
          <div class="d-sk-name">${cls.basic.name}</div>
          <div class="d-sk-desc">${highlightSkillNumbers(cls.basic.desc)}</div>
        </div>
        <div class="d-sk-cd">无CD · +1魂</div>
      </div>`;
    $('dossier-skills').innerHTML =
      basicRow +
      cls.skills
        .map((s, idx) => `
          <div class="d-skill-row">
            <div class="d-sk-sigil">${roman[idx] || idx + 1}</div>
            <div class="d-sk-main">
              <div class="d-sk-name">${s.name}</div>
              <div class="d-sk-desc">${highlightSkillNumbers(s.desc)}</div>
            </div>
            <div class="d-sk-cd">CD ${s.cd}</div>
          </div>`)
        .join('');
    const startBtn = $('btn-start-expedition');
    if (!unlocked && lockMeta) {
      startBtn.disabled = true;
      startBtn.classList.add('is-locked-btn');
      startBtn.textContent = `封印未解 · ${lockMeta.milestone}`;
    } else {
      startBtn.disabled = false;
      startBtn.classList.remove('is-locked-btn');
      startBtn.textContent = `誓 约 出 征 · ${cls.name}`;
    }
  }

  function startNewRun(classId) {
    if (!isClassUnlocked(classId)) return;
    const cls = CLASSES[classId];
    runState = {
      classId,
      tier: 1,
      level: 1,
      xp: 0,
      skillPoints: 0,
      skillLevels: [1, 1, 1], // 开局 Lv.1 即解锁全 3 个主动技能！升级获得技能点专注强化至 Lv.5！
      currentTitle: cls.name,
      pathIndices: [], // 独立分叉血统路径索引 [0..2, 0..2, 0..2, 0..2]
      evolutionNames: [cls.name],
      visual: {},
      gold: 50,
      dust: 40, // ✨ 星魂粉尘（分解装备产出，用于神炉 +1~+10 强化与套装定向重铸！）
      permBonus: { hp: 0, atk: 0, def: 0 },
      nextBattleBuff: {},
      triggeredEvents: [],
      seenEvents: [],
      equipped: { helmet: null, armor: null, pants: null, boots: null, weapon: null, backpack: Loot.createStarterBackpack ? Loot.createStarterBackpack() : null },
      bag: [],
      accessories: [], // 无上限独立饰品！
      potions: classId === 'priest'
        ? { heal: 3, shield: 2, haste: 0, fury: 1, venom: 1 } // 牧师被动：开局自带丰厚药水！
        : { heal: 2, shield: 1, haste: 0, fury: 0, venom: 1 },
      specialPotions: { elixir_gold: 0, elixir_godslayer: 0, elixir_chrono: 0, elixir_revive: 0 },
      reforgeTokens: 0,
      merchantRefreshCount: 0,
      merchantBag: null,
      alchemyMats: classId === 'alchemist'
        ? { stardust: 1, dragonblood: 0, voidember: 0, quicksilver: 0, glowherb: 1 } // 炼金术士初始赠送基础素材，首胜即可体验炼金熔炉！
        : {},
      currentStage: 0,
      maxUnlockedStage: 0,
      pendingAscensionDepth: null,
      battleSpeed: 1,
      startedAt: Date.now(),
      completed: false,
    };
    if (!codex.unlockedClasses.includes(classId)) codex.unlockedClasses.push(classId);
    saveCodex();
    saveRun();
    showScreen('battle');
    startStage(0);
  }

  function hydrateSavedRun(saved) {
    if (!saved) return null;
    if (saved.rushMode) saved.rushMode = false;
    // 兼容旧存档：补全等级与技能点字段
    if (!saved.level) saved.level = Math.max(1, Math.floor((saved.maxUnlockedStage || 0) / 2) + 1);
    if (saved.xp === undefined) saved.xp = 0;
    if (saved.skillPoints === undefined) saved.skillPoints = Math.max(0, saved.level - 1);
    if (!saved.skillLevels) {
      saved.skillLevels = [1, 1, 1];
    } else {
      saved.skillLevels = [
        Math.max(1, saved.skillLevels[0] || 1),
        Math.max(1, saved.skillLevels[1] || 1),
        Math.max(1, saved.skillLevels[2] || 1),
      ];
    }
    if (!saved.visual || typeof saved.visual !== 'object') saved.visual = {};
    if (!Array.isArray(saved.pathIndices)) saved.pathIndices = [];
    if (!Array.isArray(saved.evolutionNames) || saved.evolutionNames.length === 0) {
      const cDef = CLASSES[saved.classId];
      saved.evolutionNames = [saved.currentTitle || (cDef && cDef.name) || '星核骑士'];
    }
    if (!Array.isArray(saved.bag)) saved.bag = [];
    if (!Array.isArray(saved.accessories)) saved.accessories = [];
    if (saved.dust === undefined) saved.dust = 40;
    if (!saved.permBonus) saved.permBonus = { hp: 0, atk: 0, def: 0 };
    if (!saved.nextBattleBuff) saved.nextBattleBuff = {};
    if (!saved.triggeredEvents) saved.triggeredEvents = [];
    if (!saved.seenEvents) saved.seenEvents = [];
    if (saved.potions && saved.potions.venom === undefined) saved.potions.venom = 1;
    if (!saved.specialPotions) saved.specialPotions = { elixir_gold: 0, elixir_godslayer: 0, elixir_chrono: 0, elixir_revive: 0 };
    if (saved.reforgeTokens === undefined) saved.reforgeTokens = 0;
    if (saved.merchantRefreshCount === undefined) saved.merchantRefreshCount = 0;
    if (!saved.alchemyMats) saved.alchemyMats = {};
    if (!saved.equipped) saved.equipped = {};
    if (saved.equipped.backpack === undefined && Loot.createStarterBackpack) {
      saved.equipped.backpack = Loot.createStarterBackpack();
    }
    const clampName = (it) => {
      if (!it || !it.name || it.name.length <= 6) return;
      const clean = it.name.replace(/^.*?·/, '');
      it.name = clean.length <= 6 ? clean : clean.slice(0, 2) + clean.slice(-3);
    };
    Object.values(saved.equipped || {}).forEach(clampName);
    (saved.bag || []).forEach(clampName);
    (saved.accessories || []).forEach(clampName);
    if (Array.isArray(saved.endlessBoons) && window.Hakimi.normalizeEndlessBoonIds) {
      saved.endlessBoons = window.Hakimi.normalizeEndlessBoonIds(saved.endlessBoons);
    }
    return saved;
  }

  function resumeRun() {
    const saved = hydrateSavedRun(loadRun());
    if (!saved) return;
    runState = saved;
    Audio.click();
    showScreen('battle');
    if ((runState.endlessFloor || 0) > 0) {
      if (runState.endlessFloorCleared) {
        window.Hakimi.startEndlessRiftFloor(runState.endlessFloor + 1);
      } else {
        startStage(runState.currentStage, true);
      }
      return;
    }
    startStage(runState.currentStage);
    if (runState.pendingAscensionDepth !== null && runState.pendingAscensionDepth !== undefined) {
      openAscensionModal(runState.pendingAscensionDepth);
    }
  }

  function enterEndlessFromMenu(forceFloor1) {
    const raw = (runState && !$('screen-battle').classList.contains('hidden')) ? runState : loadRun();
    if (!canRunEnterEndless(raw)) {
      Audio.click();
      const toast = $('title-dev-toast');
      if (toast) {
        toast.classList.remove('hidden');
        toast.textContent = raw
          ? '当前骑士尚未通关第 44 关（原初星庭），请先继续征途击败真终极首领后再踏入神域。'
          : '请先踏入圣殿创建骑士并通关第 44 关（原初星庭），即可开启神域试炼。';
        setTimeout(() => toast.classList.add('hidden'), 3400);
      }
      return;
    }
    runState = (raw === runState) ? runState : hydrateSavedRun(raw);
    Audio.horn();
    closeAllModals();
    showScreen('battle');
    if (!forceFloor1 && (runState.endlessFloor || 0) > 0) {
      if (runState.endlessFloorCleared) {
        window.Hakimi.startEndlessRiftFloor(runState.endlessFloor + 1);
      } else {
        startStage(runState.currentStage, true);
      }
    } else {
      window.Hakimi.startEndlessRiftFloor(1);
    }
  }

  let cinTimer = null;
  function playCinematicBanner(kicker, title, quote, isBoss, chapterKey, portraitSrc) {
    const ov = $('cinematic-overlay');
    if (!ov) return;
    if (cinTimer) clearTimeout(cinTimer);
    $('cin-kicker').textContent = kicker;
    $('cin-title').textContent = title;
    $('cin-quote').textContent = quote;
    const pImg = $('cin-boss-portrait');
    if (pImg) {
      if (portraitSrc) {
        pImg.src = portraitSrc;
        pImg.classList.remove('hidden');
      } else {
        pImg.classList.add('hidden');
      }
    }
    ov.classList.remove('hidden', 'is-boss-cin');
    if (isBoss) ov.classList.add('is-boss-cin');
    // 强制重播 CSS 动画
    ov.style.animation = 'none';
    void ov.offsetWidth;
    ov.style.animation = '';
    if (!isBoss && chapterKey) Audio.chapterSting(chapterKey);
    cinTimer = setTimeout(() => ov.classList.add('hidden'), isBoss ? 3600 : 2550);
  }

  // ---- 🎬 电影级开场序幕影院（4幕可随时点击/Space 推进或跳过） ----
  let prologueIdx = 0;
  let prologueOnDone = null;
  function openPrologueCinema(onDone) {
    const Story = window.Hakimi.Story;
    const ov = $('prologue-overlay');
    if (!Story || !ov) {
      if (onDone) onDone();
      return;
    }
    prologueIdx = 0;
    prologueOnDone = onDone || null;
    if (Audio.unlock) Audio.unlock();
    Audio.chapterSting('blood');
    renderPrologueSlide();
    ov.classList.remove('hidden');
  }

  function renderPrologueSlide() {
    const slides = (window.Hakimi.Story && window.Hakimi.Story.PROLOGUE_SLIDES) || [];
    const s = slides[prologueIdx];
    if (!s) return closePrologueCinema();
    $('pro-kicker').textContent = s.kicker;
    $('pro-title').textContent = s.title;
    $('pro-text').textContent = s.text;
    $('pro-quote').textContent = s.quote;
    $('btn-pro-next').textContent = prologueIdx >= slides.length - 1 ? '⚔️ 踏入远征 (Space)' : '下一幕 ➔ (Space)';
    $('pro-dots').innerHTML = slides
      .map((_, i) => `<span class="pro-dot ${i === prologueIdx ? 'on' : i < prologueIdx ? 'done' : ''}"></span>`)
      .join('');
    const stageEl = document.querySelector('.prologue-stage');
    if (stageEl) {
      stageEl.style.animation = 'none';
      void stageEl.offsetWidth;
      stageEl.style.animation = '';
    }
  }

  function advancePrologue() {
    const slides = (window.Hakimi.Story && window.Hakimi.Story.PROLOGUE_SLIDES) || [];
    Audio.click();
    if (prologueIdx + 1 >= slides.length) {
      closePrologueCinema();
    } else {
      prologueIdx++;
      renderPrologueSlide();
    }
  }

  function closePrologueCinema() {
    const ov = $('prologue-overlay');
    if (ov) ov.classList.add('hidden');
    const cb = prologueOnDone;
    prologueOnDone = null;
    if (cb) cb();
  }

  let cutinTimer = null;
  function playPortraitCutIn(opts) {
    const ov = $('cutin-overlay');
    if (!ov || !opts || !opts.img) return;
    if (cutinTimer) clearTimeout(cutinTimer);
    $('cutin-img').src = opts.img;
    $('cutin-kicker').textContent = opts.kicker || 'KNIGHT OVERCHARGE';
    $('cutin-title').textContent = opts.title || '战魂超载！';
    const rib = $('cutin-ribbon');
    if (rib) {
      rib.style.borderColor = opts.accent || '#ffd166';
      rib.classList.toggle('is-boss-cutin', opts.kind === 'boss');
      rib.style.animation = 'none';
      void rib.offsetWidth;
      rib.style.animation = '';
    }
    ov.classList.remove('hidden');
    cutinTimer = setTimeout(() => ov.classList.add('hidden'), 980);
  }

  const ENDLESS_AFFIXES = [
    { id: 'fury', name: '神域狂怒', short: '攻+18%', color: '#ff5e78', atkMult: 1.18, desc: '神域强敌伤害提升 18%，请善用 G 铁壁弹反。' },
    { id: 'iron', name: '玄铁重壁', short: '防+25%', color: '#90e0ef', defMult: 1.25, desc: '神域强敌防御提升 25%，破甲与真伤尤为关键。' },
    { id: 'vital', name: '永夜生机', short: '血+20%', color: '#52b788', hpMult: 1.2, desc: '神域强敌生命上限额外提升 20%。' },
    { id: 'poise', name: '不屈星魄', short: '韧性+2', color: '#ffd166', poiseDelta: 2, desc: '神域首领额外拥有 2 点韧性，破防节奏更紧凑。' },
    { id: 'pen', name: '破甲蚀锋', short: '穿甲+15%', color: '#c77dff', penBonus: 0.15, desc: '神域强敌攻击额外无视你 15% 防御。' },
    { id: 'thorn', name: '赤铁重棘', short: '防+15%·攻+10%', color: '#f4a261', defMult: 1.15, atkMult: 1.1, desc: '神域强敌兼修攻防，防御 +15% 且攻击 +10%。' },
    { id: 'haste', name: '蚀魂疾袭', short: '血+15%·穿甲+10%', color: '#e76f51', hpMult: 1.15, penBonus: 0.1, desc: '神域强敌韧命更厚且攻击附带 10% 额外穿甲。' },
  ];

  const ENDLESS_BOONS = window.Hakimi.ENDLESS_BOONS || [];

  function pickRandomItems(arr, count) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy.slice(0, Math.min(count, copy.length));
  }

  function getStagePrimaryEnemyId(stageIdx) {
    const coords = stageIndexToCoords(stageIdx);
    const st = CHAPTERS[coords.chapterIdx] && CHAPTERS[coords.chapterIdx].groups[coords.groupIdx] && CHAPTERS[coords.chapterIdx].groups[coords.groupIdx].stages[coords.stageIdx];
    return (st && Array.isArray(st.enemies) && st.enemies[0]) ? st.enemies[0] : null;
  }

  window.Hakimi.startEndlessRiftFloor = function (floor) {
    const f = Math.max(1, Math.floor(floor || 1));
    if (f === 1 || !Array.isArray(runState.endlessBoons)) {
      runState.endlessBoons = [];
    } else if (window.Hakimi.normalizeEndlessBoonIds) {
      runState.endlessBoons = window.Hakimi.normalizeEndlessBoonIds(runState.endlessBoons);
    }
    runState.endlessFloor = f;
    runState.endlessFloorCleared = false;
    runState.pendingEndlessBoonChoices = null;
    runState.endlessMilestoneReward = null;
    runState.endlessBoonFullBonus = 0;

    // 1. 随机化 Boss 池（尽量不连续重复上一层 Boss）
    const pool = [15, 23, 31, 39, 43];
    const prevStage = runState.lastEndlessStage;
    const bossCandidates = pool.filter((s) => s !== prevStage);
    const targetStage = bossCandidates[Math.floor(Math.random() * bossCandidates.length)] || pool[0];
    runState.lastEndlessStage = targetStage;

    // 2. 随机词缀（10 层起双词缀叠加）
    const affixCount = f >= 10 ? 2 : 1;
    const pickedAffixes = pickRandomItems(ENDLESS_AFFIXES, affixCount);
    runState.endlessAffixes = pickedAffixes;
    runState.endlessAffix = pickedAffixes[0] || null;

    // 3. 每 5 层里程碑：随机抽 1 位不同的副首领同屏
    if (f % 5 === 0) {
      const subStagePool = pool.filter((s) => s !== targetStage);
      const subStageIdx = subStagePool[Math.floor(Math.random() * subStagePool.length)];
      runState.endlessBonusBossId = getStagePrimaryEnemyId(subStageIdx);
    } else {
      runState.endlessBonusBossId = null;
    }

    startStage(targetStage, true);
  };

  // ---- 进入关卡 ----
  function startStage(stageNum, fromEndless) {
    hideTooltip();
    closeAllModals();
    // P1 兜底：任何非神域入口切回主线关卡时，统一清零神域临时状态
    if (!fromEndless && runState && runState.endlessFloor > 0 && window.Hakimi.clearEndlessState) {
      window.Hakimi.clearEndlessState(runState);
    }
    runState.currentStage = stageNum;
    saveRun();

    const { chapterIdx, groupIdx, stageIdx } = stageIndexToCoords(stageNum);
    const chapter = CHAPTERS[chapterIdx];
    const group = chapter.groups[groupIdx];
    const stage = group.stages[stageIdx];

    if (currentBattle) {
      currentBattle.destroy();
      currentBattle = null;
    }

    $('hud-chapter').textContent = runState.endlessFloor > 0
      ? `神域 · 第 ${runState.endlessFloor} 层`
      : `${chapter.name} · ${group.name}`;
    $('hud-stage').textContent = runState.endlessFloor > 0
      ? `第 ${runState.endlessFloor} 层 · ${stage.name}`
      : `第 ${stageNum + 1}/${isSanctumUnlocked() ? 44 : 40} 关 · ${stage.name}`;
    const mechPill = $('hud-mechanic-pill');
    if (mechPill) {
      const shortRules = {
        swarm: '◆ 每回合产卵 · 拍碎虫卵引爆酸爆',
        ghost: '◆ 亡灵可复活3次并召鬼兵 · 破防/超载斩杀直接【超度】',
        abyss: '◆ 15层穿透复活必死 · G弹反可净蚀-2层 / ≥8层超载逆转-2层',
        blood: '◆ 魔族沉睡/重伤(G弹反可反弹) · 毒油破血族吸血',
        finale: '◆ 终局高穿甲死斗 · 善用 G 弹反与破防超载',
        sanctum: '◆ 隐藏第六章：圣光态吃无妄真伤/破防翻倍 · 日蚀态 G 弹反破神',
      };
      if (runState.endlessFloor > 0) {
        const affList = Array.isArray(runState.endlessAffixes) && runState.endlessAffixes.length > 0
          ? runState.endlessAffixes
          : (runState.endlessAffix ? [runState.endlessAffix] : []);
        const affSummary = affList.map((a) => `${a.name}(${a.short})`).join(' · ');
        const isMilestone = runState.endlessFloor % 5 === 0 && !!runState.endlessBonusBossId;
        mechPill.textContent = `◆ ${isMilestone ? '双首领里程碑 · ' : ''}${affSummary || '神域试炼'}`;
        mechPill.onmouseenter = () => showTooltip(
          `神域 · 第 ${runState.endlessFloor} 层`,
          isMilestone ? '每 5 层里程碑：双首领同屏，通关额外必掉高阶饰品与星辰碎片。' : (runState.endlessFloor >= 10 ? '10 层起双词缀叠加，难度与收益同步攀升。' : '随机首领与词缀轮换，通关可挑选 1 项神域赐福。'),
          affList.map((a) => `${a.name}：${a.desc}`).join(' / ') || ''
        );
        mechPill.onmouseleave = hideTooltip;
      } else {
        mechPill.textContent = shortRules[chapter.key] || chapter.subtitle;
        mechPill.onmouseenter = () => showTooltip(`📜 ${chapter.name} · 专属机制与反制`, chapter.subtitle, chapter.mechanicHint);
        mechPill.onmouseleave = hideTooltip;
      }
    }

    // 🌀 多周目专属【日蚀异变】（一周目纯净 0 异变；二周目每关 1 条；三周目+每关 2 条叠加！）
    const cycleCount = getCycleCount();
    const stageMut = window.Hakimi.pickStageMutations ? window.Hakimi.pickStageMutations(stageNum, cycleCount) : null;
    const mutPill = $('hud-mutation-pill');
    if (mutPill) {
      if (stageMut) {
        mutPill.classList.remove('hidden');
        mutPill.classList.toggle('is-double', !!stageMut.isDouble);
        mutPill.textContent = stageMut.isDouble
          ? `◆ ${stageMut.cycleName}双异变 · ${stageMut.short}`
          : `◆ ${stageMut.cycleName}异变 · ${stageMut.short}`;
        mutPill.style.borderColor = stageMut.color;
        mutPill.onmouseenter = () =>
          showTooltip(
            `🌀 ${stageMut.cycleName}日蚀异变 · ${stageMut.name}`,
            stageMut.isDouble ? '双重日蚀法则叠加 · 星辰碎片 ×1.5' : '二周目日蚀法则 · 星辰碎片 ×1.25',
            stageMut.desc
          );
        mutPill.onmouseleave = hideTooltip;
      } else {
        mutPill.classList.add('hidden');
        mutPill.classList.remove('is-double');
      }
    }

    updateTopBar();
    updateProgressDots(chapterIdx, groupIdx, stageIdx);

    currentBattle = Battle.createBattle($('battle-canvas'), runState, chapterIdx, groupIdx, stageIdx, {
      mutation: stageMut,
      onUpdate: (bState) => renderBattleControls(bState),
      onVictory: (gold, drops, xp, report) => handleStageVictory(stageNum, gold, drops, xp, report, stageMut),
      onDefeat: (defeatInfo) => handleStageDefeat(stageMut, defeatInfo),
      onCutIn: (opts) => playPortraitCutIn(opts),
    });
    renderBattleControls(currentBattle.state);

    // 💡 1-1 首回合新手气泡 / v26.1 战场机关首次亮相教学提示（点击或出招后自动消失！）
    const ftueEl = $('battle-ftue-tip');
    if (ftueEl) {
      const propTip = currentBattle && currentBattle.state && currentBattle.state.propFirstTip;
      if (propTip) {
        const spanEl = ftueEl.querySelector('span');
        if (spanEl) spanEl.textContent = propTip;
        ftueEl.classList.remove('hidden');
        ftueEl.onclick = () => ftueEl.classList.add('hidden');
      } else if (stageNum === 0 && !codex.seenBattleTip && (codex.wins || 0) === 0) {
        ftueEl.classList.remove('hidden');
        const dismissFtue = () => {
          ftueEl.classList.add('hidden');
          if (!codex.seenBattleTip) {
            codex.seenBattleTip = true;
            saveCodex();
          }
        };
        ftueEl.onclick = dismissFtue;
      } else {
        ftueEl.classList.add('hidden');
      }
    }

    // 电影级过场字幕触发：新章节第 1 关弹出「章节开篇叙事帷幕」（自主翻页，赋予剧情目的），BOSS 关播 BOSS 战前灵魂独白！
    if (stage.isBoss) {
      const bossId = stage.enemies[0];
      const drama = window.Hakimi.Story && window.Hakimi.Story.BOSS_DRAMA[bossId];
      const bossQuote = (drama && drama.intro) || (BOSS_QUOTES && BOSS_QUOTES[bossId]) || '“跪伏于我的威压之下吧！”';
      const bossPort = window.Hakimi.BOSS_PORTRAITS && window.Hakimi.BOSS_PORTRAITS[bossId];
      playCinematicBanner(stage.bossType === 'final' ? 'FINAL ACT · 终焉王座真相' : (drama && drama.role) || 'BOSS ENCOUNTER · 强敌现身', stage.name.replace(/【.*?】/, ''), bossQuote, true, chapter.key, bossPort);
    } else if (groupIdx === 0 && stageIdx === 0) {
      runState.seenChapterIntros = runState.seenChapterIntros || [];
      const chIntro = window.Hakimi.Story && window.Hakimi.Story.CHAPTER_OPENINGS && window.Hakimi.Story.CHAPTER_OPENINGS[chapter.key];
      if (chIntro && !runState.seenChapterIntros.includes(chapter.key)) {
        runState.seenChapterIntros.push(chapter.key);
        saveRun();
        openChapterIntroModal(chIntro, chapter.key);
      } else if (CHAPTER_LORE && CHAPTER_LORE[chapter.key]) {
        const lore = CHAPTER_LORE[chapter.key];
        playCinematicBanner(lore.roman, lore.title, lore.quote, false, chapter.key);
      }
    }
  }

  function openChapterIntroModal(chIntro, chapterKey) {
    const modal = $('modal-chapter-intro');
    if (!modal) return;
    const artEl = $('ch-intro-art');
    if (artEl) {
      const bgMap = window.Hakimi.CUSTOM_BG_MANIFEST || {};
      artEl.src = bgMap[chapterKey] || bgMap.title || 'assets/bg_title.webp';
    }
    $('ch-intro-kicker').textContent = chIntro.kicker || '';
    $('ch-intro-title').textContent = chIntro.title || '';
    // 去除廉价彩色 Emoji，改为纯暗金碑文
    $('ch-intro-goal').textContent = (chIntro.goal || '').replace(/^🎯\s*/, '');
    $('ch-intro-body').innerHTML = (chIntro.paragraphs || []).map((p) => `<p style="margin:0;">${p}</p>`).join('');
    $('ch-intro-whisper').textContent = chIntro.whisper || '';
    const banter = window.Hakimi.Story && window.Hakimi.Story.pickClassBanter
      ? window.Hakimi.Story.pickClassBanter(runState.classId, chapterKey, 'open')
      : '';
    const clsName = (CLASSES[runState.classId] && CLASSES[runState.classId].name) || '骑士';
    const bRow = $('ch-intro-banter-row');
    const bEl = $('ch-intro-banter');
    const avEl = $('ch-intro-avatar');
    if (bEl && bRow) {
      if (banter) {
        bRow.style.display = 'flex';
        bEl.innerHTML = `<span style="color:#e8c776;margin-right:6px;">${clsName}</span>${banter}`;
        if (avEl) {
          const pMap = window.Hakimi.HERO_PORTRAITS || {};
          avEl.src = pMap[runState.classId] || 'assets/hero_heavy.webp';
        }
      } else {
        bRow.style.display = 'none';
      }
    }
    modal.classList.remove('hidden');
    if (Audio && Audio.cinemaTransition) Audio.cinemaTransition(0);
    const closeIntro = () => {
      Audio.click();
      modal.classList.add('hidden');
      window.removeEventListener('keydown', onKey);
    };
    const onKey = (ev) => {
      if (ev.code === 'Space' || ev.key === 'Enter' || ev.key === 'Escape') {
        ev.preventDefault();
        closeIntro();
      }
    };
    $('btn-ch-intro-enter').onclick = closeIntro;
    window.addEventListener('keydown', onKey);
  }

  function updateProgressDots(chapterIdx, groupIdx, stageIdx) {
    const el = $('stage-dots');
    el.innerHTML = '';
    for (let g = 0; g < 2; g++) {
      const grp = document.createElement('div');
      grp.className = 'dot-group';
      for (let s = 0; s < 4; s++) {
        const dot = document.createElement('span');
        const absIdx = chapterIdx * 8 + g * 4 + s;
        dot.className = 'stage-dot' + (s === 3 ? ' boss-dot' : '') + (absIdx < runState.maxUnlockedStage ? ' cleared' : '') + (g === groupIdx && s === stageIdx ? ' current' : '');
        grp.appendChild(dot);
      }
      el.appendChild(grp);
    }
  }

  function updateTopBar() {
    if (!runState) return;
    const comp = window.Hakimi.computePlayerStats(runState);
    const cls = CLASSES[runState.classId];
    $('hud-knight-title').textContent = runState.currentTitle;
    $('hud-tier-orb').textContent = `${runState.tier}阶`;
    $('hud-gold').textContent = `金币 ${runState.gold}`;
    $('hud-stats').textContent = `血${comp.maxHp} · 攻${comp.atk} · 防${comp.def} · 暴${comp.crit}% · 闪${comp.dodge}%`;
    $('speed-txt').textContent = runState.battleSpeed >= 2 ? '2x' : runState.battleSpeed >= 1.5 ? '1.5x' : '1x';
    $('equip-count-badge').textContent = runState.bag.length + runState.accessories.length;
    const lv = runState.level || 1;
    const needXp = xpForNextLevel(lv);
    $('hud-lv-txt').textContent = `Lv.${lv}`;
    $('hud-xp-txt').textContent = `${runState.xp || 0}/${needXp}`;
    $('hud-xp-fill').style.width = `${Math.min(100, ((runState.xp || 0) / needXp) * 100)}%`;
    const sp = runState.skillPoints || 0;
    const spBadge = $('sp-badge');
    if (spBadge) {
      spBadge.textContent = sp;
      spBadge.classList.toggle('hidden', !canSpendAnySkillPoint(runState));
    }
    syncAudioButtons();

    const av = $('hud-avatar-canvas');
    if (av && cls) {
      Renderer.renderHeroPortrait(av, runState.classId, {
        t: 0.5,
        rimColor: '#ffd166',
        fallback: {
          color: cls.color, accent: cls.accent,
          eyeColor: (runState.visual && runState.visual.eyeColor) || cls.eyeColor,
          helmet: cls.helmet, weapon: cls.weapon,
          visual: runState.visual || {}, gearVisual: Renderer.buildGearVisual(runState),
          tier: runState.tier || 1, setAura: comp.activeSetAura || null, t: 0.5,
        },
      });
    }
  }

  function renderBattleControls(bState) {
    updateTopBar();
    const p = bState.player;
    const cls = CLASSES[runState.classId];
    // v26.1 实时刷新本关悬赏挑战胶囊
    const bountyPill = $('hud-bounty-pill');
    if (bountyPill) {
      const b = bState.bounty;
      if (b) {
        bountyPill.classList.remove('hidden');
        const failed = (b.id === 'fast' && bState.turn > (b.turnLimit || 4)) || (b.id === 'nopot' && bState.usedPotionInBattle);
        const done = b.completed || (b.id === 'parry' && ((bState.stats.parries || 0) > 0 || (bState.stats.breaks || 0) > 0));
        bountyPill.textContent = done
          ? `◆ 悬赏达成：${b.label}（${b.rewardText}）`
          : failed
            ? `◇ 悬赏未达：${b.label}`
            : `◆ 悬赏：${b.label} › ${b.rewardText}`;
        bountyPill.style.opacity = failed ? '0.52' : '1';
      } else {
        bountyPill.classList.add('hidden');
      }
    }

    if (bState.phase === 'animating' || (bState.turn || 1) > 1) {
      const fTip = $('battle-ftue-tip');
      if (fTip && !fTip.classList.contains('hidden')) {
        fTip.classList.add('hidden');
        if (!codex.seenBattleTip) {
          codex.seenBattleTip = true;
          saveCodex();
        }
      }
    }
    const isPlayerTurn = bState.phase === 'player';
    if (!isPlayerTurn) hideTooltip();

    const boss = bState.enemies.find((e) => e.isBoss && e.hp > 0);
    const bossBar = $('boss-epic-bar');
    if (boss) {
      bossBar.classList.remove('hidden');
      $('boss-epic-name').textContent = boss.name + (boss.traits.vampire ? ` · 吸血 ${Math.round(boss.traits.vampRatio * 100)}%` : '');
      $('boss-epic-hp-text').textContent = `${Math.ceil(boss.hp)} / ${Math.ceil(boss.maxHp)}`;
      $('boss-epic-fill').style.width = `${Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100))}%`;
    } else {
      bossBar.classList.add('hidden');
    }

    const hasAbyss = bState.chapterKey === 'abyss' || bState.chapterKey === 'finale' || bState.erosionStacks > 0;
    const abBar = $('abyss-meter');
    abBar.classList.toggle('hidden', !hasAbyss);
    if (hasAbyss) {
      const st = bState.erosionStacks;
      $('abyss-count').textContent = `${st}/15 层` + (st >= 12 ? ' · 15层必死' : st >= 8 ? ' (封1·2技)' : st >= 4 ? ' (封1技)' : ' (4/8/12封技·15必死)');
      $('abyss-fill').style.width = `${(st / 15) * 100}%`;
    }

    const comp = window.Hakimi.computePlayerStats(runState);
    const setSummary = comp.activeSets.map((a) => `${a.setDef.name}(${a.count}/5)`).join(' · ');
    const passiveEl = $('hud-passive-mini');
    passiveEl.textContent = `✦ ${cls.passive.name}${p.classId === 'commander' ? ` [侍从 ${bState.minions.length}/${p.passive.maxMinions || 3}]` : ''}${setSummary ? ` · ${setSummary}` : ''}`;
    passiveEl.onmouseenter = () => showTooltip(`✦ 职业被动 · ${cls.passive.name}`, setSummary ? `激活套装：${setSummary}` : '常驻职业特性', cls.passive.desc);
    passiveEl.onmouseleave = hideTooltip;

    // 5 格骑士战魂槽 & 战魂超载按钮实时刷新
    const soul = p.soul || 0;
    const maxSoul = p.maxSoul || 5;
    const isFull = soul >= maxSoul;
    const isArmed = !!p.overcharged;
    const sgBar = $('soul-gauge-bar');
    const ocBtn = $('btn-overcharge');
    const hbShell = $('hotbar-shell');
    if (sgBar && ocBtn) {
      sgBar.classList.toggle('is-full', isFull && !isArmed);
      sgBar.classList.toggle('is-armed', isArmed);
      if (hbShell) hbShell.classList.toggle('is-overcharged', isArmed);
      const pips = $('soul-pips').querySelectorAll('.soul-pip');
      pips.forEach((el, i) => el.classList.toggle('lit', i < soul));
      ocBtn.disabled = !isPlayerTurn || !isFull;
      ocBtn.className = 'overcharge-btn' + (isArmed ? ' armed' : isFull ? ' ready' : '');
      ocBtn.textContent = isArmed ? '◆ 超载武装 · 出招' : isFull ? '◆ 超载 [V]' : `战魂 ${soul}/${maxSoul}`;
      ocBtn.onclick = () => {
        if (currentBattle) currentBattle.toggleOvercharge();
      };
      ocBtn.onmouseenter = () =>
        showTooltip(
          '🔥 骑士战魂超载 [快捷键 V]',
          `当前战魂：${soul} / ${maxSoul}（普攻/技能 +1 · 铁壁弹反 +2 · BREAK破防 +2）`,
          '攒满 5 魂开启后，下一次技能觉醒为【战魂超载】：伤害 ×1.45 且必定暴击 + 额外破韧 +2 + 12% 吸血！专打 Boss 破防易伤窗口！'
        );
      ocBtn.onmouseleave = hideTooltip;
    }

    // 底部 RPG 方形技能图标热键槽
    const actionRow = $('action-buttons');
    actionRow.innerHTML = '';

    const basicBtn = document.createElement('button');
    basicBtn.className = 'slot-btn';
    basicBtn.disabled = !isPlayerTurn;
    basicBtn.innerHTML = `
      <span class="slot-key">1</span>
      <span class="slot-icon">${p.basic.icon}</span>
      <span class="slot-name">${p.basic.name}</span>
    `;
    basicBtn.addEventListener('mouseenter', () => showTooltip(`${p.basic.icon} ${p.basic.name}`, '基础攻击 · 无冷却 [快捷键 1]', p.basic.desc));
    basicBtn.addEventListener('mouseleave', hideTooltip);
    basicBtn.addEventListener('click', () => {
      if (touchInspectMode) {
        showTooltip(`${p.basic.icon} ${p.basic.name}`, '基础攻击 · 无冷却 [快捷键 1]', p.basic.desc);
        return;
      }
      hideTooltip();
      currentBattle.executePlayerAction('basic');
    });
    actionRow.appendChild(basicBtn);

    p.skills.forEach((sk, idx) => {
      const cd = p.cooldowns[idx];
      const notLearned = sk.level <= 0;
      const locked = !notLearned && (bState.erosionStacks || 0) >= (idx + 1) * 4;
      const effCd = Math.max(1, sk.cd - (p.passive.cdReduce || 0));
      const btn = document.createElement('button');
      btn.className = 'slot-btn' + (sk.upgraded || sk.level >= 5 ? ' upgraded' : '') + (locked ? ' abyss-locked' : '');
      btn.disabled = !isPlayerTurn || cd > 0 || locked || notLearned;
      btn.innerHTML = `
        <span class="slot-key">${idx + 2}</span>
        ${!notLearned ? `<span class="slot-lv ${sk.level >= 5 ? 'max-lv' : ''}">Lv.${sk.level}</span>` : ''}
        <span class="slot-icon">${notLearned ? '🔒' : locked ? '⛓️' : sk.icon}</span>
        <span class="slot-name">${sk.name}</span>
        ${notLearned ? `<div class="slot-cd-veil locked-veil">Lv.${sk.unlockLevel}</div>` : locked ? `<div class="slot-cd-veil locked-veil">⛓️封</div>` : cd > 0 ? `<div class="slot-cd-veil">${cd}</div>` : ''}
      `;
      const metaTxt = notLearned
        ? `🔒 尚未习得：角色升至 Lv.${sk.unlockLevel} 自动解锁！（当前 Lv.${runState.level || 1}）`
        : locked
        ? `⚠️ 深渊侵蚀≥${(idx + 1) * 4}层锁死此技能`
        : cd > 0
        ? `冷却中：剩余 ${cd} 回合 · 当前 Lv.${sk.level}`
        : `主动技能 Lv.${sk.level} · 冷却 ${effCd} 回合 [快捷键 ${idx + 2}]`;
      btn.addEventListener('mouseenter', () => showTooltip(`${sk.icon} ${sk.name}`, metaTxt, sk.desc));
      btn.addEventListener('mouseleave', hideTooltip);
      btn.addEventListener('click', () => {
        if (touchInspectMode) {
          showTooltip(`${sk.icon} ${sk.name}`, metaTxt, sk.desc);
          return;
        }
        hideTooltip();
        currentBattle.executePlayerAction('skill', idx);
      });
      actionRow.appendChild(btn);
    });

    // 🛡️ 骑士铁壁架势（1回合冷却 + 精准弹反按钮状态同步）
    const guardBtn = $('btn-guard-stance');
    if (guardBtn) {
      const gcd = p.guardCd || 0;
      guardBtn.disabled = !isPlayerTurn || gcd > 0;
      guardBtn.innerHTML = `
        <span class="slot-key">G</span>
        <span class="slot-icon"><svg class="svg-ico" viewBox="0 0 24 24"><path d="M12 3l7 3v6c0 5-3.2 8.2-7 9.5C8.2 20.2 5 17 5 12V6z"/></svg></span>
        <span class="slot-name">铁壁弹反</span>
        ${gcd > 0 ? `<div class="slot-cd-veil">${gcd}</div>` : ''}
      `;
    }

    const gearSkillRow = $('gear-skill-bar');
    if (p.gearActiveSkills && p.gearActiveSkills.length > 0) {
      gearSkillRow.classList.remove('hidden');
      gearSkillRow.innerHTML = '';
      p.gearActiveSkills.forEach((gsk, gIdx) => {
        const gcd = p.gearCooldowns[gIdx];
        const btn = document.createElement('button');
        btn.className = 'slot-btn gear-slot' + (gsk.isArtifact ? ' is-art' : '');
        btn.disabled = !isPlayerTurn || gcd > 0;
        btn.innerHTML = `
          <span class="slot-icon">${gsk.icon || '🌟'}</span>
          <span class="slot-name">${gsk.name}</span>
          ${gcd > 0 ? `<div class="slot-cd-veil">${gcd}</div>` : ''}
        `;
        btn.addEventListener('mouseenter', () => showTooltip(`${gsk.icon || '🌟'} ${gsk.name}`, `来自：${gsk.fromName} · ${gcd > 0 ? `冷却 ${gcd}` : `冷却 ${gsk.cd} 回合`}`, gsk.desc));
        btn.addEventListener('mouseleave', hideTooltip);
        btn.addEventListener('click', () => {
          hideTooltip();
          currentBattle.executePlayerAction('gearSkill', gIdx);
        });
        gearSkillRow.appendChild(btn);
      });
    } else {
      gearSkillRow.classList.add('hidden');
    }

    const potRow = $('potion-buttons');
    potRow.innerHTML = '';
    const keys = ['Q', 'W', 'E', 'R', 'T'];
    Object.values(POTIONS).forEach((pot, idx) => {
      const cnt = runState.potions[pot.id] || 0;
      const btn = document.createElement('button');
      btn.className = 'flask-btn';
      btn.disabled = !isPlayerTurn || cnt <= 0;
      btn.innerHTML = `
        <span class="flask-key">${keys[idx]}</span>
        <span>${pot.icon}</span>
        <span class="flask-cnt">${cnt}</span>
      `;
      btn.addEventListener('mouseenter', () => showTooltip(`${pot.icon} ${pot.name}（持有 ${cnt}）`, `炼金药水 · 不消耗回合 [快捷键 ${keys[idx]}]`, pot.desc));
      btn.addEventListener('mouseleave', hideTooltip);
      btn.addEventListener('click', () => {
        if (touchInspectMode) {
          showTooltip(`${pot.icon} ${pot.name}（持有 ${cnt}）`, `炼金药水 · 不消耗回合 [快捷键 ${keys[idx]}]`, pot.desc);
          return;
        }
        hideTooltip();
        if (currentBattle.usePotion(pot.id)) saveRun();
      });
      potRow.appendChild(btn);
    });

    // v29.0 特殊药水快捷槽（仅在持有时显示，避免拥挤）
    const spPotRow = $('special-potion-bar');
    if (spPotRow) {
      const spList = (window.Hakimi.SPECIAL_POTIONS || []).filter((sp) => (runState.specialPotions && runState.specialPotions[sp.id] > 0));
      if (spList.length > 0) {
        spPotRow.classList.remove('hidden');
        spPotRow.innerHTML = '';
        spList.forEach((sp) => {
          const cnt = runState.specialPotions[sp.id] || 0;
          const isAuto = sp.id === 'elixir_revive';
          const btn = document.createElement('button');
          btn.className = 'flask-btn special-flask-btn';
          btn.style.borderColor = sp.color;
          btn.disabled = isAuto || !isPlayerTurn;
          btn.innerHTML = `<span class="sf-short">${sp.name.slice(0, 2)}</span><span class="flask-cnt">${cnt}</span>`;
          btn.addEventListener('mouseenter', () => showTooltip(`${sp.name}（持有 ${cnt}）`, isAuto ? '携带自动生效 · 阵亡满血复活' : '特殊药水 · 不占回合', sp.desc));
          btn.addEventListener('mouseleave', hideTooltip);
          btn.addEventListener('click', () => {
            if (isAuto || touchInspectMode) { showTooltip(sp.name, isAuto ? '携带自动生效' : '特殊药水', sp.desc); return; }
            hideTooltip();
            if (currentBattle.usePotion(sp.id)) saveRun();
          });
          spPotRow.appendChild(btn);
        });
      } else {
        spPotRow.classList.add('hidden');
      }
    }

    // v29.0 战斗界面右侧独立挂载 3 格「超神器主动技」金框快捷栏（整档限 1 件，永不拥挤！）
    const supRow = $('super-skill-bar');
    if (supRow) {
      if (p.superActiveSkills && p.superActiveSkills.length > 0) {
        supRow.classList.remove('hidden');
        supRow.innerHTML = '';
        p.superActiveSkills.forEach((ssk, sIdx) => {
          const scd = (p.superCooldowns && p.superCooldowns[sIdx]) || 0;
          const btn = document.createElement('button');
          btn.className = 'slot-btn super-slot';
          btn.disabled = !isPlayerTurn || scd > 0;
          btn.innerHTML = `
            <span class="super-key">S${sIdx + 1}</span>
            <span class="slot-name">${ssk.name}</span>
            ${scd > 0 ? `<div class="slot-cd-veil">${scd}</div>` : ''}
          `;
          btn.addEventListener('mouseenter', () => showTooltip(`超神器 · ${ssk.name}`, `来自：${ssk.fromName} · 冷却 ${scd > 0 ? `剩余 ${scd} 回合` : `${ssk.cd} 回合`}`, ssk.desc));
          btn.addEventListener('mouseleave', hideTooltip);
          btn.addEventListener('click', () => {
            if (touchInspectMode) { showTooltip(ssk.name, `来自：${ssk.fromName}`, ssk.desc); return; }
            hideTooltip();
            currentBattle.executePlayerAction('superSkill', sIdx);
          });
          supRow.appendChild(btn);
        });
      } else {
        supRow.classList.add('hidden');
      }
    }

    $('battle-log').innerHTML = bState.logs.slice(0, 4).map((l) => `<div class="log-line">${l}</div>`).join('');
  }

  // ---- 结算经验升级、技能解锁与技能点奖励 ----
  function grantExperience(xpAmount) {
    if (!xpAmount || xpAmount <= 0) return [];
    const notices = [];
    runState.xp = (runState.xp || 0) + xpAmount;
    runState.level = runState.level || 1;
    runState.skillPoints = runState.skillPoints || 0;
    runState.skillLevels = runState.skillLevels || [1, 1, 1];

    while (runState.xp >= xpForNextLevel(runState.level)) {
      runState.xp -= xpForNextLevel(runState.level);
      runState.level++;
      runState.skillPoints++;
      notices.push(`⬆️ 骑士升至 Lv.${runState.level}（全属性提升，技能点 +1）`);
      SKILL_UNLOCK_LEVELS.forEach((reqLv, sIdx) => {
        if (runState.level >= reqLv && runState.skillLevels[sIdx] === 0) {
          runState.skillLevels[sIdx] = 1;
          const skName = CLASSES[runState.classId].skills[sIdx].name;
          notices.push(`✨ 解锁新主动技能：【${skName}】！`);
        }
      });
    }
    if (notices.length > 0) Audio.ascend();
    return notices;
  }

  // ---- 关卡胜利：接收经验、战报、爆装并展示 3A 战利品光柱战报弹窗 ----
  function handleStageVictory(stageNum, goldEarned, drops, xpEarned, battleReport, stageMut) {
    const preLv = runState.level || 1;
    const preXpPct = Math.min(100, ((runState.xp || 0) / xpForNextLevel(preLv)) * 100);
    runState.gold += goldEarned;
    const { chapterIdx: winChIdx, groupIdx: winGrpIdx, stageIdx: winStIdx } = stageIndexToCoords(stageNum);
    const winStageDef = CHAPTERS[winChIdx].groups[winGrpIdx].stages[winStIdx];
    const bountyMult = (currentBattle && currentBattle.state && currentBattle.state.bountyShardMult) || 1;
    const shardGain = Math.round(((winStageDef && winStageDef.isBoss ? 14 : 6) + winChIdx * 3) * (stageMut && stageMut.shardMult ? stageMut.shardMult : 1) * bountyMult);
    codex.starShards = (codex.starShards || 0) + shardGain;
    saveCodex();
    const levelNotices = grantExperience(xpEarned || 0);
    Audio.coin();
    const nextUnlocked = getNextStageNum(stageNum);
    if (nextUnlocked > runState.maxUnlockedStage && nextUnlocked <= 43) {
      runState.maxUnlockedStage = nextUnlocked;
    }
    if ((stageNum + 1) > (codex.maxStageReached || 0)) {
      codex.maxStageReached = stageNum + 1;
      saveCodex();
    }

    // 👑 职业核心神器保底机制：击败 4-8 血月魔祖（31）或 5-8 暗影皇（39）时，若本局尚未获得本职业专属核心神器则 100% 保底必掉！
    const finalDrops = (drops || []).slice();
    if ((stageNum === 31 || stageNum === 39) && Loot.buildClassSignatureArtifactIfMissing) {
      const pityArt = Loot.buildClassSignatureArtifactIfMissing(runState, finalDrops);
      if (pityArt) {
        pityArt.isPitySignature = true;
        finalDrops.unshift(pityArt);
      }
    }

    // v29.2 饰品无限佩戴（∞）：所有爆出的饰品直接佩戴进饰品圣柜
    finalDrops.forEach((item) => {
      if (item.kind === 'accessory') {
        if (!runState.accessories) runState.accessories = [];
        runState.accessories.push(item);
        item._storedInBag = false;
      } else {
        runState.bag.unshift(item);
        if (item.isArtifact && !codex.artifactsFound.includes(item.name)) {
          codex.artifactsFound.push(item.name);
          saveCodex();
        }
      }
    });
    saveRun();
    if (currentBattle && currentBattle.syncAppearance) currentBattle.syncAppearance(runState);
    updateTopBar();

    const { chapterIdx, groupIdx, stageIdx } = stageIndexToCoords(stageNum);

    // 第 5 章第 40 关（表结局）：解封 4 大隐藏职业、隐藏第六章《原初星庭》与多周目日蚀异变！
    if (stageNum === 39) {
      codex.wins = (codex.wins || 0) + 1;
      codex.maxStageReached = Math.max(codex.maxStageReached || 0, 40);
      runState.maxUnlockedStage = Math.max(runState.maxUnlockedStage || 0, 40);
      saveCodex();
      saveRun();
      openFinalVictoryModal(goldEarned, false);
      return;
    }

    // v30.2 神域模式胜利结算：随机赐福 3 选 1 + 每 5 层里程碑必掉高阶饰品与额外碎片
    if (runState.endlessFloor && runState.endlessFloor > 0) {
      const floor = runState.endlessFloor;
      const isMilestone = floor % 5 === 0;
      let shardBonus = 10 + floor * 2;
      let milestoneInfo = null;
      if (isMilestone) {
        shardBonus += 25;
        if (!Array.isArray(codex.endlessMilestones)) codex.endlessMilestones = [];
        const isFirst = !codex.endlessMilestones.includes(floor);
        if (isFirst) codex.endlessMilestones.push(floor);
        let accItem = null;
        if (Loot && Loot.rollAccessory) {
          accItem = Loot.rollAccessory(5, true, runState);
          if (accItem) {
            if (!Array.isArray(runState.accessories)) runState.accessories = [];
            runState.accessories.push(accItem);
          }
        }
        milestoneInfo = {
          floor,
          bonusShards: 25,
          isFirst,
          accessoryName: accItem ? accItem.name : null,
          accessoryRarity: accItem ? (RARITIES[accItem.rarity] ? RARITIES[accItem.rarity].name : '') : '',
        };
      }
      runState.endlessBoons = window.Hakimi.normalizeEndlessBoonIds
        ? window.Hakimi.normalizeEndlessBoonIds(runState.endlessBoons)
        : (runState.endlessBoons || []);
      const boonChoiceIds = window.Hakimi.rollEndlessBoonChoices
        ? window.Hakimi.rollEndlessBoonChoices(runState.endlessBoons, 3)
        : pickRandomItems(ENDLESS_BOONS, 3).map((b) => b.id);
      if (boonChoiceIds.length === 0) {
        shardBonus += 15;
        runState.endlessBoonFullBonus = 15;
      } else {
        runState.endlessBoonFullBonus = 0;
      }
      codex.starShards = (codex.starShards || 0) + shardBonus;
      codex.bestEndlessFloor = Math.max(codex.bestEndlessFloor || 0, floor);
      runState.endlessFloor = floor;
      runState.endlessFloorCleared = true;
      runState.lastEndlessReward = shardBonus;
      runState.endlessMilestoneReward = milestoneInfo;
      runState.pendingEndlessBoonChoices = boonChoiceIds;
      runState.endlessBoonPickedThisFloor = boonChoiceIds.length === 0;
      saveCodex();
      saveRun();
      openFinalVictoryModal(goldEarned, true);
      return;
    }

    // 隐藏第六章第 44 关（6-4 真最终 BOSS）：触发 5 职业分支好莱坞真结局！
    if (stageNum === 43) {
      runState.completed = true;
      runState.maxUnlockedStage = Math.max(runState.maxUnlockedStage || 0, 44);
      codex.trueWins = (codex.trueWins || 0) + 1;
      codex.maxStageReached = 44;
      saveCodex();
      saveRun();
      openFinalVictoryModal(goldEarned, true);
      return;
    }

    const isChapterEnd = groupIdx === 1 && stageIdx === 3 && chapterIdx < 4;
    if (isChapterEnd && runState.pathIndices.length === chapterIdx) {
      runState.pendingAscensionDepth = chapterIdx;
      saveRun();
    }

    renderVictoryModal(
      stageNum, goldEarned, finalDrops,
      isChapterEnd && runState.pendingAscensionDepth !== null,
      xpEarned || 0, levelNotices, battleReport || { turns: 1, maxHit: 0, breaks: 0, parries: 0, hpRatio: 1, grade: 'S' }, preXpPct
    );
  }

  function renderVictoryHeroPreview(flash) {
    const canvas = $('result-hero-canvas');
    if (!canvas || !runState) return;
    const cls = CLASSES[runState.classId];
    const comp = window.Hakimi.computePlayerStats(runState);
    $('result-hero-title').textContent = `${runState.currentTitle} · 攻 ${comp.atk} / 血 ${comp.maxHp}`;
    Renderer.renderPreview(canvas, {
      color: cls.color, accent: cls.accent,
      eyeColor: (runState.visual && runState.visual.eyeColor) || cls.eyeColor,
      helmet: cls.helmet, weapon: cls.weapon,
      visual: runState.visual || {}, gearVisual: Renderer.buildGearVisual(runState),
      tier: runState.tier || 1, setAura: comp.activeSetAura || null,
      skin: comp.activeSkin || null, skinOverride: comp.skinOverride !== false,
      expression: 'victory', t: 0.7,
    });
    if (flash) {
      const stage = $('result-hero-stage');
      if (stage) {
        stage.classList.remove('equip-flash');
        void stage.offsetWidth;
        stage.classList.add('equip-flash');
        setTimeout(() => stage.classList.remove('equip-flash'), 420);
      }
    }
  }

  function renderVictoryModal(stageNum, goldEarned, drops, willAscend, xpEarned, levelNotices, report, preXpPct) {
    const defPanel = $('result-defeat-panel');
    if (defPanel) defPanel.classList.add('hidden');
    $('result-aaa-body').classList.remove('hidden');
    const epEl = $('result-story-epilogue');
    if (epEl) {
      const { chapterIdx, groupIdx, stageIdx } = stageIndexToCoords(stageNum);
      const st = CHAPTERS[chapterIdx].groups[groupIdx].stages[stageIdx];
      const bossId = st && st.isBoss ? st.enemies[0] : null;
      const drama = bossId && window.Hakimi.Story && window.Hakimi.Story.BOSS_DRAMA[bossId];
      if (drama && drama.death) {
        epEl.classList.remove('hidden');
        epEl.innerHTML = `
          <div class="se-speaker">🕯️ ${drama.speaker} · 临终遗言</div>
          <div class="se-death">${drama.death}</div>
          ${drama.revelation ? `<div class="se-rev">📜 ${drama.revelation}</div>` : ''}
        `;
      } else {
        epEl.classList.add('hidden');
      }
    }
    const seal = $('result-grade-seal');
    const grade = (report && report.grade) || 'S';
    seal.innerHTML = `<span>${grade}</span>`;
    seal.className = `victory-grade-seal grade-${grade}`;

    $('result-title').textContent = drops.some((d) => d.isArtifact) ? '传说神器突变降世' : '战斗胜利 · 战利品与战报结算';
    $('result-desc').textContent = `缴获金币 +${goldEarned} ｜ 经验 +${xpEarned || 0} ｜ 星辰碎片（星盘永久）已进账 ｜ 战利品 ${drops.length} 件`;

    // 单行紧凑暗金战绩条（不折行落单、零 Emoji）
    const hpPct = Math.round(((report && report.hpRatio) || 1) * 100);
    $('result-telemetry').innerHTML = `
      <span class="vt-chip">回合 <b>${report.turns || 1}</b></span>
      <span class="vt-chip">最高 <b>${report.maxHit || 0}</b></span>
      <span class="vt-chip">破防 <b>${report.breaks || 0}</b></span>
      <span class="vt-chip">弹反 <b>${report.parries || 0}</b></span>
      <span class="vt-chip is-hp">余血 <b>${hpPct}%</b></span>
    `;

    // 左侧：实时骑士立绘 + 动画经验条 + 升级快捷引导
    renderVictoryHeroPreview(false);
    const lv = runState.level || 1;
    const needXp = xpForNextLevel(lv);
    const targetPct = Math.min(100, ((runState.xp || 0) / needXp) * 100);
    $('result-lv-badge').textContent = `Lv.${lv}`;
    $('result-xp-nums').textContent = `${runState.xp || 0} / ${needXp} XP (+${xpEarned || 0})`;
    const fillEl = $('result-xp-fill');
    fillEl.style.transition = 'none';
    fillEl.style.width = `${levelNotices && levelNotices.length > 0 ? 0 : (preXpPct || 0)}%`;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        fillEl.style.transition = 'width 0.8s cubic-bezier(0.2, 0.9, 0.2, 1)';
        fillEl.style.width = `${targetPct}%`;
      });
    });

    const lvBanner = $('result-level-banner');
    const sp = runState.skillPoints || 0;
    const gainedLvCount = (levelNotices && levelNotices.length) || 0;
    if (gainedLvCount > 0 || sp > 0) {
      lvBanner.classList.remove('hidden');
      const lvText = gainedLvCount > 0
        ? `◆ 晋升至 <b>Lv.${lv}</b>（本次连升 ${gainedLvCount} 级 · 全属性提升 · 技能点 +${gainedLvCount}）`
        : `◆ 当前共有 <b>${sp}</b> 点未分配技能点`;
      lvBanner.innerHTML = `
        <div class="vlb-text">${lvText}</div>
        ${sp > 0 ? `<button id="btn-victory-go-skills" class="btn btn-gold btn-sm" style="width:100%">立刻研习技能（SP ${sp}）</button>` : ''}
      `;
      const goSk = $('btn-victory-go-skills');
      if (goSk) {
        goSk.onclick = () => {
          $('modal-result').classList.add('hidden');
          openSkillsModal();
        };
      }
    } else {
      lvBanner.classList.add('hidden');
    }

    // 右侧：光柱战利品卡（按品质从高到低排：神器→星辰→钻石→黄金→白银→青铜→黑铁）
    const lootWrap = $('result-loot-list');
    lootWrap.innerHTML = '';
    const sortedDrops = drops.slice().sort((a, b) => {
      const ra = a.isArtifact ? 99 : ((RARITIES[a.rarity] && RARITIES[a.rarity].rank) || 0);
      const rb = b.isArtifact ? 99 : ((RARITIES[b.rarity] && RARITIES[b.rarity].rank) || 0);
      if (rb !== ra) return rb - ra;
      return (b.kind === 'accessory' ? 0 : 1) - (a.kind === 'accessory' ? 0 : 1);
    });
    const gearDropUids = [];
    sortedDrops.forEach((item, idx) => {
      const r = RARITIES[item.rarity];
      const card = document.createElement('div');
      card.className = 'loot-card-aaa' + (item.isArtifact ? ' is-artifact' : '');
      card.style.borderColor = r.color;
      card.style.setProperty('--rc', r.color);
      card.style.animationDelay = `${Math.min(idx, 8) * 0.06}s`;

      const artHtml = ItemIcons.renderImgHtml(item, 'item-art-icon item-art-lg', 68);
      if (item.kind === 'accessory') {
        card.innerHTML = `
          ${artHtml}
          <div class="lca-body">
            <div class="lc-head"><span style="color:${r.color}">[${r.name}] ${item.name}</span><span class="lc-tag">${item.smartMatch ? '契合本职 · ' : ''}∞ 独立饰品已佩戴</span></div>
            <div class="lc-stats">${formatStatBrief(item.stats)}</div>
          </div>
        `;
      } else {
        gearDropUids.push(item.uid);
        const slotInfo = EQUIP_SLOTS.find((s) => s.id === item.slot);
        const curEq = runState.equipped[item.slot];
        const isBetter = !curEq || Loot.calcGearScore(item) > Loot.calcGearScore(curEq);
        const smartBadge = item.signatureFor
          ? '<span class="smart-loot-pill is-sig">职业专属核心</span>'
          : item.smartMatch
          ? '<span class="smart-loot-pill">契合本职</span>'
          : '';
        card.innerHTML = `
          ${artHtml}
          <div class="lca-body">
            <div class="lc-head">
              <span style="color:${r.color}">[${r.name}] ${item.name} ${smartBadge}</span>
              <span class="lc-set">${slotInfo.name} · ${item.setName}</span>
            </div>
            <div class="lc-stats">${formatStatBrief(item.stats)}</div>
            ${formatStatDeltaHtml(item, curEq)}
            ${(item.skills || []).map((s) => `<div class="lc-skill">${s.type === 'active' ? '◆' : '✦'} <b>${s.name}</b>：${s.desc}</div>`).join('')}
            <div class="lca-actions">
              <button class="btn btn-sm ${isBetter ? 'btn-gold' : 'btn-outline'} quick-eq-btn">${isBetter ? '推荐穿戴' : '穿戴替换'}</button>
              <button class="btn btn-sm btn-outline quick-sell-btn">售出 +${item.sell}金</button>
            </div>
          </div>
        `;
        const eqBtn = card.querySelector('.quick-eq-btn');
        const sellBtn = card.querySelector('.quick-sell-btn');
        eqBtn.addEventListener('click', () => {
          equipItemFromBag(item.uid);
          eqBtn.textContent = '已穿戴';
          eqBtn.disabled = true;
          sellBtn.disabled = true;
          sellBtn.style.opacity = '0.35';
          renderVictoryHeroPreview(true);
          updateTopBar();
        });
        sellBtn.addEventListener('click', () => {
          sellItemFromBag(item.uid);
          sellBtn.textContent = `已售 +${item.sell}金`;
          sellBtn.disabled = true;
          eqBtn.disabled = true;
          eqBtn.style.opacity = '0.35';
          card.style.opacity = '0.55';
          updateTopBar();
        });
      }
      lootWrap.appendChild(card);
    });

    // v29.0 结算页一键熔炼指定品质以下（保留神器，绝不误熔！）
    const sellLowBtn = $('btn-result-sell-low');
    const meltSel = $('result-melt-tier');
    const updateMeltBtnLabel = () => {
      const tierId = (meltSel && meltSel.value) || 'bronze';
      const maxRank = (RARITIES[tierId] && RARITIES[tierId].rank) || 2;
      const targets = drops.filter((d) => {
        if (!d || d.isArtifact || d.kind === 'accessory') return false;
        const rk = (RARITIES[d.rarity] && RARITIES[d.rarity].rank) || 0;
        const stillInBag = runState.bag.some((b) => b.uid === d.uid);
        return stillInBag && rk > 0 && rk <= maxRank;
      });
      sellLowBtn.classList.toggle('hidden', drops.filter((d) => !d.isArtifact && d.kind !== 'accessory').length === 0);
      sellLowBtn.disabled = targets.length === 0;
      sellLowBtn.textContent = targets.length > 0 ? `一键熔炼（${targets.length} 件）` : '无可熔炼项';
      return { maxRank, targets };
    };
    if (meltSel) meltSel.onchange = () => updateMeltBtnLabel();
    updateMeltBtnLabel();
    sellLowBtn.onclick = () => {
      const { maxRank, targets } = updateMeltBtnLabel();
      if (!targets.length) return;
      let earned = 0;
      let dustEarned = 0;
      targets.forEach((d) => {
        const idx = runState.bag.findIndex((b) => b.uid === d.uid);
        if (idx >= 0) {
          earned += runState.bag[idx].sell || 15;
          dustEarned += Loot.getDustYield(runState.bag[idx]);
          runState.bag.splice(idx, 1);
        }
      });
      if (earned > 0 || dustEarned > 0) {
        runState.gold += earned;
        runState.dust = (runState.dust || 0) + dustEarned;
        Audio.coin();
        saveRun();
        updateTopBar();
        sellLowBtn.textContent = `已熔炼 +${earned}金 +${dustEarned}尘`;
        sellLowBtn.disabled = true;
        lootWrap.querySelectorAll('.loot-card-aaa').forEach((c, i) => {
          const d = sortedDrops[i];
          const rk = (d && RARITIES[d.rarity] && RARITIES[d.rarity].rank) || 0;
          if (d && !d.isArtifact && d.kind !== 'accessory' && rk > 0 && rk <= maxRank) {
            c.style.opacity = '0.45';
            c.querySelectorAll('button').forEach((b) => (b.disabled = true));
          }
        });
      }
    };

    // ⚗️ 炼金术士专属：结算【炼金熔炉】（每次胜利随机刷新 3 份配方，可投入独家素材融出指定强力道具！）
    renderAlchemyFurnace(stageNum, true);

    const posterBtn = $('btn-result-poster');
    if (posterBtn) {
      posterBtn.classList.remove('hidden');
      posterBtn.textContent = '保存荣耀战绩海报';
      const { chapterIdx: cI, groupIdx: gI, stageIdx: sI } = stageIndexToCoords(stageNum);
      const stName = CHAPTERS[cI].groups[gI].stages[sI].name;
      posterBtn.onclick = async () => {
        Audio.click();
        posterBtn.textContent = '⏳ 生成海报中…';
        if (window.Hakimi.Poster) {
          await window.Hakimi.Poster.downloadBattlePoster(runState, stName, report, false);
          posterBtn.textContent = '◆ 海报已保存';
        }
      };
    }

    const primary = $('btn-result-primary');
    const nextSt = getNextStageNum(stageNum);
    const shouldEvent = !willAscend && (stageNum % 2 === 1) && !(runState.triggeredEvents || []).includes(stageNum) && stageNum < 39;
    if (willAscend) {
      primary.textContent = '开启章节升阶仪式（3选1）';
      primary.onclick = () => {
        checkBagOverflow(() => {
          $('modal-result').classList.add('hidden');
          openAscensionModal(runState.pendingAscensionDepth);
        });
      };
    } else if (shouldEvent) {
      primary.textContent = stageNum % 4 === 3 ? '前往远征篝火营地 (Space)' : '探索暗黑奇遇事件 (Space)';
      primary.onclick = () => {
        checkBagOverflow(() => {
          $('modal-result').classList.add('hidden');
          openEventModal(stageNum, nextSt);
        });
      };
    } else {
      primary.textContent = '继续下一关 (Space)';
      primary.onclick = () => checkBagOverflow(() => startStage(nextSt));
    }
    $('modal-result').classList.remove('hidden');
  }

  let currentFurnaceRecipes = [];
  function rollFurnaceRecipes() {
    const all = (window.Hakimi.ALCHEMY_RECIPES || []).slice();
    for (let i = all.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = all[i]; all[i] = all[j]; all[j] = tmp;
    }
    return all.slice(0, 3);
  }

  function renderAlchemyFurnace(stageNum, refreshPool, toastHtml) {
    const box = $('result-alchemy-furnace');
    if (!box) return;
    if (!runState || runState.classId !== 'alchemist') {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }
    if (!runState.alchemyMats) runState.alchemyMats = {};
    if (refreshPool || currentFurnaceRecipes.length === 0) {
      currentFurnaceRecipes = rollFurnaceRecipes();
    }
    const mats = window.Hakimi.ALCHEMY_MATERIALS || [];
    const matMap = {};
    mats.forEach((m) => (matMap[m.id] = m));
    const { chapterIdx } = stageIndexToCoords(stageNum || runState.currentStage || 0);

    const matPillsHtml = mats.map((m) => {
      const cnt = runState.alchemyMats[m.id] || 0;
      return `<span class="alc-mat-pill ${cnt > 0 ? 'has' : ''}" style="border-color:${cnt > 0 ? m.color : '#3b324a'}">${m.icon} ${m.name} <b>×${cnt}</b></span>`;
    }).join('');

    const cardsHtml = currentFurnaceRecipes.map((rec, idx) => {
      const reqEntries = Object.entries(rec.cost || {});
      const canCraft = reqEntries.every(([mid, need]) => (runState.alchemyMats[mid] || 0) >= need);
      const reqStr = reqEntries.map(([mid, need]) => {
        const m = matMap[mid] || { icon: '⚗️', name: mid };
        const have = runState.alchemyMats[mid] || 0;
        return `<span class="${have >= need ? 'alc-req-ok' : 'alc-req-lack'}">${m.icon}${m.name} ${have}/${need}</span>`;
      }).join(' + ');
      const rCol = (RARITIES[rec.rarity] && RARITIES[rec.rarity].color) || '#9ef01a';
      return `
        <div class="alc-recipe-card" style="border-color:${canCraft ? rCol : '#3e3550'}">
          <div class="alc-rec-head">
            <span class="alc-rec-name" style="color:${rCol}">${rec.icon} ${rec.name}</span>
            <button class="btn btn-sm ${canCraft ? 'btn-gold' : 'btn-muted'} alc-craft-btn" data-ridx="${idx}" ${canCraft ? '' : 'disabled'}>${canCraft ? '⚗️ 熔炼' : '素材不足'}</button>
          </div>
          <div class="alc-rec-desc">${rec.desc}</div>
          <div class="alc-rec-req">配方需求：${reqStr}</div>
        </div>
      `;
    }).join('');

    box.classList.remove('hidden');
    box.innerHTML = `
      <div class="alc-furnace-head">
        <span>⚗️ <b>炼金术士专属 · 结算炼金熔炉</b>（本关随机 3 配方）</span>
        <button id="btn-alc-reroll" class="btn btn-outline btn-sm" ${runState.gold >= 20 ? '' : 'disabled'}>🔄 刷新配方 (💰20)</button>
      </div>
      <div class="alc-mat-bar">${matPillsHtml}</div>
      ${toastHtml ? `<div class="alc-toast">${toastHtml}</div>` : ''}
      <div class="alc-recipe-grid">${cardsHtml}</div>
    `;

    const rerollBtn = $('btn-alc-reroll');
    if (rerollBtn) {
      rerollBtn.onclick = () => {
        if (runState.gold < 20) return;
        runState.gold -= 20;
        Audio.click();
        saveRun();
        updateTopBar();
        renderAlchemyFurnace(stageNum, true, '🔄 已刷新 3 份全新炼金配方！');
      };
    }

    box.querySelectorAll('.alc-craft-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rec = currentFurnaceRecipes[Number(btn.dataset.ridx)];
        if (!rec) return;
        const reqEntries = Object.entries(rec.cost || {});
        if (!reqEntries.every(([mid, need]) => (runState.alchemyMats[mid] || 0) >= need)) return;
        reqEntries.forEach(([mid, need]) => { runState.alchemyMats[mid] -= need; });

        let msg = '';
        if (rec.kind === 'permStat') {
          if (!runState.permBonus) runState.permBonus = { hp: 0, atk: 0, def: 0 };
          runState.permBonus[rec.stat] = (runState.permBonus[rec.stat] || 0) + rec.val;
          const lbl = rec.stat === 'atk' ? '永久攻击' : rec.stat === 'hp' ? '永久最大生命' : '永久防御';
          msg = `✨ 炼成【${rec.name}】！${lbl} +${rec.val}（已实时生效）！`;
          Audio.ascend();
          renderVictoryHeroPreview(true);
        } else if (rec.kind === 'potions') {
          const maxCap = 6;
          const parts = [];
          Object.entries(rec.grants || {}).forEach(([pid, add]) => {
            runState.potions[pid] = Math.min(maxCap, (runState.potions[pid] || 0) + add);
            parts.push(`${POTIONS[pid] ? POTIONS[pid].name : pid}+${add}`);
          });
          msg = `🧪 炼成【${rec.name}】！获得 ${parts.join('、')}！`;
          Audio.loot();
        } else if (rec.kind === 'gear') {
          const it = Loot.rollGuaranteedHighItem(chapterIdx, rec.minRank || 4, rec.artMult || 2.0, runState);
          runState.bag.unshift(it);
          if (it.isArtifact) {
            Audio.artifact();
            if (!codex.artifactsFound.includes(it.name)) {
              codex.artifactsFound.push(it.name);
              saveCodex();
            }
          } else {
            Audio.loot();
          }
          const rInfo = RARITIES[it.rarity];
          msg = `✨ 熔炼出【${rInfo.name}】<b>${it.name}</b>（${formatStatBrief(it.stats)}）— 已放入军械库行囊！`;
        } else if (rec.kind === 'accessory') {
          const acc = Loot.rollAccessory(chapterIdx, true, runState);
          runState.accessories.push(acc);
          Audio.ascend();
          renderVictoryHeroPreview(true);
          msg = `💍 熔炼出独立饰品【${acc.name}】（${formatStatBrief(acc.stats)}）— 已永久佩戴生效！`;
        } else if (rec.kind === 'dustGold') {
          runState.dust = (runState.dust || 0) + (rec.dust || 100);
          runState.gold += (rec.gold || 60);
          Audio.coin();
          msg = `⚡ 提纯成功！获得 ✨ 星魂粉尘 +${rec.dust}、💰 金币 +${rec.gold}！`;
        }
        saveRun();
        updateTopBar();
        if (currentBattle && currentBattle.syncAppearance) currentBattle.syncAppearance(runState);
        renderAlchemyFurnace(stageNum, false, msg);
      });
    });
  }

  function handleStageDefeat(stageMut, defeatInfo) {
    saveRun();
    const curStage = (runState && runState.currentStage) || 0;
    const { chapterIdx } = stageIndexToCoords(curStage);
    const mult = stageMut && stageMut.shardMult ? stageMut.shardMult : 1;
    // 防 1 秒送死白刷星盘：至少坚持满 2 回合，或削减任一非虫卵敌方 ≥ 15% 血量才发放安慰星辰碎片！
    const qualified = !defeatInfo || (defeatInfo.turns || 0) >= 2 || (defeatInfo.maxEnemyLostRatio || 0) >= 0.15;
    const consolShards = qualified ? Math.round((4 + chapterIdx * 2) * mult) : 0;
    if (consolShards > 0) {
      codex.starShards = (codex.starShards || 0) + consolShards;
      saveCodex();
    }
    const seal = $('result-grade-seal');
    seal.textContent = '✕';
    seal.className = 'victory-grade-seal grade-F';
    const isAbyssKill = currentBattle && currentBattle.state.erosionStacks >= 15;
    $('result-title').textContent = isAbyssKill ? '☠️ 深渊 15 层湮灭战败' : '💀 骑士重伤撤退';

    const cls = CLASSES[runState.classId];
    const cyc = getCycleCount();
    const cycTag = cyc >= 2 ? `第 ${cyc + 1} 周目 · 双重异变` : cyc === 1 ? '二周目 · 日蚀异变' : '一周目 · 经典征途';
    $('result-desc').textContent = qualified
      ? `【${cls.name} · Lv.${runState.level || 1}】${cycTag} — 金币、装备与饰品 100% 保留，已获安慰 ✨星辰碎片 +${consolShards}！`
      : `【${cls.name} · Lv.${runState.level || 1}】${cycTag} — 本场未满 2 回合且削血不足 15%，未发放安慰星辰碎片（坚持作战即可领取！金币装备仍 100% 保留）`;
    $('result-telemetry').innerHTML = `
      <span class="vt-chip">✨ 本场碎片 <b>${consolShards > 0 ? `+${consolShards}` : '0（未满2回合）'}</b></span>
      <span class="vt-chip">🌌 累计碎片 <b>${codex.starShards}</b></span>
      <span class="vt-chip">💰 保留金币 <b>${runState.gold || 0}</b></span>
    `;

    const epEl = $('result-story-epilogue');
    if (epEl) epEl.classList.add('hidden');
    const posterBtn = $('btn-result-poster');
    if (posterBtn) posterBtn.classList.add('hidden');
    $('result-aaa-body').classList.add('hidden');
    $('result-loot-list').innerHTML = '';
    const alcBox = $('result-alchemy-furnace');
    if (alcBox) alcBox.classList.add('hidden');

    // 重做战败复盘引导卡（星盘永久变强 / 宿敌复仇 / 智能掉落刷装 / 返回初始页重开）
    const defPanel = $('result-defeat-panel');
    if (defPanel) {
      const nem = runState && runState.nemesis && runState.nemesis.stageNum === curStage ? runState.nemesis : null;
      const astNodes = window.Hakimi.ASTROLABE_NODES || [];
      const canBuyAst = astNodes.some((n) => {
        const lv = (codex.astrolabe && codex.astrolabe[n.id]) || 0;
        return lv < n.maxLv && (codex.starShards || 0) >= window.Hakimi.getAstrolabeCost(n, lv);
      });
      const prof = Loot.getClassLootProfile ? Loot.getClassLootProfile(runState) : null;
      const tacticTip = isAbyssKill
        ? '深渊侵蚀满 15 层会穿透复活必死：攒满 5 战魂按【V 超载】可立即逆转净化 -2 层侵蚀！'
        : nem
        ? `击败你的敌人已晋升为【${nem.title}】（血+25% 攻+15%）：再战斩杀必爆双倍金币 + 额外高阶神装！`
        : '敌方大招蓄力时按【G 铁壁弹反】可减伤 55% + 狂削 2 点韧性直接 BREAK 打断！';
      defPanel.innerHTML = `
        <div class="def-grid">
          <div class="def-card">
            <div class="def-kicker">🌌 永夜星盘传承</div>
            <div class="def-txt">当前持有 <b>✨ ${codex.starShards}</b> 星辰碎片。${canBuyAst ? '<span style="color:#ffd166">已足够点亮新星核，永久强化全职业属性！</span>' : '继续征战积累碎片即可点亮星核。'}</div>
          </div>
          <div class="def-card">
            <div class="def-kicker">⚔️ 破局与复仇建议</div>
            <div class="def-txt">${tacticTip}</div>
          </div>
          <div class="def-card">
            <div class="def-kicker">🎯 智能职业掉落</div>
            <div class="def-txt">当前【${prof ? prof.label : cls.name}】享受 65% 本职偏好装备倾斜，可点【🗺️ 地图】回前关刷神装或去【⚒️ 神炉】+10 淬炼再战！</div>
          </div>
        </div>
      `;
      defPanel.classList.remove('hidden');
    }

    const inEndless = !!(runState && runState.endlessFloor > 0);
    $('btn-result-primary').textContent = inEndless
      ? `重战神域第 ${runState.endlessFloor} 层 (Space)`
      : '⚔️ 重战当前关卡 (Space)';
    $('btn-result-primary').onclick = () => startStage(runState.currentStage, inEndless);
    $('modal-result').classList.remove('hidden');
  }


  // ---- 大型独立弹窗模块桥接（全部实现位于 js/ui_modals.js） ----
  const Merchant = window.Hakimi.createMerchantController
    ? window.Hakimi.createMerchantController({
        getRunState: () => runState,
        getBattle: () => currentBattle,
        getCodex: () => codex,
        saveRun,
        saveCodex,
        updateTopBar,
      })
    : null;
  const Modals = window.Hakimi.createUIModals({
    $,
    getRunState: () => runState,
    getBattle: () => currentBattle,
    getCodex: () => codex,
    saveRun,
    saveCodex,
    updateTopBar,
    renderBattleControls,
    startStage,
    grantExperience,
    hideTooltip,
    isSanctumUnlocked,
    isEndlessUnlocked,
    canRunEnterEndless,
    enterEndlessFromMenu,
    getNextStageNum,
    openPrologueCinema,
    closeAllModals,
    renderFurnaceSkinsTab: Merchant ? (el) => Merchant.renderFurnaceSkinsTab(el) : null,
  });
  const {
    openAstrolabeModal,
    openSaveCodeModal,
    equipItemFromBag,
    sellItemFromBag,
    autoEquipBest,
    sellLowRarityBag,
    openEquipModal,
    openAscensionModal,
    openShopModal,
    renderShopContent,
    openEventModal,
    openMapModal,
    openCodexModal,
    renderCodexContent,
    openFinalVictoryModal,
    openSkillsModal,
    checkBagOverflow,
  } = Modals;

  function closeAllModals() {
    hideTooltip();
    ['modal-result', 'modal-equip', 'modal-skills', 'modal-shop', 'modal-ascend', 'modal-map', 'modal-codex', 'modal-final', 'modal-event', 'modal-astrolabe', 'modal-savecode', 'modal-chapter-intro', 'modal-merchant', 'modal-custom-skin', 'modal-picker'].forEach((id) => {
      const el = $(id);
      if (el) el.classList.add('hidden');
    });
  }

  function init() {
    // 浏览器首次点击/按键即刻唤醒《哈基米圣殿交响序曲》
    const unlockOnce = () => {
      if (Audio.unlock) Audio.unlock();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    // v27.6 30 分钟强制护眼休整系统（28 分钟温和预告 + 30 分钟居中锁屏 3 分钟倒计时，刷新不重置）
    const eyeModal = $('eyecare-modal');
    const eyeOk = $('btn-eyecare-ok');
    const eyeCountdown = $('eyecare-countdown');
    const eyeBarFill = $('eyecare-bar-fill');
    const eyePrewarn = $('eyecare-prewarn');
    const eyePrewarnOk = $('btn-eyecare-prewarn-ok');
    if (eyeModal && eyeOk && eyeCountdown) {
      const PLAY_LIMIT_MS = 30 * 60 * 1000;
      const PREWARN_MS = 28 * 60 * 1000;
      const REST_DURATION_MS = 3 * 60 * 1000;
      const KEY_PLAY = 'hakimi_eyecare_play_ms';
      const KEY_UNLOCK = 'hakimi_eyecare_unlock_at';

      let eyeLocked = false;
      let prewarnShown = false;
      let restTickTimer = null;
      let playMs = 0;
      try { playMs = Math.max(0, Number(localStorage.getItem(KEY_PLAY)) || 0); } catch {}
      let lastTickTs = Date.now();

      if (eyePrewarn && eyePrewarnOk) {
        eyePrewarnOk.addEventListener('click', () => {
          Audio.click();
          eyePrewarn.classList.add('hidden');
        });
      }

      const fmtClock = (ms) => {
        const totalSec = Math.max(0, Math.ceil(ms / 1000));
        const mm = String(Math.floor(totalSec / 60)).padStart(2, '0');
        const ss = String(totalSec % 60).padStart(2, '0');
        return `${mm}:${ss}`;
      };

      // 锁屏期间在捕获阶段拦截一切键盘快捷键，防止通过键盘继续游玩
      window.addEventListener('keydown', (e) => {
        if (!eyeLocked) return;
        e.preventDefault();
        e.stopImmediatePropagation();
      }, true);

      const enterEyeCareLock = (unlockAtTs) => {
        eyeLocked = true;
        if (eyePrewarn) eyePrewarn.classList.add('hidden');
        try { localStorage.setItem(KEY_UNLOCK, String(unlockAtTs)); } catch {}
        eyeModal.classList.remove('hidden');

        const updateRestClock = () => {
          const rem = unlockAtTs - Date.now();
          if (rem <= 0) {
            eyeCountdown.textContent = '00:00';
            if (eyeBarFill) eyeBarFill.style.width = '100%';
            eyeOk.disabled = false;
            eyeOk.textContent = '护眼休整完成 · 重返圣殿';
            if (restTickTimer) {
              clearInterval(restTickTimer);
              restTickTimer = null;
            }
            return;
          }
          const clockStr = fmtClock(rem);
          eyeCountdown.textContent = clockStr;
          if (eyeBarFill) {
            const pct = Math.min(100, Math.max(0, ((REST_DURATION_MS - rem) / REST_DURATION_MS) * 100));
            eyeBarFill.style.width = `${pct.toFixed(1)}%`;
          }
          eyeOk.disabled = true;
          eyeOk.textContent = `护眼休整中 · 剩余 ${clockStr} 后可继续`;
        };

        updateRestClock();
        if (restTickTimer) clearInterval(restTickTimer);
        restTickTimer = setInterval(updateRestClock, 500);
      };

      eyeOk.addEventListener('click', () => {
        if (eyeOk.disabled) return;
        Audio.click();
        eyeLocked = false;
        prewarnShown = false;
        playMs = 0;
        lastTickTs = Date.now();
        try {
          localStorage.removeItem(KEY_UNLOCK);
          localStorage.setItem(KEY_PLAY, '0');
        } catch {}
        eyeModal.classList.add('hidden');
      });

      // 若页面刷新前正处于 3 分钟强制休整期内，立刻恢复锁屏倒计时
      let savedUnlockAt = 0;
      try { savedUnlockAt = Number(localStorage.getItem(KEY_UNLOCK)) || 0; } catch {}
      if (savedUnlockAt > Date.now()) {
        enterEyeCareLock(savedUnlockAt);
      } else {
        try { localStorage.removeItem(KEY_UNLOCK); } catch {}
      }

      // 每 5 秒累计活跃游玩时长（仅页面可见且未锁屏时累加），28 分钟预告、30 分钟强制锁屏 3 分钟
      setInterval(() => {
        const now = Date.now();
        if (!eyeLocked && !document.hidden) {
          const delta = Math.min(15000, Math.max(0, now - lastTickTs));
          playMs += delta;
          try { localStorage.setItem(KEY_PLAY, String(playMs)); } catch {}
          if (playMs >= PREWARN_MS && playMs < PLAY_LIMIT_MS && !prewarnShown && eyePrewarn) {
            prewarnShown = true;
            eyePrewarn.classList.remove('hidden');
          }
          if (playMs >= PLAY_LIMIT_MS) {
            enterEyeCareLock(now + REST_DURATION_MS);
          }
        }
        lastTickTs = now;
      }, 5000);
    }

    const btnTitleCont = $('btn-title-continue');
    if (btnTitleCont) {
      btnTitleCont.addEventListener('click', () => {
        if (Audio.unlock) Audio.unlock();
        resumeRun();
      });
    }
    const btnTitleEndless = $('btn-title-endless');
    if (btnTitleEndless) {
      btnTitleEndless.addEventListener('click', () => {
        if (Audio.unlock) Audio.unlock();
        enterEndlessFromMenu(false);
      });
    }
    const btnTitleNew = $('btn-title-new');
    if (btnTitleNew) {
      btnTitleNew.addEventListener('click', () => {
        if (Audio.unlock) Audio.unlock();
        if (window.Hakimi.IntroCinema) {
          codex.prologueSeen = true;
          saveCodex();
          window.Hakimi.IntroCinema.play(() => {
            Audio.horn();
            showScreen('select');
          });
        } else {
          Audio.horn();
          showScreen('select');
        }
      });
    }
    const btnTitleCodex = $('btn-title-codex');
    if (btnTitleCodex) {
      btnTitleCodex.addEventListener('click', () => {
        if (Audio.unlock) Audio.unlock();
        openCodexModal();
      });
    }
    const btnTitlePrologue = $('btn-title-prologue');
    if (btnTitlePrologue) {
      btnTitlePrologue.addEventListener('click', () => {
        if (Audio.unlock) Audio.unlock();
        if (window.Hakimi.IntroCinema) {
          window.Hakimi.IntroCinema.play();
        } else {
          openPrologueCinema();
        }
      });
    }
    const btnIntroPrev = $('btn-intro-prev');
    if (btnIntroPrev) {
      btnIntroPrev.addEventListener('click', () => {
        Audio.click();
        if (window.Hakimi.IntroCinema) window.Hakimi.IntroCinema.prevScene();
      });
    }
    const btnIntroPause = $('btn-intro-pause');
    if (btnIntroPause) {
      btnIntroPause.addEventListener('click', () => {
        Audio.click();
        if (window.Hakimi.IntroCinema) window.Hakimi.IntroCinema.togglePause();
      });
    }
    const btnIntroNext = $('btn-intro-next');
    if (btnIntroNext) {
      btnIntroNext.addEventListener('click', () => {
        Audio.click();
        if (window.Hakimi.IntroCinema) window.Hakimi.IntroCinema.nextScene();
      });
    }
    const btnIntroSkip = $('btn-intro-skip');
    if (btnIntroSkip) {
      btnIntroSkip.addEventListener('click', () => {
        Audio.click();
        if (window.Hakimi.IntroCinema) window.Hakimi.IntroCinema.stop();
      });
    }
    const btnCycleTarget = $('btn-cycle-target');
    if (btnCycleTarget) {
      btnCycleTarget.addEventListener('click', () => {
        if (currentBattle && currentBattle.cycleTarget) currentBattle.cycleTarget();
      });
    }
    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Tab' && currentBattle && currentBattle.state && currentBattle.state.running && !$('screen-battle').classList.contains('hidden')) {
        ev.preventDefault();
        if (currentBattle.cycleTarget) currentBattle.cycleTarget();
      }
    });
    const btnTouchInspect = $('btn-touch-inspect');
    if (btnTouchInspect) {
      btnTouchInspect.addEventListener('click', () => {
        touchInspectMode = !touchInspectMode;
        Audio.click();
        btnTouchInspect.classList.toggle('active', touchInspectMode);
        btnTouchInspect.textContent = touchInspectMode ? 'ⓘ 查技能中' : 'ⓘ 详情';
        if (!touchInspectMode) hideTooltip();
      });
    }
    const btnProNext = $('btn-pro-next');
    if (btnProNext) btnProNext.addEventListener('click', advancePrologue);
    const btnProSkip = $('btn-pro-skip');
    if (btnProSkip) btnProSkip.addEventListener('click', () => { Audio.click(); closePrologueCinema(); });
    const tabStory = $('tab-codex-story');
    if (tabStory) {
      tabStory.addEventListener('click', () => {
        Audio.click();
        Modals.setCodexTab('story');
        renderCodexContent();
      });
    }
    const btnBackTitle = $('btn-back-title');
    if (btnBackTitle) {
      btnBackTitle.addEventListener('click', () => {
        Audio.click();
        showScreen('title');
      });
    }

    $('btn-start-expedition').addEventListener('click', () => {
      if (!isClassUnlocked(selectedClassId)) return;
      Audio.horn();
      startNewRun(selectedClassId);
    });

    // 作者/验收快捷调试口：标题页左下角 VER. 18.0 连续点击 5 下，切换全解封测试态 / 正常阶梯解封态！
    const verBadge = $('title-ver-badge');
    if (verBadge) {
      let verClicks = 0;
      let verTimer = null;
      verBadge.addEventListener('click', (e) => {
        e.stopPropagation();
        verClicks++;
        if (verTimer) clearTimeout(verTimer);
        verTimer = setTimeout(() => { verClicks = 0; }, 2200);
        if (verClicks >= 5) {
          verClicks = 0;
          codex.devUnlockAll = !codex.devUnlockAll;
          saveCodex();
          Audio.ascend();
          const toast = $('title-dev-toast');
          if (toast) {
            toast.classList.remove('hidden');
            toast.textContent = codex.devUnlockAll
              ? '🔓 开发者全解封态已开启：10 大职业 + 隐藏第六章《原初星庭》+ 二周目日蚀异变已解封！'
              : '🔒 已恢复正常玩家进度（一周目 6 初始职业无异变；首通第 5 章后解封 4 隐藏职业、第六章与多周目异变）。';
            setTimeout(() => toast.classList.add('hidden'), 3600);
          }
        }
      });
    }
    $('cinematic-overlay').addEventListener('click', () => {
      $('cinematic-overlay').classList.add('hidden');
    });
    const guardBtn = $('btn-guard-stance');
    guardBtn.addEventListener('mouseenter', () =>
      showTooltip(
        '🛡️ 骑士铁壁架势（精准格挡反击）',
        '反制技 · 冷却 1 回合 [快捷键 G]',
        '本回合减伤 55%（大幅克制血族吸血）、获 14% 护盾、全主动技能冷却 -1；受敌攻击时立即触发【精准弹反】，反斩 85% 伤害、狂削 2 点韧性并获 +2 战魂！'
      )
    );
    guardBtn.addEventListener('mouseleave', hideTooltip);
    guardBtn.addEventListener('click', () => {
      if (touchInspectMode) {
        showTooltip(
          '🛡️ 骑士铁壁架势（精准格挡反击）',
          '反制技 · 冷却 1 回合 [快捷键 G]',
          '本回合减伤 55%（克制血族吸血）+ 100% 免疫并将魔族随机魔咒原样弹回魔族脸上！受击触发精准弹反削 2 韧性并 +2 战魂！'
        );
        return;
      }
      hideTooltip();
      if (currentBattle) currentBattle.executePlayerAction('guard');
    });
    $('btn-skills').addEventListener('click', openSkillsModal);
    $('btn-resume').addEventListener('click', resumeRun);
    $('btn-codex-home').addEventListener('click', openCodexModal);
    $('btn-codex-battle').addEventListener('click', openCodexModal);
    $('tab-codex-tree').addEventListener('click', () => {
      Audio.click();
      Modals.setCodexTab('tree');
      renderCodexContent();
    });
    $('tab-codex-art').addEventListener('click', () => {
      Audio.click();
      Modals.setCodexTab('art');
      renderCodexContent();
    });
    $('btn-equip').addEventListener('click', openEquipModal);
    $('btn-auto-equip').addEventListener('click', autoEquipBest);
    $('btn-sell-low').addEventListener('click', sellLowRarityBag);
    $('btn-shop').addEventListener('click', () => openShopModal('forge'));
    $('tab-shop-forge').addEventListener('click', () => {
      Audio.click();
      Modals.setShopTab('forge');
      renderShopContent();
    });
    $('tab-shop-enhance').addEventListener('click', () => {
      Audio.click();
      Modals.setShopTab('enhance');
      renderShopContent();
    });
    $('tab-shop-reforge').addEventListener('click', () => {
      Audio.click();
      Modals.setShopTab('reforge');
      renderShopContent();
    });
    if (Merchant) {
      Merchant.bindEvents();
      ['btn-merchant-home', 'btn-merchant'].forEach((id) => {
        const el = $(id);
        if (el) el.addEventListener('click', () => Merchant.openMerchantModal('wheel'));
      });
      const btnResMerc = $('btn-result-merchant');
      if (btnResMerc) {
        btnResMerc.addEventListener('click', () => {
          $('modal-result').classList.add('hidden');
          Merchant.openMerchantModal('wheel');
        });
      }
    }
    $('btn-result-equip').addEventListener('click', () => {
      $('modal-result').classList.add('hidden');
      openEquipModal();
    });
    $('btn-result-shop').addEventListener('click', () => {
      $('modal-result').classList.add('hidden');
      openShopModal('forge');
    });
    const btnResTitle = $('btn-result-title');
    if (btnResTitle) {
      btnResTitle.addEventListener('click', () => {
        Audio.click();
        closeAllModals();
        showScreen('title');
      });
    }
    const btnResAst = $('btn-result-astrolabe');
    if (btnResAst) {
      btnResAst.addEventListener('click', () => {
        $('modal-result').classList.add('hidden');
        openAstrolabeModal();
      });
    }
    ['btn-title-astrolabe', 'btn-astrolabe-home', 'btn-astrolabe'].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener('click', openAstrolabeModal);
    });
    ['btn-savecode', 'btn-savecode-title'].forEach((id) => {
      const el = $(id);
      if (el) el.addEventListener('click', openSaveCodeModal);
    });
    // 📱 手机竖屏顶栏折叠抽屉控制（点 ☰ 展开，点菜单项或外部区域自动收起）
    const mobileMenuBtn = $('btn-mobile-menu');
    const secDock = $('hud-secondary-dock');
    if (mobileMenuBtn && secDock) {
      mobileMenuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        Audio.click();
        secDock.classList.toggle('is-open');
      });
      secDock.querySelectorAll('button').forEach((b) => {
        b.addEventListener('click', () => {
          secDock.classList.remove('is-open');
        });
      });
      document.addEventListener('click', (e) => {
        if (secDock.classList.contains('is-open') && !secDock.contains(e.target) && e.target !== mobileMenuBtn) {
          secDock.classList.remove('is-open');
        }
      });
    }
    const btnCopySave = $('btn-savecode-copy');
    if (btnCopySave) {
      btnCopySave.addEventListener('click', async () => {
        const expEl = $('savecode-export-area');
        const msgEl = $('savecode-copy-msg');
        if (!expEl) return;
        expEl.select();
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(expEl.value);
          } else {
            document.execCommand('copy');
          }
          Audio.coin();
          if (msgEl) { msgEl.textContent = '✅ 存档码已复制到剪贴板，可发给手机或其他电脑！'; msgEl.classList.remove('is-err'); }
        } catch (err) {
          if (msgEl) { msgEl.textContent = '⚠️ 请手动按 Ctrl+C 复制上方文本框内容'; msgEl.classList.add('is-err'); }
        }
      });
    }
    const btnImpSave = $('btn-savecode-import');
    if (btnImpSave) {
      btnImpSave.addEventListener('click', () => {
        const impEl = $('savecode-import-area');
        const msgEl = $('savecode-import-msg');
        try {
          const parsed = decodeSaveCode(impEl ? impEl.value : '');
          codex = Object.assign(
            { unlockedClasses: ['heavy'], unlockedEvos: [], artifactsFound: [], wins: 0, trueWins: 0, maxStageReached: 0, devUnlockAll: false, starShards: 0, astrolabe: {} },
            parsed.codex
          );
          if (!codex.astrolabe) codex.astrolabe = {};
          saveCodex();
          if (parsed.run) {
            runState = parsed.run;
            if (runState.rushMode) runState.rushMode = false;
            saveRun();
          } else {
            runState = null;
            clearRun();
          }
          Audio.ascend();
          closeAllModals();
          if (runState) {
            showScreen('battle');
            if ((runState.endlessFloor || 0) > 0) {
              if (runState.endlessFloorCleared) window.Hakimi.startEndlessRiftFloor(runState.endlessFloor + 1);
              else startStage(runState.currentStage, true);
            } else {
              startStage(runState.currentStage || 0);
            }
          } else {
            showScreen('title');
          }
        } catch (err) {
          if (Audio.click) Audio.click();
          if (msgEl) {
            msgEl.textContent = `❌ 导入失败：${err.message || '存档码无效'}`;
            msgEl.classList.add('is-err');
          }
        }
      });
    }
    $('btn-map').addEventListener('click', openMapModal);
    $('btn-new-run').addEventListener('click', () => {
      Audio.click();
      showScreen('select');
    });
    $('btn-final-new').addEventListener('click', () => {
      clearRun();
      closeAllModals();
      showScreen('select');
    });
    $('btn-final-keep').addEventListener('click', () => {
      if (runState && window.Hakimi.clearEndlessState) {
        window.Hakimi.clearEndlessState(runState);
        saveRun();
      }
      closeAllModals();
      openMapModal();
    });
    $('btn-speed').addEventListener('click', () => {
      if (!runState) return;
      runState.battleSpeed = runState.battleSpeed >= 2 ? 1 : runState.battleSpeed >= 1.5 ? 2 : 1.5;
      if (currentBattle) currentBattle.setSpeed(runState.battleSpeed);
      saveRun();
      updateTopBar();
      Audio.click();
    });
    ['btn-mute', 'btn-mute-home', 'btn-mute-title'].forEach((id) => {
      const el = $(id);
      if (el) {
        el.addEventListener('click', () => {
          Audio.toggleMute();
          syncAudioButtons();
        });
      }
    });
    ['btn-bgm', 'btn-bgm-home', 'btn-bgm-title'].forEach((id) => {
      const el = $(id);
      if (el) {
        el.addEventListener('click', () => {
          Audio.toggleBgm();
          syncAudioButtons();
        });
      }
    });

    function restoreResultIfBattleEnded() {
      if (
        currentBattle &&
        (currentBattle.state.phase === 'won' || currentBattle.state.phase === 'lost') &&
        $('modal-ascend').classList.contains('hidden') &&
        $('modal-event').classList.contains('hidden') &&
        $('modal-final').classList.contains('hidden')
      ) {
        if (currentBattle.state.phase === 'won') {
          renderVictoryHeroPreview(false);
          const goSk = $('btn-victory-go-skills');
          if (goSk) {
            const sp = (runState && runState.skillPoints) || 0;
            if (canSpendAnySkillPoint(runState)) goSk.textContent = `⚡ 立刻强化技能（SP ${sp}）`;
            else {
              goSk.classList.add('hidden');
              const banner = $('result-level-banner');
              if (banner && banner.textContent.includes('未分配技能点')) {
                banner.innerHTML = '<div>✅ 技能强化已完成！战力已实时更新</div>';
              }
            }
          }
        }
        $('modal-result').classList.remove('hidden');
      }
    }

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-close-modal');
        $(target).classList.add('hidden');
        if (['modal-shop', 'modal-equip', 'modal-skills', 'modal-map', 'modal-codex', 'modal-astrolabe', 'modal-savecode'].includes(target)) {
          restoreResultIfBattleEnded();
        }
      });
    });

    window.addEventListener('keydown', (e) => {
      if (window.Hakimi.IntroCinema && window.Hakimi.IntroCinema.isRunning()) {
        if (e.key === 'Escape') {
          e.preventDefault();
          window.Hakimi.IntroCinema.stop();
        } else if (e.key === 'ArrowRight' || e.code === 'Enter') {
          e.preventDefault();
          window.Hakimi.IntroCinema.nextScene();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          window.Hakimi.IntroCinema.prevScene();
        } else if (e.code === 'Space') {
          e.preventDefault();
          window.Hakimi.IntroCinema.togglePause();
        }
        return;
      }
      const proOv = $('prologue-overlay');
      if (proOv && !proOv.classList.contains('hidden')) {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          advancePrologue();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          closePrologueCinema();
        }
        return;
      }
      if ($('screen-battle').classList.contains('hidden')) return;
      if (!$('modal-result').classList.contains('hidden')) {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          $('btn-result-primary').click();
        }
        return;
      }
      if (
        !$('modal-shop').classList.contains('hidden') ||
        !$('modal-equip').classList.contains('hidden') ||
        !$('modal-skills').classList.contains('hidden') ||
        !$('modal-ascend').classList.contains('hidden') ||
        !$('modal-map').classList.contains('hidden') ||
        !$('modal-codex').classList.contains('hidden') ||
        !$('modal-event').classList.contains('hidden') ||
        !$('modal-astrolabe').classList.contains('hidden') ||
        !$('modal-savecode').classList.contains('hidden')
      ) {
        if (e.key === 'Escape' && $('modal-ascend').classList.contains('hidden') && $('modal-event').classList.contains('hidden')) {
          closeAllModals();
          restoreResultIfBattleEnded();
        }
        return;
      }
      if (!currentBattle) return;
      if ((currentBattle.state.phase === 'won' || currentBattle.state.phase === 'lost') && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        restoreResultIfBattleEnded();
        return;
      }
      if (currentBattle.state.phase !== 'player') return;
      if (e.key === '1') currentBattle.executePlayerAction('basic');
      else if (e.key === '2') currentBattle.executePlayerAction('skill', 0);
      else if (e.key === '3') currentBattle.executePlayerAction('skill', 1);
      else if (e.key === '4') currentBattle.executePlayerAction('skill', 2);
      else if (e.key.toLowerCase() === 'g') currentBattle.executePlayerAction('guard');
      else if (e.key.toLowerCase() === 'v') currentBattle.toggleOvercharge();
      else if (e.key.toLowerCase() === 'q') currentBattle.usePotion('heal');
      else if (e.key.toLowerCase() === 'w') currentBattle.usePotion('shield');
      else if (e.key.toLowerCase() === 'e') currentBattle.usePotion('haste');
      else if (e.key.toLowerCase() === 'r') currentBattle.usePotion('fury');
      else if (e.key.toLowerCase() === 't') currentBattle.usePotion('venom');
    });

    showScreen('title');
  }

  return { init };
})();

window.addEventListener('DOMContentLoaded', () => {
  window.Hakimi.App.init();
});
