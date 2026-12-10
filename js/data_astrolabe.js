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
// v26.0 二周目+ 12 条「非对称硬核日蚀法则」（彻底废除白送玩家增伤的旧异变，纯考验策略构筑 + 高额碎片回报！）
window.Hakimi.STAGE_MUTATIONS = [
  {
    id: 'mut_aegis_foe', icon: '🛡️', name: '铁壁圣盾', color: '#72efdd',
    short: '敌每2回合获18%护盾 · 碎片+35%',
    desc: '日蚀护壁降临敌阵：敌方每 2 回合自动获得 18% 最大生命护盾（利好破盾与真伤），结算星辰碎片 +35%！',
    enemyPeriodicShieldPct: 0.18, shardMult: 1.35,
  },
  {
    id: 'mut_berserk_foe', icon: '🔥', name: '雷霆狂怒', color: '#ff6b35',
    short: '敌半血后攻+28% · 碎片+35%',
    desc: '濒死星火点燃敌军：敌人生命低于 50% 时攻击力暴涨 +28%（留爆发与弹反收尾！），结算星辰碎片 +35%！',
    enemyLowHpAtkBonus: 0.28, shardMult: 1.35,
  },
  {
    id: 'mut_iron_poise', icon: '🪨', name: '韧性硬化', color: '#cbd5e1',
    short: '敌最大韧性+2 · 碎片+35%',
    desc: '星铁浇筑敌躯：本关所有敌人最大破防韧性 +2（更考验精准弹反与破韧技能），结算星辰碎片 +35%！',
    enemyPoiseDelta: 2, shardMult: 1.35,
  },
  {
    id: 'mut_soul_drain', icon: '🌑', name: '魔力枯竭', color: '#c77dff',
    short: '每回合初扣1战魂 · 碎片+40%',
    desc: '永夜虹吸吞噬战意：每回合开始扣除我方 1 点战魂（积极弹反破防快速补魂！），结算星辰碎片 +40%！',
    turnSoulDrain: 1, shardMult: 1.4,
  },
  {
    id: 'mut_shadow_step', icon: '💨', name: '暗影步法', color: '#90e0ef',
    short: '敌闪避+15%（超载必中）· 碎片+35%',
    desc: '敌军遁入日蚀暗影：敌人获得 15% 闪避率（战魂超载攻击必定命中！），结算星辰碎片 +35%！',
    enemyDodgeBonus: 15, shardMult: 1.35,
  },
  {
    id: 'mut_toxic_ground', icon: '☠️', name: '腐毒大地', color: '#9ef01a',
    short: '我方每回合4%毒伤 · 碎片+35%',
    desc: '焦土弥漫蚀骨瘴气：每回合结束我方受到 4% 最大生命毒伤（护盾优先吸收），结算星辰碎片 +35%！',
    playerTurnDotPct: 0.04, shardMult: 1.35,
  },
  {
    id: 'mut_blood_tide', icon: '🩸', name: '嗜血魔潮', color: '#ff4d6d',
    short: '敌攻击附带20%吸血 · 碎片+35%',
    desc: '猩红月潮强化敌刃：敌方每次攻击回复造成伤害 20% 的生命（格挡减伤可大幅压制吸血），结算星辰碎片 +35%！',
    enemyLifesteal: 0.2, shardMult: 1.35,
  },
  {
    id: 'mut_fortress', icon: '🏰', name: '重甲要塞', color: '#4cc9f0',
    short: '敌防御+32% · 碎片+35%',
    desc: '古圣铁壁笼罩敌阵：敌方防御力提升 32%（利好破甲、穿甲与真伤流派），结算星辰碎片 +35%！',
    enemyDefMult: 1.32, shardMult: 1.35,
  },
  {
    id: 'mut_time_warp', icon: '⏳', name: '时空迟滞', color: '#a78bfa',
    short: '终极技冷却+1回合 · 碎片+40%',
    desc: '日蚀扭曲时间流速：我方 3 号终极技能基础冷却 +1 回合（考验小技能与普攻节奏），结算星辰碎片 +40%！',
    ultCdIncrease: 1, shardMult: 1.4,
  },
  {
    id: 'mut_vengeance', icon: '⚔️', name: '复仇遗志', color: '#f59e0b',
    short: '敌死1只余敌回血15%攻+12% · 碎片+40%',
    desc: '同袍赴死激发死志：每击败 1 名敌人，其余存活敌人回血 15% 且攻击 +12%（利好 AOE 同步收割！），结算星辰碎片 +40%！',
    enemyVengeance: true, shardMult: 1.4,
  },
  {
    id: 'mut_reinforce', icon: '🚩', name: '日蚀精锐', color: '#fb7185',
    short: '敌血+22% · 穿甲+15% · 碎片+40%',
    desc: '精锐铁骑扼守古桥：敌方生命 +22% 且攻击额外无视 15% 护甲，结算星辰碎片 +40%！',
    enemyHpMult: 1.22, enemyPenBonus: 0.15, shardMult: 1.4,
  },
  {
    id: 'mut_eclipse_bounty', icon: '💎', name: '星蚀赏金', color: '#f4d35e',
    short: '敌血+30%攻+18% · 金币+80%碎片+60%',
    desc: '高危赏金死战：敌方血量 +30%、攻击 +18%，但斩杀后金币收益 +80%、星辰碎片 +60%！',
    enemyHpMult: 1.3, enemyAtkMult: 1.18, goldMult: 1.8, shardMult: 1.6,
  },
];

