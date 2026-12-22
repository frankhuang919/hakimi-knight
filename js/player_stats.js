// 哈基米骑士 - 核心数值计算、存档读写、跨设备存档码与技能点规则（纯数据/逻辑层，零 DOM 依赖）
window.Hakimi = window.Hakimi || {};

window.Hakimi.ENDLESS_BOON_MAX_STACKS = 5;
window.Hakimi.ENDLESS_BOON_DIMINISH = [1.0, 1.0, 0.7, 0.7, 0.5];

window.Hakimi.ENDLESS_BOONS = [
  { id: 'boon_blade', name: '神域锋刃', short: '攻击 +18%', desc: '仅本轮神域生效：攻击力提升 18%。', maxStacks: 5, effect: { atkPct: 0.18 } },
  { id: 'boon_aegis', name: '星穹铁壁', short: '防御 +22%，开场护盾 +12%', desc: '仅本轮神域生效：防御力提升 22%，且每战开场获得 12% 最大生命护盾。', maxStacks: 5, effect: { defPct: 0.22, startShieldPct: 0.12 } },
  { id: 'boon_vital', name: '永夜血契', short: '生命 +22%', desc: '仅本轮神域生效：最大生命值提升 22%。', maxStacks: 5, effect: { hpPct: 0.22 } },
  { id: 'boon_shadow', name: '绝影瞬步', short: '暴击 +10%，闪避 +6%', desc: '仅本轮神域生效：暴击率 +10%，闪避率 +6%。', maxStacks: 5, effect: { crit: 10, dodge: 6 } },
  { id: 'boon_star', name: '碎星重击', short: '技能伤害 +20%', desc: '仅本轮神域生效：所有主动技能伤害提升 20%。', maxStacks: 5, effect: { skillDmgBonus: 0.20 } },
  { id: 'boon_drain', name: '饮血古印', short: '吸血 +8%', desc: '仅本轮神域生效：攻击吸血提升 8%（总上限 35%）。', maxStacks: 5, effect: { gearLifesteal: 0.08 } },
  { id: 'boon_pierce', name: '破甲秘纹', short: '无视防御 +10%', desc: '仅本轮神域生效：攻击额外无视敌人 10% 防御（总上限 85%）。', maxStacks: 5, effect: { armorPen: 0.10 } },
  { id: 'boon_bastion', name: '战魂奔涌', short: '开场护盾 +18%，防御 +10%', desc: '仅本轮神域生效：每战开场获得 18% 最大生命护盾，防御力 +10%。', maxStacks: 5, effect: { startShieldPct: 0.18, defPct: 0.10 } },
];

window.Hakimi.getEndlessBoonById = function (idOrObj) {
  if (!idOrObj) return null;
  const id = typeof idOrObj === 'string' ? idOrObj : idOrObj.id;
  const found = (window.Hakimi.ENDLESS_BOONS || []).find((b) => b.id === id);
  if (found) return found;
  if (typeof idOrObj === 'object' && idOrObj.effect) return idOrObj;
  return null;
};

window.Hakimi.normalizeEndlessBoonIds = function (list) {
  if (!Array.isArray(list)) return [];
  const counts = {};
  const out = [];
  const maxDefault = window.Hakimi.ENDLESS_BOON_MAX_STACKS || 5;
  list.forEach((item) => {
    const boon = window.Hakimi.getEndlessBoonById(item);
    if (!boon || !boon.id) return;
    const cap = boon.maxStacks || maxDefault;
    const cur = counts[boon.id] || 0;
    if (cur >= cap) return;
    counts[boon.id] = cur + 1;
    out.push(boon.id);
  });
  return out;
};

window.Hakimi.getEndlessBoonCounts = function (list) {
  const counts = {};
  window.Hakimi.normalizeEndlessBoonIds(list).forEach((id) => {
    counts[id] = (counts[id] || 0) + 1;
  });
  return counts;
};

window.Hakimi.rollEndlessBoonChoices = function (existingBoons, count) {
  const counts = window.Hakimi.getEndlessBoonCounts(existingBoons);
  const maxDefault = window.Hakimi.ENDLESS_BOON_MAX_STACKS || 5;
  const pool = (window.Hakimi.ENDLESS_BOONS || []).filter((b) => (counts[b.id] || 0) < (b.maxStacks || maxDefault));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  return pool.slice(0, Math.min(count || 3, pool.length)).map((b) => b.id);
};

