// 哈基米骑士 v29.0 - 7 件整档唯一「超神器」+ 4 种特殊药水 + 位面秘商概率表（纯数据层）
window.Hakimi = window.Hakimi || {};

// 核心铁律：整个存档（hakimi_knight_v2_codex）只能收集 1 件超神器，绝对不可重复获取或集齐 7 件！
window.Hakimi.SUPER_ARTIFACTS = [
  {
    id: 'sup_weapon',
    slot: 'weapon',
    slotName: '武器',
    name: '终焉断界剑',
    tag: '爆发 · 破防真伤',
    color: '#ff6477',
    desc: '斩断位面契约的唯一凶刃。兼具毁灭级破防真伤与三段终焉处刑技。',
    stats: { atk: 260, hp: 480, def: 26, crit: 30, dodge: 8 },
    skills: [
      { id: 'sup_w_a1', type: 'active', name: '断界裂空斩', cd: 2, desc: '360% 破防真伤重劈，无视护盾并必定暴击。', effect: { dmgMult: 3.6, superTrue: true, ignoreShield: true, armorPen: 1.0, forceCrit: true, sfx: 'heavyHit' } },
      { id: 'sup_w_a2', type: 'active', name: '星骸千刃潮', cd: 3, desc: '4 段横扫全体共 320% 伤害，附加 3 回合破甲与流血。', effect: { dmgMult: 3.2, hits: 4, aoe: true, superTrue: true, armorPen: 0.8, debuff: { type: 'vuln', turns: 3 }, dot: { type: 'bleed', turns: 3, mult: 0.7 }, sfx: 'slash' } },
      { id: 'sup_w_a3', type: 'active', name: '终焉裁定一击', cd: 4, desc: '480% 处刑绝杀，目标半血以下额外 +90% 伤害并击碎 4 点韧性。', effect: { dmgMult: 4.8, superTrue: true, ignoreShield: true, armorPen: 1.0, forceCrit: true, executePct: 0.5, executeBonus: 0.9, sfx: 'heavyHit' } },
      { id: 'sup_w_p1', type: 'passive', name: '界隙真伤', desc: '全部攻击附加 28% 超神器破防真伤，无视护盾阻隔。', passive: { superTrueDmgPct: 0.28 } },
      { id: 'sup_w_p2', type: 'passive', name: '斩岳暴怒', desc: '全伤害 +32%，暴击伤害 +45%。', passive: { allDmgBonus: 0.32, critMultBonus: 0.45 } },
      { id: 'sup_w_p3', type: 'passive', name: '噬魂剑意', desc: '全部攻击附加 18% 生命偷取。', passive: { lifesteal: 0.18 } },
      { id: 'sup_w_p4', type: 'passive', name: '破界穿甲', desc: '无视敌方 55% 防御力。', passive: { armorPen: 0.55 } },
    ],
  },
  {
    id: 'sup_helmet',
    slot: 'helmet',
    slotName: '头盔',
    name: '全知日蚀王冠',
    tag: '减冷 · 必中弹反',
    color: '#ffd166',
    desc: '洞悉敌意轨迹的日蚀冠冕。大幅缩短技能冷却，受击亦可自动弹反破韧。',
    stats: { hp: 720, atk: 155, def: 62, crit: 22, dodge: 14 },
    skills: [
      { id: 'sup_h_a1', type: 'active', name: '全知预判律', cd: 2, desc: '自身立即进入铁壁反制状态，全职业技能冷却 -2，获 45% 护盾。', effect: { selfShieldPct: 0.45, reduceAllCd: 2, sfx: 'shield' } },
      { id: 'sup_h_a2', type: 'active', name: '日蚀神罚光', cd: 3, desc: '全体 280% 穿甲轰击，100% 眩晕并清除自身全部异常。', effect: { dmgMult: 2.8, aoe: true, armorPen: 0.8, stunChance: 1.0, cleanse: true, sfx: 'magic' } },
      { id: 'sup_h_a3', type: 'active', name: '逆时星冕', cd: 4, desc: '清空全部常规与装备技能冷却，回复 35% 生命并获得 2 格战魂。', effect: { resetAllCd: true, healPct: 0.35, gainSoul: 2, sfx: 'ascend' } },
      { id: 'sup_h_p1', type: 'passive', name: '永动星隙', desc: '全部技能冷却 -1 回合（最低 1 回合）。', passive: { cdReduce: 1 } },
      { id: 'sup_h_p2', type: 'passive', name: '必中弹反', desc: '受到攻击时 65% 概率自动反震敌人并额外削减 1 点韧性。', passive: { superAutoParryChance: 0.65 } },
      { id: 'sup_h_p3', type: 'passive', name: '洞悉虚实', desc: '暴击时 30% 概率使全技能冷却 -1 回合。', passive: { superCritCdReduce: 0.3 } },
      { id: 'sup_h_p4', type: 'passive', name: '蚀光抗性', desc: '深渊侵蚀伤害减免 45%。', passive: { abyssResist: 0.45 } },
    ],
  },
  {
    id: 'sup_armor',
    slot: 'armor',
    slotName: '护甲',
    name: '不朽星辰圣壁',
    tag: '巨盾反伤 · 免疫斩杀',
    color: '#72efdd',
    desc: '铸入整座濒死星核的重甲。矗立不倒，免疫敌方斩杀并回馈雷霆反伤。',
    stats: { hp: 1180, def: 115, atk: 120, crit: 12, dodge: 8 },
    skills: [
      { id: 'sup_a_a1', type: 'active', name: '星壁降临', cd: 2, desc: '立刻获得 70% 最大生命巨额护盾，并净化全部异常。', effect: { selfShieldPct: 0.7, cleanse: true, sfx: 'shield' } },
      { id: 'sup_a_a2', type: 'active', name: '震星反震波', cd: 3, desc: '将自身 140% 当前护盾转化为全体震荡伤害并附带破甲。', effect: { dmgMult: 1.8, aoe: true, shieldToDmg: 1.4, debuff: { type: 'vuln', turns: 2 }, sfx: 'heavyHit' } },
      { id: 'sup_a_a3', type: 'active', name: '不朽圣域', cd: 4, desc: '获得 1 回合无敌并回复 45% 最大生命，反弹伤害临时翻倍。', effect: { invulnTurns: 1, healPct: 0.45, buff: { type: 'thorns', turns: 2 }, sfx: 'heal' } },
      { id: 'sup_a_p1', type: 'passive', name: '免疫斩杀', desc: '每回合首次受击伤害不超过最大生命的 35%，免疫斩杀类效果。', passive: { superNoExecute: true } },
      { id: 'sup_a_p2', type: 'passive', name: '星辉反伤', desc: '常驻反弹 60% 所受伤害。', passive: { permanentThorns: 0.6 } },
      { id: 'sup_a_p3', type: 'passive', name: '永固圣盾', desc: '每回合自动获得 22% 最大生命护盾。', passive: { turnShieldPct: 0.22 } },
      { id: 'sup_a_p4', type: 'passive', name: '泰坦体魄', desc: '攻击附加自身 10% 最大生命重伤。', passive: { hpToDmgPct: 0.1 } },
    ],
  },
  {
    id: 'sup_pants',
    slot: 'pants',
    slotName: '裤子',
    name: '虚空跨步胫甲',
    tag: '追击连动 · 闪避反击',
    color: '#b692f6',
    desc: '折跃虚空缝隙的战胫。每次出手都有概率触发虚空追击，闪避必返致命一击。',
    stats: { hp: 640, atk: 185, def: 48, crit: 24, dodge: 28 },
    skills: [
      { id: 'sup_p_a1', type: 'active', name: '虚空折跃斩', cd: 2, desc: '连续 3 段穿梭奇袭共 285% 伤害，获 1 回合身法闪避加成。', effect: { dmgMult: 2.85, hits: 3, armorPen: 0.6, buff: { type: 'evade', turns: 1 }, sfx: 'pierce' } },
      { id: 'sup_p_a2', type: 'active', name: '裂隙残影阵', cd: 3, desc: '召唤残影对全体造成 260% 伤害并附加 2 回合流血与破甲。', effect: { dmgMult: 2.6, aoe: true, dot: { type: 'bleed', turns: 2, mult: 0.6 }, debuff: { type: 'vuln', turns: 2 }, sfx: 'slash' } },
      { id: 'sup_p_a3', type: 'active', name: '次元越界步', cd: 4, desc: '获得 1 个完整额外回合并立即回复 20% 生命。', effect: { grantExtraTurn: true, healPct: 0.2, sfx: 'ascend' } },
      { id: 'sup_p_p1', type: 'passive', name: '虚空追击', desc: '每次攻击后 45% 概率追加 1 次 85% 攻击力的虚空斩击。', passive: { superChasePct: 0.45 } },
      { id: 'sup_p_p2', type: 'passive', name: '闪避反击', desc: '闪避率 +16%，闪避成功立刻反击 125% 攻击力伤害。', passive: { dodgeBonus: 16, dodgeCounter: 1.25 } },
      { id: 'sup_p_p3', type: 'passive', name: '隙影轻身', desc: '全部技能伤害 +24%。', passive: { allDmgBonus: 0.24 } },
      { id: 'sup_p_p4', type: 'passive', name: '战魂疾流', desc: '暴击时额外回复 1 格战魂（每回合限触发 1 次）。', passive: { superCritSoul: true } },
    ],
  },
  {
    id: 'sup_boots',
    slot: 'boots',
    slotName: '靴子',
    name: '时停陨星战靴',
    tag: '先手双动 · 暴击震荡',
    color: '#63d2ff',
    desc: '封印流星坠落瞬间的战靴。开战抢夺先手额外回合，每次暴击皆震碎敌韧。',
    stats: { hp: 580, atk: 195, def: 44, crit: 32, dodge: 20 },
    skills: [
      { id: 'sup_bt_a1', type: 'active', name: '陨星急袭', cd: 2, desc: '必爆 290% 穿甲突袭，击碎目标 3 点韧性并附带眩晕判定。', effect: { dmgMult: 2.9, forceCrit: true, armorPen: 0.65, stunChance: 0.85, sfx: 'pierce' } },
      { id: 'sup_bt_a2', type: 'active', name: '静止领域', cd: 3, desc: '全体 240% 寒星伤害，冻结敌阵 1 回合并削减 2 点韧性。', effect: { dmgMult: 2.4, aoe: true, stunChance: 0.9, stunType: 'freeze', sfx: 'magic' } },
      { id: 'sup_bt_a3', type: 'active', name: '时停连踏', cd: 4, desc: '冻结时间，立即获得 1 个完整额外回合并全技能冷却 -2。', effect: { grantExtraTurn: true, reduceAllCd: 2, sfx: 'ascend' } },
      { id: 'sup_bt_p1', type: 'passive', name: '先手双动', desc: '每场战斗开局自动获得 1 次额外行动回合。', passive: { superFirstExtraTurn: true } },
      { id: 'sup_bt_p2', type: 'passive', name: '暴击震荡', desc: '暴击命中额外削减目标 1 点韧性（每回合最多 1 次）。', passive: { superCritShock: true } },
      { id: 'sup_bt_p3', type: 'passive', name: '陨星锐势', desc: '暴击率 +12%，暴击伤害 +40%。', passive: { critBonus: 12, critMultBonus: 0.4 } },
      { id: 'sup_bt_p4', type: 'passive', name: '极速战意', desc: '开战自动携带 2 格战魂。', passive: { astStartSoul: 2 } },
    ],
  },
  {
    id: 'sup_backpack',
    slot: 'backpack',
    slotName: '背包',
    name: '万象乾坤圣匣',
    tag: '行囊+40格 · 药水返还 · 爆率翻倍',
    color: '#e6b85c',
    desc: '内蕴微缩星界的无尽圣匣。扩容行囊 40 格，用药概率返还且战利品数量翻倍。',
    stats: { hp: 620, atk: 140, def: 52, crit: 16, dodge: 12 },
    skills: [
      { id: 'sup_bk_a1', type: 'active', name: '圣匣秘酿', cd: 2, desc: '立即回复 40% 生命并获得 35% 护盾，额外净化异常。', effect: { healPct: 0.4, selfShieldPct: 0.35, cleanse: true, sfx: 'heal' } },
      { id: 'sup_bk_a2', type: 'active', name: '星界倾泻', cd: 3, desc: '倾泻星尘碎片对全体造成 300% 伤害并附带 3 回合灼烧。', effect: { dmgMult: 3.0, aoe: true, armorPen: 0.7, dot: { type: 'burn', turns: 3, mult: 0.65 }, sfx: 'magic' } },
      { id: 'sup_bk_a3', type: 'active', name: '乾坤丰饶', cd: 4, desc: '强化本关掠夺：本战金币收益额外 +60%，并回复 2 格战魂。', effect: { bonusGoldBattlePct: 0.6, gainSoul: 2, healPct: 0.25, sfx: 'ascend' } },
      { id: 'sup_bk_p1', type: 'passive', name: '无尽行囊', desc: '背包容量额外永久 +40 格。', passive: { superBagBonus: 40 } },
      { id: 'sup_bk_p2', type: 'passive', name: '药水返还', desc: '战斗中使用常规或特殊药水时，有 45% 概率不消耗瓶数。', passive: { superPotionRefund: 0.45 } },
      { id: 'sup_bk_p3', type: 'passive', name: '丰饶倍爆', desc: '击败正式敌人战利品掉落数量翻倍。', passive: { superDropMult: 2 } },
      { id: 'sup_bk_p4', type: 'passive', name: '聚宝圣印', desc: '战斗金币获取 +50%。', passive: { goldBonus: 0.5 } },
    ],
  },
  {
    id: 'sup_accessory',
    slot: 'accessory',
    slotName: '饰品',
    name: '原初创世之瞳',
    tag: '全属性暴涨 · 复制主动技',
    color: '#ff9e5c',
    desc: '映照万象起源的神瞳圣物。全属性暴涨 28%，并能回响复制刚施放的主动技能。',
    stats: { hp: 560, atk: 165, def: 48, crit: 24, dodge: 18 },
    skills: [
      { id: 'sup_ac_a1', type: 'active', name: '原初凝视', cd: 2, desc: '释放星辉光束造成 320% 伤害，附加 3 回合破甲并回复 18% 生命。', effect: { dmgMult: 3.2, armorPen: 0.85, debuff: { type: 'vuln', turns: 3 }, healPct: 0.18, sfx: 'magic' } },
      { id: 'sup_ac_a2', type: 'active', name: '万象回响', cd: 3, desc: '复制你上一次施放的职业主动技能，以 115% 威力免费再放一次。', effect: { echoLastSkill: true, sfx: 'ascend' } },
      { id: 'sup_ac_a3', type: 'active', name: '创世黎明', cd: 4, desc: '全体 340% 圣裁轰击，自身获 40% 护盾、回血 30% 并净化。', effect: { dmgMult: 3.4, aoe: true, armorPen: 0.8, selfShieldPct: 0.4, healPct: 0.3, cleanse: true, sfx: 'heavyHit' } },
      { id: 'sup_ac_p1', type: 'passive', name: '创世增幅', desc: '最终生命、攻击、防御全属性暴涨 +28%。', passive: { superAllStatsPct: 0.28 } },
      { id: 'sup_ac_p2', type: 'passive', name: '双生回响', desc: '施放职业主动技能时 30% 概率触发 65% 威力回响连发。', passive: { superEchoChance: 0.3 } },
      { id: 'sup_ac_p3', type: 'passive', name: '永恒汲取', desc: '全部攻击附加 20% 生命偷取。', passive: { lifesteal: 0.2 } },
      { id: 'sup_ac_p4', type: 'passive', name: '星瞳不灭', desc: '每场战斗获得 1 次致命伤复活（深渊 15 层除外）。', passive: { cheatDeath: true } },
    ],
  },
];

