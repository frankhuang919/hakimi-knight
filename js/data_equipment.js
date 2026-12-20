// 哈基米骑士 2.0 - 6品质 + 神器突变 + 18大同系列同品质套装 + 15款传说神器 + 24种无上限独立饰品
window.Hakimi = window.Hakimi || {};

// 6个基础品质 + 突变神器品质
window.Hakimi.RARITIES = {
  iron: { id: 'iron', name: '黑铁', rank: 1, color: '#9ca3af', bg: '#1e1f26', glow: 'rgba(156,163,175,0.35)', mult: 1.0, sell: 12, dust: 12 },
  bronze: { id: 'bronze', name: '青铜', rank: 2, color: '#d98c4a', bg: '#251d17', glow: 'rgba(217,140,74,0.42)', mult: 1.55, sell: 24, dust: 24 },
  silver: { id: 'silver', name: '白银', rank: 3, color: '#e2e8f0', bg: '#1d2430', glow: 'rgba(226,232,240,0.5)', mult: 2.3, sell: 46, dust: 45 },
  gold: { id: 'gold', name: '黄金', rank: 4, color: '#ffd166', bg: '#2b2212', glow: 'rgba(255,209,102,0.65)', mult: 3.3, sell: 85, dust: 85 },
  diamond: { id: 'diamond', name: '钻石', rank: 5, color: '#48cae4', bg: '#102630', glow: 'rgba(72,202,228,0.72)', mult: 4.7, sell: 150, dust: 150 },
  star: { id: 'star', name: '星辰', rank: 6, color: '#c77dff', bg: '#241236', glow: 'rgba(199,125,255,0.82)', mult: 6.6, sell: 260, dust: 250 },
  artifact: { id: 'artifact', name: '神器', rank: 7, color: '#ff9e00', bg: '#2d1118', glow: 'rgba(255,158,0,0.95)', mult: 9.8, sell: 500, dust: 420 },
};

// 6 个基础装备槽（v28.0 新增第 6 槽位：背包，品质与强化等级决定道具槽位上限！）
window.Hakimi.EQUIP_SLOTS = [
  { id: 'helmet', name: '头盔', icon: '⚜️' },
  { id: 'armor', name: '护甲', icon: '🛡️' },
  { id: 'pants', name: '裤子', icon: '🥋' },
  { id: 'boots', name: '靴子', icon: '🥾' },
  { id: 'weapon', name: '武器', icon: '⚔️' },
  { id: 'backpack', name: '背包', icon: '🎒' },
];

window.Hakimi.BACKPACK_CAPACITY = {
  none: 4,
  iron: 6,
  bronze: 8,
  silver: 10,
  gold: 12,
  diamond: 15,
  star: 18,
  artifact: 24,
};
window.Hakimi.MAX_ACCESSORIES = 6;

// 黄金、钻石、星辰品质装备附带的 1 项装备技能池（含主动大招与强力被动）
window.Hakimi.EQUIP_SKILLS = {
  gold: [
    { id: 'eq_g_slash', type: 'active', name: '黄金裂空斩', icon: '⚡', cd: 3, desc: '【装备主动】215% 破甲重斩，无视 35% 防御。', effect: { dmgMult: 2.15, armorPen: 0.35, sfx: 'slash' } },
    { id: 'eq_g_aegis', type: 'active', name: '鎏金庇护', icon: '🛡️', cd: 3, desc: '【装备主动】立即获 32% 最大生命护盾并回血 14%。', effect: { selfShieldPct: 0.32, healPct: 0.14, sfx: 'shield' } },
    { id: 'eq_g_burn', type: 'active', name: '圣焰爆发', icon: '🔥', cd: 3, desc: '【装备主动】全体 155% 火焰伤害并附加 3 回合灼烧。', effect: { dmgMult: 1.55, aoe: true, dot: { type: 'burn', turns: 3, mult: 0.45 }, sfx: 'magic' } },
    { id: 'eq_g_vamp', type: 'passive', name: '黄金嗜血纹', desc: '【装备被动】全攻击附加 10% 吸血。', passive: { lifesteal: 0.1 } },
    { id: 'eq_g_crit', type: 'passive', name: '狮心锐利', desc: '【装备被动】暴击率 +10%，暴击伤害 +22%。', passive: { critBonus: 10, critMultBonus: 0.22 } },
    { id: 'eq_g_thorns', type: 'passive', name: '反刺铭文', desc: '【装备被动】常驻反弹 28% 所受伤害。', passive: { permanentThorns: 0.28 } },
  ],
  diamond: [
    { id: 'eq_d_nova', type: 'active', name: '极寒钻星爆', icon: '❄️', cd: 3, desc: '【装备主动】全体 195% 伤 + 75% 概率【冻结】1 回合！', effect: { dmgMult: 1.95, aoe: true, armorPen: 0.4, stunChance: 0.75, stunType: 'freeze', sfx: 'magic' } },
    { id: 'eq_d_exec', type: 'active', name: '钻石处刑斩', icon: '🗡️', cd: 3, desc: '【装备主动】270% 必爆重斩，目标半血以下再 +50% 伤害！', effect: { dmgMult: 2.7, forceCrit: true, executePct: 0.5, executeBonus: 0.5, sfx: 'heavyHit' } },
    { id: 'eq_d_blood', type: 'active', name: '血钻虹吸', icon: '🩸', cd: 3, desc: '【装备主动】全体 175% 伤并吸取 45% 伤害化为生命！', effect: { dmgMult: 1.75, aoe: true, lifesteal: 0.45, sfx: 'blood' } },
    { id: 'eq_d_pen', type: 'passive', name: '晶钻破甲', desc: '【装备被动】全攻击无视 35% 防御，全伤 +12%。', passive: { armorPen: 0.35, allDmgBonus: 0.12 } },
    { id: 'eq_d_shield', type: 'passive', name: '钻石壁垒', desc: '【装备被动】每回合自动获 14% 最大生命护盾。', passive: { turnShieldPct: 0.14 } },
    { id: 'eq_d_dodge', type: 'passive', name: '晶影身法', desc: '【装备被动】闪避 +14%，闪避成功反击 85% 攻击伤害。', passive: { dodgeBonus: 14, dodgeCounter: 0.85 } },
  ],
  star: [
    { id: 'eq_s_meteor', type: 'active', name: '星辰坠落', icon: '☄️', cd: 3, desc: '【装备主动】3 段星陨轰击全体共 280% 无视 50% 防御伤害 + 破甲！', effect: { dmgMult: 2.8, hits: 3, aoe: true, armorPen: 0.5, debuff: { type: 'vuln', turns: 2 }, sfx: 'magic' } },
    { id: 'eq_s_smite', type: 'active', name: '碎星致命斩', icon: '🌟', cd: 3, desc: '【装备主动】必爆 330% 无视防御与护盾一击！', effect: { dmgMult: 3.3, armorPen: 1.0, ignoreShield: true, forceCrit: true, sfx: 'heavyHit' } },
    { id: 'eq_s_revive', type: 'passive', name: '星魂涅槃', desc: '【装备被动】每场战斗获得 1 次致命伤复活（回 55% 血与护盾，深渊15层除外）。', passive: { cheatDeath: true } },
    { id: 'eq_s_cd', type: 'passive', name: '星穹时隙', desc: '【装备被动】全技能冷却 -1 回合，全伤害 +18%。', passive: { cdReduce: 1, allDmgBonus: 0.18 } },
    { id: 'eq_s_hp', type: 'passive', name: '泰坦星核', desc: '【装备被动】攻击附加自身 12% 最大生命重伤，每回合回 8% 血。', passive: { hpToDmgPct: 0.12, turnRegenPct: 0.08 } },
  ],
};