window.Hakimi.clearEndlessState = function (rs) {
  if (!rs) return;
  rs.endlessFloor = 0;
  rs.endlessFloorCleared = false;
  rs.endlessAffix = null;
  rs.endlessAffixes = [];
  rs.endlessBoons = [];
  rs.endlessBonusBossId = null;
  rs.endlessMilestoneReward = null;
  rs.pendingEndlessBoonChoices = null;
  rs.endlessBoonPickedThisFloor = false;
  rs.endlessBoonFullBonus = 0;
  rs.lastEndlessReward = 0;
};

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

  // 4. 叠加全部「无上限独立饰品」属性（v29.2 P0：前 6 件全额，第 7~12 件 40%，第 13 件起 20%，并限制闪避 ≤ 65%，守住方案 A 难度！）
  const sortedAccs = (runState.accessories || []).filter((a) => a && a.stats).slice().sort((a, b) => {
    const score = (x) => (x.stats.hp || 0) * 0.25 + (x.stats.atk || 0) * 2 + (x.stats.def || 0) * 1.8 + (x.stats.crit || 0) * 3 + (x.stats.dodge || 0) * 3;
    return score(b) - score(a);
  });
  sortedAccs.forEach((acc, idx) => {
    const mult = idx < 6 ? 1.0 : idx < 12 ? 0.4 : 0.2;
    stats.maxHp += Math.round((acc.stats.hp || 0) * mult);
    stats.atk += Math.round((acc.stats.atk || 0) * mult);
    stats.def += Math.round((acc.stats.def || 0) * mult);
    stats.crit += Math.round((acc.stats.crit || 0) * mult);
    stats.dodge += Math.round((acc.stats.dodge || 0) * mult);
    stats.startShield += Math.round((acc.stats.startShield || 0) * mult);
    stats.gearLifesteal += (acc.stats.lifesteal || 0) * mult;
    stats.skillDmgBonus += (acc.stats.skillDmg || 0) * mult;
  });
  stats.dodge = Math.min(65, stats.dodge);

  // 5. 叠加「永夜星盘」跨局永久传承星位加成 + v29.0 圣衣神话微规则 + 整档唯一「超神器」属性/4被动/3主动！
  let activeSkinObj = null;
  let activeSuperArtifact = null;
  const superActiveSkills = [];
  const superPassiveList = [];
  let skinOverride = true;
  try {
    if (typeof localStorage !== 'undefined') {
      const rawCodex = JSON.parse(localStorage.getItem('hakimi_knight_v2_codex') || '{}') || {};
      const astLevels = rawCodex.astrolabe || {};
      (window.Hakimi.ASTROLABE_NODES || []).forEach((node) => {
        const lv = Math.max(0, Math.min(node.maxLv, astLevels[node.id] || 0));
        if (lv > 0 && node.apply) node.apply(stats, passive, lv);
      });
      if (window.Hakimi.applyAstrolabeEmber && (astLevels.ast_ember || 0) > 0) {
        window.Hakimi.applyAstrolabeEmber(stats, astLevels.ast_ember);
      }
      skinOverride = rawCodex.skinOverride !== false;
      const skinId = rawCodex.activeSkin && rawCodex.activeSkin[runState.classId];
      if (skinId && window.Hakimi.getSkinById) {
        const unlocked = (Array.isArray(rawCodex.skins) && rawCodex.skins.includes(skinId))
          || (Array.isArray(rawCodex.customSkins) && rawCodex.customSkins.some((cs) => cs && cs.id === skinId));
        if (unlocked) {
          activeSkinObj = window.Hakimi.getSkinById(skinId, rawCodex);
          if (activeSkinObj && activeSkinObj.mythicPerk && skinOverride) {
            const pk = activeSkinObj.mythicPerk;
            if (pk.startShieldPct) stats.startShield += Math.round(stats.maxHp * pk.startShieldPct);
            if (pk.startSoul) passive.astStartSoul = (passive.astStartSoul || 0) + pk.startSoul;
            if (pk.minionDmgBonus) passive.minionDmgBonus = (passive.minionDmgBonus || 0) + pk.minionDmgBonus;
            if (pk.permanentThorns) passive.permanentThorns = (passive.permanentThorns || 0) + pk.permanentThorns;
            if (pk.critBonus) stats.crit += pk.critBonus;
            if (pk.turnRegenPct) passive.turnRegenPct = (passive.turnRegenPct || 0) + pk.turnRegenPct;
            if (pk.potionPowerBonus) passive.potionPowerBonus = (passive.potionPowerBonus || 0) + pk.potionPowerBonus;
            if (pk.goldBonus) passive.goldBonus = (passive.goldBonus || 0) + pk.goldBonus;
            if (pk.skinFirstCritBreak) passive.skinFirstCritBreak = true;
            if (pk.abyssResist) passive.abyssResist = Math.min(1, (passive.abyssResist || 0) + pk.abyssResist);
          }
        }
      }
      if (rawCodex.superArtifact && rawCodex.superArtifact.id && rawCodex.superArtifact.equipped !== false && window.Hakimi.getSuperArtifactById) {
        const sup = window.Hakimi.getSuperArtifactById(rawCodex.superArtifact.id);
        if (sup) {
          activeSuperArtifact = sup;
          if (sup.stats) {
            stats.maxHp += sup.stats.hp || 0;
            stats.atk += sup.stats.atk || 0;
            stats.def += sup.stats.def || 0;
            stats.crit += sup.stats.crit || 0;
            stats.dodge += sup.stats.dodge || 0;
          }
          (sup.skills || []).forEach((sk) => {
            if (sk.type === 'active') {
              superActiveSkills.push(Object.assign({}, sk, { fromName: sup.name, isSuperArtifact: true, color: sup.color }));
            } else if (sk.type === 'passive') {
              superPassiveList.push({ name: sk.name, desc: sk.desc, isSuperArtifact: true });
              mergePassive(sk.passive);
            }
          });
        }
      }
    }
  } catch {}

  if (passive.superAllStatsPct > 0) {
    const mult = 1 + passive.superAllStatsPct;
    stats.maxHp = Math.round(stats.maxHp * mult);
    stats.atk = Math.round(stats.atk * mult);
    stats.def = Math.round(stats.def * mult);
  }

  // v30.5 神域专属：局内临时【神域赐福】叠加（单种上限 5 层 + 阶梯递减 + 退出神域清零，零污染主线）
  if (runState.endlessFloor > 0 && Array.isArray(runState.endlessBoons) && runState.endlessBoons.length > 0) {
    let boonHpPct = 0, boonAtkPct = 0, boonDefPct = 0, boonShieldPct = 0;
    const diminish = window.Hakimi.ENDLESS_BOON_DIMINISH || [1.0, 1.0, 0.7, 0.7, 0.5];
    const maxDefault = window.Hakimi.ENDLESS_BOON_MAX_STACKS || 5;
    const stackSeen = {};
    const preLifesteal = stats.gearLifesteal;
    const prePen = passive.armorPen || 0;
    runState.endlessBoons.forEach((rawBoon) => {
      const b = window.Hakimi.getEndlessBoonById ? window.Hakimi.getEndlessBoonById(rawBoon) : rawBoon;
      if (!b || !b.effect) return;
      const key = b.id || b.name || '_legacy';
      const idx = stackSeen[key] || 0;
      const cap = b.maxStacks || maxDefault;
      if (idx >= cap) return;
      stackSeen[key] = idx + 1;
      const mult = diminish[idx] !== undefined ? diminish[idx] : 0.5;
      const ef = b.effect;
      if (ef.hpPct) boonHpPct += ef.hpPct * mult;
      if (ef.atkPct) boonAtkPct += ef.atkPct * mult;
      if (ef.defPct) boonDefPct += ef.defPct * mult;
      if (ef.crit) stats.crit += ef.crit * mult;
      if (ef.dodge) stats.dodge += ef.dodge * mult;
      if (ef.skillDmgBonus) stats.skillDmgBonus += ef.skillDmgBonus * mult;
      if (ef.gearLifesteal) {
        stats.gearLifesteal = Math.min(Math.max(preLifesteal, 0.35), stats.gearLifesteal + ef.gearLifesteal * mult);
      }
      if (ef.armorPen) {
        passive.armorPen = Math.min(Math.max(prePen, 0.85), (passive.armorPen || 0) + ef.armorPen * mult);
      }
      if (ef.startShieldPct) boonShieldPct += ef.startShieldPct * mult;
    });
    boonShieldPct = Math.min(0.90, boonShieldPct);
    if (boonHpPct > 0) stats.maxHp = Math.round(stats.maxHp * (1 + boonHpPct));
    if (boonAtkPct > 0) stats.atk = Math.round(stats.atk * (1 + boonAtkPct));
    if (boonDefPct > 0) stats.def = Math.round(stats.def * (1 + boonDefPct));
    if (boonShieldPct > 0) stats.startShield += Math.round(stats.maxHp * boonShieldPct);
    stats.dodge = Math.min(65, stats.dodge);
  }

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
    superActiveSkills,
    superPassiveList,
    activeSuperArtifact,
    activeSkin: activeSkinObj,
    skinOverride,
    activeSets,
    activeSetAura,
  };
};