// 4 种秘商特殊药水（定价严格 5,000 ~ 10,000 金币）
window.Hakimi.SPECIAL_POTIONS = [
  {
    id: 'elixir_gold',
    name: '黄金炼成圣液',
    cost: 5000,
    color: '#e6b85c',
    shortDesc: '本关战利品品质整体 +1 档，额外多爆 2 件。',
    desc: '战斗中饮用（不占回合）：本关胜利后，全部非神器战利品品质整体提升 1 档（最高星辰），并额外再爆 2 件战利品。',
  },
  {
    id: 'elixir_godslayer',
    name: '弑神赤髓露',
    cost: 7000,
    color: '#e85a6a',
    shortDesc: '本场伤害 +45%、无视锁血前置 1 次，扣当前 20% 血。',
    desc: '战斗中饮用（不占回合）：立即损失当前 20% 生命，换取本场战斗全伤害 +45%，并可无视首领 50% 锁血护壁前置 1 次。',
  },
  {
    id: 'elixir_chrono',
    name: '时间凝固琥珀',
    cost: 8500,
    color: '#63d2ff',
    shortDesc: '额外获得 1 个完整回合，并使全部技能冷却 -2。',
    desc: '战斗中捏碎（不占回合）：跳过本轮敌方回合，立刻额外获得 1 个完整玩家回合，并使全部技能冷却减少 2 回合。',
  },
  {
    id: 'elixir_revive',
    name: '深渊回魂凝霜',
    cost: 10000,
    color: '#b692f6',
    shortDesc: '携带即生效：阵亡满血复活、清负面、无敌 1 回合。',
    desc: '无需手动喝下，携带即生效：每场限 1 次，阵亡时自动消耗 1 瓶原地满血复活、清空所有负面异常并获得 1 回合无敌。',
  },
];