// =====================================================================
// 18 大「同系列同品质」套装（6个品质 × 每品质3套 = 18套！严格同系列同品质！）
// 穿齐 2件 / 4件 / 5件 逐级激活额外套装共鸣！
// =====================================================================
window.Hakimi.EQUIP_SETS = [
  // ---- 黑铁品质 3 大系列 ----
  {
    id: 'set_militia', name: '边境民兵套', rarity: 'iron', aura: '#9ca3af',
    bonuses: {
      2: { desc: '生命 +40，防御 +4', stats: { hp: 40, def: 4 } },
      4: { desc: '开战获 35 点护盾，每回合回 4% 血', stats: { startShield: 35 }, passive: { turnRegenPct: 0.04 } },
      5: { desc: '【民兵齐心】全伤害 +15%，受击反伤防御×1', passive: { allDmgBonus: 0.15, defReflectBonus: 1.0 } },
    },
  },
  {
    id: 'set_merc', name: '锈铁佣兵套', rarity: 'iron', aura: '#a8a29e',
    bonuses: {
      2: { desc: '攻击 +10，暴击 +5%', stats: { atk: 10, crit: 5 } },
      4: { desc: '暴击伤害 +25%，攻击附带流血', passive: { critMultBonus: 0.25, basicBleed: true } },
      5: { desc: '【赏金猎手】击败敌人额外 +25% 金币，全伤 +18%', passive: { goldBonus: 0.25, allDmgBonus: 0.18 } },
    },
  },
  {
    id: 'set_scout', name: '荒野斥候套', rarity: 'iron', aura: '#cbd5e1',
    bonuses: {
      2: { desc: '闪避 +8%，暴击 +6%', stats: { dodge: 8, crit: 6 } },
      4: { desc: '闪避成功反击 70% 伤害', passive: { dodgeCounter: 0.7 } },
      5: { desc: '【疾风斥候】无视 25% 防御，全伤 +16%', passive: { armorPen: 0.25, allDmgBonus: 0.16 } },
    },
  },

  // ---- 青铜品质 3 大系列 ----
  {
    id: 'set_hive', name: '虫巢甲壳套', rarity: 'bronze', aura: '#84cc16',
    bonuses: {
      2: { desc: '生命 +80，防御 +9', stats: { hp: 80, def: 9 } },
      4: { desc: '常驻反弹 35% 伤害，克制群怪', passive: { permanentThorns: 0.35 } },
      5: { desc: '【虫皇甲壳】每回合自动获 14% 护盾，全伤 +22%', passive: { turnShieldPct: 0.14, allDmgBonus: 0.22 } },
    },
  },
  {
    id: 'set_trench', name: '古铜战壕套', rarity: 'bronze', aura: '#d98c4a',
    bonuses: {
      2: { desc: '防御 +12，开战护盾 +75', stats: { def: 12, startShield: 75 } },
      4: { desc: '每回合自动回 7% 血与 10% 护盾', passive: { turnRegenPct: 0.07, turnShieldPct: 0.1 } },
      5: { desc: '【古铜不倒】攻击附加 8% 最大生命重伤', passive: { hpToDmgPct: 0.08 } },
    },
  },
  {
    id: 'set_thornrider', name: '荆棘游骑套', rarity: 'bronze', aura: '#f59e0b',
    bonuses: {
      2: { desc: '攻击 +18，暴击 +9%', stats: { atk: 18, crit: 9 } },
      4: { desc: '全伤 12% 吸血，普攻附加流血', passive: { lifesteal: 0.12, basicBleed: true } },
      5: { desc: '【游骑突袭】全技能伤害 +24%，暴伤 +30%', passive: { allDmgBonus: 0.24, critMultBonus: 0.3 } },
    },
  },

  // ---- 白银品质 3 大系列 ----
  {
    id: 'set_wraith', name: '幽魂织影套', rarity: 'silver', aura: '#60a5fa',
    bonuses: {
      2: { desc: '闪避 +14%，攻击 +26', stats: { dodge: 14, atk: 26 } },
      4: { desc: '闪避反击 100% 伤害 + 14% 吸血', passive: { dodgeCounter: 1.0, lifesteal: 0.14 } },
      5: { desc: '【幽魂不死】获 1 次致命伤复活（回 50% 血）', passive: { cheatDeath: true } },
    },
  },
  {
    id: 'set_silvermoon', name: '银月猎魔套', rarity: 'silver', aura: '#e2e8f0',
    bonuses: {
      2: { desc: '攻击 +30，暴击 +14%', stats: { atk: 30, crit: 14 } },
      4: { desc: '无视 40% 防御，暴伤 +35%', passive: { armorPen: 0.4, critMultBonus: 0.35 } },
      5: { desc: '【银月猎杀】全伤害 +30%，击杀概率刷新冷却', passive: { allDmgBonus: 0.3, cdResetChance: 0.3 } },
    },
  },
  {
    id: 'set_royalguard', name: '皇家禁卫套', rarity: 'silver', aura: '#93c5fd',
    bonuses: {
      2: { desc: '生命 +160，防御 +18', stats: { hp: 160, def: 18 } },
      4: { desc: '每回合自动获 16% 生命护盾 + 8% 回血', passive: { turnShieldPct: 0.16, turnRegenPct: 0.08 } },
      5: { desc: '【王室壁垒】常驻 45% 反伤 + 攻击附加 10% 生命重伤', passive: { permanentThorns: 0.45, hpToDmgPct: 0.1 } },
    },
  },

  // ---- 黄金品质 3 大系列 ----
  {
    id: 'set_lionheart', name: '圣殿狮心套', rarity: 'gold', aura: '#ffd166',
    bonuses: {
      2: { desc: '生命 +240，攻击 +42', stats: { hp: 240, atk: 42 } },
      4: { desc: '每回合获 18% 护盾，暴击 +16%', stats: { crit: 16 }, passive: { turnShieldPct: 0.18 } },
      5: { desc: '【狮心神佑】全伤 +35% + 致命伤不死复活', passive: { allDmgBonus: 0.35, cheatDeath: true } },
    },
  },
  {
    id: 'set_abyssbane', name: '深渊蚀骨套', rarity: 'gold', aura: '#c084fc',
    bonuses: {
      2: { desc: '攻击 +50，无视 45% 防御', stats: { atk: 50 }, passive: { armorPen: 0.45 } },
      4: { desc: '全技能冷却 -1 回合，暴伤 +45%', passive: { cdReduce: 1, critMultBonus: 0.45 } },
      5: { desc: '【速杀深渊】全伤害 +42%，无视护盾，专克 15 层深渊！', passive: { allDmgBonus: 0.42, ignoreShield: true } },
    },
  },
  {
    id: 'set_flamecrusade', name: '烈焰远征套', rarity: 'gold', aura: '#f97316',
    bonuses: {
      2: { desc: '攻击 +45，生命 +200', stats: { atk: 45, hp: 200 } },
      4: { desc: '每回合自动灼烧全场 + 18% 吸血', passive: { turnAoeBurn: true, lifesteal: 0.18 } },
      5: { desc: '【红莲裁决】全伤 +38%，暴击 40% 概率清冷却', passive: { allDmgBonus: 0.38, cdResetChance: 0.4 } },
    },
  },

  // ---- 钻石品质 3 大系列 ----
  {
    id: 'set_bloodmoon', name: '血月魔裔套', rarity: 'diamond', aura: '#f43f5e',
    bonuses: {
      2: { desc: '攻击 +72，全伤 22% 吸血', stats: { atk: 72 }, passive: { lifesteal: 0.22 } },
      4: { desc: '暴击 +20%，普攻挂重度流血，暴伤 +50%', stats: { crit: 20 }, passive: { basicBleed: true, critMultBonus: 0.5 } },
      5: { desc: '【血月真祖】全伤 +48%，吸血再 +15%，不死复活！', passive: { allDmgBonus: 0.48, lifesteal: 0.15, cheatDeath: true } },
    },
  },
  {
    id: 'set_frostdragon', name: '永冬霜龙套', rarity: 'diamond', aura: '#38bdf8',
    bonuses: {
      2: { desc: '生命 +380，防御 +36', stats: { hp: 380, def: 36 } },
      4: { desc: '每回合白嫖 24% 冰盾 + 55% 反伤', passive: { turnShieldPct: 0.24, permanentThorns: 0.55 } },
      5: { desc: '【霜龙领域】攻击附加 16% 最大生命重伤，全伤 +40%', passive: { hpToDmgPct: 0.16, allDmgBonus: 0.4 } },
    },
  },
  {
    id: 'set_skyjudge', name: '苍穹裁决套', rarity: 'diamond', aura: '#22d3ee',
    bonuses: {
      2: { desc: '攻击 +78，无视 65% 防御', stats: { atk: 78 }, passive: { armorPen: 0.65 } },
      4: { desc: '全技能冷却 -1，闪避 +18%', stats: { dodge: 18 }, passive: { cdReduce: 1 } },
      5: { desc: '【天穹裁决】无视 100% 防御与护盾，全伤 +52%', passive: { armorPen: 1.0, ignoreShield: true, allDmgBonus: 0.52 } },
    },
  },

  // ---- 星辰品质 3 大系列 ----
  {
    id: 'set_starlord', name: '星陨神王套', rarity: 'star', aura: '#c084fc',
    bonuses: {
      2: { desc: '攻击 +115，暴击 +24%', stats: { atk: 115, crit: 24 } },
      4: { desc: '暴击伤害 +85%，无视 80% 防御', passive: { critMultBonus: 0.85, armorPen: 0.8 } },
      5: { desc: '【星陨神皇】全伤 +75%，释放技能 55% 概率清冷却！', passive: { allDmgBonus: 0.75, cdResetChance: 0.55 } },
    },
  },
  {
    id: 'set_voidweaver', name: '虚空编织者套', rarity: 'star', aura: '#a855f7',
    bonuses: {
      2: { desc: '攻击 +105，闪避 +22%', stats: { atk: 105, dodge: 22 } },
      4: { desc: '全冷却 -1，闪避反击 160% 伤，全伤 26% 吸血', passive: { cdReduce: 1, dodgeCounter: 1.6, lifesteal: 0.26 } },
      5: { desc: '【虚空主宰】全伤 +68%，无视防盾，致命伤复活！', passive: { allDmgBonus: 0.68, armorPen: 1.0, ignoreShield: true, cheatDeath: true } },
    },
  },
  {
    id: 'set_immortaltitan', name: '不朽泰坦套', rarity: 'star', aura: '#fbbf24',
    bonuses: {
      2: { desc: '生命 +620，防御 +56', stats: { hp: 620, def: 56 } },
      4: { desc: '每回合 30% 神盾 + 15% 回血 + 80% 反伤', passive: { turnShieldPct: 0.3, turnRegenPct: 0.15, permanentThorns: 0.8 } },
      5: { desc: '【不朽神躯】攻击附加 22% 最大生命重伤 + 复活！', passive: { hpToDmgPct: 0.22, cheatDeath: true } },
    },
  },
];

