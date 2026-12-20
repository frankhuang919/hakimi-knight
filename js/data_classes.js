// 哈基米骑士 2.0 - 6大初始职业 + 真正独立分叉进化树引擎（全树 720 个独立血统节点，绝不撞车）
window.Hakimi = window.Hakimi || {};

window.Hakimi.CLASSES = {
  heavy: {
    id: 'heavy',
    name: '重骑士',
    role: '巨剑爆发 / 破甲斩杀',
    desc: '佩戴十字军锻铁桶盔的钢铁巨球，挥舞浮空双手大剑碾碎一切防线。',
    color: '#b83227',
    metal: '#94a3b8',
    accent: '#f0b85b',
    eyeColor: '#ffae42',
    helmet: 'greathelm',
    weapon: 'greatsword',
    stats: { hp: 145, atk: 26, def: 9, crit: 12, dodge: 4 },
    passive: {
      name: '重甲蓄势',
      desc: '生命低于 60% 时伤害 +24%；每次释放主动技能获得 12% 最大生命护盾。',
    },
    basic: { name: '重剑斩击', icon: '⚔️', desc: '浮空巨剑重劈，造成 108% 攻击伤害。', mult: 1.08, sfx: 'slash' },
    skills: [
      {
        id: 'heavy_s1', name: '裂甲重劈', icon: '🪓', cd: 2, target: 'single',
        desc: '造成 170% 伤害并附加 2 回合【破甲】（受伤害 +30%）。',
        effect: { dmgMult: 1.7, debuff: { type: 'vuln', turns: 2 }, sfx: 'heavyHit' },
      },
      {
        id: 'heavy_s2', name: '旋风大斩', icon: '🌪️', cd: 3, target: 'all',
        desc: '横扫全场所有敌人造成 140% 伤害，专克虫群与多怪阵型。',
        effect: { dmgMult: 1.4, aoe: true, sfx: 'slash' },
      },
      {
        id: 'heavy_s3', name: '狮心裁决', icon: '💥', cd: 4, target: 'single',
        desc: '造成 240% 伤害；目标血量低于 45% 时额外 +45% 斩杀伤。',
        effect: { dmgMult: 2.4, executePct: 0.45, executeBonus: 0.45, sfx: 'heavyHit' },
      },
    ],
    // 二阶（第1章通关 3条独立血统起点）
    branches: [
      {
        key: 'lord', name: '燃金重誓', tag: '孤锋斩杀线',
        desc: '以残阳重剑立誓，剑脊燃起炽金圣焰，斩杀阈值大幅提升。',
        bonuses: { hp: 50, atk: 14, def: 4, crit: 9 },
        visual: { plume: '#e63946', weaponGlow: '#ffb703', helmTrim: '#ffd166', eyeColor: '#ffd166' },
        skillUpgrade: { index: 2, name: '孤锋断头斩', desc: '造成 285% 伤害，目标半血以下伤害几乎翻倍！', effect: { dmgMult: 2.85, executePct: 0.52, executeBonus: 0.85, sfx: 'heavyHit' } },
        passiveUpgrade: { allDmgBonus: 0.14 },
        subBranches: [
          { key: 'star', name: '碎星锻铁人', tag: '暴击核爆', desc: '星陨铁重铸巨剑，暴击与全体清场毁天灭地。', bonuses: { hp: 75, atk: 22, def: 5, crit: 15 }, visual: { aura: '#ffb703', crown: 'spikes' }, skillUpgrade: { index: 1, name: '星陨回旋斩', desc: '全体 195% 必爆重斩，附加 2 回合【破甲】！', effect: { dmgMult: 1.95, aoe: true, forceCrit: true, debuff: { type: 'vuln', turns: 2 }, sfx: 'heavyHit' } }, passiveUpgrade: { critMultBonus: 0.35 } },
          { key: 'dawn', name: '破晓断钢客', tag: '破晓穿甲', desc: '剑刃缠绕破晓光流，无视 45% 防御直切 Boss 要害。', bonuses: { hp: 80, atk: 24, def: 6, crit: 10 }, visual: { aura: '#ffe66d', crown: 'crest' }, skillUpgrade: { index: 0, name: '破晓断钢劈', desc: '215% 无视 50% 防御伤害，挂 3 回合【破甲】！', effect: { dmgMult: 2.15, armorPen: 0.5, debuff: { type: 'vuln', turns: 3 }, sfx: 'heavyHit' } }, passiveUpgrade: { armorPen: 0.4 } },
          { key: 'king', name: '狮心执剑卿', tag: '护盾重压', desc: '兼顾王族厚甲与巨剑爆发，越打护盾越厚。', bonuses: { hp: 110, atk: 18, def: 10, crit: 8 }, visual: { aura: '#f4a261', crown: 'royal' }, skillUpgrade: { index: 2, name: '狮心余烬斩', desc: '先获 28% 生命护盾，再造成 270%+护盾值 120% 巨伤！', effect: { dmgMult: 2.7, selfShieldPct: 0.28, shieldToDmg: 1.2, sfx: 'heavyHit' } }, passiveUpgrade: { skillShieldPct: 0.12 } },
        ],
      },
      {
        key: 'berserk', name: '赤潮狂骑', tag: '猩红狂战线',
        desc: '走嗜血狂战士之道，每剑附带吸血与撕裂，越残血越疯狂。',
        bonuses: { hp: 42, atk: 16, def: 2, crit: 11 },
        visual: { plume: '#d90429', weaponGlow: '#ff2a54', helmTrim: '#ff758f', eyeColor: '#ff2a54' },
        skillUpgrade: { index: 1, name: '嗜血狂岚', desc: '全体 165% 伤害，回复造成伤害 32% 的生命！', effect: { dmgMult: 1.65, aoe: true, lifesteal: 0.32, sfx: 'heavyHit' } },
        passiveUpgrade: { lifesteal: 0.16, bonusLowHpDmg: 0.16 },
        subBranches: [
          { key: 'reaper', name: '绯刃收割者', tag: '重度流血', desc: '狂刃撕开深红伤口，流血叠伤与吸血拉满。', bonuses: { hp: 80, atk: 23, def: 4, crit: 12 }, visual: { aura: '#d90429', crown: 'horns' }, skillUpgrade: { index: 0, name: '血瀑撕裂斩', desc: '215% 伤害 + 3 回合强【流血】 + 35% 吸血！', effect: { dmgMult: 2.15, dot: { type: 'bleed', turns: 3, mult: 0.55 }, lifesteal: 0.35, sfx: 'slash' } }, passiveUpgrade: { basicBleed: true } },
          { key: 'undying', name: '烬骨不死徒', tag: '锁血反杀', desc: '致命伤触发狂血重生，越濒死伤害越高。', bonuses: { hp: 115, atk: 20, def: 6, crit: 10 }, visual: { aura: '#ff0054', crown: 'spikes' }, skillUpgrade: { index: 2, name: '绝命狂血断', desc: '300% 伤害 + 40% 吸血，自身半血下必爆！', effect: { dmgMult: 3.0, lifesteal: 0.4, forceCrit: true, sfx: 'heavyHit' } }, passiveUpgrade: { cheatDeath: true, bonusLowHpDmg: 0.25 } },
          { key: 'frenzy', name: '狂岚踏雪刃', tag: '极速连斩', desc: '攻势如潮，大幅缩短冷却并连砍多刀。', bonuses: { hp: 75, atk: 22, def: 4, crit: 14 }, visual: { aura: '#ff5400', crown: 'horns' }, skillUpgrade: { index: 1, name: '猩红三连岚', desc: '3 段旋风横扫全体总计 220% 伤害并附带 25% 吸血！', effect: { dmgMult: 2.2, hits: 3, aoe: true, lifesteal: 0.25, sfx: 'slash' } }, passiveUpgrade: { cdReduce: 1 } },
        ],
      },
      {
        key: 'exec', name: '铁刑裁断者', tag: '震慑重锤线',
        desc: '走铁血重装控制之道，重劈自带震慑眩晕，硬如移动堡垒。',
        bonuses: { hp: 70, atk: 11, def: 8, crit: 5 },
        visual: { plume: '#64748b', weaponGlow: '#90e0ef', helmTrim: '#e2e8f0', eyeColor: '#72efdd' },
        skillUpgrade: { index: 0, name: '碎颅处刑劈', desc: '195% 伤害 + 破甲 + 80% 概率【眩晕】目标 1 回合！', effect: { dmgMult: 1.95, debuff: { type: 'vuln', turns: 2 }, stunChance: 0.8, sfx: 'heavyHit' } },
        passiveUpgrade: { skillShieldPct: 0.1 },
        subBranches: [
          { key: 'jugg', name: '黑铁碾城轮', tag: '防转巨伤', desc: '每点防御都化作巨剑重压，硬抗 Boss 大招。', bonuses: { hp: 120, atk: 16, def: 14, crit: 6 }, visual: { aura: '#48cae4', crown: 'crest' }, skillUpgrade: { index: 1, name: '铁壁碾压波', desc: '全体 175% + 260% 防御伤害，65% 概率【眩晕】！', effect: { dmgMult: 1.75, defToDmg: 2.6, aoe: true, stunChance: 0.65, sfx: 'heavyHit' } }, passiveUpgrade: { turnShieldPct: 0.14 } },
          { key: 'warden', name: '渊锁典狱人', tag: '铁链封控', desc: '沉重枷锁压碎敌阵，高控制高反伤。', bonuses: { hp: 105, atk: 19, def: 11, crit: 8 }, visual: { aura: '#7209b7', crown: 'horns' }, skillUpgrade: { index: 2, name: '死刑断罪击', desc: '275% 伤害 + 100% 必晕 + 自身获得 30% 护盾！', effect: { dmgMult: 2.75, stunChance: 1.0, selfShieldPct: 0.3, sfx: 'heavyHit' } }, passiveUpgrade: { permanentThorns: 0.35 } },
          { key: 'colossus', name: '巨岩负剑俑', tag: '血量转伤', desc: '生命值飙升，普攻和技能皆附带自身最大生命重伤。', bonuses: { hp: 155, atk: 15, def: 11, crit: 6 }, visual: { aura: '#ffd166', crown: 'spikes' }, skillUpgrade: { index: 0, name: '崩岳重劈', desc: '215% 伤害 + 破甲 + 回复 18% 最大生命！', effect: { dmgMult: 2.15, debuff: { type: 'vuln', turns: 2 }, healPct: 0.18, sfx: 'heavyHit' } }, passiveUpgrade: { hpToDmgPct: 0.1 } },
        ],
      },
    ],
  },

  magic: {
    id: 'magic',
    name: '魔法骑士',
    role: '元素爆发 / 灼烧冰控',
    desc: '佩戴秘银符文尖顶全盔的奥术球体，浮空符文法剑牵引烈焰、寒霜与星雷。',
    color: '#2c4cc4',
    metal: '#cbd5e1',
    accent: '#72efdd',
    eyeColor: '#72efdd',
    helmet: 'arcanearmet',
    weapon: 'runeblade',
    stats: { hp: 118, atk: 27, def: 7, crit: 17, dodge: 9 },
    passive: {
      name: '元素共鸣',
      desc: '攻击带异常状态（灼烧/冰冻/破甲/流血）的敌人时伤害 +20% 并回复 4% 生命。',
    },
    basic: { name: '奥术斩', icon: '✨', desc: '挥出无视 25% 防御的魔力剑波，造成 104% 伤害。', mult: 1.04, armorPen: 0.25, sfx: 'magic' },
    skills: [
      {
        id: 'magic_s1', name: '烈焰附魔斩', icon: '🔥', cd: 2, target: 'single',
        desc: '造成 165% 魔法伤害并附加 3 回合【灼烧】。',
        effect: { dmgMult: 1.65, armorPen: 0.25, dot: { type: 'burn', turns: 3, mult: 0.45 }, sfx: 'magic' },
      },
      {
        id: 'magic_s2', name: '极寒冰环', icon: '❄️', cd: 3, target: 'all',
        desc: '冰封全体造成 132% 伤害，70% 概率【冻结】1 回合。',
        effect: { dmgMult: 1.32, aoe: true, armorPen: 0.25, stunChance: 0.7, stunType: 'freeze', sfx: 'magic' },
      },
      {
        id: 'magic_s3', name: '陨星剑阵', icon: '☄️', cd: 4, target: 'all',
        desc: '3 段奥术剑雨轰击全体共造成 220% 伤害并附带【破甲】。',
        effect: { dmgMult: 2.2, hits: 3, aoe: true, armorPen: 0.35, debuff: { type: 'vuln', turns: 2 }, sfx: 'magic' },
      },
    ],
    branches: [
      {
        key: 'pyro', name: '烈焰魔剑士', tag: '焚天引爆线',
        desc: '专注红莲焚火，叠灼烧后引爆毁天灭地的烈焰核爆。',
        bonuses: { hp: 40, atk: 16, def: 3, crit: 10 },
        visual: { plume: '#ff5400', weaponGlow: '#ff9e00', helmTrim: '#ffb703', eyeColor: '#ff9e00' },
        skillUpgrade: { index: 0, name: '焚天爆裂斩', desc: '195% 伤 + 3 回合强灼烧；目标若已灼烧额外引爆 +100% 伤害！', effect: { dmgMult: 1.95, armorPen: 0.35, detonateBurn: 1.0, dot: { type: 'burn', turns: 3, mult: 0.58 }, sfx: 'heavyHit' } },
        passiveUpgrade: { basicBurn: true },
        subBranches: [
          { key: 'phoenix', name: '涅槃余烬鸟', tag: '不死火凤', desc: '火凤护体，致命伤烈焰重生且每回合炙烤全场。', bonuses: { hp: 90, atk: 20, def: 5, crit: 10 }, visual: { aura: '#ff5400', crown: 'crest' }, skillUpgrade: { index: 2, name: '凤翼焚世阵', desc: '全体 265% 火焰重创 + 灼烧 + 回复 25% 生命！', effect: { dmgMult: 2.65, aoe: true, armorPen: 0.45, dot: { type: 'burn', turns: 3, mult: 0.6 }, healPct: 0.25, sfx: 'magic' } }, passiveUpgrade: { cheatDeath: true, turnAoeBurn: true } },
          { key: 'solar', name: '日冕燃灯人', tag: '极致烈焰', desc: '太阳真火无视一半防御，一击烧穿厚甲 Boss。', bonuses: { hp: 65, atk: 26, def: 4, crit: 14 }, visual: { aura: '#ffb703', crown: 'spikes' }, skillUpgrade: { index: 1, name: '日冕爆炎环', desc: '全体 200% 伤害 + 灼烧 + 若目标灼烧直接引爆 85%！', effect: { dmgMult: 2.0, aoe: true, armorPen: 0.5, detonateBurn: 0.85, dot: { type: 'burn', turns: 3, mult: 0.55 }, sfx: 'heavyHit' } }, passiveUpgrade: { armorPen: 0.4, allDmgBonus: 0.16 } },
          { key: 'magma', name: '熔核黑曜客', tag: '火盾反伤', desc: '烈焰铸成熔岩盾甲，攻防一体的炼狱魔剑。', bonuses: { hp: 100, atk: 20, def: 9, crit: 8 }, visual: { aura: '#d00000', crown: 'horns' }, skillUpgrade: { index: 0, name: '熔核炎刃斩', desc: '220% 伤害 + 强灼烧 + 自身获得 28% 生命炎盾！', effect: { dmgMult: 2.2, armorPen: 0.4, dot: { type: 'burn', turns: 3, mult: 0.6 }, selfShieldPct: 0.28, sfx: 'heavyHit' } }, passiveUpgrade: { turnShieldPct: 0.14 } },
        ],
      },
      {
        key: 'frost', name: '寒霜咒剑士', tag: '永冬冰封线',
        desc: '走绝对零度控场之道，冰封敌人回合同时堆起厚重冰盾。',
        bonuses: { hp: 56, atk: 12, def: 6, crit: 8 },
        visual: { plume: '#00b4d8', weaponGlow: '#90e0ef', helmTrim: '#caf0f8', eyeColor: '#90e0ef' },
        skillUpgrade: { index: 1, name: '绝对零度域', desc: '全体 160% 伤害 + 88% 概率【冻结】，并获 26% 生命冰盾！', effect: { dmgMult: 1.6, aoe: true, armorPen: 0.35, stunChance: 0.88, stunType: 'freeze', selfShieldPct: 0.26, sfx: 'magic' } },
        passiveUpgrade: { skillShieldPct: 0.12 },
        subBranches: [
          { key: 'glacier', name: '冰川织镜者', tag: '冰盾核爆', desc: '用冰盾砸碎被冻结的敌人，攻守无懈可击。', bonuses: { hp: 105, atk: 18, def: 10, crit: 8 }, visual: { aura: '#00b4d8', crown: 'crest' }, skillUpgrade: { index: 0, name: '碎冰重刺', desc: '195% + 当前护盾 130% 寒冰巨伤，75% 【冻结】！', effect: { dmgMult: 1.95, shieldToDmg: 1.3, armorPen: 0.4, stunChance: 0.75, stunType: 'freeze', sfx: 'magic' } }, passiveUpgrade: { turnShieldPct: 0.15 } },
          { key: 'blizzard', name: '落雪吟冬人', tag: '连环冰雨', desc: '五段极寒冰锥洗地，专门封死第 5 章多怪军团。', bonuses: { hp: 80, atk: 22, def: 6, crit: 12 }, visual: { aura: '#90e0ef', crown: 'spikes' }, skillUpgrade: { index: 2, name: '永冬冰陨阵', desc: '5 段冰霜陨石共 280% 全体伤 + 破甲 + 65% 冻结！', effect: { dmgMult: 2.8, hits: 5, aoe: true, armorPen: 0.45, debuff: { type: 'vuln', turns: 2 }, stunChance: 0.65, stunType: 'freeze', sfx: 'magic' } }, passiveUpgrade: { allDmgBonus: 0.15 } },
          { key: 'lich', name: '霜魂夜灯客', tag: '吸魂冰刃', desc: '寒冰汲取生命，每次冰霜法术顺带高额吸血。', bonuses: { hp: 90, atk: 21, def: 6, crit: 10 }, visual: { aura: '#7209b7', crown: 'horns' }, skillUpgrade: { index: 1, name: '寒魂虹吸域', desc: '全体 185% 伤 + 85% 冻结 + 38% 伤害吸血！', effect: { dmgMult: 1.85, aoe: true, armorPen: 0.4, stunChance: 0.85, stunType: 'freeze', lifesteal: 0.38, sfx: 'magic' } }, passiveUpgrade: { lifesteal: 0.18 } },
        ],
      },
      {
        key: 'thunder', name: '奥术雷霆骑', tag: '星雷连发线',
        desc: '走极速雷电与时空奥术之道，多段高频暴击 + 冷却狂刷。',
        bonuses: { hp: 44, atk: 15, def: 3, crit: 15 },
        visual: { plume: '#9d4edd', weaponGlow: '#e0aaff', helmTrim: '#72efdd', eyeColor: '#e0aaff' },
        skillUpgrade: { index: 2, name: '九霄雷剑阵', desc: '5 段雷霆剑雨共 265% 全体伤 + 破甲！', effect: { dmgMult: 2.65, hits: 5, aoe: true, armorPen: 0.4, debuff: { type: 'vuln', turns: 2 }, sfx: 'magic' } },
        passiveUpgrade: { critMultBonus: 0.28 },
        subBranches: [
          { key: 'chronos', name: '沙漏司时者', tag: '无限施法', desc: '掌控时间沙漏，所有技能冷却缩减、连发不断。', bonuses: { hp: 75, atk: 20, def: 5, crit: 12, dodge: 10 }, visual: { aura: '#72efdd', crown: 'crest' }, skillUpgrade: { index: 0, name: '时隙双生斩', desc: '2 段 235% 无视 45% 防御伤害，使其他技能冷却 -1！', effect: { dmgMult: 2.35, hits: 2, armorPen: 0.45, reduceOtherCd: 1, sfx: 'magic' } }, passiveUpgrade: { cdReduce: 1 } },
          { key: 'cosmos', name: '星砂抄写员', tag: '极致穿甲', desc: '星河剑光无视 65% 防御，专治高甲终极 Boss。', bonuses: { hp: 70, atk: 26, def: 4, crit: 16 }, visual: { aura: '#4cc9f0', crown: 'spikes' }, skillUpgrade: { index: 2, name: '星河寂灭阵', desc: '6 段星穹剑雨共 310% 无视 65% 防御伤害 + 破甲！', effect: { dmgMult: 3.1, hits: 6, aoe: true, armorPen: 0.65, debuff: { type: 'vuln', turns: 2 }, sfx: 'magic' } }, passiveUpgrade: { armorPen: 0.5 } },
          { key: 'stormlord', name: '惊雷捕风手', tag: '暴击超载', desc: '极高暴击与暴伤，雷电劈下瞬间清场。', bonuses: { hp: 72, atk: 25, def: 4, crit: 20 }, visual: { aura: '#f72585', crown: 'horns' }, skillUpgrade: { index: 1, name: '超载雷环', desc: '全体 210% 必定暴击雷暴 + 60% 麻痹眩晕！', effect: { dmgMult: 2.1, aoe: true, forceCrit: true, stunChance: 0.6, sfx: 'magic' } }, passiveUpgrade: { critMultBonus: 0.45 } },
        ],
      },
    ],
  },

  commander: {
    id: 'commander',
    name: '骑士指挥官',
    role: '召唤军团 / 号令齐射',
    desc: '佩戴皇家鎏金羽冠盔的统帅球体，高举浮空战旗召唤铁盔侍从球万众冲锋。',
    color: '#c99014',
    metal: '#fde68a',
    accent: '#fff3b0',
    eyeColor: '#ffd166',
    helmet: 'royalhelm',
    weapon: 'banner',
    stats: { hp: 136, atk: 26, def: 9, crit: 12, dodge: 6 },
    passive: {
      name: '骑士团荣耀',
      desc: '开战自动带 1 名侍从球入场；每回合末全部侍从追击，每名侍从提供 +10% 减伤！',
    },
    basic: { name: '指挥剑击', icon: '🗡️', desc: '98% 攻击伤害，并号令 1 名侍从立即协击。', mult: 0.98, triggerMinion: true, sfx: 'slash' },
    skills: [
      {
        id: 'cmd_s1', name: '征召侍从', icon: '🚩', cd: 2, target: 'self',
        desc: '召唤 1 名铁盔侍从球（上限 3 名），自身获得 20% 最大生命护盾。',
        effect: { summon: 1, selfShieldPct: 0.2, sfx: 'horn' },
      },
      {
        id: 'cmd_s2', name: '全军冲锋！', icon: '📯', cd: 3, target: 'single',
        desc: '自身 130% 斩击 + 每名侍从追加 80% 攻击力的冲锋！',
        effect: { dmgMult: 1.3, volleyMult: 0.8, sfx: 'horn' },
      },
      {
        id: 'cmd_s3', name: '皇家剑雨齐射', icon: '🏹', cd: 4, target: 'all',
        desc: '全体 140% + 每名侍从额外 +40% 伤害，并回复 16% 生命！',
        effect: { dmgMult: 1.4, minionScaleAll: 0.4, aoe: true, healPct: 0.16, sfx: 'horn' },
      },
    ],
    branches: [
      {
        key: 'marshal', name: '铁卫统帅', tag: '人海禁卫线',
        desc: '扩充侍从编制至 4 名，开战即带重甲亲卫群碾压全场。',
        bonuses: { hp: 58, atk: 11, def: 6, crit: 6 },
        visual: { plume: '#ffd166', weaponGlow: '#ffe66d', helmTrim: '#f4a261', eyeColor: '#ffd166' },
        skillUpgrade: { index: 0, name: '铁卫集结令', desc: '一次召唤 2 名侍从（上限 4 名），获得 26% 生命护盾！', effect: { summon: 2, selfShieldPct: 0.26, sfx: 'horn' } },
        passiveUpgrade: { maxMinions: 4, startMinions: 2 },
        subBranches: [
          { key: 'praetorian', name: '禁卫金翎官', tag: '满编开局', desc: '开局直接 4 名金甲禁卫满编上阵，每回合自动补兵！', bonuses: { hp: 105, atk: 18, def: 9, crit: 8 }, visual: { aura: '#ffd166', crown: 'royal' }, skillUpgrade: { index: 1, name: '禁卫狂潮冲', desc: '自身 175% + 每侍从 135% 毁灭连冲！', effect: { dmgMult: 1.75, volleyMult: 1.35, sfx: 'horn' } }, passiveUpgrade: { maxMinions: 4, startMinions: 4, autoSummon: true } },
          { key: 'phalanx', name: '铁壁方阵长', tag: '绝对铁军', desc: '侍从为你筑起钢铁防线，每回合自动回血叠盾。', bonuses: { hp: 125, atk: 16, def: 12, crit: 6 }, visual: { aura: '#72efdd', crown: 'crest' }, skillUpgrade: { index: 0, name: '神圣总动员', desc: '召唤 2 名侍从 + 32% 护盾 + 回复 22% 生命！', effect: { summon: 2, selfShieldPct: 0.32, healPct: 0.22, sfx: 'horn' } }, passiveUpgrade: { turnShieldPct: 0.14, turnRegenPct: 0.08 } },
          { key: 'bannerlord', name: '残旗执誓人', tag: '人海增伤', desc: '每多 1 名侍从，你的暴击率与全伤害大幅暴涨！', bonuses: { hp: 90, atk: 20, def: 7, crit: 12 }, visual: { aura: '#ff9e00', crown: 'spikes' }, skillUpgrade: { index: 2, name: '万旗齐轰阵', desc: '全体 200% + 每侍从 +55% 伤 + 破甲！', effect: { dmgMult: 2.0, minionScaleAll: 0.55, aoe: true, debuff: { type: 'vuln', turns: 2 }, sfx: 'horn' } }, passiveUpgrade: { minionAuraDmg: 0.16 } },
        ],
      },
      {
        key: 'warlord', name: '战鼓督军', tag: '狂攻冲锋线',
        desc: '战鼓雷鸣，所有侍从化作嗜血精锐，单点爆破 Boss 极快。',
        bonuses: { hp: 46, atk: 15, def: 4, crit: 12 },
        visual: { plume: '#e63946', weaponGlow: '#ff4d6d', helmTrim: '#ffd166', eyeColor: '#ff4d6d' },
        skillUpgrade: { index: 1, name: '雷鸣冲阵', desc: '自身 160% + 每侍从 110% 必爆冲锋！', effect: { dmgMult: 1.6, volleyMult: 1.1, forceCrit: true, sfx: 'horn' } },
        passiveUpgrade: { minionDmgBonus: 0.4 },
        subBranches: [
          { key: 'bloodflag', name: '血旗先锋长', tag: '全军吸血', desc: '自身与侍从全伤害附带 25% 生命偷取！', bonuses: { hp: 85, atk: 22, def: 6, crit: 12 }, visual: { aura: '#e63946', crown: 'horns' }, skillUpgrade: { index: 1, name: '血旗死士冲', desc: '自身 185% + 每侍从 125% 伤并附带 35% 吸血！', effect: { dmgMult: 1.85, volleyMult: 1.25, lifesteal: 0.35, sfx: 'horn' } }, passiveUpgrade: { lifesteal: 0.24 } },
          { key: 'centurion', name: '猩红百夫长', tag: '翻倍连冲', desc: '侍从攻击力翻倍且全攻击无视 40% 护甲。', bonuses: { hp: 80, atk: 24, def: 6, crit: 14 }, visual: { aura: '#ff5400', crown: 'spikes' }, skillUpgrade: { index: 2, name: '破阵长矛雨', desc: '全体 210% + 每侍从 +55% 无视 45% 防御重创！', effect: { dmgMult: 2.1, minionScaleAll: 0.55, aoe: true, armorPen: 0.45, sfx: 'horn' } }, passiveUpgrade: { minionDmgBonus: 0.65, armorPen: 0.4 } },
          { key: 'conqueror', name: '征服者督帅', tag: '战鼓瞬发', desc: '所有号令冷却 -1 回合，每回合都在全军冲锋！', bonuses: { hp: 88, atk: 22, def: 6, crit: 12 }, visual: { aura: '#ffd166', crown: 'royal' }, skillUpgrade: { index: 0, name: '急行强征令', desc: '召唤 2 名侍从 + 自身下击必爆（狂暴）+ 20% 护盾！', effect: { summon: 2, selfShieldPct: 0.2, buff: { type: 'fury', turns: 1 }, sfx: 'horn' } }, passiveUpgrade: { cdReduce: 1 } },
        ],
      },
      {
        key: 'tactician', name: '皇家谋士', tag: '投石轰炸线',
        desc: '运筹帷幄，擅长破甲、远程炮火眩晕与后勤治疗。',
        bonuses: { hp: 50, atk: 13, def: 5, crit: 9 },
        visual: { plume: '#4895ef', weaponGlow: '#90e0ef', helmTrim: '#e9c46a', eyeColor: '#72efdd' },
        skillUpgrade: { index: 2, name: '天罗箭阵', desc: '全体 175% + 每侍从 +48% 伤 + 2 回合【破甲】+ 回血 24%！', effect: { dmgMult: 1.75, minionScaleAll: 0.48, aoe: true, debuff: { type: 'vuln', turns: 2 }, healPct: 0.24, sfx: 'horn' } },
        passiveUpgrade: { turnRegenPct: 0.06 },
        subBranches: [
          { key: 'siege', name: '巨炮测绘师', tag: '投石震晕', desc: '呼叫巨型投石机轰炸，大范围眩晕破甲。', bonuses: { hp: 92, atk: 22, def: 6, crit: 10 }, visual: { aura: '#fb8500', crown: 'crest' }, skillUpgrade: { index: 2, name: '巨型投石齐轰', desc: '全体 225% + 每侍从 +55% 伤 + 65% 全体【眩晕】！', effect: { dmgMult: 2.25, minionScaleAll: 0.55, aoe: true, stunChance: 0.65, sfx: 'heavyHit' } }, passiveUpgrade: { allDmgBonus: 0.16 } },
          { key: 'grandvizier', name: '棋局执子客', tag: '谋算连发', desc: '精妙调度让全部技能冷却缩短且全伤害提升。', bonuses: { hp: 82, atk: 21, def: 6, crit: 14 }, visual: { aura: '#4cc9f0', crown: 'spikes' }, skillUpgrade: { index: 1, name: '夹击合围令', desc: '自身 170% + 侍从 105% 冲锋，并使其他技能冷却 -1！', effect: { dmgMult: 1.7, volleyMult: 1.05, reduceOtherCd: 1, sfx: 'horn' } }, passiveUpgrade: { cdReduce: 1 } },
          { key: 'sageking', name: '圆桌守灯人', tag: '不死圣团', desc: '军团自带神佑，每回合高额回复与免死复活。', bonuses: { hp: 115, atk: 18, def: 8, crit: 8 }, visual: { aura: '#fff3b0', crown: 'royal' }, skillUpgrade: { index: 0, name: '圆桌誓约', desc: '召唤 2 名侍从 + 回复 30% 血 + 25% 护盾！', effect: { summon: 2, healPct: 0.3, selfShieldPct: 0.25, sfx: 'heal' } }, passiveUpgrade: { cheatDeath: true, turnRegenPct: 0.09 } },
        ],
      },
    ],
  },

  shield: {
    id: 'shield',
    name: '盾卫',
    role: '铁壁护盾 / 荆棘反伤',
    desc: '佩戴厚重铆钉堡垒面甲盔的钢铁球体，浮空巨型塔盾与钉头锤令敌手寸步难行。',
    color: '#1f7a6f',
    metal: '#94a3b8',
    accent: '#a8dadc',
    eyeColor: '#72efdd',
    helmet: 'bascinet',
    weapon: 'towershield',
    stats: { hp: 162, atk: 23, def: 14, crit: 8, dodge: 3 },
    passive: {
      name: '钢铁壁垒',
      desc: '每回合自动获 14% 最大生命护盾；受击反弹自身【防御×1.8】点反伤；施放高额护盾技可压制 1 层深渊侵蚀。',
    },
    basic: { name: '重锤敲击', icon: '🔨', desc: '102% 攻击 + 125% 防御力附加伤害。', mult: 1.02, defToDmg: 1.25, sfx: 'heavyHit' },
    skills: [
      {
        id: 'shd_s1', name: '绝对防御', icon: '🛡️', cd: 2, target: 'self',
        desc: '获 38% 最大生命护盾 + 2 回合【荆棘】（反弹 50% 所受伤害）。',
        effect: { selfShieldPct: 0.38, buff: { type: 'thorns', turns: 2 }, sfx: 'shield' },
      },
      {
        id: 'shd_s2', name: '盾牌猛击', icon: '💥', cd: 3, target: 'single',
        desc: '135% 攻击 + 当前护盾 115% 猛击伤害，70% 概率【眩晕】！',
        effect: { dmgMult: 1.35, shieldToDmg: 1.15, stunChance: 0.7, sfx: 'heavyHit' },
      },
      {
        id: 'shd_s3', name: '撼地震波', icon: '🌋', cd: 4, target: 'all',
        desc: '全体 140% 攻击 + 240% 防御伤害，并回复 16% 生命！',
        effect: { dmgMult: 1.4, defToDmg: 2.4, aoe: true, healPct: 0.16, sfx: 'heavyHit' },
      },
    ],
    branches: [
      {
        key: 'thorn', name: '荆棘壁垒', tag: '极致反甲线',
        desc: '塔盾布满炼钢倒刺，敌人摸你一下自己先吐血！',
        bonuses: { hp: 70, atk: 9, def: 10, crit: 4 },
        visual: { plume: '#52b788', weaponGlow: '#95d5b2', helmTrim: '#74c69d', eyeColor: '#95d5b2' },
        skillUpgrade: { index: 0, name: '千刺铁壁', desc: '48% 生命护盾 + 3 回合超级【荆棘】（反弹 85%）+ 立即震伤全体 140% 防御！', effect: { selfShieldPct: 0.48, buff: { type: 'thorns', turns: 3 }, aoeDefPulse: 1.4, sfx: 'shield' } },
        passiveUpgrade: { thornsBonus: 0.4, defReflectBonus: 1.4 },
        subBranches: [
          { key: 'mirror', name: '镜渊折光壁', tag: '双倍反弹', desc: '常驻反弹 65% 所受伤害，专治高伤吸血 Boss！', bonuses: { hp: 115, atk: 14, def: 16, crit: 6 }, visual: { aura: '#90e0ef', crown: 'crest' }, skillUpgrade: { index: 0, name: '镜面绝壁', desc: '58% 护盾 + 3 回合【荆棘】+ 全体 200% 防御反震！', effect: { selfShieldPct: 0.58, buff: { type: 'thorns', turns: 3 }, aoeDefPulse: 2.0, sfx: 'shield' } }, passiveUpgrade: { permanentThorns: 0.65, defReflectBonus: 2.0 } },
          { key: 'bloodspike', name: '赤棘铁傀儡', tag: '流血钢刺', desc: '钢刺风暴撕裂全体并附带重度流血与破甲。', bonuses: { hp: 105, atk: 18, def: 13, crit: 8 }, visual: { aura: '#e63946', crown: 'spikes' }, skillUpgrade: { index: 2, name: '钢刺风暴', desc: '全体 195% + 320% 防御伤害 + 重【流血】与【破甲】！', effect: { dmgMult: 1.95, defToDmg: 3.2, aoe: true, dot: { type: 'bleed', turns: 3, mult: 0.52 }, debuff: { type: 'vuln', turns: 2 }, sfx: 'heavyHit' } }, passiveUpgrade: { permanentThorns: 0.4, basicBleed: true } },
          { key: 'bramble', name: '古藤守墓盾', tag: '吸血反伤', desc: '荆棘汲取生命，反伤同时每回合高额回血。', bonuses: { hp: 130, atk: 15, def: 14, crit: 5 }, visual: { aura: '#52b788', crown: 'horns' }, skillUpgrade: { index: 1, name: '荆棘穿心撞', desc: '175% + 140% 护盾伤害 + 35% 吸血 + 85% 眩晕！', effect: { dmgMult: 1.75, shieldToDmg: 1.4, lifesteal: 0.35, stunChance: 0.85, sfx: 'heavyHit' } }, passiveUpgrade: { turnRegenPct: 0.1 } },
        ],
      },
      {
        key: 'fortress', name: '钢铁堡垒', tag: '盾击核弹线',
        desc: '把护盾堆成山岳，再用盾牌猛击把整管护盾拍在 Boss 脸上！',
        bonuses: { hp: 82, atk: 10, def: 9, crit: 6 },
        visual: { plume: '#00b4d8', weaponGlow: '#90e0ef', helmTrim: '#ffd166', eyeColor: '#72efdd' },
        skillUpgrade: { index: 1, name: '堡垒崩山撞', desc: '先补 18% 护盾，再造成 165% + 当前护盾 160% 毁灭重击 + 85% 眩晕！', effect: { selfShieldPct: 0.18, dmgMult: 1.65, shieldToDmg: 1.6, stunChance: 0.85, sfx: 'heavyHit' } },
        passiveUpgrade: { turnShieldPct: 0.1 },
        subBranches: [
          { key: 'aegis', name: '苍穹折光盾', tag: '永动神盾', desc: '每回合白嫖近三分之一生命的神盾，根本打不动！', bonuses: { hp: 145, atk: 14, def: 15, crit: 5 }, visual: { aura: '#00f5d4', crown: 'royal' }, skillUpgrade: { index: 0, name: '叹息星壁', desc: '瞬间获 65% 最大生命护盾 + 回血 22% + 3 回合荆棘！', effect: { selfShieldPct: 0.65, healPct: 0.22, buff: { type: 'thorns', turns: 3 }, sfx: 'shield' } }, passiveUpgrade: { turnShieldPct: 0.16, cheatDeath: true } },
          { key: 'ram', name: '撞城铁犀角', tag: '盾即核弹', desc: '护盾和防御双转化，单发盾击秒杀精英怪！', bonuses: { hp: 115, atk: 20, def: 14, crit: 10 }, visual: { aura: '#ff9f1c', crown: 'horns' }, skillUpgrade: { index: 1, name: '无畏碎城撞', desc: '200% + 185% 护盾 + 260% 防御碾压重击 + 100% 必晕！', effect: { dmgMult: 2.0, shieldToDmg: 1.85, defToDmg: 2.6, stunChance: 1.0, sfx: 'heavyHit' } }, passiveUpgrade: { armorPen: 0.4 } },
          { key: 'citadel', name: '浮岛钟楼守', tag: '极速盾击', desc: '全部防御技能冷却 -1 回合，每回合都能拍盾！', bonuses: { hp: 120, atk: 17, def: 13, crit: 8 }, visual: { aura: '#4895ef', crown: 'crest' }, skillUpgrade: { index: 2, name: '要塞炮火震', desc: '全体 180% + 110% 护盾 + 260% 防御重轰！', effect: { dmgMult: 1.8, shieldToDmg: 1.1, defToDmg: 2.6, aoe: true, sfx: 'heavyHit' } }, passiveUpgrade: { cdReduce: 1 } },
        ],
      },
      {
        key: 'quake', name: '撼地重盾', tag: '震地群控线',
        desc: '重盾砸地引发连环地震，清群怪与群体眩晕堪称一绝。',
        bonuses: { hp: 66, atk: 13, def: 8, crit: 7 },
        visual: { plume: '#e76f51', weaponGlow: '#f4a261', helmTrim: '#e9c46a', eyeColor: '#ffd166' },
        skillUpgrade: { index: 2, name: '裂地大地震', desc: '全体 175% + 320% 防御伤害，65% 全体【眩晕】+ 回血 22%！', effect: { dmgMult: 1.75, defToDmg: 3.2, aoe: true, stunChance: 0.65, healPct: 0.22, sfx: 'heavyHit' } },
        passiveUpgrade: { allDmgBonus: 0.14 },
        subBranches: [
          { key: 'magmaquake', name: '地火燃山俑', tag: '地火焚世', desc: '震地同时喷发岩浆灼烧全场，爆发惊人。', bonuses: { hp: 105, atk: 20, def: 12, crit: 10 }, visual: { aura: '#ff5400', crown: 'horns' }, skillUpgrade: { index: 2, name: '火山喷发震', desc: '全体 210% + 340% 防御 + 强【灼烧】 + 70% 眩晕！', effect: { dmgMult: 2.1, defToDmg: 3.4, aoe: true, dot: { type: 'burn', turns: 3, mult: 0.55 }, stunChance: 0.7, sfx: 'heavyHit' } }, passiveUpgrade: { turnAoeBurn: true } },
          { key: 'titanwall', name: '山骨负碑人', tag: '泰坦重压', desc: '把巨额最大生命直接化为重击伤害。', bonuses: { hp: 165, atk: 16, def: 14, crit: 6 }, visual: { aura: '#ffd166', crown: 'royal' }, skillUpgrade: { index: 1, name: '山岳压顶撞', desc: '210% + 140% 护盾 + 回复 20% 生命 + 必晕！', effect: { dmgMult: 2.1, shieldToDmg: 1.4, healPct: 0.2, stunChance: 1.0, sfx: 'heavyHit' } }, passiveUpgrade: { hpToDmgPct: 0.13 } },
          { key: 'thunderwall', name: '雷鼓镇岳盾', tag: '破甲连震', desc: '雷霆护盾轰击附带破甲与冷却缩减。', bonuses: { hp: 110, atk: 20, def: 12, crit: 12 }, visual: { aura: '#4cc9f0', crown: 'spikes' }, skillUpgrade: { index: 0, name: '雷盾爆冲', desc: '获 45% 护盾 + 全体 200% 防御雷震 + 破甲！', effect: { selfShieldPct: 0.45, aoeDefPulse: 2.0, debuff: { type: 'vuln', turns: 2 }, sfx: 'shield' } }, passiveUpgrade: { cdReduce: 1 } },
        ],
      },
    ],
  },

  spear: {
    id: 'spear',
    name: '长矛骑士',
    role: '高速连刺 / 破甲必爆',
    desc: '佩戴比武尖喙双翼铁盔的疾风球体，浮空螺旋骑枪贯穿万甲、枪枪见血。',
    color: '#0077a8',
    metal: '#e2e8f0',
    accent: '#caf0f8',
    eyeColor: '#90e0ef',
    helmet: 'hounskull',
    weapon: 'lance',
    stats: { hp: 126, atk: 30, def: 7, crit: 20, dodge: 15 },
    passive: {
      name: '破阵枪意',
      desc: '全攻击无视 34% 防御；暴击时全部主动技能冷却 -1 回合（每回合限 1 次）！',
    },
    basic: { name: '迅捷突刺', icon: '🔱', desc: '112% 伤害，本次额外 +22% 暴击率。', mult: 1.12, bonusCrit: 22, sfx: 'pierce' },
    skills: [
      {
        id: 'spr_s1', name: '暴雨连刺', icon: '⚡', cd: 2, target: 'single',
        desc: '疾刺 3 枪总计 175% 伤害，每段独立暴击！',
        effect: { dmgMult: 1.75, hits: 3, sfx: 'pierce' },
      },
      {
        id: 'spr_s2', name: '穿云冲锋', icon: '💨', cd: 3, target: 'all',
        desc: '贯穿全体造成 150% 伤害 + 2 回合【流血】+ 2 回合闪避 +32%。',
        effect: { dmgMult: 1.5, aoe: true, dot: { type: 'bleed', turns: 2, mult: 0.4 }, buff: { type: 'evade', turns: 2 }, sfx: 'pierce' },
      },
      {
        id: 'spr_s3', name: '龙牙贯穿', icon: '🐉', cd: 4, target: 'single',
        desc: '必定暴击！造成 235% 无视 60% 防御的穿心伤害！',
        effect: { dmgMult: 2.35, armorPen: 0.6, forceCrit: true, sfx: 'pierce' },
      },
    ],
    branches: [
      {
        key: 'wind', name: '疾风龙骑', tag: '无影闪避线',
        desc: '身法如电，五连枪暴雨倾泻，高闪避加闪避反击让敌人抓狂。',
        bonuses: { hp: 40, atk: 14, def: 3, crit: 12, dodge: 12 },
        visual: { plume: '#48cae4', weaponGlow: '#90e0ef', helmTrim: '#caf0f8', eyeColor: '#72efdd' },
        skillUpgrade: { index: 0, name: '五连疾风枪', desc: '疾刺 5 枪共 220% 伤害 + 回复 12% 生命！', effect: { dmgMult: 2.2, hits: 5, healPct: 0.12, sfx: 'pierce' } },
        passiveUpgrade: { dodgeBonus: 10 },
        subBranches: [
          { key: 'phantom', name: '折风影翎枪', tag: '闪避反杀', desc: '闪避超高且每次闪避自动反刺 120% 暴击重伤！', bonuses: { hp: 75, atk: 20, def: 4, crit: 15, dodge: 18 }, visual: { aura: '#48cae4', crown: 'crest' }, skillUpgrade: { index: 1, name: '折风飓羽枪', desc: '全体 215% + 破甲 + 2 回合高闪避！', effect: { dmgMult: 2.15, aoe: true, debuff: { type: 'vuln', turns: 2 }, buff: { type: 'evade', turns: 2 }, sfx: 'pierce' } }, passiveUpgrade: { dodgeCounter: 1.2 } },
          { key: 'gale', name: '苍雷追星骑', tag: '狂暴连刺', desc: '七连疾枪 + 暴击 60% 概率立刻清冷却！', bonuses: { hp: 72, atk: 22, def: 4, crit: 18, dodge: 10 }, visual: { aura: '#72efdd', crown: 'spikes' }, skillUpgrade: { index: 0, name: '苍雷七连刺', desc: '7 枪狂风总计 270% 伤害 + 破甲！', effect: { dmgMult: 2.7, hits: 7, debuff: { type: 'vuln', turns: 2 }, sfx: 'pierce' } }, passiveUpgrade: { cdResetChance: 0.6 } },
          { key: 'skyknight', name: '云隙流星翎', tag: '空降暴杀', desc: '高暴伤加群体贯穿，专克虫巢和终局多怪。', bonuses: { hp: 80, atk: 24, def: 5, crit: 16, dodge: 10 }, visual: { aura: '#ffd166', crown: 'royal' }, skillUpgrade: { index: 2, name: '天穹流星枪', desc: '全体 255% 必定暴击贯穿重创！', effect: { dmgMult: 2.55, aoe: true, armorPen: 0.7, forceCrit: true, sfx: 'pierce' } }, passiveUpgrade: { critMultBonus: 0.45 } },
        ],
      },
      {
        key: 'saint', name: '贯日晷锋', tag: '极致穿甲线',
        desc: '一枪破万法，彻底无视敌方护甲与护盾，专斩铁桶 Boss。',
        bonuses: { hp: 46, atk: 17, def: 4, crit: 11, dodge: 5 },
        visual: { plume: '#ffd166', weaponGlow: '#fff3b0', helmTrim: '#ffb703', eyeColor: '#ffd166' },
        skillUpgrade: { index: 2, name: '绝尘穿甲重伤枪', desc: '必爆！285% 完全无视防御与护盾的穿透重击！', effect: { dmgMult: 2.85, armorPen: 1.0, ignoreShield: true, forceCrit: true, sfx: 'pierce' } },
        passiveUpgrade: { armorPen: 0.35 },
        subBranches: [
          { key: 'longinus', name: '贯星朗基努', tag: '100%穿甲重伤', desc: '所有攻击 100% 无视防御和护盾！', bonuses: { hp: 82, atk: 26, def: 5, crit: 16, dodge: 6 }, visual: { aura: '#ffd700', crown: 'royal' }, skillUpgrade: { index: 2, name: '坠星贯日枪', desc: '必爆！340% 无视防盾重创 + 80% 眩晕！', effect: { dmgMult: 3.4, armorPen: 1.0, ignoreShield: true, forceCrit: true, stunChance: 0.8, sfx: 'heavyHit' } }, passiveUpgrade: { armorPen: 1.0, ignoreShield: true } },
          { key: 'valkyrie', name: '誓羽女武骑', tag: '半血斩杀', desc: '多段破甲斩杀，连刺越残血伤害越高。', bonuses: { hp: 85, atk: 24, def: 6, crit: 18, dodge: 8 }, visual: { aura: '#ff9e00', crown: 'crest' }, skillUpgrade: { index: 0, name: '落羽六连枪', desc: '6 枪总计 265% 无视 60% 防御，半血下再 +45% 斩杀伤！', effect: { dmgMult: 2.65, hits: 6, armorPen: 0.6, executePct: 0.5, executeBonus: 0.45, sfx: 'pierce' } }, passiveUpgrade: { allDmgBonus: 0.18 } },
          { key: 'dragonslayer', name: '折角屠龙客', tag: '一枪秒杀', desc: '暴伤极端堆高，一发龙牙贯穿打出天文数字。', bonuses: { hp: 90, atk: 28, def: 6, crit: 16, dodge: 5 }, visual: { aura: '#e63946', crown: 'horns' }, skillUpgrade: { index: 1, name: '屠龙破军冲', desc: '全体 220% 无视 70% 防御 + 破甲！', effect: { dmgMult: 2.2, aoe: true, armorPen: 0.7, debuff: { type: 'vuln', turns: 2 }, sfx: 'pierce' } }, passiveUpgrade: { critMultBonus: 0.55 } },
        ],
      },
      {
        key: 'crimson', name: '猩红魔枪', tag: '嗜血流血线',
        desc: '倒刺长枪撕裂血肉，高吸血与剧烈流血续航极强。',
        bonuses: { hp: 50, atk: 15, def: 4, crit: 10, dodge: 7 },
        visual: { plume: '#d90429', weaponGlow: '#ff4d6d', helmTrim: '#ff758f', eyeColor: '#ff4d6d' },
        skillUpgrade: { index: 1, name: '血樱穿刺阵', desc: '全体 185% + 3 回合重【流血】+ 32% 吸血！', effect: { dmgMult: 1.85, aoe: true, dot: { type: 'bleed', turns: 3, mult: 0.58 }, lifesteal: 0.32, sfx: 'pierce' } },
        passiveUpgrade: { lifesteal: 0.16, basicBleed: true },
        subBranches: [
          { key: 'vamp_lance', name: '血月饮露枪', tag: '不死吸血', desc: '全伤 30% 吸血加免死复活，和第 4 章血族对吸不虚！', bonuses: { hp: 95, atk: 24, def: 6, crit: 14, dodge: 8 }, visual: { aura: '#d90429', crown: 'horns' }, skillUpgrade: { index: 2, name: '猩红嗜血贯', desc: '必爆 295% 无视 60% 防御 + 45% 吸血！', effect: { dmgMult: 2.95, armorPen: 0.6, forceCrit: true, lifesteal: 0.45, sfx: 'pierce' } }, passiveUpgrade: { lifesteal: 0.28, cheatDeath: true } },
          { key: 'thorn_lance', name: '赤棘狂枪', tag: '流血爆伤', desc: '多段连刺每枪叠加恐怖流血与吸血。', bonuses: { hp: 82, atk: 24, def: 5, crit: 16, dodge: 8 }, visual: { aura: '#ff0054', crown: 'spikes' }, skillUpgrade: { index: 0, name: '赤棘五连刺', desc: '5 枪 240% + 重【流血】+ 25% 吸血！', effect: { dmgMult: 2.4, hits: 5, dot: { type: 'bleed', turns: 3, mult: 0.6 }, lifesteal: 0.25, sfx: 'pierce' } }, passiveUpgrade: { critMultBonus: 0.35 } },
          { key: 'reaper_lance', name: '绝命收割枪', tag: '极速冷却', desc: '冷却 -1 回合，血樱与龙牙轮番轰炸。', bonuses: { hp: 85, atk: 23, def: 5, crit: 15, dodge: 10 }, visual: { aura: '#9d0208', crown: 'crest' }, skillUpgrade: { index: 1, name: '腥风收割阵', desc: '全体 210% + 重【流血】+ 破甲 + 30% 吸血！', effect: { dmgMult: 2.1, aoe: true, dot: { type: 'bleed', turns: 3, mult: 0.55 }, debuff: { type: 'vuln', turns: 2 }, lifesteal: 0.3, sfx: 'pierce' } }, passiveUpgrade: { cdReduce: 1 } },
        ],
      },
    ],
  },

  paladin: {
    id: 'paladin',
    name: '圣骑士',
    role: '圣光治愈 / 神圣审判',
    desc: '佩戴圣殿金翼全盔的神圣球体，浮空圣光战锤庇佑不屈、降下烈日天罚。',
    color: '#d9a441',
    metal: '#fff8d6',
    accent: '#ffffff',
    eyeColor: '#fff3b0',
    helmet: 'wingedhelm',
    weapon: 'warhammer',
    stats: { hp: 142, atk: 24, def: 10, crit: 12, dodge: 5 },
    passive: {
      name: '圣光庇佑',
      desc: '每回合末自动回 8% 最大生命；所有溢出治疗 100% 转化为圣光护盾！',
    },
    basic: { name: '圣锤惩击', icon: '🔨', desc: '104% 伤害，并回复 7% 最大生命。', mult: 1.04, healPct: 0.07, sfx: 'heavyHit' },
    skills: [
      {
        id: 'pal_s1', name: '圣疗术', icon: '✨', cd: 2, target: 'self',
        desc: '回复 35% 最大生命（溢出转圣盾）+ 14% 护盾，并净化异常状态（不清除深渊侵蚀）。',
        effect: { healPct: 0.35, selfShieldPct: 0.14, cleanse: true, sfx: 'heal' },
      },
      {
        id: 'pal_s2', name: '神圣审判', icon: '⚖️', cd: 3, target: 'single',
        desc: '195% 神圣重锤伤害 + 2 回合【破甲】+ 回复 15% 生命。',
        effect: { dmgMult: 1.95, debuff: { type: 'vuln', turns: 2 }, healPct: 0.15, sfx: 'heavyHit' },
      },
      {
        id: 'pal_s3', name: '天罚圣域', icon: '☀️', cd: 4, target: 'all',
        desc: '全体 168% 圣焰伤害 + 3 回合【灼烧】+ 22% 护盾。',
        effect: { dmgMult: 1.68, aoe: true, dot: { type: 'burn', turns: 3, mult: 0.45 }, selfShieldPct: 0.22, sfx: 'magic' },
      },
    ],
    branches: [
      {
        key: 'inquisitor', name: '圣光审判官', tag: '神圣核爆线',
        desc: '舍弃温柔化作铁血裁决，光锤砸下兼具破晓穿甲与强控。',
        bonuses: { hp: 46, atk: 16, def: 4, crit: 12 },
        visual: { plume: '#ffbe0b', weaponGlow: '#ff9e00', helmTrim: '#ffffff', eyeColor: '#ffbe0b' },
        skillUpgrade: { index: 1, name: '大审判重锤', desc: '255% 无视 40% 防御重击 + 破甲 + 75% 眩晕！', effect: { dmgMult: 2.55, armorPen: 0.4, debuff: { type: 'vuln', turns: 2 }, stunChance: 0.75, healPct: 0.16, sfx: 'heavyHit' } },
        passiveUpgrade: { allDmgBonus: 0.16 },
        subBranches: [
          { key: 'zealot', name: '白焰敲钟人', tag: '圣光爆发', desc: '全攻击无视 55% 防御 + 超高暴伤，一锤定音！', bonuses: { hp: 82, atk: 26, def: 6, crit: 18 }, visual: { aura: '#ff9e00', crown: 'spikes' }, skillUpgrade: { index: 1, name: '终焉光锤裁决', desc: '310% 无视 60% 防御必爆重击 + 必晕！', effect: { dmgMult: 3.1, armorPen: 0.6, forceCrit: true, stunChance: 1.0, healPct: 0.18, sfx: 'heavyHit' } }, passiveUpgrade: { armorPen: 0.55, critMultBonus: 0.45 } },
          { key: 'solaris', name: '烈阳焚香客', tag: '烈日清场', desc: '天罚圣域威力狂飙，每回合圣焰灼烧全场。', bonuses: { hp: 90, atk: 24, def: 7, crit: 14 }, visual: { aura: '#ffd700', crown: 'royal' }, skillUpgrade: { index: 2, name: '烈阳净世域', desc: '全体 255% 伤 + 强灼烧 + 破甲 + 回血 24%！', effect: { dmgMult: 2.55, aoe: true, dot: { type: 'burn', turns: 3, mult: 0.6 }, debuff: { type: 'vuln', turns: 2 }, healPct: 0.24, sfx: 'magic' } }, passiveUpgrade: { turnAoeBurn: true } },
          { key: 'archon', name: '破晓司晨人', tag: '光速冷却', desc: '技能冷却 -1 回合，审判与天罚无缝衔接！', bonuses: { hp: 88, atk: 23, def: 7, crit: 14 }, visual: { aura: '#72efdd', crown: 'crest' }, skillUpgrade: { index: 0, name: '圣光新星', desc: '回血 42% + 净化异常 + 炸伤全体 175% 伤害！', effect: { healPct: 0.42, cleanse: true, dmgMult: 1.75, aoe: true, sfx: 'heal' } }, passiveUpgrade: { cdReduce: 1 } },
        ],
      },
      {
        key: 'dawn', name: '晨曦圣卫', tag: '不死奶盾线',
        desc: '溢出治疗化作无尽圣光盾墙，越挨打越稳健。',
        bonuses: { hp: 74, atk: 10, def: 8, crit: 5 },
        visual: { plume: '#90e0ef', weaponGlow: '#caf0f8', helmTrim: '#ffd166', eyeColor: '#90e0ef' },
        skillUpgrade: { index: 0, name: '晨曦恩典', desc: '回血 50%（溢出转盾）+ 28% 护盾 + 净化异常！', effect: { healPct: 0.5, selfShieldPct: 0.28, cleanse: true, sfx: 'heal' } },
        passiveUpgrade: { turnRegenPct: 0.07 },
        subBranches: [
          { key: 'templar', name: '圣殿敲锤人', tag: '圣盾砸人', desc: '把溢出的巨额圣盾直接砸成爆炸伤害！', bonuses: { hp: 115, atk: 18, def: 12, crit: 8 }, visual: { aura: '#90e0ef', crown: 'crest' }, skillUpgrade: { index: 1, name: '圣盾裁决锤', desc: '220% + 当前护盾 150% 圣光重锤 + 必晕！', effect: { dmgMult: 2.2, shieldToDmg: 1.5, stunChance: 1.0, healPct: 0.18, sfx: 'heavyHit' } }, passiveUpgrade: { turnShieldPct: 0.14 } },
          { key: 'archangel', name: '炽羽执翼者', tag: '神佑复活', desc: '自带免死神佑 + 每次攻击附带最大生命重伤！', bonuses: { hp: 145, atk: 18, def: 12, crit: 8 }, visual: { aura: '#ffffff', crown: 'royal' }, skillUpgrade: { index: 2, name: '六翼礼赞歌', desc: '全体 225% 伤 + 回血 35%（溢出转盾）！', effect: { dmgMult: 2.25, aoe: true, healPct: 0.35, sfx: 'heal' } }, passiveUpgrade: { cheatDeath: true, hpToDmgPct: 0.12 } },
          { key: 'beacon', name: '永恒晨星灯', tag: '反伤奶盾', desc: '高额回血叠加反伤荆棘，打不死还能弹死敌手。', bonuses: { hp: 130, atk: 16, def: 13, crit: 6 }, visual: { aura: '#ffd166', crown: 'spikes' }, skillUpgrade: { index: 0, name: '晨星庇护壁', desc: '回血 55% + 35% 护盾 + 3 回合【荆棘】！', effect: { healPct: 0.55, selfShieldPct: 0.35, buff: { type: 'thorns', turns: 3 }, cleanse: true, sfx: 'heal' } }, passiveUpgrade: { permanentThorns: 0.45 } },
        ],
      },
      {
        key: 'crusader', name: '惩戒十字军', tag: '圣焰反击线',
        desc: '手持烈焰战锤冲锋陷阵，圣火灼烧与荆棘反击齐飞。',
        bonuses: { hp: 58, atk: 14, def: 6, crit: 9 },
        visual: { plume: '#e63946', weaponGlow: '#ff5400', helmTrim: '#ffd166', eyeColor: '#ff9e00' },
        skillUpgrade: { index: 2, name: '红莲圣火狱', desc: '全体 210% + 3 回合强【灼烧】+ 2 回合【荆棘】+ 24% 护盾！', effect: { dmgMult: 2.1, aoe: true, dot: { type: 'burn', turns: 3, mult: 0.58 }, buff: { type: 'thorns', turns: 2 }, selfShieldPct: 0.24, sfx: 'magic' } },
        passiveUpgrade: { basicBurn: true },
        subBranches: [
          { key: 'seraph', name: '烬羽燃灯骑', tag: '圣火引爆', desc: '引爆圣焰造成恐怖爆发，同时高额吸血。', bonuses: { hp: 95, atk: 24, def: 8, crit: 12 }, visual: { aura: '#ff5400', crown: 'crest' }, skillUpgrade: { index: 1, name: '炽火惩戒锤', desc: '240% 伤 + 目标灼烧额外引爆 +100% + 30% 吸血！', effect: { dmgMult: 2.4, detonateBurn: 1.0, lifesteal: 0.3, sfx: 'heavyHit' } }, passiveUpgrade: { lifesteal: 0.2 } },
          { key: 'martyr', name: '孤烛殉道徒', tag: '残血反杀', desc: '血量越低圣火越旺，自带复活与巨额反伤。', bonuses: { hp: 120, atk: 21, def: 10, crit: 10 }, visual: { aura: '#d90429', crown: 'horns' }, skillUpgrade: { index: 0, name: '殉道圣焰爆', desc: '回血 45% + 全体 190% 伤 + 强灼烧！', effect: { healPct: 0.45, dmgMult: 1.9, aoe: true, dot: { type: 'burn', turns: 3, mult: 0.55 }, sfx: 'magic' } }, passiveUpgrade: { cheatDeath: true, permanentThorns: 0.4 } },
          { key: 'sunwarden', name: '圣阳远征军', tag: '攻守全能', desc: '攻防血全线跃升，稳健横推第 4、5 章。', bonuses: { hp: 115, atk: 23, def: 10, crit: 12 }, visual: { aura: '#ffd166', crown: 'royal' }, skillUpgrade: { index: 2, name: '圣阳天降狱', desc: '全体 250% + 灼烧 + 破甲 + 30% 护盾！', effect: { dmgMult: 2.5, aoe: true, dot: { type: 'burn', turns: 3, mult: 0.6 }, debuff: { type: 'vuln', turns: 2 }, selfShieldPct: 0.3, sfx: 'magic' } }, passiveUpgrade: { allDmgBonus: 0.16 } },
        ],
      },
    ],
  },

  alchemist: {
    id: 'alchemist',
    name: '炼金术士',
    role: '专属素材 / 熔炉炼器',
    desc: '佩戴黄铜炼金护目全盔的真理探索者，挥舞沸腾魔药烧瓶，独享战场炼金素材掉落与结算炼金熔炉。',
    color: '#1b7a58',
    metal: '#b08968',
    accent: '#9ef01a',
    eyeColor: '#b5ff4d',
    helmet: 'alchemisthelm',
    weapon: 'alchemyflask',
    stats: { hp: 126, atk: 26, def: 8, crit: 14, dodge: 10 },
    passive: {
      name: '炼金萃取',
      desc: '仅本职业击杀敌人必掉专属炼金素材，并在胜利结算开启【⚗️炼金熔炉】随机刷新配方融出强力道具与秘药！',
    },
    basic: { name: '酸蚀投掷', icon: '🧪', desc: '掷出腐蚀魔药瓶造成 104% 伤害，75% 概率附加 2 回合【中毒】。', mult: 1.04, dotChance: 0.75, dot: { type: 'poison', turns: 2, mult: 0.36 }, sfx: 'magic' },
    skills: [
      {
        id: 'alc_s1', name: '腐蚀炼金瓶', icon: '⚗️', cd: 2, target: 'single',
        desc: '造成 162% 伤害，附加 2 回合【破甲】与 3 回合强【中毒】。',
        effect: { dmgMult: 1.62, debuff: { type: 'vuln', turns: 2 }, dot: { type: 'poison', turns: 3, mult: 0.48 }, sfx: 'magic' },
      },
      {
        id: 'alc_s2', name: '贤者秘药', icon: '🧴', cd: 3, target: 'self',
        desc: '饮下特调贤者秘药：回血 25% + 获 20% 护盾 + 净化常规异常 + 下次攻击【狂暴】！',
        effect: { healPct: 0.25, selfShieldPct: 0.2, cleanse: true, buff: { type: 'fury', turns: 1 }, sfx: 'heal' },
      },
      {
        id: 'alc_s3', name: '贤者之石爆轰', icon: '💥', cd: 4, target: 'all',
        desc: '引爆炼金反应轰炸全体 180% 伤害（每持有 1 种素材额外 +14% 伤）并附加 2 回合【灼烧】！',
        effect: { dmgMult: 1.8, aoe: true, alchemyScale: 0.14, dot: { type: 'burn', turns: 2, mult: 0.45 }, sfx: 'heavyHit' },
      },
    ],
    branches: [
      {
        key: 'plague', name: '毒爆炼金师', tag: '剧毒酸蚀线',
        desc: '提炼致命浓缩炼金毒雾，破甲、中毒与引爆伤害成倍放大。',
        bonuses: { hp: 46, atk: 15, def: 4, crit: 9 },
        visual: { plume: '#70e000', weaponGlow: '#9ef01a', helmTrim: '#ccff33', eyeColor: '#9ef01a' },
        skillUpgrade: { index: 0, name: '王水蚀骨瓶', desc: '造成 205% 无视 40% 防御伤害 + 3 回合【破甲】与强【中毒】！', effect: { dmgMult: 2.05, armorPen: 0.4, debuff: { type: 'vuln', turns: 3 }, dot: { type: 'poison', turns: 3, mult: 0.65 }, sfx: 'magic' } },
        passiveUpgrade: { allDmgBonus: 0.14 },
        subBranches: [
          { key: 'venomlord', name: '青雾调毒人', tag: '全屏毒爆', desc: '所有炼金瓶化作全屏剧毒风暴，专融血族与高血 Boss。', bonuses: { hp: 82, atk: 24, def: 6, crit: 12 }, visual: { aura: '#70e000', crown: 'horns' }, skillUpgrade: { index: 2, name: '真理毒焰大爆', desc: '全体 235% + 每类素材+18% 伤 + 强【中毒】与【灼烧】！', effect: { dmgMult: 2.35, aoe: true, alchemyScale: 0.18, dot: { type: 'poison', turns: 3, mult: 0.68 }, sfx: 'heavyHit' } }, passiveUpgrade: { armorPen: 0.35 } },
          { key: 'acidmelt', name: '蚀界融甲师', tag: '绝对破防', desc: '高浓度炼金酸液直接融穿一切护甲与护盾。', bonuses: { hp: 85, atk: 22, def: 7, crit: 11 }, visual: { aura: '#9ef01a', crown: 'crest' }, skillUpgrade: { index: 0, name: '绝灭王水弹', desc: '235% 无视防御与护盾重击 + 3 回合【破甲】！', effect: { dmgMult: 2.35, armorPen: 0.85, ignoreShield: true, debuff: { type: 'vuln', turns: 3 }, sfx: 'magic' } }, passiveUpgrade: { ignoreShield: true } },
          { key: 'bioleech', name: '血药虹吸者', tag: '毒血双吸', desc: '把炼金毒素转化为源源不断的生命虹吸。', bonuses: { hp: 100, atk: 20, def: 8, crit: 10 }, visual: { aura: '#38b000', crown: 'spikes' }, skillUpgrade: { index: 1, name: '猩红贤者剂', desc: '回血 40% + 获 28% 护盾 + 净化 + 2 回合【狂暴】！', effect: { healPct: 0.4, selfShieldPct: 0.28, cleanse: true, buff: { type: 'fury', turns: 2 }, sfx: 'heal' } }, passiveUpgrade: { lifesteal: 0.2 } },
        ],
      },
      {
        key: 'elixir', name: '贤者药剂师', tag: '秘药续航线',
        desc: '精研不死圣药与护盾合剂，越战越稳，素材产出额外提升。',
        bonuses: { hp: 64, atk: 11, def: 7, crit: 7 },
        visual: { plume: '#00b4d8', weaponGlow: '#72efdd', helmTrim: '#ffd166', eyeColor: '#72efdd' },
        skillUpgrade: { index: 1, name: '永恒长生秘药', desc: '回血 38% + 获 30% 护盾 + 净化异常 + 其他技能 CD-1！', effect: { healPct: 0.38, selfShieldPct: 0.3, cleanse: true, reduceOtherCd: 1, sfx: 'heal' } },
        passiveUpgrade: { turnRegenPct: 0.08, goldBonus: 0.25 },
        subBranches: [
          { key: 'panacea', name: '万灵试药客', tag: '不死圣药', desc: '随身携带复活秘药与海量护盾，打持久战无人能敌。', bonuses: { hp: 125, atk: 18, def: 11, crit: 8 }, visual: { aura: '#72efdd', crown: 'royal' }, skillUpgrade: { index: 1, name: '不死凤凰圣液', desc: '回血 52% + 40% 护盾 + 净化 + 冷却 -1！', effect: { healPct: 0.52, selfShieldPct: 0.4, cleanse: true, reduceOtherCd: 1, sfx: 'heal' } }, passiveUpgrade: { cheatDeath: true, turnShieldPct: 0.12 } },
          { key: 'catalyze', name: '急速催化师', tag: '极速连炸', desc: '大幅压缩冷却，高频引爆贤者之石轰炸全场。', bonuses: { hp: 90, atk: 21, def: 7, crit: 12 }, visual: { aura: '#48cae4', crown: 'crest' }, skillUpgrade: { index: 2, name: '双核贤石连爆', desc: '2 段炼金冲击共 245% 全体伤害 + 每类素材+16%！', effect: { dmgMult: 2.45, hits: 2, aoe: true, alchemyScale: 0.16, sfx: 'magic' } }, passiveUpgrade: { cdReduce: 1 } },
          { key: 'homunc', name: '翠玉造物使', tag: '血量转伤', desc: '以贤者躯体承载巨额血量，并转化为额外炼金穿甲重伤。', bonuses: { hp: 145, atk: 18, def: 10, crit: 8 }, visual: { aura: '#52b788', crown: 'spikes' }, skillUpgrade: { index: 0, name: '翠玉晶体轰击', desc: '220% 伤 + 破甲 + 80% 概率【眩晕】！', effect: { dmgMult: 2.2, debuff: { type: 'vuln', turns: 2 }, stunChance: 0.8, sfx: 'heavyHit' } }, passiveUpgrade: { hpToDmgPct: 0.1 } },
        ],
      },
      {
        key: 'transmute', name: '赤汞炼金徒', tag: '点石成金线',
        desc: '以黄金炼成阵轰击敌人并掠夺巨额金币，富可敌国、神装满身。',
        bonuses: { hp: 52, atk: 15, def: 5, crit: 10 },
        visual: { plume: '#ffd166', weaponGlow: '#ffb703', helmTrim: '#fff3b0', eyeColor: '#ffd166' },
        skillUpgrade: { index: 2, name: '黄金真理炼成', desc: '全体 220% 必爆炼金爆轰（每类素材+16% 伤）+ 附加【破甲】！', effect: { dmgMult: 2.2, aoe: true, forceCrit: true, alchemyScale: 0.16, debuff: { type: 'vuln', turns: 2 }, sfx: 'heavyHit' } },
        passiveUpgrade: { goldBonus: 0.45, critMultBonus: 0.25 },
        subBranches: [
          { key: 'midas', name: '点金折秤人', tag: '暴击核爆', desc: '金辉满溢，超高暴伤配合丰厚金币滚起无敌雪球。', bonuses: { hp: 90, atk: 24, def: 7, crit: 16 }, visual: { aura: '#ffd166', crown: 'royal' }, skillUpgrade: { index: 2, name: '太阳贤石天爆', desc: '全体 270% 必爆 + 破甲 + 22% 吸血！', effect: { dmgMult: 2.7, aoe: true, forceCrit: true, alchemyScale: 0.18, debuff: { type: 'vuln', turns: 2 }, lifesteal: 0.22, sfx: 'heavyHit' } }, passiveUpgrade: { critMultBonus: 0.42, goldBonus: 0.6 } },
          { key: 'starforge', name: '星金炼成师', tag: '穿甲重伤穿透', desc: '提纯星辰金属化作无坚不摧的炼金穿甲光束。', bonuses: { hp: 88, atk: 25, def: 7, crit: 13 }, visual: { aura: '#ff9e00', crown: 'crest' }, skillUpgrade: { index: 0, name: '星金贯穿炮', desc: '250% 无视 60% 防御 + 破甲 + 灼烧！', effect: { dmgMult: 2.5, armorPen: 0.6, debuff: { type: 'vuln', turns: 3 }, dot: { type: 'burn', turns: 3, mult: 0.55 }, sfx: 'magic' } }, passiveUpgrade: { armorPen: 0.4, allDmgBonus: 0.14 } },
          { key: 'aegisgold', name: '秘金壁垒师', tag: '护盾爆发', desc: '锻造秘金护盾并在爆轰时将护盾化为巨额伤害。', bonuses: { hp: 112, atk: 20, def: 11, crit: 9 }, visual: { aura: '#f4a261', crown: 'spikes' }, skillUpgrade: { index: 1, name: '黄金圣盾合剂', desc: '获 36% 护盾 + 回血 26% + 全体 140% 护盾震荡！', effect: { selfShieldPct: 0.36, healPct: 0.26, dmgMult: 1.4, aoe: true, shieldToDmg: 1.0, sfx: 'shield' } }, passiveUpgrade: { skillShieldPct: 0.14 } },
        ],
      },
    ],
  },

  priest: {
    id: 'priest',
    name: '牧师',
    role: '开局多药 / 圣愈驱散',
    desc: '佩戴圣殿象牙金冠的慈悲祭司，开局自带满满一腰带秘药，擅长大额圣愈、溢出转盾与驱散沉睡/重伤等恶咒。',
    color: '#e9eef5',
    metal: '#f8fafc',
    accent: '#ffd166',
    eyeColor: '#72efdd',
    helmet: 'priestmitre',
    weapon: 'holystaff',
    stats: { hp: 138, atk: 25, def: 10, crit: 10, dodge: 8 },
    passive: {
      name: '圣泉加护',
      desc: '开局自带丰厚药水（生命×3、铁壁×2、狂怒×1，上限提升至 6 瓶）；每回合自愈 6%，溢出治疗 100% 转为护盾；净化技额外压制 1 层深渊侵蚀！',
    },
    basic: { name: '圣光惩击', icon: '✨', desc: '挥动圣典杖轰出 110% 圣光伤害，并回复自身 6% 最大生命。', mult: 1.1, healPct: 0.06, sfx: 'magic' },
    skills: [
      {
        id: 'pri_s1', name: '圣光治愈', icon: '💚', cd: 2, target: 'self',
        desc: '回复 38% 最大生命 + 获得 14% 护盾 + 净化常规异常（含沉睡/重伤/诅咒）并压制 1 层深渊侵蚀！',
        effect: { healPct: 0.38, selfShieldPct: 0.14, cleanse: true, sfx: 'heal' },
      },
      {
        id: 'pri_s2', name: '神圣祈祷', icon: '🕊️', cd: 3, target: 'all',
        desc: '降下圣歌冲击全体 155% 伤害 + 回复自身 20% 生命 + 附加 2 回合【破甲】。',
        effect: { dmgMult: 1.55, aoe: true, healPct: 0.2, debuff: { type: 'vuln', turns: 2 }, sfx: 'magic' },
      },
      {
        id: 'pri_s3', name: '天使神恩', icon: '👼', cd: 4, target: 'all',
        desc: '天使庇佑：获 34% 护盾 + 回血 30% + 降下全体 180% 圣光天罚！',
        effect: { selfShieldPct: 0.34, healPct: 0.3, dmgMult: 1.8, aoe: true, armorPen: 0.35, sfx: 'heal' },
      },
    ],
    branches: [
      {
        key: 'archpriest', name: '救赎大祭司', tag: '溢盾不灭线',
        desc: '把治疗与护盾推至巅峰，满血也能不断叠出铜墙铁壁般的神圣护盾。',
        bonuses: { hp: 68, atk: 11, def: 8, crit: 6 },
        visual: { plume: '#e0fbfc', weaponGlow: '#72efdd', helmTrim: '#ffd166', eyeColor: '#72efdd' },
        skillUpgrade: { index: 0, name: '大天使圣愈', desc: '回血 54% + 26% 护盾 + 净化异常 + 其他技能冷却 -1！', effect: { healPct: 0.54, selfShieldPct: 0.26, cleanse: true, reduceOtherCd: 1, sfx: 'heal' } },
        passiveUpgrade: { turnRegenPct: 0.08, turnShieldPct: 0.1 },
        subBranches: [
          { key: 'seraphim', name: '白烛歌咏者', tag: '盾转核爆', desc: '海量溢盾直接化作毁天灭地的圣光冲击波。', bonuses: { hp: 130, atk: 18, def: 12, crit: 8 }, visual: { aura: '#72efdd', crown: 'royal' }, skillUpgrade: { index: 2, name: '炽翼天恩爆', desc: '获 42% 护盾 + 回血 36% + 全体 190%+130% 护盾巨伤！', effect: { selfShieldPct: 0.42, healPct: 0.36, dmgMult: 1.9, shieldToDmg: 1.3, aoe: true, sfx: 'heal' } }, passiveUpgrade: { turnShieldPct: 0.16 } },
          { key: 'immortal', name: '永生圣愈者', tag: '复活不死', desc: '自带神佑复活与每回合超高再生，稳过深渊与终局。', bonuses: { hp: 150, atk: 16, def: 13, crit: 7 }, visual: { aura: '#ffd166', crown: 'crest' }, skillUpgrade: { index: 0, name: '圣泉永生咒', desc: '回血 65% + 32% 护盾 + 净化 + 2 回合【荆棘】！', effect: { healPct: 0.65, selfShieldPct: 0.32, cleanse: true, buff: { type: 'thorns', turns: 2 }, sfx: 'heal' } }, passiveUpgrade: { cheatDeath: true, turnRegenPct: 0.12 } },
          { key: 'aegismonk', name: '圣壁守誓官', tag: '高防反伤', desc: '超高防御与常驻反甲，让魔族越打越痛。', bonuses: { hp: 125, atk: 17, def: 15, crit: 6 }, visual: { aura: '#90e0ef', crown: 'spikes' }, skillUpgrade: { index: 1, name: '圣壁反震祷', desc: '全体 165% + 220% 防御伤害 + 回血 24%！', effect: { dmgMult: 1.65, defToDmg: 2.2, aoe: true, healPct: 0.24, sfx: 'shield' } }, passiveUpgrade: { permanentThorns: 0.4, defReflectBonus: 1.8 } },
        ],
      },
      {
        key: 'discipline', name: '戒律神官', tag: '攻疗一体线',
        desc: '以戒律圣光惩戒异端，高额输出的同时附带澎湃治疗与吸血。',
        bonuses: { hp: 50, atk: 15, def: 6, crit: 10 },
        visual: { plume: '#ffd166', weaponGlow: '#ffbe0b', helmTrim: '#fff3b0', eyeColor: '#ffd166' },
        skillUpgrade: { index: 1, name: '戒律惩戒歌', desc: '全体 185% 无视 40% 防御伤害 + 回血 26% + 破甲！', effect: { dmgMult: 1.85, aoe: true, armorPen: 0.4, healPct: 0.26, debuff: { type: 'vuln', turns: 2 }, sfx: 'magic' } },
        passiveUpgrade: { allDmgBonus: 0.14, lifesteal: 0.14 },
        subBranches: [
          { key: 'dawnpriest', name: '破晓神谕者', tag: '圣焰爆发', desc: '圣光化作破晓烈焰，高频全体爆发兼顾续航。', bonuses: { hp: 96, atk: 24, def: 8, crit: 14 }, visual: { aura: '#ffbe0b', crown: 'crest' }, skillUpgrade: { index: 2, name: '破晓神恩炮', desc: '全体 255% 必爆圣光 + 回血 32% + 灼烧！', effect: { dmgMult: 2.55, aoe: true, forceCrit: true, healPct: 0.32, dot: { type: 'burn', turns: 3, mult: 0.55 }, sfx: 'magic' } }, passiveUpgrade: { critMultBonus: 0.35 } },
          { key: 'exorcist', name: '摇铃渡魂人', tag: '控制破韧', desc: '神圣祷词自带震慑眩晕，专克鬼魂复活与高危魔族。', bonuses: { hp: 104, atk: 22, def: 9, crit: 11 }, visual: { aura: '#48cae4', crown: 'royal' }, skillUpgrade: { index: 1, name: '镇魂驱魔颂', desc: '全体 205% 伤害 + 80% 概率【眩晕】+ 回血 26%！', effect: { dmgMult: 2.05, aoe: true, stunChance: 0.8, healPct: 0.26, sfx: 'magic' } }, passiveUpgrade: { cdReduce: 1 } },
          { key: 'lifesiphon', name: '生命虹吸官', tag: '血量转伤', desc: '将庞大生命值转化为额外神圣伤害，越肉打人越疼。', bonuses: { hp: 145, atk: 20, def: 10, crit: 9 }, visual: { aura: '#52b788', crown: 'spikes' }, skillUpgrade: { index: 2, name: '圣泉天罚波', desc: '回血 40% + 获 35% 护盾 + 全体 230% 无视 50% 防御伤！', effect: { healPct: 0.4, selfShieldPct: 0.35, dmgMult: 2.3, aoe: true, armorPen: 0.5, sfx: 'heal' } }, passiveUpgrade: { hpToDmgPct: 0.12 } },
        ],
      },
      {
        key: 'shadowmend', name: '暗影祷告者', tag: '秘咒爆发线',
        desc: '行走于圣光与暗影边缘，一边自我疗愈，一边降下无视护盾的暗影惩戒。',
        bonuses: { hp: 48, atk: 16, def: 5, crit: 12 },
        visual: { plume: '#9d4edd', weaponGlow: '#c77dff', helmTrim: '#e0aaff', eyeColor: '#e0aaff' },
        skillUpgrade: { index: 2, name: '暗星赎罪礼', desc: '全体 220% 无视护盾伤害 + 35% 吸血 + 自身获 28% 护盾！', effect: { dmgMult: 2.2, aoe: true, ignoreShield: true, lifesteal: 0.35, selfShieldPct: 0.28, sfx: 'magic' } },
        passiveUpgrade: { armorPen: 0.35, lifesteal: 0.15 },
        subBranches: [
          { key: 'voidsaint', name: '虚光圣徒', tag: '穿甲重伤穿透', desc: '暗光交织穿透一切防御与护盾，输出媲美主力法师。', bonuses: { hp: 92, atk: 26, def: 7, crit: 15 }, visual: { aura: '#c77dff', crown: 'horns' }, skillUpgrade: { index: 1, name: '虚空赎罪咏', desc: '2 段全体共 235% 无视 75% 防御伤害 + 回血 24%！', effect: { dmgMult: 2.35, hits: 2, aoe: true, armorPen: 0.75, healPct: 0.24, sfx: 'magic' } }, passiveUpgrade: { armorPen: 0.5, allDmgBonus: 0.16 } },
          { key: 'eclipse', name: '日蚀祭司长', tag: '暴击刷新', desc: '高频暴击刷新冷却，实现圣愈与轰炸永动循环。', bonuses: { hp: 95, atk: 24, def: 8, crit: 16 }, visual: { aura: '#7209b7', crown: 'royal' }, skillUpgrade: { index: 2, name: '日蚀终末恩典', desc: '全体 260% 必爆 + 35% 吸血 + 净化自身异常！', effect: { dmgMult: 2.6, aoe: true, forceCrit: true, lifesteal: 0.35, cleanse: true, sfx: 'magic' } }, passiveUpgrade: { cdResetChance: 0.35 } },
          { key: 'bloodprayer', name: '血祷圣疗师', tag: '绝境锁血', desc: '兼具复活神佑与超高吸血，再凶的魔族也按不死。', bonuses: { hp: 120, atk: 22, def: 9, crit: 11 }, visual: { aura: '#ff006e', crown: 'spikes' }, skillUpgrade: { index: 0, name: '猩红救赎祷', desc: '回血 55% + 净化 + 2 回合【狂暴】！', effect: { healPct: 0.55, cleanse: true, buff: { type: 'fury', turns: 2 }, sfx: 'heal' } }, passiveUpgrade: { cheatDeath: true, lifesteal: 0.22 } },
        ],
      },
    ],
  },

  wuwang: {
    id: 'wuwang',
    name: '无妄骑士',
    role: '真伤转化 / 无视防盾',
    desc: '身披玄黑断罪重盔的虚无剑客，挥舞无妄裂界刃，能将造成的伤害直接转化为无视护甲与护盾的纯粹真实伤害。',
    color: '#22223b',
    metal: '#4a4e69',
    accent: '#00f5d4',
    eyeColor: '#00f5d4',
    helmet: 'wuwanghelm',
    weapon: 'voidblade',
    stats: { hp: 132, atk: 28, def: 8, crit: 16, dodge: 10 },
    passive: {
      name: '无妄真伤',
      desc: '【无妄骑士独占】常驻将 35% 伤害转化为真实伤害：无视防御、护盾、眷族代伤、Boss 锁血与形态转换，强制扣血！',
    },
    basic: { name: '无妄切斩', icon: '🗡️', desc: '斩出 106% 伤害，其中 35% 化作无视防御、护盾、锁血与形态转换的强制真实伤害。', mult: 1.06, trueDmgPct: 0.35, sfx: 'pierce' },
    skills: [
      {
        id: 'ww_s1', name: '断妄一闪', icon: '⚡', cd: 2, target: 'single',
        desc: '疾影重斩造成 174% 伤害，其中 60% 转化为强制【真实伤害】，无视护盾、锁血与形态转换！',
        effect: { dmgMult: 1.74, trueDmgPct: 0.6, sfx: 'pierce' },
      },
      {
        id: 'ww_s2', name: '虚空裂斩', icon: '🌀', cd: 3, target: 'all',
        desc: '裂空剑波横扫全体 148% 伤害，其中 55% 转化为强制【真实伤害】并附带 2 回合【破甲】。',
        effect: { dmgMult: 1.48, aoe: true, trueDmgPct: 0.55, debuff: { type: 'vuln', turns: 2 }, sfx: 'slash' },
      },
      {
        id: 'ww_s3', name: '无妄寂灭斩', icon: '🌌', cd: 4, target: 'single',
        desc: '无视一切虚妄！造成 238% 伤害，100% 转化为强制【真实伤害】，直接击穿 Boss 锁血与形态转换！',
        effect: { dmgMult: 2.38, trueDmgPct: 1.0, ignoreShield: true, sfx: 'heavyHit' },
      },
    ],
    branches: [
      {
        key: 'voidcut', name: '断界孤刃客', tag: '极致真伤线',
        desc: '将真实伤害转化率推至极限，任何高防铁壳与厚盾在剑下皆如薄纸。',
        bonuses: { hp: 48, atk: 16, def: 4, crit: 11 },
        visual: { plume: '#00f5d4', weaponGlow: '#00f5d4', helmTrim: '#9bf6ff', eyeColor: '#00f5d4' },
        skillUpgrade: { index: 0, name: '绝对断妄闪', desc: '造成 215% 伤害，85% 转化为纯粹【真实伤害】且暴击率 +25%！', effect: { dmgMult: 2.15, trueDmgPct: 0.85, bonusCrit: 25, sfx: 'pierce' } },
        passiveUpgrade: { trueDmgBonus: 0.2, allDmgBonus: 0.12 },
        subBranches: [
          { key: 'purevoid', name: '无垢寂灭锋', tag: '百分百真伤', desc: '全部攻击近乎 100% 转化为真实伤害，终局一刀定乾坤。', bonuses: { hp: 85, atk: 26, def: 6, crit: 15 }, visual: { aura: '#00f5d4', crown: 'horns' }, skillUpgrade: { index: 2, name: '终极无妄裁断', desc: '310% 必爆伤害，100% 转化为纯粹【真实伤害】直接穿盾！', effect: { dmgMult: 3.1, trueDmgPct: 1.0, forceCrit: true, ignoreShield: true, sfx: 'heavyHit' } }, passiveUpgrade: { trueDmgBonus: 0.45, critMultBonus: 0.35 } },
          { key: 'riftblade', name: '裂空缝隙人', tag: '全体真伤', desc: '全体剑波附带超高比例真伤，横扫多怪与鬼魂群。', bonuses: { hp: 88, atk: 24, def: 6, crit: 13 }, visual: { aura: '#48cae4', crown: 'crest' }, skillUpgrade: { index: 1, name: '九渊裂界岚', desc: '2 段全体共 225% 伤害，80% 转为【真实伤害】+【破甲】！', effect: { dmgMult: 2.25, hits: 2, aoe: true, trueDmgPct: 0.8, debuff: { type: 'vuln', turns: 3 }, sfx: 'slash' } }, passiveUpgrade: { trueDmgBonus: 0.25 } },
          { key: 'souledge', name: '噬妄饮夜刃', tag: '真伤吸血', desc: '真伤同时汲取巨额生命，能打能扛绝不暴毙。', bonuses: { hp: 108, atk: 22, def: 8, crit: 11 }, visual: { aura: '#7209b7', crown: 'spikes' }, skillUpgrade: { index: 2, name: '无妄噬魂断', desc: '275% 100%【真实伤害】+ 38% 生命偷取！', effect: { dmgMult: 2.75, trueDmgPct: 1.0, lifesteal: 0.38, ignoreShield: true, sfx: 'heavyHit' } }, passiveUpgrade: { lifesteal: 0.22 } },
        ],
      },
      {
        key: 'phantom', name: '幻妄刺客骑', tag: '极速连斩线',
        desc: '结合高闪避与极速多段真伤斩击，快到让魔族摸不着衣角。',
        bonuses: { hp: 44, atk: 15, def: 3, crit: 12, dodge: 10 },
        visual: { plume: '#9d4edd', weaponGlow: '#e0aaff', helmTrim: '#c77dff', eyeColor: '#e0aaff' },
        skillUpgrade: { index: 1, name: '幻影三裂斩', desc: '3 段全体共 195% 伤害（65% 转为【真实伤害】）+ 2 回合【高闪避】！', effect: { dmgMult: 1.95, hits: 3, aoe: true, trueDmgPct: 0.65, buff: { type: 'evade', turns: 2 }, sfx: 'pierce' } },
        passiveUpgrade: { dodgeBonus: 12, trueDmgBonus: 0.15 },
        subBranches: [
          { key: 'mirage', name: '无相蜃楼影', tag: '闪避真反', desc: '极高闪避触发必爆真伤反击，越险越优雅。', bonuses: { hp: 82, atk: 23, def: 5, crit: 14, dodge: 16 }, visual: { aura: '#e0aaff', crown: 'crest' }, skillUpgrade: { index: 0, name: '无相七连闪', desc: '5 段共 250% 伤害（75% 转为【真实伤害】）！', effect: { dmgMult: 2.5, hits: 5, trueDmgPct: 0.75, sfx: 'pierce' } }, passiveUpgrade: { dodgeCounter: 1.45, trueDmgBonus: 0.2 } },
          { key: 'timeless', name: '断时绝影剑', tag: '无限瞬发', desc: '高频暴击刷新冷却，连招不断、真伤不止。', bonuses: { hp: 86, atk: 25, def: 6, crit: 17, dodge: 8 }, visual: { aura: '#00f5d4', crown: 'horns' }, skillUpgrade: { index: 2, name: '断时瞬灭斩', desc: '285% 必爆 100%【真实伤害】+ 其他技能 CD-1！', effect: { dmgMult: 2.85, trueDmgPct: 1.0, forceCrit: true, reduceOtherCd: 1, sfx: 'heavyHit' } }, passiveUpgrade: { cdReduce: 1, cdResetChance: 0.32 } },
          { key: 'bloodvoid', name: '血妄鬼剑士', tag: '真伤流血', desc: '真伤叠加致命流血与吸血，凌迟高血量 Boss。', bonuses: { hp: 98, atk: 23, def: 7, crit: 13 }, visual: { aura: '#ff006e', crown: 'spikes' }, skillUpgrade: { index: 0, name: '血妄裂魂闪', desc: '225% 伤（75% 真伤）+ 3 回合重【流血】+ 30% 吸血！', effect: { dmgMult: 2.25, trueDmgPct: 0.75, dot: { type: 'bleed', turns: 3, mult: 0.6 }, lifesteal: 0.3, sfx: 'pierce' } }, passiveUpgrade: { basicBleed: true, lifesteal: 0.16 } },
        ],
      },
      {
        key: 'karma', name: '业障裁决骑', tag: '霸体真伤线',
        desc: '厚重玄甲护体，每释放真伤招式自带护盾与震慑，攻守兼备。',
        bonuses: { hp: 66, atk: 13, def: 8, crit: 8 },
        visual: { plume: '#ffd166', weaponGlow: '#4cc9f0', helmTrim: '#ffd166', eyeColor: '#ffd166' },
        skillUpgrade: { index: 2, name: '业火寂灭斩', desc: '先获 30% 护盾，再造成 260% 100%【真实伤害】+ 80% 概率【眩晕】！', effect: { selfShieldPct: 0.3, dmgMult: 2.6, trueDmgPct: 1.0, stunChance: 0.8, sfx: 'heavyHit' } },
        passiveUpgrade: { skillShieldPct: 0.12, trueDmgBonus: 0.15 },
        subBranches: [
          { key: 'zenith', name: '缄默枯禅锋', tag: '不灭真躯', desc: '自带复活与巨额每回合护盾，稳健斩杀一切强敌。', bonuses: { hp: 135, atk: 21, def: 12, crit: 9 }, visual: { aura: '#ffd166', crown: 'royal' }, skillUpgrade: { index: 1, name: '枯禅真界波', desc: '全体 205%（75% 真伤）+ 30% 护盾 + 70%【眩晕】！', effect: { dmgMult: 2.05, aoe: true, trueDmgPct: 0.75, selfShieldPct: 0.3, stunChance: 0.7, sfx: 'heavyHit' } }, passiveUpgrade: { cheatDeath: true, turnShieldPct: 0.14 } },
          { key: 'titanvoid', name: '玄岳负影客', tag: '血量转真伤', desc: '将海量最大生命直接附加到真伤一击之中。', bonuses: { hp: 155, atk: 19, def: 11, crit: 8 }, visual: { aura: '#48cae4', crown: 'spikes' }, skillUpgrade: { index: 2, name: '崩界寂灭断', desc: '280% 100%【真实伤害】+ 回血 24% + 必晕！', effect: { dmgMult: 2.8, trueDmgPct: 1.0, healPct: 0.24, stunChance: 1.0, sfx: 'heavyHit' } }, passiveUpgrade: { hpToDmgPct: 0.12, trueDmgBonus: 0.2 } },
          { key: 'karmarefl', name: '业果回刃人', tag: '反伤真斩', desc: '厚甲反伤配合真伤斩击，专克高频攻击的魔族与虫潮。', bonuses: { hp: 122, atk: 22, def: 14, crit: 10 }, visual: { aura: '#f72585', crown: 'crest' }, skillUpgrade: { index: 0, name: '业果反断闪', desc: '220% 伤（80% 真伤）+ 2 回合【荆棘】+ 24% 护盾！', effect: { dmgMult: 2.2, trueDmgPct: 0.8, buff: { type: 'thorns', turns: 2 }, selfShieldPct: 0.24, sfx: 'heavyHit' } }, passiveUpgrade: { permanentThorns: 0.4 } },
        ],
      },
    ],
  },

  pope: {
    id: 'pope',
    name: '帝国教皇',
    role: '神圣审判 / 罪孽引爆',
    desc: '头戴黄金三重教皇冕的帝国至高裁决者，执掌圣座权杖，给敌人铭刻【罪孽】印记后降下毁天灭地的金色【审判】！',
    color: '#8f1d2c',
    metal: '#f4d35e',
    accent: '#ffd166',
    eyeColor: '#fff3b0',
    helmet: 'popecrown',
    weapon: 'judgestaff',
    stats: { hp: 138, atk: 25, def: 10, crit: 14, dodge: 7 },
    passive: {
      name: '异端印记',
      desc: '每次攻击给敌人叠 1 层【罪孽】（最多 5 层）；施放【审判】每层罪孽增伤 +18%，且对鬼魂/魔族/血族额外 +16% 圣裁伤！',
    },
    basic: { name: '教皇圣谕', icon: '⚖️', desc: '降下金色圣谕造成 104% 伤害，并为目标铭刻 1 层【罪孽】。', mult: 1.04, applySin: 1, sfx: 'magic' },
    skills: [
      {
        id: 'pope_s1', name: '异端审判', icon: '⚖️', cd: 2, target: 'single',
        desc: '核心审判技！造成 168% 神圣伤害，目标每层【罪孽】额外 +26% 伤，并追加 1 层【罪孽】！',
        effect: { dmgMult: 1.68, judgement: true, sinBonusPerStack: 0.26, applySin: 1, armorPen: 0.3, sfx: 'heavyHit' },
      },
      {
        id: 'pope_s2', name: '圣座律令', icon: '👑', cd: 3, target: 'all',
        desc: '宣读帝国律令轰击全体 142% 伤害，全员叠加 2 层【罪孽】且 60% 概率【眩晕】1 回合！',
        effect: { dmgMult: 1.42, aoe: true, applySin: 2, stunChance: 0.6, sfx: 'magic' },
      },
      {
        id: 'pope_s3', name: '终末大审判', icon: '☀️', cd: 4, target: 'all',
        desc: '天降黄金圣枪审判全场 215% 伤害，引爆所有【罪孽】（每层 +35% 伤且 45% 化作真伤）+ 回血 18%！',
        effect: { dmgMult: 2.15, aoe: true, judgement: true, consumeSin: true, sinBonusPerStack: 0.35, trueDmgPct: 0.45, healPct: 0.18, sfx: 'heavyHit' },
      },
    ],
    branches: [
      {
        key: 'inquisitor', name: '红衣大审判官', tag: '罪孽核爆线',
        desc: '疯狂堆叠异端罪孽并瞬间引爆，单体与群体审判伤害直冲云霄。',
        bonuses: { hp: 52, atk: 16, def: 5, crit: 11 },
        visual: { plume: '#d90429', weaponGlow: '#ffd166', helmTrim: '#ffd166', eyeColor: '#ffbe0b' },
        skillUpgrade: { index: 0, name: '天火异端审判', desc: '210% 审判伤害 + 每层罪孽 +36% 伤 + 无视 55% 防御 + 叠 2 层罪孽！', effect: { dmgMult: 2.1, judgement: true, sinBonusPerStack: 0.36, applySin: 2, armorPen: 0.55, sfx: 'heavyHit' } },
        passiveUpgrade: { allDmgBonus: 0.14, critMultBonus: 0.25 },
        subBranches: [
          { key: 'grandjudge', name: '终焉判词人', tag: '终极神罚', desc: '终末大审判必爆且 75% 转为真实伤害，一击清空恶魔与鬼潮。', bonuses: { hp: 92, atk: 26, def: 8, crit: 15 }, visual: { aura: '#ffd166', crown: 'royal' }, skillUpgrade: { index: 2, name: '神座终焉大审判', desc: '全体 280% 必爆审判 + 引爆罪孽每层 +48% + 75% 转为真伤 + 回血 25%！', effect: { dmgMult: 2.8, aoe: true, forceCrit: true, judgement: true, consumeSin: true, sinBonusPerStack: 0.48, trueDmgPct: 0.75, healPct: 0.25, sfx: 'heavyHit' } }, passiveUpgrade: { critMultBonus: 0.4, allDmgBonus: 0.16 } },
          { key: 'hereticbane', name: '绝罪执秤官', tag: '无视防盾', desc: '审判之枪无视一切防御与护盾，专斩高防 Boss。', bonuses: { hp: 96, atk: 24, def: 8, crit: 13 }, visual: { aura: '#ff5400', crown: 'crest' }, skillUpgrade: { index: 0, name: '绝罪贯天审判', desc: '245% 无视防盾审判 + 每层罪孽 +42% + 叠 2 层罪孽！', effect: { dmgMult: 2.45, judgement: true, sinBonusPerStack: 0.42, applySin: 2, armorPen: 1.0, ignoreShield: true, sfx: 'heavyHit' } }, passiveUpgrade: { armorPen: 0.5, ignoreShield: true } },
          { key: 'flamejudge', name: '圣火抄罪徒', tag: '灼烧引爆', desc: '审判同时降下红莲圣火灼烧与高额吸血。', bonuses: { hp: 102, atk: 23, def: 9, crit: 12 }, visual: { aura: '#e63946', crown: 'spikes' }, skillUpgrade: { index: 1, name: '圣火罪律降临', desc: '全体 195% + 叠 2 层罪孽 + 3 回合强【灼烧】+ 75%【眩晕】！', effect: { dmgMult: 1.95, aoe: true, applySin: 2, dot: { type: 'burn', turns: 3, mult: 0.62 }, stunChance: 0.75, sfx: 'magic' } }, passiveUpgrade: { lifesteal: 0.2, basicBurn: true } },
        ],
      },
      {
        key: 'solaris', name: '白昼司冕者', tag: '圣辉续航线',
        desc: '身沐万丈太阳金辉，在降下审判的同时不断自愈、净化与叠盾。',
        bonuses: { hp: 66, atk: 13, def: 8, crit: 8 },
        visual: { plume: '#fff3b0', weaponGlow: '#ffbe0b', helmTrim: '#fffbeb', eyeColor: '#fff3b0' },
        skillUpgrade: { index: 2, name: '烈阳神恩审判', desc: '全体 245% 审判（引爆罪孽每层 +40%）+ 回血 34% + 获 28% 护盾 + 净化异常！', effect: { dmgMult: 2.45, aoe: true, judgement: true, consumeSin: true, sinBonusPerStack: 0.4, trueDmgPct: 0.5, healPct: 0.34, selfShieldPct: 0.28, cleanse: true, sfx: 'heal' } },
        passiveUpgrade: { turnRegenPct: 0.08, skillShieldPct: 0.12 },
        subBranches: [
          { key: 'sunemperor', name: '永昼牧日者', tag: '不死圣辉', desc: '自带神佑复活与每回合圣焰灼烧全场，稳如泰山。', bonuses: { hp: 140, atk: 21, def: 12, crit: 10 }, visual: { aura: '#ffbe0b', crown: 'royal' }, skillUpgrade: { index: 2, name: '永昼太阳大审判', desc: '全体 275% 审判（每层 +45%）+ 回血 42% + 36% 护盾 + 净化！', effect: { dmgMult: 2.75, aoe: true, judgement: true, consumeSin: true, sinBonusPerStack: 0.45, trueDmgPct: 0.6, healPct: 0.42, selfShieldPct: 0.36, cleanse: true, sfx: 'heal' } }, passiveUpgrade: { cheatDeath: true, turnAoeBurn: true } },
          { key: 'holybulwark', name: '金阶镇门人', tag: '盾转审判', desc: '厚重圣盾化作裁决巨伤，又能硬抗魔族重伤。', bonuses: { hp: 132, atk: 20, def: 14, crit: 8 }, visual: { aura: '#72efdd', crown: 'crest' }, skillUpgrade: { index: 0, name: '圣盾裁决锤', desc: '获 32% 护盾 + 215% + 护盾 110% 审判伤 + 叠 2 层罪孽！', effect: { selfShieldPct: 0.32, dmgMult: 2.15, shieldToDmg: 1.1, judgement: true, sinBonusPerStack: 0.34, applySin: 2, sfx: 'heavyHit' } }, passiveUpgrade: { turnShieldPct: 0.15 } },
          { key: 'miracle', name: '晨露颁恩客', tag: '血量转伤', desc: '庞大生命值直接加持每次神圣审判。', bonuses: { hp: 158, atk: 19, def: 11, crit: 9 }, visual: { aura: '#ffd166', crown: 'spikes' }, skillUpgrade: { index: 1, name: '神迹救赎律令', desc: '全体 190% + 叠 2 层罪孽 + 回血 28% + 80%【眩晕】！', effect: { dmgMult: 1.9, aoe: true, applySin: 2, healPct: 0.28, stunChance: 0.8, sfx: 'magic' } }, passiveUpgrade: { hpToDmgPct: 0.12 } },
        ],
      },
      {
        key: 'dominion', name: '紫绶宣律官', tag: '律令强控线',
        desc: '以无上帝国威严封锁敌阵，高频率全体眩晕与极速冷却连发审判。',
        bonuses: { hp: 56, atk: 15, def: 6, crit: 10 },
        visual: { plume: '#7209b7', weaponGlow: '#e0aaff', helmTrim: '#ffd166', eyeColor: '#e0aaff' },
        skillUpgrade: { index: 1, name: '帝国绝对律令', desc: '全体 180% 伤 + 叠 3 层【罪孽】+ 85% 概率【眩晕】+ 破甲！', effect: { dmgMult: 1.8, aoe: true, applySin: 3, stunChance: 0.85, debuff: { type: 'vuln', turns: 2 }, sfx: 'magic' } },
        passiveUpgrade: { cdReduce: 1 },
        subBranches: [
          { key: 'imperial', name: '万邦叩钟人', tag: '无限审判', desc: '暴击高概率刷新全冷却，每回合连续降下审判神罚。', bonuses: { hp: 96, atk: 25, def: 8, crit: 16 }, visual: { aura: '#c77dff', crown: 'royal' }, skillUpgrade: { index: 0, name: '连环圣谕审判', desc: '2 段审判共 245%（每层罪孽 +35%）+ 叠 2 层罪孽！', effect: { dmgMult: 2.45, hits: 2, judgement: true, sinBonusPerStack: 0.35, applySin: 2, sfx: 'heavyHit' } }, passiveUpgrade: { cdResetChance: 0.42 } },
          { key: 'edict', name: '铁典缄默使', tag: '全屏必晕', desc: '圣座律令 100% 全体眩晕并叠满罪孽，完全掌控节奏。', bonuses: { hp: 108, atk: 22, def: 10, crit: 11 }, visual: { aura: '#4cc9f0', crown: 'crest' }, skillUpgrade: { index: 1, name: '天界绝律镇压', desc: '全体 210% + 叠 3 层罪孽 + 100%【眩晕】+ 破甲！', effect: { dmgMult: 2.1, aoe: true, applySin: 3, stunChance: 1.0, debuff: { type: 'vuln', turns: 3 }, sfx: 'magic' } }, passiveUpgrade: { allDmgBonus: 0.16 } },
          { key: 'eclipsepope', name: '暗日蚀冕客', tag: '反甲惩戒', desc: '敢触怒教皇者必遭双倍神圣反伤与审判斩杀。', bonuses: { hp: 118, atk: 23, def: 12, crit: 12 }, visual: { aura: '#ff006e', crown: 'horns' }, skillUpgrade: { index: 2, name: '暗日天罚大审判', desc: '全体 265% 审判（每层 +42%）+ 60% 真伤 + 2 回合【荆棘】！', effect: { dmgMult: 2.65, aoe: true, judgement: true, consumeSin: true, sinBonusPerStack: 0.42, trueDmgPct: 0.6, buff: { type: 'thorns', turns: 2 }, sfx: 'heavyHit' } }, passiveUpgrade: { permanentThorns: 0.45, lifesteal: 0.16 } },
        ],
      },
    ],
  },
};

