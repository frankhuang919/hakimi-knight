// 哈基米骑士 v19.0 - 永夜星盘（局外永久传承天赋）与 每关随机【日蚀异变】系统库
window.Hakimi = window.Hakimi || {};

// =====================================================================
// 1. 🌌 永夜星盘：8 大可点亮星位（Lv.0 → Lv.5，消耗跨局永久保留的 ✨ 星辰碎片！）
// =====================================================================
window.Hakimi.ASTROLABE_NODES = [
  {
    id: 'ast_atk', name: '破晓星芒', icon: '⚔️', maxLv: 5, baseCost: 12, stepCost: 10,
    x: 50, y: 14, color: '#ff9e00',
    desc: '每级永久提升全职业攻击力 +5%（满级 +25%）。',
    apply(stats, passive, lv) { stats.atk = Math.round(stats.atk * (1 + lv * 0.05)); },
  },
  {
    id: 'ast_hp', name: '恒星圣体', icon: '❤️', maxLv: 5, baseCost: 12, stepCost: 10,
    x: 82, y: 28, color: '#ff4d6d',
    desc: '每级永久提升全职业最大生命 +6%（满级 +30%）。',
    apply(stats, passive, lv) { stats.maxHp = Math.round(stats.maxHp * (1 + lv * 0.06)); },
  },
  {
    id: 'ast_def', name: '铁壁星环', icon: '🛡️', maxLv: 5, baseCost: 12, stepCost: 10,
    x: 88, y: 64, color: '#72efdd',
    desc: '每级永久防御 +5，且开战自带 4% 最大生命星盾（满级 +25防/+20%盾）。',
    apply(stats, passive, lv) {
      stats.def += lv * 5;
      stats.startShield += Math.round(stats.maxHp * lv * 0.04);
    },
  },
  {
    id: 'ast_crit', name: '陨星致命', icon: '💥', maxLv: 5, baseCost: 14, stepCost: 12,
    x: 68, y: 88, color: '#ffd166',
    desc: '每级暴击率 +3%，暴击伤害额外 +7%（满级 +15%暴击/+35%暴伤）。',
    apply(stats, passive, lv) {
      stats.crit += lv * 3;
      passive.critMultBonus = (passive.critMultBonus || 0) + lv * 0.07;
    },
  },
  {
    id: 'ast_soul', name: '战魂启明', icon: '🔥', maxLv: 5, baseCost: 16, stepCost: 14,
    x: 32, y: 88, color: '#ff5400',
    desc: '每级全技能伤害 +4%，且 Lv.2/Lv.4/Lv.5 开局自带 1/2/3 格骑士战魂！',
    apply(stats, passive, lv) {
      stats.skillDmgBonus = (stats.skillDmgBonus || 0) + lv * 0.04;
      const startSoul = lv >= 5 ? 3 : lv >= 4 ? 2 : lv >= 2 ? 1 : 0;
      passive.astStartSoul = (passive.astStartSoul || 0) + startSoul;
    },
  },
  {
    id: 'ast_gold', name: '炼金星运', icon: '💰', maxLv: 5, baseCost: 12, stepCost: 10,
    x: 12, y: 64, color: '#f4d35e',
    desc: '每级战斗金币收益 +12%，经验收益 +8%（满级 +60%金/+40%经验）。',
    apply(stats, passive, lv) {
      passive.goldBonus = (passive.goldBonus || 0) + lv * 0.12;
      passive.xpBonus = (passive.xpBonus || 0) + lv * 0.08;
    },
  },
  {
    id: 'ast_heal', name: '圣泉充盈', icon: '🧪', maxLv: 5, baseCost: 14, stepCost: 12,
    x: 18, y: 28, color: '#52b788',
    desc: '每级每回合自愈 +1.5% 最大生命，且饮用生命/护盾药水效果 +10%！',
    apply(stats, passive, lv) {
      passive.turnRegenPct = (passive.turnRegenPct || 0) + lv * 0.015;
      passive.potionPowerBonus = (passive.potionPowerBonus || 0) + lv * 0.1;
    },
  },
  {
    id: 'ast_pen', name: '宿命逆转', icon: '🌟', maxLv: 5, baseCost: 18, stepCost: 16,
    x: 50, y: 50, color: '#c77dff',
    desc: '核心中枢星位：每级穿透防御 +5%、深渊侵蚀抗性 +6%、全攻击真伤转化 +3%！',
    apply(stats, passive, lv) {
      passive.armorPen = Math.min(1, (passive.armorPen || 0) + lv * 0.05);
      passive.abyssResist = Math.min(0.85, (passive.abyssResist || 0) + lv * 0.06);
      passive.trueDmgBonus = Math.min(1, (passive.trueDmgBonus || 0) + lv * 0.03);
    },
  },
];

window.Hakimi.getAstrolabeCost = function (node, curLv) {
  return node.baseCost + curLv * node.stepCost;
};

