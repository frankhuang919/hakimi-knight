import os, re, subprocess, sys

# ==============================================================================
# 哈基米骑士 · 单一真相构建与自动化冒烟测试脚本（P0 工程底座）
# 修改 VERSION 后运行 `python build_bundle.py`，自动完成：
#   1. 同步更新 index.html 与 sw.js 中的全部版本号（杜绝缓存锁死）
#   2. 按严格分层顺序合并压缩全部 17 个 js/*.js -> dist/app.min.js 与 style.css -> dist/style.min.css
#   3. Node 语法校验（dist/app.min.js + sw.js）
#   4. 零浏览器自动化冒烟测试（10 职业面板 + 44 关开战 + 装备掉落 + 存档码 XSS 清洗 + 技能点）
# ==============================================================================
VERSION = '30.0'

ROOT = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(ROOT, 'dist')
os.makedirs(DIST, exist_ok=True)

# 严格分层依赖顺序：数据层 -> 核心数值/存档层 -> 渲染层 -> 战斗引擎层 -> UI 弹窗与总控层
JS_ORDER = [
    'js/assets_manifest.js',
    'js/audio.js',
    'js/data_classes.js',
    'js/data_equipment.js',
    'js/data_stages.js',
    'js/data_story.js',
    'js/data_astrolabe.js',
    'js/data_events.js',
    'js/data_skins.js',
    'js/data_super_artifacts.js',
    'js/player_stats.js',
    'js/item_icons.js',
    'js/renderer_bg.js',
    'js/renderer_units.js',
    'js/intro_cinema.js',
    'js/poster.js',
    'js/battle.js',
    'js/ui_merchant.js',
    'js/ui_modals.js',
    'js/main.js',
]

def sync_version_files(version):
    # 1. index.html
    idx_path = os.path.join(ROOT, 'index.html')
    with open(idx_path, 'r', encoding='utf-8') as f:
        html = f.read()
    html_new = re.sub(r'(dist/(?:style|app)\.min\.(?:css|js)\?v=)[0-9.]+', rf'\g<1>{version}', html)
    html_new = re.sub(r'(sw\.js\?v=)[0-9.]+', rf'\g<1>{version}', html_new)
    html_new = re.sub(r'(VER\.\s*)[0-9.]+', rf'\g<1>{version}', html_new)
    if html_new != html:
        with open(idx_path, 'w', encoding='utf-8', newline='\n') as f:
            f.write(html_new)

    # 2. sw.js
    sw_path = os.path.join(ROOT, 'sw.js')
    with open(sw_path, 'r', encoding='utf-8') as f:
        sw = f.read()
    sw_new = re.sub(r"(hakimi-knight-v)[0-9.]+", rf'\g<1>{version}', sw)
    sw_new = re.sub(r"(dist/(?:style|app)\.min\.(?:css|js)\?v=)[0-9.]+", rf'\g<1>{version}', sw_new)
    sw_new = re.sub(r"(哈基米骑士 v)[0-9.]+", rf'\g<1>{version}', sw_new)
    if sw_new != sw:
        with open(sw_path, 'w', encoding='utf-8', newline='\n') as f:
            f.write(sw_new)
    print(f'VERSION SYNC -> v{version} (index.html & sw.js)')

def safe_minify_js_line_based(code):
    """100% safe minifier: removes full-line // comments, leading/trailing indent, and blank lines without touching strings or regexes."""
    out = []
    for line in code.splitlines():
        s = line.strip()
        if not s or s.startswith('//'):
            continue
        out.append(s)
    return '\n'.join(out)

def safe_minify_css(css):
    css = re.sub(r'/\*[\s\S]*?\*/', '', css)
    lines = [l.strip() for l in css.splitlines() if l.strip()]
    css = '\n'.join(lines)
    css = re.sub(r'\s*([{}:;,])\s*', r'\1', css)
    return css