// =====================================================================
// 15 款独立传说突变神器（覆盖 5 槽位各 3 款！）
// 每款大幅加成基础属性 + 自带 3 个强大技能 + 百搭万能套装 +1 件！
// =====================================================================
window.Hakimi.ARTIFACTS = [
  // --- 3 把神话武器 ---
  {
    id: 'art_excalibur', slot: 'weapon', name: '誓约胜利剑',
    stats: { atk: 145, hp: 320, crit: 24, def: 15 },
    skills: [
      { id: 'as_ex_1', type: 'active', name: '致命处刑斩击', icon: '⚔️', cd: 3, desc: '【神器神技】必爆 360% 无视防盾重斩，目标低于 40% 血直接追加 +120% 处刑伤！', effect: { dmgMult: 3.6, armorPen: 1.0, ignoreShield: true, forceCrit: true, executePct: 0.4, executeBonus: 1.2, sfx: 'heavyHit' } },
      { id: 'as_ex_2', type: 'active', name: '破晓天光裁决', icon: '☀️', cd: 4, desc: '【神器神技】全体 290% 圣光轰炸 + 破甲 + 回复 30% 血！', effect: { dmgMult: 2.9, aoe: true, armorPen: 0.65, debuff: { type: 'vuln', turns: 3 }, healPct: 0.3, sfx: 'magic' } },
      { id: 'as_ex_3', type: 'passive', name: '凤凰涅槃复活', desc: '【神器被动】致命伤立即复活回 75% 血与满盾（15层深渊除外）。', passive: { cheatDeath: true } },
    ],
  },
  {
    id: 'art_longinus', slot: 'weapon', name: '弑神圣枪',
    stats: { atk: 160, hp: 240, crit: 32, dodge: 12 },
    skills: [
      { id: 'as_lg_1', type: 'active', name: '贯星七连绝杀', icon: '🔱', cd: 3, desc: '【神器神技】7 段必爆枪芒共 380% 完全无视防御与护盾！', effect: { dmgMult: 3.8, hits: 7, armorPen: 1.0, ignoreShield: true, forceCrit: true, sfx: 'pierce' } },
      { id: 'as_lg_2', type: 'passive', name: '弑神破甲', desc: '【神器被动】所有攻击 100% 无视防御与护盾，暴伤 +65%。', passive: { armorPen: 1.0, ignoreShield: true, critMultBonus: 0.65 } },
      { id: 'as_lg_3', type: 'passive', name: '疾电瞬发', desc: '【神器被动】每次暴击 55% 概率立刻清空全冷却！', passive: { cdResetChance: 0.55 } },
    ],
  },
  {
    id: 'art_cosmos', slot: 'weapon', name: '万象星海杖',
    stats: { atk: 152, hp: 280, crit: 22, def: 16 },
    skills: [
      { id: 'as_cs_1', type: 'active', name: '万象天灾坍缩', icon: '🌌', cd: 3, desc: '【神器神技】全体 310% 伤害 + 必中【冻结】+【灼烧】+【破甲】！', effect: { dmgMult: 3.1, aoe: true, armorPen: 0.8, stunChance: 1.0, stunType: 'freeze', dot: { type: 'burn', turns: 3, mult: 0.7 }, debuff: { type: 'vuln', turns: 3 }, sfx: 'magic' } },
      { id: 'as_cs_2', type: 'passive', name: '星海增幅', desc: '【神器被动】全技能伤害 +45%，全技能冷却 -1 回合！', passive: { allDmgBonus: 0.45, cdReduce: 1 } },
      { id: 'as_cs_3', type: 'passive', name: '虚空虹吸', desc: '【神器被动】全攻击附带 28% 生命偷取！', passive: { lifesteal: 0.28 } },
    ],
  },

  // --- 3 顶神话头盔 ---
  {
    id: 'art_avalon', slot: 'helmet', name: '阿瓦隆王盔',
    stats: { hp: 520, def: 46, atk: 68, crit: 16 },
    skills: [
      { id: 'as_av_1', type: 'passive', name: '阿瓦隆不死神佑', desc: '【神器被动】致命伤神佑复活回 80% 血与巨额护盾！', passive: { cheatDeath: true } },
      { id: 'as_av_2', type: 'passive', name: '王者圣愈', desc: '【神器被动】每回合自动回复 16% 最大生命 + 18% 护盾。', passive: { turnRegenPct: 0.16, turnShieldPct: 0.18 } },
      { id: 'as_av_3', type: 'active', name: '圣王裁决光环', icon: '👑', cd: 3, desc: '【神器神技】全体 250% 伤害 + 净化自身异常 + 获 45% 护盾！', effect: { dmgMult: 2.5, aoe: true, cleanse: true, selfShieldPct: 0.45, sfx: 'heal' } },
    ],
  },
  {
    id: 'art_bloodcrown', slot: 'helmet', name: '血月猩红冠',
    stats: { hp: 440, atk: 96, crit: 26, def: 32 },
    skills: [
      { id: 'as_bc_1', type: 'passive', name: '血月贪婪', desc: '【神器被动】全攻击附带 38% 嗜血偷取！', passive: { lifesteal: 0.38 } },
      { id: 'as_bc_2', type: 'active', name: '猩红血海吞噬', icon: '🩸', cd: 3, desc: '【神器神技】全体 280% 伤 + 60% 吸血 + 3 回合重流血！', effect: { dmgMult: 2.8, aoe: true, lifesteal: 0.6, dot: { type: 'bleed', turns: 3, mult: 0.7 }, sfx: 'blood' } },
      { id: 'as_bc_3', type: 'passive', name: '狂血暴怒', desc: '【神器被动】全伤 +35%，暴伤 +50%。', passive: { allDmgBonus: 0.35, critMultBonus: 0.5 } },
    ],
  },
  {
    id: 'art_abysshelm', slot: 'helmet', name: '深渊虚空盔',
    stats: { hp: 460, atk: 102, def: 36, crit: 22 },
    skills: [
      { id: 'as_ab_1', type: 'active', name: '深渊死视', icon: '👁️', cd: 3, desc: '【神器神技】340% 无视防盾穿甲重伤 + 100% 眩晕 + 3 回合破甲！', effect: { dmgMult: 3.4, armorPen: 1.0, ignoreShield: true, stunChance: 1.0, debuff: { type: 'vuln', turns: 3 }, sfx: 'abyss' } },
      { id: 'as_ab_2', type: 'passive', name: '虚空侵蚀抗性', desc: '【神器被动】深渊侵蚀造成的伤害减免 45%！', passive: { abyssResist: 0.45 } },
      { id: 'as_ab_3', type: 'passive', name: '虚空穿甲', desc: '【神器被动】全攻击无视 75% 防御，全伤 +30%。', passive: { armorPen: 0.75, allDmgBonus: 0.3 } },
    ],
  },

  // --- 3 件神话护甲 ---
  {
    id: 'art_titanarmor', slot: 'armor', name: '不朽泰坦铠',
    stats: { hp: 760, def: 68, atk: 58 },
    skills: [
      { id: 'as_tt_1', type: 'passive', name: '泰坦神盾', desc: '【神器被动】每回合自动获 35% 最大生命神盾！', passive: { turnShieldPct: 0.35 } },
      { id: 'as_tt_2', type: 'passive', name: '泰坦神力', desc: '【神器被动】所有攻击附加 20% 自身最大生命重伤！', passive: { hpToDmgPct: 0.2 } },
      { id: 'as_tt_3', type: 'active', name: '泰坦碎界撞', icon: '🏔️', cd: 3, desc: '【神器神技】220% + 当前护盾 180% 毁天重击 + 全体眩晕！', effect: { dmgMult: 2.2, shieldToDmg: 1.8, aoe: true, stunChance: 0.9, sfx: 'heavyHit' } },
    ],
  },
  {
    id: 'art_thornarmor', slot: 'armor', name: '万刺圣壁铠',
    stats: { hp: 640, def: 78, atk: 52 },
    skills: [
      { id: 'as_th_1', type: 'passive', name: '百分百反甲', desc: '【神器被动】常驻反弹 100% 所受伤害！', passive: { permanentThorns: 1.0 } },
      { id: 'as_th_2', type: 'passive', name: '铁壁震反', desc: '【神器被动】受击额外反弹 防御×3.5 伤害！', passive: { defReflectBonus: 3.5 } },
      { id: 'as_th_3', type: 'active', name: '万刺炼狱爆', icon: '🌵', cd: 3, desc: '【神器神技】获 55% 护盾 + 全体 380% 防御重击 + 流血！', effect: { selfShieldPct: 0.55, dmgMult: 1.2, defToDmg: 3.8, aoe: true, dot: { type: 'bleed', turns: 3, mult: 0.65 }, sfx: 'shield' } },
    ],
  },
  {
    id: 'art_serapharmor', slot: 'armor', name: '炽天使圣甲',
    stats: { hp: 660, def: 58, atk: 72, crit: 18 },
    skills: [
      { id: 'as_sr_1', type: 'passive', name: '炽天使重生', desc: '【神器被动】致命伤凤凰重生回 75% 血与护盾！', passive: { cheatDeath: true } },
      { id: 'as_sr_2', type: 'passive', name: '永恒圣焰', desc: '【神器被动】每回合末圣焰灼烧全场并回血 14%。', passive: { turnAoeBurn: true, turnRegenPct: 0.14 } },
      { id: 'as_sr_3', type: 'active', name: '炽天使荣光炮', icon: '🪽', cd: 3, desc: '【神器神技】全体 290% 圣光伤害 + 回血 35%！', effect: { dmgMult: 2.9, aoe: true, armorPen: 0.6, healPct: 0.35, sfx: 'magic' } },
    ],
  },

  // --- 3 件神话腿甲 ---
  {
    id: 'art_windpants', slot: 'pants', name: '风神逐影腿甲',
    stats: { hp: 420, atk: 88, dodge: 32, crit: 24 },
    skills: [
      { id: 'as_wp_1', type: 'passive', name: '风神反斩', desc: '【神器被动】闪避成功立即反击 160% 必爆伤害！', passive: { dodgeCounter: 1.6 } },
      { id: 'as_wp_2', type: 'passive', name: '疾风减冷', desc: '【神器被动】全主动技能冷却 -1 回合！', passive: { cdReduce: 1 } },
      { id: 'as_wp_3', type: 'active', name: '风神九连斩', icon: '🌪️', cd: 3, desc: '【神器神技】全体 260% 伤 + 2 回合超高闪避！', effect: { dmgMult: 2.6, aoe: true, buff: { type: 'evade', turns: 2 }, sfx: 'pierce' } },
    ],
  },
  {
    id: 'art_dragonpants', slot: 'pants', name: '龙血狂战胫甲',
    stats: { hp: 510, atk: 98, def: 34, crit: 22 },
    skills: [
      { id: 'as_dp_1', type: 'passive', name: '真龙暴伤', desc: '【神器被动】暴击伤害 +80%，全伤 +30%！', passive: { critMultBonus: 0.8, allDmgBonus: 0.3 } },
      { id: 'as_dp_2', type: 'passive', name: '龙血嗜战', desc: '【神器被动】全攻击附带 26% 吸血！', passive: { lifesteal: 0.26 } },
      { id: 'as_dp_3', type: 'active', name: '真龙狂怒斩', icon: '🐉', cd: 3, desc: '【神器神技】必爆 350% 伤害 + 本回合获得狂暴！', effect: { dmgMult: 3.5, forceCrit: true, buff: { type: 'fury', turns: 1 }, sfx: 'heavyHit' } },
    ],
  },
  {
    id: 'art_obsidianpants', slot: 'pants', name: '黑曜重腿甲',
    stats: { hp: 580, def: 56, atk: 66 },
    skills: [
      { id: 'as_op_1', type: 'passive', name: '黑曜再生', desc: '【神器被动】每回合回 14% 血与 20% 护盾！', passive: { turnRegenPct: 0.14, turnShieldPct: 0.2 } },
      { id: 'as_op_2', type: 'passive', name: '巨像重压', desc: '【神器被动】攻击附加 15% 最大生命重伤！', passive: { hpToDmgPct: 0.15 } },
      { id: 'as_op_3', type: 'active', name: '黑曜震天踏', icon: '🌋', cd: 3, desc: '【神器神技】全体 240% + 260% 防御伤 + 必晕！', effect: { dmgMult: 2.4, defToDmg: 2.6, aoe: true, stunChance: 1.0, sfx: 'heavyHit' } },
    ],
  },

  // --- 3 双神话战靴 ---
  {
    id: 'art_chronoboots', slot: 'boots', name: '时光漫步靴',
    stats: { hp: 390, atk: 86, dodge: 22, crit: 22 },
    skills: [
      { id: 'as_cb_1', type: 'passive', name: '时空折跃', desc: '【神器被动】全主动技能冷却 -1 回合！', passive: { cdReduce: 1 } },
      { id: 'as_cb_2', type: 'passive', name: '时间回溯', desc: '【神器被动】释放技能 60% 概率立刻清全冷却！', passive: { cdResetChance: 0.6 } },
      { id: 'as_cb_3', type: 'active', name: '时间静止斩', icon: '⏳', cd: 3, desc: '【神器神技】全体 260% 伤 + 100% 冻结全场 1 回合！', effect: { dmgMult: 2.6, aoe: true, stunChance: 1.0, stunType: 'freeze', sfx: 'magic' } },
    ],
  },
  {
    id: 'art_meteorboots', slot: 'boots', name: '陨星踏空战靴',
    stats: { hp: 410, atk: 105, crit: 28, dodge: 16 },
    skills: [
      { id: 'as_mb_1', type: 'active', name: '天降陨星踏', icon: '☄️', cd: 3, desc: '【神器神技】全体 320% 无视 75% 防御陨星冲击！', effect: { dmgMult: 3.2, aoe: true, armorPen: 0.75, forceCrit: true, sfx: 'heavyHit' } },
      { id: 'as_mb_2', type: 'passive', name: '碎甲疾步', desc: '【神器被动】全攻击无视 65% 防御，全伤 +35%。', passive: { armorPen: 0.65, allDmgBonus: 0.35 } },
      { id: 'as_mb_3', type: 'passive', name: '星火连斩', desc: '【神器被动】普攻与技能均附带强灼烧！', passive: { basicBurn: true, turnAoeBurn: true } },
    ],
  },
  {
    id: 'art_shadowboots', slot: 'boots', name: '暗影行者靴',
    stats: { hp: 440, atk: 96, dodge: 28, crit: 24 },
    skills: [
      { id: 'as_sb_1', type: 'passive', name: '暗影替身复活', desc: '【神器被动】致命伤暗影假死复活（回 70% 血）！', passive: { cheatDeath: true } },
      { id: 'as_sb_2', type: 'active', name: '暗影致命处刑', icon: '🌑', cd: 3, desc: '【神器神技】必爆 350% 无视防盾斩击 + 40% 吸血！', effect: { dmgMult: 3.5, armorPen: 1.0, ignoreShield: true, forceCrit: true, lifesteal: 0.4, sfx: 'slash' } },
      { id: 'as_sb_3', type: 'passive', name: '影步绝杀', desc: '【神器被动】闪避反击 140% 伤，全伤 +30%。', passive: { dodgeCounter: 1.4, allDmgBonus: 0.3 } },
    ],
  },

  // --- 10 款【职业专属核心神话神器】（智能掉落优先定向爆出，各职业流派毕业核心！） ---
  {
    id: 'art_sig_heavy', slot: 'weapon', name: '猩红断罪巨剑', signatureFor: 'heavy', signatureLabel: '重骑士专属核心',
    stats: { atk: 168, hp: 360, crit: 26, def: 18 },
    skills: [
      { id: 'as_sh_1', type: 'active', name: '断罪霸王裂空斩', icon: '⚔️', cd: 3, desc: '【专属神技】必爆 390% 重剑处刑，目标半血以下额外 +90% 穿甲重伤并获 30% 护盾！', effect: { dmgMult: 3.9, armorPen: 0.85, forceCrit: true, executePct: 0.5, executeBonus: 0.9, selfShieldPct: 0.3, sfx: 'heavyHit' } },
      { id: 'as_sh_2', type: 'passive', name: '巨剑霸体', desc: '【专属被动】全伤 +40%，暴伤 +65%，普攻附带重流血。', passive: { allDmgBonus: 0.4, critMultBonus: 0.65, basicBleed: true } },
      { id: 'as_sh_3', type: 'passive', name: '血战不屈', desc: '【专属被动】全攻击附带 24% 生命偷取，每次出招稳固护盾。', passive: { lifesteal: 0.24, turnShieldPct: 0.14 } },
    ],
  },
  {
    id: 'art_sig_magic', slot: 'helmet', name: '秘法星轨魔冠', signatureFor: 'magic', signatureLabel: '魔法骑士专属核心',
    stats: { atk: 122, hp: 430, crit: 24, def: 26 },
    skills: [
      { id: 'as_sm_1', type: 'active', name: '冰火双星坍缩', icon: '🔮', cd: 3, desc: '【专属神技】全体 325% 元素爆裂 + 100% 冻结 + 3 回合烈焰灼烧！', effect: { dmgMult: 3.25, aoe: true, armorPen: 0.85, stunChance: 1.0, stunType: 'freeze', dot: { type: 'burn', turns: 3, mult: 0.75 }, sfx: 'magic' } },
      { id: 'as_sm_2', type: 'passive', name: '奥术回流', desc: '【专属被动】全主动技能冷却 -1，释放技能 45% 概率瞬间刷新全冷却！', passive: { cdReduce: 1, cdResetChance: 0.45 } },
      { id: 'as_sm_3', type: 'passive', name: '星焰共鸣', desc: '【专属被动】每回合自动灼烧全场，全伤害 +36%。', passive: { turnAoeBurn: true, allDmgBonus: 0.36 } },
    ],
  },
  {
    id: 'art_sig_commander', slot: 'armor', name: '帝国元帅金铠', signatureFor: 'commander', signatureLabel: '骑士指挥官专属核心',
    stats: { hp: 640, atk: 98, def: 52, crit: 20 },
    skills: [
      { id: 'as_sc_1', type: 'active', name: '皇室禁军齐射', icon: '👑', cd: 3, desc: '【专属神技】全体 305% 联军破甲冲锋 + 获 40% 军团护盾 + 破甲 3 回合！', effect: { dmgMult: 3.05, aoe: true, armorPen: 0.75, selfShieldPct: 0.4, debuff: { type: 'vuln', turns: 3 }, sfx: 'heavyHit' } },
      { id: 'as_sc_2', type: 'passive', name: '统帅号令', desc: '【专属被动】全伤害 +42%，每回合自动获 22% 护盾并回血 12%。', passive: { allDmgBonus: 0.42, turnShieldPct: 0.22, turnRegenPct: 0.12 } },
      { id: 'as_sc_3', type: 'passive', name: '不灭军魂', desc: '【专属被动】获得 1 次致命伤军魂复苏 + 全冷却 -1。', passive: { cheatDeath: true, cdReduce: 1 } },
    ],
  },
  {
    id: 'art_sig_shield', slot: 'weapon', name: '苍穹叹息塔盾', signatureFor: 'shield', signatureLabel: '盾卫专属核心',
    stats: { hp: 720, def: 86, atk: 76 },
    skills: [
      { id: 'as_ss_1', type: 'active', name: '叹息壁垒震爆', icon: '🛡️', cd: 3, desc: '【专属神技】立即获 60% 护盾 + 造成 当前护盾 210% + 防御 320% 全体眩晕猛击！', effect: { selfShieldPct: 0.6, dmgMult: 1.4, shieldToDmg: 2.1, defToDmg: 3.2, aoe: true, stunChance: 0.9, sfx: 'shield' } },
      { id: 'as_ss_2', type: 'passive', name: '绝对荆棘', desc: '【专属被动】常驻反弹 110% 伤害 + 额外反弹 防御×3.5！', passive: { permanentThorns: 1.1, defReflectBonus: 3.5 } },
      { id: 'as_ss_3', type: 'passive', name: '铁壁永恒', desc: '【专属被动】每回合自动获 34% 最大生命护盾 + 攻击附加 18% 生命重伤！', passive: { turnShieldPct: 0.34, hpToDmgPct: 0.18 } },
    ],
  },
  {
    id: 'art_sig_spear', slot: 'weapon', name: '白银苍穹长枪', signatureFor: 'spear', signatureLabel: '长矛骑士专属核心',
    stats: { atk: 164, hp: 270, crit: 34, dodge: 20 },
    skills: [
      { id: 'as_sp_1', type: 'active', name: '九星破穹连刺', icon: '🔱', cd: 3, desc: '【专属神技】9 段必爆银枪穿刺共 400% 完全无视防御与护盾 + 2 回合高闪避！', effect: { dmgMult: 4.0, hits: 9, armorPen: 1.0, ignoreShield: true, forceCrit: true, buff: { type: 'evade', turns: 2 }, sfx: 'pierce' } },
      { id: 'as_sp_2', type: 'passive', name: '疾风破阵', desc: '【专属被动】闪避反击 170% 伤害，全攻击无视 100% 防御！', passive: { dodgeCounter: 1.7, armorPen: 1.0 } },
      { id: 'as_sp_3', type: 'passive', name: '银枪追影', desc: '【专属被动】暴伤 +75%，释放技能 50% 刷新冷却！', passive: { critMultBonus: 0.75, cdResetChance: 0.5 } },
    ],
  },
  {
    id: 'art_sig_paladin', slot: 'armor', name: '黎明圣契战铠', signatureFor: 'paladin', signatureLabel: '圣骑士专属核心',
    stats: { hp: 690, def: 62, atk: 88, crit: 18 },
    skills: [
      { id: 'as_pa_1', type: 'active', name: '圣契黎明审判', icon: '☀️', cd: 3, desc: '【专属神技】全体 300% 圣光爆发 + 净化异常 + 回复 40% 血与 40% 护盾！', effect: { dmgMult: 3.0, aoe: true, armorPen: 0.8, cleanse: true, healPct: 0.4, selfShieldPct: 0.4, sfx: 'heal' } },
      { id: 'as_pa_2', type: 'passive', name: '黎明不死圣体', desc: '【专属被动】致命伤圣光重生 + 每回合回复 16% 生命与 20% 护盾！', passive: { cheatDeath: true, turnRegenPct: 0.16, turnShieldPct: 0.2 } },
      { id: 'as_pa_3', type: 'passive', name: '圣辉反震', desc: '【专属被动】攻击附加 16% 最大生命重伤，全伤 +30%。', passive: { hpToDmgPct: 0.16, allDmgBonus: 0.3 } },
    ],
  },
  {
    id: 'art_sig_alchemist', slot: 'weapon', name: '贤者熔炉秘瓶', signatureFor: 'alchemist', signatureLabel: '炼金术士专属核心',
    stats: { atk: 150, hp: 360, crit: 24, def: 22 },
    skills: [
      { id: 'as_al_1', type: 'active', name: '贤者之石连锁爆', icon: '⚗️', cd: 3, desc: '【专属神技】全体 320% 炼金酸焰轰炸 + 3 回合重灼烧 + 3 回合破甲 + 35% 吸血！', effect: { dmgMult: 3.2, aoe: true, armorPen: 0.85, lifesteal: 0.35, dot: { type: 'burn', turns: 3, mult: 0.85 }, debuff: { type: 'vuln', turns: 3 }, sfx: 'magic' } },
      { id: 'as_al_2', type: 'passive', name: '永动蒸馏炉', desc: '【专属被动】全技能冷却 -1，每回合自动灼烧全场并回血 14%！', passive: { cdReduce: 1, turnAoeBurn: true, turnRegenPct: 0.14 } },
      { id: 'as_al_3', type: 'passive', name: '贤者点金术', desc: '【专属被动】金币收益 +45%，全伤害 +38%！', passive: { goldBonus: 0.45, allDmgBonus: 0.38 } },
    ],
  },
  {
    id: 'art_sig_priest', slot: 'helmet', name: '炽天使祈祷冠', signatureFor: 'priest', signatureLabel: '牧师专属核心',
    stats: { hp: 620, def: 52, atk: 96, crit: 18 },
    skills: [
      { id: 'as_pr_1', type: 'active', name: '天国圣泉洗礼', icon: '✝️', cd: 3, desc: '【专属神技】净化全异常 + 回复 50% 血与 45% 护盾 + 全体 270% 圣光爆发！', effect: { dmgMult: 2.7, aoe: true, armorPen: 1.0, ignoreShield: true, cleanse: true, healPct: 0.5, selfShieldPct: 0.45, sfx: 'heal' } },
      { id: 'as_pr_2', type: 'passive', name: '圣泉永生', desc: '【专属被动】致命伤复活 + 每回合自愈 20% 血 + 24% 护盾！', passive: { cheatDeath: true, turnRegenPct: 0.2, turnShieldPct: 0.24 } },
      { id: 'as_pr_3', type: 'passive', name: '慈悲圣光转化', desc: '【专属被动】所有攻击附加 20% 自身最大生命重伤，冷却 -1！', passive: { hpToDmgPct: 0.2, cdReduce: 1 } },
    ],
  },
  {
    id: 'art_sig_wuwang', slot: 'weapon', name: '无妄断空魔刃', signatureFor: 'wuwang', signatureLabel: '无妄骑士专属核心',
    stats: { atk: 172, hp: 310, crit: 32, dodge: 18 },
    skills: [
      { id: 'as_ww_1', type: 'active', name: '维度坍缩一闪', icon: '🌌', cd: 3, desc: '【专属神技】必爆 410% 完全无视防御与护盾的空间绝斩 + 40% 吸血！', effect: { dmgMult: 4.1, armorPen: 1.0, ignoreShield: true, forceCrit: true, lifesteal: 0.4, sfx: 'abyss' } },
      { id: 'as_ww_2', type: 'passive', name: '断空真伤', desc: '【专属被动】所有攻击无视 100% 防御与护盾，深渊抗性 +45%！', passive: { armorPen: 1.0, ignoreShield: true, abyssResist: 0.45 } },
      { id: 'as_ww_3', type: 'passive', name: '虚空瞬发', desc: '【专属被动】暴伤 +75%，释放技能 55% 清空全冷却！', passive: { critMultBonus: 0.75, cdResetChance: 0.55 } },
    ],
  },
  {
    id: 'art_sig_pope', slot: 'weapon', name: '帝国圣座天秤', signatureFor: 'pope', signatureLabel: '帝国教皇专属核心',
    stats: { atk: 158, hp: 460, def: 38, crit: 24 },
    skills: [
      { id: 'as_pp_1', type: 'active', name: '终末圣座大律令', icon: '⚖️', cd: 3, desc: '【专属神技】全体 340% 无视防盾黄金审判 + 100% 眩晕 + 获 45% 圣座护盾！', effect: { dmgMult: 3.4, aoe: true, armorPen: 1.0, ignoreShield: true, stunChance: 1.0, selfShieldPct: 0.45, sfx: 'magic' } },
      { id: 'as_pp_2', type: 'passive', name: '帝国神权', desc: '【专属被动】全伤害 +45%，全技能冷却 -1，无视 85% 防御！', passive: { allDmgBonus: 0.45, cdReduce: 1, armorPen: 0.85 } },
      { id: 'as_pp_3', type: 'passive', name: '不朽教冠', desc: '【专属被动】每回合回 15% 血与 22% 护盾 + 致命伤圣座重生！', passive: { turnRegenPct: 0.15, turnShieldPct: 0.22, cheatDeath: true } },
    ],
  },
  // 👑 v28.0 传说神器背包（基础 24 格超大容量 + 百搭套装 +1 + 3 特技！）
  {
    id: 'art_voidpack', slot: 'backpack', name: '虚空纳戒囊',
    stats: { hp: 380, def: 32, dodge: 10 },
    skills: [
      { id: 'as_vp_1', type: 'passive', name: '次元空间壁', desc: '【神器被动】背包容量扩展至 24 格，每回合自动获 16% 护盾。', passive: { turnShieldPct: 0.16 } },
      { id: 'as_vp_2', type: 'active', name: '虚空补给展开', icon: '✨', cd: 3, desc: '【神器神技】立即回复 32% 生命 + 获 30% 护盾 + 全技能冷却 -1！', effect: { healPct: 0.32, selfShieldPct: 0.3, reduceCd: 1, sfx: 'heal' } },
      { id: 'as_vp_3', type: 'passive', name: '星穹行商契约', desc: '【神器被动】战斗金币收益 +40%，全伤害 +22%。', passive: { goldBonus: 0.4, allDmgBonus: 0.22 } },
    ],
  },
];

