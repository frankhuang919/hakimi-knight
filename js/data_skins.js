// 哈基米骑士 v29.0 - 6 档 10 职业 = 60 款圣衣皮肤系统 & 5 题 3 选 1 定制皮肤工坊（纯数据层）
window.Hakimi = window.Hakimi || {};

window.Hakimi.SKIN_TIER_ORDER = ['common', 'intermediate', 'advanced', 'special', 'epic', 'mythic'];

window.Hakimi.SKIN_TIERS = {
  common: {
    id: 'common', name: '普通', rank: 1, color: '#9ca3af', border: '#6b7280', bg: '#16141a',
    source: 'furnace', shopCost: 800, desc: '哑光涂装与徽记染色',
  },
  intermediate: {
    id: 'intermediate', name: '中级', rank: 2, color: '#7ea8a0', border: '#5e8880', bg: '#13191b',
    source: 'furnace', shopCost: 1800, desc: '金属渐变、披风滚边与待机微尘',
  },
  advanced: {
    id: 'advanced', name: '高级', rank: 3, color: '#78b5df', border: '#5690ba', bg: '#111722',
    source: 'furnace', shopCost: 3500, desc: '呼吸光晕、挥刀残影与专属受击火花',
  },
  special: {
    id: 'special', name: '特级', rank: 4, color: '#be95ec', border: '#9c72cd', bg: '#191224',
    source: 'merchant', shopCost: 0, desc: '轮廓饰件（骨翼/符文环/荆棘冠/残破战旗）与暴击闪帧',
  },
  epic: {
    id: 'epic', name: '史诗', rank: 5, color: '#dfa44f', border: '#bd8232', bg: '#1d140e',
    source: 'merchant', shopCost: 0, desc: '动态流光、专属弹道拖尾、悬浮残影待机与专属飘字色板',
  },
  mythic: {
    id: 'mythic', name: '神话', rank: 6, color: '#eb6475', border: '#d14357', bg: '#211015',
    source: 'merchant', shopCost: 0, desc: '完全重绘级圣像造型、专属入场击杀特效与 1 条克制微规则词条',
  },
};

window.Hakimi.SKIN_EMBER_BOX_COST = 2600;