// 命运奖盘严格概率表（单抽 10,000 金，总和严格 100.0%，v29.2 空盘 62%→42% + 双层保底！）
window.Hakimi.WHEEL_COST = 10000;
window.Hakimi.WHEEL_PRIZES = [
  { id: 'nothing', name: '祝你下次好运', short: '下次好运', weight: 42.0, color: '#3b3446', textColor: '#c4b8cc' },
  { id: 'gold_1000', name: '1000 金币', short: '1000金', weight: 15.0, color: '#5c4620', textColor: '#f2cf84' },
  { id: 'dust_1000', name: '1000 粉尘', short: '1000尘', weight: 15.0, color: '#24464f', textColor: '#8ae3e8' },
  { id: 'free_spin', name: '再抽一次', short: '再抽一次', weight: 11.5, color: '#2b4736', textColor: '#9be0b5' },
  { id: 'special_potion', name: '随机特殊药水', short: '特殊药水', weight: 9.0, color: '#3b2b59', textColor: '#cbb0f5' },
  { id: 'pick_artifact', name: '自选神器', short: '自选神器', weight: 3.5, color: '#6b3e19', textColor: '#ffd084' },
  { id: 'pick_skin', name: '自选皮肤', short: '自选皮肤', weight: 2.0, color: '#203861', textColor: '#9cd2ff' },
  { id: 'custom_skin', name: '定制皮肤', short: '定制皮肤', weight: 1.2, color: '#5e1f4a', textColor: '#ffa8dc' },
  { id: 'random_super', name: '随机超神器', short: '超神器', weight: 0.8, color: '#6e1923', textColor: '#ff96a3' },
];