window.Hakimi.PlayerStats = (function () {
  const SAVE_KEY = 'hakimi_knight_v2_save';
  const CODEX_KEY = 'hakimi_knight_v2_codex';
  const SKILL_UPGRADE_COSTS = [1, 2, 3, 4]; // 升至 Lv.2/3/4/5 分别消耗 1/2/3/4 点 SP

  function ensureCodexFields(c) {
    if (!c || typeof c !== 'object') {
      c = { unlockedClasses: [], unlockedEvos: [], artifactsFound: [], wins: 0, starShards: 15, astrolabe: {} };
    }
    if (!c.astrolabe) c.astrolabe = {};
    if (!Array.isArray(c.unlockedClasses)) c.unlockedClasses = [];
    if (!Array.isArray(c.unlockedEvos)) c.unlockedEvos = [];
    if (!Array.isArray(c.artifactsFound)) c.artifactsFound = [];
    if (!Array.isArray(c.skins)) c.skins = [];
    if (!Array.isArray(c.customSkins)) c.customSkins = [];
    if (!c.activeSkin || typeof c.activeSkin !== 'object') c.activeSkin = {};
    if (c.skinOverride === undefined) c.skinOverride = true;
    if (c.superArtifact === undefined) c.superArtifact = null;
    if (c.starShards === undefined) {
      c.starShards = Math.max(15, (c.maxStageReached || 0) * 5 + (c.wins || 0) * 40);
    }
    return c;
  }

  function loadCodex() {
    try {
      const c = JSON.parse(localStorage.getItem(CODEX_KEY)) || { unlockedClasses: [], unlockedEvos: [], artifactsFound: [], wins: 0 };
      return ensureCodexFields(c);
    } catch {
      return ensureCodexFields(null);
    }
  }

  function hasSuperArtifact(codex) {
    return !!(codex && codex.superArtifact && codex.superArtifact.id);
  }

  // 整档唯一锁：如果已经拥有任何超神器，绝对拒绝覆写或赋予第二件！
  function grantSuperArtifact(codex, superId) {
    if (!codex || !superId) return false;
    if (hasSuperArtifact(codex)) return false;
    const tpl = window.Hakimi.getSuperArtifactById ? window.Hakimi.getSuperArtifactById(superId) : null;
    if (!tpl) return false;
    codex.superArtifact = { id: tpl.id, name: tpl.name, slot: tpl.slot, equipped: true, foundAt: Date.now() };
    saveCodex(codex);
    return true;
  }

  function unlockSkin(codex, skinId) {
    if (!codex || !skinId) return false;
    ensureCodexFields(codex);
    if (!codex.skins.includes(skinId)) {
      codex.skins.push(skinId);
      saveCodex(codex);
      return true;
    }
    return false;
  }

  function addCustomSkin(codex, customSkinObj) {
    if (!codex || !customSkinObj || !customSkinObj.id) return false;
    ensureCodexFields(codex);
    codex.customSkins.push(customSkinObj);
    if (!codex.skins.includes(customSkinObj.id)) codex.skins.push(customSkinObj.id);
    if (customSkinObj.classId) codex.activeSkin[customSkinObj.classId] = customSkinObj.id;
    saveCodex(codex);
    return true;
  }

  function getActiveSkinObj(codex, classId) {
    if (!codex || !classId) return null;
    const sid = codex.activeSkin && codex.activeSkin[classId];
    if (!sid) return null;
    const unlocked = (Array.isArray(codex.skins) && codex.skins.includes(sid))
      || (Array.isArray(codex.customSkins) && codex.customSkins.some((cs) => cs && cs.id === sid));
    if (!unlocked) return null;
    return window.Hakimi.getSkinById ? window.Hakimi.getSkinById(sid, codex) : null;
  }

  function saveCodex(codex) {
    try { localStorage.setItem(CODEX_KEY, JSON.stringify(codex)); } catch {}
  }

  function normalizeRunEndlessSave(rs) {
    if (!rs || typeof rs !== 'object') return rs;
    if (Array.isArray(rs.endlessBoons) && window.Hakimi.normalizeEndlessBoonIds) {
      rs.endlessBoons = window.Hakimi.normalizeEndlessBoonIds(rs.endlessBoons);
    }
    if (Array.isArray(rs.pendingEndlessBoonChoices) && window.Hakimi.getEndlessBoonById) {
      rs.pendingEndlessBoonChoices = rs.pendingEndlessBoonChoices
        .map((c) => {
          const b = window.Hakimi.getEndlessBoonById(c);
          return b ? b.id : null;
        })
        .filter(Boolean);
    }
    return rs;
  }

  function saveRun(runState) {
    if (!runState) return;
    normalizeRunEndlessSave(runState);
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(runState)); } catch {}
  }

  function loadRun() {
    try {
      const rs = JSON.parse(localStorage.getItem(SAVE_KEY));
      return normalizeRunEndlessSave(rs);
    } catch { return null; }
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
    if (s.hp) arr.push(`生命 +${s.hp}`);
    if (s.atk) arr.push(`攻击 +${s.atk}`);
    if (s.def) arr.push(`防御 +${s.def}`);
    if (s.crit) arr.push(`暴击 +${s.crit}%`);
    if (s.dodge) arr.push(`闪避 +${s.dodge}%`);
    if (s.startShield) arr.push(`开战盾 +${s.startShield}`);
    if (s.lifesteal) arr.push(`吸血 +${Math.round(s.lifesteal * 100)}%`);
    if (s.skillDmg) arr.push(`技伤 +${Math.round(s.skillDmg * 100)}%`);
    return arr.join(' · ');
  }

  function formatStatDeltaHtml(newItem, curEq) {
    const Loot = window.Hakimi.Loot;
    if (!newItem || newItem.kind === 'accessory') return '';
    if (!curEq) {
      return `<div class="stat-delta-row"><span class="delta-up">◆ 空槽位 · 穿戴即刻生效上述全部属性</span></div>`;
    }
    const ns = Loot.getEffectiveStats(newItem);
    const os = Loot.getEffectiveStats(curEq);
    const keys = [
      ['hp', '生命', ''],
      ['atk', '攻击', ''],
      ['def', '防御', ''],
      ['crit', '暴击', '%'],
      ['dodge', '闪避', '%'],
    ];
    const parts = [];
    keys.forEach(([k, lbl, suf]) => {
      const nv = ns[k] || 0;
      const ov = os[k] || 0;
      const diff = nv - ov;
      if (diff > 0) parts.push(`<span class="delta-up">${lbl} +${diff}${suf}</span>`);
      else if (diff < 0) parts.push(`<span class="delta-dn">${lbl} ${diff}${suf}</span>`);
    });
    if (!parts.length) return `<div class="stat-delta-row"><span class="delta-eq">＝ 基础属性与当前装备持平</span></div>`;
    return `<div class="stat-delta-row"><span style="color:#948aa8;font-size:10.5px;">对比当前：</span>${parts.join(' ')}</div>`;
  }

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

  function calcTotalSpentSp(rs) {
    let spent = rs.potentialLv || 0;
    const lvs = rs.skillLevels || [1, 1, 1];
    lvs.forEach((lv) => {
      for (let i = 1; i < lv; i++) spent += getSkillUpgradeCost(i);
    });
    return spent;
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

  function encodeSaveCode(codex, runState) {
    if (runState) saveRun(runState);
    saveCodex(codex);
    const activeRun = runState || loadRun();
    const payload = { v: 21, ts: Date.now(), codex, run: activeRun || null };
    const json = JSON.stringify(payload);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return 'HKM1:' + btoa(bin);
  }

  function decodeSaveCode(raw) {
    const CLASSES = window.Hakimi.CLASSES || {};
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
    data.codex = ensureCodexFields(data.codex);
    data.codex.wins = Math.max(0, Math.min(999, Math.floor(Number(data.codex.wins) || 0)));
    data.codex.trueWins = Math.max(0, Math.min(999, Math.floor(Number(data.codex.trueWins) || 0)));
    data.codex.starShards = Math.max(0, Math.min(999999, Math.floor(Number(data.codex.starShards) || 0)));
    if (data.run) {
      data.run.level = Math.max(1, Math.min(99, Math.floor(Number(data.run.level) || 1)));
      data.run.gold = Math.max(0, Math.min(9999999, Math.floor(Number(data.run.gold) || 0)));
      data.run.currentStage = Math.max(0, Math.min(43, Math.floor(Number(data.run.currentStage) || 0)));
      data.run.maxUnlockedStage = Math.max(0, Math.min(44, Math.floor(Number(data.run.maxUnlockedStage) || 0)));
      normalizeRunEndlessSave(data.run);
    }
    return data;
  }

  return {
    SAVE_KEY,
    CODEX_KEY,
    SKILL_UPGRADE_COSTS,
    loadCodex,
    saveCodex,
    ensureCodexFields,
    hasSuperArtifact,
    grantSuperArtifact,
    unlockSkin,
    addCustomSkin,
    getActiveSkinObj,
    saveRun,
    loadRun,
    clearRun,
    stageIndexToCoords,
    formatStatBrief,
    formatStatDeltaHtml,
    getSkillUpgradeCost,
    canSpendAnySkillPoint,
    calcTotalSpentSp,
    sanitizeSaveValue,
    encodeSaveCode,
    decodeSaveCode,
  };
})();
