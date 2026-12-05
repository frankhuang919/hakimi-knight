// 哈基米骑士 2.0 - 主控、独立血统进化、18套装共鸣、15神器技能、无上限饰品与爆装界面
window.Hakimi = window.Hakimi || {};

window.Hakimi.computePlayerStats = function (runState) {
  const { CLASSES, EQUIP_SETS, getEvolutionChoices, applySkillMastery } = window.Hakimi;
  const cls = CLASSES[runState.classId];

  const lv = runState.level || 1;
  const stats = {
    maxHp: cls.stats.hp + (lv - 1) * 14,
    atk: cls.stats.atk + (lv - 1) * 3,
    def: cls.stats.def + (lv - 1) * 1,
    crit: cls.stats.crit,
    dodge: cls.stats.dodge,
    startShield: 0,
    skillDmgBonus: 0,
    gearLifesteal: 0,
  };

  const skills = cls.skills.map((s) => ({
    id: s.id, name: s.name, icon: s.icon, cd: s.cd, target: s.target, desc: s.desc,
    effect: Object.assign({}, s.effect),
  }));

  const passive = {};
  const gearActiveSkills = [];
  const gearPassiveList = [];

  function mergePassive(src) {
    if (!src) return;
    Object.entries(src).forEach(([k, v]) => {
      if (k === 'critBonus') stats.crit += v;
      else if (typeof v === 'boolean') passive[k] = v;
      else if (k === 'maxMinions' || k === 'startMinions') passive[k] = Math.max(passive[k] || 0, v);
      else if (k === 'armorPen' || k === 'abyssResist') passive[k] = Math.min(1, (passive[k] || 0) + v);
      else passive[k] = (passive[k] || 0) + v;
    });
  }

  // 1. 叠加独立分叉进化树血统加成
  const path = runState.pathIndices || [];
  for (let depth = 0; depth < path.length; depth++) {
    const choices = getEvolutionChoices(runState.classId, path.slice(0, depth));
    const picked = choices[path[depth]];
    if (!picked) continue;
    if (picked.bonuses) {
      stats.maxHp += picked.bonuses.hp || 0;
      stats.atk += picked.bonuses.atk || 0;
      stats.def += picked.bonuses.def || 0;
      stats.crit += picked.bonuses.crit || 0;
      stats.dodge += picked.bonuses.dodge || 0;
    }
    if (picked.skillUpgrade) {
      const up = picked.skillUpgrade;
      const tgt = skills[up.index];
      if (tgt) {
        tgt.name = up.name;
        tgt.desc = up.desc;
        tgt.effect = Object.assign({}, up.effect);
        tgt.upgraded = true;
      }
    }
    mergePassive(picked.passiveUpgrade);
  }

  // 1.5 应用技能研习等级（Lv.0 锁定未学，Lv.1 ~ Lv.5 沿职业体系逐级进阶！）
  const skLevels = runState.skillLevels || [1, 0, 0];
  const masteredSkills = skills.map((sk, idx) => applySkillMastery(sk, skLevels[idx], runState.classId, idx));

  // 2. 叠加 5 大基础装备槽属性 + 黄金及以上/神器附带技能 + 统计同系列同品质套装件数
  const equipped = runState.equipped || {};
  const setCounts = {};
  let wildcardCount = 0;

  Object.values(equipped).forEach((item) => {
    if (!item) return;
    if (item.stats) {
      stats.maxHp += item.stats.hp || 0;
      stats.atk += item.stats.atk || 0;
      stats.def += item.stats.def || 0;
      stats.crit += item.stats.crit || 0;
      stats.dodge += item.stats.dodge || 0;
    }
    if (item.setId === '__wildcard__') {
      wildcardCount++;
    } else if (item.setId) {
      setCounts[item.setId] = (setCounts[item.setId] || 0) + 1;
    }
    (item.skills || []).forEach((sk) => {
      if (sk.type === 'active') {
        gearActiveSkills.push(Object.assign({}, sk, { fromName: item.name, isArtifact: !!item.isArtifact }));
      } else if (sk.type === 'passive') {
        gearPassiveList.push({ name: sk.name, desc: sk.desc, isArtifact: !!item.isArtifact });
        mergePassive(sk.passive);
      }
    });
  });

  // 3. 结算同系列同品质套装共鸣（2件 / 4件 / 5件！神器万能百搭给当前穿最多件的套装！）
  const activeSets = [];
  let activeSetAura = null;
  let bestSetId = null;
  let bestCnt = 0;
  Object.entries(setCounts).forEach(([sid, cnt]) => {
    if (cnt > bestCnt) {
      bestCnt = cnt;
      bestSetId = sid;
    }
  });
  if (bestSetId && wildcardCount > 0) {
    setCounts[bestSetId] = Math.min(5, setCounts[bestSetId] + wildcardCount);
  }

  Object.entries(setCounts).forEach(([sid, cnt]) => {
    const setDef = EQUIP_SETS.find((s) => s.id === sid);
    if (!setDef || cnt < 2) return;
    const unlockedTiers = [];
    [2, 4, 5].forEach((req) => {
      if (cnt >= req && setDef.bonuses[req]) {
        const b = setDef.bonuses[req];
        unlockedTiers.push({ req, desc: b.desc });
        if (b.stats) {
          stats.maxHp += b.stats.hp || 0;
          stats.atk += b.stats.atk || 0;
          stats.def += b.stats.def || 0;
          stats.crit += b.stats.crit || 0;
          stats.dodge += b.stats.dodge || 0;
          stats.startShield += b.stats.startShield || 0;
        }
        mergePassive(b.passive);
      }
    });
    if (cnt >= 5) activeSetAura = setDef.aura;
    activeSets.push({ setDef, count: cnt, unlockedTiers });
  });

  // 4. 叠加全部「无上限独立饰品」属性！
  (runState.accessories || []).forEach((acc) => {
    if (!acc || !acc.stats) return;
    stats.maxHp += acc.stats.hp || 0;
    stats.atk += acc.stats.atk || 0;
    stats.def += acc.stats.def || 0;
    stats.crit += acc.stats.crit || 0;
    stats.dodge += acc.stats.dodge || 0;
    stats.startShield += acc.stats.startShield || 0;
    stats.gearLifesteal += acc.stats.lifesteal || 0;
    stats.skillDmgBonus += acc.stats.skillDmg || 0;
  });

  return {
    maxHp: Math.round(stats.maxHp),
    atk: Math.round(stats.atk),
    def: Math.round(stats.def),
    crit: Math.round(stats.crit),
    dodge: Math.round(stats.dodge),
    startShield: Math.round(stats.startShield),
    skillDmgBonus: stats.skillDmgBonus,
    gearLifesteal: stats.gearLifesteal,
    skills: masteredSkills,
    passive,
    gearActiveSkills,
    gearPassiveList,
    activeSets,
    activeSetAura,
  };
};