// 6 档阶梯皮肤蓝图：10 职业 × 6 档 = 60 款，每款均完全覆盖当前装备造型
(function buildAllSkins() {
  function hexMix(a, b, ratio) {
    const pa = a.replace('#', '');
    const pb = b.replace('#', '');
    const r = Math.round(parseInt(pa.slice(0, 2), 16) * (1 - ratio) + parseInt(pb.slice(0, 2), 16) * ratio);
    const g = Math.round(parseInt(pa.slice(2, 4), 16) * (1 - ratio) + parseInt(pb.slice(2, 4), 16) * ratio);
    const bl = Math.round(parseInt(pa.slice(4, 6), 16) * (1 - ratio) + parseInt(pb.slice(4, 6), 16) * ratio);
    return '#' + [r, g, bl].map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');
  }

  // 每职业 6 档：名称、专属主色、副色、辉光、饰件、以及神话档唯一克制微规则词条
  const CLASS_BLUEPRINTS = {
    heavy: {
      roleLabel: '重剑骑士',
      helmet: 'greathelm',
      weapon: 'greatsword',
      tiers: [
        { key: 'common', name: '灰烬铁卫', base: '#5f5b59', accent: '#a89f91', glow: '#b8aa96', cape: '#3a3533', ornament: null },
        { key: 'intermediate', name: '猩红誓卫', base: '#7d2828', accent: '#c8a45c', glow: '#d97852', cape: '#4a1717', ornament: null },
        { key: 'advanced', name: '铸火断城者', base: '#8c3b1e', accent: '#e5b96c', glow: '#ff964f', cape: '#3e1a0f', ornament: null },
        { key: 'special', name: '烬骨裁决官', base: '#3d2226', accent: '#d9b589', glow: '#e85d5d', cape: '#2a1216', ornament: 'bone_wings' },
        { key: 'epic', name: '赤曜熔炉皇', base: '#6e161d', accent: '#f2c16b', glow: '#ff7034', cape: '#2e0b10', ornament: 'thorn_crown' },
        {
          key: 'mythic', name: '焚天日蚀巨像', base: '#2c1116', accent: '#f3d28f', glow: '#ff5252', cape: '#19080c', ornament: 'eclipse_halo', halo: '#f3d28f',
          perk: { id: 'skin_heavy_shield', label: '开战获 12% 最大生命铸铁护盾', startShieldPct: 0.12 },
        },
      ],
    },
    magic: {
      roleLabel: '奥术魔骑',
      helmet: 'arcanearmet',
      weapon: 'runeblade',
      tiers: [
        { key: 'common', name: '靛蓝学徒', base: '#364d75', accent: '#9fb4d1', glow: '#89b6e8', cape: '#1e2c45', ornament: null },
        { key: 'intermediate', name: '星纱秘剑士', base: '#26447c', accent: '#90c7dc', glow: '#64d2ff', cape: '#142342', ornament: null },
        { key: 'advanced', name: '霜渊咏唱者', base: '#1e4e6e', accent: '#9ce6f0', glow: '#5be0e5', cape: '#10293d', ornament: null },
        { key: 'special', name: '星轨织命师', base: '#232856', accent: '#c3b1f0', glow: '#9680f2', cape: '#141736', ornament: 'rune_ring' },
        { key: 'epic', name: '极光裂隙者', base: '#14334d', accent: '#a8f2e8', glow: '#38e8d6', cape: '#0a1b2b', ornament: 'rune_ring' },
        {
          key: 'mythic', name: '苍穹秘典化身', base: '#191940', accent: '#e7dcff', glow: '#78b8ff', cape: '#0d0d26', ornament: 'eclipse_halo', halo: '#9ad8ff',
          perk: { id: 'skin_magic_soul', label: '开战额外携带 1 格战魂', startSoul: 1 },
        },
      ],
    },
    commander: {
      roleLabel: '统帅骑士',
      helmet: 'royalhelm',
      weapon: 'halberd',
      tiers: [
        { key: 'common', name: '旧垒旗官', base: '#5e5648', accent: '#bfa573', glow: '#c8b282', cape: '#393226', ornament: null },
        { key: 'intermediate', name: '鎏金近卫长', base: '#6e5028', accent: '#e0bd74', glow: '#e8c474', cape: '#473013', ornament: null },
        { key: 'advanced', name: '焦土先锋官', base: '#5c3c27', accent: '#e3ad68', glow: '#e89848', cape: '#331d12', ornament: null },
        { key: 'special', name: '残旗孤军统', base: '#3d332a', accent: '#d8b679', glow: '#d99e4e', cape: '#241c16', ornament: 'tattered_banner' },
        { key: 'epic', name: '铁冠征伐侯', base: '#4a2923', accent: '#f0ca7d', glow: '#f5b95d', cape: '#291210', ornament: 'tattered_banner' },
        {
          key: 'mythic', name: '不落圣旗帝帅', base: '#3b2416', accent: '#f7df9d', glow: '#ffd166', cape: '#24110b', ornament: 'seraph_wings', halo: '#f7df9d',
          perk: { id: 'skin_cmd_minion', label: '召唤侍从伤害 +15%', minionDmgBonus: 0.15 },
        },
      ],
    },
    shield: {
      roleLabel: '铁壁盾卫',
      helmet: 'bascinet',
      weapon: 'tower_shield',
      tiers: [
        { key: 'common', name: '石墙哨卫', base: '#525c61', accent: '#9aa7ad', glow: '#a9b8be', cape: '#2e363b', ornament: null },
        { key: 'intermediate', name: '青铜铸堡', base: '#4d5d4e', accent: '#b7a474', glow: '#9cc29b', cape: '#283329', ornament: null },
        { key: 'advanced', name: '寒铁磐石卫', base: '#2c4854', accent: '#9cc4cc', glow: '#76c5d1', cape: '#182b33', ornament: null },
        { key: 'special', name: '棘钢镇狱官', base: '#2a3338', accent: '#c9b489', glow: '#85b3a8', cape: '#151b1e', ornament: 'thorn_crown' },
        { key: 'epic', name: '玄武星垒王', base: '#1d3b3d', accent: '#a8e0cc', glow: '#5cd6b8', cape: '#0e2224', ornament: 'rune_ring' },
        {
          key: 'mythic', name: '永恒圣盾泰坦', base: '#1d2730', accent: '#e2d7ae', glow: '#88f0df', cape: '#0d151b', ornament: 'eclipse_halo', halo: '#88f0df',
          perk: { id: 'skin_shield_thorns', label: '常驻反弹伤害 +10%', permanentThorns: 0.1 },
        },
      ],
    },
    spear: {
      roleLabel: '破阵枪骑',
      helmet: 'hounskull',
      weapon: 'lance',
      tiers: [
        { key: 'common', name: '灰羽巡枪', base: '#57606b', accent: '#b3bdc7', glow: '#b8cde0', cape: '#2f3740', ornament: null },
        { key: 'intermediate', name: '银风突骑', base: '#4a607a', accent: '#d1dce8', glow: '#9dc4f0', cape: '#243447', ornament: null },
        { key: 'advanced', name: '霆锋破城枪', base: '#2c4966', accent: '#c4e0f5', glow: '#6bc4ff', cape: '#16283d', ornament: null },
        { key: 'special', name: '鸦羽追魂枪', base: '#262936', accent: '#b5bed4', glow: '#90a6f5', cape: '#141621', ornament: 'bone_wings' },
        { key: 'epic', name: '苍穹彗星枪', base: '#1a2f4d', accent: '#d9ecff', glow: '#5ce1ff', cape: '#0c192d', ornament: 'seraph_wings' },
        {
          key: 'mythic', name: '贯日雷霆神骑', base: '#1a2238', accent: '#f7e5b0', glow: '#80e5ff', cape: '#0b1020', ornament: 'eclipse_halo', halo: '#f7e5b0',
          perk: { id: 'skin_spear_crit', label: '暴击率额外 +5%', critBonus: 5 },
        },
      ],
    },
    paladin: {
      roleLabel: '黎明圣骑',
      helmet: 'wingedhelm',
      weapon: 'warhammer',
      tiers: [
        { key: 'common', name: '修院见习', base: '#756b5e', accent: '#cfc3ab', glow: '#e0d3b6', cape: '#40382e', ornament: null },
        { key: 'intermediate', name: '晨曦誓约', base: '#6e5f44', accent: '#e3c786', glow: '#edd291', cape: '#4a3d27', ornament: null },
        { key: 'advanced', name: '金翼圣堂卫', base: '#7d6230', accent: '#f0d897', glow: '#ffd97d', cape: '#4d3716', ornament: null },
        { key: 'special', name: '枯冕赎罪官', base: '#4a3b34', accent: '#e0be86', glow: '#f0bd65', cape: '#2b201c', ornament: 'thorn_crown' },
        { key: 'epic', name: '炽羽裁决圣', base: '#594225', accent: '#fff0bf', glow: '#ffdf78', cape: '#332210', ornament: 'seraph_wings' },
        {
          key: 'mythic', name: '破晓圣耀代行', base: '#402c1b', accent: '#fff6d1', glow: '#ffe184', cape: '#24170c', ornament: 'seraph_wings', halo: '#fff0b3',
          perk: { id: 'skin_paladin_regen', label: '每回合额外回复 3% 最大生命', turnRegenPct: 0.03 },
        },
      ],
    },
    alchemist: {
      roleLabel: '炼金术士',
      helmet: 'alchemisthelm',
      weapon: 'censor',
      tiers: [
        { key: 'common', name: '灰瓶药师', base: '#4d5c4e', accent: '#9fb09e', glow: '#9ec49b', cape: '#273329', ornament: null },
        { key: 'intermediate', name: '翠雾调剂者', base: '#305941', accent: '#a7cfa4', glow: '#78d98e', cape: '#193324', ornament: null },
        { key: 'advanced', name: '腐液炼炉师', base: '#2a5233', accent: '#c9e38a', glow: '#96e84f', cape: '#142e1b', ornament: null },
        { key: 'special', name: '骸骨瘟疫医', base: '#2d3028', accent: '#c9c29e', glow: '#a9e35d', cape: '#181a14', ornament: 'bone_wings' },
        { key: 'epic', name: '贤者赤汞宗', base: '#2b4032', accent: '#e5d48e', glow: '#5ef2b3', cape: '#142419', ornament: 'rune_ring' },
        {
          key: 'mythic', name: '黄金嬗变秘尊', base: '#1e3028', accent: '#f0df9c', glow: '#9ef01a', cape: '#0e1c16', ornament: 'eclipse_halo', halo: '#9ef01a',
          perk: { id: 'skin_alc_potion', label: '常规药水效果 +10%', potionPowerBonus: 0.1 },
        },
      ],
    },
    priest: {
      roleLabel: '圣光牧师',
      helmet: 'priestmitre',
      weapon: 'staff',
      tiers: [
        { key: 'common', name: '灰袍辅祭', base: '#69666e', accent: '#bfbac7', glow: '#d2ccde', cape: '#3a3640', ornament: null },
        { key: 'intermediate', name: '银烛祷告者', base: '#4c526e', accent: '#d9d2c5', glow: '#d9e3f5', cape: '#2a2e40', ornament: null },
        { key: 'advanced', name: '苍羽祝圣者', base: '#2e5766', accent: '#d6ebe6', glow: '#84e3d7', cape: '#18323b', ornament: null },
        { key: 'special', name: '白骨司丧祭', base: '#3d363c', accent: '#dbd0be', glow: '#bfe8e2', cape: '#241e23', ornament: 'seraph_wings' },
        { key: 'epic', name: '祈光琉璃主', base: '#264257', accent: '#f2e8c9', glow: '#8ff2e8', cape: '#132433', ornament: 'rune_ring' },
        {
          key: 'mythic', name: '慈悲星穹主教', base: '#2b2a42', accent: '#fff4d4', glow: '#9ef5e8', cape: '#171626', ornament: 'seraph_wings', halo: '#fff4d4',
          perk: { id: 'skin_priest_gold', label: '战利品金币获取 +12%', goldBonus: 0.12 },
        },
      ],
    },
    wuwang: {
      roleLabel: '无妄剑主',
      helmet: 'wuwanghelm',
      weapon: 'greatsword',
      tiers: [
        { key: 'common', name: '寂影刀侍', base: '#3e424d', accent: '#8b99ad', glow: '#94b0cf', cape: '#202229', ornament: null },
        { key: 'intermediate', name: '断念青锋', base: '#233b4a', accent: '#89c4cc', glow: '#4fd1c5', cape: '#12222b', ornament: null },
        { key: 'advanced', name: '虚烬斩妄客', base: '#1a2d40', accent: '#9ae6e2', glow: '#00f5d4', cape: '#0c1824', ornament: null },
        { key: 'special', name: '无相骸锋主', base: '#24222c', accent: '#a7c5c9', glow: '#36f0d8', cape: '#121017', ornament: 'bone_wings' },
        { key: 'epic', name: '永寂裂空者', base: '#141b2d', accent: '#bdfcf2', glow: '#00e5c8', cape: '#090c17', ornament: 'rune_ring' },
        {
          key: 'mythic', name: '太虚斩神无妄', base: '#0e1421', accent: '#d9fff7', glow: '#00f5d4', cape: '#06090f', ornament: 'eclipse_halo', halo: '#00f5d4',
          perk: { id: 'skin_wuwang_critbreak', label: '整场首个暴击额外削减 1 点韧性', skinFirstCritBreak: true },
        },
      ],
    },
    pope: {
      roleLabel: '帝国教皇',
      helmet: 'popecrown',
      weapon: 'staff',
      tiers: [
        { key: 'common', name: '灰冕司铎', base: '#594b54', accent: '#bda988', glow: '#cfc0a5', cape: '#33282f', ornament: null },
        { key: 'intermediate', name: '绯绒枢机', base: '#5e2336', accent: '#dbc081', glow: '#e08989', cape: '#36121e', ornament: null },
        { key: 'advanced', name: '紫金审罪者', base: '#3d224f', accent: '#e8c780', glow: '#c994eb', cape: '#21102e', ornament: null },
        { key: 'special', name: '荆冕审判长', base: '#2e1a2b', accent: '#e3be76', glow: '#db6e9c', cape: '#1a0d18', ornament: 'thorn_crown' },
        { key: 'epic', name: '天秤裁决皇', base: '#361630', accent: '#f5d78c', glow: '#e8b366', cape: '#1f0b1b', ornament: 'tattered_banner' },
        {
          key: 'mythic', name: '永恒日蚀教皇', base: '#210f1d', accent: '#ffe6a3', glow: '#ff90a4', cape: '#120710', ornament: 'eclipse_halo', halo: '#ffe6a3',
          perk: { id: 'skin_pope_abyss', label: '深渊侵蚀伤害减免 +8%', abyssResist: 0.08 },
        },
      ],
    },
  };

  const tiers = window.Hakimi.SKIN_TIERS;
  const allSkins = [];

  Object.entries(CLASS_BLUEPRINTS).forEach(([classId, bp]) => {
    bp.tiers.forEach((def) => {
      const tInfo = tiers[def.key];
      const rank = tInfo.rank;
      const bodyHi = rank === 1 ? hexMix(def.base, '#c7c2ba', 0.14) : hexMix(def.base, '#f0e7d8', 0.3 + rank * 0.04);
      const bodyMid = def.base;
      const bodyDark = hexMix(def.base, '#0b0910', rank === 1 ? 0.45 : 0.62);
      const floatColor = rank >= 5 ? def.glow : '#ebe2cd';
      allSkins.push({
        id: `${classId}_${def.key}`,
        classId,
        roleLabel: bp.roleLabel,
        tier: def.key,
        tierName: tInfo.name,
        rank,
        name: def.name,
        source: tInfo.source,
        shopCost: tInfo.shopCost,
        helmet: bp.helmet,
        weapon: bp.weapon,
        palette: {
          hi: bodyHi,
          mid: bodyMid,
          dark: bodyDark,
          trim: def.accent,
          accent: def.accent,
          eyeColor: def.glow,
          cape: def.cape,
          capeTrim: def.accent,
          weaponGlow: rank >= 2 ? def.glow : null,
          aura: rank >= 3 ? def.glow : null,
          halo: def.halo || (rank >= 6 ? def.accent : null),
          floatColor,
        },
        ornament: def.ornament || null,
        hasDust: rank >= 2,
        hasSlashTrail: rank >= 3,
        hasCritFlash: rank >= 4,
        hasAfterimage: rank >= 5,
        hasMythicIntro: rank >= 6,
        mythicPerk: def.perk || null,
        isCustom: false,
      });
    });
  });

  window.Hakimi.SKINS = allSkins;
  window.Hakimi.SKIN_CLASS_LABELS = Object.fromEntries(
    Object.entries(CLASS_BLUEPRINTS).map(([k, v]) => [k, v.roleLabel])
  );
  window.Hakimi.SKIN_CLASS_META = Object.fromEntries(
    Object.entries(CLASS_BLUEPRINTS).map(([k, v]) => [k, { roleLabel: v.roleLabel, helmet: v.helmet, weapon: v.weapon }])
  );
})();

