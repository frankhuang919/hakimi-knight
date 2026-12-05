// 哈基米骑士 2.0 - 5大全新灾难章节 40 关配置、怪物特性模板与炼金药水（无净化圣水）
window.Hakimi = window.Hakimi || {};

window.Hakimi.CHAPTERS = [
  {
    id: 1,
    key: 'swarm',
    name: '第一章 · 虫族入侵',
    subtitle: '虫巢战术 · 敌方入场将持续孵化更多虫群',
    mechanicHint: '🕷️ 虫巢战术：敌人每 2 回合或通过孵化意图分裂出新虫群，速杀母体或用群攻清场！',
    groups: [
      {
        name: '第 1 组 · 孢子前线',
        stages: [
          { name: '虫卵异动', enemies: ['swarm_drone'] },
          { name: '酸液虫巢', enemies: ['swarm_spitter'] },
          { name: '重甲甲虫', enemies: ['swarm_beetle'] },
          { name: '【组BOSS】腐巢孵化母虫', isBoss: true, bossType: 'group', enemies: ['boss_broodmother', 'swarm_larva'] },
        ],
      },
      {
        name: '第 2 组 · 深渊虫穴',
        stages: [
          { name: '镰刀螳螂球', enemies: ['swarm_mantis'] },
          { name: '剧毒育母', enemies: ['swarm_breeder'] },
          { name: '皇室卫虫', enemies: ['swarm_guard'] },
          { name: '【章BOSS】暴君虫巢女皇', isBoss: true, bossType: 'chapter', enemies: ['boss_hive_queen', 'swarm_drone', 'swarm_spitter'] },
        ],
      },
    ],
  },
  {
    id: 2,
    key: 'ghost',
    name: '第二章 · 鬼魂降临',
    subtitle: '亡灵不死 · 敌人死亡有概率复活（单怪最多复活3次）',
    mechanicHint: '👻 亡灵复活：鬼魂战死后有概率当场复活重战，每个敌人最多复活 3 次！',
    groups: [
      {
        name: '第 3 组 · 迷雾坟场',
        stages: [
          { name: '游荡冤魂球', enemies: ['ghost_wisp'] },
          { name: '断头骑士魂', enemies: ['ghost_knight'] },
          { name: '哭嚎女妖球', enemies: ['ghost_banshee'] },
          { name: '【组BOSS】守墓幽冥领主', isBoss: true, bossType: 'group', enemies: ['boss_grave_lord', 'ghost_wisp'] },
        ],
      },
      {
        name: '第 4 组 · 亡灵圣堂',
        stages: [
          { name: '魂火祭司', enemies: ['ghost_priest'] },
          { name: '噬魂死神球', enemies: ['ghost_reaper'] },
          { name: '古墓大将魂', enemies: ['ghost_general'] },
          { name: '【章BOSS】永夜冥皇·幽灵大公', isBoss: true, bossType: 'chapter', enemies: ['boss_phantom_duke', 'ghost_knight', 'ghost_banshee'] },
        ],
      },
    ],
  },
  {
    id: 3,
    key: 'abyss',
    name: '第三章 · 深渊污染',
    subtitle: '无净化硬核倒计时 · 回血叠加侵蚀 · 封锁技能 · 15层必死',
    mechanicHint: '👁️ 深渊污染：敌人每回合回血并造成与回血成正比的递增侵蚀伤！4/8/12 层锁死技能，满 15 层清血且无视复活必死！',
    groups: [
      {
        name: '第 5 组 · 裂隙外围',
        stages: [
          { name: '触须畸变球', enemies: ['abyss_spawn'] },
          { name: '虚空咏唱球', enemies: ['abyss_chanter'] },
          { name: '污染重甲球', enemies: ['abyss_hulk'] },
          { name: '【组BOSS】深渊蚀心使', isBoss: true, bossType: 'group', enemies: ['boss_abyss_herald', 'abyss_spawn'] },
        ],
      },
      {
        name: '第 6 组 · 虚空祭坛',
        stages: [
          { name: '疯狂魔眼球', enemies: ['abyss_eye'] },
          { name: '蚀骨审判球', enemies: ['abyss_warden'] },
          { name: '裂隙吞噬者', enemies: ['abyss_devourer'] },
          { name: '【章BOSS】深渊古神·克苏鲁之核', isBoss: true, bossType: 'chapter', enemies: ['boss_abyss_god', 'abyss_eye', 'abyss_chanter'] },
        ],
      },
    ],
  },
  {
    id: 4,
    key: 'blood',
    name: '第四章 · 魔族与血族',
    subtitle: '魔族随机冰冻/燃烧/诅咒/中毒 · 血族全技能高比例吸血',
    mechanicHint: '🩸 魔血双灾：魔族攻击必挂随机异常（冰冻/燃烧/诅咒/中毒）；血族全部技能高额吸血，BOSS 吸血转化率更高！',
    groups: [
      {
        name: '第 7 组 · 猩红要塞',
        stages: [
          { name: '狱火魔族球', enemies: ['demon_fiend'] },
          { name: '血族男爵球', enemies: ['vamp_baron'] },
          { name: '诅咒大魔球', enemies: ['demon_warlock'] },
          { name: '【组BOSS】猩红血族大公', isBoss: true, bossType: 'group', enemies: ['boss_blood_duke', 'vamp_baron'] },
        ],
      },
      {
        name: '第 8 组 · 血月魔殿',
        stages: [
          { name: '深渊魔将军', enemies: ['demon_general'] },
          { name: '嗜血伯爵球', enemies: ['vamp_count'] },
          { name: '血魔裁决者', enemies: ['demon_vamp_elite'] },
          { name: '【章BOSS】血月魔祖·炼狱猩红皇', isBoss: true, bossType: 'chapter', enemies: ['boss_blood_emperor', 'demon_warlock', 'vamp_count'] },
        ],
      },
    ],
  },
  {
    id: 5,
    key: 'finale',
    name: '第五章 · 终局',
    subtitle: '万灾合流 · 全关多怪同场 · 融合虫巢/复活/深渊/魔血全特性',
    mechanicHint: '🌌 终局之战：每关敌人均 > 1，且融合孵化、最多3次复活、15层深渊侵蚀封技、随机异常与高额吸血全部特性！',
    groups: [
      {
        name: '第 9 组 · 崩塌神桥',
        stages: [
          { name: '灾厄先锋队', enemies: ['fin_hive_wraith', 'fin_abyss_vamp'] },
          { name: '万魔血巢阵', enemies: ['fin_demon_queen', 'fin_abyss_vamp'] },
          { name: '终焉双裁决', enemies: ['fin_doom_lord', 'fin_hive_wraith'] },
          { name: '【组BOSS】终焉万灾大统领', isBoss: true, bossType: 'group', enemies: ['boss_finale_marshal', 'fin_hive_wraith', 'fin_abyss_vamp'] },
        ],
      },
      {
        name: '第 10 组 · 终焉王座',
        stages: [
          { name: '王座魔血卫', enemies: ['fin_doom_lord', 'fin_demon_queen'] },
          { name: '深渊虫魂团', enemies: ['fin_hive_wraith', 'fin_abyss_vamp', 'fin_doom_lord'] },
          { name: '末日三巨头', enemies: ['fin_demon_queen', 'fin_doom_lord', 'fin_abyss_vamp'] },
          { name: '【终极BOSS】终焉吞世魔王·哈基米暗影皇', isBoss: true, bossType: 'final', enemies: ['boss_final_emperor', 'fin_hive_wraith', 'fin_abyss_vamp'] },
        ],
      },
    ],
  },
];