window.Hakimi.App = (function () {
  const SAVE_KEY = 'hakimi_knight_v2_save';
  const CODEX_KEY = 'hakimi_knight_v2_codex';
  const {
    CLASSES, CLASS_ORDER, CHAPTERS, CHAPTER_LORE, BOSS_QUOTES, RARITIES, EQUIP_SLOTS, POTIONS,
    Loot, Audio, Renderer, Battle, getEvolutionChoices, xpForNextLevel, SKILL_UNLOCK_LEVELS,
  } = window.Hakimi;

  let runState = null;
  let currentBattle = null;
  let codex = loadCodex();
  let selectAnimId = null;
  let selectedClassId = 'heavy';

  const $ = (id) => document.getElementById(id);

  function showTooltip(title, meta, desc) {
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

  function syncAudioButtons() {
    const m = Audio.isMuted();
    const bgm = Audio.isBgmOn();
    ['btn-mute', 'btn-mute-home'].forEach((id) => {
      const el = $(id);
      if (el) {
        el.innerHTML = `${m ? '🔇' : '🔊'}<span>${m ? '静音' : '音效'}</span>`;
        el.classList.toggle('off', m);
      }
    });
    ['btn-bgm', 'btn-bgm-home'].forEach((id) => {
      const el = $(id);
      if (el) {
        el.innerHTML = `${bgm ? '🎵' : '🔕'}<span>${bgm ? '音乐' : '关乐'}</span>`;
        el.classList.toggle('off', !bgm);
      }
    });
  }

  function loadCodex() {
    try {
      return JSON.parse(localStorage.getItem(CODEX_KEY)) || { unlockedClasses: [], unlockedEvos: [], artifactsFound: [], wins: 0 };
    } catch {
      return { unlockedClasses: [], unlockedEvos: [], artifactsFound: [], wins: 0 };
    }
  }
  function saveCodex() {
    try { localStorage.setItem(CODEX_KEY, JSON.stringify(codex)); } catch {}
  }
  function saveRun() {
    if (!runState) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(runState)); } catch {}
  }
  function loadRun() {
    try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; }
  }
  function clearRun() {
    try { localStorage.removeItem(SAVE_KEY); } catch {}
  }

  function stageIndexToCoords(idx) {
    const c = Math.max(0, Math.min(39, idx));
    return { chapterIdx: Math.floor(c / 8), groupIdx: Math.floor((c % 8) / 4), stageIdx: c % 4 };
  }

  function formatStatBrief(s) {
    if (!s) return '';
    const arr = [];
    if (s.hp) arr.push(`❤️+${s.hp}`);
    if (s.atk) arr.push(`⚔️+${s.atk}`);
    if (s.def) arr.push(`🛡️+${s.def}`);
    if (s.crit) arr.push(`💥+${s.crit}%`);
    if (s.dodge) arr.push(`💨+${s.dodge}%`);
    if (s.startShield) arr.push(`🔰开战盾+${s.startShield}`);
    if (s.lifesteal) arr.push(`🩸吸血+${Math.round(s.lifesteal * 100)}%`);
    if (s.skillDmg) arr.push(`✨技伤+${Math.round(s.skillDmg * 100)}%`);
    return arr.join(' ');
  }

  function showScreen(name) {
    $('screen-select').classList.toggle('hidden', name !== 'select');
    $('screen-battle').classList.toggle('hidden', name !== 'battle');
    if (name === 'select') {
      if (currentBattle) {
        currentBattle.destroy();
        currentBattle = null;
      }
      renderClassSelect();
    } else if (selectAnimId) {
      cancelAnimationFrame(selectAnimId);
      selectAnimId = null;
    }
  }

  // ---- 3A 全屏角色选择祭坛 ----
  function renderClassSelect() {
    Audio.setBGMMode('menu');
    syncAudioButtons();

    const saved = loadRun();
    const resumeBtn = $('btn-resume');
    if (saved && CLASSES[saved.classId]) {
      const c = stageIndexToCoords(saved.currentStage);
      resumeBtn.classList.remove('hidden');
      resumeBtn.textContent = `▶ 继续：${saved.currentTitle} (${c.chapterIdx + 1}-${c.groupIdx * 4 + c.stageIdx + 1})`;
    } else {
      resumeBtn.classList.add('hidden');
    }

    // 底部 6 骑士锻铁徽章坞
    const dock = $('class-dock');
    dock.innerHTML = '';
    const dockCanvases = [];

    CLASS_ORDER.forEach((cid) => {
      const cls = CLASSES[cid];
      const btn = document.createElement('button');
      btn.className = 'dock-medallion' + (cid === selectedClassId ? ' selected' : '');
      btn.dataset.cid = cid;
      btn.innerHTML = `<canvas width="64" height="64"></canvas><span>${cls.name}</span>`;
      btn.addEventListener('click', () => {
        selectedClassId = cid;
        Audio.click();
        dock.querySelectorAll('.dock-medallion').forEach((b) => b.classList.toggle('selected', b.dataset.cid === cid));
        updateSelectDossier(cid);
      });
      dock.appendChild(btn);
      dockCanvases.push({ canvas: btn.querySelector('canvas'), cls });
    });

    updateSelectDossier(selectedClassId);

    // 实时动态祭坛背景 + 大主角展示动画循环
    if (selectAnimId) cancelAnimationFrame(selectAnimId);
    let st = 0;
    const bgCanvas = $('select-bg-canvas');
    const heroCanvas = $('hero-showcase-canvas');
    const bgCtx = bgCanvas.getContext('2d');

    function anim() {
      st += 0.025;
      // 满屏血月古堡背景
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bw = Math.max(800, window.innerWidth);
      const bh = Math.max(460, window.innerHeight);
      if (bgCanvas.width !== bw * dpr || bgCanvas.height !== bh * dpr) {
        bgCanvas.width = bw * dpr;
        bgCanvas.height = bh * dpr;
      }
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      window.Hakimi.BgRenderer.render(bgCtx, bw, bh, 'blood', st, 0);

      // 中央大骑士展示
      const curCls = CLASSES[selectedClassId];
      Renderer.renderPreview(heroCanvas, {
        color: curCls.color, accent: curCls.accent, eyeColor: curCls.eyeColor,
        helmet: curCls.helmet, weapon: curCls.weapon, t: st, tier: 1,
      });

      // 底部徽章微动画
      dockCanvases.forEach((d, idx) => {
        Renderer.renderPreview(d.canvas, {
          color: d.cls.color, accent: d.cls.accent, eyeColor: d.cls.eyeColor,
          helmet: d.cls.helmet, weapon: d.cls.weapon, t: st + idx * 0.6, tier: 1,
        });
      });

      selectAnimId = requestAnimationFrame(anim);
    }
    anim();
  }

  function updateSelectDossier(cid) {
    const cls = CLASSES[cid];
    $('showcase-caption').textContent = `${cls.name} · ${cls.role}`;
    $('dossier-name').textContent = cls.name;
    $('dossier-role').textContent = cls.role;
    $('dossier-desc').textContent = cls.desc;
    $('dossier-stats').innerHTML = `
      <span>❤️ 生命 ${cls.stats.hp}</span>
      <span>⚔️ 攻击 ${cls.stats.atk}</span>
      <span>🛡️ 防御 ${cls.stats.def}</span>
      <span>💥 暴击 ${cls.stats.crit}%</span>
      <span>💨 闪避 ${cls.stats.dodge}%</span>
    `;
    $('dossier-passive').innerHTML = `<b>✦ 被动 · ${cls.passive.name}：</b>${cls.passive.desc}`;
    $('dossier-skills').innerHTML = cls.skills
      .map((s) => `<div class="d-skill-row"><b>${s.icon} ${s.name}</b>（CD ${s.cd}）：${s.desc}</div>`)
      .join('');
    $('btn-start-expedition').textContent = `⚔️ 选择【${cls.name}】踏入征途`;
  }

  function startNewRun(classId) {
    const cls = CLASSES[classId];
    runState = {
      classId,
      tier: 1,
      level: 1,
      xp: 0,
      skillPoints: 0,
      skillLevels: [1, 0, 0], // 1技能初始 Lv.1，2技能 Lv.2 解锁，3技能 Lv.4 解锁！
      currentTitle: cls.name,
      pathIndices: [], // 独立分叉血统路径索引 [0..2, 0..2, 0..2, 0..2]
      evolutionNames: [cls.name],
      visual: {},
      gold: 50,
      equipped: { helmet: null, armor: null, pants: null, boots: null, weapon: null },
      bag: [],
      accessories: [], // 无上限独立饰品！
      potions: { heal: 2, shield: 1, haste: 0, fury: 0 },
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

  function resumeRun() {
    const saved = loadRun();
    if (!saved) return;
    // 兼容旧存档：补全等级与技能点字段
    if (!saved.level) saved.level = Math.max(1, Math.floor((saved.maxUnlockedStage || 0) / 2) + 1);
    if (saved.xp === undefined) saved.xp = 0;
    if (saved.skillPoints === undefined) saved.skillPoints = Math.max(0, saved.level - 1);
    if (!saved.skillLevels) {
      saved.skillLevels = [1, saved.level >= 2 ? 1 : 0, saved.level >= 4 ? 1 : 0];
    }
    runState = saved;
    Audio.click();
    showScreen('battle');
    startStage(runState.currentStage);
    if (runState.pendingAscensionDepth !== null && runState.pendingAscensionDepth !== undefined) {
      openAscensionModal(runState.pendingAscensionDepth);
    }
  }

  let cinTimer = null;
  function playCinematicBanner(kicker, title, quote, isBoss, chapterKey) {
    const ov = $('cinematic-overlay');
    if (!ov) return;
    if (cinTimer) clearTimeout(cinTimer);
    $('cin-kicker').textContent = kicker;
    $('cin-title').textContent = title;
    $('cin-quote').textContent = quote;
    ov.classList.remove('hidden', 'is-boss-cin');
    if (isBoss) ov.classList.add('is-boss-cin');
    // 强制重播 CSS 动画
    ov.style.animation = 'none';
    void ov.offsetWidth;
    ov.style.animation = '';
    if (!isBoss && chapterKey) Audio.chapterSting(chapterKey);
    cinTimer = setTimeout(() => ov.classList.add('hidden'), 2450);
  }

  // ---- 进入关卡 ----
  function startStage(stageNum) {
    closeAllModals();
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

    $('hud-chapter').textContent = `${chapter.name} · ${group.name}`;
    $('hud-stage').textContent = `第 ${stageNum + 1}/40 关 · ${stage.name}`;
    updateTopBar();
    updateProgressDots(chapterIdx, groupIdx, stageIdx);

    currentBattle = Battle.createBattle($('battle-canvas'), runState, chapterIdx, groupIdx, stageIdx, {
      onUpdate: (bState) => renderBattleControls(bState),
      onVictory: (gold, drops, xp) => handleStageVictory(stageNum, gold, drops, xp),
      onDefeat: () => handleStageDefeat(),
    });
    renderBattleControls(currentBattle.state);

    // 电影级过场字幕触发：新章节第 1 关播章节黑幕，BOSS 关播 BOSS 登场特写台词！
    if (stage.isBoss) {
      const bossId = stage.enemies[0];
      const bossQuote = (BOSS_QUOTES && BOSS_QUOTES[bossId]) || '“跪伏于我的威压之下吧！”';
      playCinematicBanner(stage.bossType === 'final' ? 'FINAL BOSS · 终焉之战' : 'BOSS ENCOUNTER · 强敌现身', stage.name.replace(/【.*?】/, ''), bossQuote, true, chapter.key);
    } else if (groupIdx === 0 && stageIdx === 0 && CHAPTER_LORE && CHAPTER_LORE[chapter.key]) {
      const lore = CHAPTER_LORE[chapter.key];
      playCinematicBanner(lore.roman, lore.title, lore.quote, false, chapter.key);
    }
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
    $('hud-gold').textContent = `💰 ${runState.gold}`;
    $('hud-stats').textContent = `❤️${comp.maxHp} ⚔️${comp.atk} 🛡️${comp.def} 💥${comp.crit}% 💨${comp.dodge}%`;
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
      spBadge.classList.toggle('hidden', sp <= 0);
    }
    syncAudioButtons();

    const av = $('hud-avatar-canvas');
    if (av && cls) {
      Renderer.renderPreview(av, {
        color: cls.color, accent: cls.accent,
        eyeColor: (runState.visual && runState.visual.eyeColor) || cls.eyeColor,
        helmet: cls.helmet, weapon: cls.weapon,
        visual: runState.visual || {}, tier: runState.tier || 1,
        setAura: comp.activeSetAura || null, t: 0.5,
      });
    }
  }

  function renderBattleControls(bState) {
    updateTopBar();
    const p = bState.player;
    const cls = CLASSES[runState.classId];
    const isPlayerTurn = bState.phase === 'player';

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
      $('abyss-count').textContent = `${st} / 15 层` + (st >= 12 ? ' ⚠️ 极危！15层穿透复活必死！' : st >= 8 ? '（已封技能1、2）' : st >= 4 ? '（已封技能1）' : '（4/8/12层封技 · 15层必死）');
      $('abyss-fill').style.width = `${(st / 15) * 100}%`;
    }

    const comp = window.Hakimi.computePlayerStats(runState);
    const setSummary = comp.activeSets.map((a) => `${a.setDef.name}(${a.count}/5)`).join(' · ');
    const passiveEl = $('hud-passive-mini');
    passiveEl.textContent = `✦ ${cls.passive.name}${p.classId === 'commander' ? ` [侍从 ${bState.minions.length}/${p.passive.maxMinions || 3}]` : ''}${setSummary ? ` · ${setSummary}` : ''}`;
    passiveEl.onmouseenter = () => showTooltip(`✦ 职业被动 · ${cls.passive.name}`, setSummary ? `激活套装：${setSummary}` : '常驻职业特性', cls.passive.desc);
    passiveEl.onmouseleave = hideTooltip;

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
        hideTooltip();
        currentBattle.executePlayerAction('skill', idx);
      });
      actionRow.appendChild(btn);
    });

    // 🛡️ 骑士铁壁架势（精准弹反按钮状态同步）
    const guardBtn = $('btn-guard-stance');
    if (guardBtn) {
      guardBtn.disabled = !isPlayerTurn;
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
    const keys = ['Q', 'W', 'E', 'R'];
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
        hideTooltip();
        if (currentBattle.usePotion(pot.id)) saveRun();
      });
      potRow.appendChild(btn);
    });

    $('battle-log').innerHTML = bState.logs.slice(0, 4).map((l) => `<div class="log-line">${l}</div>`).join('');
  }

  // ---- 结算经验升级、技能解锁与技能点奖励 ----
  function grantExperience(xpAmount) {
    if (!xpAmount || xpAmount <= 0) return [];
    const notices = [];
    runState.xp = (runState.xp || 0) + xpAmount;
    runState.level = runState.level || 1;
    runState.skillPoints = runState.skillPoints || 0;
    runState.skillLevels = runState.skillLevels || [1, 0, 0];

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

  // ---- 关卡胜利：接收经验、爆装并展示华丽战利品光柱弹窗 ----
  function handleStageVictory(stageNum, goldEarned, drops, xpEarned) {
    runState.gold += goldEarned;
    const levelNotices = grantExperience(xpEarned || 0);
    Audio.coin();
    if (stageNum + 1 > runState.maxUnlockedStage && stageNum + 1 <= 40) {
      runState.maxUnlockedStage = stageNum + 1;
    }

    // 独立饰品无上限：爆出直接永久佩戴进饰品陈列柜！基础装备放入背包待穿/一键穿戴！
    (drops || []).forEach((item) => {
      if (item.kind === 'accessory') {
        runState.accessories.push(item);
      } else {
        runState.bag.unshift(item);
        if (item.isArtifact && !codex.artifactsFound.includes(item.name)) {
          codex.artifactsFound.push(item.name);
          saveCodex();
        }
      }
    });
    saveRun();
    updateTopBar();

    const { chapterIdx, groupIdx, stageIdx } = stageIndexToCoords(stageNum);

    if (stageNum === 39) {
      runState.completed = true;
      codex.wins = (codex.wins || 0) + 1;
      saveCodex();
      saveRun();
      openFinalVictoryModal(goldEarned);
      return;
    }

    const isChapterEnd = groupIdx === 1 && stageIdx === 3 && chapterIdx < 4;
    if (isChapterEnd && runState.pathIndices.length === chapterIdx) {
      runState.pendingAscensionDepth = chapterIdx;
      saveRun();
    }

    renderVictoryModal(stageNum, goldEarned, drops || [], isChapterEnd && runState.pendingAscensionDepth !== null, xpEarned || 0, levelNotices);
  }

  function renderVictoryModal(stageNum, goldEarned, drops, willAscend, xpEarned, levelNotices) {
    $('result-title').textContent = drops.some((d) => d.isArtifact) ? '🌟 传说神器突变降世！' : '⚔️ 战斗胜利 · 战利品与经验结算';
    const lvStr = levelNotices && levelNotices.length > 0 ? ` ｜ ${levelNotices.join(' · ')}` : '';
    $('result-desc').textContent = `缴获金币 +${goldEarned} ｜ 经验 +${xpEarned || 0}${lvStr}`;

    const lootWrap = $('result-loot-list');
    lootWrap.innerHTML = '';
    drops.forEach((item) => {
      const r = RARITIES[item.rarity];
      const card = document.createElement('div');
      card.className = 'loot-card' + (item.isArtifact ? ' is-artifact' : '');
      card.style.borderColor = r.color;

      if (item.kind === 'accessory') {
        card.innerHTML = `
          <div class="lc-head"><span style="color:${r.color}">${item.icon} ${item.name}</span><span class="lc-tag">∞ 独立饰品已生效</span></div>
          <div class="lc-stats">${formatStatBrief(item.stats)}</div>
        `;
      } else {
        const slotInfo = EQUIP_SLOTS.find((s) => s.id === item.slot);
        const curEq = runState.equipped[item.slot];
        const isBetter = !curEq || Loot.calcGearScore(item) > Loot.calcGearScore(curEq);
        card.innerHTML = `
          <div class="lc-head">
            <span style="color:${r.color}">[${r.name}] ${slotInfo.icon} ${item.name}</span>
            <span class="lc-set">${item.setName}</span>
          </div>
          <div class="lc-stats">${formatStatBrief(item.stats)}</div>
          ${(item.skills || []).map((s) => `<div class="lc-skill">${s.type === 'active' ? '⚡' : '✦'} <b>${s.name}</b>：${s.desc}</div>`).join('')}
          <div class="lc-actions">
            <button class="btn btn-sm ${isBetter ? 'btn-gold' : 'btn-outline'} quick-eq-btn">${isBetter ? '⬆ 推荐立即穿戴' : '穿戴替换'}</button>
          </div>
        `;
        const btn = card.querySelector('.quick-eq-btn');
        btn.addEventListener('click', () => {
          equipItemFromBag(item.uid);
          btn.textContent = '✅ 已穿戴';
          btn.disabled = true;
          updateTopBar();
        });
      }
      lootWrap.appendChild(card);
    });

    const primary = $('btn-result-primary');
    if (willAscend) {
      primary.textContent = '👑 开启章节升阶仪式（3选1）';
      primary.onclick = () => {
        $('modal-result').classList.add('hidden');
        openAscensionModal(runState.pendingAscensionDepth);
      };
    } else {
      primary.textContent = '继续下一关 (Space)';
      primary.onclick = () => startStage(Math.min(39, stageNum + 1));
    }
    $('modal-result').classList.remove('hidden');
  }

  function handleStageDefeat() {
    $('result-title').textContent = currentBattle && currentBattle.state.erosionStacks >= 15 ? '☠️ 深渊 15 层湮灭战败' : '💀 骑士重伤撤退';
    $('result-desc').textContent = '金币、5 槽装备、全部无上限独立饰品与升阶血统完好保留！可去换更强套装/药水或回前关刷神装再战。';
    $('result-loot-list').innerHTML = '';
    $('btn-result-primary').textContent = '重战当前关卡 (Space)';
    $('btn-result-primary').onclick = () => startStage(runState.currentStage);
    $('modal-result').classList.remove('hidden');
  }

  // ---- 穿戴 / 卸下 / 一键穿最强 / 装备与无上限饰品面板 ----
  function equipItemFromBag(uid) {
    const idx = runState.bag.findIndex((i) => i.uid === uid);
    if (idx < 0) return;
    const item = runState.bag.splice(idx, 1)[0];
    const old = runState.equipped[item.slot];
    if (old) runState.bag.unshift(old);
    runState.equipped[item.slot] = item;
    Audio.shield();
    saveRun();
  }

  function sellItemFromBag(uid) {
    const idx = runState.bag.findIndex((i) => i.uid === uid);
    if (idx < 0) return;
    const item = runState.bag.splice(idx, 1)[0];
    runState.gold += item.sell || 15;
    Audio.coin();
    saveRun();
  }

  function autoEquipBest() {
    let changed = false;
    EQUIP_SLOTS.forEach((slotObj) => {
      const candidates = runState.bag.filter((i) => i.slot === slotObj.id);
      if (candidates.length === 0) return;
      candidates.sort((a, b) => Loot.calcGearScore(b) - Loot.calcGearScore(a));
      const best = candidates[0];
      const cur = runState.equipped[slotObj.id];
      if (!cur || Loot.calcGearScore(best) > Loot.calcGearScore(cur)) {
        equipItemFromBag(best.uid);
        changed = true;
      }
    });
    if (changed) {
      Audio.ascend();
      renderEquipModal();
      updateTopBar();
    }
  }

  function sellLowRarityBag() {
    let total = 0;
    runState.bag = runState.bag.filter((item) => {
      if (item.rarity === 'iron' || item.rarity === 'bronze') {
        total += item.sell || 15;
        return false;
      }
      return true;
    });
    if (total > 0) {
      runState.gold += total;
      Audio.coin();
      saveRun();
      renderEquipModal();
      updateTopBar();
    }
  }

  function openEquipModal() {
    Audio.click();
    renderEquipModal();
    $('modal-equip').classList.remove('hidden');
  }

  function renderEquipModal() {
    const comp = window.Hakimi.computePlayerStats(runState);
    $('equip-summary-bar').textContent = `总属性：❤️${comp.maxHp}  ⚔️${comp.atk}  🛡️${comp.def}  💥${comp.crit}%  💨${comp.dodge}% ｜ 独立饰品：${runState.accessories.length} 件（无上限）`;

    // 5 基础装备槽
    const slotsEl = $('equip-slots-list');
    slotsEl.innerHTML = '';
    EQUIP_SLOTS.forEach((slotObj) => {
      const item = runState.equipped[slotObj.id];
      const div = document.createElement('div');
      div.className = 'eq-slot-card' + (item && item.isArtifact ? ' is-artifact' : '');
      if (item) {
        const r = RARITIES[item.rarity];
        div.style.borderColor = r.color;
        div.innerHTML = `
          <div class="eq-slot-head"><span>${slotObj.icon} ${slotObj.name}</span><span style="color:${r.color};font-weight:800">[${r.name}] ${item.name}</span></div>
          <div class="eq-slot-set">${item.setName} ｜ ${formatStatBrief(item.stats)}</div>
          ${(item.skills || []).map((s) => `<div class="lc-skill">${s.type === 'active' ? '⚡' : '✦'} <b>${s.name}</b>：${s.desc}</div>`).join('')}
        `;
      } else {
        div.innerHTML = `<div class="eq-slot-head"><span>${slotObj.icon} ${slotObj.name}</span><span class="muted-txt">空槽位（打怪掉落）</span></div>`;
      }
      slotsEl.appendChild(div);
    });

    // 同系列同品质套装共鸣面板
    const setsEl = $('equip-sets-active');
    if (comp.activeSets.length === 0) {
      setsEl.innerHTML = `<div class="muted-txt">暂未激活套装共鸣（穿戴 2 / 4 / 5 件同系列同品质装备激活，神器百搭 +1 件）</div>`;
    } else {
      setsEl.innerHTML = comp.activeSets
        .map((a) => `
          <div class="set-active-box" style="border-color:${RARITIES[a.setDef.rarity].color}">
            <div class="set-active-title" style="color:${RARITIES[a.setDef.rarity].color}">✦ ${a.setDef.name}（${RARITIES[a.setDef.rarity].name} · ${a.count}/5 件）</div>
            ${a.unlockedTiers.map((t) => `<div class="set-tier-line"><b>[${t.req}件激活]</b> ${t.desc}</div>`).join('')}
          </div>
        `)
        .join('');
    }

    // 背包装备列表
    const bagEl = $('equip-bag-list');
    bagEl.innerHTML = '';
    if (runState.bag.length === 0) {
      bagEl.innerHTML = `<div class="muted-txt">背包空空如也，去闯关刷怪或铁匠铺锻造爆装吧！</div>`;
    } else {
      runState.bag.forEach((item) => {
        const r = RARITIES[item.rarity];
        const slotInfo = EQUIP_SLOTS.find((s) => s.id === item.slot);
        const row = document.createElement('div');
        row.className = 'bag-item-card' + (item.isArtifact ? ' is-artifact' : '');
        row.style.borderColor = r.color;
        row.innerHTML = `
          <div class="lc-head"><span style="color:${r.color}">[${r.name}] ${slotInfo.icon} ${item.name}</span><span class="lc-set">${item.setName}</span></div>
          <div class="lc-stats">${formatStatBrief(item.stats)}</div>
          ${(item.skills || []).map((s) => `<div class="lc-skill">${s.type === 'active' ? '⚡' : '✦'} ${s.name}：${s.desc}</div>`).join('')}
          <div class="bag-btns">
            <button class="btn btn-gold btn-sm eq-btn">穿戴</button>
            <button class="btn btn-outline btn-sm sell-btn">分解 +${item.sell}金</button>
          </div>
        `;
        row.querySelector('.eq-btn').addEventListener('click', () => {
          equipItemFromBag(item.uid);
          renderEquipModal();
          updateTopBar();
        });
        row.querySelector('.sell-btn').addEventListener('click', () => {
          sellItemFromBag(item.uid);
          renderEquipModal();
          updateTopBar();
        });
        bagEl.appendChild(row);
      });
    }

    // 右侧：独立饰品陈列栏（无上限 ∞）
    const accEl = $('equip-acc-list');
    accEl.innerHTML = '';
    if (runState.accessories.length === 0) {
      accEl.innerHTML = `<div class="muted-txt">尚未获得独立饰品（击败敌人概率掉落，佩戴无上限 ∞）</div>`;
    } else {
      runState.accessories.forEach((acc) => {
        const r = RARITIES[acc.rarity];
        const chip = document.createElement('div');
        chip.className = 'acc-chip';
        chip.style.borderColor = r.color;
        chip.innerHTML = `<span style="color:${r.color}">${acc.icon} ${acc.name}</span><small>${formatStatBrief(acc.stats)}</small>`;
        accEl.appendChild(chip);
      });
    }
  }

  // ---- 独立血统骑士升阶仪式（3 选 1） ----
  function openAscensionModal(depth) {
    const cls = CLASSES[runState.classId];
    const choices = getEvolutionChoices(runState.classId, runState.pathIndices);
    const tierNames = ['', '', '二阶转职', '三阶专属进阶', '四阶传奇圣化', '五阶神话冠位'];
    const targetTier = depth + 2;

    $('ascend-subtitle').textContent = `当前血统：${runState.evolutionNames.join(' ➔ ')} ｜ 请选择专属「${tierNames[targetTier]}」路线（每条分支后续完全独立）：`;
    const grid = $('ascend-grid');
    grid.innerHTML = '';

    choices.forEach((evo) => {
      const mergedVisual = Object.assign({}, runState.visual, evo.visual || {});
      const card = document.createElement('div');
      card.className = 'ascend-card';
      card.innerHTML = `
        <div class="ascend-badge">${evo.tag}</div>
        <canvas class="ascend-preview" width="128" height="128"></canvas>
        <div class="ascend-name">${evo.name}</div>
        <div class="ascend-lineage">${evo.lineageDesc}</div>
        <p class="ascend-desc">${evo.desc}</p>
        <div class="ascend-bonuses">${formatStatBrief(evo.bonuses)}</div>
        ${
          evo.skillUpgrade
            ? `<div class="ascend-skill-up"><b>✨ 技能蜕变 → ${evo.skillUpgrade.name}</b><br>${evo.skillUpgrade.desc}</div>`
            : `<div class="ascend-skill-up"><b>🌟 血统神威觉醒</b><br>${evo.desc}</div>`
        }
        <button class="btn btn-gold ascend-pick">升阶为 ${evo.name}</button>
      `;

      Renderer.renderPreview(card.querySelector('canvas'), {
        color: cls.color, accent: cls.accent, eyeColor: mergedVisual.eyeColor || cls.eyeColor,
        helmet: cls.helmet, weapon: cls.weapon, visual: mergedVisual, tier: targetTier, expression: 'victory',
      });

      card.querySelector('.ascend-pick').addEventListener('click', () => {
        Audio.ascend();
        runState.tier = targetTier;
        runState.currentTitle = evo.name;
        runState.pathIndices.push(evo.branchIndex);
        runState.evolutionNames.push(evo.name);
        runState.visual = mergedVisual;
        runState.pendingAscensionDepth = null;
        if (!codex.unlockedEvos.includes(evo.id)) {
          codex.unlockedEvos.push(evo.id);
          saveCodex();
        }
        saveRun();
        $('modal-ascend').classList.add('hidden');
        startStage(Math.min(39, runState.currentStage + 1));
      });
      grid.appendChild(card);
    });

    Audio.ascend();
    $('modal-ascend').classList.remove('hidden');
  }

  // ---- 营地商店：炼金药水（无净化圣水）+ 铁匠神炉盲盒锻造 ----
  function openShopModal() {
    Audio.click();
    renderShopContent();
    $('modal-shop').classList.remove('hidden');
  }

  function renderShopContent() {
    $('shop-gold').textContent = `💰 当前金币：${runState.gold}`;
    const { chapterIdx } = stageIndexToCoords(runState.currentStage);

    // 铁匠神炉锻造（金币直接锻造当前章节装备或无上限饰品，有概率突变神器！）
    const forgeEl = $('shop-forge-list');
    const gearCost = 65 + chapterIdx * 45;
    const bossGearCost = 160 + chapterIdx * 95;
    const accCost = 90 + chapterIdx * 50;
    forgeEl.innerHTML = `
      <div class="shop-item">
        <div class="shop-item-info">
          <div class="shop-item-title">⚒️ 铁匠锻造 · 随机系列装备</div>
          <div class="shop-item-sub">按当前第 ${chapterIdx + 1} 章爆率锻造 1 件装备（黑铁~星辰，极小概率突变神器！）</div>
        </div>
        <button id="btn-forge-normal" class="btn ${runState.gold >= gearCost ? 'btn-gold' : 'btn-muted'}" ${runState.gold >= gearCost ? '' : 'disabled'}>💰 ${gearCost}</button>
      </div>
      <div class="shop-item">
        <div class="shop-item-info">
          <div class="shop-item-title">🔥 秘银高炉 · 精铸高阶装备</div>
          <div class="shop-item-sub">按 BOSS 级爆率锻造 1 件装备，大幅提升黄金/钻石/星辰与神器突变概率！</div>
        </div>
        <button id="btn-forge-boss" class="btn ${runState.gold >= bossGearCost ? 'btn-gold' : 'btn-muted'}" ${runState.gold >= bossGearCost ? '' : 'disabled'}>💰 ${bossGearCost}</button>
      </div>
      <div class="shop-item">
        <div class="shop-item-info">
          <div class="shop-item-title">💍 珠宝工坊 · 锻造独立饰品（无上限∞）</div>
          <div class="shop-item-sub">立刻锻造 1 件独立饰品并永久佩戴叠加属性，不占用 5 个基础槽！</div>
        </div>
        <button id="btn-forge-acc" class="btn ${runState.gold >= accCost ? 'btn-gold' : 'btn-muted'}" ${runState.gold >= accCost ? '' : 'disabled'}>💰 ${accCost}</button>
      </div>
      <div id="forge-result-box" class="forge-result-box"></div>
    `;

    $('btn-forge-normal').onclick = () => doForge(gearCost, false, false, chapterIdx);
    $('btn-forge-boss').onclick = () => doForge(bossGearCost, true, false, chapterIdx);
    $('btn-forge-acc').onclick = () => doForge(accCost, true, true, chapterIdx);

    const potEl = $('shop-potion-list');
    potEl.innerHTML = '';
    Object.values(POTIONS).forEach((pot) => {
      const cnt = runState.potions[pot.id] || 0;
      const full = cnt >= pot.maxCarry;
      const afford = runState.gold >= pot.cost && !full;
      const item = document.createElement('div');
      item.className = 'shop-item';
      item.innerHTML = `
        <div class="shop-item-info">
          <div class="shop-item-title">${pot.icon} ${pot.name} <span class="lv-tag">${cnt}/${pot.maxCarry}</span></div>
          <div class="shop-item-sub">${pot.desc}</div>
        </div>
        <button class="btn ${afford ? 'btn-gold' : 'btn-muted'} buy-btn" ${afford ? '' : 'disabled'}>${full ? '已满' : `💰 ${pot.cost}`}</button>
      `;
      item.querySelector('.buy-btn').addEventListener('click', () => {
        if (!afford) return;
        runState.gold -= pot.cost;
        runState.potions[pot.id] = cnt + 1;
        Audio.coin();
        saveRun();
        renderShopContent();
        if (currentBattle) renderBattleControls(currentBattle.state);
      });
      potEl.appendChild(item);
    });
  }

  function doForge(cost, isBossPool, isAcc, chapterIdx) {
    if (runState.gold < cost) return;
    runState.gold -= cost;
    const item = isAcc ? Loot.rollAccessory(chapterIdx, true) : Loot.rollBaseItem(chapterIdx, isBossPool);
    if (isAcc) {
      runState.accessories.push(item);
      Audio.loot();
    } else {
      runState.bag.unshift(item);
      if (item.isArtifact) {
        Audio.artifact();
        if (!codex.artifactsFound.includes(item.name)) {
          codex.artifactsFound.push(item.name);
          saveCodex();
        }
      } else {
        Audio.loot();
      }
    }
    saveRun();
    renderShopContent();
    updateTopBar();
    const r = RARITIES[item.rarity];
    $('forge-result-box').innerHTML = `<div class="forge-toast" style="border-color:${r.color};color:${r.color}">✨ 锻造成功：【${r.name}】${item.name}（${formatStatBrief(item.stats)}）${isAcc ? ' — 已永久生效！' : ' — 已放入装备背包！'}</div>`;
  }

  // ---- 地图与图鉴 ----
  function openMapModal() {
    Audio.click();
    const wrap = $('map-content');
    wrap.innerHTML = '';
    CHAPTERS.forEach((ch, cIdx) => {
      const box = document.createElement('div');
      box.className = 'map-chapter';
      box.innerHTML = `<div class="map-ch-title">${ch.name} <span>${ch.subtitle}</span></div>`;
      ch.groups.forEach((grp, gIdx) => {
        const gRow = document.createElement('div');
        gRow.className = 'map-group';
        gRow.innerHTML = `<div class="map-grp-label">${grp.name}</div><div class="map-stages"></div>`;
        const sRow = gRow.querySelector('.map-stages');
        grp.stages.forEach((st, sIdx) => {
          const absIdx = cIdx * 8 + gIdx * 4 + sIdx;
          const unlocked = absIdx <= runState.maxUnlockedStage;
          const btn = document.createElement('button');
          btn.className = 'map-stage-btn' + (st.isBoss ? ' is-boss' : '') + (absIdx === runState.currentStage ? ' is-now' : '') + (absIdx < runState.maxUnlockedStage ? ' is-cleared' : '');
          btn.disabled = !unlocked;
          btn.innerHTML = `<span class="ms-num">${cIdx + 1}-${gIdx * 4 + sIdx + 1}</span><span class="ms-name">${st.name.replace(/【.*?】/, '')}</span>${st.isBoss ? '<span class="ms-boss">BOSS</span>' : ''}`;
          btn.addEventListener('click', () => startStage(absIdx));
          sRow.appendChild(btn);
        });
        box.appendChild(gRow);
      });
      wrap.appendChild(box);
    });
    $('modal-map').classList.remove('hidden');
  }

  function openCodexModal() {
    Audio.click();
    const wrap = $('codex-content');
    let html = '';
    if (runState) {
      html += `<div class="codex-path"><b>本局独立血统进化树：</b>${runState.evolutionNames.join(' ➔ ')}</div>`;
    }
    html += `<div class="codex-summary">已解锁初始职业：${codex.unlockedClasses.length}/6 ｜ 已探索独立升阶节点：${codex.unlockedEvos.length}/720 ｜ 已发现传说神器：${codex.artifactsFound.length}/15 ｜ 通关次数：${codex.wins || 0}</div>`;
    if (codex.artifactsFound.length > 0) {
      html += `<div class="codex-class"><h4>🌟 已收集传说神器</h4><div class="codex-evos">${codex.artifactsFound.map((n) => `<span class="codex-chip got">${n}</span>`).join('')}</div></div>`;
    }
    CLASS_ORDER.forEach((cid) => {
      const cls = CLASSES[cid];
      html += `<div class="codex-class"><h4>${cls.name}（独立 3×3×3×3 分叉进化树）</h4><div class="codex-evos">`;
      cls.branches.forEach((b, i) => {
        const id1 = `${cid}:${i}`;
        html += `<span class="codex-chip ${codex.unlockedEvos.includes(id1) ? 'got' : ''}">2阶·${b.name}</span>`;
        b.subBranches.forEach((sb, j) => {
          const id2 = `${cid}:${i}-${j}`;
          html += `<span class="codex-chip ${codex.unlockedEvos.includes(id2) ? 'got' : ''}">3阶·${codex.unlockedEvos.includes(id2) ? sb.name : '???'}</span>`;
        });
      });
      html += `</div></div>`;
    });
    wrap.innerHTML = html;
    $('modal-codex').classList.remove('hidden');
  }

  function openFinalVictoryModal(goldEarned) {
    const secs = Math.max(1, (Date.now() - (runState.startedAt || Date.now())) / 1000);
    const m = Math.floor(secs / 60), s = Math.floor(secs % 60);
    $('final-summary').innerHTML = `
      <p>你率领 <b>${runState.currentTitle}</b> 跨越虫巢、幽冥、15层深渊与血月魔殿，斩灭了终焉吞世魔王！</p>
      <p><b>独立血统路线：</b>${runState.evolutionNames.join(' ➔ ')}</p>
      <p><b>通关耗时：</b>${m}分${s}秒 ｜ <b>收集无上限饰品：</b>${runState.accessories.length} 件 ｜ <b>末战赏金：</b>+${goldEarned} 金</p>
    `;
    const cls = CLASSES[runState.classId];
    Renderer.renderPreview($('final-knight-canvas'), {
      color: cls.color, accent: cls.accent, eyeColor: runState.visual.eyeColor || cls.eyeColor,
      helmet: cls.helmet, weapon: cls.weapon, visual: runState.visual, tier: runState.tier, expression: 'victory',
    });
    $('modal-final').classList.remove('hidden');
  }

  // ---- 骑士技能研习与 5 级体系内进阶弹窗 ----
  function openSkillsModal() {
    Audio.click();
    renderSkillsModal();
    $('modal-skills').classList.remove('hidden');
  }

  function renderSkillsModal() {
    const comp = window.Hakimi.computePlayerStats(runState);
    const sp = runState.skillPoints || 0;
    $('skills-sp-bar').textContent = `当前骑士等级：Lv.${runState.level || 1} ｜ 可用技能点（SP）：${sp} 点（每次升级获得 +1 点，可将已解锁技能沿本体系升至 Lv.5 圆满！）`;
    const grid = $('skills-upgrade-grid');
    grid.innerHTML = '';

    comp.skills.forEach((sk, idx) => {
      const lv = sk.level;
      const isMax = lv >= 5;
      const locked = lv <= 0;
      const card = document.createElement('div');
      card.className = 'sk-up-card' + (isMax ? ' is-max' : '');
      const pips = [1, 2, 3, 4, 5].map((n) => `<span class="sk-pip ${lv >= n ? 'on' : ''}"></span>`).join('');
      card.innerHTML = `
        <div class="sk-up-head">
          <span>${sk.icon} ${sk.name}</span>
          <span>${locked ? `Lv.${sk.unlockLevel}解锁` : `Lv.${lv}/5`}</span>
        </div>
        <div class="sk-up-pips">${pips}</div>
        <div class="lc-stats">基础冷却：${sk.cd} 回合</div>
        <div class="lc-skill">${sk.desc}</div>
        <button class="btn ${!locked && !isMax && sp > 0 ? 'btn-gold' : 'btn-muted'} sk-up-btn" ${locked || isMax || sp <= 0 ? 'disabled' : ''}>
          ${locked ? `🔒 达到 Lv.${sk.unlockLevel} 自动习得` : isMax ? '🌟 已达体系圆满 Lv.5' : sp > 0 ? `⚡ 消耗 1 技能点升至 Lv.${lv + 1}` : '升级获取更多技能点'}
        </button>
      `;
      const btn = card.querySelector('.sk-up-btn');
      btn.addEventListener('click', () => {
        if (locked || isMax || (runState.skillPoints || 0) <= 0) return;
        runState.skillPoints--;
        runState.skillLevels[idx] = lv + 1;
        Audio.ascend();
        saveRun();
        // 若正在战场首回合/玩家回合，立刻刷新当前战斗技能威力
        if (currentBattle) {
          const fresh = window.Hakimi.computePlayerStats(runState);
          currentBattle.state.player.skills = fresh.skills;
          renderBattleControls(currentBattle.state);
        }
        renderSkillsModal();
        updateTopBar();
      });
      grid.appendChild(card);
    });
  }

  function closeAllModals() {
    ['modal-result', 'modal-equip', 'modal-skills', 'modal-shop', 'modal-ascend', 'modal-map', 'modal-codex', 'modal-final'].forEach((id) => $(id).classList.add('hidden'));
  }

  function init() {
    $('btn-start-expedition').addEventListener('click', () => {
      Audio.horn();
      startNewRun(selectedClassId);
    });
    $('cinematic-overlay').addEventListener('click', () => {
      $('cinematic-overlay').classList.add('hidden');
    });
    const guardBtn = $('btn-guard-stance');
    guardBtn.addEventListener('mouseenter', () =>
      showTooltip(
        '🛡️ 骑士铁壁架势（精准格挡反击）',
        '反制技 · 无冷却 [快捷键 G]',
        '本回合减伤 60%（大幅克制血族吸血）、获 18% 护盾、全主动技能冷却 -1；受敌攻击时立即触发【精准弹反】，反斩 85% 伤害并狂削 2 点韧性条！'
      )
    );
    guardBtn.addEventListener('mouseleave', hideTooltip);
    guardBtn.addEventListener('click', () => {
      hideTooltip();
      if (currentBattle) currentBattle.executePlayerAction('guard');
    });
    $('btn-skills').addEventListener('click', openSkillsModal);
    $('btn-resume').addEventListener('click', resumeRun);
    $('btn-codex-home').addEventListener('click', openCodexModal);
    $('btn-codex-battle').addEventListener('click', openCodexModal);
    $('btn-equip').addEventListener('click', openEquipModal);
    $('btn-auto-equip').addEventListener('click', autoEquipBest);
    $('btn-sell-low').addEventListener('click', sellLowRarityBag);
    $('btn-shop').addEventListener('click', openShopModal);
    $('btn-result-equip').addEventListener('click', () => {
      $('modal-result').classList.add('hidden');
      openEquipModal();
    });
    $('btn-result-shop').addEventListener('click', () => {
      $('modal-result').classList.add('hidden');
      openShopModal();
    });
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
    ['btn-mute', 'btn-mute-home'].forEach((id) => {
      $(id).addEventListener('click', () => {
        Audio.toggleMute();
        syncAudioButtons();
      });
    });
    ['btn-bgm', 'btn-bgm-home'].forEach((id) => {
      $(id).addEventListener('click', () => {
        Audio.toggleBgm();
        syncAudioButtons();
      });
    });

    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-close-modal');
        $(target).classList.add('hidden');
        if ((target === 'modal-shop' || target === 'modal-equip') && currentBattle && (currentBattle.state.phase === 'won' || currentBattle.state.phase === 'lost')) {
          $('modal-result').classList.remove('hidden');
        }
      });
    });

    window.addEventListener('keydown', (e) => {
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
        !$('modal-ascend').classList.contains('hidden') ||
        !$('modal-map').classList.contains('hidden') ||
        !$('modal-codex').classList.contains('hidden')
      ) {
        if (e.key === 'Escape' && $('modal-ascend').classList.contains('hidden')) closeAllModals();
        return;
      }
      if (!currentBattle || currentBattle.state.phase !== 'player') return;
      if (e.key === '1') currentBattle.executePlayerAction('basic');
      else if (e.key === '2') currentBattle.executePlayerAction('skill', 0);
      else if (e.key === '3') currentBattle.executePlayerAction('skill', 1);
      else if (e.key === '4') currentBattle.executePlayerAction('skill', 2);
      else if (e.key.toLowerCase() === 'g') currentBattle.executePlayerAction('guard');
      else if (e.key.toLowerCase() === 'q') currentBattle.usePotion('heal');
      else if (e.key.toLowerCase() === 'w') currentBattle.usePotion('shield');
      else if (e.key.toLowerCase() === 'e') currentBattle.usePotion('haste');
      else if (e.key.toLowerCase() === 'r') currentBattle.usePotion('fury');
    });

    showScreen('select');
  }

  return { init };
})();

window.addEventListener('DOMContentLoaded', () => {
  window.Hakimi.App.init();
});
