// 哈基米骑士 2.0 - 主控、独立血统进化、18套装共鸣、15神器技能、无上限饰品与爆装界面
window.Hakimi = window.Hakimi || {};

window.Hakimi.computePlayerStats = function (runState) {
  const { CLASSES, EQUIP_SETS, getEvolutionChoices, applySkillMastery } = window.Hakimi;
  const cls = CLASSES[runState.classId];

  const lv = runState.level || 1;
  const pb = runState.permBonus || {};
  const potLv = runState.potentialLv || 0;
  const potMult = 1 + potLv * 0.04;
  const stats = {
    maxHp: Math.round((cls.stats.hp + (lv - 1) * 14 + (pb.hp || 0)) * potMult),
    atk: Math.round((cls.stats.atk + (lv - 1) * 3 + (pb.atk || 0)) * potMult),
    def: Math.round((cls.stats.def + (lv - 1) * 1 + (pb.def || 0)) * potMult),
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

  // 1.5 应用技能研习等级（开局即解锁全 3 技能 Lv.1，可升级强化至 Lv.5 圆满质变！）
  const rawSk = runState.skillLevels || [1, 1, 1];
  const skLevels = [Math.max(1, rawSk[0] || 1), Math.max(1, rawSk[1] || 1), Math.max(1, rawSk[2] || 1)];
  const masteredSkills = skills.map((sk, idx) => applySkillMastery(sk, skLevels[idx], runState.classId, idx));

  // 2. 叠加 5 大基础装备槽属性 + 黄金及以上/神器附带技能 + 统计同系列同品质套装件数
  const equipped = runState.equipped || {};
  const setCounts = {};
  let wildcardCount = 0;

  Object.values(equipped).forEach((item) => {
    if (!item) return;
    const effSt = window.Hakimi.Loot ? window.Hakimi.Loot.getEffectiveStats(item) : item.stats;
    if (effSt) {
      stats.maxHp += effSt.hp || 0;
      stats.atk += effSt.atk || 0;
      stats.def += effSt.def || 0;
      stats.crit += effSt.crit || 0;
      stats.dodge += effSt.dodge || 0;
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

  // 5. 🌌 叠加「永夜星盘」跨局永久传承星位加成！
  try {
    const rawCodex = JSON.parse(localStorage.getItem('hakimi_knight_v2_codex') || '{}');
    const astLevels = (rawCodex && rawCodex.astrolabe) || {};
    (window.Hakimi.ASTROLABE_NODES || []).forEach((node) => {
      const lv = Math.max(0, Math.min(node.maxLv, astLevels[node.id] || 0));
      if (lv > 0 && node.apply) node.apply(stats, passive, lv);
    });
    if (window.Hakimi.applyAstrolabeEmber && (astLevels.ast_ember || 0) > 0) {
      window.Hakimi.applyAstrolabeEmber(stats, astLevels.ast_ember);
    }
  } catch {}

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
    Loot, Audio, Renderer, Battle, ItemIcons, Events, getEvolutionChoices, xpForNextLevel, SKILL_UNLOCK_LEVELS,
  } = window.Hakimi;

  function formatStatDeltaHtml(newItem, curEq) {
    if (!newItem || newItem.kind === 'accessory') return '';
    if (!curEq) {
      return `<div class="stat-delta-row"><span class="delta-up">✨ 空槽位 · 穿戴即刻生效上述全部属性</span></div>`;
    }
    const ns = Loot.getEffectiveStats(newItem);
    const os = Loot.getEffectiveStats(curEq);
    const keys = [
      ['hp', '❤️', ''],
      ['atk', '⚔️', ''],
      ['def', '🛡️', ''],
      ['crit', '💥', '%'],
      ['dodge', '💨', '%'],
    ];
    const parts = [];
    keys.forEach(([k, ico, suf]) => {
      const nv = ns[k] || 0;
      const ov = os[k] || 0;
      const diff = nv - ov;
      if (diff > 0) parts.push(`<span class="delta-up">${ico}+${diff}${suf}</span>`);
      else if (diff < 0) parts.push(`<span class="delta-dn">${ico}${diff}${suf}</span>`);
    });
    if (parts.length === 0) return `<div class="stat-delta-row"><span class="delta-eq">与当前装备属性持平</span></div>`;
    return `<div class="stat-delta-row">${parts.join('')}</div>`;
  }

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
          el.innerHTML = `${m ? '🔇' : '🔊'}<span>${m ? '静音' : '音效'}</span>`;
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
          el.innerHTML = `${bgm ? '🎵' : '🔕'}<span>${bgm ? '音乐' : '关乐'}</span>`;
        }
        el.classList.toggle('off', !bgm);
      }
    });
  }

  function loadCodex() {
    try {
      const c = JSON.parse(localStorage.getItem(CODEX_KEY)) || { unlockedClasses: [], unlockedEvos: [], artifactsFound: [], wins: 0 };
      if (!c.astrolabe) c.astrolabe = {};
      if (c.starShards === undefined) {
        c.starShards = Math.max(15, (c.maxStageReached || 0) * 5 + (c.wins || 0) * 40);
      }
      return c;
    } catch {
      return { unlockedClasses: [], unlockedEvos: [], artifactsFound: [], wins: 0, starShards: 15, astrolabe: {} };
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
    const c = Math.max(0, Math.min(43, idx));
    if (c >= 40) return { chapterIdx: 5, groupIdx: 0, stageIdx: c - 40 };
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
          contSub.textContent = `${saved.currentTitle} · 第${c.chapterIdx + 1}章 ${c.chapterIdx + 1}-${c.groupIdx * 4 + c.stageIdx + 1}`;
        }
      } else {
        contBtn.classList.add('hidden');
      }
    }

    if (titleAnimId) cancelAnimationFrame(titleAnimId);
    let tt = 0;
    const bgCanvas = $('title-bg-canvas');
    if (!bgCanvas) return;
    const bgCtx = bgCanvas.getContext('2d');

    function animTitle() {
      tt += 0.02;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bw = Math.max(320, window.innerWidth);
      const bh = Math.max(420, window.innerHeight);
      if (bgCanvas.width !== bw * dpr || bgCanvas.height !== bh * dpr) {
        bgCanvas.width = bw * dpr;
        bgCanvas.height = bh * dpr;
      }
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      window.Hakimi.BgRenderer.render(bgCtx, bw, bh, 'title', tt, 0);
      titleAnimId = requestAnimationFrame(animTitle);
    }
    animTitle();
  }

  // ---- 3A 全屏角色选择祭坛 ----
  function renderClassSelect() {
    Audio.setScene('menu');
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
      });
      dock.appendChild(btn);
      dockCanvases.push({ canvas: btn.querySelector('canvas'), cls });
    });

    const tagEl = document.querySelector('.select-topbar .game-tagline');
    if (tagEl) {
      const cyc = getCycleCount();
      tagEl.textContent =
        cyc >= 2
          ? `第 ${cyc + 1} 周目已启 · 每关叠加双重日蚀异变 · 隐藏第六章已解封`
          : cyc === 1
          ? '二周目已启 · 每关附带日蚀异变 · 4 大隐藏职业与第六章已解封'
          : '择一星核骑士，步入日蚀圣殿（首通第 5 章解封 4 隐藏职业与多周目异变）';
    }

    updateSelectDossier(selectedClassId);

    // 实时动态祭坛背景 + 大主角展示动画循环
    if (selectAnimId) cancelAnimationFrame(selectAnimId);
    let st = 0;
    const bgCanvas = $('select-bg-canvas');
    const heroCanvas = $('hero-showcase-canvas');
    const bgCtx = bgCanvas.getContext('2d');

    function anim() {
      st += 0.025;
      // 满屏血月古堡背景（手机竖屏按真实宽度渲染，零横向压扁！）
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const bw = Math.max(320, window.innerWidth);
      const bh = Math.max(420, window.innerHeight);
      if (bgCanvas.width !== bw * dpr || bgCanvas.height !== bh * dpr) {
        bgCanvas.width = bw * dpr;
        bgCanvas.height = bh * dpr;
      }
      bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      window.Hakimi.BgRenderer.render(bgCtx, bw, bh, 'altar', st, 0);

      // 中央大骑士 3A Gemini 完整肖像展示（全画框呈现，左右圆球手与兵器 100% 完整可见！）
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

      // 底部 6 职业 Gemini 3A 锻铁徽章微动画
      dockCanvases.forEach((d, idx) => {
        Renderer.renderHeroPortrait(d.canvas, d.cls.id, {
          t: st + idx * 0.6,
          rimColor: d.cls.id === selectedClassId ? '#ffd166' : d.cls.eyeColor,
          fallback: {
            color: d.cls.color, accent: d.cls.accent, eyeColor: d.cls.eyeColor,
            helmet: d.cls.helmet, weapon: d.cls.weapon, t: st + idx * 0.6, tier: 1,
          },
        });
      });

      selectAnimId = requestAnimationFrame(anim);
    }
    anim();
  }

  function updateSelectDossier(cid) {
    const cls = CLASSES[cid];
    const unlocked = isClassUnlocked(cid);
    const lockMeta = window.Hakimi.Story && window.Hakimi.Story.LOCKED_CLASS_LORE && window.Hakimi.Story.LOCKED_CLASS_LORE[cid];
    $('showcase-caption').textContent = unlocked ? `${cls.name} · ${cls.role}` : `🔒 禁忌血脉 · ${cls.name}`;
    $('dossier-name').textContent = cls.name;
    $('dossier-role').textContent = unlocked ? cls.role : (lockMeta ? lockMeta.faction : '封印血脉');
    $('dossier-desc').textContent = cls.desc;
    $('dossier-stats').innerHTML = `
      <span>❤️ 生命 ${cls.stats.hp}</span>
      <span>⚔️ 攻击 ${cls.stats.atk}</span>
      <span>🛡️ 防御 ${cls.stats.def}</span>
      <span>💥 暴击 ${cls.stats.crit}%</span>
      <span>💨 闪避 ${cls.stats.dodge}%</span>
    `;
    if (!unlocked && lockMeta) {
      $('dossier-passive').innerHTML = `
        <div class="dossier-lock-scroll">
          <div>🔒 <b>教廷封印密卷：</b>${lockMeta.whisper}</div>
          <div style="margin-top:4px">✦ 解封条件：<b>${lockMeta.milestone}</b></div>
        </div>
      `;
    } else {
      $('dossier-passive').innerHTML = `<b>✦ 被动 · ${cls.passive.name}：</b>${cls.passive.desc}`;
    }
    const basicRow = `<div class="d-skill-row d-basic-row"><b>${cls.basic.icon} 普攻 · ${cls.basic.name}</b>（无CD·+1战魂）：${cls.basic.desc}</div>`;
    $('dossier-skills').innerHTML =
      basicRow +
      cls.skills
        .map((s) => `<div class="d-skill-row"><b>${s.icon} ${s.name}</b>（CD ${s.cd}）：${s.desc}</div>`)
        .join('');
    const startBtn = $('btn-start-expedition');
    if (!unlocked && lockMeta) {
      startBtn.disabled = true;
      startBtn.classList.add('is-locked-btn');
      startBtn.textContent = `🔒 ${lockMeta.milestone}`;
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
      equipped: { helmet: null, armor: null, pants: null, boots: null, weapon: null },
      bag: [],
      accessories: [], // 无上限独立饰品！
      potions: classId === 'priest'
        ? { heal: 3, shield: 2, haste: 0, fury: 1, venom: 1 } // 牧师被动：开局自带丰厚药水！
        : { heal: 2, shield: 1, haste: 0, fury: 0, venom: 1 },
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

  function resumeRun() {
    const saved = loadRun();
    if (!saved) return;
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
    if (saved.dust === undefined) saved.dust = 40;
    if (!saved.permBonus) saved.permBonus = { hp: 0, atk: 0, def: 0 };
    if (!saved.nextBattleBuff) saved.nextBattleBuff = {};
    if (!saved.triggeredEvents) saved.triggeredEvents = [];
    if (!saved.seenEvents) saved.seenEvents = [];
    if (saved.potions && saved.potions.venom === undefined) saved.potions.venom = 1;
    if (!saved.alchemyMats) saved.alchemyMats = {};
    // 自动精炼旧存档里超过 6 字的装备/饰品名称，保证新旧存档全员 ≤ 6 字！
    const clampName = (it) => {
      if (!it || !it.name || it.name.length <= 6) return;
      const clean = it.name.replace(/^.*?·/, '');
      it.name = clean.length <= 6 ? clean : clean.slice(0, 2) + clean.slice(-3);
    };
    Object.values(saved.equipped || {}).forEach(clampName);
    (saved.bag || []).forEach(clampName);
    (saved.accessories || []).forEach(clampName);
    runState = saved;
    Audio.click();
    showScreen('battle');
    startStage(runState.currentStage);
    if (runState.pendingAscensionDepth !== null && runState.pendingAscensionDepth !== undefined) {
      openAscensionModal(runState.pendingAscensionDepth);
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

  // ---- 进入关卡 ----
  function startStage(stageNum) {
    hideTooltip();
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
    $('hud-stage').textContent = `第 ${stageNum + 1}/${isSanctumUnlocked() ? 44 : 40} 关 · ${stage.name}`;
    const mechPill = $('hud-mechanic-pill');
    if (mechPill) {
      const shortRules = {
        swarm: '🥚 每2回合产卵 · 拍碎虫卵引爆【碎卵酸爆】',
        ghost: '👻 亡灵可复活5次并召鬼兵 · 破防/超载斩杀直接【超度】',
        abyss: '👁️ 15层触发深渊爆发 · G弹反可净蚀-2层 / ≥8层超载逆转-2层',
        blood: '😈 魔族沉睡/重伤(G弹反可反弹) · 🩸 毒油破血族吸血',
        finale: '🌌 终局高穿甲死斗 · 善用 G 弹反与破防超载！',
        sanctum: '☀️🌑 隐藏第六章：圣光态吃真伤破防翻倍 · 日蚀态 G 弹反破神！',
      };
      mechPill.textContent = shortRules[chapter.key] || chapter.subtitle;
      mechPill.onmouseenter = () => showTooltip(`📜 ${chapter.name} · 专属机制与反制`, chapter.subtitle, chapter.mechanicHint);
      mechPill.onmouseleave = hideTooltip;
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
          ? `🌀 ${stageMut.cycleName}双异变 · ${stageMut.short}`
          : `🌀 ${stageMut.cycleName}异变 · ${stageMut.short}`;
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
          ? `✅ 悬赏达成：${b.label}（${b.rewardText}）`
          : failed
            ? `❌ 悬赏未达：${b.label}`
            : `🎯 悬赏：${b.icon} ${b.label} ➔ ${b.rewardText}`;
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
      $('abyss-count').textContent = `${st}/15 层` + (st >= 12 ? ' ⚠️15层必死!' : st >= 8 ? ' (封1·2技)' : st >= 4 ? ' (封1技)' : ' (4/8/12封技·15必死)');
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
      ocBtn.textContent = isArmed ? '⚡ 超载武装·出招' : isFull ? '🔥 超载 [V]' : `战魂 ${soul}/${maxSoul}`;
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
        <span class="slot-icon">🛡️</span>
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

    // 独立饰品无上限：爆出直接永久佩戴进饰品陈列柜！基础装备放入背包待穿/一键穿戴！
    finalDrops.forEach((item) => {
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

    // 隐藏第六章第 44 关（6-4 真最终 BOSS）：触发 5 职业分支好莱坞真结局！
    if (stageNum === 43) {
      runState.completed = true;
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
    $('result-hero-title').textContent = `${runState.currentTitle}（⚔️${comp.atk} · ❤️${comp.maxHp}）`;
    Renderer.renderPreview(canvas, {
      color: cls.color, accent: cls.accent,
      eyeColor: (runState.visual && runState.visual.eyeColor) || cls.eyeColor,
      helmet: cls.helmet, weapon: cls.weapon,
      visual: runState.visual || {}, gearVisual: Renderer.buildGearVisual(runState),
      tier: runState.tier || 1, setAura: comp.activeSetAura || null, expression: 'victory', t: 0.7,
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
    seal.textContent = grade;
    seal.className = `victory-grade-seal grade-${grade}`;

    $('result-title').textContent = drops.some((d) => d.isArtifact) ? '🌟 传说神器突变降世！' : '⚔️ 战斗胜利 · 战利品与战报结算';
    $('result-desc').textContent = `缴获金币 +${goldEarned} ｜ 经验 +${xpEarned || 0} ｜ ✨星辰碎片（星盘永久）已进账 ｜ 战利品 ${drops.length} 件`;

    // 战绩数据芯片条
    const hpPct = Math.round(((report && report.hpRatio) || 1) * 100);
    $('result-telemetry').innerHTML = `
      <span class="vt-chip">⏱️ <b>${report.turns || 1}</b> 回合</span>
      <span class="vt-chip">💥 最高单击 <b>${report.maxHit || 0}</b></span>
      <span class="vt-chip">⚡ 破防 <b>${report.breaks || 0}</b></span>
      <span class="vt-chip">🛡️ 弹反 <b>${report.parries || 0}</b></span>
      <span class="vt-chip">❤️ 余血 <b>${hpPct}%</b></span>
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
    if ((levelNotices && levelNotices.length > 0) || sp > 0) {
      lvBanner.classList.remove('hidden');
      lvBanner.innerHTML = `
        <div>${levelNotices && levelNotices.length > 0 ? levelNotices.join('<br>') : `⚡ 你有 <b>${sp}</b> 点未分配技能点！`}</div>
        ${sp > 0 ? `<button id="btn-victory-go-skills" class="btn btn-gold btn-sm" style="width:100%">⚡ 立刻强化技能（SP ${sp}）</button>` : ''}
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
            <div class="lc-head"><span style="color:${r.color}">[${r.name}] ${item.name}</span><span class="lc-tag">${item.smartMatch ? '🎯 契合本职 · ' : ''}∞ 独立饰品已佩戴</span></div>
            <div class="lc-stats">${formatStatBrief(item.stats)}</div>
          </div>
        `;
      } else {
        gearDropUids.push(item.uid);
        const slotInfo = EQUIP_SLOTS.find((s) => s.id === item.slot);
        const curEq = runState.equipped[item.slot];
        const isBetter = !curEq || Loot.calcGearScore(item) > Loot.calcGearScore(curEq);
        const smartBadge = item.signatureFor
          ? '<span class="smart-loot-pill is-sig">👑 职业专属核心</span>'
          : item.smartMatch
          ? '<span class="smart-loot-pill">🎯 契合本职</span>'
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
            ${(item.skills || []).map((s) => `<div class="lc-skill">${s.type === 'active' ? '⚡' : '✦'} <b>${s.name}</b>：${s.desc}</div>`).join('')}
            <div class="lca-actions">
              <button class="btn btn-sm ${isBetter ? 'btn-gold' : 'btn-outline'} quick-eq-btn">${isBetter ? '⬆ 推荐穿戴' : '穿戴替换'}</button>
              <button class="btn btn-sm btn-outline quick-sell-btn">💰 售出 +${item.sell}金</button>
            </div>
          </div>
        `;
        const eqBtn = card.querySelector('.quick-eq-btn');
        const sellBtn = card.querySelector('.quick-sell-btn');
        eqBtn.addEventListener('click', () => {
          equipItemFromBag(item.uid);
          eqBtn.textContent = '✅ 已穿戴';
          eqBtn.disabled = true;
          sellBtn.disabled = true;
          sellBtn.style.opacity = '0.35';
          renderVictoryHeroPreview(true);
          updateTopBar();
        });
        sellBtn.addEventListener('click', () => {
          sellItemFromBag(item.uid);
          sellBtn.textContent = `✅ +${item.sell}金`;
          sellBtn.disabled = true;
          eqBtn.disabled = true;
          eqBtn.style.opacity = '0.35';
          card.style.opacity = '0.55';
          updateTopBar();
        });
      }
      lootWrap.appendChild(card);
    });

    // 本关速卖黑铁/青铜按钮
    const sellLowBtn = $('btn-result-sell-low');
    const hasLow = drops.some((d) => d.kind !== 'accessory' && (d.rarity === 'iron' || d.rarity === 'bronze'));
    sellLowBtn.classList.toggle('hidden', !hasLow);
    sellLowBtn.disabled = false;
    sellLowBtn.textContent = '💰 速卖本关黑铁/青铜';
    sellLowBtn.onclick = () => {
      let earned = 0;
      drops.forEach((d) => {
        if (d.kind !== 'accessory' && (d.rarity === 'iron' || d.rarity === 'bronze')) {
          const idx = runState.bag.findIndex((b) => b.uid === d.uid);
          if (idx >= 0) {
            earned += runState.bag[idx].sell || 15;
            runState.bag.splice(idx, 1);
          }
        }
      });
      if (earned > 0) {
        let dustEarned = 0;
        drops.forEach((d) => {
          if (d.kind !== 'accessory' && (d.rarity === 'iron' || d.rarity === 'bronze')) {
            dustEarned += Loot.getDustYield(d);
          }
        });
        runState.gold += earned;
        runState.dust = (runState.dust || 0) + dustEarned;
        Audio.coin();
        saveRun();
        updateTopBar();
        sellLowBtn.textContent = `✅ +${earned}金 +${dustEarned}粉尘`;
        sellLowBtn.disabled = true;
        lootWrap.querySelectorAll('.loot-card-aaa').forEach((c, i) => {
          const d = sortedDrops[i];
          if (d && d.kind !== 'accessory' && (d.rarity === 'iron' || d.rarity === 'bronze')) {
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
      posterBtn.textContent = '📸 保存荣耀战绩海报';
      const { chapterIdx: cI, groupIdx: gI, stageIdx: sI } = stageIndexToCoords(stageNum);
      const stName = CHAPTERS[cI].groups[gI].stages[sI].name;
      posterBtn.onclick = async () => {
        Audio.click();
        posterBtn.textContent = '⏳ 生成海报中…';
        if (window.Hakimi.Poster) {
          await window.Hakimi.Poster.downloadBattlePoster(runState, stName, report, false);
          posterBtn.textContent = '✅ 海报已保存！';
        }
      };
    }

    const primary = $('btn-result-primary');
    const nextSt = getNextStageNum(stageNum);
    const shouldEvent = !willAscend && (stageNum % 2 === 1) && !(runState.triggeredEvents || []).includes(stageNum) && stageNum < 39;
    if (willAscend) {
      primary.textContent = '👑 开启章节升阶仪式（3选1）';
      primary.onclick = () => {
        $('modal-result').classList.add('hidden');
        openAscensionModal(runState.pendingAscensionDepth);
      };
    } else if (shouldEvent) {
      primary.textContent = stageNum % 4 === 3 ? '🔥 前往远征篝火营地 (Space)' : '🕯️ 探索暗黑奇遇事件 (Space)';
      primary.onclick = () => {
        $('modal-result').classList.add('hidden');
        openEventModal(stageNum, nextSt);
      };
    } else {
      primary.textContent = '继续下一关 (Space)';
      primary.onclick = () => startStage(nextSt);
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

    $('btn-result-primary').textContent = '⚔️ 重战当前关卡 (Space)';
    $('btn-result-primary').onclick = () => startStage(runState.currentStage);
    $('modal-result').classList.remove('hidden');
  }

  // ---- 🌌 永夜星盘（跨局永久传承星位弹窗） ----
  let selectedAstNodeId = 'ast_atk';
  function openAstrolabeModal() {
    Audio.click();
    renderAstrolabeModal();
    $('modal-astrolabe').classList.remove('hidden');
  }

  function renderAstrolabeModal() {
    const nodes = window.Hakimi.ASTROLABE_NODES || [];
    if (!codex.astrolabe) codex.astrolabe = {};
    const shards = codex.starShards || 0;
    const totalLv = nodes.reduce((s, n) => s + (codex.astrolabe[n.id] || 0), 0);
    const maxTotal = nodes.reduce((s, n) => s + n.maxLv, 0);
    $('astrolabe-shards').textContent = `✨ 星辰碎片 ${shards}`;
    $('astrolabe-summary').textContent = `已点亮星核等级：${totalLv} / ${maxTotal}（星盘加成永久跨局生效，战败亦得碎片，支持免费洗点返还！）`;

    // 绘制连线星图 Canvas
    const canvas = $('astrolabe-canvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      // 双层星轨圆环
      ctx.save();
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(W / 2, H / 2, W * 0.39, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(W / 2, H / 2, W * 0.22, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      // 7 外环星位连至中枢 + 相邻连线
      const center = nodes.find((n) => n.id === 'ast_pen');
      const outer = nodes.filter((n) => n.id !== 'ast_pen');
      outer.forEach((n, i) => {
        const nxt = outer[(i + 1) % outer.length];
        const litA = (codex.astrolabe[n.id] || 0) > 0;
        const litB = (codex.astrolabe[nxt.id] || 0) > 0;
        ctx.strokeStyle = litA && litB ? 'rgba(255, 209, 102, 0.72)' : 'rgba(180, 165, 210, 0.2)';
        ctx.lineWidth = litA && litB ? 2.4 : 1.2;
        ctx.beginPath();
        ctx.moveTo((n.x / 100) * W, (n.y / 100) * H);
        ctx.lineTo((nxt.x / 100) * W, (nxt.y / 100) * H);
        ctx.stroke();
        if (center) {
          const litC = (codex.astrolabe[center.id] || 0) > 0;
          ctx.strokeStyle = litA && litC ? 'rgba(199, 125, 255, 0.78)' : 'rgba(180, 165, 210, 0.14)';
          ctx.beginPath();
          ctx.moveTo((n.x / 100) * W, (n.y / 100) * H);
          ctx.lineTo((center.x / 100) * W, (center.y / 100) * H);
          ctx.stroke();
        }
      });
      ctx.restore();
    }

    const layer = $('astrolabe-nodes-layer');
    layer.innerHTML = '';
    nodes.forEach((n) => {
      const lv = codex.astrolabe[n.id] || 0;
      const btn = document.createElement('button');
      btn.className = 'ast-star-btn' + (lv > 0 ? ' lit' : '') + (n.id === selectedAstNodeId ? ' selected' : '');
      btn.style.left = `${n.x}%`;
      btn.style.top = `${n.y}%`;
      btn.style.setProperty('--sc', n.color);
      btn.innerHTML = `<span class="ast-star-ico">${n.icon}</span><span class="ast-star-lv">${lv}/${n.maxLv}</span>`;
      btn.onclick = () => {
        selectedAstNodeId = n.id;
        Audio.click();
        renderAstrolabeModal();
      };
      layer.appendChild(btn);
    });

    const cur = nodes.find((n) => n.id === selectedAstNodeId) || nodes[0];
    const curLv = codex.astrolabe[cur.id] || 0;
    const isMax = curLv >= cur.maxLv;
    const cost = window.Hakimi.getAstrolabeCost ? window.Hakimi.getAstrolabeCost(cur, curLv) : 15;
    const canBuy = !isMax && shards >= cost;

    const activeSummary = nodes
      .filter((n) => (codex.astrolabe[n.id] || 0) > 0)
      .map((n) => `${n.icon} <b>${n.name}</b> Lv.${codex.astrolabe[n.id]}`)
      .join(' ｜ ') || '尚未点亮任何星位，点击星图升级永久强化！';

    const coreMaxed = window.Hakimi.isAstrolabeCoreMaxed ? window.Hakimi.isAstrolabeCoreMaxed(codex.astrolabe) : totalLv >= maxTotal;
    const emberLv = codex.astrolabe.ast_ember || 0;
    const emberCost = window.Hakimi.ASTROLABE_EMBER_COST || 30;
    const canBuyEmber = coreMaxed && shards >= emberCost;
    const emberHtml = coreMaxed
      ? `
        <div class="ast-ember-box">
          <div class="ast-ember-head"><span>✨ 终局无限节点 · 星穹余烬</span><span>当前 Lv.${emberLv}（攻/血 +${emberLv * 2}%）</span></div>
          <div class="ast-ember-desc">8 大星核已圆满！消耗多余碎片无限淬炼星穹余烬（每次 +2% 全攻与 +2% 最大生命，支持免费洗点全额返还）。</div>
          <button id="btn-ast-ember" class="btn btn-sm ${canBuyEmber ? 'btn-gold' : 'btn-muted'}" ${canBuyEmber ? '' : 'disabled'}>
            ${canBuyEmber ? `🔥 淬炼星穹余烬 Lv.${emberLv + 1}（消耗 ${emberCost} 碎片）` : `✨ 需 ${emberCost} 碎片（当前 ${shards}）`}
          </button>
        </div>
      `
      : `<div class="ast-ember-box"><div class="ast-ember-head"><span>🔒 终局无限节点 · 星穹余烬</span><span>${totalLv} / ${maxTotal}</span></div><div class="ast-ember-desc">点满全部 8 颗星核（40/40）后解锁无限叠层淬炼，多余星辰碎片永不浪费！</div></div>`;

    $('astrolabe-inspector').innerHTML = `
      <div class="ast-ins-title">${cur.icon} ${cur.name}</div>
      <div class="ast-ins-lv">当前等级：Lv.${curLv} / ${cur.maxLv} ${isMax ? '🌟 圆满' : ''}</div>
      <div class="ast-ins-desc">${cur.desc}</div>
      <button id="btn-ast-upgrade" class="btn ${canBuy ? 'btn-gold' : 'btn-muted'}" ${canBuy ? '' : 'disabled'}>
        ${isMax ? '🌟 星位已满级' : canBuy ? `✨ 点亮至 Lv.${curLv + 1}（消耗 ${cost} 星辰碎片）` : `✨ 星辰碎片不足（需 ${cost}，当前 ${shards}）`}
      </button>
      ${emberHtml}
      <div class="ast-bonus-list"><b>当前已激活星盘总览：</b><br>${activeSummary}${emberLv > 0 ? ` ｜ ✨ <b>星穹余烬</b> Lv.${emberLv}` : ''}</div>
    `;

    const upBtn = $('btn-ast-upgrade');
    if (upBtn && canBuy) {
      upBtn.onclick = () => {
        codex.starShards -= cost;
        codex.astrolabe[cur.id] = curLv + 1;
        saveCodex();
        Audio.ascend();
        if (runState) {
          updateTopBar();
          if (currentBattle && currentBattle.syncAppearance) currentBattle.syncAppearance(runState);
        }
        renderAstrolabeModal();
      };
    }

    const emberBtn = $('btn-ast-ember');
    if (emberBtn && canBuyEmber) {
      emberBtn.onclick = () => {
        codex.starShards -= emberCost;
        codex.astrolabe.ast_ember = emberLv + 1;
        saveCodex();
        Audio.ascend();
        if (runState) {
          updateTopBar();
          if (currentBattle && currentBattle.syncAppearance) currentBattle.syncAppearance(runState);
        }
        renderAstrolabeModal();
      };
    }

    const resetBtn = $('btn-astrolabe-reset');
    if (resetBtn) {
      resetBtn.disabled = totalLv === 0 && emberLv === 0;
      resetBtn.onclick = () => {
        let refund = 0;
        nodes.forEach((n) => {
          const l = codex.astrolabe[n.id] || 0;
          for (let k = 0; k < l; k++) {
            refund += window.Hakimi.getAstrolabeCost ? window.Hakimi.getAstrolabeCost(n, k) : 15;
          }
          codex.astrolabe[n.id] = 0;
        });
        if (codex.astrolabe.ast_ember > 0) {
          refund += codex.astrolabe.ast_ember * emberCost;
          codex.astrolabe.ast_ember = 0;
        }
        codex.starShards = (codex.starShards || 0) + refund;
        saveCodex();
        Audio.coin();
        if (runState) {
          updateTopBar();
          if (currentBattle && currentBattle.syncAppearance) currentBattle.syncAppearance(runState);
        }
        renderAstrolabeModal();
      };
    }
  }

  // ---- 💾 战斗实时存档与跨设备存档码（HKM1: UTF-8 安全 Base64，带完整校验防坏档！） ----
  function encodeSaveCode() {
    if (runState) saveRun();
    saveCodex();
    const activeRun = runState || loadRun();
    const payload = { v: 21, ts: Date.now(), codex, run: activeRun || null };
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return 'HKM1:' + btoa(bin);
  }

  // 🛡️ 递归安全清洗外部导入存档（剥离全部 HTML 标签字符 + 防原型链污染 + 数值合法边界，彻底免疫 DOM-XSS！）
  function sanitizeSaveValue(val, depth) {
    if ((depth || 0) > 8) return null;
    if (val === null || val === undefined) return val;
    const t = typeof val;
    if (t === 'string') {
      return val.replace(/[<>'"`]/g, '').slice(0, 120);
    }
    if (t === 'number') {
      return Number.isFinite(val) ? val : 0;
    }
    if (t === 'boolean') return val;
    if (Array.isArray(val)) {
      return val.slice(0, 260).map((item) => sanitizeSaveValue(item, (depth || 0) + 1));
    }
    if (t === 'object') {
      const clean = {};
      Object.keys(val).forEach((k) => {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
        const safeKey = String(k).replace(/[<>'"`]/g, '').slice(0, 48);
        clean[safeKey] = sanitizeSaveValue(val[k], (depth || 0) + 1);
      });
      return clean;
    }
    return null;
  }

  function decodeSaveCode(raw) {
    const str = String(raw || '').trim();
    if (!str.startsWith('HKM1:')) throw new Error('存档码必须以 HKM1: 开头');
    const b64 = str.slice(5).replace(/\s+/g, '');
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const json = new TextDecoder().decode(bytes);
    const rawData = JSON.parse(json);
    const data = sanitizeSaveValue(rawData, 0);
    if (!data || typeof data !== 'object' || !data.codex || typeof data.codex !== 'object') {
      throw new Error('存档内容结构不完整');
    }
    if (data.run && (!data.run.classId || !CLASSES[data.run.classId])) {
      throw new Error('存档职业信息无效');
    }
    // 关键数值边界安全钳制
    data.codex.wins = Math.max(0, Math.min(999, Math.floor(Number(data.codex.wins) || 0)));
    data.codex.trueWins = Math.max(0, Math.min(999, Math.floor(Number(data.codex.trueWins) || 0)));
    data.codex.starShards = Math.max(0, Math.min(999999, Math.floor(Number(data.codex.starShards) || 0)));
    if (data.run) {
      data.run.level = Math.max(1, Math.min(99, Math.floor(Number(data.run.level) || 1)));
      data.run.gold = Math.max(0, Math.min(9999999, Math.floor(Number(data.run.gold) || 0)));
      data.run.currentStage = Math.max(0, Math.min(43, Math.floor(Number(data.run.currentStage) || 0)));
      data.run.maxUnlockedStage = Math.max(0, Math.min(43, Math.floor(Number(data.run.maxUnlockedStage) || 0)));
    }
    return data;
  }

  function openSaveCodeModal() {
    Audio.click();
    const code = encodeSaveCode();
    const expEl = $('savecode-export-area');
    const impEl = $('savecode-import-area');
    const copyMsg = $('savecode-copy-msg');
    const impMsg = $('savecode-import-msg');
    const sumEl = $('savecode-summary');
    if (expEl) expEl.value = code;
    if (impEl) impEl.value = '';
    if (copyMsg) { copyMsg.textContent = '✅ 已同步保存当前战斗进度！'; copyMsg.classList.remove('is-err'); }
    if (impMsg) { impMsg.textContent = ''; impMsg.classList.remove('is-err'); }
    const activeRun = runState || loadRun();
    if (sumEl) {
      if (activeRun && CLASSES[activeRun.classId]) {
        const stInfo = stageIndexToCoords(activeRun.currentStage || 0);
        sumEl.textContent = `已封存：${CLASSES[activeRun.classId].name} Lv.${activeRun.level || 1}（第 ${stInfo.chapterIdx + 1}-${stInfo.groupIdx * 4 + stInfo.stageIdx + 1} 关入口，导入后从本关满血重战）｜ 通关 ${codex.wins || 0} 次 ｜ ✨碎片 ${codex.starShards || 0}`;
      } else {
        sumEl.textContent = `已封存局外进度：通关 ${codex.wins || 0} 次 ｜ ✨星辰碎片 ${codex.starShards || 0} ｜ 神器 ${codex.artifactsFound.length} 件`;
      }
    }
    $('modal-savecode').classList.remove('hidden');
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
    if (currentBattle && currentBattle.syncAppearance) currentBattle.syncAppearance(runState);
  }

  function sellItemFromBag(uid) {
    const idx = runState.bag.findIndex((i) => i.uid === uid);
    if (idx < 0) return;
    const item = runState.bag.splice(idx, 1)[0];
    runState.gold += item.sell || 15;
    runState.dust = (runState.dust || 0) + Loot.getDustYield(item);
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
    let totalDust = 0;
    runState.bag = runState.bag.filter((item) => {
      if (item.rarity === 'iron' || item.rarity === 'bronze') {
        total += item.sell || 15;
        totalDust += Loot.getDustYield(item);
        return false;
      }
      return true;
    });
    if (total > 0) {
      runState.gold += total;
      runState.dust = (runState.dust || 0) + totalDust;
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

  let selectedBagUid = null;
  let shopTab = 'forge';
  let selectedReforgeUid = null;
  let mapChapterTab = 0;
  let codexTab = 'tree';
  let codexClassId = 'heavy';

  function renderEquipModal() {
    const comp = window.Hakimi.computePlayerStats(runState);
    const cls = CLASSES[runState.classId];
    $('equip-summary-bar').textContent = `总战力：❤️${comp.maxHp}  ⚔️${comp.atk}  🛡️${comp.def}  💥${comp.crit}%  💨${comp.dodge}% ｜ ✨星魂粉尘：${runState.dust || 0} ｜ 独立饰品：${runState.accessories.length}件`;
    $('pd-hero-name').textContent = `${runState.currentTitle}（Lv.${runState.level || 1}）`;

    // 中央骑士纸娃娃实时绘像（同步穿戴的5槽装备与饰品实时变装！）
    Renderer.renderPreview($('equip-hero-canvas'), {
      color: cls.color, accent: cls.accent,
      eyeColor: (runState.visual && runState.visual.eyeColor) || cls.eyeColor,
      helmet: cls.helmet, weapon: cls.weapon,
      visual: runState.visual || {}, gearVisual: Renderer.buildGearVisual(runState),
      tier: runState.tier || 1, setAura: comp.activeSetAura || null, t: 0.6,
    });

    // 环绕 5 基础装备槽（2D 暗黑装备绘像图标）
    document.querySelectorAll('.pd-slot').forEach((slotEl) => {
      const slotId = slotEl.dataset.slot;
      const slotObj = EQUIP_SLOTS.find((s) => s.id === slotId);
      const item = runState.equipped[slotId];
      slotEl.classList.toggle('is-artifact', !!(item && item.isArtifact));
      if (item) {
        const r = RARITIES[item.rarity];
        slotEl.style.borderColor = r.color;
        slotEl.innerHTML = `
          ${ItemIcons.renderImgHtml(item, 'item-art-icon', 60)}
          <span class="pds-name" style="color:${r.color}">${item.name}</span>
          <span class="pds-lbl">[${r.name}] ${slotObj.name}</span>
        `;
        slotEl.onclick = () => showEquipInspector(item, true);
      } else {
        slotEl.style.borderColor = '#4e4066';
        slotEl.innerHTML = `
          <span class="pds-ico" style="opacity:0.35">${slotObj.icon}</span>
          <span class="pds-lbl">${slotObj.name} · 空</span>
        `;
        slotEl.onclick = () => {
          $('equip-inspector').innerHTML = `<div class="muted-txt">【${slotObj.name}】槽位空缺：打怪或铁匠神炉锻造获取神装！</div>`;
        };
      }
    });

    // 同系列同品质套装共鸣
    const setsEl = $('equip-sets-active');
    if (comp.activeSets.length === 0) {
      setsEl.innerHTML = `<div class="muted-txt" style="text-align:center">穿齐 2 / 4 / 5 件同系列同品质套装激活共鸣（神器百搭 +1 件）</div>`;
    } else {
      setsEl.innerHTML = comp.activeSets
        .map((a) => `
          <div class="set-active-box" style="border-color:${RARITIES[a.setDef.rarity].color}">
            <div class="set-active-title" style="color:${RARITIES[a.setDef.rarity].color}">✦ ${a.setDef.name}（${RARITIES[a.setDef.rarity].name} · ${a.count}/5）</div>
            ${a.unlockedTiers.map((t) => `<div class="set-tier-line"><b>[${t.req}件]</b> ${t.desc}</div>`).join('')}
          </div>
        `)
        .join('');
    }

    // 中区：4列暗黑网格图标背包
    const bagGrid = $('equip-bag-grid');
    bagGrid.innerHTML = '';
    if (runState.bag.length === 0) {
      bagGrid.innerHTML = `<div class="muted-txt" style="grid-column:1/-1;text-align:center;padding:24px 0">行囊空空如也，去闯关刷怪或神炉锻造吧！</div>`;
      $('equip-inspector').innerHTML = `<div class="muted-txt">点击左侧已穿装备或上方行囊图标，查看完整属性与特技</div>`;
    } else {
      let inspectedItem = runState.bag.find((i) => i.uid === selectedBagUid) || runState.bag[0];
      selectedBagUid = inspectedItem.uid;
      runState.bag.forEach((item) => {
        const r = RARITIES[item.rarity];
        const tile = document.createElement('div');
        tile.className = 'bag-tile' + (item.isArtifact ? ' is-artifact' : '') + (item.uid === selectedBagUid ? ' active' : '');
        tile.style.borderColor = r.color;
        tile.innerHTML = `
          <span class="bt-r" style="color:${r.color}">${r.name}</span>
          ${ItemIcons.renderImgHtml(item, 'item-art-icon', 56)}
          <span class="bt-tag" style="color:${r.color}">${item.subtype || item.name}</span>
        `;
        tile.addEventListener('click', () => {
          selectedBagUid = item.uid;
          bagGrid.querySelectorAll('.bag-tile').forEach((t) => t.classList.remove('active'));
          tile.classList.add('active');
          showEquipInspector(item, false);
        });
        bagGrid.appendChild(tile);
      });
      showEquipInspector(inspectedItem, false);
    }

    // 右区：3列独立饰品陈列柜（佩戴无上限 ∞，2D 珠宝绘像）
    const accGrid = $('equip-acc-grid');
    accGrid.innerHTML = '';
    if (runState.accessories.length === 0) {
      accGrid.innerHTML = `
        <div class="muted-txt" style="grid-column:1/-1;text-align:center;padding:22px 10px;line-height:1.7">
          击败敌人概率爆出独立饰品（佩戴无上限 ∞）<br>也可在 <b>⚒️ 暗黑神炉</b> 直接用金币锻造饰品！<br>
          <button id="btn-acc-go-forge" class="btn btn-outline btn-sm" style="margin-top:10px">⚒️ 去神炉打造饰品</button>
        </div>`;
      const goForge = $('btn-acc-go-forge');
      if (goForge) {
        goForge.onclick = () => {
          $('modal-equip').classList.add('hidden');
          openShopModal('forge');
        };
      }
    } else {
      runState.accessories.forEach((acc) => {
        const r = RARITIES[acc.rarity];
        const gem = document.createElement('div');
        gem.className = 'trophy-gem';
        gem.style.borderColor = r.color;
        gem.title = `${acc.name}：${formatStatBrief(acc.stats)}`;
        gem.innerHTML = `
          ${ItemIcons.renderImgHtml(acc, 'item-art-icon', 54)}
          <span class="tg-name" style="color:${r.color}">${acc.name.replace(/^.*?·/, '')}</span>
          <span class="tg-stat">${formatStatBrief(acc.stats)}</span>
        `;
        accGrid.appendChild(gem);
      });
    }
  }

  function showEquipInspector(item, isEquipped) {
    const r = RARITIES[item.rarity];
    const slotInfo = EQUIP_SLOTS.find((s) => s.id === item.slot);
    const curEq = runState.equipped[item.slot];
    const effStats = Loot.getEffectiveStats(item);
    const dustGain = Loot.getDustYield(item);
    const enhTag = item.enhance > 0 ? ` +${item.enhance}` : '';
    const box = $('equip-inspector');
    box.style.borderColor = r.color;
    box.innerHTML = `
      <div class="insp-top-row">
        ${ItemIcons.renderImgHtml(item, 'item-art-icon item-art-lg', 68)}
        <div class="insp-top-meta">
          <div class="lc-head">
            <span style="color:${r.color}">[${r.name}] ${item.name}${enhTag}</span>
            <span class="lc-set">${slotInfo.name} · ${item.setName}</span>
          </div>
          <div class="lc-stats">${formatStatBrief(effStats)}</div>
          ${!isEquipped ? formatStatDeltaHtml(item, curEq) : ''}
        </div>
      </div>
      ${(item.skills || []).map((s) => `<div class="lc-skill">${s.type === 'active' ? '⚡' : '✦'} <b>${s.name}</b>：${s.desc}</div>`).join('')}
      ${
        isEquipped
          ? `<div class="muted-txt" style="margin-top:4px">✅ 当前已穿戴在【${slotInfo.name}】槽位（可去「⚒️ 神炉」淬炼强化至 +10）</div>`
          : `<div class="bag-btns">
              <button id="insp-eq-btn" class="btn btn-gold btn-sm">⚔️ 立即穿戴</button>
              <button id="insp-sell-btn" class="btn btn-outline btn-sm">💰 分解 +${item.sell}金 +${dustGain}粉尘</button>
            </div>`
      }
    `;
    if (!isEquipped) {
      $('insp-eq-btn').onclick = () => {
        equipItemFromBag(item.uid);
        renderEquipModal();
        updateTopBar();
      };
      $('insp-sell-btn').onclick = () => {
        sellItemFromBag(item.uid);
        renderEquipModal();
        updateTopBar();
      };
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
        startStage(getNextStageNum(runState.currentStage));
      });
      grid.appendChild(card);
    });

    Audio.ascend();
    $('modal-ascend').classList.remove('hidden');
  }

  // ---- 3A 暗黑神炉 2.0：三页签（圣物锻造药柜 / +1~+10 淬炼强化 / 套装定向重铸） ----
  function openShopModal(defaultTab) {
    Audio.click();
    if (defaultTab) shopTab = defaultTab;
    renderShopContent();
    $('modal-shop').classList.remove('hidden');
  }

  function renderShopContent() {
    $('shop-gold').textContent = `💰 ${runState.gold}`;
    const dustEl = $('shop-dust');
    if (dustEl) dustEl.textContent = `✨ 粉尘 ${runState.dust || 0}`;

    $('tab-shop-forge').className = 'btn btn-sm ' + (shopTab === 'forge' ? 'btn-gold' : 'btn-outline');
    $('tab-shop-enhance').className = 'btn btn-sm ' + (shopTab === 'enhance' ? 'btn-gold' : 'btn-outline');
    $('tab-shop-reforge').className = 'btn btn-sm ' + (shopTab === 'reforge' ? 'btn-gold' : 'btn-outline');

    $('shop-pane-forge').classList.toggle('hidden', shopTab !== 'forge');
    $('shop-pane-enhance').classList.toggle('hidden', shopTab !== 'enhance');
    $('shop-pane-reforge').classList.toggle('hidden', shopTab !== 'reforge');

    const { chapterIdx } = stageIndexToCoords(runState.currentStage);

    if (shopTab === 'enhance') {
      renderEnhanceTab();
      return;
    }
    if (shopTab === 'reforge') {
      renderReforgeTab(chapterIdx);
      return;
    }

    // 页签1：3 座暗黑铁匠神炉祭坛 + 2x2 炼金药水陈列柜（v25.0 动态递增物价 + 珠宝每章限购 3 件防通胀！）
    const forgeEl = $('shop-forge-list');
    runState.shopCounts = runState.shopCounts || { normalByCh: {}, bossByCh: {}, accByCh: {}, accTotal: 0 };
    const sc = runState.shopCounts;
    const chKey = String(chapterIdx);
    const nCnt = (sc.normalByCh && sc.normalByCh[chKey]) || 0;
    const bCnt = (sc.bossByCh && sc.bossByCh[chKey]) || 0;
    const accChCnt = (sc.accByCh && sc.accByCh[chKey]) || 0;
    const accTotal = sc.accTotal || 0;
    const ACC_CH_LIMIT = 3;
    const accSoldOut = accChCnt >= ACC_CH_LIMIT;

    const gearCost = Math.round((70 + chapterIdx * 55) * Math.pow(1.22, nCnt));
    const bossGearCost = Math.round((180 + chapterIdx * 120) * Math.pow(1.28, bCnt));
    const accCost = Math.round((110 + chapterIdx * 65) * Math.pow(1.38, accTotal));
    forgeEl.innerHTML = `
      <div class="forge-altar-card">
        <div class="forge-emblem">⚒️</div>
        <div class="forge-title">铁匠锻造</div>
        <div class="forge-sub">按第 ${chapterIdx + 1} 章阶梯爆率锻造套装/独立名器（本章已锻 ${nCnt} 次，逐次微涨）</div>
        <button id="btn-forge-normal" class="btn ${runState.gold >= gearCost ? 'btn-gold' : 'btn-muted'}" style="width:100%" ${runState.gold >= gearCost ? '' : 'disabled'}>💰 ${gearCost}</button>
      </div>
      <div class="forge-altar-card" style="border-color:#ffd166">
        <div class="forge-emblem">🔥</div>
        <div class="forge-title">秘银高炉</div>
        <div class="forge-sub">BOSS 级高阶爆率！随本章锻造次数递涨（已锻 ${bCnt} 次）</div>
        <button id="btn-forge-boss" class="btn ${runState.gold >= bossGearCost ? 'btn-gold' : 'btn-muted'}" style="width:100%" ${runState.gold >= bossGearCost ? '' : 'disabled'}>💰 ${bossGearCost}</button>
      </div>
      <div class="forge-altar-card" style="border-color:#72efdd">
        <div class="forge-emblem">💍</div>
        <div class="forge-title">珠宝工坊</div>
        <div class="forge-sub">锻造本职业契合饰品永久叠加！本章限购 <b>${accChCnt}/${ACC_CH_LIMIT}</b>（随累计购买递涨）</div>
        <button id="btn-forge-acc" class="btn ${!accSoldOut && runState.gold >= accCost ? 'btn-gold' : 'btn-muted'}" style="width:100%" ${!accSoldOut && runState.gold >= accCost ? '' : 'disabled'}>${accSoldOut ? '🔒 本章已售罄' : `💰 ${accCost}`}</button>
      </div>
    `;

    $('btn-forge-normal').onclick = () => doForge(gearCost, false, false, chapterIdx, 'normal');
    $('btn-forge-boss').onclick = () => doForge(bossGearCost, true, false, chapterIdx, 'boss');
    $('btn-forge-acc').onclick = () => { if (!accSoldOut) doForge(accCost, true, true, chapterIdx, 'acc'); };

    // 2x2 炼金药水玻璃陈列柜
    const potEl = $('shop-potion-list');
    potEl.innerHTML = '';
    Object.values(POTIONS).forEach((pot) => {
      const cnt = runState.potions[pot.id] || 0;
      const maxCarry = runState.classId === 'priest' ? Math.min(6, pot.maxCarry + 2) : pot.maxCarry;
      const full = cnt >= maxCarry;
      const afford = runState.gold >= pot.cost && !full;
      const card = document.createElement('div');
      card.className = 'flask-shelf-card';
      card.innerHTML = `
        <div class="flask-orb-lg">${pot.icon}<span class="flask-cnt">${cnt}/${maxCarry}</span></div>
        <div class="shop-item-title">${pot.name}</div>
        <div class="forge-sub">${pot.desc}</div>
        <button class="btn btn-sm ${afford ? 'btn-gold' : 'btn-muted'} buy-btn" style="width:100%" ${afford ? '' : 'disabled'}>${full ? '已满' : `💰 ${pot.cost}`}</button>
      `;
      card.querySelector('.buy-btn').addEventListener('click', () => {
        if (!afford) return;
        runState.gold -= pot.cost;
        runState.potions[pot.id] = cnt + 1;
        Audio.coin();
        saveRun();
        renderShopContent();
        if (currentBattle) renderBattleControls(currentBattle.state);
      });
      potEl.appendChild(card);
    });
  }

  function doForge(cost, isBossPool, isAcc, chapterIdx, kindTag) {
    if (runState.gold < cost) return;
    runState.shopCounts = runState.shopCounts || { normalByCh: {}, bossByCh: {}, accByCh: {}, accTotal: 0 };
    const sc = runState.shopCounts;
    const chKey = String(chapterIdx);
    if (isAcc) {
      sc.accByCh = sc.accByCh || {};
      if ((sc.accByCh[chKey] || 0) >= 3) return;
      sc.accByCh[chKey] = (sc.accByCh[chKey] || 0) + 1;
      sc.accTotal = (sc.accTotal || 0) + 1;
    } else if (kindTag === 'boss') {
      sc.bossByCh = sc.bossByCh || {};
      sc.bossByCh[chKey] = (sc.bossByCh[chKey] || 0) + 1;
    } else {
      sc.normalByCh = sc.normalByCh || {};
      sc.normalByCh[chKey] = (sc.normalByCh[chKey] || 0) + 1;
    }
    runState.gold -= cost;
    const item = isAcc ? Loot.rollAccessory(chapterIdx, true, runState) : Loot.rollBaseItem(chapterIdx, isBossPool, runState);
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
    if (isAcc && currentBattle && currentBattle.syncAppearance) currentBattle.syncAppearance(runState);
    renderShopContent();
    updateTopBar();
    const r = RARITIES[item.rarity];
    $('forge-result-box').innerHTML = `<div class="forge-toast" style="border-color:${r.color};color:${r.color}">${ItemIcons.renderImgHtml(item, 'item-art-icon item-art-sm', 52)}<div>✨ 锻造成功：【${r.name}】${item.name}（${formatStatBrief(item.stats)}）${isAcc ? ' — 已永久生效！' : ' — 已放入装备背包！'}</div></div>`;
  }

  // ---- 页签2：装备 +1 ~ +10 零碎装淬炼强化 ----
  function renderEnhanceTab() {
    const grid = $('shop-enhance-grid');
    grid.innerHTML = '';
    const anyEquipped = EQUIP_SLOTS.some((s) => !!runState.equipped[s.id]);
    if (!anyEquipped && (runState.bag || []).length > 0) {
      $('enhance-result-box').innerHTML = `
        <div class="forge-toast" style="border-color:#ffd166;color:#ffe082;justify-content:space-between;flex-wrap:wrap">
          <span>💡 行囊中有 ${runState.bag.length} 件装备尚未穿戴，穿上后即可在此 100% 强化至 +10！</span>
          <button id="btn-enh-go-armory" class="btn btn-gold btn-sm">🛡️ 一键去军械库穿戴</button>
        </div>`;
      const goArm = $('btn-enh-go-armory');
      if (goArm) {
        goArm.onclick = () => {
          $('modal-shop').classList.add('hidden');
          openEquipModal();
        };
      }
    }
    EQUIP_SLOTS.forEach((slotObj) => {
      const item = runState.equipped[slotObj.id];
      const card = document.createElement('div');
      if (!item) {
        card.className = 'enh-card empty';
        card.style.cursor = 'pointer';
        card.innerHTML = `<span style="font-size:28px">${slotObj.icon}</span><div class="muted-txt">${slotObj.name}槽空缺</div><span class="enh-empty-hint">点击去军械库穿戴 ➔</span>`;
        card.onclick = () => {
          $('modal-shop').classList.add('hidden');
          openEquipModal();
        };
        grid.appendChild(card);
        return;
      }
      const r = RARITIES[item.rarity];
      const curLv = item.enhance || 0;
      const isMax = curLv >= 10;
      const cost = Loot.getEnhanceCost(item);
      const lackGold = runState.gold < cost.gold;
      const lackDust = (runState.dust || 0) < cost.dust;
      const canPay = !isMax && !lackGold && !lackDust;
      const curSt = Loot.getEffectiveStats(item, curLv);
      const nxtSt = isMax ? curSt : Loot.getEffectiveStats(item, curLv + 1);
      const previewLines = Object.keys(curSt)
        .map((k) => {
          const ico = k === 'hp' ? '❤️' : k === 'atk' ? '⚔️' : k === 'def' ? '🛡️' : k === 'crit' ? '💥' : '💨';
          return isMax ? `${ico}${curSt[k]}` : `${ico}${curSt[k]} → <b>${nxtSt[k]}</b>`;
        })
        .join('<br>');

      card.className = 'enh-card' + (item.isArtifact ? ' is-artifact' : '');
      card.style.borderColor = r.color;
      card.innerHTML = `
        <div class="enh-slot-tag" style="color:${r.color}">[${r.name} · ${slotObj.name}]</div>
        ${ItemIcons.renderImgHtml(item, 'item-art-icon item-art-lg', 64)}
        <div class="enh-name" style="color:${r.color}">${item.name}</div>
        <div class="enh-cur-lv">${isMax ? '🌟 淬炼圆满 +10' : `当前 +${curLv} → +${curLv + 1}`}</div>
        <div class="enh-preview">${previewLines}</div>
        <div class="enh-foot">
          ${isMax ? '<div class="enh-cost" style="color:#ffd166">✨ 已达满级</div>' : `<div class="enh-cost"><span class="${lackGold ? 'cost-lack' : ''}">💰${cost.gold}</span> · <span class="${lackDust ? 'cost-lack' : ''}">✨${cost.dust}粉尘</span></div>`}
          <button class="btn btn-sm ${canPay ? 'btn-gold' : 'btn-muted'} enh-do-btn" style="width:100%" ${canPay ? '' : 'disabled'}>
            ${isMax ? '🌟 已达巅峰' : canPay ? `⚡ 淬炼至 +${curLv + 1}` : lackGold && lackDust ? '金币与粉尘不足' : lackGold ? '💰 金币不足' : '✨ 粉尘不足'}
          </button>
        </div>
      `;
      card.querySelector('.enh-do-btn').addEventListener('click', () => {
        if (!canPay) return;
        runState.gold -= cost.gold;
        runState.dust = (runState.dust || 0) - cost.dust;
        Loot.enhanceItem(item);
        Audio.ascend();
        saveRun();
        if (currentBattle && currentBattle.syncAppearance) currentBattle.syncAppearance(runState);
        updateTopBar();
        renderEnhanceTab();
        $('shop-gold').textContent = `💰 ${runState.gold}`;
        $('shop-dust').textContent = `✨ 粉尘 ${runState.dust || 0}`;
        const mile = item.enhance === 5 ? ' ✨【解锁 +5 炽金星辉外观！】' : item.enhance === 10 ? ' 🌟【解锁 +10 神话双星环！】' : '';
        $('enhance-result-box').innerHTML = `<div class="forge-toast" style="border-color:${r.color};color:${r.color}">${ItemIcons.renderImgHtml(item, 'item-art-icon item-art-sm', 52)}<div>⚡ 淬炼成功！<b>${item.name} +${item.enhance}</b>（${formatStatBrief(Loot.getEffectiveStats(item))}）${mile}</div></div>`;
      });
      grid.appendChild(card);
    });
  }

  // ---- 页签3：套装同品质定向重铸（终结 4 缺 1！） ----
  function renderReforgeTab(chapterIdx) {
    const listEl = $('reforge-bag-list');
    const wbEl = $('reforge-workbench');
    const setItems = (runState.bag || []).filter((i) => i.setId && i.setId !== '__wildcard__');
    listEl.innerHTML = '';

    if (setItems.length === 0) {
      listEl.innerHTML = `<div class="muted-txt" style="padding:20px;text-align:center">行囊中暂无可重铸的【套装装备】。<br>刷怪或锻造出多余套装件后即可在此定向重铸缺失部位！</div>`;
      wbEl.innerHTML = `<div class="muted-txt" style="margin:auto;text-align:center">♻️ 定向重铸说明：<br>选中行囊里任意一件套装装备，可 100% 保留原系列与品质，重铸成该套装还缺失的部位！</div>`;
      return;
    }

    let chosen = setItems.find((i) => i.uid === selectedReforgeUid) || setItems[0];
    selectedReforgeUid = chosen.uid;

    setItems.forEach((it) => {
      const r = RARITIES[it.rarity];
      const slotInfo = EQUIP_SLOTS.find((s) => s.id === it.slot);
      const row = document.createElement('div');
      row.className = 'rf-bag-row' + (it.uid === selectedReforgeUid ? ' active' : '');
      row.style.borderColor = it.uid === selectedReforgeUid ? '#ffd166' : r.color;
      row.innerHTML = `
        ${ItemIcons.renderImgHtml(it, 'item-art-icon item-art-sm', 50)}
        <div class="rf-row-meta">
          <div class="rf-row-title" style="color:${r.color}">[${r.name}] ${it.name}</div>
          <div class="rf-row-sub">${it.setName} · 当前部位：${slotInfo.name}</div>
        </div>
      `;
      row.onclick = () => {
        selectedReforgeUid = it.uid;
        Audio.click();
        renderReforgeTab(chapterIdx);
      };
      listEl.appendChild(row);
    });

    // 右侧重铸工作台：自动标出身上这套还缺的部位！
    const r = RARITIES[chosen.rarity];
    const cost = Loot.getReforgeCost(chosen);
    const lackGold = runState.gold < cost.gold;
    const lackDust = (runState.dust || 0) < cost.dust;
    const canPay = !lackGold && !lackDust;
    const ownedSlotsOfSet = new Set();
    Object.values(runState.equipped || {}).forEach((eq) => {
      if (eq && eq.setId === chosen.setId) ownedSlotsOfSet.add(eq.slot);
    });

    wbEl.innerHTML = `
      <div class="insp-top-row" style="margin:0">
        ${ItemIcons.renderImgHtml(chosen, 'item-art-icon item-art-lg', 64)}
        <div class="insp-top-meta">
          <div style="font-size:15px;font-weight:900;color:${r.color}">${chosen.name}</div>
          <div class="muted-txt">系列：<b>${chosen.setName}</b>（${r.name}品质）｜ 保留原强化 +${chosen.enhance || 0}</div>
          <div class="enh-cost" style="margin-top:4px">重铸消耗：<span class="${lackGold ? 'cost-lack' : ''}">💰${cost.gold} 金币${lackGold ? '(缺)' : ''}</span> + <span class="${lackDust ? 'cost-lack' : ''}">✨${cost.dust} 粉尘${lackDust ? '(缺)' : ''}</span></div>
        </div>
      </div>
      <div class="pane-label" style="margin:2px 0 0">点击想要重铸成的目标部位（金框高亮为当前未穿齐的缺口部位）：</div>
      <div class="rf-target-grid" id="rf-target-grid"></div>
      <div id="reforge-result-box" class="forge-result-box"></div>
    `;

    const tGrid = $('rf-target-grid');
    EQUIP_SLOTS.forEach((slotObj) => {
      const sameSlot = slotObj.id === chosen.slot;
      const isMissing = !ownedSlotsOfSet.has(slotObj.id) && !sameSlot;
      const btn = document.createElement('button');
      btn.className = 'rf-slot-btn' + (isMissing ? ' is-missing' : '');
      btn.disabled = sameSlot || !canPay;
      btn.innerHTML = `
        <span style="font-size:20px">${slotObj.icon}</span>
        <span>${slotObj.name}</span>
        ${sameSlot ? '<span style="font-size:9px">当前部位</span>' : isMissing ? '<span class="rf-miss-badge">★ 缺口</span>' : '<span style="font-size:9px;opacity:0.7">已穿</span>'}
      `;
      btn.onclick = () => {
        if (sameSlot || !canPay) return;
        const bagIdx = runState.bag.findIndex((b) => b.uid === chosen.uid);
        if (bagIdx < 0) return;
        const fresh = Loot.reforgeSetItem(chosen, slotObj.id, chapterIdx);
        if (!fresh) return;
        runState.gold -= cost.gold;
        runState.dust = (runState.dust || 0) - cost.dust;
        runState.bag[bagIdx] = fresh;
        selectedReforgeUid = fresh.uid;
        Audio.ascend();
        saveRun();
        updateTopBar();
        renderReforgeTab(chapterIdx);
        $('shop-gold').textContent = `💰 ${runState.gold}`;
        $('shop-dust').textContent = `✨ 粉尘 ${runState.dust || 0}`;
        const rb = $('reforge-result-box');
        if (rb) {
          rb.innerHTML = `<div class="forge-toast" style="border-color:${r.color};color:${r.color}">${ItemIcons.renderImgHtml(fresh, 'item-art-icon item-art-sm', 52)}<div>♻️ 定向重铸成功！获得 <b>[${r.name}] ${fresh.name}</b>（${formatStatBrief(Loot.getEffectiveStats(fresh))}），已放入行囊！</div></div>`;
        }
      };
      tGrid.appendChild(btn);
    });
  }

  // ---- 3A 篝火营地 & 9 大暗黑肉鸽奇遇事件弹窗 ----
  function openEventModal(clearedStageNum, nextStageNum) {
    const { chapterIdx } = stageIndexToCoords(nextStageNum);
    const ev = Events.pickEventForStage(clearedStageNum, runState);
    if (!runState.triggeredEvents) runState.triggeredEvents = [];
    if (!runState.seenEvents) runState.seenEvents = [];
    if (!runState.triggeredEvents.includes(clearedStageNum)) runState.triggeredEvents.push(clearedStageNum);
    runState.seenEvents.push(ev.id);
    saveRun();

    $('event-icon').textContent = ev.icon;
    $('event-kicker').textContent = ev.kicker;
    $('event-title').textContent = ev.title;
    $('event-story').textContent = ev.story;
    $('event-outcome').classList.add('hidden');
    $('event-footer').classList.add('hidden');

    const choicesEl = $('event-choices');
    choicesEl.classList.remove('hidden');
    choicesEl.innerHTML = '';

    ev.choices.forEach((ch) => {
      const ok = !ch.canPick || ch.canPick(runState);
      const btn = document.createElement('button');
      btn.className = 'event-choice-btn';
      btn.disabled = !ok;
      btn.innerHTML = `
        <span class="ec-ico">${ch.icon}</span>
        <div class="ec-body">
          <div class="ec-top">
            <span class="ec-title">${ch.title}</span>
            <span class="ec-tag">${ch.tag}</span>
          </div>
          <div class="ec-desc">${ok ? ch.desc : '⚠️ 条件不足（金币或行囊装备不够）'}</div>
        </div>
      `;
      btn.onclick = () => {
        if (!ok) return;
        const res = ch.apply(runState, { chapterIdx, grantExperience });
        Audio.ascend();
        saveRun();
        updateTopBar();
        if (currentBattle && currentBattle.syncAppearance) currentBattle.syncAppearance(runState);

        choicesEl.classList.add('hidden');
        const outEl = $('event-outcome');
        outEl.classList.remove('hidden');
        outEl.innerHTML = `
          ${res.item ? ItemIcons.renderImgHtml(res.item, 'item-art-icon item-art-lg', 64) : `<span style="font-size:36px">${ch.icon}</span>`}
          <div>
            <h3>✨ ${res.title}</h3>
            <p>${res.outcome}</p>
          </div>
        `;
        $('event-footer').classList.remove('hidden');
        $('btn-event-continue').onclick = () => {
          $('modal-event').classList.add('hidden');
          startStage(nextStageNum);
        };
      };
      choicesEl.appendChild(btn);
    });

    Audio.chapterSting('ghost');
    $('modal-event').classList.remove('hidden');
  }

  // ---- 3A 远征沙盘节点地图（分页 5 大灾难境域 + 连线节点路径） ----
  function openMapModal() {
    Audio.click();
    mapChapterTab = stageIndexToCoords(runState.currentStage).chapterIdx;
    renderMapBoard();
    $('modal-map').classList.remove('hidden');
  }

  function renderMapBoard() {
    const tabsEl = $('map-chapter-tabs');
    tabsEl.innerHTML = '';
    const romans = ['I', 'II', 'III', 'IV', 'V', 'VI'];
    const sanctumOpen = isSanctumUnlocked();
    CHAPTERS.forEach((ch, idx) => {
      const lockedHidden = !!ch.isHidden && !sanctumOpen;
      const btn = document.createElement('button');
      btn.className = 'realm-tab' + (idx === mapChapterTab ? ' active' : '') + (lockedHidden ? ' off' : '');
      const rangeStr = idx === 5 ? '41~44 关' : `${idx * 8 + 1}~${idx * 8 + 8} 关`;
      btn.innerHTML = `<b>${romans[idx]} · ${lockedHidden ? '🔒 隐藏境' : ch.name.replace(/^.*?·\s*/, '')}</b><span>${lockedHidden ? '通关第5章解封' : rangeStr}</span>`;
      btn.addEventListener('click', () => {
        if (lockedHidden) return;
        Audio.click();
        mapChapterTab = idx;
        renderMapBoard();
      });
      tabsEl.appendChild(btn);
    });

    const ch = CHAPTERS[mapChapterTab];
    const board = $('map-content');
    board.innerHTML = `
      <div class="map-board-banner">
        <div>
          <h3>${ch.name}</h3>
          <p>${ch.mechanicHint}</p>
        </div>
      </div>
    `;

    ch.groups.forEach((grp, gIdx) => {
      const wrap = document.createElement('div');
      wrap.innerHTML = `<div class="node-track-label">${grp.name} <span style="font-size:11px;color:#72efdd;font-weight:700">（第2关后触发 🕯️暗黑奇遇 ｜ 第4关后触发 🔥篝火营地/升阶）</span></div><div class="node-track-row"></div>`;
      const row = wrap.querySelector('.node-track-row');
      grp.stages.forEach((st, sIdx) => {
        const absIdx = mapChapterTab === 5 ? (40 + sIdx) : (mapChapterTab * 8 + gIdx * 4 + sIdx);
        const unlocked = !!codex.devUnlockAll || absIdx <= runState.maxUnlockedStage;
        const cleared = absIdx < runState.maxUnlockedStage;
        const isNow = absIdx === runState.currentStage;
        if (sIdx > 0) {
          const link = document.createElement('div');
          link.className = 'node-link' + (cleared || unlocked ? ' lit' : '');
          row.appendChild(link);
        }
        const node = document.createElement('button');
        node.className = 'campaign-node' + (st.isBoss ? ' is-boss' : '') + (cleared ? ' is-cleared' : '') + (isNow ? ' is-now' : '');
        node.disabled = !unlocked;
        node.innerHTML = `
          <div class="cn-orb">${st.isBoss ? (st.bossType === 'final' ? '☠️' : '👑') : cleared ? '✓' : unlocked ? '⚔️' : '🔒'}</div>
          <span class="cn-code">第 ${mapChapterTab + 1}-${gIdx * 4 + sIdx + 1} 关</span>
          <span class="cn-name">${st.name.replace(/【.*?】/, '')}</span>
        `;
        node.addEventListener('click', () => startStage(absIdx));
        row.appendChild(node);
      });
      board.appendChild(wrap);
    });
  }

  // ---- 3A 骑士典籍（双页签：6职业树状独立进化树 + 15大传说神器殿堂） ----
  function openCodexModal() {
    Audio.click();
    if (runState) codexClassId = runState.classId;
    renderCodexContent();
    $('modal-codex').classList.remove('hidden');
  }

  function renderCodexContent() {
    const storyTabBtn = $('tab-codex-story');
    if (storyTabBtn) storyTabBtn.className = 'btn btn-sm ' + (codexTab === 'story' ? 'btn-gold' : 'btn-outline');
    $('tab-codex-tree').className = 'btn btn-sm ' + (codexTab === 'tree' ? 'btn-gold' : 'btn-outline');
    $('tab-codex-art').className = 'btn btn-sm ' + (codexTab === 'art' ? 'btn-gold' : 'btn-outline');
    const wrap = $('codex-content');

    if (codexTab === 'story') {
      const chrons = (window.Hakimi.Story && window.Hakimi.Story.CHRONICLES) || [];
      const reached = Math.max(codex.maxStageReached || 0, runState ? runState.maxUnlockedStage || 0 : 0, (codex.wins || 0) > 0 ? 40 : 0);
      const unlockedCnt = chrons.filter((c) => reached >= c.unlockStage).length;
      let html = `
        <div class="codex-story-head">
          <div class="codex-summary" style="margin:0">圣殿编年史已解锁：<b>${unlockedCnt} / ${chrons.length} 幕</b>（随远征通关章节自动解锁完整三百年日蚀真相！）</div>
          <button id="btn-codex-replay-pro" class="btn btn-gold btn-sm">🎬 重温开场序幕</button>
        </div>
        <div class="chronicle-list">
      `;
      chrons.forEach((c) => {
        const isOpen = reached >= c.unlockStage;
        html += `
          <div class="chronicle-card ${isOpen ? 'open' : 'locked'}">
            <div class="chron-top">
              <span class="chron-act">${isOpen ? '📜' : '🔒'} ${c.act}</span>
              <span class="chron-title">${isOpen ? c.title : '未解锁篇章'}</span>
            </div>
            <p class="chron-body">${isOpen ? c.body : `推进至第 ${c.unlockStage + 1} 关后自动解锁本幕圣殿密卷……`}</p>
          </div>
        `;
      });
      html += `</div>`;
      wrap.innerHTML = html;
      const repBtn = $('btn-codex-replay-pro');
      if (repBtn) {
        repBtn.onclick = () => {
          $('modal-codex').classList.add('hidden');
          if (window.Hakimi.IntroCinema) {
            window.Hakimi.IntroCinema.play();
          } else {
            openPrologueCinema();
          }
        };
      }
      return;
    }

    if (codexTab === 'art') {
      const allArts = window.Hakimi.ARTIFACTS || [];
      let html = `<div class="codex-summary">已收集传说突变神器：${codex.artifactsFound.length} / ${allArts.length}（15 件通用神器 + 10 件职业专属核心神器 · 每件自带 3 大技能 + 百搭套装 +1）</div><div class="artifact-hall-grid">`;
      allArts.forEach((a) => {
        const got = codex.artifactsFound.includes(a.name);
        const slotObj = EQUIP_SLOTS.find((s) => s.id === a.slot);
        const fakeItem = { kind: 'gear', slot: a.slot, rarity: 'artifact', isArtifact: true, name: a.name };
        const sigPill = a.signatureLabel ? `<span class="smart-loot-pill is-sig">👑 ${a.signatureLabel}</span>` : '';
        html += `
          <div class="art-hall-card ${got ? 'is-artifact' : 'locked'}">
            <div class="art-hall-top">
              ${ItemIcons.renderImgHtml(fakeItem, 'item-art-icon item-art-md', 60)}
              <div class="art-hall-meta">
                <div class="lc-head"><span style="color:#ffd166">${a.name} ${sigPill}</span><span>${got ? '✅ 已发现' : '🔒 未知'}</span></div>
                <div class="lc-stats">[${slotObj.name}] ${formatStatBrief(a.stats)}</div>
              </div>
            </div>
            ${a.skills.map((s) => `<div class="lc-skill">${s.type === 'active' ? '⚡' : '✦'} <b>${s.name}</b>：${s.desc}</div>`).join('')}
          </div>
        `;
      });
      html += `</div>`;
      wrap.innerHTML = html;
      return;
    }

    let html = '';
    if (runState) {
      html += `<div class="codex-path"><b>本局独立血统路径：</b>${runState.evolutionNames.join(' ➔ ')}</div>`;
    }
    html += `<div class="codex-summary">已解锁职业：${codex.unlockedClasses.length}/${CLASS_ORDER.length} ｜ 已探索独立节点：${codex.unlockedEvos.length}/${CLASS_ORDER.length * 120} ｜ 通关次数：${codex.wins || 0}</div>`;
    html += `<div class="codex-tree-tabs">${CLASS_ORDER.map((cid) => `<button class="btn btn-sm ${cid === codexClassId ? 'btn-gold' : 'btn-outline'} codex-cls-tab" data-cid="${cid}">${CLASSES[cid].name}</button>`).join('')}</div>`;

    const cls = CLASSES[codexClassId];
    html += `<div class="tree-branch-grid">`;
    cls.branches.forEach((b, i) => {
      const id1 = `${codexClassId}:${i}`;
      const got1 = codex.unlockedEvos.includes(id1);
      html += `
        <div class="tree-branch-col">
          <div class="tb-root">2阶 · ${b.name} ${got1 ? '✅' : ''} <small style="color:#72efdd">(${b.tag})</small></div>
          <div class="muted-txt">${b.desc}</div>
          ${b.subBranches
            .map((sb, j) => {
              const got2 = codex.unlockedEvos.includes(`${codexClassId}:${i}-${j}`);
              const t4List = getEvolutionChoices(codexClassId, [i, j]) || [];
              const t4Names = t4List.map((t4) => t4.name).join(' / ');
              return `<div class="tb-sub ${got2 ? 'got' : ''}"><b>3阶 · ${sb.name}</b>（${sb.tag}）<br><small style="color:#b8acc9">4阶分支：${t4Names}（共衍生 9 条 5阶神话冠位）</small></div>`;
            })
            .join('')}
        </div>
      `;
    });
    html += `</div>`;
    wrap.innerHTML = html;
    wrap.querySelectorAll('.codex-cls-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.click();
        codexClassId = btn.dataset.cid;
        renderCodexContent();
      });
    });
  }

  function openFinalVictoryModal(goldEarned, isTrueEnding) {
    const secs = Math.max(1, (Date.now() - (runState.startedAt || Date.now())) / 1000);
    const m = Math.floor(secs / 60), s = Math.floor(secs % 60);
    const story = window.Hakimi.Story || {};
    const trueObj = story.getTrueEndingForClass ? story.getTrueEndingForClass(runState.classId) : { kicker: 'TRUE ENDING · 破晓传火', posterTitle: '原初星庭 · 真结局', beats: story.TRUE_ENDING_BEATS || [] };
    const beats = isTrueEnding ? trueObj.beats : (story.FALSE_ENDING_BEATS || story.TRUE_ENDING_BEATS || []);
    const kicker = isTrueEnding ? trueObj.kicker : 'ACT V CLEAR · 表结局反转 · 隐藏第六章解封';
    const headingEl = $('final-modal-heading');
    if (headingEl) headingEl.textContent = isTrueEnding ? '真 结 局 · 弑 神 破 晓 ！' : '终 焉 王 座 已 破 · 隐 藏 境 开 启 ！';

    const beatsHtml = beats.map((b) => `<p class="ending-beat">${b}</p>`).join('');
    $('final-summary').innerHTML = `
      <div class="ending-kicker">${kicker}</div>
      ${beatsHtml}
      <div class="ending-stats">
        <div><b>神话血统传记：</b>${runState.evolutionNames.join(' ➔ ')}</div>
        <div><b>通关耗时：</b>${m}分${s}秒 ｜ <b>无上限饰品：</b>${runState.accessories.length} 件 ｜ <b>终战赏金：</b>+${goldEarned} 金</div>
      </div>
    `;
    const cls = CLASSES[runState.classId];
    Renderer.renderHeroPortrait($('final-knight-canvas'), runState.classId, {
      t: 0.6,
      rimColor: cls.eyeColor,
      large: true,
      circle: false,
      fallback: {
        color: cls.color, accent: cls.accent, eyeColor: runState.visual.eyeColor || cls.eyeColor,
        helmet: cls.helmet, weapon: cls.weapon, visual: runState.visual, gearVisual: Renderer.buildGearVisual(runState),
        tier: runState.tier, expression: 'victory',
      },
    });
    const sanctumBtn = $('btn-final-sanctum');
    if (sanctumBtn) {
      sanctumBtn.classList.toggle('hidden', !!isTrueEnding);
      sanctumBtn.onclick = () => {
        Audio.horn();
        closeAllModals();
        startStage(40);
      };
    }
    const fPoster = $('btn-final-poster');
    if (fPoster) {
      fPoster.textContent = isTrueEnding ? '📸 保存真结局荣耀海报' : '📸 保存终局通关海报';
      fPoster.onclick = async () => {
        Audio.click();
        fPoster.textContent = '⏳ 生成海报中…';
        if (window.Hakimi.Poster) {
          await window.Hakimi.Poster.downloadBattlePoster(runState, isTrueEnding ? trueObj.posterTitle : '终焉王座 · 哈基米暗影皇', { grade: 'S', turns: 0, breaks: 0, parries: 0 }, true);
          fPoster.textContent = '✅ 终局海报已保存！';
        }
      };
    }
    $('modal-final').classList.remove('hidden');
  }

  // ---- 骑士技能研习与 5 级体系内进阶弹窗（v25.2 技能点递增消耗 [1, 2, 3, 4]） ----
  const SKILL_UPGRADE_COSTS = [1, 2, 3, 4]; // 升至 Lv.2/3/4/5 分别消耗 1/2/3/4 点 SP
  function getSkillUpgradeCost(curLv) {
    if (curLv < 1 || curLv >= 5) return 0;
    return SKILL_UPGRADE_COSTS[curLv - 1] || 1;
  }
  function canSpendAnySkillPoint(rs) {
    if (!rs) return false;
    const sp = rs.skillPoints || 0;
    if (sp <= 0) return false;
    const lvs = rs.skillLevels || [1, 1, 1];
    if (lvs.every((lv) => lv >= 5)) return sp >= 1;
    return lvs.some((lv) => lv >= 1 && lv < 5 && sp >= getSkillUpgradeCost(lv));
  }

  function openSkillsModal() {
    Audio.click();
    renderSkillsModal();
    $('modal-skills').classList.remove('hidden');
  }

  function calcTotalSpentSp(rs) {
    let spent = rs.potentialLv || 0;
    const lvs = rs.skillLevels || [1, 1, 1];
    lvs.forEach((lv) => {
      for (let i = 1; i < lv; i++) spent += getSkillUpgradeCost(i);
    });
    return spent;
  }

  function renderSkillsModal() {
    const comp = window.Hakimi.computePlayerStats(runState);
    const sp = runState.skillPoints || 0;
    const spentSp = calcTotalSpentSp(runState);
    const spBar = $('skills-sp-bar');
    spBar.innerHTML = `
      <span>当前骑士等级：Lv.${runState.level || 1} ｜ 可用技能点（SP）：<b>${sp}</b> 点（升级消耗：Lv.2需1点 · Lv.3需2点 · Lv.4需3点 · Lv.5需4点）</span>
      ${spentSp > 0 ? `<button id="btn-skills-respec" class="btn btn-outline btn-sm" style="margin-left:10px;padding:3px 9px;font-size:11px;">♻️ 免费洗点返还 ${spentSp} SP</button>` : ''}
    `;
    const respecBtn = $('btn-skills-respec');
    if (respecBtn) {
      respecBtn.onclick = () => {
        runState.skillPoints = (runState.skillPoints || 0) + spentSp;
        runState.skillLevels = (runState.skillLevels || [1, 1, 1]).map((lv) => (lv > 0 ? 1 : 0));
        runState.potentialLv = 0;
        Audio.ascend();
        saveRun();
        if (currentBattle) {
          const fresh = window.Hakimi.computePlayerStats(runState);
          currentBattle.state.player.skills = fresh.skills;
          if (currentBattle.syncAppearance) currentBattle.syncAppearance(runState);
          renderBattleControls(currentBattle.state);
        }
        renderSkillsModal();
        updateTopBar();
      };
    }
    const grid = $('skills-upgrade-grid');
    grid.innerHTML = '';

    comp.skills.forEach((sk, idx) => {
      const lv = sk.level;
      const isMax = lv >= 5;
      const locked = lv <= 0;
      const cost = getSkillUpgradeCost(lv);
      const canAfford = !locked && !isMax && sp >= cost;
      const card = document.createElement('div');
      card.className = 'sk-up-card' + (isMax ? ' is-max' : '');
      const pips = [1, 2, 3, 4, 5].map((n) => `<span class="sk-pip ${lv >= n ? 'on' : ''}"></span>`).join('');
      let nextPreviewHtml = '';
      if (!isMax && !locked) {
        const dmgScale = window.Hakimi.SKILL_DMG_SCALE || [1, 1, 1.15, 1.32, 1.50, 1.72];
        const curBoost = Math.round((dmgScale[lv] - 1) * 100);
        const nxtBoost = Math.round((dmgScale[lv + 1] - 1) * 100);
        const perks = [`威力加成 +${curBoost}% → +${nxtBoost}%`];
        if (lv + 1 === 3) perks.push('解锁职业专属机制进阶');
        if (lv + 1 === 4) perks.push(sk.cd > 2 ? '基础冷却 -1 回合 + 高阶特效' : '解锁宗师高阶特效');
        if (lv + 1 === 5) perks.push('🌟 圆满质变：必定暴击 + 特效倍增');
        nextPreviewHtml = `<div class="sk-next-preview"><b>升至 Lv.${lv + 1} 预览（消耗 ${cost} SP）：</b>${perks.join(' · ')}</div>`;
      } else if (isMax) {
        nextPreviewHtml = `<div class="sk-next-preview is-max-preview"><b>🌟 体系圆满：</b>技能威力与专属质变特效已全面觉醒！</div>`;
      }
      card.innerHTML = `
        <div class="sk-rune-orb">${locked ? '🔒' : sk.icon}</div>
        <div class="sk-up-head">
          <span>${sk.name}</span>
          <span>${locked ? `Lv.${sk.unlockLevel}解锁` : `Lv.${lv}/5`}</span>
        </div>
        <div class="sk-up-pips">${pips}</div>
        <div class="lc-stats">基础冷却：${sk.cd} 回合</div>
        <div class="lc-skill">${sk.desc}</div>
        ${nextPreviewHtml}
        <button class="btn ${canAfford ? 'btn-gold' : 'btn-muted'} sk-up-btn" ${canAfford ? '' : 'disabled'}>
          ${locked ? `🔒 达到 Lv.${sk.unlockLevel} 自动习得` : isMax ? '🌟 已达体系圆满 Lv.5' : canAfford ? `⚡ 消耗 ${cost} SP 升至 Lv.${lv + 1}` : `需 ${cost} SP（还差 ${cost - sp} 点）`}
        </button>
      `;
      const btn = card.querySelector('.sk-up-btn');
      btn.addEventListener('click', () => {
        if (locked || isMax || (runState.skillPoints || 0) < cost) return;
        runState.skillPoints -= cost;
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

    // v25.0 溢出技能点回收槽：全 3 技能达到 Lv.5 圆满后，自动解锁「星核潜能突破」，杜绝技能点浪费！
    const allSkillsMaxed = comp.skills.every((s) => s.level >= 5);
    const potLv = runState.potentialLv || 0;
    if (allSkillsMaxed || potLv > 0) {
      const potCard = document.createElement('div');
      potCard.className = 'sk-up-card is-max';
      potCard.style.gridColumn = '1 / -1';
      potCard.style.borderColor = '#72efdd';
      potCard.innerHTML = `
        <div class="sk-up-head" style="justify-content:center;gap:12px;">
          <span>🌌 星核潜能突破（溢出技能点回收）</span>
          <span style="color:#72efdd">当前 Lv.${potLv}（基础全属性 +${potLv * 4}%）</span>
        </div>
        <div class="lc-skill" style="text-align:center;">三大技能均已圆满！每消耗 1 点溢出技能点（SP），永久提升基础生命、攻击、防御 +4%！</div>
        <button id="btn-sp-potential" class="btn ${sp > 0 ? 'btn-gold' : 'btn-muted'} sk-up-btn" ${sp > 0 ? '' : 'disabled'}>
          ${sp > 0 ? `🌌 消耗 1 SP 突破至潜能 Lv.${potLv + 1}（全属性 +${(potLv + 1) * 4}%）` : '继续升级获取更多技能点'}
        </button>
      `;
      potCard.querySelector('#btn-sp-potential').addEventListener('click', () => {
        if ((runState.skillPoints || 0) <= 0) return;
        runState.skillPoints--;
        runState.potentialLv = (runState.potentialLv || 0) + 1;
        Audio.ascend();
        saveRun();
        if (currentBattle && currentBattle.syncAppearance) currentBattle.syncAppearance(runState);
        renderSkillsModal();
        updateTopBar();
      });
      grid.appendChild(potCard);
    }
  }

  function closeAllModals() {
    hideTooltip();
    ['modal-result', 'modal-equip', 'modal-skills', 'modal-shop', 'modal-ascend', 'modal-map', 'modal-codex', 'modal-final', 'modal-event', 'modal-astrolabe', 'modal-savecode', 'modal-chapter-intro'].forEach((id) => {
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

    // v26.2 30 分钟温和护眼提醒（不锁屏、不打断战斗）
    const eyeToast = $('eyecare-toast');
    const eyeOk = $('btn-eyecare-ok');
    if (eyeToast && eyeOk) {
      let eyeTimer = null;
      const scheduleEyeCare = () => {
        if (eyeTimer) clearTimeout(eyeTimer);
        eyeTimer = setTimeout(() => {
          eyeToast.classList.remove('hidden');
        }, 30 * 60 * 1000);
      };
      eyeOk.addEventListener('click', () => {
        Audio.click();
        eyeToast.classList.add('hidden');
        scheduleEyeCare();
      });
      scheduleEyeCare();
    }

    const btnTitleCont = $('btn-title-continue');
    if (btnTitleCont) {
      btnTitleCont.addEventListener('click', () => {
        if (Audio.unlock) Audio.unlock();
        resumeRun();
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
        codexTab = 'story';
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
      codexTab = 'tree';
      renderCodexContent();
    });
    $('tab-codex-art').addEventListener('click', () => {
      Audio.click();
      codexTab = 'art';
      renderCodexContent();
    });
    $('btn-equip').addEventListener('click', openEquipModal);
    $('btn-auto-equip').addEventListener('click', autoEquipBest);
    $('btn-sell-low').addEventListener('click', sellLowRarityBag);
    $('btn-shop').addEventListener('click', () => openShopModal('forge'));
    $('tab-shop-forge').addEventListener('click', () => {
      Audio.click();
      shopTab = 'forge';
      renderShopContent();
    });
    $('tab-shop-enhance').addEventListener('click', () => {
      Audio.click();
      shopTab = 'enhance';
      renderShopContent();
    });
    $('tab-shop-reforge').addEventListener('click', () => {
      Audio.click();
      shopTab = 'reforge';
      renderShopContent();
    });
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
            startStage(runState.currentStage || 0);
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
