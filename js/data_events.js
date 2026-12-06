// 哈基米骑士 - 篝火营地与 9 大暗黑肉鸽奇遇事件库（暴雪×杀戮尖塔远征呼吸节点！）
window.Hakimi = window.Hakimi || {};

window.Hakimi.Events = (function () {
  function ensureExtras(runState) {
    if (runState.dust === undefined) runState.dust = 35;
    if (!runState.permBonus) runState.permBonus = { hp: 0, atk: 0, def: 0 };
    if (!runState.nextBattleBuff) runState.nextBattleBuff = {};
  }

  function enhanceRandomEquipped(runState) {
    const equippedList = Object.values(runState.equipped || {}).filter((it) => it && (it.enhance || 0) < 10);
    if (equippedList.length === 0) return null;
    const pick = equippedList[Math.floor(Math.random() * equippedList.length)];
    window.Hakimi.Loot.enhanceItem(pick);
    return pick;
  }

  const CAMPFIRE_EVENT = {
    id: 'campfire',
    icon: '🔥',
    kicker: 'EXPEDITION CAMPFIRE · 远征篝火营地',
    title: '残垣下的炽金篝火',
    story: '风雪与硝烟在断壁外呼啸，石砌营火却燃烧得异常安稳。趁下一波灾厄降临前，你决定如何整备你的武装？',
    choices: [
      {
        icon: '⚔️',
        title: '锻火淬锋',
        tag: '下战开局 +3 战魂 · 攻击 +18%',
        desc: '将兵器架在圣火上淬炼，下场战斗开局直接获得 3 格骑士战魂，且全攻击提升 18%。',
        apply(runState) {
          ensureExtras(runState);
          runState.nextBattleBuff.startSoul = (runState.nextBattleBuff.startSoul || 0) + 3;
          runState.nextBattleBuff.atkPct = (runState.nextBattleBuff.atkPct || 0) + 0.18;
          return { title: '兵刃燃起圣火！', outcome: '下场战斗开局自带 +3 格战魂，且攻击力 +18%！' };
        },
      },
      {
        icon: '✨',
        title: '星尘冥想',
        tag: '+75 星魂粉尘 · +1 生命药水',
        desc: '在营火旁提炼战场残余星辉，获得 75 星魂粉尘并补满 1 瓶生命药水。',
        apply(runState) {
          ensureExtras(runState);
          runState.dust += 75;
          runState.potions.heal = Math.min(4, (runState.potions.heal || 0) + 1);
          return { title: '星辉凝聚完毕！', outcome: '获得 ✨ 星魂粉尘 +75，生命药水 +1（可用于神炉 +10 强化）！' };
        },
      },
      {
        icon: '🛡️',
        title: '血誓铸魂',
        tag: '免费随机装备 +1 强化（无装备则永久生命+30）',
        desc: '以骑士誓言锤炼当前穿戴的一件装备免费 +1 级；若全身未穿装备，则永久最大生命 +30。',
        apply(runState) {
          ensureExtras(runState);
          const up = enhanceRandomEquipped(runState);
          if (up) {
            return { title: `【${up.name}】淬炼至 +${up.enhance}！`, outcome: '免费提升 1 级强化（全属性 +12%），外观辉光同步强化！', item: up };
          }
          runState.permBonus.hp += 30;
          return { title: '骑士体魄永久增强！', outcome: '永久最大生命 +30！' };
        },
      },
    ],
  };

  const DARK_EVENTS = [
    {
      id: 'blood_altar',
      icon: '🩸',
      kicker: 'DARK ALTAR · 暗黑奇遇',
      title: '堕落猩红血祭坛',
      story: '黑曜石祭坛上悬浮着一滴不灭的远古神血，低沉的吟唱诱惑你立下血契：以鲜血换取超越凡尘的掉宝神眷。',
      choices: [
        {
          icon: '🩸',
          title: '签下猩红血契（高风险高回报）',
          tag: '下战开局 -25% 血 → 必多爆 1 件黄金+装备 · 神器率 ×3',
          desc: '割掌献血，下场战斗初始损失 25% 生命，但击杀首名敌人必定额外掉落黄金及以上神装，且神器突变概率翻三倍！',
          apply(runState) {
            ensureExtras(runState);
            runState.nextBattleBuff.startHpCostPct = 0.25;
            runState.nextBattleBuff.extraGoldItem = true;
            runState.nextBattleBuff.artMult = 3;
            return { title: '猩红血契已成！', outcome: '下战开局消耗 25% 血量，换取【必多爆黄金+神装 + 神器突变率×3】！' };
          },
        },
        {
          icon: '💎',
          title: '献上 45 金币祈求圣物',
          tag: '消耗 45 金 → 立即获 1 件独立饰品（∞）',
          desc: '将金币倒入血槽，祭坛吐出一件永久生效的独立珠宝饰品。',
          canPick: (r) => r.gold >= 45,
          apply(runState, ctx) {
            ensureExtras(runState);
            runState.gold -= 45;
            const acc = window.Hakimi.Loot.rollAccessory(ctx.chapterIdx, true);
            runState.accessories.push(acc);
            return { title: `获得独立饰品【${acc.name}】！`, outcome: '已自动佩戴进独立饰品陈列柜，永久生效！', item: acc };
          },
        },
        {
          icon: '🔨',
          title: '一锤砸毁堕落祭坛',
          tag: '安全收益 → +90 星魂粉尘',
          desc: '粉碎亵渎祭坛，从黑曜石碎屑中收集 90 份纯净星魂粉尘。',
          apply(runState) {
            ensureExtras(runState);
            runState.dust += 90;
            return { title: '祭坛化为星尘！', outcome: '获得 ✨ 星魂粉尘 +90！' };
          },
        },
      ],
    },
    {
      id: 'exiled_smith',
      icon: '⚒️',
      kicker: 'WANDERING FORGE · 暗黑奇遇',
      title: '流亡矮人传奇铁匠',
      story: '一名独眼矮人铁匠推着冒蓝火的便携铁砧躲在桥洞下：“嘿，圆头小子！帮我挡挡风，我手痒想免费敲一件好货！”',
      choices: [
        {
          icon: '⚡',
          title: '请他免费淬炼身上装备',
          tag: '随机 1 件已穿装备免费 +1 强化',
          desc: '矮人抡起秘银锤为你身上的一件主力装备免费 +1 强化（无装备则赠 +85 粉尘）。',
          apply(runState) {
            ensureExtras(runState);
            const up = enhanceRandomEquipped(runState);
            if (up) {
              return { title: `大师手艺！【${up.name}】升至 +${up.enhance}`, outcome: '属性立即暴涨，已实时同步到战场！', item: up };
            }
            runState.dust += 85;
            return { title: '矮人送你一袋星尘！', outcome: '你尚未穿戴装备，铁匠塞给你 ✨ 星魂粉尘 +85！' };
          },
        },
        {
          icon: '🎁',
          title: '出资 55 金委托打一件高品装',
          tag: '消耗 55 金 → 保底白银/黄金装备',
          desc: '由传奇铁匠现场开炉，直接打造一件白银或黄金品质的精良装备放入行囊。',
          canPick: (r) => r.gold >= 55,
          apply(runState, ctx) {
            ensureExtras(runState);
            runState.gold -= 55;
            const it = window.Hakimi.Loot.rollGuaranteedHighItem(ctx.chapterIdx, 3, 1.5, runState);
            runState.bag.unshift(it);
            return { title: `铸成【${it.name}】！`, outcome: '已放入战利品行囊，随时在军械库穿戴！', item: it };
          },
        },
        {
          icon: '🧪',
          title: '收下他的备用军资',
          tag: '+75 星魂粉尘 · +1 铁壁合剂',
          desc: '拿走铁匠富余的星魂粉尘和一瓶强效铁壁合剂。',
          apply(runState) {
            ensureExtras(runState);
            runState.dust += 75;
            runState.potions.shield = Math.min(4, (runState.potions.shield || 0) + 1);
            return { title: '补给充足！', outcome: '获得 ✨ 星魂粉尘 +75、🛡️ 铁壁合剂 +1！' };
          },
        },
      ],
    },
    {
      id: 'goblin_caravan',
      icon: '💰',
      kicker: 'GREEDY CARAVAN · 暗黑奇遇',
      title: '贪婪宝箱哥布林商队',
      story: '几只背着鼓囊囊金袋的哥布林在迷雾中鬼鬼祟祟经过，看见你的骑士头盔吓得赶紧掏出压箱底宝贝求放行。',
      choices: [
        {
          icon: '♻️',
          title: '拿 1 件背包装备跟它高阶置换',
          tag: '消耗行囊最末装备 → 换更高品质装备',
          desc: '丢给哥布林行囊里一件旧装备，换回一件保底白银/黄金级的神秘战利品！',
          canPick: (r) => r.bag && r.bag.length > 0,
          apply(runState, ctx) {
            ensureExtras(runState);
            const old = runState.bag.pop();
            const minR = Math.min(5, ((window.Hakimi.RARITIES[old.rarity] && window.Hakimi.RARITIES[old.rarity].rank) || 1) + 1);
            const fresh = window.Hakimi.Loot.rollGuaranteedHighItem(ctx.chapterIdx, minR, 1.8, runState);
            runState.bag.unshift(fresh);
            return { title: `以旧换新！【${fresh.name}】`, outcome: `用【${old.name}】成功换得更高阶神装，已入行囊！`, item: fresh };
          },
        },
        {
          icon: '💎',
          title: '收缴过路费与宝箱粉尘',
          tag: '+65 金币 · +65 星魂粉尘',
          desc: '笑纳哥布林奉上的金币和一袋亮晶晶的星魂粉尘。',
          apply(runState) {
            ensureExtras(runState);
            runState.gold += 65;
            runState.dust += 65;
            return { title: '满载而归！', outcome: '获得 💰 金币 +65、✨ 星魂粉尘 +65！' };
          },
        },
        {
          icon: '🔥',
          title: '夺取它们的炼金狂战箱',
          tag: '+1 狂战药剂 · +1 迅捷沙漏',
          desc: '哥布林丢下两瓶珍贵战术药水抱头鼠窜。',
          apply(runState) {
            ensureExtras(runState);
            runState.potions.fury = Math.min(4, (runState.potions.fury || 0) + 1);
            runState.potions.haste = Math.min(4, (runState.potions.haste || 0) + 1);
            return { title: '战术药剂到手！', outcome: '获得 🔥 狂战药剂 +1、⏳ 迅捷沙漏 +1！' };
          },
        },
      ],
    },
    {
      id: 'ancient_monolith',
      icon: '📜',
      kicker: 'ANCIENT OBELISK · 暗黑奇遇',
      title: '古老圣殿骑士石碑',
      story: '一座刻满古老剑技铭文的石碑在微光中低鸣，上面记载着失传已久的骑士战技奥义。',
      choices: [
        {
          icon: '⚡',
          title: '强行拓印禁断剑碑',
          tag: '立即 +1 技能点（SP）· 下战敌人攻击 +15%',
          desc: '惊动石碑守护灵，但你立刻领悟 1 点珍贵技能点（可直接把技能往 Lv.5 圆满推进）！',
          apply(runState) {
            ensureExtras(runState);
            runState.skillPoints = (runState.skillPoints || 0) + 1;
            runState.nextBattleBuff.enemyAtkPct = (runState.nextBattleBuff.enemyAtkPct || 0) + 0.15;
            return { title: '领悟古老战技！技能点 +1', outcome: '立即获得 ⚡ 技能点 +1（可去技能圣殿升级）；下场敌人攻击 +15%。' };
          },
        },
        {
          icon: '🌟',
          title: '吸收石碑圣光经验',
          tag: '立即获得大量骑士经验',
          desc: '沐浴柔和的古老圣辉，大幅推进当前等级与技能解锁进度。',
          apply(runState, ctx) {
            ensureExtras(runState);
            const xp = 65 + ctx.chapterIdx * 35;
            const notices = ctx.grantExperience ? ctx.grantExperience(xp) : [];
            return { title: `汲取经验 +${xp} XP！`, outcome: notices.length > 0 ? notices.join(' · ') : '距离下一次升级与解锁新技能更近一步！' };
          },
        },
        {
          icon: '🛡️',
          title: '在碑前宣誓骑士之道',
          tag: '永久生命 +25 · 防御 +3',
          desc: '石碑亮起温暖金芒，赋予你永久的坚韧庇护。',
          apply(runState) {
            ensureExtras(runState);
            runState.permBonus.hp += 25;
            runState.permBonus.def += 3;
            return { title: '圣殿加护生效！', outcome: '永久最大生命 +25、永久防御 +3！' };
          },
        },
      ],
    },
    {
      id: 'star_oracle',
      icon: '🔮',
      kicker: 'ASTRAL ORACLE · 暗黑奇遇',
      title: '观星盲眼占卜师',
      story: '披着星云斗篷的占卜师拨动悬浮星盘：“命运的齿轨正在重合，骑士——要借星辰之力来一场开局即终结的爆发吗？”',
      choices: [
        {
          icon: '🔥',
          title: '借取星辰灌注战魂',
          tag: '下场战斗开局直接 5/5 满战魂！',
          desc: '下一战进场瞬间即满 5 格骑士战魂，第 1 回合即可直接开启【🔥 战魂超载】核爆开局！',
          apply(runState) {
            ensureExtras(runState);
            runState.nextBattleBuff.startSoul = 5;
            return { title: '星辰战魂满溢！', outcome: '下场战斗开局直接 5/5 满战魂，进场就能按 V 超载爆发！' };
          },
        },
        {
          icon: '✨',
          title: '采集破碎星盘尘埃',
          tag: '+110 星魂粉尘',
          desc: '占卜师将一整瓶浓缩星魂粉尘赠予你，足够神炉连续淬炼强化。',
          apply(runState) {
            ensureExtras(runState);
            runState.dust += 110;
            return { title: '星尘满袋！', outcome: '获得 ✨ 星魂粉尘 +110！' };
          },
        },
        {
          icon: '💎',
          title: '抽取星命饰品签',
          tag: '免费获得 1 件随机独立饰品（∞）',
          desc: '从星盘中抽取一件永久生效的无上限独立饰品。',
          apply(runState, ctx) {
            ensureExtras(runState);
            const acc = window.Hakimi.Loot.rollAccessory(ctx.chapterIdx, false);
            runState.accessories.push(acc);
            return { title: `星命赐予【${acc.name}】！`, outcome: '已自动佩戴进独立饰品陈列柜！', item: acc };
          },
        },
      ],
    },
    {
      id: 'cursed_chest',
      icon: '📦',
      kicker: 'CURSED RELIQUARY · 暗黑奇遇',
      title: '渗血铁链诅咒宝箱',
      story: '一口缠满暗紫铁链的镀金宝箱静卧石桥旁，锁孔透出诱人的黄金光芒，但也弥漫着淡淡的毒瘴。',
      choices: [
        {
          icon: '🗝️',
          title: '硬扛毒瘴直接撬锁',
          tag: '必得黄金及以上神装 · 下战开局中毒 2 回合',
          desc: '顶着诅咒强行开箱，立刻收获 1 件黄金及以上品质神装（有高概率突变为神器）！',
          apply(runState, ctx) {
            ensureExtras(runState);
            const it = window.Hakimi.Loot.rollGuaranteedHighItem(ctx.chapterIdx, 4, 2.2, runState);
            runState.bag.unshift(it);
            runState.nextBattleBuff.startPoison = 2;
            return { title: `神装出箱！【${it.name}】`, outcome: '已收入战利品行囊！下战开局附带 2 回合中毒。', item: it };
          },
        },
        {
          icon: '💰',
          title: '撒 40 金币净魔安全开启',
          tag: '消耗 40 金 → 无伤得白银+装备 + 45 粉尘',
          desc: '以金币驱散毒瘴，安全取走箱内精良装备与粉尘。',
          canPick: (r) => r.gold >= 40,
          apply(runState, ctx) {
            ensureExtras(runState);
            runState.gold -= 40;
            const it = window.Hakimi.Loot.rollGuaranteedHighItem(ctx.chapterIdx, 3, 1.2, runState);
            runState.bag.unshift(it);
            runState.dust += 45;
            return { title: `安全开箱！【${it.name}】`, outcome: '额外获得 ✨ 星魂粉尘 +45，零诅咒！', item: it };
          },
        },
        {
          icon: '🛡️',
          title: '不碰诡箱，稳步前行',
          tag: '下战开局获 35% 护盾 · +50 粉尘',
          desc: '谨慎的骑士总能活到终局——获得下战高额开局护盾与粉尘。',
          apply(runState) {
            ensureExtras(runState);
            runState.nextBattleBuff.startShieldPct = (runState.nextBattleBuff.startShieldPct || 0) + 0.35;
            runState.dust += 50;
            return { title: '稳健之选！', outcome: '下场战斗开局直接获得 35% 最大生命护盾，并获 ✨ 粉尘 +50！' };
          },
        },
      ],
    },
    {
      id: 'fallen_hero',
      icon: '⚔️',
      kicker: 'FALLEN KNIGHT · 暗黑奇遇',
      title: '断剑先驱骑士英灵',
      story: '一具披着残破王庭披风的银甲球魂靠在断柱边，举起半截断剑向你致意：“后来者，收下我的遗志吧。”',
      choices: [
        {
          icon: '⚔️',
          title: '承接先驱狂战剑意',
          tag: '永久攻击 +6',
          desc: '英灵将毕生剑气注入你的兵器，本局永久提升 6 点基础攻击！',
          apply(runState) {
            ensureExtras(runState);
            runState.permBonus.atk += 6;
            return { title: '剑意永存！', outcome: '本局永久攻击力 +6！' };
          },
        },
        {
          icon: '🛡️',
          title: '继承王庭不屈盾誓',
          tag: '永久生命 +35 · 防御 +4',
          desc: '先驱的守护誓言融入你的装甲，大幅提升本局持久生存能力。',
          apply(runState) {
            ensureExtras(runState);
            runState.permBonus.hp += 35;
            runState.permBonus.def += 4;
            return { title: '不屈盾誓达成！', outcome: '本局永久最大生命 +35、永久防御 +4！' };
          },
        },
        {
          icon: '🧪',
          title: '收殓先驱行囊遗物',
          tag: '全药水 +1 · +50 金币',
          desc: '向英灵行骑士礼，带走他的全部补给药剂与金币。',
          apply(runState) {
            ensureExtras(runState);
            ['heal', 'shield', 'haste', 'fury'].forEach((k) => {
              runState.potions[k] = Math.min(4, (runState.potions[k] || 0) + 1);
            });
            runState.gold += 50;
            return { title: '全套药水补满！', outcome: '四种战术药水各 +1，金币 +50！' };
          },
        },
      ],
    },
    {
      id: 'spectral_gambler',
      icon: '🎲',
      kicker: 'PHANTOM GAMBLER · 暗黑奇遇',
      title: '幽冥骰子赌徒',
      story: '戴着礼帽的幽灵漂浮在破马车上，指尖转着三颗骨骰：“来一把吗骑士？赢了翻倍送饰品，输了只收你一点茶水钱！”',
      choices: [
        {
          icon: '🎲',
          title: '豪赌一局（65% 大胜！）',
          tag: '65% 得 110 金 + 独立饰品 ｜ 35% 损 35 金',
          desc: '掷出幽冥骨骰：大概率赚翻并白拿饰品，小概率损失 35 金币。',
          apply(runState, ctx) {
            ensureExtras(runState);
            if (Math.random() < 0.65) {
              runState.gold += 110;
              const acc = window.Hakimi.Loot.rollAccessory(ctx.chapterIdx, true);
              runState.accessories.push(acc);
              return { title: '大获全胜！掷出三重六！', outcome: `赢得 💰 +110 金币与独立饰品【${acc.name}】！`, item: acc };
            }
            const lost = Math.min(runState.gold, 35);
            runState.gold -= lost;
            runState.dust += 30;
            return { title: '手气欠佳……', outcome: `输掉 ${lost} 金币，但赌徒安慰性送你 ✨ 星魂粉尘 +30！` };
          },
        },
        {
          icon: '💰',
          title: '只拿见者有份的筹码',
          tag: '稳得 +45 金币 · +45 粉尘',
          desc: '不赌运气，直接收下稳定的金币与粉尘。',
          apply(runState) {
            ensureExtras(runState);
            runState.gold += 45;
            runState.dust += 45;
            return { title: '见好就收！', outcome: '稳获 💰 金币 +45、✨ 星魂粉尘 +45！' };
          },
        },
        {
          icon: '🔥',
          title: '请他为兵器附魔一次',
          tag: '下战开局 +3 战魂 · 暴击必发（狂暴1回合）',
          desc: '幽灵吹出一口幽蓝冥火，下场战斗开局 3 战魂并自带 1 回合狂暴！',
          apply(runState) {
            ensureExtras(runState);
            runState.nextBattleBuff.startSoul = (runState.nextBattleBuff.startSoul || 0) + 3;
            runState.nextBattleBuff.startFury = 1;
            return { title: '幽冥附魔完成！', outcome: '下战开局 +3 战魂且首回合自带【🔥狂暴必爆+70%伤】！' };
          },
        },
      ],
    },
    {
      id: 'abyss_whisper',
      icon: '👁️',
      kicker: 'VOID WHISPER · 暗黑奇遇',
      title: '虚空裂缝的深渊低语',
      story: '空气裂开一道紫色竖瞳，宏大而诡谲的回声在你头盔内炸响：“伸手进来吧，你将握住足以撕碎星辰的神兵……”',
      choices: [
        {
          icon: '🌟',
          title: '探手深入虚空裂缝',
          tag: '立得钻石/星辰级神装 · 下战开局 4 层侵蚀',
          desc: '顶住深渊侵蚀强夺虚空神装（极高概率出钻石/星辰或神器！），代价是下战开局带 4 层侵蚀。',
          apply(runState, ctx) {
            ensureExtras(runState);
            const it = window.Hakimi.Loot.rollGuaranteedHighItem(ctx.chapterIdx, 5, 2.8, runState);
            runState.bag.unshift(it);
            runState.nextBattleBuff.startErosion = 4;
            return { title: `虚空赐礼！【${it.name}】`, outcome: '已获得顶级神装并放入行囊！下战开局附带 4 层深渊侵蚀。', item: it };
          },
        },
        {
          icon: '✨',
          title: '封印裂缝提纯星魂',
          tag: '+120 星魂粉尘 · 下战开局 30% 护盾',
          desc: '用圣印封死虚空裂缝，榨取海量星魂粉尘与高额护盾。',
          apply(runState) {
            ensureExtras(runState);
            runState.dust += 120;
            runState.nextBattleBuff.startShieldPct = (runState.nextBattleBuff.startShieldPct || 0) + 0.3;
            return { title: '裂缝封印成功！', outcome: '获得 ✨ 星魂粉尘 +120，下战开局获得 30% 生命护盾！' };
          },
        },
        {
          icon: '⚔️',
          title: '一剑斩断低语幻象',
          tag: '永久攻击 +4 · +40 经验',
          desc: '以绝对意志击碎蛊惑，战意与经验双双提升。',
          apply(runState, ctx) {
            ensureExtras(runState);
            runState.permBonus.atk += 4;
            const notices = ctx.grantExperience ? ctx.grantExperience(40) : [];
            return { title: '意志如钢！', outcome: `永久攻击 +4，经验 +40${notices.length ? ' · ' + notices.join(' ') : ''}！` };
          },
        },
      ],
    },
  ];

  // 每推进偶数关（1-2、1-4、2-2...）交替触发暗黑奇遇与篝火营地！
  function pickEventForStage(clearedStageNum, runState) {
    const history = (runState && runState.seenEvents) || [];
    // 每4关（集团结束前/后）稳给一次篝火休整，其余给不重复的暗黑奇遇！
    if (clearedStageNum % 4 === 3) {
      return CAMPFIRE_EVENT;
    }
    const freshPool = DARK_EVENTS.filter((e) => !history.slice(-4).includes(e.id));
    const pool = freshPool.length > 0 ? freshPool : DARK_EVENTS;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  return { CAMPFIRE_EVENT, DARK_EVENTS, pickEventForStage };
})();
