// 哈基米骑士 - 游戏主控、自动存档、营地商店、升阶仪式与图鉴
window.Hakimi = window.Hakimi || {};

window.Hakimi.computePlayerStats = function (runState) {
  const { CLASSES, SHOP_GEAR } = window.Hakimi;
  const cls = CLASSES[runState.classId];

  const stats = {
    maxHp: cls.stats.hp,
    atk: cls.stats.atk,
    def: cls.stats.def,
    crit: cls.stats.crit,
    dodge: cls.stats.dodge,
    startShield: 0,
    skillDmgBonus: 0,
    gearLifesteal: 0,
  };

  // 深拷贝初始 3 个主动技能
  const skills = cls.skills.map((s) => ({
    id: s.id,
    name: s.name,
    icon: s.icon,
    cd: s.cd,
    target: s.target,
    desc: s.desc,
    effect: Object.assign({}, s.effect),
  }));

  const passive = {};

  // 叠加历次升阶加成与技能蜕变
  (runState.evolutionIds || []).forEach((evoId, tierIdx) => {
    const options = cls.evolutions[tierIdx] || [];
    const evo = options.find((o) => o.id === evoId);
    if (!evo) return;
    if (evo.bonuses) {
      stats.maxHp += evo.bonuses.hp || 0;
      stats.atk += evo.bonuses.atk || 0;
      stats.def += evo.bonuses.def || 0;
      stats.crit += evo.bonuses.crit || 0;
      stats.dodge += evo.bonuses.dodge || 0;
    }
    if (evo.skillUpgrade) {
      const up = evo.skillUpgrade;
      const target = skills[up.index];
      if (target) {
        target.name = up.name;
        target.desc = up.desc;
        target.effect = Object.assign({}, up.effect);
        target.upgraded = true;
      }
    }
    if (evo.passiveUpgrade) {
      Object.entries(evo.passiveUpgrade).forEach(([k, v]) => {
        if (typeof v === 'boolean') {
          passive[k] = v;
        } else if (k === 'maxMinions' || k === 'startMinions') {
          passive[k] = Math.max(passive[k] || 0, v);
        } else if (k === 'armorPen') {
          passive[k] = Math.min(1, (passive[k] || 0) + v);
        } else {
          passive[k] = (passive[k] || 0) + v;
        }
      });
    }
  });

  // 叠加铁匠铺永久装备属性
  SHOP_GEAR.forEach((g) => {
    const lv = (runState.gear && runState.gear[g.slot]) || 0;
    for (let i = 0; i < lv; i++) {
      const t = g.tiers[i];
      if (!t) continue;
      stats.maxHp += t.hp || 0;
      stats.atk += t.atk || 0;
      stats.def += t.def || 0;
      stats.crit += t.crit || 0;
      stats.dodge += t.dodge || 0;
      stats.startShield += t.startShield || 0;
      stats.skillDmgBonus += t.skillDmg || 0;
      stats.gearLifesteal += t.lifesteal || 0;
    }
  });

  return {
    maxHp: stats.maxHp,
    atk: stats.atk,
    def: stats.def,
    crit: stats.crit,
    dodge: stats.dodge,
    startShield: stats.startShield,
    skillDmgBonus: stats.skillDmgBonus,
    gearLifesteal: stats.gearLifesteal,
    skills,
    passive,
  };
};