// v29.2 带双层保底抽取：10 抽保底出稀缺档（特殊药水/自选神器/自选皮肤），50 抽保底出超神器！
window.Hakimi.rollWheelPrize = function (codex) {
  const prizes = window.Hakimi.WHEEL_PRIZES;
  const hasSuper = !!(codex && codex.superArtifact && codex.superArtifact.id);
  const cObj = codex || {};
  cObj.wheelPityHigh = (cObj.wheelPityHigh || 0) + 1;
  cObj.wheelPitySuper = (cObj.wheelPitySuper || 0) + 1;

  let picked = null;
  let pityHit = null;
  if (cObj.wheelPitySuper >= 50) {
    picked = prizes.find((p) => p.id === 'random_super') || prizes[prizes.length - 1];
    pityHit = 'super';
  } else if (cObj.wheelPityHigh >= 10) {
    const hiPool = prizes.filter((p) => ['special_potion', 'pick_artifact', 'pick_skin'].includes(p.id));
    picked = hiPool[Math.floor(Math.random() * hiPool.length)] || prizes[4];
    pityHit = 'high';
  } else {
    const total = prizes.reduce((s, p) => s + p.weight, 0);
    let r = Math.random() * total;
    picked = prizes[0];
    for (const p of prizes) {
      r -= p.weight;
      if (r <= 0) {
        picked = p;
        break;
      }
    }
  }

  let redirected = false;
  if (picked.id === 'random_super' && hasSuper) {
    picked = prizes.find((p) => p.id === 'pick_artifact') || picked;
    redirected = true;
  }
  if (['special_potion', 'pick_artifact', 'pick_skin', 'custom_skin', 'random_super'].includes(picked.id)) {
    cObj.wheelPityHigh = 0;
  }
  if (picked.id === 'random_super' || (redirected && pityHit === 'super')) {
    cObj.wheelPitySuper = 0;
  }
  return { prize: picked, redirected, pityHit };
};