// 将 1~2 条异变合成为统一的战斗数值配置对象
window.Hakimi.mergeStageMutations = function (list, cycleCount) {
  if (!list || list.length === 0) return null;
  const cyc = Math.max(1, cycleCount || 1);
  const cycleName = cyc === 1 ? '二周目' : cyc === 2 ? '三周目' : `第${cyc + 1}周目`;
  const cycleShardBonus = cyc >= 2 ? 1.35 : 1.15;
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
      `\n✨ ${cycleName}硬核加成：星辰碎片总倍率 ×${(cycleShardBonus * list.reduce((a, m) => a * (m.shardMult || 1), 1)).toFixed(2)}`,
    playerAtkMult: 1,
    enemyAtkMult: 1,
    enemyHpMult: 1,
    enemyDefMult: 1,
    playerCritBonus: 0,
    extraSoul: 0,
    enemyPoiseDelta: 0,
    turnShieldBothPct: 0,
    enemyPeriodicShieldPct: 0,
    enemyLowHpAtkBonus: 0,
    turnSoulDrain: 0,
    enemyDodgeBonus: 0,
    playerTurnDotPct: 0,
    enemyLifesteal: 0,
    ultCdIncrease: 0,
    enemyVengeance: false,
    enemyPenBonus: 0,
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
    if (m.enemyAtkMult) merged.enemyAtkMult *= m.enemyAtkMult;
    if (m.enemyHpMult) merged.enemyHpMult *= m.enemyHpMult;
    if (m.enemyDefMult) merged.enemyDefMult *= m.enemyDefMult;
    if (m.enemyPoiseDelta) merged.enemyPoiseDelta += m.enemyPoiseDelta;
    if (m.enemyPeriodicShieldPct) merged.enemyPeriodicShieldPct += m.enemyPeriodicShieldPct;
    if (m.enemyLowHpAtkBonus) merged.enemyLowHpAtkBonus += m.enemyLowHpAtkBonus;
    if (m.turnSoulDrain) merged.turnSoulDrain += m.turnSoulDrain;
    if (m.enemyDodgeBonus) merged.enemyDodgeBonus += m.enemyDodgeBonus;
    if (m.playerTurnDotPct) merged.playerTurnDotPct += m.playerTurnDotPct;
    if (m.enemyLifesteal) merged.enemyLifesteal += m.enemyLifesteal;
    if (m.ultCdIncrease) merged.ultCdIncrease += m.ultCdIncrease;
    if (m.enemyVengeance) merged.enemyVengeance = true;
    if (m.enemyPenBonus) merged.enemyPenBonus += m.enemyPenBonus;
    if (m.goldMult) merged.goldMult *= m.goldMult;
    if (m.shardMult) merged.shardMult *= m.shardMult;
  });
  return merged;
};

// v26.0 洗牌袋防重队列（12 条异变洗匀顺序发牌，杜绝连续多关抽到同一条异变！）
let _mutShuffleBag = [];
let _lastPickedMutIds = new Set();
function drawOneFromShuffleBag(blockedIds) {
  const all = window.Hakimi.STAGE_MUTATIONS || [];
  if (all.length === 0) return null;
  if (_mutShuffleBag.length === 0) {
    _mutShuffleBag = all.slice();
    for (let i = _mutShuffleBag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = _mutShuffleBag[i];
      _mutShuffleBag[i] = _mutShuffleBag[j];
      _mutShuffleBag[j] = tmp;
    }
    // 防止新洗完的牌堆第一张恰好与上一关重复
    if (_mutShuffleBag.length > 1 && _lastPickedMutIds.has(_mutShuffleBag[0].id)) {
      _mutShuffleBag.push(_mutShuffleBag.shift());
    }
  }
  let idx = _mutShuffleBag.findIndex((m) => !blockedIds.has(m.id));
  if (idx < 0) {
    const fallback = all.filter((m) => !blockedIds.has(m.id));
    return fallback.length > 0 ? fallback[Math.floor(Math.random() * fallback.length)] : all[0];
  }
  return _mutShuffleBag.splice(idx, 1)[0];
}

// 一周目（cycleCount === 0）：严格 0 异变；二周目（1）：每关 1 条不重复硬核异变；三周目+（>=2）：每关 2 条无死局冲突异变！
window.Hakimi.pickStageMutations = function (stageNum, cycleCount) {
  const cyc = Number(cycleCount) || 0;
  if (cyc <= 0) return null;
  const count = cyc >= 2 ? 2 : 1;
  // 禁止同时抽中「重甲要塞（敌防+32%）+ 铁壁圣盾（敌每2回合+18%盾）」避免极端刮痧
  const forbiddenPairs = [['mut_fortress', 'mut_aegis_foe']];
  const picked = [];
  const blocked = new Set();
  for (let i = 0; i < count; i++) {
    const chosen = drawOneFromShuffleBag(blocked);
    if (!chosen) break;
    picked.push(chosen);
    blocked.add(chosen.id);
    forbiddenPairs.forEach(([a, b]) => {
      if (chosen.id === a) blocked.add(b);
      if (chosen.id === b) blocked.add(a);
    });
  }
  _lastPickedMutIds = new Set(picked.map((m) => m.id));
  return window.Hakimi.mergeStageMutations(picked, cyc);
};

window.Hakimi.pickStageMutation = function (stageNum, cycleCount) {
  return window.Hakimi.pickStageMutations(stageNum, cycleCount || 0);
};