window.Hakimi.CLASS_ORDER = ['heavy', 'magic', 'commander', 'shield', 'spear', 'paladin', 'alchemist', 'priest', 'wuwang', 'pope'];

// =====================================================================
// 炼金术士专属系统：5 种独家掉落炼金素材 + 9 套随机刷新炼金熔炉配方！
// =====================================================================
window.Hakimi.ALCHEMY_MATERIALS = [
  { id: 'stardust', name: '星尘结晶', icon: '💎', color: '#72efdd' },
  { id: 'dragonblood', name: '龙血精华', icon: '🩸', color: '#ff4d6d' },
  { id: 'voidember', name: '虚空余烬', icon: '🔥', color: '#c77dff' },
  { id: 'quicksilver', name: '圣银汞滴', icon: '💧', color: '#90e0ef' },
  { id: 'glowherb', name: '幽光灵草', icon: '🌿', color: '#9ef01a' },
];

window.Hakimi.ALCHEMY_RECIPES = [
  {
    id: 'rec_atk_elixir', name: '炽龙强攻秘药', icon: '⚔️', rarity: 'gold',
    cost: { dragonblood: 1, voidember: 1 },
    desc: '立即饮用：永久攻击力 +12（整局叠加生效）！',
    kind: 'permStat', stat: 'atk', val: 12,
  },
  {
    id: 'rec_hp_elixir', name: '泰坦长生秘液', icon: '❤️', rarity: 'gold',
    cost: { glowherb: 1, dragonblood: 1 },
    desc: '立即饮用：永久最大生命 +65（整局叠加生效）！',
    kind: 'permStat', stat: 'hp', val: 65,
  },
  {
    id: 'rec_def_elixir', name: '秘银铁壁圣油', icon: '🛡️', rarity: 'silver',
    cost: { quicksilver: 1, stardust: 1 },
    desc: '立即饮用：永久防御力 +7（整局叠加生效）！',
    kind: 'permStat', stat: 'def', val: 7,
  },
  {
    id: 'rec_potion_pack', name: '炼金双瓶补给', icon: '🧪', rarity: 'silver',
    cost: { glowherb: 1, quicksilver: 1 },
    desc: '融出 生命药水 +2 与 蚀血毒油 +1！',
    kind: 'potions', grants: { heal: 2, venom: 1 },
  },
  {
    id: 'rec_fury_pack', name: '狂战合剂组合', icon: '🔥', rarity: 'silver',
    cost: { voidember: 1, glowherb: 1 },
    desc: '融出 狂怒药剂 +2 与 铁壁合剂 +1！',
    kind: 'potions', grants: { fury: 2, shield: 1 },
  },
  {
    id: 'rec_gold_gear', name: '黄金贤石圣胚', icon: '✨', rarity: 'gold',
    cost: { stardust: 2, dragonblood: 1 },
    desc: '定向融出 1 件保底【黄金+】神装（高概率突变神话神器）！',
    kind: 'gear', minRank: 4, artMult: 2.2,
  },
  {
    id: 'rec_star_gear', name: '星辰贤者秘匣', icon: '🌟', rarity: 'star',
    cost: { stardust: 2, voidember: 2, dragonblood: 1 },
    desc: '究极炼成：必出【钻石/星辰】顶级装备，神器突变率 ×3.5！',
    kind: 'gear', minRank: 5, artMult: 3.5,
  },
  {
    id: 'rec_alc_acc', name: '炼金贤者饰品', icon: '💍', rarity: 'diamond',
    cost: { quicksilver: 2, stardust: 1 },
    desc: '融出 1 件无上限【独立珠宝饰品】，永久叠加属性！',
    kind: 'accessory',
  },
  {
    id: 'rec_dust_crystal', name: '高纯星魂晶块', icon: '⚡', rarity: 'silver',
    cost: { voidember: 1, quicksilver: 1 },
    desc: '提炼出 ✨ 星魂粉尘 +130 与 💰 金币 +90！',
    kind: 'dustGold', dust: 130, gold: 90,
  },
];