// 终局碎片回收口：8 颗星核全满（40/40）后解锁无限叠层【✨ 星穹余烬】（每 30 碎片永久全攻 +2%、全血 +2%）
window.Hakimi.ASTROLABE_EMBER_COST = 30;
window.Hakimi.isAstrolabeCoreMaxed = function (astMap) {
  const nodes = window.Hakimi.ASTROLABE_NODES || [];
  if (!astMap || nodes.length === 0) return false;
  return nodes.every((n) => (astMap[n.id] || 0) >= n.maxLv);
};
window.Hakimi.applyAstrolabeEmber = function (stats, lv) {
  const n = Math.max(0, Math.floor(lv || 0));
  if (n <= 0) return;
  stats.atk = Math.round(stats.atk * (1 + n * 0.02));
  stats.maxHp = Math.round(stats.maxHp * (1 + n * 0.02));
};

// =====================================================================
// 2. 🌀 多周目专属【日蚀异变】（一周目纯净 0 异变；二周目每关 1 条；三周目+每关 2 条叠加！）
// =====================================================================
window.Hakimi.STAGE_MUTATIONS = [
  {
    id: 'mut_blaze', icon: '🔥', name: '炽焰星流', color: '#ff6b35',
    short: '双方攻+18% · 暴击+15%',
    desc: '星火炙烤战场：本关敌我双方攻击力 +18%，你的暴击率额外 +15%！',
    playerAtkMult: 1.18, enemyAtkMult: 1.18, playerCritBonus: 15,
  },
  {
    id: 'mut_soul', icon: '⚡', name: '战魂沸腾', color: '#ffd166',
    short: '每次出招额外+1战魂 · 敌韧性-1',
    desc: '战场星魂澎湃：你的每次攻击与技能额外获得 +1 战魂，且敌人最大破防韧性 -1！',
    extraSoul: 1, enemyPoiseDelta: -1,
  },
  {
    id: 'mut_aegis', icon: '🛡️', name: '圣盾共振', color: '#72efdd',
    short: '每回合双方获 12% 护盾',
    desc: '星庭护壁回响：每回合开始，你与敌方均获得 12% 最大生命护盾（利好真伤与破盾技）！',
    turnShieldBothPct: 0.12,
  },
  {
    id: 'mut_bloodmoon', icon: '🩸', name: '猩红满月', color: '#ff4d6d',
    short: '你获 18% 全伤吸血 · 敌血量+12%',
    desc: '血月照耀圣桥：你所有攻击附带 18% 生命偷取，但敌人血量 +12%！',
    playerLifesteal: 0.18, enemyHpMult: 1.12,
  },
  {
    id: 'mut_frost', icon: '❄️', name: '极寒回响', color: '#4cc9f0',
    short: '全技能冷却-1 · 敌防御+22%',
    desc: '寒霜凝滞时空：你的主动技能基础冷却 -1 回合（最低 1），但敌人防御提升 22%！',
    cdReduce: 1, enemyDefMult: 1.22,
  },
  {
    id: 'mut_vault', icon: '💎', name: '黄金星库', color: '#f4d35e',
    short: '本关金币+85% · 星辰碎片+50%',
    desc: '日蚀撕开古帝国宝库：本关金币收益暴涨 +85%，结算额外多得 50% 星辰碎片！',
    goldMult: 1.85, shardMult: 1.5,
  },
  {
    id: 'mut_miasma', icon: '☠️', name: '腐毒瘴气', color: '#9ef01a',
    short: '首回合全敌中毒3回合 · 双方易伤+10%',
    desc: '毒雾弥漫断桥：开战敌方全体立即陷入 3 回合【中毒】，且敌我双方互相伤害 +10%！',
    startEnemyPoison: 3, playerAtkMult: 1.1, enemyAtkMult: 1.1,
  },
  {
    id: 'mut_thorns', icon: '🌵', name: '荆棘律令', color: '#52b788',
    short: '你常驻 25% 反伤 · 弹反额外+1战魂',
    desc: '古圣荆棘庇佑：你常驻反弹 25% 所受伤害，且触发【G 铁壁弹反】额外获得 +1 战魂！',
    playerThorns: 0.25, parryBonusSoul: 1,
  },
  {
    id: 'mut_void', icon: '🌀', name: '虚空裂隙', color: '#c77dff',
    short: '全攻击 22% 转为真实伤害',
    desc: '空间裂隙扭曲护甲：你的所有攻击额外将 22% 伤害转化为无视防御与护盾的真实伤害！',
    trueDmgBonus: 0.22,
  },
  {
    id: 'mut_supernova', icon: '🌟', name: '星辰庇佑', color: '#ffbe0b',
    short: '开局满 5 战魂 · 敌血量+15%',
    desc: '星核超频共振：本关开战即满 5/5 格战魂（起手即可开大招超载！），但敌人血量 +15%！',
    startFullSoul: true, enemyHpMult: 1.15,
  },
];

