// 哈基米骑士 - 5大章节 40 关配置、敌人与Boss模板、铁匠铺装备与炼金药水
window.Hakimi = window.Hakimi || {};

// 5大中世纪章节（每章 2 组 × 4 关 = 8 关，总计 40 关）
window.Hakimi.CHAPTERS = [
  {
    id: 1,
    name: '第一章 · 绿野边疆',
    subtitle: '边境村落与强盗寨堡',
    theme: {
      skyTop: '#264653',
      skyBottom: '#4a7c59',
      hillBack: '#355c47',
      hillFront: '#2b4a39',
      ground: '#4a6b3b',
      groundEdge: '#688f4e',
      castle: '#2d3a3a',
      accent: '#95d5b2',
    },
    groups: [
      {
        name: '第 1 组 · 边境巡逻',
        stages: [
          { name: '村口伏击', enemies: ['goblin_scout'] },
          { name: '草地劫匪', enemies: ['goblin_scout', 'bandit_ball'] },
          { name: '盗贼营哨', enemies: ['bandit_ball', 'goblin_archer'] },
          { name: '【组BOSS】绿皮强盗王', isBoss: true, bossType: 'group', enemies: ['boss_goblin_king', 'goblin_scout'] },
        ],
      },
      {
        name: '第 2 组 · 黑铁寨堡',
        stages: [
          { name: '林间狼群', enemies: ['dire_wolf', 'goblin_archer'] },
          { name: '寨门铁卫', enemies: ['iron_bandit', 'bandit_ball'] },
          { name: '双狼护阵', enemies: ['dire_wolf', 'iron_bandit'] },
          { name: '【章BOSS】黑铁暴熊骑士', isBoss: true, bossType: 'chapter', enemies: ['boss_iron_bear'] },
        ],
      },
    ],
  },
  {
    id: 2,
    name: '第二章 · 幽暗密林',
    subtitle: '剧毒沼泽与古树遗迹',
    theme: {
      skyTop: '#16262e',
      skyBottom: '#2d4739',
      hillBack: '#1f332c',
      hillFront: '#172621',
      ground: '#2c3d2e',
      groundEdge: '#4f6d4a',
      castle: '#1a2421',
      accent: '#74c69d',
    },
    groups: [
      {
        name: '第 3 组 · 腐毒泥沼',
        stages: [
          { name: '毒孢小径', enemies: ['toxic_shroom', 'toxic_shroom'] },
          { name: '荆棘拦路', enemies: ['thorn_treant', 'wisp_scout'] },
          { name: '沼泽埋伏', enemies: ['toxic_shroom', 'thorn_treant'] },
          { name: '【组BOSS】腐沼剧毒领主', isBoss: true, bossType: 'group', enemies: ['boss_swamp_lord', 'toxic_shroom'] },
        ],
      },
      {
        name: '第 4 组 · 枯萎古林',
        stages: [
          { name: '暗影狼骑', enemies: ['shadow_wolf', 'wisp_scout'] },
          { name: '女巫祭坛', enemies: ['forest_witch', 'thorn_treant'] },
          { name: '古木卫队', enemies: ['ancient_guard', 'forest_witch'] },
          { name: '【章BOSS】枯萎森罗树王', isBoss: true, bossType: 'chapter', enemies: ['boss_treant_king'] },
        ],
      },
    ],
  },
  {
    id: 3,
    name: '第三章 · 冰封要塞',
    subtitle: '极北雪原与寒霜古堡',
    theme: {
      skyTop: '#14213d',
      skyBottom: '#3d5a80',
      hillBack: '#2b4566',
      hillFront: '#1f344d',
      ground: '#6c8ead',
      groundEdge: '#a9d6e5',
      castle: '#223344',
      accent: '#90e0ef',
    },
    groups: [
      {
        name: '第 5 组 · 暴雪荒原',
        stages: [
          { name: '霜狼突袭', enemies: ['frost_wolf', 'frost_wolf'] },
          { name: '维京前哨', enemies: ['viking_ball', 'ice_mage'] },
          { name: '极寒交锋', enemies: ['viking_ball', 'frost_wolf', 'ice_mage'] },
          { name: '【组BOSS】霜斧狂战士', isBoss: true, bossType: 'group', enemies: ['boss_frost_berserker', 'frost_wolf'] },
        ],
      },
      {
        name: '第 6 组 · 永冬堡垒',
        stages: [
          { name: '寒铁城墙', enemies: ['cold_knight', 'ice_mage'] },
          { name: '石像鬼廊', enemies: ['ice_gargoyle', 'cold_knight'] },
          { name: '霜之礼拜堂', enemies: ['frost_priest', 'ice_gargoyle'] },
          { name: '【章BOSS】永冬冰霜大公', isBoss: true, bossType: 'chapter', enemies: ['boss_frost_duke'] },
        ],
      },
    ],
  },
  {
    id: 4,
    name: '第四章 · 熔岩地狱',
    subtitle: '黑曜火山与赤炎裂谷',
    theme: {
      skyTop: '#240b0e',
      skyBottom: '#6b1d14',
      hillBack: '#471510',
      hillFront: '#300e0b',
      ground: '#3d1c1a',
      groundEdge: '#c84b31',
      castle: '#1f0d0c',
      accent: '#ff9e00',
    },
    groups: [
      {
        name: '第 7 组 · 赤炎裂谷',
        stages: [
          { name: '火球阵线', enemies: ['flame_imp', 'obsidian_guard'] },
          { name: '炎爆高地', enemies: ['pyro_warlock', 'flame_imp'] },
          { name: '熔炉通道', enemies: ['obsidian_guard', 'pyro_warlock'] },
          { name: '【组BOSS】熔核巨锤领主', isBoss: true, bossType: 'group', enemies: ['boss_magma_lord', 'flame_imp'] },
        ],
      },
      {
        name: '第 8 组 · 魔龙巢穴',
        stages: [
          { name: '炼狱巡逻', enemies: ['hell_hound', 'ash_zealot'] },
          { name: '灰烬圣殿', enemies: ['ash_zealot', 'crimson_mage'] },
          { name: '龙卫守关', enemies: ['obsidian_guard', 'crimson_mage', 'hell_hound'] },
          { name: '【章BOSS】赤炎魔龙骑士', isBoss: true, bossType: 'chapter', enemies: ['boss_flame_dragon'] },
        ],
      },
    ],
  },
  {
    id: 5,
    name: '第五章 · 黑曜王庭',
    subtitle: '堕落圣城与终焉王座',
    theme: {
      skyTop: '#12081f',
      skyBottom: '#3c1642',
      hillBack: '#261030',
      hillFront: '#1a0a24',
      ground: '#24172b',
      groundEdge: '#7b2cbf',
      castle: '#100717',
      accent: '#e0aaff',
    },
    groups: [
      {
        name: '第 9 组 · 堕落圣城',
        stages: [
          { name: '黑曜城门', enemies: ['fallen_templar', 'void_chanter'] },
          { name: '处刑广场', enemies: ['shadow_exec', 'fallen_templar'] },
          { name: '暗影回廊', enemies: ['shadow_exec', 'void_chanter'] },
          { name: '【组BOSS】堕落大统领', isBoss: true, bossType: 'group', enemies: ['boss_fallen_marshal', 'fallen_templar'] },
        ],
      },
      {
        name: '第 10 组 · 终焉王座',
        stages: [
          { name: '王庭禁卫', enemies: ['royal_dark_guard', 'abyss_mage'] },
          { name: '末日骑士团', enemies: ['doom_knight', 'royal_dark_guard'] },
          { name: '王座前哨', enemies: ['doom_knight', 'abyss_mage'] },
          { name: '【终极BOSS】终焉黑曜魔王·哈基米暗影皇', isBoss: true, bossType: 'final', enemies: ['boss_final_emperor'] },
        ],
      },
    ],
  },
];