// =====================================================================
// 全新 5 章纯球体怪物与 Boss 模板（彻底无手脚，靠甲壳/幽火/触须/血翼/王冠做极高辨识度）
// =====================================================================
window.Hakimi.ENEMIES = {
  // ===== 第一章：虫族入侵（高难重调：首回合/高频孵化虫群，逼出群攻与节奏策略！）=====
  swarm_larva: {
    name: '孵化幼体虫', hp: 64, atk: 17, def: 3, gold: 10,
    color: '#70a832', eyeColor: '#d9ff4d', style: 'swarm', helmet: 'carapace', weapon: 'mandible', size: 0.76,
    traits: {}, intents: ['attack', 'heavy'],
  },
  swarm_drone: {
    name: '虫巢工蜂球', hp: 142, atk: 22, def: 6, gold: 32,
    color: '#4f772d', eyeColor: '#b5e48c', style: 'swarm', helmet: 'carapace', weapon: 'stinger', size: 0.98,
    traits: { swarm: true, hatchId: 'swarm_larva', hatchEvery: 2 },
    intents: ['hatch', 'attack', 'heavy'],
  },
  swarm_spitter: {
    name: '酸液喷吐虫', hp: 165, atk: 26, def: 6, gold: 36,
    color: '#386641', eyeColor: '#9ef01a', style: 'swarm', helmet: 'carapace', weapon: 'acid', size: 1.0,
    traits: { swarm: true, hatchId: 'swarm_larva', hatchEvery: 2 },
    intents: ['poison', 'hatch', 'heavy'],
  },
  swarm_beetle: {
    name: '铁壳圣甲虫', hp: 205, atk: 25, def: 12, gold: 42,
    color: '#2d4a22', eyeColor: '#ffd166', style: 'swarm', helmet: 'beetlehorn', weapon: 'mandible', size: 1.08,
    traits: { swarm: true, hatchId: 'swarm_larva', hatchEvery: 2 },
    intents: ['shield', 'hatch', 'heavy'],
  },
  swarm_mantis: {
    name: '镰刃螳螂球', hp: 215, atk: 32, def: 8, gold: 46,
    color: '#52b788', eyeColor: '#ffea00', style: 'swarm', helmet: 'carapace', weapon: 'scythe', size: 1.04,
    traits: { swarm: true, hatchId: 'swarm_larva', hatchEvery: 2 },
    intents: ['bleed', 'hatch', 'heavy'],
  },
  swarm_breeder: {
    name: '毒囊育母球', hp: 245, atk: 30, def: 10, gold: 52,
    color: '#5a3a7a', eyeColor: '#9ef01a', style: 'swarm', helmet: 'hivecrown', weapon: 'acid', size: 1.12,
    traits: { swarm: true, hatchId: 'swarm_larva', hatchEvery: 2 },
    intents: ['hatch', 'poison', 'hatch'],
  },
  swarm_guard: {
    name: '虫皇禁卫甲虫', hp: 280, atk: 34, def: 14, gold: 58,
    color: '#1b4332', eyeColor: '#ff9e00', style: 'swarm', helmet: 'beetlehorn', weapon: 'scythe', size: 1.14,
    traits: { swarm: true, hatchId: 'swarm_larva', hatchEvery: 2 },
    intents: ['shield', 'heavy', 'hatch'],
  },
  boss_broodmother: {
    name: '腐巢孵化母虫', hp: 460, atk: 37, def: 11, gold: 120, isBoss: true,
    color: '#3c5a14', eyeColor: '#ccff33', style: 'swarm', helmet: 'hivecrown', weapon: 'acid', size: 1.4,
    traits: { swarm: true, hatchId: 'swarm_larva', hatchEvery: 2 },
    intents: ['hatch', 'heavy', 'poison', 'heavy'],
  },
  boss_hive_queen: {
    name: '暴君虫巢女皇', hp: 720, atk: 46, def: 15, gold: 210, isBoss: true,
    color: '#2b4c14', eyeColor: '#ffbe0b', style: 'swarm', helmet: 'hivecrown', weapon: 'scythe', size: 1.5,
    traits: { swarm: true, hatchId: 'swarm_drone', hatchEvery: 2 },
    intents: ['hatch', 'heavy', 'shield', 'poison'],
  },

  // ===== 第二章：鬼魂降临（高复活率，最多复活 3 次！）=====
  ghost_wisp: {
    name: '游荡冤魂球', hp: 290, atk: 45, def: 11, gold: 64,
    color: '#2a6f97', eyeColor: '#72efdd', style: 'ghost', helmet: 'spirithelm', weapon: 'soulflame', size: 0.96,
    traits: { ghost: true, reviveChance: 0.62, maxRevives: 3, reviveHpPct: 0.45 },
    intents: ['vuln', 'heavy', 'attack'],
  },
  ghost_knight: {
    name: '断头骑士魂', hp: 360, atk: 52, def: 18, gold: 74,
    color: '#1d4e89', eyeColor: '#90e0ef', style: 'ghost', helmet: 'spirithelm', weapon: 'ghostblade', size: 1.08,
    traits: { ghost: true, reviveChance: 0.65, maxRevives: 3, reviveHpPct: 0.48 },
    intents: ['shield', 'heavy', 'attack'],
  },
  ghost_banshee: {
    name: '哭嚎女妖球', hp: 325, atk: 58, def: 13, gold: 78,
    color: '#4361ee', eyeColor: '#e0fbfc', style: 'ghost', helmet: 'spiritcrown', weapon: 'soulflame', size: 1.0,
    traits: { ghost: true, reviveChance: 0.68, maxRevives: 3, reviveHpPct: 0.45 },
    intents: ['vuln', 'heavy', 'heavy'],
  },
  ghost_priest: {
    name: '魂火祭司球', hp: 380, atk: 56, def: 16, gold: 86,
    color: '#3a0ca3', eyeColor: '#72efdd', style: 'ghost', helmet: 'spiritcrown', weapon: 'staff', size: 1.04,
    traits: { ghost: true, reviveChance: 0.68, maxRevives: 3, reviveHpPct: 0.48 },
    intents: ['heal', 'vuln', 'heavy'],
  },
  ghost_reaper: {
    name: '噬魂死神球', hp: 410, atk: 65, def: 17, gold: 94,
    color: '#1b263b', eyeColor: '#00f5d4', style: 'ghost', helmet: 'spirithelm', weapon: 'scythe', size: 1.12,
    traits: { ghost: true, reviveChance: 0.72, maxRevives: 3, reviveHpPct: 0.48 },
    intents: ['bleed', 'heavy', 'heavy'],
  },
  ghost_general: {
    name: '古墓大将魂', hp: 485, atk: 68, def: 23, gold: 105,
    color: '#0d3b66', eyeColor: '#caf0f8', style: 'ghost', helmet: 'spiritcrown', weapon: 'ghostblade', size: 1.16,
    traits: { ghost: true, reviveChance: 0.72, maxRevives: 3, reviveHpPct: 0.5 },
    intents: ['shield', 'heavy', 'vuln'],
  },
  boss_grave_lord: {
    name: '守墓幽冥领主', hp: 840, atk: 72, def: 22, gold: 240, isBoss: true,
    color: '#14213d', eyeColor: '#72efdd', style: 'ghost', helmet: 'spiritcrown', weapon: 'scythe', size: 1.42,
    traits: { ghost: true, reviveChance: 0.78, maxRevives: 3, reviveHpPct: 0.46 },
    intents: ['vuln', 'heavy', 'shield', 'heavy'],
  },
  boss_phantom_duke: {
    name: '永夜冥皇·幽灵大公', hp: 1240, atk: 86, def: 28, gold: 360, isBoss: true,
    color: '#0b132b', eyeColor: '#00f5d4', style: 'ghost', helmet: 'spiritcrown', weapon: 'ghostblade', size: 1.54,
    traits: { ghost: true, reviveChance: 0.84, maxRevives: 3, reviveHpPct: 0.48 },
    intents: ['shield', 'heavy', 'vuln', 'heavy'],
  },

  // ===== 第三章：深渊污染（硬核竞速：回血+高比例累加侵蚀+4/8/12封技+15层无视复活必死！）=====
  abyss_spawn: {
    name: '触须畸变球', hp: 640, atk: 84, def: 24, gold: 118,
    color: '#4a148c', eyeColor: '#e0aaff', style: 'abyss', helmet: 'abysshorns', weapon: 'voidorb', size: 1.04,
    traits: { abyss: true, abyssHealPct: 0.09, abyssStacks: 2, abyssRatio: 0.48 },
    intents: ['abyss', 'heavy', 'attack'],
  },
  abyss_chanter: {
    name: '虚空咏唱球', hp: 620, atk: 92, def: 22, gold: 126,
    color: '#5a189a', eyeColor: '#ff006e', style: 'abyss', helmet: 'abysscrown', weapon: 'staff', size: 1.02,
    traits: { abyss: true, abyssHealPct: 0.1, abyssStacks: 2, abyssRatio: 0.52 },
    intents: ['abyss', 'vuln', 'heavy'],
  },
  abyss_hulk: {
    name: '污染重甲球', hp: 780, atk: 88, def: 34, gold: 138,
    color: '#3c096c', eyeColor: '#c77dff', style: 'abyss', helmet: 'abysshorns', weapon: 'warhammer', size: 1.14,
    traits: { abyss: true, abyssHealPct: 0.1, abyssStacks: 2, abyssRatio: 0.5 },
    intents: ['shield', 'abyss', 'heavy'],
  },
  abyss_eye: {
    name: '疯狂魔眼球', hp: 720, atk: 102, def: 24, gold: 146,
    color: '#240046', eyeColor: '#ff4d6d', style: 'abyss', helmet: 'abysscrown', weapon: 'voidorb', size: 1.08,
    traits: { abyss: true, abyssHealPct: 0.11, abyssStacks: 2, abyssRatio: 0.54 },
    intents: ['abyss', 'heavy', 'vuln'],
  },
  abyss_warden: {
    name: '蚀骨审判球', hp: 850, atk: 106, def: 32, gold: 158,
    color: '#310a5d', eyeColor: '#e0aaff', style: 'abyss', helmet: 'abysshorns', weapon: 'scythe', size: 1.15,
    traits: { abyss: true, abyssHealPct: 0.11, abyssStacks: 2, abyssRatio: 0.55 },
    intents: ['heavy', 'abyss', 'shield'],
  },
  abyss_devourer: {
    name: '裂隙吞噬者', hp: 940, atk: 114, def: 34, gold: 170,
    color: '#1b0633', eyeColor: '#ff006e', style: 'abyss', helmet: 'abysscrown', weapon: 'voidorb', size: 1.18,
    traits: { abyss: true, abyssHealPct: 0.12, abyssStacks: 2, abyssRatio: 0.58 },
    intents: ['abyss', 'heavy', 'abyss'],
  },
  boss_abyss_herald: {
    name: '深渊蚀心使', hp: 1580, atk: 116, def: 34, gold: 390, isBoss: true,
    color: '#240046', eyeColor: '#ff006e', style: 'abyss', helmet: 'abysscrown', weapon: 'staff', size: 1.44,
    traits: { abyss: true, abyssHealPct: 0.1, abyssStacks: 2, abyssRatio: 0.52 },
    intents: ['abyss', 'heavy', 'vuln', 'abyss'],
  },
  boss_abyss_god: {
    name: '深渊古神·克苏鲁之核', hp: 2360, atk: 136, def: 42, gold: 580, isBoss: true,
    color: '#10002b', eyeColor: '#ff4d6d', style: 'abyss', helmet: 'abysscrown', weapon: 'voidorb', size: 1.56,
    traits: { abyss: true, abyssHealPct: 0.11, abyssStacks: 2, abyssRatio: 0.56 },
    intents: ['abyss', 'shield', 'heavy', 'abyss'],
  },

  // ===== 第四章：魔族（随机异常）与血族（高比例吸血，Boss 转化更高！）=====
  demon_fiend: {
    name: '狱火魔族球', hp: 1080, atk: 136, def: 38, gold: 195,
    color: '#9d0208', eyeColor: '#ffbe0b', style: 'demon', helmet: 'demonhorns', weapon: 'greataxe', size: 1.1,
    traits: { demon: true },
    intents: ['demon_hex', 'heavy', 'demon_hex'],
  },
  vamp_baron: {
    name: '血族男爵球', hp: 1150, atk: 140, def: 36, gold: 205,
    color: '#590d22', eyeColor: '#ff4d6d', style: 'vampire', helmet: 'bloodcrown', weapon: 'bloodblade', size: 1.1,
    traits: { vampire: true, vampRatio: 0.72 },
    intents: ['vamp_bite', 'heavy', 'vamp_bite'],
  },
  demon_warlock: {
    name: '诅咒大魔球', hp: 1120, atk: 152, def: 34, gold: 215,
    color: '#6a040f', eyeColor: '#c77dff', style: 'demon', helmet: 'demonhorns', weapon: 'staff', size: 1.08,
    traits: { demon: true },
    intents: ['demon_hex', 'vuln', 'heavy'],
  },
  demon_general: {
    name: '深渊魔将军', hp: 1340, atk: 162, def: 46, gold: 235,
    color: '#7f1d1d', eyeColor: '#ff9e00', style: 'demon', helmet: 'demonhorns', weapon: 'greataxe', size: 1.16,
    traits: { demon: true },
    intents: ['shield', 'demon_hex', 'heavy'],
  },
  vamp_count: {
    name: '嗜血伯爵球', hp: 1380, atk: 170, def: 42, gold: 245,
    color: '#450920', eyeColor: '#ff0054', style: 'vampire', helmet: 'bloodcrown', weapon: 'bloodblade', size: 1.16,
    traits: { vampire: true, vampRatio: 0.85 },
    intents: ['vamp_bite', 'heavy', 'shield'],
  },
  demon_vamp_elite: {
    name: '血魔裁决者', hp: 1520, atk: 180, def: 48, gold: 265,
    color: '#3d0814', eyeColor: '#ff4d6d', style: 'vampire', helmet: 'demonhorns', weapon: 'bloodblade', size: 1.2,
    traits: { demon: true, vampire: true, vampRatio: 0.88 },
    intents: ['demon_hex', 'vamp_bite', 'heavy'],
  },
  boss_blood_duke: {
    name: '猩红血族大公', hp: 2800, atk: 192, def: 52, gold: 680, isBoss: true,
    color: '#590d22', eyeColor: '#ff0054', style: 'vampire', helmet: 'bloodcrown', weapon: 'bloodblade', size: 1.48,
    traits: { vampire: true, vampRatio: 1.1 },
    intents: ['vamp_bite', 'heavy', 'shield', 'vamp_bite'],
  },
  boss_blood_emperor: {
    name: '血月魔祖·炼狱猩红皇', hp: 4050, atk: 222, def: 58, gold: 980, isBoss: true,
    color: '#370617', eyeColor: '#ffbe0b', style: 'vampire', helmet: 'demonhorns', weapon: 'darkblade', size: 1.58,
    traits: { demon: true, vampire: true, vampRatio: 1.25 },
    intents: ['demon_hex', 'vamp_bite', 'heavy', 'vamp_bite'],
  },

  // ===== 第五章：终局（每关 >1 敌人，全员融合虫巢+复活3次+深渊15层+魔族异常+血族吸血！）=====
  fin_hive_wraith: {
    name: '终焉虫魂母球', hp: 1650, atk: 186, def: 48, gold: 320,
    color: '#1b4332', eyeColor: '#9ef01a', style: 'finale', helmet: 'hivecrown', weapon: 'scythe', size: 1.08,
    traits: {
      swarm: true, hatchId: 'swarm_larva', hatchEvery: 3,
      ghost: true, reviveChance: 0.52, maxRevives: 3, reviveHpPct: 0.36,
      abyss: true, abyssHealPct: 0.05, abyssStacks: 1, abyssRatio: 0.38,
      demon: true, vampire: true, vampRatio: 0.55,
    },
    intents: ['hatch', 'demon_hex', 'vamp_bite'],
  },
  fin_abyss_vamp: {
    name: '深渊血月魔卫', hp: 1800, atk: 198, def: 54, gold: 340,
    color: '#3c096c', eyeColor: '#ff4d6d', style: 'finale', helmet: 'bloodcrown', weapon: 'bloodblade', size: 1.12,
    traits: {
      swarm: true, hatchId: 'swarm_larva', hatchEvery: 3,
      ghost: true, reviveChance: 0.55, maxRevives: 3, reviveHpPct: 0.38,
      abyss: true, abyssHealPct: 0.06, abyssStacks: 1, abyssRatio: 0.42,
      demon: true, vampire: true, vampRatio: 0.7,
    },
    intents: ['abyss', 'vamp_bite', 'demon_hex'],
  },
  fin_demon_queen: {
    name: '万灾暗影魔女', hp: 1920, atk: 210, def: 52, gold: 365,
    color: '#590d22', eyeColor: '#e0aaff', style: 'finale', helmet: 'abysscrown', weapon: 'staff', size: 1.14,
    traits: {
      swarm: true, hatchId: 'swarm_larva', hatchEvery: 3,
      ghost: true, reviveChance: 0.58, maxRevives: 3, reviveHpPct: 0.4,
      abyss: true, abyssHealPct: 0.06, abyssStacks: 1, abyssRatio: 0.44,
      demon: true, vampire: true, vampRatio: 0.75,
    },
    intents: ['demon_hex', 'abyss', 'heavy'],
  },
  fin_doom_lord: {
    name: '末日万灾黑骑士', hp: 2120, atk: 220, def: 62, gold: 390,
    color: '#140c24', eyeColor: '#ff9e00', style: 'finale', helmet: 'demonhorns', weapon: 'darkblade', size: 1.18,
    traits: {
      swarm: true, hatchId: 'swarm_larva', hatchEvery: 3,
      ghost: true, reviveChance: 0.58, maxRevives: 3, reviveHpPct: 0.4,
      abyss: true, abyssHealPct: 0.06, abyssStacks: 1, abyssRatio: 0.44,
      demon: true, vampire: true, vampRatio: 0.78,
    },
    intents: ['shield', 'heavy', 'vamp_bite'],
  },
  boss_finale_marshal: {
    name: '终焉万灾大统领', hp: 4200, atk: 238, def: 66, gold: 1100, isBoss: true,
    color: '#240046', eyeColor: '#ffd166', style: 'finale', helmet: 'darkcrown', weapon: 'darkblade', size: 1.5,
    traits: {
      swarm: true, hatchId: 'swarm_larva', hatchEvery: 3,
      ghost: true, reviveChance: 0.62, maxRevives: 3, reviveHpPct: 0.36,
      abyss: true, abyssHealPct: 0.06, abyssStacks: 1, abyssRatio: 0.44,
      demon: true, vampire: true, vampRatio: 0.95,
    },
    intents: ['abyss', 'demon_hex', 'vamp_bite', 'heavy'],
  },
  boss_final_emperor: {
    name: '终焉吞世魔王·哈基米暗影皇', hp: 7200, atk: 268, def: 78, gold: 2500, isBoss: true, isFinal: true,
    color: '#0e031a', eyeColor: '#ff0054', style: 'finale', helmet: 'darkcrown', weapon: 'darkblade', size: 1.66,
    traits: {
      swarm: true, hatchId: 'swarm_larva', hatchEvery: 3,
      ghost: true, reviveChance: 0.68, maxRevives: 3, reviveHpPct: 0.34,
      abyss: true, abyssHealPct: 0.06, abyssStacks: 1, abyssRatio: 0.45,
      demon: true, vampire: true, vampRatio: 1.15,
    },
    intents: ['demon_hex', 'vamp_bite', 'abyss', 'shield', 'ultimate'],
  },
};

// 炼金药水（严格遵守：无净化圣水！仅保留 4 款经典战斗药水，使用不占回合）
window.Hakimi.POTIONS = {
  heal: { id: 'heal', name: '生命药水', icon: '🧪', cost: 35, maxCarry: 5, desc: '立即回复 48% 最大生命（不消耗回合）。' },
  shield: { id: 'shield', name: '铁壁合剂', icon: '🛡️', cost: 40, maxCarry: 5, desc: '立即获得 42% 最大生命护盾（不消耗回合）。' },
  haste: { id: 'haste', name: '迅捷沙漏', icon: '⏳', cost: 50, maxCarry: 3, desc: '全部主动技能冷却立即 -2 回合（不消耗回合）。' },
  fury: { id: 'fury', name: '狂战药剂', icon: '🔥', cost: 50, maxCarry: 3, desc: '本回合所有伤害 +70% 且必定暴击（不消耗回合）。' },
};