// =====================================================================
// 独立分叉进化树生成器：第 3 次升阶（4阶，162个独立节点）与第 4 次升阶（5阶，486个独立节点）
// 严格继承当前血统分支，绝不跨分支撞车！
// =====================================================================
window.Hakimi.getEvolutionChoices = function (classId, pathIndices) {
  const cls = window.Hakimi.CLASSES[classId];
  if (!cls) return [];
  const depth = pathIndices.length; // 0->2阶, 1->3阶, 2->4阶, 3->5阶

  // 第 1 次升阶（2阶）：直接返回该职业 3 条核心血统起点
  if (depth === 0) {
    return cls.branches.map((b, idx) => ({
      id: `${classId}:${idx}`,
      branchIndex: idx,
      name: b.name,
      tag: b.tag,
      desc: b.desc,
      bonuses: b.bonuses,
      visual: b.visual,
      skillUpgrade: b.skillUpgrade,
      passiveUpgrade: b.passiveUpgrade,
      lineageDesc: `${cls.name} ➔ ${b.name}`,
    }));
  }

  // 第 2 次升阶（3阶）：严格返回所选 2 阶血统专属的 3 个子分支！
  const b1 = cls.branches[pathIndices[0]];
  if (depth === 1) {
    return b1.subBranches.map((sub, idx) => ({
      id: `${classId}:${pathIndices[0]}-${idx}`,
      branchIndex: idx,
      name: sub.name,
      tag: sub.tag,
      desc: sub.desc,
      bonuses: sub.bonuses,
      visual: sub.visual,
      skillUpgrade: sub.skillUpgrade,
      passiveUpgrade: sub.passiveUpgrade,
      lineageDesc: `${b1.name} 专属进阶`,
    }));
  }

  const b2 = b1.subBranches[pathIndices[1]];
  // 按职业定制的 4 阶诗意升格与 5 阶终末咏叹词库（告别千篇一律的“圣主/大君/统尊/神皇”模板）
  const classPoetics = {
    heavy: {
      t4: ['裂穹', '铸骨', '逐岚'],
      t5: [
        ['焚城·断铁咏叹', '崩星·孤剑回响', '饮烬·赤钢誓词'],
        ['眠岳·永夜铁碑', '棘冠·回锋挽歌', '燃灰·残阳重甲'],
        ['踏潮·瞬影巨刃', '霜夜·折钢遗刃', '裂风·无尽回斩'],
      ],
    },
    magic: {
      t4: ['燃星', '冻月', '引雷'],
      t5: [
        ['星烬·穹顶诗篇', '日冕·灼世符录', '赤曜·焚夜抄本'],
        ['永冬·琉璃孤镜', '霜潮·缄默咒书', '寒星·折光梦境'],
        ['裂隙·时砂回环', '雷穹·惊蛰吟唱', '幽渊·星轨织师'],
      ],
    },
    commander: {
      t4: ['执旗', '筑垒', '疾锋'],
      t5: [
        ['残旗·赤焰号角', '金翎·百阵诗行', '破晓·孤军战歌'],
        ['铁壁·不坠长墙', '圆桌·灯火誓约', '山河·铭盾遗声'],
        ['疾马·惊雷传令', '棋盘·落子风云', '星野·夜行铁骑'],
      ],
    },
    shield: {
      t4: ['镇岳', '古藤', '折光'],
      t5: [
        ['崩山·铁犀冲角', '熔岩·裂地石碑', '雷鼓·撼世重壁'],
        ['沉睡·青苔孤堡', '千棘·镜渊回声', '不倒·钟楼长鸣'],
        ['碎镜·回芒铁壁', '浮岛·风雷护幕', '霜晶·永冻重盾'],
      ],
    },
    spear: {
      t4: ['追风', '贯日', '饮露'],
      t5: [
        ['坠星·长锋破晓', '屠龙·折角余音', '苍雷·七羽掠影'],
        ['誓羽·孤城守望', '日晷·贯影残光', '铁羽·不屈骑谣'],
        ['血月·绯樱穿云', '寒风·落雪归鸿', '夜鸦·逐电长枪'],
      ],
    },
    paladin: {
      t4: ['敲钟', '燃灯', '炽羽'],
      t5: [
        ['烈阳·终末祷钟', '破晓·净世焚香', '金翼·裁光颂词'],
        ['晨星·永夜孤灯', '白羽·不灭圣咏', '甘露·护佑回响'],
        ['烬火·赤烛行旅', '荆棘·赎罪余温', '圣潮·归途牧歌'],
      ],
    },
    alchemist: {
      t4: ['融酸', '调露', '点金'],
      t5: [
        ['赤汞·蚀界谜典', '青雾·百草残章', '沸火·真理炉心'],
        ['翠玉·长生秘露', '银瓶·不朽回流', '星砂·衡秤手记'],
        ['日金·嬗变诗笺', '琥珀·封存星尘', '折秤·黄金幻梦'],
      ],
    },
    priest: {
      t4: ['白烛', '摇铃', '暗星'],
      t5: [
        ['炽羽·慈悲挽歌', '圣泉·清音祈祷', '雪霁·渡魂灯影'],
        ['黎明·晨钟初响', '星穹·祈光琉璃', '青藤·生息低语'],
        ['蚀月·虚光咏叹', '绯祷·孤烛守望', '寂夜·安魂诗篇'],
      ],
    },
    wuwang: {
      t4: ['断界', '蜃楼', '枯禅'],
      t5: [
        ['无垢·裂空清响', '星渊·独行寒锋', '饮夜·寂灭残章'],
        ['断时·刹那蜃影', '绯妄·踏雪无痕', '归墟·浮光掠影'],
        ['缄默·玄岳枯心', '业果·折镜回刃', '孤月·忘忧剑吟'],
      ],
    },
    pope: {
      t4: ['蚀日', '叩钟', '紫绶'],
      t5: [
        ['终焉·判词星火', '红衣·绝罪法典', '白昼·烈冕遗诏'],
        ['永昼·牧日圣歌', '金阶·晨露恩书', '棘冕·缄默誓章'],
        ['万邦·铁典回声', '暗日·天秤倾覆', '紫帷·夜行裁律'],
      ],
    },
  };
  const poet = classPoetics[classId] || classPoetics.heavy;

  const t4Templates = [
    {
      prefix: poet.t4[0],
      tag: '穿甲重伤爆发脉',
      desc: `沿【${b2.name}】血统突破极限：无视 45% 防御，全技能伤害 +22%，专克深渊与血族！`,
      bonuses: { hp: 110, atk: 32, def: 9, crit: 14 },
      visual: { aura: '#ff9e00', weaponGlow: '#ffd166', cape: '#7f1d1d' },
      passiveUpgrade: { armorPen: 0.45, allDmgBonus: 0.22 },
    },
    {
      prefix: poet.t4[1],
      tag: '圣体不灭脉',
      desc: `沿【${b2.name}】血统铸就不死圣躯：获得致命伤复活 + 每回合自动回血 10% + 15% 护盾！`,
      bonuses: { hp: 165, atk: 24, def: 14, crit: 8 },
      visual: { aura: '#72efdd', weaponGlow: '#e0fbfc', cape: '#1d3557' },
      passiveUpgrade: { cheatDeath: true, turnRegenPct: 0.1, turnShieldPct: 0.15 },
    },
    {
      prefix: poet.t4[2],
      tag: '极速连招脉',
      desc: `沿【${b2.name}】血统蜕变神速：全部主动技能冷却 -1 回合，且全攻击附带 20% 吸血与暴伤 +40%！`,
      bonuses: { hp: 120, atk: 28, def: 10, crit: 16, dodge: 8 },
      visual: { aura: '#c77dff', weaponGlow: '#e0aaff', cape: '#3c096c' },
      passiveUpgrade: { cdReduce: 1, lifesteal: 0.2, critMultBonus: 0.4 },
    },
  ];

  if (depth === 2) {
    const coreWord = b2.name.slice(0, 2);
    // v29.2：每职业独立 3 词收尾，「执锋/守夜/行者」仅自然穿插在最贴合气质的职业中，告别全员复制粘贴
    const t4RoleMap = {
      heavy: ['执锋', '渊甲', '风斩'],
      magic: ['星吟', '霜镜', '雷契'],
      commander: ['旌帅', '垒主', '骑侯'],
      shield: ['城垣', '藤垒', '守夜'],
      spear: ['羽锋', '晷矛', '鸦骑'],
      paladin: ['祷师', '灯祝', '烛卫'],
      alchemist: ['炉匠', '药师', '衡徒'],
      priest: ['司烛', '聆铃', '祷灵'],
      wuwang: ['断客', '蜃刃', '行者'],
      pope: ['判官', '牧座', '帷卿'],
    };
    const t4Roles = t4RoleMap[classId] || ['铁誓', '灯祝', '风斩'];
    // v30.0：10 职业专属四阶终局被动差异化（保留原有键名，100% 兼容旧存档）
    const classT4Passive = {
      heavy: [{ hpToDmgPct: 0.14, allDmgBonus: 0.2 }, { turnRegenPct: 0.08, permanentThorns: 0.45 }, { lifesteal: 0.22, critMultBonus: 0.48 }],
      magic: [{ armorPen: 0.45, turnAoeBurn: true }, { turnShieldPct: 0.18, cdReduce: 1 }, { cdReduce: 1, critMultBonus: 0.45, allDmgBonus: 0.18 }],
      commander: [{ minionDmgBonus: 0.45, allDmgBonus: 0.2 }, { autoSummon: true, turnShieldPct: 0.16 }, { minionAuraDmg: true, cdReduce: 1 }],
      shield: [{ defReflectBonus: 1.8, permanentThorns: 0.55 }, { cheatDeath: true, turnShieldPct: 0.22 }, { turnShieldPct: 0.16, armorPen: 0.38, lifesteal: 0.14 }],
      spear: [{ armorPen: 0.55, allDmgBonus: 0.22 }, { dodgeCounter: 1.1, turnShieldPct: 0.14 }, { cdReduce: 1, critMultBonus: 0.52 }],
      paladin: [{ allDmgBonus: 0.22, turnAoeBurn: true }, { cheatDeath: true, turnRegenPct: 0.12 }, { turnRegenPct: 0.09, lifesteal: 0.2, turnAoeBurn: true }],
      alchemist: [{ armorPen: 0.52, turnAoeBurn: true }, { turnRegenPct: 0.11, lifesteal: 0.18 }, { cdReduce: 1, turnAoeBurn: true, armorPen: 0.35 }],
      priest: [{ allDmgBonus: 0.18, turnAoeBurn: true, armorPen: 0.35 }, { cheatDeath: true, turnRegenPct: 0.14, turnShieldPct: 0.18 }, { cdReduce: 1, turnRegenPct: 0.1 }],
      wuwang: [{ trueDmgBonus: 0.15, critMultBonus: 0.35 }, { dodgeCounter: 1.25, cheatDeath: true }, { cdReduce: 1, trueDmgBonus: 0.12, lifesteal: 0.18 }],
      pope: [{ armorPen: 0.55, allDmgBonus: 0.24 }, { permanentThorns: 0.5, turnShieldPct: 0.16 }, { cdReduce: 1, allDmgBonus: 0.2, turnAoeBurn: true }],
    };
    const clsP4 = classT4Passive[classId];
    return t4Templates.map((tpl, idx) => ({
      id: `${classId}:${pathIndices[0]}-${pathIndices[1]}-${idx}`,
      branchIndex: idx,
      name: `${tpl.prefix}·${coreWord}${t4Roles[idx]}`,
      tag: `${b2.name} · ${tpl.tag}`,
      desc: tpl.desc,
      bonuses: tpl.bonuses,
      visual: tpl.visual,
      passiveUpgrade: (clsP4 && clsP4[idx]) ? Object.assign({}, tpl.passiveUpgrade, clsP4[idx]) : tpl.passiveUpgrade,
      lineageDesc: `${b2.name} 专属四阶升华`,
    }));
  }

  // 第 4 次升阶（5阶终末诗篇）：按职业 × 四阶路线生成专属终阶名，告别模板化“xx神皇/xx帝皇”
  const t4Idx = pathIndices[2] || 0;
  const t4Choice = t4Templates[t4Idx] || t4Templates[0];
  const t5Names = (poet.t5 && poet.t5[t4Idx]) || poet.t5[0];
  const t5Matrix = [
    // 若 4 阶走了爆发脉
    [
      { name: t5Names[0], tag: '终极一击', desc: '全伤害 +48%、无视 100% 防御与护盾，以绝对破坏力碾碎终局！', bonuses: { hp: 180, atk: 52, def: 14, crit: 22 }, visual: { halo: '#ffd700', aura: '#ff4800', crown: 'royal' }, passiveUpgrade: { allDmgBonus: 0.48, armorPen: 1.0, ignoreShield: true } },
      { name: t5Names[1], tag: '暴击核爆', desc: '暴击率 +26%、暴伤 +75%，每次暴击有 60% 概率刷新全冷却！', bonuses: { hp: 170, atk: 48, def: 12, crit: 26 }, visual: { halo: '#ff006e', aura: '#ffd166', crown: 'royal' }, passiveUpgrade: { critMultBonus: 0.75, cdResetChance: 0.6 } },
      { name: t5Names[2], tag: '嗜血斩杀', desc: '全伤 32% 吸血 + 攻击附带 15% 最大生命重伤，越战越猛！', bonuses: { hp: 220, atk: 44, def: 15, crit: 18 }, visual: { halo: '#ff5400', aura: '#d90429', crown: 'royal' }, passiveUpgrade: { lifesteal: 0.32, hpToDmgPct: 0.15 } },
    ],
    // 若 4 阶走了不灭脉
    [
      { name: t5Names[0], tag: '万劫不灭', desc: '海量生命 + 每回合白嫖 30% 神盾与 15% 回血，攻击附加 18% 最大生命重伤！', bonuses: { hp: 300, atk: 38, def: 22, crit: 12 }, visual: { halo: '#00f5d4', aura: '#72efdd', crown: 'royal' }, passiveUpgrade: { turnShieldPct: 0.2, turnRegenPct: 0.15, hpToDmgPct: 0.18 } },
      { name: t5Names[1], tag: '终极反甲', desc: '常驻反弹 95% 所受伤害 + 防御×3 反伤，终局魔王自取灭亡！', bonuses: { hp: 260, atk: 40, def: 26, crit: 12 }, visual: { halo: '#ffd700', aura: '#e63946', crown: 'royal' }, passiveUpgrade: { permanentThorns: 0.95, defReflectBonus: 3.0 } },
      { name: t5Names[2], tag: '烈阳神域', desc: '全伤 +40%、每回合圣焰焚烧全场，且自带神佑复活！', bonuses: { hp: 240, atk: 44, def: 18, crit: 16 }, visual: { halo: '#fff3b0', aura: '#ffbe0b', crown: 'royal' }, passiveUpgrade: { allDmgBonus: 0.4, turnAoeBurn: true, cheatDeath: true } },
    ],
    // 若 4 阶走了极速脉
    [
      { name: t5Names[0], tag: '无限连招', desc: '释放技能 75% 概率立刻减免全冷却，且全伤 +38%！', bonuses: { hp: 185, atk: 46, def: 14, crit: 20, dodge: 12 }, visual: { halo: '#4cc9f0', aura: '#7209b7', crown: 'royal' }, passiveUpgrade: { cdResetChance: 0.75, allDmgBonus: 0.38 } },
      { name: t5Names[1], tag: '闪避反杀', desc: '闪避 +24%，每次闪避立即反击 150% 必爆重创，全伤 28% 吸血！', bonuses: { hp: 190, atk: 44, def: 13, crit: 18, dodge: 24 }, visual: { halo: '#72efdd', aura: '#4361ee', crown: 'royal' }, passiveUpgrade: { dodgeCounter: 1.5, lifesteal: 0.28 } },
      { name: t5Names[2], tag: '全能神威', desc: '无视 70% 防御 + 全伤 +42% + 每回合自动挂灼烧，主宰终局！', bonuses: { hp: 205, atk: 48, def: 15, crit: 20, dodge: 10 }, visual: { halo: '#e0aaff', aura: '#9d4edd', crown: 'royal' }, passiveUpgrade: { armorPen: 0.7, allDmgBonus: 0.42, turnAoeBurn: true } },
    ],
  ];

  const row = t5Matrix[t4Idx] || t5Matrix[0];
  return row.map((item, idx) => ({
    id: `${classId}:${pathIndices[0]}-${pathIndices[1]}-${pathIndices[2]}-${idx}`,
    branchIndex: idx,
    name: item.name,
    tag: `${t4Choice.prefix}脉 · ${item.tag}`,
    desc: item.desc,
    bonuses: item.bonuses,
    visual: item.visual,
    passiveUpgrade: item.passiveUpgrade,
    lineageDesc: `${b1.name} ➔ ${b2.name} 终末诗篇`,
  }));
};