// 敌人与 Boss 模板（每个敌人均具备球体颜色、头盔/角/王冠、武器与回合意图周期）
window.Hakimi.ENEMIES = {
  // ---- 第 1 章 ----
  goblin_scout: {
    name: '哥布林斥候', hp: 52, atk: 12, def: 2, gold: 18,
    color: '#6a994e', helmet: 'leather', weapon: 'dagger', size: 0.9,
    intents: ['attack', 'attack', 'heavy'],
  },
  bandit_ball: {
    name: '山贼剑球', hp: 66, atk: 14, def: 3, gold: 22,
    color: '#8d5b4c', helmet: 'bandana', weapon: 'sword', size: 0.96,
    intents: ['attack', 'shield', 'attack'],
  },
  goblin_archer: {
    name: '哥布林弓手', hp: 58, atk: 16, def: 2, gold: 24,
    color: '#588157', helmet: 'hood', weapon: 'bow', size: 0.92,
    intents: ['attack', 'vuln', 'heavy'],
  },
  dire_wolf: {
    name: '灰鬃野狼球', hp: 78, atk: 18, def: 3, gold: 26,
    color: '#6c757d', helmet: 'fangs', weapon: 'claw', size: 0.96,
    intents: ['attack', 'bleed', 'attack'],
  },
  iron_bandit: {
    name: '黑铁山贼卫', hp: 96, atk: 17, def: 6, gold: 30,
    color: '#495057', helmet: 'bucket', weapon: 'axe', size: 1.04,
    intents: ['shield', 'attack', 'heavy'],
  },
  boss_goblin_king: {
    name: '绿皮强盗王', hp: 165, atk: 21, def: 5, gold: 75, isBoss: true,
    color: '#386641', helmet: 'crown', weapon: 'cleaver', size: 1.32,
    intents: ['attack', 'shield', 'heavy', 'vuln'],
  },
  boss_iron_bear: {
    name: '黑铁暴熊骑士', hp: 260, atk: 26, def: 8, gold: 120, isBoss: true,
    color: '#343a40', helmet: 'bearhelm', weapon: 'greataxe', size: 1.44,
    intents: ['attack', 'heavy', 'shield', 'heavy'],
  },

  // ---- 第 2 章 ----
  toxic_shroom: {
    name: '剧毒菇球', hp: 120, atk: 24, def: 5, gold: 38,
    color: '#7209b7', helmet: 'shroom', weapon: 'orb', size: 0.95,
    intents: ['poison', 'attack', 'poison'],
  },
  thorn_treant: {
    name: '荆棘树精', hp: 155, atk: 26, def: 9, gold: 44,
    color: '#5c4033', helmet: 'branch', weapon: 'club', size: 1.08,
    intents: ['shield', 'attack', 'heavy'],
  },
  wisp_scout: {
    name: '幽灵斥候', hp: 115, atk: 28, def: 4, gold: 42,
    color: '#4cc9f0', helmet: 'hood', weapon: 'staff', size: 0.92,
    intents: ['vuln', 'attack', 'heavy'],
  },
  shadow_wolf: {
    name: '暗影狼骑', hp: 148, atk: 32, def: 6, gold: 48,
    color: '#2b2d42', helmet: 'fangs', weapon: 'lance', size: 1.02,
    intents: ['bleed', 'attack', 'heavy'],
  },
  forest_witch: {
    name: '林地女巫球', hp: 140, atk: 33, def: 6, gold: 52,
    color: '#5a189a', helmet: 'witch', weapon: 'staff', size: 0.98,
    intents: ['poison', 'heal', 'heavy'],
  },
  ancient_guard: {
    name: '古木重卫', hp: 195, atk: 30, def: 12, gold: 56,
    color: '#3a5a40', helmet: 'branch', weapon: 'greataxe', size: 1.12,
    intents: ['shield', 'heavy', 'attack'],
  },
  boss_swamp_lord: {
    name: '腐沼剧毒领主', hp: 340, atk: 35, def: 10, gold: 140, isBoss: true,
    color: '#3c096c', helmet: 'crown', weapon: 'staff', size: 1.38,
    intents: ['poison', 'attack', 'heavy', 'heal'],
  },
  boss_treant_king: {
    name: '枯萎森罗树王', hp: 490, atk: 42, def: 14, gold: 210, isBoss: true,
    color: '#3d2b1f', helmet: 'branchcrown', weapon: 'greataxe', size: 1.5,
    intents: ['shield', 'attack', 'poison', 'heavy'],
  },

  // ---- 第 3 章 ----
  frost_wolf: {
    name: '极地霜狼', hp: 205, atk: 42, def: 10, gold: 65,
    color: '#74c0fc', helmet: 'fangs', weapon: 'claw', size: 0.98,
    intents: ['attack', 'bleed', 'attack'],
  },
  viking_ball: {
    name: '雪原维京球', hp: 245, atk: 46, def: 12, gold: 72,
    color: '#457b9d', helmet: 'viking', weapon: 'axe', size: 1.06,
    intents: ['attack', 'heavy', 'shield'],
  },
  ice_mage: {
    name: '冰晶法师球', hp: 210, atk: 48, def: 9, gold: 74,
    color: '#00b4d8', helmet: 'hood', weapon: 'staff', size: 0.96,
    intents: ['vuln', 'heavy', 'shield'],
  },
  cold_knight: {
    name: '寒铁骑士', hp: 280, atk: 50, def: 16, gold: 82,
    color: '#1d3557', helmet: 'bucket', weapon: 'sword', size: 1.1,
    intents: ['shield', 'attack', 'heavy'],
  },
  ice_gargoyle: {
    name: '冰霜石像鬼', hp: 265, atk: 52, def: 15, gold: 85,
    color: '#6c757d', helmet: 'horns', weapon: 'claw', size: 1.08,
    intents: ['shield', 'heavy', 'attack'],
  },
  frost_priest: {
    name: '极寒祭司', hp: 250, atk: 50, def: 12, gold: 88,
    color: '#48cae4', helmet: 'crown', weapon: 'staff', size: 1.0,
    intents: ['heal', 'vuln', 'heavy'],
  },
  boss_frost_berserker: {
    name: '霜斧狂战士', hp: 560, atk: 58, def: 16, gold: 230, isBoss: true,
    color: '#1d3557', helmet: 'viking', weapon: 'greataxe', size: 1.42,
    intents: ['attack', 'heavy', 'bleed', 'heavy'],
  },
  boss_frost_duke: {
    name: '永冬冰霜大公', hp: 820, atk: 66, def: 20, gold: 340, isBoss: true,
    color: '#0077b6', helmet: 'icecrown', weapon: 'lance', size: 1.54,
    intents: ['shield', 'vuln', 'heavy', 'attack'],
  },

  // ---- 第 4 章 ----
  flame_imp: {
    name: '火焰魔球', hp: 310, atk: 66, def: 14, gold: 105,
    color: '#e85d04', helmet: 'horns', weapon: 'orb', size: 0.96,
    intents: ['burn', 'attack', 'heavy'],
  },
  obsidian_guard: {
    name: '黑曜石卫兵', hp: 390, atk: 64, def: 24, gold: 118,
    color: '#2b2d42', helmet: 'bucket', weapon: 'cleaver', size: 1.14,
    intents: ['shield', 'attack', 'heavy'],
  },
  pyro_warlock: {
    name: '炎爆术士', hp: 330, atk: 74, def: 14, gold: 122,
    color: '#d00000', helmet: 'witch', weapon: 'staff', size: 1.0,
    intents: ['burn', 'heavy', 'vuln'],
  },
  hell_hound: {
    name: '炼狱犬骑', hp: 365, atk: 76, def: 16, gold: 128,
    color: '#9d0208', helmet: 'fangs', weapon: 'lance', size: 1.05,
    intents: ['bleed', 'heavy', 'attack'],
  },
  ash_zealot: {
    name: '灰烬死士', hp: 380, atk: 80, def: 18, gold: 132,
    color: '#6a040f', helmet: 'viking', weapon: 'greataxe', size: 1.08,
    intents: ['attack', 'heavy', 'burn'],
  },
  crimson_mage: {
    name: '红莲魔导', hp: 350, atk: 82, def: 16, gold: 138,
    color: '#dc2f02', helmet: 'crown', weapon: 'staff', size: 1.02,
    intents: ['burn', 'heal', 'heavy'],
  },
  boss_magma_lord: {
    name: '熔核巨锤领主', hp: 920, atk: 88, def: 24, gold: 380, isBoss: true,
    color: '#9d0208', helmet: 'horns', weapon: 'warhammer', size: 1.46,
    intents: ['burn', 'shield', 'heavy', 'attack'],
  },
  boss_flame_dragon: {
    name: '赤炎魔龙骑士', hp: 1320, atk: 98, def: 28, gold: 520, isBoss: true,
    color: '#6a040f', helmet: 'dragonhelm', weapon: 'lance', size: 1.56,
    intents: ['burn', 'heavy', 'vuln', 'heavy'],
  },

  // ---- 第 5 章 ----
  fallen_templar: {
    name: '堕落圣殿骑', hp: 490, atk: 96, def: 26, gold: 165,
    color: '#3c096c', helmet: 'bucket', weapon: 'warhammer', size: 1.12,
    intents: ['shield', 'attack', 'heal'],
  },
  void_chanter: {
    name: '虚空咏唱者', hp: 440, atk: 108, def: 20, gold: 170,
    color: '#5a189a', helmet: 'hood', weapon: 'staff', size: 1.0,
    intents: ['vuln', 'heavy', 'poison'],
  },
  shadow_exec: {
    name: '暗影处刑球', hp: 510, atk: 112, def: 22, gold: 180,
    color: '#240046', helmet: 'horns', weapon: 'greataxe', size: 1.12,
    intents: ['bleed', 'heavy', 'attack'],
  },
  royal_dark_guard: {
    name: '王庭黑曜近卫', hp: 580, atk: 110, def: 30, gold: 195,
    color: '#10002b', helmet: 'dragonhelm', weapon: 'sword', size: 1.16,
    intents: ['shield', 'heavy', 'attack'],
  },
  abyss_mage: {
    name: '深渊大魔导', hp: 500, atk: 122, def: 22, gold: 205,
    color: '#7b2cbf', helmet: 'witch', weapon: 'staff', size: 1.04,
    intents: ['burn', 'vuln', 'heavy'],
  },
  doom_knight: {
    name: '末日黑骑士', hp: 620, atk: 124, def: 30, gold: 220,
    color: '#1b1b2f', helmet: 'dragonhelm', weapon: 'greataxe', size: 1.18,
    intents: ['attack', 'heavy', 'shield'],
  },
  boss_fallen_marshal: {
    name: '堕落大统领', hp: 1450, atk: 128, def: 32, gold: 560, isBoss: true,
    color: '#240046', helmet: 'crown', weapon: 'cleaver', size: 1.48,
    intents: ['shield', 'heavy', 'vuln', 'heavy'],
  },
  boss_final_emperor: {
    name: '终焉黑曜魔王·哈基米暗影皇', hp: 2450, atk: 148, def: 36, gold: 1200, isBoss: true, isFinal: true,
    color: '#120024', helmet: 'darkcrown', weapon: 'darkblade', size: 1.68,
    intents: ['vuln', 'heavy', 'shield', 'burn', 'ultimate'],
  },
};