// 🌟 v28.0 6 大神话神器饰品（占用 6 格饰品位，不可重复，高阶 Boss / 珠宝工坊概率产出！）
window.Hakimi.ARTIFACT_ACCESSORIES = [
  { id: 'aacc_starcore', name: '原初星核吊坠', icon: '💠', stats: { hp: 165, atk: 34, crit: 12, skillDmg: 0.22 } },
  { id: 'aacc_eclipse', name: '日蚀王权印戒', icon: '💍', stats: { atk: 42, crit: 16, def: 12, lifesteal: 0.1 } },
  { id: 'aacc_hourglass', name: '虚空吞噬沙漏', icon: '⏳', stats: { hp: 140, atk: 28, dodge: 14, skillDmg: 0.24 } },
  { id: 'aacc_aegis', name: '不灭圣辉徽章', icon: '🛡️', stats: { hp: 220, def: 24, startShield: 160 } },
  { id: 'aacc_chalice', name: '血月猩红圣杯', icon: '🏆', stats: { hp: 150, atk: 32, lifesteal: 0.14, crit: 10 } },
  { id: 'aacc_scales', name: '神圣仲裁天平', icon: '⚖️', stats: { hp: 170, atk: 30, def: 16, crit: 12, dodge: 8 } },
];

// =====================================================================
// 10 大职业「智能掉落倾斜（Smart Loot）」画像表
// 65% 概率优先掉落契合本职业流派的套装/散件/饰品；抽到神器时 55% 优先出本职业核心神器！
// =====================================================================
window.Hakimi.CLASS_LOOT_PROFILES = {
  heavy: {
    label: '重骑士·破甲爆发',
    signatureArtifactId: 'art_sig_heavy',
    preferredSets: ['set_merc', 'set_thornrider', 'set_silvermoon', 'set_lionheart', 'set_bloodmoon', 'set_starlord'],
    preferredStats: ['atk', 'crit', 'hp'],
  },
  magic: {
    label: '魔法骑士·奥术爆发',
    signatureArtifactId: 'art_sig_magic',
    preferredSets: ['set_merc', 'set_thornrider', 'set_silvermoon', 'set_flamecrusade', 'set_skyjudge', 'set_starlord'],
    preferredStats: ['atk', 'skillDmg', 'crit'],
  },
  commander: {
    label: '指挥官·军团攻防',
    signatureArtifactId: 'art_sig_commander',
    preferredSets: ['set_militia', 'set_trench', 'set_royalguard', 'set_lionheart', 'set_frostdragon', 'set_starlord'],
    preferredStats: ['atk', 'hp', 'def'],
  },
  shield: {
    label: '盾卫·铁壁反伤',
    signatureArtifactId: 'art_sig_shield',
    preferredSets: ['set_militia', 'set_hive', 'set_trench', 'set_royalguard', 'set_frostdragon', 'set_immortaltitan'],
    preferredStats: ['hp', 'def', 'startShield'],
  },
  spear: {
    label: '长矛骑士·闪避穿甲',
    signatureArtifactId: 'art_sig_spear',
    preferredSets: ['set_scout', 'set_thornrider', 'set_wraith', 'set_abyssbane', 'set_skyjudge', 'set_voidweaver'],
    preferredStats: ['dodge', 'crit', 'atk'],
  },
  paladin: {
    label: '圣骑士·圣盾自愈',
    signatureArtifactId: 'art_sig_paladin',
    preferredSets: ['set_militia', 'set_trench', 'set_royalguard', 'set_lionheart', 'set_frostdragon', 'set_immortaltitan'],
    preferredStats: ['hp', 'def', 'startShield'],
  },
  alchemist: {
    label: '炼金术士·毒爆续航',
    signatureArtifactId: 'art_sig_alchemist',
    preferredSets: ['set_merc', 'set_hive', 'set_silvermoon', 'set_flamecrusade', 'set_bloodmoon', 'set_voidweaver'],
    preferredStats: ['skillDmg', 'atk', 'lifesteal'],
  },
  priest: {
    label: '牧师·圣愈护盾',
    signatureArtifactId: 'art_sig_priest',
    preferredSets: ['set_militia', 'set_trench', 'set_royalguard', 'set_lionheart', 'set_frostdragon', 'set_immortaltitan'],
    preferredStats: ['hp', 'startShield', 'def', 'skillDmg'],
  },
  wuwang: {
    label: '无妄骑士·虚空真伤',
    signatureArtifactId: 'art_sig_wuwang',
    preferredSets: ['set_scout', 'set_thornrider', 'set_wraith', 'set_abyssbane', 'set_skyjudge', 'set_voidweaver'],
    preferredStats: ['atk', 'crit', 'dodge', 'lifesteal'],
  },
  pope: {
    label: '帝国教皇·圣座审判',
    signatureArtifactId: 'art_sig_pope',
    preferredSets: ['set_militia', 'set_thornrider', 'set_royalguard', 'set_flamecrusade', 'set_skyjudge', 'set_starlord'],
    preferredStats: ['skillDmg', 'atk', 'hp', 'startShield'],
  },
};