// =====================================================================
// 技能解锁等级门槛 & 5级体系内进阶系统（严格保持各职业原有技能体系，逐级变强质变！）
// =====================================================================
window.Hakimi.SKILL_UNLOCK_LEVELS = [1, 1, 1]; // 开局 Lv.1 即解锁全 3 个主动技能，升级技能点专注强化 Lv.1→Lv.5 体系进阶！
window.Hakimi.xpForNextLevel = function (lv) {
  return Math.round(55 * Math.pow(1.36, lv - 1));
};

// v26.3 单一数据源：技能 Lv.1~Lv.5 威力与功能倍率（UI 预览与实战伤害共用，杜绝脱节！）
window.Hakimi.SKILL_DMG_SCALE = [1, 1, 1.15, 1.32, 1.50, 1.72];
window.Hakimi.SKILL_UTIL_SCALE = [1, 1, 1.14, 1.30, 1.48, 1.68];

window.Hakimi.applySkillMastery = function (skill, level, classId, skillIdx) {
  const lv = Math.max(0, Math.min(5, level || 0));
  const out = {
    id: skill.id,
    baseName: skill.name,
    name: skill.name,
    icon: skill.icon,
    cd: skill.cd,
    target: skill.target,
    desc: skill.desc,
    upgraded: !!skill.upgraded,
    level: lv,
    unlockLevel: window.Hakimi.SKILL_UNLOCK_LEVELS[skillIdx] || 1,
    effect: Object.assign({}, skill.effect),
    masteryNotes: [],
  };

  if (lv <= 1) return out;

  const rankSuffix = ['', '', '·精进', '·大师', '·宗师', '·圆满'];
  out.name = `${skill.name}${rankSuffix[lv]}`;
  const eff = out.effect;

  // 逐级数值跃升（读取单一数据源 SKILL_DMG_SCALE / SKILL_UTIL_SCALE）
  const dmgScale = window.Hakimi.SKILL_DMG_SCALE[lv];
  const utilScale = window.Hakimi.SKILL_UTIL_SCALE[lv];
  if (eff.dmgMult) eff.dmgMult = Number((eff.dmgMult * dmgScale).toFixed(2));
  if (eff.selfShieldPct) eff.selfShieldPct = Number((eff.selfShieldPct * utilScale).toFixed(2));
  if (eff.healPct) eff.healPct = Number((eff.healPct * utilScale).toFixed(2));
  if (eff.defToDmg) eff.defToDmg = Number((eff.defToDmg * dmgScale).toFixed(2));
  if (eff.shieldToDmg) eff.shieldToDmg = Number((eff.shieldToDmg * dmgScale).toFixed(2));
  if (eff.volleyMult) eff.volleyMult = Number((eff.volleyMult * dmgScale).toFixed(2));
  if (eff.minionScaleAll) eff.minionScaleAll = Number((eff.minionScaleAll * dmgScale).toFixed(2));
  if (eff.dot) eff.dot = Object.assign({}, eff.dot, { mult: Number((eff.dot.mult * dmgScale).toFixed(2)) });

  // Lv.3 ~ Lv.5 严格按“本职业技能体系”赋予更高级的机制进化！
  if (lv >= 3) {
    if (classId === 'heavy') {
      eff.armorPen = Math.min(1, (eff.armorPen || 0) + (lv >= 5 ? 0.45 : 0.25));
      if (lv >= 4 && eff.executePct) eff.executeBonus = (eff.executeBonus || 0.45) + 0.35;
      out.masteryNotes.push(`重剑破甲穿透+${Math.round(eff.armorPen * 100)}%`);
    } else if (classId === 'magic') {
      eff.armorPen = Math.min(1, (eff.armorPen || 0) + (lv >= 5 ? 0.35 : 0.18));
      if (eff.stunChance) eff.stunChance = Math.min(1, eff.stunChance + 0.15);
      if (lv >= 5 && eff.hits) eff.hits += 2;
      out.masteryNotes.push(`奥术魔穿与元素掌控强化`);
    } else if (classId === 'commander') {
      if (eff.summon && lv >= 4) eff.summon += 1;
      if (eff.dmgMult && lv >= 4) eff.debuff = eff.debuff || { type: 'vuln', turns: 2 };
      out.masteryNotes.push(eff.summon ? `军团征召与统帅护盾扩容` : `全军协同破甲威力飙升`);
    } else if (classId === 'shield') {
      if (eff.selfShieldPct && lv >= 4) eff.aoeDefPulse = (eff.aoeDefPulse || 0) + 1.2;
      if (eff.stunChance) eff.stunChance = Math.min(1, eff.stunChance + 0.18);
      out.masteryNotes.push(`铁壁护盾转化与震慑反震强化`);
    } else if (classId === 'spear') {
      if (eff.hits) eff.hits += lv >= 5 ? 2 : 1;
      eff.armorPen = Math.min(1, (eff.armorPen || 0) + (lv >= 5 ? 0.4 : 0.2));
      out.masteryNotes.push(`枪影连刺段数与穿甲跃升`);
    } else if (classId === 'paladin') {
      if (eff.healPct && lv >= 4) eff.selfShieldPct = (eff.selfShieldPct || 0) + 0.15;
      if (eff.dmgMult && lv >= 4) eff.healPct = (eff.healPct || 0) + 0.1;
      out.masteryNotes.push(`圣光审判附带额外圣盾与圣愈`);
    } else if (classId === 'alchemist') {
      if (eff.alchemyScale) eff.alchemyScale = Number((eff.alchemyScale + (lv >= 5 ? 0.08 : 0.04)).toFixed(2));
      if (eff.dmgMult && lv >= 4) eff.armorPen = Math.min(1, (eff.armorPen || 0) + 0.25);
      out.masteryNotes.push(`炼金配方催化与酸蚀破甲跃升`);
    } else if (classId === 'priest') {
      if (eff.healPct) eff.healPct = Number((eff.healPct + (lv >= 5 ? 0.12 : 0.06)).toFixed(2));
      if (lv >= 4) eff.selfShieldPct = Number(((eff.selfShieldPct || 0) + 0.1).toFixed(2));
      out.masteryNotes.push(`圣愈倍率与溢盾护佑大幅增强`);
    } else if (classId === 'wuwang') {
      if (eff.trueDmgPct) eff.trueDmgPct = Math.min(1, Number((eff.trueDmgPct + (lv >= 5 ? 0.2 : 0.1)).toFixed(2)));
      out.masteryNotes.push(`真伤转化比例最高直达 ${Math.round((eff.trueDmgPct || 0.5) * 100)}%`);
    } else if (classId === 'pope') {
      if (eff.sinBonusPerStack) eff.sinBonusPerStack = Number((eff.sinBonusPerStack + (lv >= 5 ? 0.14 : 0.07)).toFixed(2));
      if (eff.applySin && lv >= 4) eff.applySin += 1;
      out.masteryNotes.push(`【审判】罪孽引爆倍率与圣裁威力飙升`);
    }
  }

  // Lv.4 冷却缩减，Lv.5 圆满必爆/特效升格
  if (lv >= 4 && out.cd > 2) {
    out.cd -= 1;
    out.masteryNotes.push('宗师精熟：基础冷却 -1');
  }
  if (lv >= 5 && eff.dmgMult) {
    eff.forceCrit = true;
    out.masteryNotes.push('神话圆满：本次招式必定暴击且特效倍增！');
  }

  const boostPct = Math.round((dmgScale - 1) * 100);
  out.desc = `${skill.desc} 【Lv.${lv} 进阶：威力+${boostPct}%${out.masteryNotes.length ? ' · ' + out.masteryNotes.join('，') : ''}】`;
  return out;
};
