// 哈基米骑士 v30.0 - 6大灾难章节 44 关配置、怪物特性模板与炼金药水（无净化圣水）
window.Hakimi = window.Hakimi || {};

window.Hakimi.CHAPTERS = [
  {
    id: 1,
    key: 'swarm',
    name: '第一章 · 虫族入侵',
    subtitle: '虫卵孵化 · 每回合产卵 · BOSS产3枚BOSS卵 · 拍卵引爆酸爆！',
    mechanicHint: '虫卵链式生态：普虫/幼虫每回合产 1 卵，BOSS 每回合产 3 枚 BOSS 卵（1 回合破壳）；拍碎虫卵立即触发【碎卵酸爆】溅射全场，暴击/控制破卵伤害翻倍并破韧！单场前 12 颗虫卵全额给金。',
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
    subtitle: '亡灵最多复活3次 · 每次复活召唤【幽冥鬼兵】 · 破防/超载可超度！',
    mechanicHint: '👻 强化亡灵生态：鬼魂战死有概率当场复活（单怪最多 3 次），且每次复活立即召唤 1 只无复活次数的【幽冥鬼兵】！处于【BREAK 破防】或【🔥战魂超载】状态下斩杀可直接【✨圣光超度】封印复活！',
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
    subtitle: '炼狱魔族随机6大魔咒含【沉睡/重伤】（G弹反可反弹）· 血族眷族代伤吸血！',
    mechanicHint: '😈🩸 魔血双灾：黑橙炼狱魔族附带【沉睡跳过回合 / 重伤立扣50%最大生命并增伤50%】等随机魔咒，开【🛡️铁壁弹反 G】可将魔咒原样弹回！猩红血族召眷族代伤吸血，用【☠️蚀血毒油/灼烧】触发反噬！',
    groups: [
      {
        name: '第 7 组 · 猩红要塞',
        stages: [
          { name: '狱火魔族球', enemies: ['demon_fiend'] },
          { name: '血族男爵球', enemies: ['vamp_baron'] },
          { name: '诅咒大魔球', enemies: ['demon_warlock'] },
          { name: '【组BOSS】魔血双子·大公与炎魔', isBoss: true, bossType: 'group', enemies: ['boss_blood_duke', 'boss_inferno_lord'] },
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
    subtitle: '万灾合流 · 高穿甲高压死斗 · 终焉王座表结局',
    mechanicHint: '🌌 终局之战：每关敌人均 > 1 且具备高破甲与 BOSS 单击限伤保护，融汇虫巢、复活、深渊侵蚀与魔血沉睡重伤！善用 G 弹反与破防超载方能通关！',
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
  {
    id: 6,
    key: 'sanctum',
    name: '第六章 · 原初星庭',
    subtitle: '【隐藏真结局】4 关终极团本死斗 · 双形态真神 BOSS',
    mechanicHint: '☀️🌑 原初星庭：仅通关终焉王座后解封的真结局隐藏境！真最终 BOSS【原初星神 · 虚伪圣光】每 2 回合切换「☀️圣光态（普伤-50%、吃真伤/破防翻倍）」与「🌑日蚀态（致命蓄力、G弹反可破神眩晕）」！',
    isHidden: true,
    groups: [
      {
        name: '隐藏境 · 原初星庭（真结局 4 关）',
        stages: [
          { name: '【星庭 6-1】圣座枢机双审卫', isBoss: true, bossType: 'group', enemies: ['boss_cardinal_guard', 'boss_cardinal_inquisitor'] },
          { name: '【星庭 6-2】畸变星核熔炉', isBoss: true, bossType: 'group', enemies: ['boss_star_furnace', 'abyss_eye'] },
          { name: '【星庭 6-3】永夜三灾化身', isBoss: true, bossType: 'group', enemies: ['boss_tri_queen', 'boss_tri_duke', 'boss_tri_blood'] },
          { name: '【真·终极BOSS】原初星神 · 虚伪圣光', isBoss: true, bossType: 'true_final', enemies: ['boss_false_dawn'] },
        ],
      },
    ],
  },
];

// =====================================================================
// 全新 5 章纯球体怪物与 Boss 模板（彻底无手脚，靠甲壳/幽火/触须/血翼/王冠做极高辨识度）
// =====================================================================
window.Hakimi.ENEMIES = {
  // ===== 第一章：虫族入侵（v29.0 改回每回合产卵 + 1 回合孵化 + 方案 A 前 12 卵给金软上限！）=====
  swarm_egg: {
    name: '虫族虫卵', hp: 38, atk: 0, def: 1, gold: 8, isEgg: true, hatchInto: 'swarm_larva', hatchTurns: 1,
    color: '#6a994e', eyeColor: '#ccff33', style: 'egg', helmet: 'carapace', weapon: 'mandible', size: 0.72,
    traits: { egg: true }, intents: ['egg_wait'],
  },
  swarm_boss_egg: {
    name: 'BOSS虫卵', hp: 84, atk: 0, def: 4, gold: 16, isEgg: true, isBossEgg: true, hatchInto: 'swarm_adv_larva', hatchTurns: 1,
    color: '#5a189a', eyeColor: '#9ef01a', style: 'boss_egg', helmet: 'hivecrown', weapon: 'mandible', size: 0.86,
    traits: { egg: true, bossEgg: true }, intents: ['egg_wait'],
  },
  swarm_larva: {
    name: '孵化幼体虫', hp: 52, atk: 14, def: 2, gold: 12,
    color: '#70a832', eyeColor: '#d9ff4d', style: 'swarm', helmet: 'carapace', weapon: 'mandible', size: 0.78,
    traits: { swarm: true, eggPerTurn: 1, eggId: 'swarm_egg' }, intents: ['attack', 'heavy'],
  },
  swarm_adv_larva: {
    name: '高级虫族幼虫', hp: 128, atk: 25, def: 7, gold: 28,
    color: '#2d6a4f', eyeColor: '#ffea00', style: 'swarm', helmet: 'beetlehorn', weapon: 'scythe', size: 0.96,
    traits: { swarm: true, eggPerTurn: 2, eggId: 'swarm_egg' }, intents: ['bleed', 'heavy'],
  },
  vamp_thrall: {
    name: '血族眷族', hp: 1120, atk: 165, def: 46, gold: 55, isThrall: true,
    color: '#6b0f2a', eyeColor: '#ff4d6d', style: 'vampire', helmet: 'bloodcrown', weapon: 'bloodblade', size: 0.86,
    traits: { thrall: true }, intents: ['attack', 'heavy'],
  },
  swarm_drone: {
    name: '虫巢工蜂球', hp: 142, atk: 22, def: 6, gold: 32,
    color: '#4f772d', eyeColor: '#b5e48c', style: 'swarm', helmet: 'carapace', weapon: 'stinger', size: 0.98,
    traits: { swarm: true, eggPerTurn: 1, eggId: 'swarm_egg' },
    intents: ['attack', 'heavy', 'hatch'],
  },
  swarm_spitter: {
    name: '酸液喷吐虫', hp: 165, atk: 26, def: 6, gold: 36,
    color: '#386641', eyeColor: '#9ef01a', style: 'swarm', helmet: 'carapace', weapon: 'acid', size: 1.0,
    traits: { swarm: true, eggPerTurn: 1, eggId: 'swarm_egg' },
    intents: ['poison', 'heavy', 'hatch'],
  },
  swarm_beetle: {
    name: '铁壳圣甲虫', hp: 205, atk: 25, def: 12, gold: 42,
    color: '#2d4a22', eyeColor: '#ffd166', style: 'swarm', helmet: 'beetlehorn', weapon: 'mandible', size: 1.08,
    traits: { swarm: true, eggPerTurn: 1, eggId: 'swarm_egg' },
    intents: ['shield', 'heavy', 'hatch'],
  },
  swarm_mantis: {
    name: '镰刃螳螂球', hp: 215, atk: 32, def: 8, gold: 46,
    color: '#52b788', eyeColor: '#ffea00', style: 'swarm', helmet: 'carapace', weapon: 'scythe', size: 1.04,
    traits: { swarm: true, eggPerTurn: 1, eggId: 'swarm_egg' },
    intents: ['bleed', 'heavy', 'hatch'],
  },
  swarm_breeder: {
    name: '毒囊育母球', hp: 245, atk: 30, def: 10, gold: 52,
    color: '#5a3a7a', eyeColor: '#9ef01a', style: 'swarm', helmet: 'hivecrown', weapon: 'acid', size: 1.12,
    traits: { swarm: true, eggPerTurn: 1, eggId: 'swarm_egg' },
    intents: ['poison', 'hatch', 'heavy'],
  },
  swarm_guard: {
    name: '虫皇禁卫甲虫', hp: 280, atk: 34, def: 14, gold: 58,
    color: '#1b4332', eyeColor: '#ff9e00', style: 'swarm', helmet: 'beetlehorn', weapon: 'scythe', size: 1.14,
    traits: { swarm: true, eggPerTurn: 1, eggId: 'swarm_egg' },
    intents: ['shield', 'heavy', 'hatch'],
  },
  boss_broodmother: {
    name: '腐巢孵化母虫', hp: 460, atk: 37, def: 11, gold: 120, isBoss: true,
    color: '#3c5a14', eyeColor: '#ccff33', style: 'swarm', helmet: 'hivecrown', weapon: 'acid', size: 1.4,
    traits: { swarm: true, eggPerTurn: 3, eggId: 'swarm_boss_egg' },
    intents: ['hatch', 'heavy', 'poison', 'heavy'],
  },
  boss_hive_queen: {
    name: '暴君虫巢女皇', hp: 720, atk: 46, def: 15, gold: 210, isBoss: true,
    color: '#2b4c14', eyeColor: '#ffbe0b', style: 'swarm', helmet: 'hivecrown', weapon: 'scythe', size: 1.5,
    traits: { swarm: true, eggPerTurn: 3, eggId: 'swarm_boss_egg' },
    intents: ['hatch', 'heavy', 'shield', 'poison'],
  },

  // ===== 第二章：鬼魂降临（增强：最多复活 5 次，每次复活召唤 1 只无复活次数的【幽冥鬼兵】；破防/超载斩杀可直接超度！）=====
  ghost_soldier: {
    name: '幽冥鬼兵', hp: 145, atk: 34, def: 7, gold: 18, isGhostSoldier: true,
    color: '#235789', eyeColor: '#90e0ef', style: 'ghost', helmet: 'spirithelm', weapon: 'ghostblade', size: 0.84,
    traits: {},
    intents: ['attack', 'heavy'],
  },
  ghost_wisp: {
    name: '游荡冤魂球', hp: 290, atk: 45, def: 11, gold: 64,
    color: '#2a6f97', eyeColor: '#72efdd', style: 'ghost', helmet: 'spirithelm', weapon: 'soulflame', size: 0.96,
    traits: { ghost: true, reviveChance: 0.54, maxRevives: 3, reviveHpPct: 0.4, reviveSummon: 'ghost_soldier' },
    intents: ['vuln', 'heavy', 'attack'],
  },
  ghost_knight: {
    name: '断头骑士魂', hp: 360, atk: 52, def: 18, gold: 74,
    color: '#1d4e89', eyeColor: '#90e0ef', style: 'ghost', helmet: 'spirithelm', weapon: 'ghostblade', size: 1.08,
    traits: { ghost: true, reviveChance: 0.56, maxRevives: 3, reviveHpPct: 0.42, reviveSummon: 'ghost_soldier' },
    intents: ['shield', 'heavy', 'attack'],
  },
  ghost_banshee: {
    name: '哭嚎女妖球', hp: 325, atk: 58, def: 13, gold: 78,
    color: '#4361ee', eyeColor: '#e0fbfc', style: 'ghost', helmet: 'spiritcrown', weapon: 'soulflame', size: 1.0,
    traits: { ghost: true, reviveChance: 0.58, maxRevives: 3, reviveHpPct: 0.4, reviveSummon: 'ghost_soldier' },
    intents: ['vuln', 'heavy', 'heavy'],
  },
  ghost_priest: {
    name: '魂火祭司球', hp: 380, atk: 56, def: 16, gold: 86,
    color: '#3a0ca3', eyeColor: '#72efdd', style: 'ghost', helmet: 'spiritcrown', weapon: 'staff', size: 1.04,
    traits: { ghost: true, reviveChance: 0.58, maxRevives: 3, reviveHpPct: 0.42, reviveSummon: 'ghost_soldier' },
    intents: ['heal', 'vuln', 'heavy'],
  },
  ghost_reaper: {
    name: '噬魂死神球', hp: 410, atk: 65, def: 17, gold: 94,
    color: '#1b263b', eyeColor: '#00f5d4', style: 'ghost', helmet: 'spirithelm', weapon: 'scythe', size: 1.12,
    traits: { ghost: true, reviveChance: 0.62, maxRevives: 3, reviveHpPct: 0.42, reviveSummon: 'ghost_soldier' },
    intents: ['bleed', 'heavy', 'heavy'],
  },
  ghost_general: {
    name: '古墓大将魂', hp: 485, atk: 68, def: 23, gold: 105,
    color: '#0d3b66', eyeColor: '#caf0f8', style: 'ghost', helmet: 'spiritcrown', weapon: 'ghostblade', size: 1.16,
    traits: { ghost: true, reviveChance: 0.62, maxRevives: 3, reviveHpPct: 0.42, reviveSummon: 'ghost_soldier' },
    intents: ['shield', 'heavy', 'vuln'],
  },
  boss_grave_lord: {
    name: '守墓幽冥领主', hp: 840, atk: 72, def: 22, gold: 240, isBoss: true,
    color: '#14213d', eyeColor: '#72efdd', style: 'ghost', helmet: 'spiritcrown', weapon: 'scythe', size: 1.42,
    traits: { ghost: true, reviveChance: 0.66, maxRevives: 3, reviveHpPct: 0.4, reviveSummon: 'ghost_soldier' },
    intents: ['vuln', 'heavy', 'shield', 'heavy'],
  },
  boss_phantom_duke: {
    name: '永夜冥皇·幽灵大公', hp: 1240, atk: 86, def: 28, gold: 360, isBoss: true,
    color: '#0b132b', eyeColor: '#00f5d4', style: 'ghost', helmet: 'spiritcrown', weapon: 'ghostblade', size: 1.54,
    traits: { ghost: true, reviveChance: 0.7, maxRevives: 3, reviveHpPct: 0.4, reviveSummon: 'ghost_soldier' },
    intents: ['shield', 'heavy', 'vuln', 'heavy'],
  },

  // ===== 第三章：深渊污染（v18.0 暴雪难度重塑：强化血攻破甲，防后期 5 回合无脑碾压！）=====
  abyss_spawn: {
    name: '触须畸变球', hp: 920, atk: 112, def: 32, armorPen: 0.16, gold: 128,
    color: '#4a148c', eyeColor: '#e0aaff', style: 'abyss', helmet: 'abysshorns', weapon: 'voidorb', size: 1.04,
    traits: { abyss: true, abyssHealPct: 0.09, abyssStacks: 2, abyssRatio: 0.48 },
    intents: ['abyss', 'heavy', 'attack'],
  },
  abyss_chanter: {
    name: '虚空咏唱球', hp: 900, atk: 124, def: 28, armorPen: 0.18, gold: 136,
    color: '#5a189a', eyeColor: '#ff006e', style: 'abyss', helmet: 'abysscrown', weapon: 'staff', size: 1.02,
    traits: { abyss: true, abyssHealPct: 0.1, abyssStacks: 2, abyssRatio: 0.52 },
    intents: ['abyss', 'vuln', 'heavy'],
  },
  abyss_hulk: {
    name: '污染重甲球', hp: 1180, atk: 118, def: 46, armorPen: 0.16, gold: 148,
    color: '#3c096c', eyeColor: '#c77dff', style: 'abyss', helmet: 'abysshorns', weapon: 'warhammer', size: 1.14,
    traits: { abyss: true, abyssHealPct: 0.1, abyssStacks: 2, abyssRatio: 0.5 },
    intents: ['shield', 'abyss', 'heavy'],
  },
  abyss_eye: {
    name: '疯狂魔眼球', hp: 1080, atk: 136, def: 32, armorPen: 0.2, gold: 156,
    color: '#240046', eyeColor: '#ff4d6d', style: 'abyss', helmet: 'abysscrown', weapon: 'voidorb', size: 1.08,
    traits: { abyss: true, abyssHealPct: 0.11, abyssStacks: 2, abyssRatio: 0.54 },
    intents: ['abyss', 'heavy', 'vuln'],
  },
  abyss_warden: {
    name: '蚀骨审判球', hp: 1280, atk: 144, def: 44, armorPen: 0.2, gold: 168,
    color: '#310a5d', eyeColor: '#e0aaff', style: 'abyss', helmet: 'abysshorns', weapon: 'scythe', size: 1.15,
    traits: { abyss: true, abyssHealPct: 0.11, abyssStacks: 2, abyssRatio: 0.55 },
    intents: ['heavy', 'abyss', 'shield'],
  },
  abyss_devourer: {
    name: '裂隙吞噬者', hp: 1420, atk: 156, def: 46, armorPen: 0.22, gold: 180,
    color: '#1b0633', eyeColor: '#ff006e', style: 'abyss', helmet: 'abysscrown', weapon: 'voidorb', size: 1.18,
    traits: { abyss: true, abyssHealPct: 0.12, abyssStacks: 2, abyssRatio: 0.58 },
    intents: ['abyss', 'heavy', 'abyss'],
  },
  boss_abyss_herald: {
    name: '深渊蚀心使', hp: 2650, atk: 164, def: 48, armorPen: 0.22, maxSingleHitPct: 0.3, gold: 420, isBoss: true,
    color: '#240046', eyeColor: '#ff006e', style: 'abyss', helmet: 'abysscrown', weapon: 'staff', size: 1.44,
    traits: { abyss: true, abyssHealPct: 0.1, abyssStacks: 2, abyssRatio: 0.52 },
    intents: ['abyss', 'heavy', 'ultimate', 'vuln'],
  },
  boss_abyss_god: {
    name: '深渊古神·克苏鲁之核', hp: 4100, atk: 196, def: 58, armorPen: 0.25, maxSingleHitPct: 0.28, gold: 640, isBoss: true,
    color: '#10002b', eyeColor: '#ff4d6d', style: 'abyss', helmet: 'abysscrown', weapon: 'voidorb', size: 1.56,
    traits: { abyss: true, abyssHealPct: 0.11, abyssStacks: 2, abyssRatio: 0.56 },
    intents: ['abyss', 'shield', 'ultimate', 'heavy'],
  },

  // ===== 第四章：黑橙炼狱魔族（6大魔咒含沉睡/重伤）与猩红血族（眷族代伤+狂叠吸血！v18.0 高压重塑！）=====
  demon_fiend: {
    name: '狱火魔族球', hp: 1980, atk: 210, def: 54, armorPen: 0.25, gold: 215,
    color: '#2b1006', eyeColor: '#ff8800', style: 'demon', helmet: 'demonhorns', weapon: 'greataxe', size: 1.1,
    traits: { demon: true },
    intents: ['demon_hex', 'heavy', 'demon_hex'],
  },
  vamp_baron: {
    name: '血族男爵球', hp: 2120, atk: 218, def: 52, armorPen: 0.24, gold: 225,
    color: '#590d22', eyeColor: '#ff4d6d', style: 'vampire', helmet: 'bloodcrown', weapon: 'bloodblade', size: 1.1,
    traits: { vampire: true, vampRatio: 0.72 },
    intents: ['vamp_bite', 'heavy', 'vamp_bite'],
  },
  demon_warlock: {
    name: '诅咒大魔球', hp: 2060, atk: 235, def: 48, armorPen: 0.28, gold: 235,
    color: '#240b18', eyeColor: '#ff9e00', style: 'demon', helmet: 'demonhorns', weapon: 'staff', size: 1.08,
    traits: { demon: true },
    intents: ['demon_hex', 'vuln', 'heavy'],
  },
  demon_general: {
    name: '深渊魔将军', hp: 2480, atk: 252, def: 64, armorPen: 0.28, gold: 255,
    color: '#260d06', eyeColor: '#ff7b00', style: 'demon', helmet: 'demonhorns', weapon: 'greataxe', size: 1.16,
    traits: { demon: true },
    intents: ['shield', 'demon_hex', 'heavy'],
  },
  vamp_count: {
    name: '嗜血伯爵球', hp: 2560, atk: 262, def: 58, armorPen: 0.26, gold: 265,
    color: '#450920', eyeColor: '#ff0054', style: 'vampire', helmet: 'bloodcrown', weapon: 'bloodblade', size: 1.16,
    traits: { vampire: true, vampRatio: 0.85 },
    intents: ['vamp_bite', 'heavy', 'shield'],
  },
  demon_vamp_elite: {
    name: '血魔裁决者', hp: 2820, atk: 278, def: 66, armorPen: 0.3, gold: 285,
    color: '#3d0814', eyeColor: '#ff4d6d', style: 'vampire', helmet: 'demonhorns', weapon: 'bloodblade', size: 1.2,
    traits: { demon: true, vampire: true, vampRatio: 0.88 },
    intents: ['demon_hex', 'vamp_bite', 'heavy'],
  },
  boss_inferno_lord: {
    name: '炼狱炎魔君主', hp: 4100, atk: 288, def: 66, armorPen: 0.3, maxSingleHitPct: 0.28, gold: 560, isBoss: true,
    color: '#1e0904', eyeColor: '#ff7b00', style: 'demon', helmet: 'demonhorns', weapon: 'greataxe', size: 1.42,
    traits: { demon: true },
    intents: ['demon_hex', 'ultimate', 'heavy'],
  },
  boss_blood_duke: {
    name: '猩红血族大公', hp: 4650, atk: 296, def: 72, armorPen: 0.28, maxSingleHitPct: 0.28, gold: 720, isBoss: true,
    color: '#590d22', eyeColor: '#ff0054', style: 'vampire', helmet: 'bloodcrown', weapon: 'bloodblade', size: 1.48,
    traits: { vampire: true, vampRatio: 1.05 },
    intents: ['vamp_bite', 'heavy', 'shield', 'vamp_bite'],
  },
  boss_blood_emperor: {
    name: '血月魔祖·炼狱猩红皇', hp: 8400, atk: 348, def: 84, armorPen: 0.32, maxSingleHitPct: 0.26, gold: 1080, isBoss: true,
    color: '#370617', eyeColor: '#ffbe0b', style: 'vampire', helmet: 'demonhorns', weapon: 'darkblade', size: 1.58,
    traits: { demon: true, vampire: true, vampRatio: 1.2 },
    intents: ['demon_hex', 'vamp_bite', 'ultimate', 'vamp_bite'],
  },

  // ===== 第五章：终局（v18.0 暴雪级终局强度：大幅提血攻+穿甲+BOSS单击保护，逼出弹反/破防/毒油/超载真策略！）=====
  fin_hive_wraith: {
    name: '终焉虫魂母球', hp: 3650, atk: 305, def: 72, armorPen: 0.32, gold: 340,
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
    name: '深渊血月魔卫', hp: 3980, atk: 325, def: 80, armorPen: 0.34, gold: 360,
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
    name: '万灾暗影魔女', hp: 4250, atk: 342, def: 78, armorPen: 0.35, gold: 385,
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
    name: '末日万灾黑骑士', hp: 4680, atk: 358, def: 90, armorPen: 0.36, gold: 410,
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
    name: '终焉万灾大统领', hp: 10500, atk: 388, def: 96, armorPen: 0.36, maxSingleHitPct: 0.25, gold: 1200, isBoss: true,
    color: '#240046', eyeColor: '#ffd166', style: 'finale', helmet: 'darkcrown', weapon: 'darkblade', size: 1.5,
    traits: {
      swarm: true, hatchId: 'swarm_larva', hatchEvery: 3,
      ghost: true, reviveChance: 0.62, maxRevives: 3, reviveHpPct: 0.36,
      abyss: true, abyssHealPct: 0.06, abyssStacks: 1, abyssRatio: 0.44,
      demon: true, vampire: true, vampRatio: 0.9,
    },
    intents: ['abyss', 'demon_hex', 'ultimate', 'vamp_bite'],
  },
  boss_final_emperor: {
    name: '终焉吞世魔王·哈基米暗影皇', hp: 18500, atk: 438, def: 112, armorPen: 0.38, maxSingleHitPct: 0.24, gold: 2800, isBoss: true, isFinal: true,
    color: '#0e031a', eyeColor: '#ff0054', style: 'finale', helmet: 'darkcrown', weapon: 'darkblade', size: 1.66,
    traits: {
      swarm: true, hatchId: 'swarm_larva', hatchEvery: 3,
      ghost: true, reviveChance: 0.45, maxRevives: 2, reviveHpPct: 0.24,
      abyss: true, abyssHealPct: 0.05, abyssStacks: 1, abyssRatio: 0.42,
      demon: true, vampire: true, vampRatio: 0.95,
    },
    intents: ['demon_hex', 'vamp_bite', 'ultimate', 'abyss', 'shield'],
  },

  // ===== 隐藏第六章：《原初星庭》4 关真结局团本死斗（仅通关第 5 章解封！）=====
  boss_cardinal_guard: {
    name: '圣座枢机重盾卫', hp: 11200, atk: 390, def: 128, armorPen: 0.38, maxSingleHitPct: 0.25, gold: 980, isBoss: true,
    color: '#e9eef5', eyeColor: '#ffd166', style: 'sanctum', helmet: 'wingedhelm', weapon: 'towerShield', size: 1.44,
    traits: { sanctumThorns: 0.22 },
    intents: ['shield', 'heavy', 'ultimate'],
  },
  boss_cardinal_inquisitor: {
    name: '圣座红衣审判官', hp: 9800, atk: 430, def: 96, armorPen: 0.42, maxSingleHitPct: 0.25, gold: 980, isBoss: true,
    color: '#8f1d2c', eyeColor: '#fff3b0', style: 'sanctum', helmet: 'popecrown', weapon: 'judgestaff', size: 1.38,
    traits: { demon: true },
    intents: ['demon_hex', 'heavy', 'ultimate'],
  },
  boss_star_furnace: {
    name: '畸变星核熔炉', hp: 21500, atk: 445, def: 118, armorPen: 0.4, maxSingleHitPct: 0.24, gold: 1850, isBoss: true,
    color: '#1b4332', eyeColor: '#9ef01a', style: 'sanctum', helmet: 'alchemisthelm', weapon: 'voidorb', size: 1.58,
    traits: { abyss: true, abyssHealPct: 0.04, abyssStacks: 1, abyssRatio: 0.38, swarm: true, eggPerTurn: 2, eggEvery: 3, eggId: 'swarm_boss_egg' },
    intents: ['abyss', 'shield', 'ultimate', 'hatch'],
  },
  boss_tri_queen: {
    name: '永夜虫皇残影', hp: 8200, atk: 375, def: 88, armorPen: 0.36, maxSingleHitPct: 0.28, gold: 760, isBoss: true,
    color: '#2b4c14', eyeColor: '#ccff33', style: 'swarm', helmet: 'hivecrown', weapon: 'scythe', size: 1.32,
    traits: { swarm: true, eggPerTurn: 2, eggEvery: 3, eggId: 'swarm_boss_egg' },
    intents: ['hatch', 'poison', 'heavy'],
  },
  boss_tri_duke: {
    name: '永夜冥皇残影', hp: 8400, atk: 395, def: 94, armorPen: 0.38, maxSingleHitPct: 0.28, gold: 760, isBoss: true,
    color: '#0b132b', eyeColor: '#00f5d4', style: 'ghost', helmet: 'spiritcrown', weapon: 'ghostblade', size: 1.34,
    traits: { ghost: true, reviveChance: 0.65, maxRevives: 3, reviveHpPct: 0.32, reviveSummon: 'ghost_soldier' },
    intents: ['vuln', 'heavy', 'shield'],
  },
  boss_tri_blood: {
    name: '永夜血魔残影', hp: 8800, atk: 415, def: 92, armorPen: 0.4, maxSingleHitPct: 0.28, gold: 760, isBoss: true,
    color: '#450920', eyeColor: '#ff0054', style: 'vampire', helmet: 'demonhorns', weapon: 'bloodblade', size: 1.34,
    traits: { demon: true, vampire: true, vampRatio: 0.85 },
    intents: ['demon_hex', 'vamp_bite', 'ultimate'],
  },
  boss_false_dawn: {
    name: '原初星神 · 虚伪圣光', hp: 31500, atk: 555, def: 132, armorPen: 0.44, maxSingleHitPct: 0.22, gold: 5000, isBoss: true, isFinal: true, isTrueFinal: true,
    color: '#f8e6b4', eyeColor: '#ffd700', style: 'sanctum', helmet: 'popecrown', weapon: 'judgestaff', size: 1.72,
    traits: { dualStance: true, demon: true, sanctumThorns: 0.18 },
    intents: ['shield', 'heavy', 'ultimate', 'demon_hex'],
  },
};

// =====================================================================
// 敌人专属命名技能库（让每个章节的小怪与 BOSS 都拥有鲜明机制、招式名与酷炫特效！）
// =====================================================================
window.Hakimi.ENEMY_SKILLS = {
  // 虫族专属技能
  swarm_hatch: { name: '虫巢分裂孵化', icon: '🥚', kind: 'hatch', vfx: 'war_horn', color: '#9ef01a', desc: '从甲壳分裂出新虫群增援' },
  acid_barrage: { name: '腐蚀酸液喷射', icon: '🧪', kind: 'attack', mult: 1.25, debuff: 'poison', shredShield: 0.4, vfx: 'fire_blast', color: '#9ef01a', desc: '酸液融化 40% 护盾并施毒' },
  chitin_shell: { name: '甲壳硬化壁垒', icon: '🛡️', kind: 'shield', shieldPct: 0.26, healAllPct: 0.08, vfx: 'shield_slam', color: '#52b788', desc: '厚甲叠盾并为全体虫群微疗' },
  mantis_flurry: { name: '镰刃三连撕裂', icon: '⚡', kind: 'attack', mult: 1.48, hits: 3, debuff: 'bleed', vfx: 'spear_flurry', color: '#ffea00', desc: '3 段疾速镰斩附加流血' },
  queen_decree: { name: '虫皇狂潮号令', icon: '👑', kind: 'queen_decree', mult: 1.35, vfx: 'war_horn', color: '#ccff33', desc: '孵化增援 + 全体虫群狂暴攻击提升！' },

  // 鬼魂专属技能
  wraith_wail: { name: '亡灵哀嚎诅咒', icon: '👻', kind: 'attack', mult: 1.2, debuff: 'vuln', vfx: 'frost_nova', color: '#72efdd', desc: '穿透尖啸挂破甲并削弱护盾' },
  soul_siphon: { name: '幽冥吸魂斩', icon: '💀', kind: 'attack', mult: 1.4, vamp: 0.5, vfx: 'heavy_cleave', color: '#00f5d4', desc: '汲取生魂重斩并回复自身生命' },
  reaper_exec: { name: '死神断魂大镰', icon: '🌙', kind: 'attack', mult: 1.72, debuff: 'bleed', vfx: 'whirlwind', color: '#72efdd', desc: '巨型幽冥镰刀高爆重创' },
  ghost_sanctuary: { name: '冥界鬼火庇护', icon: '🏮', kind: 'shield', shieldPct: 0.3, healAllPct: 0.14, vfx: 'holy_smite', color: '#90e0ef', desc: '全体鬼魂回复并展开幽魂护盾' },

  // 深渊专属技能
  abyss_pulse: { name: '深渊回血侵蚀', icon: '👁️', kind: 'abyss', vfx: 'abyss_curse', color: '#c77dff', desc: '汲取深渊回血并叠加致命侵蚀' },
  void_whisper: { name: '古神疯狂低语', icon: '🌀', kind: 'attack', mult: 1.38, extraErosion: 1, debuff: 'curse', vfx: 'meteor_rain', color: '#e0aaff', desc: '精神重创 + 额外叠加侵蚀与诅咒' },
  eldritch_crush: { name: '裂隙触须碾压', icon: '💥', kind: 'attack', mult: 1.65, shredShield: 0.5, vfx: 'heavy_cleave', color: '#ff006e', desc: '粉碎一半护盾的深渊重压' },
  abyss_barrier: { name: '虚空暗影结界', icon: '🛡️', kind: 'shield', shieldPct: 0.28, extraErosion: 1, vfx: 'shield_slam', color: '#9d4edd', desc: '展开厚盾同时扩散 1 层侵蚀' },

  // 魔族与血族专属技能
  demon_chaos: { name: '炼狱随机魔咒', icon: '😈', kind: 'demon_hex', mult: 1.28, vfx: 'fire_blast', color: '#ff5400', desc: '魔火打击并施加随机冰冻/燃烧/诅咒/中毒' },
  hellfire_nova: { name: '地狱火流星雨', icon: '☄️', kind: 'demon_hex', mult: 1.62, hits: 3, vfx: 'meteor_rain', color: '#ff9e00', desc: '3 段地狱火陨石 + 随机异常' },
  blood_feast: { name: '血月猩红盛宴', icon: '🩸', kind: 'vamp_bite', mult: 1.42, vfx: 'heavy_cleave', color: '#ff0054', desc: '高额猩红撕咬并按高比例疯狂吸血' },
  crimson_flurry: { name: '血刃五连狂噬', icon: '🦇', kind: 'vamp_bite', mult: 1.68, hits: 3, vfx: 'spear_flurry', color: '#ff4d6d', desc: '3 连血刃突刺吸干对手生命' },
  blood_aegis: { name: '猩红血幕护盾', icon: '🛡️', kind: 'shield', shieldPct: 0.3, vfx: 'shield_slam', color: '#d90429', desc: '凝结浓稠血盾抵御爆发' },

  // 第五章终局专属神技
  cataclysm_slash: { name: '终焉灭世神斩', icon: '☠️', kind: 'ultimate', mult: 2.05, shredShield: 0.5, vfx: 'artifact_ult', color: '#ff0054', desc: '劈碎护盾的灭世终极一击！' },
  apocalypse_rain: { name: '万灾天陨审判', icon: '🌌', kind: 'demon_hex', mult: 1.75, hits: 3, extraErosion: 1, vfx: 'meteor_rain', color: '#ffd166', desc: '融合侵蚀、吸血与随机异常的终局轰炸！' },
};

// 自动为全部 5 章怪物与 BOSS 装配专属命名技能 + 血族眷族/终局虫卵特性 + 全局高难平衡校准！
(function bindEnemySkillPoolsAndBalance() {
  const E = window.Hakimi.ENEMIES;
  Object.entries(E).forEach(([id, tpl]) => {
    // 1. 统一补充血族眷族召唤与终局虫族产卵规则
    if (tpl.traits && tpl.traits.vampire && !tpl.isThrall) {
      tpl.traits.summonThrallEvery = 2;
      tpl.traits.thrallBonusVamp = 0.2;
    }
    if (tpl.traits && tpl.traits.swarm) {
      if (!tpl.traits.eggPerTurn) {
        tpl.traits.eggPerTurn = tpl.isBoss ? 3 : 1;
        tpl.traits.eggId = tpl.isBoss ? 'swarm_boss_egg' : 'swarm_egg';
      }
      if (!tpl.traits.eggEvery) tpl.traits.eggEvery = 1;
    }

    // 2. 全局「方案 A · 暗黑压迫感」递增曲线（v29.2：修平 2 章断崖 + 修复 6-3 血魔二次放大 Bug）
    if (!tpl.isEgg && !tpl.isThrall && !tpl.isGhostSoldier) {
      const isTri = id.startsWith('boss_tri_');
      if (isTri) {
        // v30.5 补齐 6-3 永夜三灾化身终局团本压迫感（衔接第 5 章末与 6-1/6-2 强度）
        tpl.hp = Math.round(tpl.hp * 1.42);
        tpl.atk = Math.round(tpl.atk * 1.50);
        if (tpl.gold) tpl.gold = Math.round(tpl.gold * 0.75);
      } else if (tpl.style === 'swarm' || tpl.style === 'ghost') {
        const hpScale = tpl.style === 'swarm' ? (tpl.isBoss ? 1.45 : 1.35) : (tpl.isBoss ? 1.48 : 1.42);
        const atkScale = tpl.style === 'swarm' ? (tpl.isBoss ? 1.25 : 1.28) : (tpl.isBoss ? 1.80 : 1.76);
        const defScale = tpl.style === 'swarm' ? 1.05 : 1.18;
        tpl.armorPen = tpl.style === 'swarm' ? 0 : 0.12;
        tpl.hp = Math.round(tpl.hp * hpScale);
        tpl.atk = Math.round(tpl.atk * atkScale);
        tpl.def = Math.round(tpl.def * defScale);
        // v29.2 金币再平衡：略微抬高第 1~2 章基础金币
        if (tpl.gold) tpl.gold = Math.round(tpl.gold * (tpl.style === 'swarm' ? 1.35 : 1.25));
      } else {
        // 第 3~6 章按硬核压迫感微调（避免玩家 2~3 刀秒怪，鼓励 G 弹反与破韧）
        const lateHp =
          tpl.style === 'abyss' ? 1.88 :
          tpl.style === 'demon' || tpl.style === 'vampire' ? 1.78 :
          tpl.style === 'finale' ? 1.48 :
          1.45; // sanctum
        const lateAtk =
          tpl.style === 'abyss' ? 1.62 :
          tpl.style === 'demon' || tpl.style === 'vampire' ? 1.48 :
          tpl.style === 'finale' ? 1.75 :
          1.85; // sanctum
        tpl.hp = Math.round(tpl.hp * lateHp);
        tpl.atk = Math.round(tpl.atk * lateAtk);
        // v29.2 金币再平衡：略微抬高第 3 章（×1.15），收紧第 5~6 章（×0.75）缓解后期溢出
        if (tpl.gold) {
          if (tpl.style === 'abyss') tpl.gold = Math.round(tpl.gold * 1.15);
          else if (tpl.style === 'finale' || tpl.style === 'sanctum') tpl.gold = Math.round(tpl.gold * 0.75);
        }
      }
    }

    // 3. 绑定技能池（虫卵不攻击，仅倒计时孵化！）
    if (tpl.skillPool) return;
    if (tpl.isEgg) {
      tpl.skillPool = [];
      return;
    }
    if (tpl.isThrall) {
      tpl.skillPool = ['blood_feast', 'blood_aegis'];
      return;
    }
    if (id === 'boss_false_dawn') tpl.skillPool = ['blood_aegis', 'apocalypse_rain', 'cataclysm_slash', 'hellfire_nova'];
    else if (id === 'boss_cardinal_guard') tpl.skillPool = ['blood_aegis', 'eldritch_crush', 'cataclysm_slash'];
    else if (id === 'boss_cardinal_inquisitor') tpl.skillPool = ['demon_chaos', 'hellfire_nova', 'cataclysm_slash'];
    else if (id === 'boss_star_furnace') tpl.skillPool = ['abyss_pulse', 'blood_aegis', 'cataclysm_slash', 'swarm_hatch'];
    else if (id === 'boss_tri_queen') tpl.skillPool = ['queen_decree', 'acid_barrage', 'mantis_flurry'];
    else if (id === 'boss_tri_duke') tpl.skillPool = ['wraith_wail', 'reaper_exec', 'ghost_sanctuary'];
    else if (id === 'boss_tri_blood') tpl.skillPool = ['hellfire_nova', 'blood_feast', 'cataclysm_slash'];
    else if (id === 'boss_final_emperor') tpl.skillPool = ['apocalypse_rain', 'blood_feast', 'abyss_pulse', 'blood_aegis', 'cataclysm_slash'];
    else if (id === 'boss_finale_marshal') tpl.skillPool = ['abyss_pulse', 'apocalypse_rain', 'blood_feast', 'cataclysm_slash'];
    else if (tpl.style === 'finale') tpl.skillPool = ['swarm_hatch', 'demon_chaos', 'blood_feast', 'void_whisper'];
    else if (id === 'boss_hive_queen' || id === 'boss_broodmother') tpl.skillPool = ['queen_decree', 'acid_barrage', 'chitin_shell', 'mantis_flurry'];
    else if (tpl.style === 'swarm') {
      if (id === 'swarm_larva' || id === 'swarm_adv_larva') tpl.skillPool = ['acid_barrage', 'mantis_flurry'];
      else if (id === 'swarm_beetle' || id === 'swarm_guard') tpl.skillPool = ['chitin_shell', 'swarm_hatch', 'mantis_flurry'];
      else if (id === 'swarm_mantis') tpl.skillPool = ['mantis_flurry', 'swarm_hatch', 'acid_barrage'];
      else tpl.skillPool = ['swarm_hatch', 'acid_barrage', 'mantis_flurry'];
    } else if (id === 'boss_phantom_duke' || id === 'boss_grave_lord') tpl.skillPool = ['wraith_wail', 'reaper_exec', 'ghost_sanctuary', 'soul_siphon'];
    else if (tpl.style === 'ghost') {
      if (id === 'ghost_priest' || id === 'ghost_knight') tpl.skillPool = ['ghost_sanctuary', 'soul_siphon', 'wraith_wail'];
      else tpl.skillPool = ['wraith_wail', 'soul_siphon', 'reaper_exec'];
    } else if (id === 'boss_abyss_god' || id === 'boss_abyss_herald') tpl.skillPool = ['abyss_pulse', 'void_whisper', 'abyss_barrier', 'eldritch_crush'];
    else if (tpl.style === 'abyss') tpl.skillPool = ['abyss_pulse', 'void_whisper', 'eldritch_crush'];
    else if (id === 'boss_blood_emperor') tpl.skillPool = ['hellfire_nova', 'crimson_flurry', 'blood_aegis', 'blood_feast'];
    else if (id === 'boss_blood_duke') tpl.skillPool = ['blood_feast', 'crimson_flurry', 'blood_aegis', 'blood_feast'];
    else if (tpl.style === 'vampire') tpl.skillPool = ['blood_feast', 'crimson_flurry', 'blood_aegis'];
    else if (tpl.style === 'demon') tpl.skillPool = ['demon_chaos', 'hellfire_nova', 'eldritch_crush'];
    else tpl.skillPool = ['acid_barrage', 'mantis_flurry'];
  });
})();

// =====================================================================
// 5 大章节黑幕电影过场文案 & 10 大 BOSS 登场霸气台词
// =====================================================================
window.Hakimi.CHAPTER_LORE = {
  swarm: { roman: 'CHAPTER I', title: '虫 族 入 侵', quote: '“边境石桥已被发光菌毯吞没，甲壳在夜雾中分裂苏醒……”' },
  ghost: { roman: 'CHAPTER II', title: '鬼 魂 降 临', quote: '“冷雨浇不灭古墓的魂火，战死的骑士们拒绝安息。”' },
  abyss: { roman: 'CHAPTER III', title: '深 渊 污 染', quote: '“不要凝视裂隙太久——十五息之后，连神佑也无法挽回你的灵魂。”' },
  blood: { roman: 'CHAPTER IV', title: '魔 族 与 血 族', quote: '“猩红血月高悬尖塔，恶魔降下魔咒，血族邀你共赴永夜盛宴。”' },
  finale: { roman: 'FINAL CHAPTER', title: '终 焉 终 局', quote: '“虫巢、幽冥、深渊与血月在此交汇——唯有五阶圣骑可斩破长夜！”' },
  sanctum: { roman: 'HIDDEN ACT VI', title: '原 初 星 庭', quote: '“日蚀背后并非虚空，而是俯瞰人间三百年的虚伪圣光……”' },
};

window.Hakimi.BOSS_QUOTES = {
  boss_broodmother: '“铁壳的旅人啊，来成为吾巢第一批幼体的温床吧！”',
  boss_hive_queen: '“吾乃虫巢女皇！千军万马不过吾一念分裂！”',
  boss_grave_lord: '“踏入坟场者，皆须以亡魂之姿永镇石碑之下！”',
  boss_phantom_duke: '“死亡不过是起点——即便斩落吾三次，永夜仍将归来！”',
  boss_abyss_herald: '“听见侵蚀的低语了吗？你的招式，正逐一归于虚无……”',
  boss_abyss_god: '“十五层深渊降临之时，神明亦将化作尘埃！”',
  boss_blood_duke: '“多么甘甜的骑士鲜血……你砍得越狠，吾愈发不朽！”',
  boss_blood_emperor: '“在血月与炼狱魔焰的圆舞曲中，献上你的头颅吧！”',
  boss_finale_marshal: '“四境灾厄尽归吾旗——凡人，你走不到王座之前！”',
  boss_final_emperor: '“三百年了……证明给我看，你接不接得住这整片坠落的永夜！”',
  boss_cardinal_guard: '“擅闯原初星庭的异端，皆当就地处刑！”',
  boss_star_furnace: '“把你体内的星火还回来，重归禁忌熔岩！”',
  boss_tri_queen: '“三境噩梦合流——跨越三百年的灾厄将彻底吞没你！”',
  boss_false_dawn: '“跪下吧，盛放吾心脏碎片的铁球——竟敢举刃指向造物主？！”',
};

// 炼金药水（严格遵守：无净化圣水！5 款经典战斗药水，使用不占回合）
window.Hakimi.POTIONS = {
  heal: { id: 'heal', name: '生命药水', icon: '🧪', cost: 60, maxCarry: 5, desc: '立即回复 48% 最大生命（不消耗回合）。' },
  shield: { id: 'shield', name: '铁壁合剂', icon: '🛡️', cost: 70, maxCarry: 5, desc: '立即获得 42% 最大生命护盾（不消耗回合）。' },
  haste: { id: 'haste', name: '迅捷沙漏', icon: '⏳', cost: 95, maxCarry: 3, desc: '全部主动技能冷却立即 -2 回合（不消耗回合）。' },
  fury: { id: 'fury', name: '狂战药剂', icon: '🔥', cost: 95, maxCarry: 3, desc: '本回合所有伤害 +70% 且必定暴击（不消耗回合）。' },
  venom: { id: 'venom', name: '蚀血毒油', icon: '☠️', cost: 70, maxCarry: 3, desc: '给全场敌人挂 3 回合【中毒】，专破血族吸血触发【🧪蚀血反噬】！（不占回合）' },
};