// 生成位面秘商「百宝袋」5 件商品（保证含 4 种特殊药水池抽样 + 星尘批发箱 + 定向洗练印记 + 越级装备坯子）
window.Hakimi.rollMerchantBag = function (chapterIdx) {
  const specials = (window.Hakimi.SPECIAL_POTIONS || []).slice();
  const extras = [
    { kind: 'dust_pack', id: 'dust_800', name: '星尘秘匣 · 小', cost: 3500, amount: 800, color: '#78c9d4', desc: '立即获得 800 星魂粉尘，解决金币被星尘卡脖子。' },
    { kind: 'dust_pack', id: 'dust_1800', name: '星尘秘匣 · 大', cost: 6500, amount: 1800, color: '#58b8d6', desc: '立即获得 1800 星魂粉尘，足够多件神装冲刺强化。' },
    { kind: 'reforge_token', id: 'token_reforge', name: '定向洗练印记', cost: 4000, amount: 1, color: '#c49ef0', desc: '获 1 枚洗练印记，在神炉套装定向重铸时免除本轮花费。' },
    { kind: 'high_gear', id: 'gear_overlevel', name: '越级圣装坯子', cost: Math.max(5500, 5200 + (chapterIdx || 0) * 600), color: '#e6b85c', desc: '直接铸造 1 件高于当前 2 章首领池品质的装备（钻石起）。' },
  ];

  // 洗牌
  const shuffle = (arr) => {
    const out = arr.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
    }
    return out;
  };

  // 保底每次出现 2~3 种特殊药水 + 2~3 种功能硬通货，凑足 5 件
  const sPick = shuffle(specials).slice(0, 3).map((p) => ({
    kind: 'special_potion',
    id: p.id,
    name: p.name,
    cost: p.cost,
    color: p.color,
    desc: p.shortDesc,
    sold: false,
  }));
  const ePick = shuffle(extras).slice(0, 2).map((x) => Object.assign({}, x, { sold: false }));
  return shuffle(sPick.concat(ePick));
};

window.Hakimi.getSuperArtifactById = function (id) {
  if (!id) return null;
  return (window.Hakimi.SUPER_ARTIFACTS || []).find((a) => a.id === id) || null;
};

window.Hakimi.getSpecialPotionById = function (id) {
  if (!id) return null;
  return (window.Hakimi.SPECIAL_POTIONS || []).find((p) => p.id === id) || null;
};