// =====================================================================
// 36 款独特「独立装备」（非套装散件，覆盖全部 6 品质 × 5 基础槽，单件强度出众或带奇特词条！）
// =====================================================================
window.Hakimi.UNIQUE_GEAR = [
  // 黑铁独立装 (6)
  { rarity: 'iron', slot: 'weapon', name: '碎岩重铁刃', stats: { atk: 15, crit: 5 }, tag: '独立·高攻散件' },
  { rarity: 'iron', slot: 'helmet', name: '铁匠旧钢盔', stats: { hp: 46, def: 6 }, tag: '独立·厚重散件' },
  { rarity: 'iron', slot: 'armor', name: '破损锁子胸甲', stats: { hp: 62, def: 7 }, tag: '独立·铁甲散件' },
  { rarity: 'iron', slot: 'pants', name: '猎户厚皮护腿', stats: { hp: 42, dodge: 5, atk: 5 }, tag: '独立·轻盈散件' },
  { rarity: 'iron', slot: 'boots', name: '行军铁钉战靴', stats: { hp: 36, crit: 5, dodge: 4 }, tag: '独立·行军散件' },
  { rarity: 'iron', slot: 'weapon', name: '双刃短战斧', stats: { atk: 14, crit: 8 }, tag: '独立·暴击散件' },

  // 青铜独立装 (6)
  { rarity: 'bronze', slot: 'weapon', name: '古铜破甲长戟', stats: { atk: 24, crit: 8 }, tag: '独立·破甲散件', skills: [{ id: 'uq_b_1', type: 'passive', name: '破甲刃口', desc: '【独立特技】攻击额外无视 18% 防御。', passive: { armorPen: 0.18 } }] },
  { rarity: 'bronze', slot: 'helmet', name: '角斗铜面甲', stats: { hp: 78, def: 9, crit: 4 }, tag: '独立·斗士散件' },
  { rarity: 'bronze', slot: 'armor', name: '蜥蜴皮铜鳞甲', stats: { hp: 102, def: 11, dodge: 4 }, tag: '独立·鳞甲散件' },
  { rarity: 'bronze', slot: 'pants', name: '铜环骑士马裤', stats: { hp: 72, atk: 10, def: 6 }, tag: '独立·骑战散件' },
  { rarity: 'bronze', slot: 'boots', name: '疾行风羽铜靴', stats: { hp: 58, dodge: 9, crit: 5 }, tag: '独立·疾风散件' },
  { rarity: 'bronze', slot: 'weapon', name: '嗜血铜齿刀', stats: { atk: 22, hp: 30 }, tag: '独立·吸血散件', skills: [{ id: 'uq_b_2', type: 'passive', name: '铜齿饮血', desc: '【独立特技】全攻击附带 8% 吸血。', passive: { lifesteal: 0.08 } }] },

  // 白银独立装 (6)
  { rarity: 'silver', slot: 'weapon', name: '银狐细刺剑', stats: { atk: 38, crit: 15, dodge: 6 }, tag: '独立·高爆刺剑', skills: [{ id: 'uq_s_1', type: 'passive', name: '弱点刺击', desc: '【独立特技】暴击伤害 +28%。', passive: { critMultBonus: 0.28 } }] },
  { rarity: 'silver', slot: 'helmet', name: '银翼护面盔', stats: { hp: 130, def: 15 }, tag: '独立·圣银散件', skills: [{ id: 'uq_s_2', type: 'passive', name: '圣银庇护', desc: '【独立特技】每回合自动回 5% 生命。', passive: { turnRegenPct: 0.05 } }] },
  { rarity: 'silver', slot: 'armor', name: '镜面反光银铠', stats: { hp: 165, def: 19 }, tag: '独立·反伤银甲', skills: [{ id: 'uq_s_3', type: 'passive', name: '银镜折射', desc: '【独立特技】常驻反弹 30% 所受伤害。', passive: { permanentThorns: 0.3 } }] },
  { rarity: 'silver', slot: 'pants', name: '秘银流光腿甲', stats: { hp: 115, atk: 16, dodge: 8 }, tag: '独立·秘银散件' },
  { rarity: 'silver', slot: 'boots', name: '月影踏风银靴', stats: { hp: 96, dodge: 13, crit: 8 }, tag: '独立·闪避散件', skills: [{ id: 'uq_s_4', type: 'passive', name: '月影反刺', desc: '【独立特技】闪避成功反击 75% 伤害。', passive: { dodgeCounter: 0.75 } }] },
  { rarity: 'silver', slot: 'weapon', name: '驱魔白银战锤', stats: { atk: 42, hp: 55, def: 6 }, tag: '独立·驱魔散件' },

  // 黄金独立装 (6，黄金及以上必带 1 强技！)
  { rarity: 'gold', slot: 'weapon', name: '烈阳鎏金斧', stats: { atk: 64, crit: 16, hp: 70 }, tag: '独立·黄金名器', skills: [{ id: 'uq_g_1', type: 'active', name: '烈阳裂地斩', icon: '🪓', cd: 3, desc: '【独立主动】全体 205% 烈焰重劈 + 3 回合灼烧！', effect: { dmgMult: 2.05, aoe: true, dot: { type: 'burn', turns: 3, mult: 0.5 }, vfx: 'heavy_cleave', sfx: 'heavyHit' } }] },
  { rarity: 'gold', slot: 'helmet', name: '狮鹫金羽盔', stats: { hp: 210, def: 24, atk: 20 }, tag: '独立·统帅金盔', skills: [{ id: 'uq_g_2', type: 'passive', name: '狮鹫威压', desc: '【独立被动】每回合自动获 14% 护盾，全伤 +12%。', passive: { turnShieldPct: 0.14, allDmgBonus: 0.12 } }] },
  { rarity: 'gold', slot: 'armor', name: '龙骨镀金板甲', stats: { hp: 280, def: 30 }, tag: '独立·重装金甲', skills: [{ id: 'uq_g_3', type: 'passive', name: '龙骨压迫', desc: '【独立被动】攻击附加 9% 最大生命重伤！', passive: { hpToDmgPct: 0.09 } }] },
  { rarity: 'gold', slot: 'pants', name: '狂战金护腿', stats: { hp: 185, atk: 28, crit: 12 }, tag: '独立·狂战腿甲', skills: [{ id: 'uq_g_4', type: 'passive', name: '血战狂气', desc: '【独立被动】全伤 14% 吸血，暴伤 +30%。', passive: { lifesteal: 0.14, critMultBonus: 0.3 } }] },
  { rarity: 'gold', slot: 'boots', name: '黄金雷翼战靴', stats: { hp: 155, atk: 24, dodge: 14, crit: 10 }, tag: '独立·雷翼金靴', skills: [{ id: 'uq_g_5', type: 'active', name: '雷霆瞬步突', icon: '⚡', cd: 3, desc: '【独立主动】235% 必爆穿刺突击 + 2 回合高闪避！', effect: { dmgMult: 2.35, forceCrit: true, buff: { type: 'evade', turns: 2 }, vfx: 'spear_flurry', sfx: 'pierce' } }] },
  { rarity: 'gold', slot: 'weapon', name: '圣女祝福剑', stats: { atk: 58, hp: 110, def: 12 }, tag: '独立·圣光名剑', skills: [{ id: 'uq_g_6', type: 'active', name: '圣耀天光柱', icon: '☀️', cd: 3, desc: '【独立主动】220% 神圣光柱打击 + 回血 24%！', effect: { dmgMult: 2.2, healPct: 0.24, armorPen: 0.4, vfx: 'holy_smite', sfx: 'heal' } }] },

  // 钻石独立装 (6)
  { rarity: 'diamond', slot: 'weapon', name: '冰霜晶钻剑', stats: { atk: 96, crit: 20, hp: 120 }, tag: '独立·极寒名剑', skills: [{ id: 'uq_d_1', type: 'active', name: '凛冬晶爆破', icon: '❄️', cd: 3, desc: '【独立主动】全体 230% 冰霜重创 + 85% 冻结！', effect: { dmgMult: 2.3, aoe: true, armorPen: 0.45, stunChance: 0.85, stunType: 'freeze', vfx: 'frost_nova', sfx: 'magic' } }] },
  { rarity: 'diamond', slot: 'helmet', name: '蓝钻统御盔', stats: { hp: 315, def: 34, atk: 34 }, tag: '独立·统御钻盔', skills: [{ id: 'uq_d_2', type: 'passive', name: '深海定力', desc: '【独立被动】全技能冷却 -1 回合！', passive: { cdReduce: 1 } }] },
  { rarity: 'diamond', slot: 'armor', name: '钻石壁垒铠', stats: { hp: 410, def: 44 }, tag: '独立·绝壁钻铠', skills: [{ id: 'uq_d_3', type: 'passive', name: '钻壁反震', desc: '【独立被动】每回合获 20% 护盾 + 常驻 50% 反伤！', passive: { turnShieldPct: 0.2, permanentThorns: 0.5 } }] },
  { rarity: 'diamond', slot: 'pants', name: '苍雷钻腿甲', stats: { hp: 270, atk: 44, crit: 18 }, tag: '独立·裂空腿甲', skills: [{ id: 'uq_d_4', type: 'passive', name: '苍雷贯甲', desc: '【独立被动】全攻击无视 50% 防御，全伤 +18%。', passive: { armorPen: 0.5, allDmgBonus: 0.18 } }] },
  { rarity: 'diamond', slot: 'boots', name: '魅影晶钻长靴', stats: { hp: 240, atk: 38, dodge: 20, crit: 16 }, tag: '独立·魅影钻靴', skills: [{ id: 'uq_d_5', type: 'passive', name: '魅影反杀', desc: '【独立被动】闪避反击 125% 必爆伤害 + 15% 吸血！', passive: { dodgeCounter: 1.25, lifesteal: 0.15 } }] },
  { rarity: 'diamond', slot: 'weapon', name: '血狱红钻镰刀', stats: { atk: 102, crit: 22 }, tag: '独立·嗜血魔镰', skills: [{ id: 'uq_d_6', type: 'active', name: '血狱收割风暴', icon: '🩸', cd: 3, desc: '【独立主动】全体 225% 伤 + 50% 吸血 + 重流血！', effect: { dmgMult: 2.25, aoe: true, lifesteal: 0.5, dot: { type: 'bleed', turns: 3, mult: 0.6 }, vfx: 'whirlwind', sfx: 'blood' } }] },

  // 星辰独立装 (6)
  { rarity: 'star', slot: 'weapon', name: '银河断界刃', stats: { atk: 148, crit: 28, hp: 200 }, tag: '独立·星辰绝刃', skills: [{ id: 'uq_st_1', type: 'active', name: '银河一刀断', icon: '🌌', cd: 3, desc: '【独立主动】必爆 355% 无视防盾重斩 + 全体余波！', effect: { dmgMult: 3.55, armorPen: 1.0, ignoreShield: true, forceCrit: true, vfx: 'heavy_cleave', sfx: 'heavyHit' } }] },
  { rarity: 'star', slot: 'helmet', name: '星界先知盔', stats: { hp: 460, def: 48, atk: 58, crit: 18 }, tag: '独立·星界王盔', skills: [{ id: 'uq_st_2', type: 'passive', name: '先知预言', desc: '【独立被动】致命伤复活 + 释放技能 40% 清冷却！', passive: { cheatDeath: true, cdResetChance: 0.4 } }] },
  { rarity: 'star', slot: 'armor', name: '引力星辰铠', stats: { hp: 590, def: 60, atk: 44 }, tag: '独立·引力星铠', skills: [{ id: 'uq_st_3', type: 'passive', name: '引力坍缩', desc: '【独立被动】攻击附加 16% 生命重伤 + 每回合 24% 护盾！', passive: { hpToDmgPct: 0.16, turnShieldPct: 0.24 } }] },
  { rarity: 'star', slot: 'pants', name: '彗星疾驰腿', stats: { hp: 390, atk: 68, crit: 24, dodge: 18 }, tag: '独立·彗星腿甲', skills: [{ id: 'uq_st_4', type: 'passive', name: '彗星连击', desc: '【独立被动】全技能冷却 -1，暴伤 +60%！', passive: { cdReduce: 1, critMultBonus: 0.6 } }] },
  { rarity: 'star', slot: 'boots', name: '超新星战靴', stats: { hp: 360, atk: 64, dodge: 24, crit: 22 }, tag: '独立·超新星靴', skills: [{ id: 'uq_st_5', type: 'active', name: '超新星陨灭', icon: '☄️', cd: 3, desc: '【独立主动】5 段星陨轰击全体共 310% 无视 65% 防御！', effect: { dmgMult: 3.1, hits: 5, aoe: true, armorPen: 0.65, vfx: 'meteor_rain', sfx: 'magic' } }] },
  { rarity: 'star', slot: 'weapon', name: '宿命终结星矛', stats: { atk: 156, crit: 32, dodge: 12 }, tag: '独立·宿命星矛', skills: [{ id: 'uq_st_6', type: 'active', name: '宿命七连贯穿', icon: '🔱', cd: 3, desc: '【独立主动】7 连枪芒共 365% 无视 100% 防御！', effect: { dmgMult: 3.65, hits: 7, armorPen: 1.0, forceCrit: true, vfx: 'spear_flurry', sfx: 'pierce' } }] },
];