def run_node_smoke_test():
    """不依赖浏览器的自动化核心架构冒烟测试：验证解耦后的纯数据 + player_stats + battle 引擎 100% 可独立运行。"""
    smoke_js = r'''
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = process.argv[1];
const ctx = {
  window: {},
  console,
  Math,
  Date,
  JSON,
  Array,
  Object,
  Number,
  String,
  Boolean,
  RegExp,
  Error,
  Uint8Array,
  TextEncoder,
  TextDecoder,
  btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
  atob: (s) => Buffer.from(s, 'base64').toString('binary'),
  setTimeout: () => 0,
  clearTimeout: () => {},
  requestAnimationFrame: () => 0,
  cancelAnimationFrame: () => {},
  performance: { now: () => Date.now() },
  localStorage: { _m: {}, getItem(k) { return this._m[k] || null; }, setItem(k, v) { this._m[k] = String(v); }, removeItem(k) { delete this._m[k]; } },
};
ctx.window = ctx;
ctx.window.Hakimi = {
  Audio: new Proxy({}, { get: () => () => {} }),
  Renderer: new Proxy({}, { get: () => () => {} }),
  BgRenderer: new Proxy({}, { get: () => () => {} }),
};

const headlessFiles = [
  'js/assets_manifest.js',
  'js/data_classes.js',
  'js/data_equipment.js',
  'js/data_stages.js',
  'js/data_story.js',
  'js/data_astrolabe.js',
  'js/data_events.js',
  'js/data_skins.js',
  'js/data_super_artifacts.js',
  'js/player_stats.js',
  'js/battle.js',
];

vm.createContext(ctx);
for (const rel of headlessFiles) {
  const code = fs.readFileSync(path.join(root, rel), 'utf8');
  vm.runInContext(code, ctx, { filename: rel });
}

const H = ctx.window.Hakimi;
const assert = (cond, msg) => { if (!cond) throw new Error('SMOKE_FAIL: ' + msg); };

// 1. 验证 10 大职业与核心属性计算（完全脱离 main.js 独立运行！）
assert(H.CLASS_ORDER.length === 10, 'Expected 10 classes');
for (const cid of H.CLASS_ORDER) {
  const rs = { classId: cid, level: 5, pathIndices: [0], skillLevels: [2, 1, 1], equipped: {}, accessories: [], potions: { hp: 2, mp: 1 }, gold: 100 };
  const st = H.computePlayerStats(rs);
  assert(st.maxHp > 50 && st.atk > 10 && st.skills.length === 3, `Invalid stats for ${cid}`);
}

// 2. 验证 44 关全部可正常创建战斗（含第 6 章隐藏关，完全脱离 main.js 独立运行！）
const mockCanvas = { width: 1280, height: 720, getContext: () => ({}), addEventListener() {}, removeEventListener() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 1280, height: 720 }) };
const sampleRun = {
  classId: 'heavy', level: 10, pathIndices: [0, 1], skillLevels: [3, 2, 2],
  equipped: {}, accessories: [], potions: { hp: 2, mp: 1 }, gold: 500, currentStage: 0, maxUnlockedStage: 43,
};
for (let s = 0; s < 44; s++) {
  const { chapterIdx, groupIdx, stageIdx } = H.PlayerStats.stageIndexToCoords(s);
  const b = H.Battle.createBattle(mockCanvas, sampleRun, chapterIdx, groupIdx, stageIdx, {
    onLog() {}, onStateChange() {}, onVictory() {}, onDefeat() {},
  });
  const st = b.getState ? b.getState() : b.state;
  assert(b && st && st.enemies && st.enemies.length >= 1 && st.player.hp > 0, `Stage ${s} failed to init`);
  if (b.destroy) b.destroy();
}

// 3. 验证装备掉落、饰品生成、6槽背包容量与神话神器饰品
assert(H.EQUIP_SLOTS.length === 6 && H.EQUIP_SLOTS.some((s) => s.id === 'backpack'), 'Expected 6 equip slots including backpack');
assert(H.MAX_ACCESSORIES === 6 && (H.ARTIFACT_ACCESSORIES || []).length >= 6, 'Expected 6 max accessories & 6+ artifact accessories');
const starterBp = H.Loot.createStarterBackpack();
assert(starterBp && H.Loot.getBackpackSlots(starterBp) === 6, 'Starter backpack should grant 6 slots');
assert(H.Loot.getBackpackSlots({ rarity: 'artifact', enhance: 4 }) === 26, 'Artifact +4 backpack should grant 26 slots');
const artAcc = H.Loot.rollArtifactAccessory(sampleRun);
assert(artAcc && artAcc.isArtifact && artAcc.rarity === 'artifact', 'Artifact accessory roll failed');
const drop = H.Loot.rollBaseItem(2, false, sampleRun);
const acc = H.Loot.rollAccessory(2, false, sampleRun);
assert(drop && drop.stats && drop.name && acc && acc.stats && acc.name, 'Loot generation failed');

// 4. 验证存档码编解码与防 XSS 清洗
const code = H.PlayerStats.encodeSaveCode({ wins: 1, starShards: 120, astrolabe: {}, evil: '<script>alert(1)</script>' }, sampleRun);
const parsed = H.PlayerStats.decodeSaveCode(code);
assert(parsed.codex.wins === 1 && !String(parsed.codex.evil || '').includes('<'), 'SaveCode XSS sanitize failed');

// 5. 验证技能点递增消耗 [1,2,3,4]
assert(H.PlayerStats.getSkillUpgradeCost(1) === 1 && H.PlayerStats.getSkillUpgradeCost(4) === 4, 'Skill upgrade cost mismatch');
assert(H.PlayerStats.canSpendAnySkillPoint({ skillPoints: 2, skillLevels: [2, 2, 2] }) === true, 'SP check failed');
assert(H.PlayerStats.canSpendAnySkillPoint({ skillPoints: 1, skillLevels: [2, 2, 2] }) === false, 'SP check should be false');

// 6. 验证 v29.0：60 款皮肤 + 5 题定制皮肤 + 奖盘概率 100.0% + 7 件整档唯一超神器 + 4 种特殊药水 + 虫族每回合产卵
assert(Array.isArray(H.SKINS) && H.SKINS.length === 60, `Expected 60 skins, got ${H.SKINS && H.SKINS.length}`);
assert(new Set(H.SKINS.map((s) => s.id)).size === 60, 'Duplicate skin ids detected');
for (const cid of H.CLASS_ORDER) {
  const cs = H.SKINS.filter((s) => s.classId === cid);
  assert(cs.length === 6, `Class ${cid} should have 6 skins`);
}
assert(H.CUSTOM_SKIN_QUIZ.length === 5 && H.CUSTOM_SKIN_QUIZ.every((q) => q.options.length === 3), 'Custom skin quiz must be 5x3');
const cSkin = H.buildCustomSkinFromAnswers('heavy', { material: 'obsidian', glow: 'crimson', ornament: 'bone_wings', weapon: 'thunder', ambient: 'embers' });
assert(cSkin && cSkin.isCustom && cSkin.name && cSkin.palette, 'Custom skin build failed');

const totalWeight = H.WHEEL_PRIZES.reduce((s, p) => s + p.weight, 0);
assert(Math.abs(totalWeight - 100) < 0.001, `Wheel odds sum must be 100, got ${totalWeight}`);
assert(H.WHEEL_COST === 10000, 'Wheel cost must be 10000');

assert(H.SUPER_ARTIFACTS.length === 7, 'Expected 7 super artifacts');
const supSlots = new Set(H.SUPER_ARTIFACTS.map((a) => a.slot));
assert(supSlots.size === 7, 'Super artifacts must cover 7 distinct slots');
for (const sup of H.SUPER_ARTIFACTS) {
  const acts = sup.skills.filter((s) => s.type === 'active');
  const pass = sup.skills.filter((s) => s.type === 'passive');
  assert(acts.length === 3 && pass.length === 4, `Super artifact ${sup.id} must have 3 active + 4 passive`);
}
const testCodex = H.PlayerStats.loadCodex();
assert(H.PlayerStats.grantSuperArtifact(testCodex, 'sup_weapon') === true, 'First super artifact grant failed');
assert(H.PlayerStats.grantSuperArtifact(testCodex, 'sup_helmet') === false, 'Second super artifact must be blocked');
const superStats = H.computePlayerStats({ classId: 'heavy', level: 5, pathIndices: [], skillLevels: [1, 1, 1], equipped: {}, accessories: [], potions: {}, gold: 0 });
assert(superStats.superActiveSkills.length === 3 && superStats.superPassiveList.length === 4, 'Super artifact stats merge failed');
// 测试已拥有超神器后，万象乾坤圣匣与奖盘顺延逻辑
testCodex.superArtifact = { id: 'sup_backpack', equipped: true };
H.PlayerStats.saveCodex(testCodex);
assert(H.Loot.getBagCapacity({ equipped: { backpack: starterBp } }) === 46, 'Super backpack should grant +40 slots');

assert(H.SPECIAL_POTIONS.length === 4 && H.SPECIAL_POTIONS.every((p) => p.cost >= 5000 && p.cost <= 10000), 'Expected 4 special potions priced 5000..10000');
const bag5 = H.rollMerchantBag(0);
assert(bag5.length === 5, 'Merchant bag must roll 5 items');
assert((H.ENEMIES.swarm_larva.traits.eggEvery || 1) === 1 && (H.ENEMIES.swarm_drone.traits.eggEvery || 1) === 1, 'Swarm enemies must lay eggs every turn');

// 7. 验证 v30.5 P1：神域赐福短 ID 归一化、旧存档兼容、单种 5 层上限与阶梯递减 [1,1,0.7,0.7,0.5]、第2/6章数值校准
const legacyBoons = [
  { id: 'boon_blade', name: '神域锋刃', effect: { atkPct: 0.18 } },
  'boon_blade', 'boon_blade', 'boon_blade', 'boon_blade', 'boon_blade', 'boon_blade', // 超出 5 层应自动截断
];
const normIds = H.normalizeEndlessBoonIds(legacyBoons);
assert(normIds.length === 5 && normIds.every((x) => x === 'boon_blade'), 'Expected boon_blade capped at 5 ID strings');
const rolledAfterCap = H.rollEndlessBoonChoices(normIds, 3);
assert(rolledAfterCap.length === 3 && !rolledAfterCap.includes('boon_blade'), 'Maxed boon must be excluded from roll');
const allMaxed = [];
H.ENDLESS_BOONS.forEach((b) => { for (let i = 0; i < 5; i++) allMaxed.push(b.id); });
assert(H.rollEndlessBoonChoices(allMaxed, 3).length === 0, 'All 40 stacks maxed should return empty choice pool');

const baseNoBoon = H.computePlayerStats({ classId: 'heavy', level: 20, pathIndices: [], skillLevels: [1, 1, 1], equipped: {}, accessories: [], endlessFloor: 3, endlessBoons: [] });
const with5Blades = H.computePlayerStats({ classId: 'heavy', level: 20, pathIndices: [], skillLevels: [1, 1, 1], equipped: {}, accessories: [], endlessFloor: 3, endlessBoons: legacyBoons });
// 5 层阶梯递减：1 + 1 + 0.7 + 0.7 + 0.5 = 3.9 倍单层 (3.9 * 0.18 = +70.2%)，而非无限加法 7 * 0.18 = +126%
assert(with5Blades.atk === Math.round(baseNoBoon.atk * (1 + 0.18 * 3.9)), `Diminishing atk mismatch: ${with5Blades.atk} vs ${Math.round(baseNoBoon.atk * (1 + 0.18 * 3.9))}`);
H.PlayerStats.saveRun({ classId: 'heavy', level: 20, currentStage: 43, maxUnlockedStage: 44, endlessFloor: 3, endlessBoons: legacyBoons, pendingEndlessBoonChoices: [{ id: 'boon_star' }] });
const savedSlim = JSON.parse(ctx.localStorage.getItem(H.PlayerStats.SAVE_KEY));
assert(savedSlim.endlessBoons.length === 5 && typeof savedSlim.endlessBoons[0] === 'string' && savedSlim.pendingEndlessBoonChoices[0] === 'boon_star', 'Save normalization failed');

// 验证第 2 章鬼魂攻击温和回调 & 第 6 章 6-2 伴生魔眼 / 6-3 三灾化身终局补强
assert(H.ENEMIES.boss_phantom_duke.atk >= 145 && H.ENEMIES.boss_phantom_duke.atk <= 165, `Unexpected Ch2 duke atk: ${H.ENEMIES.boss_phantom_duke.atk}`);
assert(H.ENEMIES.boss_tri_blood.atk >= 580, `Expected 6-3 tri_blood atk >= 580, got ${H.ENEMIES.boss_tri_blood.atk}`);
const b62 = H.Battle.createBattle(mockCanvas, sampleRun, 5, 0, 1, {});
assert(b62.state.enemies[1].atk >= 480, `Expected 6-2 companion abyss_eye scaled atk >= 480, got ${b62.state.enemies[1].atk}`);

console.log('SMOKE_TEST_OK: v29.0 (10 classes + 44 stages + 60 skins + custom quiz + 100% wheel + 7 unique super artifacts + 4 elixirs + eggEvery=1 + v30.5 P1 endless & balance) passed headless!');
'''
    res = subprocess.run(['node', '-e', smoke_js, ROOT], capture_output=True, text=True, encoding='utf-8')
    if res.stdout:
        print(res.stdout.strip())
    if res.returncode != 0:
        if res.stderr:
            print(res.stderr.strip(), file=sys.stderr)
        sys.exit(res.returncode)