// 将 1~2 条异变合成为统一的战斗数值配置对象
window.Hakimi.mergeStageMutations = function (list, cycleCount) {
  if (!list || list.length === 0) return null;
  const cyc = Math.max(1, cycleCount || 1);
  const cycleName = cyc === 1 ? '二周目' : cyc === 2 ? '三周目' : `第${cyc + 1}周目`;
  const cycleShardBonus = cyc >= 2 ? 1.5 : 1.25;
  const merged = {
    id: list.map((m) => m.id).join('+'),
    list: list.slice(),
    isDouble: list.length >= 2,
    cycle: cyc,
    cycleName,
    icon: list.length >= 2 ? `${list[0].icon}${list[1].icon}` : list[0].icon,
    name: list.map((m) => m.name).join(' × '),
    color: list.length >= 2 ? '#ffd166' : list[0].color,
    short: list.length >= 2 ? list.map((m) => `${m.icon}${m.name}`).join(' + ') : `${list[0].icon} ${list[0].name}：${list[0].short}`,
    desc:
      list.map((m, idx) => `${list.length >= 2 ? `【异变${idx + 1}】` : ''}${m.icon} ${m.name}：${m.desc}`).join('\n') +
      `\n✨ ${cycleName}奖励加成：星辰碎片额外 ×${cycleShardBonus.toFixed(2)}`,
    playerAtkMult: 1,
    enemyAtkMult: 1,
    enemyHpMult: 1,
    enemyDefMult: 1,
    playerCritBonus: 0,
    extraSoul: 0,
    enemyPoiseDelta: 0,
    turnShieldBothPct: 0,
    playerLifesteal: 0,
    cdReduce: 0,
    goldMult: 1,
    shardMult: cycleShardBonus,
    startEnemyPoison: 0,
    playerThorns: 0,
    parryBonusSoul: 0,
    trueDmgBonus: 0,
    startFullSoul: false,
  };
  list.forEach((m) => {
    if (m.playerAtkMult) merged.playerAtkMult *= m.playerAtkMult;
    if (m.enemyAtkMult) merged.enemyAtkMult *= m.enemyAtkMult;
    if (m.enemyHpMult) merged.enemyHpMult *= m.enemyHpMult;
    if (m.enemyDefMult) merged.enemyDefMult *= m.enemyDefMult;
    if (m.playerCritBonus) merged.playerCritBonus += m.playerCritBonus;
    if (m.extraSoul) merged.extraSoul += m.extraSoul;
    if (m.enemyPoiseDelta) merged.enemyPoiseDelta += m.enemyPoiseDelta;
    if (m.turnShieldBothPct) merged.turnShieldBothPct += m.turnShieldBothPct;
    if (m.playerLifesteal) merged.playerLifesteal += m.playerLifesteal;
    if (m.cdReduce) merged.cdReduce += m.cdReduce;
    if (m.goldMult) merged.goldMult *= m.goldMult;
    if (m.shardMult) merged.shardMult *= m.shardMult;
    if (m.startEnemyPoison) merged.startEnemyPoison = Math.max(merged.startEnemyPoison, m.startEnemyPoison);
    if (m.playerThorns) merged.playerThorns += m.playerThorns;
    if (m.parryBonusSoul) merged.parryBonusSoul += m.parryBonusSoul;
    if (m.trueDmgBonus) merged.trueDmgBonus += m.trueDmgBonus;
    if (m.startFullSoul) merged.startFullSoul = true;
  });
  return merged;
};

// 一周目（cycleCount === 0）：严格 0 异变；二周目（1）：每关 1 条异变；三周目+（>=2）：每关 2 条不重复且无死局冲突的异变！
window.Hakimi.pickStageMutations = function (stageNum, cycleCount) {
  const cyc = Number(cycleCount) || 0;
  if (cyc <= 0) return null;
  const pool = (window.Hakimi.STAGE_MUTATIONS || []).slice();
  if (pool.length === 0) return null;
  const count = cyc >= 2 ? 2 : 1;
  // 禁止同时抽中「极寒回响（敌防+22%）+ 圣盾共振（双方每回合+12%盾）」以免非真伤职业在 6-4 刮痧卡死
  const forbiddenPairs = [['mut_frost', 'mut_aegis']];
  const picked = [];
  for (let i = 0; i < count && pool.length > 0; i++) {
    let candidates = pool;
    if (picked.length > 0) {
      const firstId = picked[0].id;
      const blocked = new Set();
      forbiddenPairs.forEach(([a, b]) => {
        if (firstId === a) blocked.add(b);
        if (firstId === b) blocked.add(a);
      });
      const filtered = pool.filter((m) => !blocked.has(m.id));
      if (filtered.length > 0) candidates = filtered;
    }
    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    picked.push(chosen);
    const pIdx = pool.indexOf(chosen);
    if (pIdx >= 0) pool.splice(pIdx, 1);
  }
  return window.Hakimi.mergeStageMutations(picked, cyc);
};

window.Hakimi.pickStageMutation = function (stageNum, cycleCount) {
  return window.Hakimi.pickStageMutations(stageNum, cycleCount || 0);
};