// =====================================================================
// 40 种独立饰品（佩戴数量无上限 ∞！名称全部严格 ≤ 6 字！）
// =====================================================================
window.Hakimi.ACCESSORY_TEMPLATES = [
  { name: '虫母獠牙坠', icon: '🦷', stat: { atk: 5 }, desc: '攻击' },
  { name: '甲壳幸运符', icon: '🕷️', stat: { hp: 24 }, desc: '生命' },
  { name: '酸液结晶戒', icon: '💍', stat: { crit: 2 }, desc: '暴击' },
  { name: '工蜂琥珀坠', icon: '🟠', stat: { hp: 18, atk: 4 }, desc: '攻血' },
  { name: '螳螂锋刃夹', icon: '🗡️', stat: { atk: 6, crit: 2 }, desc: '锋锐' },
  { name: '虫皇蜜蜡印', icon: '🍯', stat: { hp: 32, def: 2 }, desc: '厚壳' },
  { name: '幽灵灯笼坠', icon: '🏮', stat: { dodge: 2 }, desc: '闪避' },
  { name: '亡灵银十字', icon: '✝️', stat: { def: 3 }, desc: '防御' },
  { name: '魂火耳坠', icon: '🔮', stat: { atk: 6, hp: 16 }, desc: '魂火' },
  { name: '守夜人怀表', icon: '⏱️', stat: { dodge: 2, crit: 2 }, desc: '灵巧' },
  { name: '女妖泪晶坠', icon: '💧', stat: { skillDmg: 0.03 }, desc: '技伤' },
  { name: '冥河摆渡币', icon: '🪙', stat: { hp: 28, dodge: 2 }, desc: '冥币' },
  { name: '深渊魔眼符', icon: '👁️', stat: { atk: 7, crit: 2 }, desc: '魔眼' },
  { name: '虚空碎片章', icon: '💠', stat: { hp: 28, def: 3 }, desc: '虚空' },
  { name: '触须暗纹戒', icon: '🌀', stat: { atk: 5, skillDmg: 0.03 }, desc: '秘术' },
  { name: '裂隙黑曜坠', icon: '🖤', stat: { def: 4, hp: 22 }, desc: '黑曜' },
  { name: '不可名状石', icon: '🪨', stat: { atk: 8, hp: 18 }, desc: '古神' },
  { name: '蚀骨青铜铃', icon: '🔔', stat: { crit: 3, atk: 4 }, desc: '铃音' },
  { name: '血月红宝戒', icon: '♦️', stat: { atk: 6, lifesteal: 0.02 }, desc: '吸血' },
  { name: '恶魔角胸针', icon: '😈', stat: { atk: 8, crit: 2 }, desc: '狂攻' },
  { name: '血族伯爵印', icon: '🦇', stat: { hp: 24, lifesteal: 0.025 }, desc: '血印' },
  { name: '炼狱硫磺符', icon: '🔥', stat: { atk: 7, skillDmg: 0.03 }, desc: '炼狱' },
  { name: '猩红圣杯坠', icon: '🍷', stat: { hp: 30, lifesteal: 0.02 }, desc: '血杯' },
  { name: '魅魔契约带', icon: '🎀', stat: { crit: 3, dodge: 2 }, desc: '魅影' },
  { name: '骑士金狮印', icon: '🦁', stat: { hp: 30, atk: 5 }, desc: '狮心' },
  { name: '星辰沙漏坠', icon: '⌛', stat: { crit: 3, dodge: 2 }, desc: '时沙' },
  { name: '神圣橄榄徽', icon: '🌿', stat: { hp: 35, def: 2 }, desc: '神恩' },
  { name: '霜龙鳞符石', icon: '❄️', stat: { def: 4, startShield: 24 }, desc: '冰盾' },
  { name: '烈阳余烬戒', icon: '☀️', stat: { atk: 7, skillDmg: 0.03 }, desc: '烈阳' },
  { name: '王者圣杯坠', icon: '🏆', stat: { hp: 26, atk: 6, def: 2 }, desc: '王威' },
  { name: '圆桌誓言戒', icon: '🛡️', stat: { def: 4, startShield: 28 }, desc: '誓言' },
  { name: '白鹰羽饰章', icon: '🦅', stat: { dodge: 3, atk: 5 }, desc: '鹰翼' },
  { name: '远征战鼓坠', icon: '🥁', stat: { atk: 7, hp: 20 }, desc: '士气' },
  { name: '圣殿蜡封章', icon: '📜', stat: { def: 3, skillDmg: 0.035 }, desc: '圣谕' },
  { name: '龙血琥珀坠', icon: '🐉', stat: { hp: 36, atk: 6 }, desc: '龙血' },
  { name: '星陨碎耳坠', icon: '🌟', stat: { atk: 8, crit: 3 }, desc: '星陨' },
  { name: '北境狼牙坠', icon: '🐺', stat: { crit: 3, atk: 6 }, desc: '狼牙' },
  { name: '铁十字勋章', icon: '🎖️', stat: { hp: 25, def: 4 }, desc: '勇气' },
  { name: '玫瑰银胸针', icon: '🌹', stat: { lifesteal: 0.025, crit: 2 }, desc: '玫瑰' },
  { name: '破晓晨星徽', icon: '✨', stat: { hp: 28, atk: 6, crit: 2 }, desc: '破晓' },
];