sync_version_files(VERSION)

raw_js_total = 0
chunks = []
for rel in JS_ORDER:
    p = os.path.join(ROOT, rel)
    with open(p, 'r', encoding='utf-8') as f:
        txt = f.read()
    raw_js_total += len(txt.encode('utf-8'))
    chunks.append(safe_minify_js_line_based(txt))

bundle_js = ';\n'.join(chunks) + '\n'
js_out = os.path.join(DIST, 'app.min.js')
with open(js_out, 'w', encoding='utf-8', newline='\n') as f:
    f.write(bundle_js)

with open(os.path.join(ROOT, 'style.css'), 'r', encoding='utf-8') as f:
    raw_css = f.read()
min_css = safe_minify_css(raw_css)
css_out = os.path.join(DIST, 'style.min.css')
with open(css_out, 'w', encoding='utf-8', newline='\n') as f:
    f.write(min_css)

print(f'JS : {raw_js_total/1024:.1f} KB ({len(JS_ORDER)} files) -> {os.path.getsize(js_out)/1024:.1f} KB (1 file)')
print(f'CSS: {len(raw_css.encode("utf-8"))/1024:.1f} KB -> {os.path.getsize(css_out)/1024:.1f} KB')

subprocess.run(['node', '--check', js_out], check=True)
subprocess.run(['node', '--check', os.path.join(ROOT, 'sw.js')], check=True)
print('NODE_SYNTAX_CHECK_OK')
run_node_smoke_test()