// ---- 位面秘商「定制皮肤」5 道题 × 3 选 1 题库 ----
window.Hakimi.CUSTOM_SKIN_QUIZ = [
  {
    id: 'material',
    title: '第一问 · 选择圣衣基底材质',
    subtitle: '决定躯甲与披风的冷暖质地',
    options: [
      { id: 'obsidian', name: '黑曜锻铁', desc: '沉重吸光的夜铁甲面', titleWord: '黑曜', base: '#211c28', hi: '#5a5068', dark: '#0c0910', cape: '#17111e' },
      { id: 'palebone', name: '苍白圣骨', desc: '森冷旧象牙般的骸甲', titleWord: '苍骨', base: '#756e65', hi: '#d6cec0', dark: '#2b2620', cape: '#332c28' },
      { id: 'dragonscale', name: '烬金龙鳞', desc: '暗红泛金的古龙重鳞', titleWord: '烬鳞', base: '#4a1c1a', hi: '#9e503d', dark: '#1c0908', cape: '#2e0f0e' },
    ],
  },
  {
    id: 'glow',
    title: '第二问 · 选择主色辉光',
    subtitle: '浸染眼瞳、镶边与周身光晕',
    options: [
      { id: 'crimson', name: '血月绯红', desc: '暗赤如蚀月沉血', titleWord: '血月', accent: '#d9b589', glow: '#e8485e', floatColor: '#ff96a3' },
      { id: 'abyssal', name: '幽渊苍青', desc: '冷冽如沉海底火', titleWord: '幽渊', accent: '#b7dce0', glow: '#38e8d6', floatColor: '#98fff2' },
      { id: 'solar', name: '烈阳圣金', desc: '古铜鎏金如最后黎明', titleWord: '烈阳', accent: '#f2cf84', glow: '#ffd166', floatColor: '#fff0ad' },
    ],
  },
  {
    id: 'ornament',
    title: '第三问 · 选择轮廓饰件',
    subtitle: '铸就剪影上独一无二的威仪',
    options: [
      { id: 'bone_wings', name: '堕天骨翼', desc: '展开双翼的苍白骨刃', ornament: 'bone_wings' },
      { id: 'rune_ring', name: '浮游符文环', desc: '缓旋周身的蚀刻星环', ornament: 'rune_ring' },
      { id: 'thorn_crown', name: '荆棘日蚀冠', desc: '凌驾盔顶的尖刺王冕', ornament: 'thorn_crown' },
    ],
  },
  {
    id: 'weapon',
    title: '第四问 · 选择武器光效',
    subtitle: '挥刃时缠绕兵锋的异象',
    options: [
      { id: 'thunder', name: '雷霆裂纹', desc: '刃口窜动高频电弧', weaponFx: 'thunder' },
      { id: 'frost', name: '寒星霜辉', desc: '刃锋凝结飘散冰晶', weaponFx: 'frost' },
      { id: 'hellfire', name: '业火熔流', desc: '剑脊流淌灼热余烬', weaponFx: 'hellfire' },
    ],
  },
  {
    id: 'ambient',
    title: '第五问 · 选择周身氛围',
    subtitle: '随呼吸在战场飘散的意境',
    options: [
      { id: 'embers', name: '余烬浮尘', desc: '自足下缓缓升腾的火星', ambientFx: 'embers' },
      { id: 'afterimage', name: '暗影残影', desc: '交错游移的幽影分身', ambientFx: 'afterimage' },
      { id: 'feathers', name: '圣痕光羽', desc: '轻盈落下的圣洁光羽', ambientFx: 'feathers' },
    ],
  },
];