// =====================================================================
// 装备 & 饰品随机爆率生成器（支持 6 品质梯度概率 + 极小概率突变神器！）
// =====================================================================
window.Hakimi.Loot = (function () {
  const { RARITIES, EQUIP_SLOTS, EQUIP_SETS, EQUIP_SKILLS, ARTIFACTS, UNIQUE_GEAR, ACCESSORY_TEMPLATES } = window.Hakimi;

  let uidCounter = Date.now();
  function nextUid() {
    uidCounter++;
    return 'eq_' + uidCounter.toString(36);
  }

  // v25.0 严格循序渐进的章节品质阶梯（杜绝第1章爆星辰/神器、第5章还掉黑铁青铜！）
  function rollRarity(chapterIdx, isBoss) {
    const ch = Math.max(0, Math.min(5, chapterIdx || 0));
    // 神器突变仅从第2章 Boss / 第3章起解锁，逐章递升，绝不在初始阶段破坏体验！
    const artChance = ch === 0 ? 0
      : ch === 1 ? (isBoss ? 0.025 : 0)
      : ch === 2 ? (isBoss ? 0.05 : 0.012)
      : ch === 3 ? (isBoss ? 0.08 : 0.02)
      : (isBoss ? 0.13 : 0.032);
    if (artChance > 0 && Math.random() < artChance) return 'artifact';

    const tables = [
      { iron: 62, bronze: 35, silver: 3, gold: 0, diamond: 0, star: 0 },   // Ch.1：黑铁/青铜起步
      { iron: 8,  bronze: 46, silver: 38, gold: 8, diamond: 0, star: 0 },  // Ch.2：青铜/白银为主
      { iron: 0,  bronze: 10, silver: 44, gold: 38, diamond: 8, star: 0 }, // Ch.3：白银/黄金为主（淘汰黑铁）
      { iron: 0,  bronze: 0,  silver: 12, gold: 46, diamond: 34, star: 8 },// Ch.4：黄金/钻石为主（淘汰铁铜）
      { iron: 0,  bronze: 0,  silver: 0,  gold: 20, diamond: 52, star: 28 },// Ch.5：钻石/星辰为主（淘汰低阶）
      { iron: 0,  bronze: 0,  silver: 0,  gold: 10, diamond: 45, star: 45 },// Ch.6：原初星庭顶级掉率
    ];
    const w = Object.assign({}, tables[ch]);
    if (isBoss) {
      w.iron *= 0.25;
      w.bronze *= 0.45;
      if (ch >= 1) w.silver *= (ch === 1 ? 1.35 : 0.6);
      if (ch >= 1) w.gold *= (ch <= 2 ? 1.8 : 1.15);
      if (ch >= 2) w.diamond *= 1.65;
      if (ch >= 3) w.star *= 1.8;
    }
    const total = Object.values(w).reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (const [k, val] of Object.entries(w)) {
      if (val <= 0) continue;
      r -= val;
      if (r <= 0) return k;
    }
    return ch <= 1 ? 'bronze' : ch === 2 ? 'silver' : ch === 3 ? 'gold' : 'diamond';
  }

  // 防连续重复掉落记忆池（避免同部位/同名装备接连爆出）
  const recentDropNames = [];
  const recentDropSlots = [];
  function rememberDrop(item) {
    if (!item) return item;
    if (item.name) {
      recentDropNames.push(item.name);
      if (recentDropNames.length > 6) recentDropNames.shift();
    }
    if (item.slot) {
      recentDropSlots.push(item.slot);
      if (recentDropSlots.length > 2) recentDropSlots.shift();
    }
    return item;
  }

  function getClassLootProfile(runState) {
    const profiles = window.Hakimi.CLASS_LOOT_PROFILES || {};
    const cid = runState && runState.classId;
    return (cid && profiles[cid]) || null;
  }

  function pickSmartArtifactTpl(runState, ownedNames) {
    const prof = getClassLootProfile(runState);
    // 55% 概率优先爆出本职业专属核心神器（若尚未拥有）！
    if (prof && prof.signatureArtifactId) {
      const sig = ARTIFACTS.find((a) => a.id === prof.signatureArtifactId);
      if (sig && (!ownedNames || !ownedNames.has(sig.name)) && Math.random() < 0.55) {
        return sig;
      }
    }
    // 过滤其他职业专属核心神器，只保留通用 15 神器 + 本职业核心神器，保证不乱掉别家专属！
    const cid = runState && runState.classId;
    const pool = ARTIFACTS.filter((a) => !a.signatureFor || a.signatureFor === cid);
    const unowned = ownedNames ? pool.filter((a) => !ownedNames.has(a.name)) : pool;
    const list = unowned.length > 0 ? unowned : pool;
    return list[Math.floor(Math.random() * list.length)];
  }

  function buildArtifactItem(tpl) {
    // v26.0 B档硬核收敛：25件神话神器面板 -25%、主动大招倍率收敛至 2.1~2.55，保留梦幻地位但告别一刀秒杀！
    const tunedStats = {};
    Object.entries(tpl.stats || {}).forEach(([k, v]) => {
      tunedStats[k] = (k === 'crit' || k === 'dodge') ? Math.max(4, Math.round(v * 0.8)) : Math.max(10, Math.round(v * 0.75));
    });
    const tunedSkills = (tpl.skills || []).map((s) => {
      const copy = Object.assign({}, s);
      if (copy.effect) {
        copy.effect = Object.assign({}, copy.effect);
        if (copy.effect.dmgMult && copy.effect.dmgMult > 2.2) {
          copy.effect.dmgMult = Number(Math.max(2.05, Math.min(2.55, copy.effect.dmgMult * 0.68)).toFixed(2));
        }
      }
      return copy;
    });
    return {
      uid: nextUid(),
      kind: 'gear',
      rarity: 'artifact',
      isArtifact: true,
      slot: tpl.slot,
      setId: '__wildcard__', // 万能百搭任意套装 +1！
      setName: tpl.signatureLabel ? `👑 ${tpl.signatureLabel} · 百搭+1` : '神话突变 · 百搭套装+1',
      signatureFor: tpl.signatureFor || null,
      smartMatch: !!tpl.signatureFor,
      name: tpl.name,
      stats: tunedStats,
      skills: tunedSkills,
      sell: RARITIES.artifact.sell,
      enhance: 0,
    };
  }

  // 收集当前已穿戴、背包及附加列表中已拥有的神话神器名（全渠道防重底座）
  function collectOwnedArtifactNames(runState, extraList) {
    const owned = new Set();
    if (runState) {
      Object.values(runState.equipped || {}).forEach((it) => { if (it && it.isArtifact) owned.add(it.name); });
      (runState.bag || []).forEach((it) => { if (it && it.isArtifact) owned.add(it.name); });
    }
    (extraList || []).forEach((it) => { if (it && it.isArtifact) owned.add(it.name); });
    return owned;
  }

  // 🌟 神器防重：若同局或背包/身上已有同名神话神器，自动替换为未拥有的本职/通用神器（全拥有则转为星辰套装件）
  function dedupeArtifact(item, ownedNames, chapterIdx, runState) {
    if (!item || !item.isArtifact) return item;
    if (!ownedNames || !ownedNames.has(item.name)) {
      if (ownedNames) ownedNames.add(item.name);
      return item;
    }
    const cid = runState && runState.classId;
    const eligible = ARTIFACTS.filter((a) => !ownedNames.has(a.name) && (!a.signatureFor || !cid || a.signatureFor === cid));
    if (eligible.length > 0) {
      const prof = getClassLootProfile(runState);
      const sig = prof && eligible.find((a) => a.id === prof.signatureArtifactId);
      const picked = sig || eligible[Math.floor(Math.random() * eligible.length)];
      ownedNames.add(picked.name);
      return buildArtifactItem(picked);
    }
    return buildSetPiece('star', null, null, chapterIdx);
  }

  function rollBaseItem(chapterIdx, isBoss, runState) {
    const rarityId = rollRarity(chapterIdx, isBoss);
    const prof = getClassLootProfile(runState);

    // 🌟 神器突变（智能优先本职业专属核心神器 + 全渠道防重！）
    if (rarityId === 'artifact') {
      const owned = runState ? collectOwnedArtifactNames(runState) : null;
      const tpl = pickSmartArtifactTpl(runState, owned);
      const art = buildArtifactItem(tpl);
      return runState ? dedupeArtifact(art, owned, chapterIdx, runState) : art;
    }

    // 38% 概率爆出「独特独立散件装备」（单件强力特技），62% 概率爆出「18大同系列同品质套装」！
    const uniquePool = (UNIQUE_GEAR || []).filter((u) => u.rarity === rarityId);
    if (uniquePool.length > 0 && Math.random() < 0.38) {
      const freshUnique = uniquePool.filter((u) => !recentDropNames.includes(u.name));
      const uPool = freshUnique.length > 0 ? freshUnique : uniquePool;
      let tpl = null;
      let matched = false;
      // 🎯 智能掉落：65% 概率优先挑选带本职业核心词条的独立名器
      if (prof && prof.preferredStats && Math.random() < 0.65) {
        const prefList = uPool.filter((u) => Object.keys(u.stats || {}).some((k) => prof.preferredStats.includes(k)));
        if (prefList.length > 0) {
          tpl = prefList[Math.floor(Math.random() * prefList.length)];
          matched = true;
        }
      }
      if (!tpl) tpl = uPool[Math.floor(Math.random() * uPool.length)];
      // v29.2 位面秘商悬赏降爆率：若该装备已被玩家揭榜追寻，65% 概率重随为其他同品装备
      const activeBounties = (runState && Array.isArray(runState.merchantBounties))
        ? runState.merchantBounties.filter((b) => b && b.accepted && !b.completed)
        : [];
      if (tpl && activeBounties.some((b) => b.targetName === tpl.name) && Math.random() < 0.65) {
        const others = uPool.filter((u) => u.name !== tpl.name);
        if (others.length > 0) tpl = others[Math.floor(Math.random() * others.length)];
      }
      const rObj = RARITIES[rarityId];
      const chScale = 1 + chapterIdx * 0.22;
      const scaledStats = {};
      Object.entries(tpl.stats).forEach(([k, v]) => {
        scaledStats[k] = k === 'crit' || k === 'dodge' ? v : Math.round(v * chScale);
      });
      return rememberDrop({
        uid: nextUid(),
        kind: 'gear',
        rarity: rarityId,
        isArtifact: false,
        isUnique: true,
        smartMatch: matched,
        slot: tpl.slot,
        setId: null,
        setName: (matched ? '🎯 契合 · ' : '') + (tpl.tag || '独立散件名器'),
        name: tpl.name,
        stats: scaledStats,
        skills: (tpl.skills || []).map((s) => Object.assign({}, s)),
        sell: Math.round(rObj.sell * 1.25 * (1 + chapterIdx * 0.2)),
      });
    }

    // 🎯 智能套装掉落：65% 概率优先命中本职业流派偏好套装，且自动避开刚掉过的同部位！
    const matchingSets = EQUIP_SETS.filter((s) => s.rarity === rarityId);
    let chosenSet = null;
    let smartSetHit = false;
    if (prof && prof.preferredSets && Math.random() < 0.65) {
      const prefSets = matchingSets.filter((s) => prof.preferredSets.includes(s.id));
      if (prefSets.length > 0) {
        chosenSet = prefSets[Math.floor(Math.random() * prefSets.length)];
        smartSetHit = true;
      }
    }
    if (!chosenSet) chosenSet = matchingSets[Math.floor(Math.random() * matchingSets.length)];
    const freshSlots = EQUIP_SLOTS.filter((s) => !recentDropSlots.includes(s.id));
    const slotPool = freshSlots.length > 0 ? freshSlots : EQUIP_SLOTS;
    const slotObj = slotPool[Math.floor(Math.random() * slotPool.length)];
    const piece = buildSetPiece(rarityId, chosenSet.id, slotObj.id, chapterIdx);
    if (smartSetHit) piece.smartMatch = true;
    return rememberDrop(piece);
  }

  function getBackpackSlots(bpItem) {
    const capMap = window.Hakimi.BACKPACK_CAPACITY || { none: 4, iron: 6, bronze: 8, silver: 10, gold: 12, diamond: 15, star: 18, artifact: 24 };
    if (!bpItem) return capMap.none || 4;
    const base = capMap[bpItem.rarity] || 6;
    const enhBonus = Math.floor((bpItem.enhance || 0) / 2);
    return base + enhBonus;
  }

  function getBagCapacity(runState) {
    const bp = runState && runState.equipped && runState.equipped.backpack;
    let cap = getBackpackSlots(bp);
    try {
      if (typeof localStorage !== 'undefined') {
        const rawCodex = JSON.parse(localStorage.getItem('hakimi_knight_v2_codex') || '{}') || {};
        if (rawCodex.superArtifact && rawCodex.superArtifact.id === 'sup_backpack' && rawCodex.superArtifact.equipped !== false) {
          cap += 40;
        }
      }
    } catch {}
    return cap;
  }

  function createStarterBackpack() {
    return {
      uid: nextUid(),
      kind: 'gear',
      rarity: 'iron',
      isArtifact: false,
      slot: 'backpack',
      subtype: '行囊',
      setId: null,
      setName: '骑士制式行军袋（6格）',
      name: '制式行军袋',
      stats: { hp: 18, def: 2 },
      skills: [],
      sell: 12,
      enhance: 0,
    };
  }

  function rollArtifactAccessory(runState) {
    const pool = window.Hakimi.ARTIFACT_ACCESSORIES || [];
    const owned = new Set();
    if (runState) {
      (runState.accessories || []).forEach((a) => { if (a && a.isArtifact) owned.add(a.name); });
      (runState.bag || []).forEach((b) => { if (b && b.kind === 'accessory' && b.isArtifact) owned.add(b.name); });
    }
    const fresh = pool.filter((a) => !owned.has(a.name));
    if (fresh.length === 0) return null;
    const tpl = fresh[Math.floor(Math.random() * fresh.length)];
    return {
      uid: nextUid(),
      kind: 'accessory',
      rarity: 'artifact',
      isArtifact: true,
      icon: tpl.icon,
      name: tpl.name,
      smartMatch: true,
      stats: Object.assign({}, tpl.stats),
      sell: 420,
    };
  }

  function rollAccessory(chapterIdx, isBoss, runState) {
    const rarityId = rollRarity(chapterIdx, isBoss);
    const extraArtChance = chapterIdx >= 2 ? (isBoss ? 0.14 : 0.04) : (chapterIdx === 1 && isBoss ? 0.05 : 0);
    if (rarityId === 'artifact' || Math.random() < extraArtChance) {
      const artAcc = rollArtifactAccessory(runState);
      if (artAcc) return artAcc;
    }
    const actualR = rarityId === 'artifact' ? 'star' : rarityId;
    const rObj = RARITIES[actualR];
    const prof = getClassLootProfile(runState);
    let tpl = null;
    let smartHit = false;
    if (prof && prof.preferredStats && Math.random() < 0.65) {
      const prefAccs = ACCESSORY_TEMPLATES.filter((a) => Object.keys(a.stat || {}).some((k) => prof.preferredStats.includes(k)));
      if (prefAccs.length > 0) {
        tpl = prefAccs[Math.floor(Math.random() * prefAccs.length)];
        smartHit = true;
      }
    }
    if (!tpl) tpl = ACCESSORY_TEMPLATES[Math.floor(Math.random() * ACCESSORY_TEMPLATES.length)];
    const mult = 0.52 + rObj.rank * 0.34 + chapterIdx * 0.14;

    const stats = {};
    Object.entries(tpl.stat).forEach(([k, v]) => {
      if (k === 'lifesteal' || k === 'skillDmg') {
        stats[k] = Number((v * (0.8 + rObj.rank * 0.35)).toFixed(3));
      } else {
        stats[k] = Math.max(1, Math.round(v * mult));
      }
    });

    return {
      uid: nextUid(),
      kind: 'accessory',
      rarity: actualR,
      isArtifact: false,
      icon: tpl.icon,
      name: tpl.name.slice(0, 6),
      smartMatch: smartHit,
      stats,
      sell: Math.round((rObj.sell || 20) * (1 + chapterIdx * 0.18)),
    };
  }

  // 击败一只敌人结算掉落（少而精策略 + 职业智能掉落倾斜：普通怪 55% 出装，Boss 必出 2 件高品！）
  function rollDropsForEnemy(chapterIdx, isBoss, dropBuff, runState) {
    const drops = [];
    if (isBoss) {
      drops.push(rollBaseItem(chapterIdx, true, runState));
      drops.push(rollBaseItem(chapterIdx, true, runState));
    } else if (Math.random() < 0.55) {
      drops.push(rollBaseItem(chapterIdx, false, runState));
    }
    if (dropBuff && dropBuff.extraGoldItem) {
      drops.push(rollGuaranteedHighItem(chapterIdx, 4, dropBuff.artMult || 3, runState));
    }
    const accChance = isBoss ? 0.55 : 0.2;
    if (Math.random() < accChance) {
      drops.push(rollAccessory(chapterIdx, isBoss, runState));
    }
    return drops;
  }

  // 保底高品质掉落（用于暗黑奇遇：堕落血祭坛 / 诅咒宝箱 / 深渊低语者等；支持智能掉落 + 全渠道神器防重！）
  function rollGuaranteedHighItem(chapterIdx, minRank, artMult, runState) {
    const artChance = (0.04 + chapterIdx * 0.015) * (artMult || 1);
    if (Math.random() < artChance) {
      const owned = runState ? collectOwnedArtifactNames(runState) : null;
      const tpl = pickSmartArtifactTpl(runState, owned);
      const art = buildArtifactItem(tpl);
      return runState ? dedupeArtifact(art, owned, chapterIdx, runState) : art;
    }
    const order = ['iron', 'bronze', 'silver', 'gold', 'diamond', 'star'];
    const pool = order.slice(Math.max(0, (minRank || 3) - 1));
    const rarityId = pool[Math.min(pool.length - 1, Math.floor(Math.random() * Math.min(pool.length, 2)))];
    const prof = getClassLootProfile(runState);
    if (prof && prof.preferredSets && Math.random() < 0.7) {
      const prefSets = EQUIP_SETS.filter((s) => s.rarity === rarityId && prof.preferredSets.includes(s.id));
      if (prefSets.length > 0) {
        const chosen = prefSets[Math.floor(Math.random() * prefSets.length)];
        const piece = buildSetPiece(rarityId, chosen.id, null, chapterIdx);
        piece.smartMatch = true;
        return piece;
      }
    }
    return buildSetPiece(rarityId, null, null, chapterIdx);
  }

  // 构建指定品质/套装/部位的套装装备（同时供定向重铸与保底掉落使用）
  function buildSetPiece(rarityId, forcedSetId, forcedSlotId, chapterIdx) {
    const matchingSets = EQUIP_SETS.filter((s) => s.rarity === rarityId);
    const chosenSet = (forcedSetId && EQUIP_SETS.find((s) => s.id === forcedSetId))
      || matchingSets[Math.floor(Math.random() * matchingSets.length)]
      || EQUIP_SETS[0];
    const slotObj = (forcedSlotId && EQUIP_SLOTS.find((s) => s.id === forcedSlotId))
      || EQUIP_SLOTS[Math.floor(Math.random() * EQUIP_SLOTS.length)];
    const rObj = RARITIES[chosenSet.rarity] || RARITIES.iron;
    const chScale = 1 + (chapterIdx || 0) * 0.28;
    const m = rObj.mult * chScale;

    const SET_SHORT = {
      set_militia: '边陲', set_merc: '锈铁', set_scout: '荒野',
      set_hive: '虫巢', set_trench: '古铜', set_thornrider: '荆棘',
      set_wraith: '幽魂', set_silvermoon: '银月', set_royalguard: '禁卫',
      set_lionheart: '狮心', set_abyssbane: '深渊', set_flamecrusade: '烈焰',
      set_bloodmoon: '血月', set_frostdragon: '霜龙', set_skyjudge: '苍穹',
      set_starlord: '星陨', set_voidweaver: '虚空', set_immortaltitan: '泰坦',
    };
    const SUBTYPES = {
      weapon: ['巨剑', '细剑', '链枷', '战锤', '长戟', '骑枪', '战镰', '刺剑', '战斧', '权杖'],
      helmet: ['桶盔', '尖盔', '面甲', '覆面盔', '双角盔', '圣翼盔', '冠冕'],
      armor: ['重板甲', '锁子袍', '龙鳞铠', '战袍', '胸甲', '圣纹铠'],
      pants: ['腿铠', '马裤', '胫甲', '战裙', '护膝', '战裤'],
      boots: ['马靴', '羽靴', '长靴', '重靴', '舞靴', '战靴'],
      backpack: ['行囊', '皮囊', '背匣', '魔袋', '战囊', '纳袋'],
    };
    const MODS = {
      iron: ['旧', '铁', '锈', '残'],
      bronze: ['铜', '战', '蚀', '厚'],
      silver: ['银', '霜', '圣', '夜'],
      gold: ['金', '辉', '王', '烈'],
      diamond: ['晶', '寒', '红', '天'],
      star: ['星', '界', '神', '绝'],
    };
    const subList = SUBTYPES[slotObj.id] || [slotObj.name];
    const subKind = subList[Math.floor(Math.random() * subList.length)];
    const shortPrefix = SET_SHORT[chosenSet.id] || chosenSet.name.slice(0, 2);
    const modPool = (MODS[rObj.id] || ['古']).filter((ch) => !shortPrefix.includes(ch) && !subKind.includes(ch));
    const mod = modPool.length > 0 ? modPool[Math.floor(Math.random() * modPool.length)] : '';
    const candidate = (shortPrefix.length + mod.length + subKind.length <= 6) ? `${shortPrefix}${mod}${subKind}` : `${shortPrefix}${subKind}`;
    const shortName = candidate.slice(0, 6);

    const stats = {};
    if (slotObj.id === 'weapon') {
      stats.atk = Math.round((9 + Math.random() * 3) * m);
      stats.crit = Math.round(2 + rObj.rank * 1.4);
    } else if (slotObj.id === 'helmet') {
      stats.hp = Math.round((30 + Math.random() * 8) * m);
      stats.def = Math.round((2.8 + Math.random() * 1) * m);
    } else if (slotObj.id === 'armor') {
      stats.hp = Math.round((45 + Math.random() * 10) * m);
      stats.def = Math.round((4.3 + Math.random() * 1.2) * m);
    } else if (slotObj.id === 'pants') {
      stats.hp = Math.round((32 + Math.random() * 8) * m);
      stats.atk = Math.round((3.4 + Math.random() * 1.6) * m);
      stats.def = Math.round((2.2 + Math.random() * 0.8) * m);
    } else if (slotObj.id === 'backpack') {
      stats.hp = Math.round((28 + Math.random() * 8) * m);
      stats.def = Math.round((2.4 + Math.random() * 0.9) * m);
      stats.dodge = Math.round(1 + rObj.rank * 0.8);
    } else {
      stats.hp = Math.round((24 + Math.random() * 6) * m);
      stats.dodge = Math.round(1.5 + rObj.rank * 1.3);
      stats.crit = Math.round(1 + rObj.rank * 1.1);
    }

    const skills = [];
    if (EQUIP_SKILLS[rObj.id]) {
      const pool = EQUIP_SKILLS[rObj.id];
      skills.push(Object.assign({}, pool[Math.floor(Math.random() * pool.length)]));
    }

    return {
      uid: nextUid(), kind: 'gear', rarity: rObj.id, isArtifact: false,
      slot: slotObj.id, subtype: subKind, setId: chosenSet.id, setName: chosenSet.name,
      name: shortName, stats, skills,
      sell: Math.round(rObj.sell * (1 + (chapterIdx || 0) * 0.2)),
      enhance: 0,
    };
  }

  // ✨ 星魂粉尘分解产出 & +1~+10 强化公式（每级全属性 +12%，100% 成功不碎装！）
  function getDustYield(item) {
    if (!item) return 10;
    const base = (RARITIES[item.rarity] && RARITIES[item.rarity].dust) || 12;
    return base + (item.enhance || 0) * 18;
  }

  function getEffectiveStats(item, overrideEnhance) {
    if (!item || !item.stats) return {};
    const enh = overrideEnhance !== undefined ? overrideEnhance : (item.enhance || 0);
    if (enh <= 0) return Object.assign({}, item.stats);
    const mult = 1 + enh * 0.12;
    const out = {};
    Object.entries(item.stats).forEach(([k, v]) => {
      if (k === 'crit' || k === 'dodge') {
        out[k] = Math.round(v + enh * 0.6);
      } else {
        out[k] = Math.max(v + enh, Math.round(v * mult));
      }
    });
    return out;
  }

  // v25.0 指数递增强化费用（+1~+4亲民，+6~+10显著拉高金币与粉尘消耗，杜绝中期无脑点满+10！）
  function getEnhanceCost(item) {
    const cur = (item && item.enhance) || 0;
    const rank = (item && RARITIES[item.rarity] && RARITIES[item.rarity].rank) || 1;
    const exp = Math.pow(1.42, cur);
    return {
      gold: Math.round((28 + rank * 18) * exp),
      dust: Math.round((14 + rank * 10) * Math.pow(1.36, cur)),
    };
  }

  function enhanceItem(item) {
    if (!item || (item.enhance || 0) >= 10) return false;
    item.enhance = (item.enhance || 0) + 1;
    return true;
  }

  function getReforgeCost(item) {
    const rank = (item && RARITIES[item.rarity] && RARITIES[item.rarity].rank) || 1;
    return { gold: 30 + rank * 18, dust: 20 + rank * 14 };
  }

  function reforgeSetItem(item, targetSlot, chapterIdx) {
    if (!item || !item.setId || item.setId === '__wildcard__') return null;
    const fresh = buildSetPiece(item.rarity, item.setId, targetSlot, chapterIdx);
    fresh.enhance = item.enhance || 0; // 完整继承强化等级，绝不亏待玩家！
    return fresh;
  }

  function calcGearScore(item) {
    if (!item || !item.stats) return 0;
    const s = getEffectiveStats(item);
    const rBonus = (RARITIES[item.rarity]?.rank || 1) * 35;
    return (
      (s.atk || 0) * 5 +
      (s.hp || 0) * 0.6 +
      (s.def || 0) * 6 +
      (s.crit || 0) * 4 +
      (s.dodge || 0) * 4 +
      rBonus +
      (item.isArtifact ? 600 : 0)
    );
  }

  // 👑 职业核心神器保底（4-8 / 5-8 击败大 Boss 时，若本局尚未获得本职业专属核心神器则 100% 保底必掉！）
  function buildClassSignatureArtifactIfMissing(runState, extraDrops) {
    const prof = getClassLootProfile(runState);
    if (!prof || !prof.signatureArtifactId) return null;
    const tpl = ARTIFACTS.find((a) => a.id === prof.signatureArtifactId);
    if (!tpl) return null;
    const owned = collectOwnedArtifactNames(runState, extraDrops);
    if (owned.has(tpl.name)) return null;
    return buildArtifactItem(tpl);
  }

  return {
    rollDropsForEnemy, rollBaseItem, rollAccessory, rollArtifactAccessory, rollGuaranteedHighItem,
    buildArtifactItem, collectOwnedArtifactNames, dedupeArtifact, getClassLootProfile,
    buildClassSignatureArtifactIfMissing,
    getBackpackSlots, getBagCapacity, createStarterBackpack,
    getDustYield, getEffectiveStats, getEnhanceCost, enhanceItem,
    getReforgeCost, reforgeSetItem, calcGearScore,
  };
})();