// 传统推图：铁匠铺永久装备升级（4个槽位，永久保留并叠加属性）
window.Hakimi.SHOP_GEAR = [
  {
    slot: 'weapon',
    name: '骑士兵器锻造',
    icon: '⚔️',
    tiers: [
      { name: '精铁淬火', cost: 45, atk: 6, crit: 3, desc: '攻击 +6，暴击 +3%' },
      { name: '大马士革钢', cost: 110, atk: 12, crit: 5, desc: '攻击 +12，暴击 +5%' },
      { name: '秘银铭文锋', cost: 220, atk: 20, crit: 7, desc: '攻击 +20，暴击 +7%' },
      { name: '龙血红莲锻', cost: 380, atk: 32, crit: 10, desc: '攻击 +32，暴击 +10%' },
      { name: '星陨神器刃', cost: 600, atk: 48, crit: 14, desc: '攻击 +48，暴击 +14%' },
    ],
  },
  {
    slot: 'armor',
    name: '板甲防具加固',
    icon: '🛡️',
    tiers: [
      { name: '铆钉铁甲', cost: 45, hp: 35, def: 3, desc: '生命 +35，防御 +3' },
      { name: '骑士板甲', cost: 110, hp: 70, def: 6, desc: '生命 +70，防御 +6' },
      { name: '秘银重铠', cost: 220, hp: 120, def: 10, desc: '生命 +120，防御 +10' },
      { name: '龙鳞战铠', cost: 380, hp: 190, def: 15, desc: '生命 +190，防御 +15' },
      { name: '圣耀神甲', cost: 600, hp: 290, def: 22, desc: '生命 +290，防御 +22' },
    ],
  },
  {
    slot: 'emblem',
    name: '骑士团徽章',
    icon: '🏅',
    tiers: [
      { name: '青铜勇气徽', cost: 60, skillDmg: 0.08, hp: 20, desc: '全技能伤害 +8%，生命 +20' },
      { name: '白银荣耀徽', cost: 140, skillDmg: 0.14, crit: 5, desc: '全技能伤害 +14%，暴击 +5%' },
      { name: '黄金狮心徽', cost: 260, skillDmg: 0.2, lifesteal: 0.06, desc: '全技能伤害 +20%，吸血 +6%' },
      { name: '紫晶圣痕徽', cost: 430, skillDmg: 0.28, lifesteal: 0.1, desc: '全技能伤害 +28%，吸血 +10%' },
      { name: '王者冠冕徽', cost: 680, skillDmg: 0.38, crit: 10, desc: '全技能伤害 +38%，暴击 +10%' },
    ],
  },
  {
    slot: 'cloak',
    name: '战马与披风',
    icon: '🧣',
    tiers: [
      { name: '亚麻骑士披风', cost: 55, startShield: 22, dodge: 3, desc: '开战护盾 +22，闪避 +3%' },
      { name: '绒边皇家披风', cost: 130, startShield: 50, dodge: 5, desc: '开战护盾 +50，闪避 +5%' },
      { name: '北境雪狼披风', cost: 250, startShield: 95, dodge: 7, desc: '开战护盾 +95，闪避 +7%' },
      { name: '赤龙织焰披风', cost: 410, startShield: 160, dodge: 9, desc: '开战护盾 +160，闪避 +9%' },
      { name: '天穹圣光披风', cost: 650, startShield: 260, dodge: 12, desc: '开战护盾 +260，闪避 +12%' },
    ],
  },
];

// 炼金药水（战斗中免费即时使用，不占用本回合出手次数！）
window.Hakimi.POTIONS = {
  heal: {
    id: 'heal',
    name: '生命药水',
    icon: '🧪',
    cost: 30,
    maxCarry: 5,
    desc: '战斗中即时回复 45% 最大生命（不消耗回合）。',
  },
  shield: {
    id: 'shield',
    name: '铁壁合剂',
    icon: '🛡️',
    cost: 35,
    maxCarry: 5,
    desc: '战斗中立即获得 40% 最大生命护盾（不消耗回合）。',
  },
  haste: {
    id: 'haste',
    name: '迅捷沙漏',
    icon: '⏳',
    cost: 45,
    maxCarry: 3,
    desc: '所有主动技能冷却立即 -2 回合（不消耗回合）。',
  },
  fury: {
    id: 'fury',
    name: '狂战药剂',
    icon: '🔥',
    cost: 45,
    maxCarry: 3,
    desc: '本回合所有伤害 +65% 且必定暴击（不消耗回合）。',
  },
};