window.Hakimi.buildCustomSkinFromAnswers = function (classId, answers) {
  const quiz = window.Hakimi.CUSTOM_SKIN_QUIZ;
  const pick = (idx) => {
    const q = quiz[idx];
    const ans = answers && answers[q.id];
    return q.options.find((o) => o.id === ans) || q.options[0];
  };
  const mat = pick(0);
  const glow = pick(1);
  const orn = pick(2);
  const wfx = pick(3);
  const afx = pick(4);
  const meta = (window.Hakimi.SKIN_CLASS_META && window.Hakimi.SKIN_CLASS_META[classId]) || { roleLabel: '骑士', helmet: 'greathelm', weapon: 'greatsword' };
  const suffix = Math.floor(1000 + Math.random() * 8999);
  const name = `${glow.titleWord}${mat.titleWord}·${meta.roleLabel}`;
  return {
    id: `custom_${Date.now()}_${suffix}`,
    classId,
    roleLabel: meta.roleLabel,
    tier: 'epic',
    tierName: '定制·史诗',
    rank: 5,
    name,
    source: 'custom',
    shopCost: 0,
    helmet: meta.helmet,
    weapon: meta.weapon,
    palette: {
      hi: mat.hi,
      mid: mat.base,
      dark: mat.dark,
      trim: glow.accent,
      accent: glow.accent,
      eyeColor: glow.glow,
      cape: mat.cape,
      capeTrim: glow.accent,
      weaponGlow: glow.glow,
      aura: glow.glow,
      halo: orn.ornament === 'thorn_crown' ? glow.accent : null,
      floatColor: glow.floatColor,
    },
    ornament: orn.ornament,
    weaponFx: wfx.weaponFx,
    ambientFx: afx.ambientFx,
    hasDust: true,
    hasSlashTrail: true,
    hasCritFlash: true,
    hasAfterimage: afx.ambientFx === 'afterimage',
    hasMythicIntro: false,
    mythicPerk: null,
    isCustom: true,
  };
};

window.Hakimi.getSkinsForClass = function (classId, codex) {
  const base = (window.Hakimi.SKINS || []).filter((s) => s.classId === classId);
  const customs = (codex && Array.isArray(codex.customSkins) ? codex.customSkins : []).filter((s) => s && s.classId === classId);
  return base.concat(customs);
};

window.Hakimi.getSkinById = function (skinId, codex) {
  if (!skinId) return null;
  const hit = (window.Hakimi.SKINS || []).find((s) => s.id === skinId);
  if (hit) return hit;
  if (codex && Array.isArray(codex.customSkins)) {
    return codex.customSkins.find((s) => s && s.id === skinId) || null;
  }
  return null;
};
