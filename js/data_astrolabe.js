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

// =====================================================================
// 2. 🌀 每关随机【日蚀异变】（10 套战术局内词条，打破重复乏味！）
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
    short: '你获 18% 全伤吸血 · 治疗+20%',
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

window.Hakimi.pickStageMutation = function (stageNum) {
  const pool = window.Hakimi.STAGE_MUTATIONS || [];
  if (pool.length === 0) return null;
  // 第 1 关新手引导保持纯净无异变，第 2 关起每关随机抽取 1 条日蚀异变！
  if (stageNum === 0) return null;
  return pool[Math.floor(Math.random() * pool.length)];
};