window.Hakimi.App = (function () {
  const SAVE_KEY = 'hakimi_knight_save_v1';
  const CODEX_KEY = 'hakimi_knight_codex_v1';
  const { CLASSES, CLASS_ORDER, CHAPTERS, SHOP_GEAR, POTIONS, Audio, Renderer, Battle } = window.Hakimi;

  let runState = null;
  let currentBattle = null;
  let codex = loadCodex();
  let selectAnimId = null;

  // ---- DOM 引用 ----
  const $ = (id) => document.getElementById(id);

  function loadCodex() {
    try {
      return JSON.parse(localStorage.getItem(CODEX_KEY)) || { unlockedClasses: [], unlockedEvos: [], wins: 0 };
    } catch {
      return { unlockedClasses: [], unlockedEvos: [], wins: 0 };
    }
  }

  function saveCodex() {
    try {
      localStorage.setItem(CODEX_KEY, JSON.stringify(codex));
    } catch {}
  }

  function recordCodex(classId, evoId) {
    if (classId && !codex.unlockedClasses.includes(classId)) codex.unlockedClasses.push(classId);
    if (evoId && !codex.unlockedEvos.includes(evoId)) codex.unlockedEvos.push(evoId);
    saveCodex();
  }

  function saveRun() {
    if (!runState) return;
    try {
      localStorage.setItem(SAVE_KEY, JSON.stringify(runState));
    } catch {}
  }

  function loadRun() {
    try {
      return JSON.parse(localStorage.getItem(SAVE_KEY));
    } catch {
      return null;
    }
  }

  function clearRun() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch {}
  }

  // ---- 关卡序号工具 (0 ~ 39) ----
  function stageIndexToCoords(idx) {
    const clamped = Math.max(0, Math.min(39, idx));
    const chapterIdx = Math.floor(clamped / 8);
    const rem = clamped % 8;
    const groupIdx = Math.floor(rem / 4);
    const stageIdx = rem % 4;
    return { chapterIdx, groupIdx, stageIdx };
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  // ---- 视图切换 ----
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

  // ---- 初始选人界面 ----
  function renderClassSelect() {
    const grid = $('class-grid');
    grid.innerHTML = '';

    const saved = loadRun();
    const resumeBar = $('resume-bar');
    if (saved && CLASSES[saved.classId]) {
      const c = stageIndexToCoords(saved.currentStage);
      resumeBar.classList.remove('hidden');
      $('resume-info').textContent = `已有存档：${saved.currentTitle}（${saved.tier}阶） · 第 ${c.chapterIdx + 1} 章 第 ${c.groupIdx * 4 + c.stageIdx + 1} 关 · 金币 ${saved.gold}`;
    } else {
      resumeBar.classList.add('hidden');
    }

    const previewItems = [];

    CLASS_ORDER.forEach((cid) => {
      const cls = CLASSES[cid];
      const card = document.createElement('div');
      card.className = 'class-card';
      card.innerHTML = `
        <div class="class-card-top">
          <canvas class="class-preview" width="128" height="128"></canvas>
          <div class="class-meta">
            <div class="class-name">${cls.name}</div>
            <div class="class-role">${cls.role}</div>
            <div class="class-mini-stats">
              <span>❤️${cls.stats.hp}</span>
              <span>⚔️${cls.stats.atk}</span>
              <span>🛡️${cls.stats.def}</span>
              <span>💥${cls.stats.crit}%</span>
            </div>
          </div>
        </div>
        <p class="class-desc">${cls.desc}</p>
        <div class="class-passive"><b>【被动】${cls.passive.name}：</b>${cls.passive.desc}</div>
        <div class="class-skills-preview">
          ${cls.skills.map((s) => `<span class="skill-pill" title="${s.desc}">${s.icon} ${s.name}</span>`).join('')}
        </div>
        <button class="btn btn-gold class-pick-btn">选择 ${cls.name} 出征</button>
      `;

      const cv = card.querySelector('canvas');
      previewItems.push({ canvas: cv, cls });
      card.querySelector('.class-pick-btn').addEventListener('click', () => {
        Audio.horn();
        startNewRun(cid);
      });
      grid.appendChild(card);
    });

    // 动态微呼吸预览循环
    if (selectAnimId) cancelAnimationFrame(selectAnimId);
    let st = 0;
    function animSelect() {
      st += 0.03;
      previewItems.forEach((it, idx) => {
        Renderer.renderPreview(it.canvas, {
          color: it.cls.color,
          accent: it.cls.accent,
          helmet: it.cls.helmet,
          weapon: it.cls.weapon,
          t: st + idx * 0.7,
          tier: 1,
        });
      });
      selectAnimId = requestAnimationFrame(animSelect);
    }
    animSelect();
  }

  // ---- 新开一局 ----
  function startNewRun(classId) {
    const cls = CLASSES[classId];
    runState = {
      classId,
      tier: 1,
      currentTitle: cls.name,
      evolutionIds: [],
      evolutionNames: [cls.name],
      visual: {},
      gold: 40, // 开局送一点军费，买瓶药水或攒钱锻造
      gear: { weapon: 0, armor: 0, emblem: 0, cloak: 0 },
      potions: { heal: 2, shield: 1, haste: 0, fury: 0 },
      currentStage: 0, // 0 ~ 39
      maxUnlockedStage: 0,
      pendingAscensionTier: null, // 如果刚通完第1/2/3/4章还未选升阶
      battleSpeed: 1.5,
      startedAt: Date.now(),
      completed: false,
    };
    recordCodex(classId, null);
    saveRun();
    showScreen('battle');
    startStage(0);
  }

  function resumeRun() {
    const saved = loadRun();
    if (!saved) return;
    runState = saved;
    Audio.click();
    showScreen('battle');
    if (runState.pendingAscensionTier !== null && runState.pendingAscensionTier !== undefined) {
      startStage(runState.currentStage);
      openAscensionModal(runState.pendingAscensionTier);
    } else {
      startStage(runState.currentStage);
    }
  }

  // ---- 进入指定关卡 (0 ~ 39) ----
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

    const canvas = $('battle-canvas');
    currentBattle = Battle.createBattle(canvas, runState, chapterIdx, groupIdx, stageIdx, {
      onUpdate(bState) {
        renderBattleControls(bState);
      },
      onVictory(goldEarned) {
        handleStageVictory(stageNum, goldEarned);
      },
      onDefeat() {
        handleStageDefeat();
      },
    });

    renderBattleControls(currentBattle.state);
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
        dot.className = 'stage-dot';
        if (s === 3) dot.classList.add('boss-dot');
        if (absIdx < runState.maxUnlockedStage) dot.classList.add('cleared');
        if (g === groupIdx && s === stageIdx) dot.classList.add('current');
        dot.title = `第 ${chapterIdx + 1}-${g * 4 + s + 1} 关${s === 3 ? ' (BOSS)' : ''}`;
        grp.appendChild(dot);
      }
      el.appendChild(grp);
    }
  }

  function updateTopBar() {
    if (!runState) return;
    const computed = window.Hakimi.computePlayerStats(runState);
    $('hud-knight-title').textContent = `${runState.currentTitle}（${runState.tier}阶）`;
    $('hud-gold').textContent = `💰 ${runState.gold}`;
    $('hud-stats').textContent = `❤️${computed.maxHp}  ⚔️${computed.atk}  🛡️${computed.def}  💥${computed.crit}%`;
    $('btn-speed').textContent = runState.battleSpeed >= 2 ? '⏩ 2x' : runState.battleSpeed >= 1.5 ? '⏩ 1.5x' : '▶️ 1x';
    // 检查是否有足够金币买装备
    const canBuy = SHOP_GEAR.some((g) => {
      const lv = runState.gear[g.slot] || 0;
      return lv < g.tiers.length && runState.gold >= g.tiers[lv].cost;
    });
    $('shop-badge').classList.toggle('hidden', !canBuy);
  }

  function renderBattleControls(bState) {
    updateTopBar();
    const p = bState.player;
    const cls = CLASSES[runState.classId];
    const isPlayerTurn = bState.phase === 'player';

    // 被动展示
    $('passive-bar').innerHTML = `<span class="tag-passive">被动 · ${cls.passive.name}</span> ${cls.passive.desc}${
      p.classId === 'commander' ? ` <b>（在场侍从：${bState.minions.length}/${p.passive.maxMinions || 3}）</b>` : ''
    }`;

    // 4个行动按钮（普攻 + 3主动技能）
    const actionRow = $('action-buttons');
    actionRow.innerHTML = '';

    // 普攻按钮
    const basicBtn = document.createElement('button');
    basicBtn.className = 'skill-btn basic-btn';
    basicBtn.disabled = !isPlayerTurn;
    basicBtn.innerHTML = `
      <div class="sk-head"><span>${p.basic.icon} ${p.basic.name}</span><kbd>1</kbd></div>
      <div class="sk-cd ready">随时可用</div>
      <div class="sk-desc">${p.basic.desc}</div>
    `;
    basicBtn.addEventListener('click', () => currentBattle.executePlayerAction('basic'));
    actionRow.appendChild(basicBtn);

    // 3个主动技能按钮
    p.skills.forEach((sk, idx) => {
      const cd = p.cooldowns[idx];
      const effCd = Math.max(1, sk.cd - (p.passive.cdReduce || 0));
      const btn = document.createElement('button');
      btn.className = 'skill-btn' + (sk.upgraded ? ' upgraded' : '') + (cd > 0 ? ' on-cd' : '');
      btn.disabled = !isPlayerTurn || cd > 0;
      btn.innerHTML = `
        <div class="sk-head"><span>${sk.icon} ${sk.name}</span><kbd>${idx + 2}</kbd></div>
        <div class="sk-cd ${cd > 0 ? 'cooling' : 'ready'}">${cd > 0 ? `冷却中：${cd} 回合` : `冷却 ${effCd} 回合`}</div>
        <div class="sk-desc">${sk.desc}</div>
      `;
      btn.addEventListener('click', () => currentBattle.executePlayerAction('skill', idx));
      actionRow.appendChild(btn);
    });

    // 药水栏（不消耗回合）
    const potRow = $('potion-buttons');
    potRow.innerHTML = '';
    const potKeys = ['Q', 'W', 'E', 'R'];
    Object.values(POTIONS).forEach((pot, idx) => {
      const cnt = runState.potions[pot.id] || 0;
      const btn = document.createElement('button');
      btn.className = 'potion-btn';
      btn.disabled = !isPlayerTurn || cnt <= 0;
      btn.title = pot.desc;
      btn.innerHTML = `<span>${pot.icon} ${pot.name}</span> <b>×${cnt}</b> <kbd>${potKeys[idx]}</kbd>`;
      btn.addEventListener('click', () => {
        if (currentBattle.usePotion(pot.id)) {
          saveRun();
        }
      });
      potRow.appendChild(btn);
    });

    // 战报日志
    const logEl = $('battle-log');
    logEl.innerHTML = bState.logs.slice(0, 6).map((l) => `<div class="log-line">${l}</div>`).join('');
  }

  // ---- 关卡胜利处理 ----
  function handleStageVictory(stageNum, goldEarned) {
    runState.gold += goldEarned;
    Audio.coin();
    const isFirstClear = stageNum >= runState.maxUnlockedStage;
    if (stageNum + 1 > runState.maxUnlockedStage && stageNum + 1 <= 40) {
      runState.maxUnlockedStage = stageNum + 1;
    }
    saveRun();
    updateTopBar();

    const { chapterIdx, groupIdx, stageIdx } = stageIndexToCoords(stageNum);

    // 终极通关（第5章最后一关 stageNum === 39）
    if (stageNum === 39) {
      runState.completed = true;
      codex.wins = (codex.wins || 0) + 1;
      saveCodex();
      saveRun();
      openFinalVictoryModal(goldEarned);
      return;
    }

    // 章节通关（第 1、2、3、4 章的第 8 关：stageNum = 7, 15, 23, 31）且还没升过该阶
    const isChapterEnd = groupIdx === 1 && stageIdx === 3 && chapterIdx < 4;
    if (isChapterEnd && runState.evolutionIds.length === chapterIdx) {
      runState.pendingAscensionTier = chapterIdx;
      saveRun();
      openAscensionModal(chapterIdx);
      return;
    }

    // 缓存结算信息以便从商店返回时刷新金币显示
    runState._lastResultGold = goldEarned;
    runState._lastResultBonus = isFirstClear && stageIdx === 3;
    $('result-title').textContent = stageIdx === 3 ? '🏆 组 BOSS 讨伐成功！' : '⚔️ 战斗胜利！';
    $('result-desc').textContent = `缴获金币 +${goldEarned}${runState._lastResultBonus ? '（首通 Boss 丰厚赏金！）' : ''}，当前金币：${runState.gold}。`;
    $('btn-result-primary').textContent = '继续下一关 (Space)';
    $('btn-result-primary').onclick = () => startStage(Math.min(39, stageNum + 1));
    $('btn-result-retry').classList.add('hidden');
    $('modal-result').classList.remove('hidden');
  }

  function handleStageDefeat() {
    $('result-title').textContent = '💀 骑士重伤撤退';
    $('result-desc').textContent = '放心！金币、永久装备和升阶形态全部保留。可以先去营地锻造装备或买药水，再回来挑战本关！';
    $('btn-result-primary').textContent = '重战当前关卡 (Space)';
    $('btn-result-primary').onclick = () => startStage(runState.currentStage);
    $('btn-result-retry').classList.add('hidden');
    $('modal-result').classList.remove('hidden');
  }

  // ---- 骑士升阶仪式（3 选 1 进化！） ----
  function openAscensionModal(tierIdx) {
    const cls = CLASSES[runState.classId];
    const choices = cls.evolutions[tierIdx];
    const targetTierNum = tierIdx + 2;
    const tierTitles = ['', '', '二阶转职', '三阶进阶', '四阶传奇圣化', '五阶神话冠位'];

    $('ascend-subtitle').textContent = `恭喜通关第 ${tierIdx + 1} 章！请为【${runState.currentTitle}】选择「${tierTitles[targetTierNum]}」进化路线（3 选 1）：`;
    const grid = $('ascend-grid');
    grid.innerHTML = '';

    choices.forEach((evo) => {
      const mergedVisual = Object.assign({}, runState.visual, evo.visual || {});
      const card = document.createElement('div');
      card.className = 'ascend-card';

      const bonusTags = [];
      if (evo.bonuses.hp) bonusTags.push(`❤️生命+${evo.bonuses.hp}`);
      if (evo.bonuses.atk) bonusTags.push(`⚔️攻击+${evo.bonuses.atk}`);
      if (evo.bonuses.def) bonusTags.push(`🛡️防御+${evo.bonuses.def}`);
      if (evo.bonuses.crit) bonusTags.push(`💥暴击+${evo.bonuses.crit}%`);
      if (evo.bonuses.dodge) bonusTags.push(`💨闪避+${evo.bonuses.dodge}%`);

      card.innerHTML = `
        <div class="ascend-badge">${evo.tag}</div>
        <canvas class="ascend-preview" width="136" height="136"></canvas>
        <div class="ascend-name">${evo.name}</div>
        <p class="ascend-desc">${evo.desc}</p>
        <div class="ascend-bonuses">${bonusTags.map((b) => `<span>${b}</span>`).join('')}</div>
        ${
          evo.skillUpgrade
            ? `<div class="ascend-skill-up"><b>✨ 技能蜕变 → ${evo.skillUpgrade.name}</b><br>${evo.skillUpgrade.desc}</div>`
            : `<div class="ascend-skill-up"><b>🌟 传奇被动质变</b><br>${evo.desc}</div>`
        }
        <button class="btn btn-gold ascend-pick">选择升阶为 ${evo.name}</button>
      `;

      const cv = card.querySelector('canvas');
      Renderer.renderPreview(cv, {
        color: cls.color,
        accent: cls.accent,
        helmet: cls.helmet,
        weapon: cls.weapon,
        visual: mergedVisual,
        tier: targetTierNum,
        expression: 'victory',
      });

      card.querySelector('.ascend-pick').addEventListener('click', () => {
        Audio.ascend();
        runState.tier = targetTierNum;
        runState.currentTitle = evo.name;
        runState.evolutionIds.push(evo.id);
        runState.evolutionNames.push(evo.name);
        runState.visual = mergedVisual;
        runState.pendingAscensionTier = null;
        recordCodex(runState.classId, evo.id);
        saveRun();
        $('modal-ascend').classList.add('hidden');
        startStage(Math.min(39, runState.currentStage + 1));
      });

      grid.appendChild(card);
    });

    Audio.ascend();
    $('modal-ascend').classList.remove('hidden');
  }

  // ---- 营地商店（永久装备锻造 + 炼金药水） ----
  function openShopModal() {
    Audio.click();
    renderShopContent();
    $('modal-shop').classList.remove('hidden');
  }

  function renderShopContent() {
    $('shop-gold').textContent = `💰 当前金币：${runState.gold}`;
    const gearEl = $('shop-gear-list');
    gearEl.innerHTML = '';

    SHOP_GEAR.forEach((g) => {
      const lv = runState.gear[g.slot] || 0;
      const next = g.tiers[lv];
      const item = document.createElement('div');
      item.className = 'shop-item';
      if (next) {
        const afford = runState.gold >= next.cost;
        item.innerHTML = `
          <div class="shop-item-info">
            <div class="shop-item-title">${g.icon} ${g.name} <span class="lv-tag">Lv.${lv} → ${lv + 1}</span></div>
            <div class="shop-item-sub">下一级：<b>${next.name}</b>（${next.desc}）</div>
          </div>
          <button class="btn ${afford ? 'btn-gold' : 'btn-muted'} buy-btn" ${afford ? '' : 'disabled'}>💰 ${next.cost}</button>
        `;
        item.querySelector('.buy-btn').addEventListener('click', () => {
          if (runState.gold < next.cost) return;
          runState.gold -= next.cost;
          runState.gear[g.slot] = lv + 1;
          Audio.coin();
          saveRun();
          renderShopContent();
          updateTopBar();
        });
      } else {
        item.innerHTML = `
          <div class="shop-item-info">
            <div class="shop-item-title">${g.icon} ${g.name} <span class="lv-tag max">已满级 Lv.5</span></div>
            <div class="shop-item-sub">神级锻造已完成！</div>
          </div>
          <button class="btn btn-muted" disabled>MAX</button>
        `;
      }
      gearEl.appendChild(item);
    });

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
          <div class="shop-item-title">${pot.icon} ${pot.name} <span class="lv-tag">持有 ${cnt}/${pot.maxCarry}</span></div>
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

  // ---- 章节关卡地图（可自由重刷前面关卡攒金币） ----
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
        gRow.innerHTML = `<div class="map-grp-label">${grp.name}</div>`;
        const stagesRow = document.createElement('div');
        stagesRow.className = 'map-stages';

        grp.stages.forEach((st, sIdx) => {
          const absIdx = cIdx * 8 + gIdx * 4 + sIdx;
          const unlocked = absIdx <= runState.maxUnlockedStage;
          const cleared = absIdx < runState.maxUnlockedStage;
          const btn = document.createElement('button');
          btn.className = 'map-stage-btn' + (st.isBoss ? ' is-boss' : '') + (absIdx === runState.currentStage ? ' is-now' : '') + (cleared ? ' is-cleared' : '');
          btn.disabled = !unlocked;
          btn.innerHTML = `<span class="ms-num">${cIdx + 1}-${gIdx * 4 + sIdx + 1}</span><span class="ms-name">${st.name.replace(/【.*?】/, '')}</span>${st.isBoss ? '<span class="ms-boss">BOSS</span>' : ''}`;
          btn.addEventListener('click', () => startStage(absIdx));
          stagesRow.appendChild(btn);
        });
        gRow.appendChild(stagesRow);
        box.appendChild(gRow);
      });
      wrap.appendChild(box);
    });

    $('modal-map').classList.remove('hidden');
  }

  // ---- 骑士履历与图鉴 ----
  function openCodexModal() {
    Audio.click();
    const wrap = $('codex-content');
    let html = '';
    if (runState) {
      html += `<div class="codex-path"><b>本局升阶轨迹：</b> ${runState.evolutionNames.join(' ➔ ')}</div>`;
    }
    html += `<div class="codex-summary">已解锁初始职业：${codex.unlockedClasses.length}/6 ｜ 已解锁升阶形态：${codex.unlockedEvos.length}/72 ｜ 通关次数：${codex.wins || 0}</div>`;

    CLASS_ORDER.forEach((cid) => {
      const cls = CLASSES[cid];
      const unlockedC = codex.unlockedClasses.includes(cid);
      html += `<div class="codex-class"><h4>${cls.name} ${unlockedC ? '✅' : '🔒'}</h4><div class="codex-evos">`;
      cls.evolutions.forEach((tierArr, tIdx) => {
        tierArr.forEach((evo) => {
          const got = codex.unlockedEvos.includes(evo.id);
          html += `<span class="codex-chip ${got ? 'got' : ''}" title="${got ? evo.desc : '尚未解锁'}">${tIdx + 2}阶 · ${got ? evo.name : '???'}</span>`;
        });
      });
      html += `</div></div>`;
    });

    wrap.innerHTML = html;
    $('modal-codex').classList.remove('hidden');
  }

  // ---- 终极通关盛典 ----
  function openFinalVictoryModal(goldEarned) {
    const secs = Math.max(1, (Date.now() - (runState.startedAt || Date.now())) / 1000);
    $('final-summary').innerHTML = `
      <p>你率领 <b>${runState.currentTitle}</b> 斩杀了终焉黑曜魔王·哈基米暗影皇！</p>
      <p><b>本局升阶路线：</b>${runState.evolutionNames.join(' ➔ ')}</p>
      <p><b>通关耗时：</b>${formatTime(secs)} ｜ <b>总计关卡：</b>40/40 ｜ <b>末战赏金：</b>+${goldEarned} 金币</p>
    `;
    const cls = CLASSES[runState.classId];
    Renderer.renderPreview($('final-knight-canvas'), {
      color: cls.color,
      accent: cls.accent,
      helmet: cls.helmet,
      weapon: cls.weapon,
      visual: runState.visual,
      tier: runState.tier,
      expression: 'victory',
    });
    $('modal-final').classList.remove('hidden');
  }

  function closeAllModals() {
    ['modal-result', 'modal-shop', 'modal-ascend', 'modal-map', 'modal-codex', 'modal-final'].forEach((id) => {
      $(id).classList.add('hidden');
    });
  }

  // ---- 绑定全局按钮与快捷键 ----
  function init() {
    $('btn-resume').addEventListener('click', resumeRun);
    $('btn-codex-home').addEventListener('click', openCodexModal);
    $('btn-codex-battle').addEventListener('click', openCodexModal);
    $('btn-shop').addEventListener('click', openShopModal);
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

    $('btn-mute').addEventListener('click', () => {
      const m = Audio.toggleMute();
      $('btn-mute').textContent = m ? '🔇 静音' : '🔊 音效';
    });

    // 关闭弹窗按钮
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-close-modal');
        $(target).classList.add('hidden');
        // 关闭商店后刷新战场/结算弹窗金币显示
        if (target === 'modal-shop' && currentBattle && currentBattle.state.phase === 'won') {
          const earned = runState._lastResultGold || 0;
          $('result-desc').textContent = `缴获金币 +${earned}${runState._lastResultBonus ? '（首通 Boss 丰厚赏金！）' : ''}，当前金币：${runState.gold}。`;
          $('modal-result').classList.remove('hidden');
        } else if (target === 'modal-shop' && currentBattle && currentBattle.state.phase === 'lost') {
          $('modal-result').classList.remove('hidden');
        }
      });
    });

    // 快捷键支持（让10分钟一局打起来行云流水！）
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
        !$('modal-ascend').classList.contains('hidden') ||
        !$('modal-map').classList.contains('hidden') ||
        !$('modal-codex').classList.contains('hidden')
      ) {
        if (e.key === 'Escape' && $('modal-ascend').classList.contains('hidden')) {
          closeAllModals();
        }
        return;
      }
      if (!currentBattle || currentBattle.state.phase !== 'player') return;
      if (e.key === '1') currentBattle.executePlayerAction('basic');
      else if (e.key === '2') currentBattle.executePlayerAction('skill', 0);
      else if (e.key === '3') currentBattle.executePlayerAction('skill', 1);
      else if (e.key === '4') currentBattle.executePlayerAction('skill', 2);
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
