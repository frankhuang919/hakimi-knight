// 哈基米骑士 2.0 - 5大灾难机制回合制战斗核心引擎
window.Hakimi = window.Hakimi || {};

window.Hakimi.Battle = (function () {
  const { CLASSES, CHAPTERS, ENEMIES, ENEMY_SKILLS, RARITIES, Loot, Audio, Renderer } = window.Hakimi;

  function createBattle(canvas, runState, chapterIdx, groupIdx, stageIdx, callbacks) {
    const chapter = CHAPTERS[chapterIdx];
    const group = chapter.groups[groupIdx];
    const stage = group.stages[stageIdx];
    const cls = CLASSES[runState.classId];
    const computed = window.Hakimi.computePlayerStats(runState);
    // 读取并消耗奇遇/篝火带入的下战 Buff（若有），并读取本关随机【日蚀异变】！
    const evBuff = Object.assign({}, runState.nextBattleBuff || {});
    runState.nextBattleBuff = {};
    const mut = (callbacks && callbacks.mutation) || null;
    const buffAtk = Math.round(computed.atk * (1 + (evBuff.atkPct || 0)));
    const initHp = evBuff.startHpCostPct ? Math.max(10, Math.round(computed.maxHp * (1 - evBuff.startHpCostPct))) : computed.maxHp;
    const initSoul = Math.min(5, (evBuff.startSoul || 0) + (computed.passive.astStartSoul || 0));

    const state = {
      running: true,
      phase: 'player', // 'player' | 'animating' | 'enemy' | 'won' | 'lost'
      turn: 1,
      speed: runState.battleSpeed || 1,
      chapterIdx,
      chapterKey: chapter.key,
      stageName: stage.name,
      mutation: mut,
      isBossStage: !!stage.isBoss,
      bossType: stage.bossType || null,
      dropBuff: evBuff.extraGoldItem ? { extraGoldItem: true, artMult: evBuff.artMult || 3 } : null,
      enemyAtkMult: (1 + (evBuff.enemyAtkPct || 0)) * (mut && mut.enemyAtkMult ? mut.enemyAtkMult : 1),
      selectedEnemy: 0,
      shake: 0,
      hitstop: 0, // 暴雪级打击顿帧（55~110ms 极短定格，大幅增强暴击/破防/超载重量感！）
      screenDim: 0,
      cameraZoom: 1,
      cameraZoomTarget: 1,
      cameraFocusX: 460,
      cameraFocusXTarget: 460,
      cameraFocusY: 240,
      cameraFocusYTarget: 240,
      skillBanner: null,
      erosionStacks: evBuff.startErosion || 0, // 第3/5章深渊侵蚀层数（4/8/12封技，15层穿透复活必死！）
      particles: [],
      floats: [],
      beams: [],
      vfx: [],
      lootBeams: [],
      stageDrops: [], // 本关击败敌人爆出的全部装备与饰品
      totalGoldEarned: 0,
      totalXpEarned: 0,
      stats: { maxHit: 0, breaks: 0, parries: 0, dmgDealt: 0 },
      minions: [],
      logs: [],
      critReducedThisTurn: false,
      cheatDeathUsed: false,
      finalPhase2: false,
      lastAttacker: null,
      eggsGoldGranted: 0,
      extraTurns: computed.passive.superFirstExtraTurn ? 1 : 0,
      critFlashAlpha: 0,
      critFlashColor: '#fff2c2',
      goldAlchemyActive: false,
      godslayerActive: false,
      godslayerPierceUsed: false,
      reviveElixirUsed: false,
      skinFirstCritUsed: false,
      superCritShockUsed: false,
      superCritSoulUsed: false,
      noExecuteHitUsed: false,
      lastSkillIdx: null,
      bonusGoldBattlePct: 0,
      player: {
        name: runState.currentTitle || cls.name,
        classId: cls.id,
        color: cls.color,
        accent: cls.accent,
        eyeColor: (runState.visual && runState.visual.eyeColor) || cls.eyeColor,
        helmet: cls.helmet,
        weapon: cls.weapon,
        tier: runState.tier,
        visual: Object.assign({}, runState.visual),
        gearVisual: Renderer.buildGearVisual(runState),
        skin: computed.activeSkin || null,
        skinOverride: computed.skinOverride !== false,
        setAura: computed.activeSetAura || null,
        maxHp: computed.maxHp,
        hp: initHp,
        atk: buffAtk,
        def: computed.def,
        crit: computed.crit,
        dodge: computed.dodge,
        shield: computed.startShield + Math.round(computed.maxHp * (evBuff.startShieldPct || 0)),
        x: 210,
        y: 256,
        lunge: 0,
        lungeTarget: 0,
        knockback: 0,
        weaponSwing: 0,
        weaponSwingTarget: 0,
        castCharge: 0,
        hitFlash: 0,
        guarding: false,
        guardCd: 0,
        soul: initSoul,
        maxSoul: 5,
        overcharged: false,
        expr: 'normal',
        exprTimer: 0,
        cooldowns: [0, 0, 0],
        gearCooldowns: computed.gearActiveSkills.map(() => 0),
        superCooldowns: (computed.superActiveSkills || []).map(() => 0),
        statuses: { vuln: 0, burn: 0, bleed: 0, poison: evBuff.startPoison || 0, curse: 0, stun: 0, stunType: '', sleep: 0, grievous: 0, thorns: 0, evade: 0, invuln: 0, fury: evBuff.startFury || 0 },
        passive: computed.passive,
        skills: computed.skills,
        gearActiveSkills: computed.gearActiveSkills,
        superActiveSkills: computed.superActiveSkills || [],
        basic: cls.basic,
      },
      enemies: [],
    };

    function createEnemyUnit(eid, x, y) {
      const tpl = ENEMIES[eid];
      const thrallScale = tpl.isThrall ? (chapterIdx >= 5 ? 2.15 : chapterIdx >= 4 ? 1.60 : 1) : 1;
      const eggScale = tpl.isEgg ? (1 + chapterIdx * 0.32) : 1;
      const lateSummonHp = tpl.isGhostSoldier
        ? (chapterIdx >= 5 ? 9.0 : chapterIdx >= 4 ? 6.5 : 1)
        : ((eid === 'swarm_larva' || eid === 'swarm_adv_larva') && chapterIdx >= 4)
        ? (chapterIdx >= 5 ? 7.5 : 5.5)
        : (chapterIdx >= 5 && tpl.style === 'abyss' && !tpl.isBoss)
        ? 2.85
        : 1;
      const lateSummonAtk = tpl.isGhostSoldier
        ? (chapterIdx >= 5 ? 8.5 : chapterIdx >= 4 ? 6.2 : 1)
        : ((eid === 'swarm_larva' || eid === 'swarm_adv_larva') && chapterIdx >= 4)
        ? (chapterIdx >= 5 ? 7.5 : 5.5)
        : (chapterIdx >= 5 && tpl.style === 'abyss' && !tpl.isBoss)
        ? 2.35
        : 1;
      const lateSummonDef = lateSummonHp > 1 ? (chapterIdx >= 5 ? 2.6 : 2.0) : 1;
      const latePenFloor = (chapterIdx >= 5 && lateSummonAtk > 1) ? 0.34 : 0;
      // v18.0 暴雪级后期动态压迫感：若玩家在第 4~6 章装备极度成型，首领智能提升血量以保证 6~10 回合史诗对决而非 2 回合秒杀！
      const endgameAdapt = (tpl.isBoss && chapterIdx >= 3 && computed.atk > 260)
        ? (1 + Math.min(1.4, (computed.atk - 260) / 340))
        : 1;
      const endlessFloor = (runState && runState.endlessFloor) ? runState.endlessFloor : 0;
      const endlessAffixList = endlessFloor > 0
        ? (Array.isArray(runState.endlessAffixes) && runState.endlessAffixes.length > 0
          ? runState.endlessAffixes
          : (runState.endlessAffix ? [runState.endlessAffix] : []))
        : [];
      let affHpMult = 1, affAtkMult = 1, affDefMult = 1, affPoiseDelta = 0, affPenBonus = 0;
      endlessAffixList.forEach((af) => {
        if (!af) return;
        if (af.hpMult) affHpMult *= af.hpMult;
        if (af.atkMult) affAtkMult *= af.atkMult;
        if (af.defMult) affDefMult *= af.defMult;
        if (af.poiseDelta) affPoiseDelta += af.poiseDelta;
        if (af.penBonus) affPenBonus += af.penBonus;
      });
      const endlessScale = endlessFloor > 0 ? (1 + (endlessFloor - 1) * 0.22) * affHpMult : 1;
      const baseHp = Math.round(tpl.hp * thrallScale * lateSummonHp * eggScale * endgameAdapt * endlessScale * (mut && mut.enemyHpMult ? mut.enemyHpMult : 1));
      const baseAtk = Math.round(tpl.atk * thrallScale * lateSummonAtk * (1 + Math.max(0, endlessFloor - 1) * 0.14) * affAtkMult * (state.enemyAtkMult || 1));
      const baseDef = Math.round(tpl.def * lateSummonDef * affDefMult * (mut && mut.enemyDefMult ? mut.enemyDefMult : 1));
      const poiseBase = tpl.isEgg ? 0 : tpl.isFinal ? 12 : tpl.isBoss ? (chapterIdx >= 3 ? 9 : 7) : (3 + Math.floor(chapterIdx * 0.6));
      const poiseFinal = poiseBase > 0 ? Math.max(2, poiseBase + affPoiseDelta + (mut && mut.enemyPoiseDelta ? mut.enemyPoiseDelta : 0)) : 0;
      const u = {
        id: eid,
        name: tpl.name,
        maxHp: baseHp,
        hp: baseHp,
        atk: baseAtk,
        def: baseDef,
        armorPen: Math.max(latePenFloor, tpl.armorPen || 0) + affPenBonus,
        maxSingleHitPct: tpl.maxSingleHitPct || 0,
        gold: tpl.gold,
        baseName: tpl.name,
        isNemesis: false,
        color: tpl.color,
        eyeColor: tpl.eyeColor || '#ff4d6d',
        style: tpl.style || chapter.key,
        helmet: tpl.helmet,
        weapon: tpl.weapon,
        size: tpl.size || 1,
        isBoss: !!tpl.isBoss,
        isFinal: !!tpl.isFinal,
        isTrueFinal: !!tpl.isTrueFinal,
        stance: (tpl.traits && tpl.traits.dualStance) ? 'radiant' : null,
        stanceTurns: 0,
        isEgg: !!tpl.isEgg,
        isBossEgg: !!tpl.isBossEgg,
        hatchInto: tpl.hatchInto || null,
        hatchTurns: tpl.hatchTurns || 1,
        eggStack: 1,
        isThrall: !!tpl.isThrall,
        isGhostSoldier: !!tpl.isGhostSoldier,
        traits: Object.assign({}, tpl.traits || {}),
        revivesUsed: 0,
        turnsAlive: 0,
        maxStagger: poiseFinal,
        stagger: poiseFinal,
        brokenTurns: 0,
        lootDropped: false,
        intents: tpl.intents,
        skillPool: tpl.skillPool || [],
        skillCursor: 0,
        intentIdx: 0,
        nextIntent: null,
        shield: 0,
        x,
        y,
        lunge: 0,
        lungeTarget: 0,
        knockback: 0,
        woundTimer: 0,
        woundColor: '#ffd166',
        weaponSwing: 0,
        weaponSwingTarget: 0,
        castCharge: 0,
        hitFlash: 0,
        expr: 'normal',
        exprTimer: 0,
        deadAlpha: 1,
        statuses: { vuln: 0, burn: 0, burnDmg: 0, bleed: 0, bleedDmg: 0, poison: 0, poisonDmg: Math.round(buffAtk * 0.35), stun: 0, stunType: '', sin: 0 },
      };
      rollIntent(u);
      return u;
    }

    // 支持最多 6 个同屏敌方单位的双排立体站位（前排优先放虫卵与血族眷族，后排放母体与 BOSS！）
    function layoutEnemyPositions() {
      const alive = state.enemies.filter((e) => e.hp > 0);
      const n = alive.length;
      if (n <= 3) {
        alive.forEach((e, i) => {
          if (n === 1) {
            e.x = 675; e.y = 256;
          } else if (n === 2) {
            e.x = 615 + i * 168; e.y = 252 + (i % 2) * 14;
          } else {
            // 3 怪编队：Boss 靠前居中偏上、中间小怪上提右移、后翼小怪舒展站位，彻底消除徽章蹭边！
            if (e.isBoss) {
              e.x = 548; e.y = 236;
            } else if (i === 1) {
              e.x = 716; e.y = 214;
            } else {
              e.x = 838; e.y = 254;
            }
          }
        });
        return;
      }
      // 4~6 怪：智能分前后双排（虫卵/眷族自动站前排，母体/Boss 站后排，零重叠且绝不压战魂条！）
      const front = alive.filter((u) => u.isEgg || u.isThrall);
      const back = alive.filter((u) => !u.isEgg && !u.isThrall);
      while (front.length > 3) back.unshift(front.pop());
      while (back.length > 3) front.push(back.pop());
      const placeRow = (arr, yBase, xStart, xEnd) => {
        const len = arr.length;
        arr.forEach((u, idx) => {
          u.x = len === 1 ? (xStart + xEnd) / 2 : xStart + (idx / (len - 1)) * (xEnd - xStart);
          u.y = yBase + (idx % 2 === 1 ? -6 : 6);
        });
      };
      placeRow(back, 198, 625, 865);
      placeRow(front, 266, 610, 855);
    }

    stage.enemies.forEach((eid, idx) => {
      const u = createEnemyUnit(eid, 660, 256);
      u.intentIdx = idx % u.intents.length;
      rollIntent(u);
      state.enemies.push(u);
    });

    // v30.2 神域每 5 层里程碑：随机双首领同屏（副首领血攻 0.72×，并禁用复活/召唤/双形态等拖节奏机制）
    if (runState && runState.endlessFloor > 0 && runState.endlessFloor % 5 === 0 && runState.endlessBonusBossId && ENEMIES[runState.endlessBonusBossId]) {
      const subBoss = createEnemyUnit(runState.endlessBonusBossId, 740, 240);
      subBoss.maxHp = Math.round(subBoss.maxHp * 0.72);
      subBoss.hp = subBoss.maxHp;
      subBoss.atk = Math.round(subBoss.atk * 0.72);
      subBoss.isBoss = true;
      subBoss.stance = null;
      subBoss.traits = Object.assign({}, subBoss.traits || {}, {
        maxRevives: 0,
        reviveOnDeath: false,
        summonGhost: false,
        summonThrall: false,
        dualStance: false,
      });
      subBoss.intentIdx = 1 % subBoss.intents.length;
      rollIntent(subBoss);
      state.enemies.push(subBoss);
    }

    // 🔥 宿敌复仇系统：若本关存在曾击败你的宿敌，使其以嗜血宿敌姿态登场！
    let activeNemesis = null;
    if (runState.nemesis && runState.nemesis.stageNum === runState.currentStage && state.enemies.length > 0) {
      const targetNem = state.enemies.find((e) => e.id === runState.nemesis.id) || state.enemies[0];
      if (targetNem && !targetNem.isEgg && !targetNem.isThrall) {
        targetNem.isNemesis = true;
        targetNem.name = runState.nemesis.title || `宿敌·${targetNem.baseName.slice(0, 4)}`;
        targetNem.maxHp = Math.round(targetNem.maxHp * 1.25);
        targetNem.hp = targetNem.maxHp;
        targetNem.atk = Math.round(targetNem.atk * 1.15);
        targetNem.gold = Math.round(targetNem.gold * 2);
        rollIntent(targetNem);
        activeNemesis = targetNem;
      }
    }

    // v26.1 普通小怪关 5 大硬核趣味系统：战场可破坏机关(+首次出现教学提示) + 伏兵二波精英 + 单关悬赏挑战！
    const PROP_DEFS = [
      {
        kind: 'barrel', name: '烈焰火药桶', eliteTag: '🧨 烈焰火药桶', color: '#c84b31', eyeColor: '#ffbe0b',
        intentLabel: '🧨 敲碎炸全敌32%真伤',
        firstTip: '🧨 首次发现战场机关【烈焰火药桶】：点击选中（或按 Tab 切换）并敲碎它，立刻引爆全场对所有敌人造成 32% 最大生命真实伤害 + 灼烧！',
      },
      {
        kind: 'totem', name: '诅咒祭坛图腾', eliteTag: '🔮 诅咒图腾', color: '#5a189a', eyeColor: '#e0aaff',
        intentLabel: '🔮 每回合强化敌阵',
        firstTip: '🔮 首次发现战场机关【诅咒祭坛图腾】：不先敲掉它会每回合给敌人回血 +8% 并增攻！优先切目标敲碎它，可清除全敌护盾并削减韧性！',
      },
      {
        kind: 'crystal', name: '充能星晶', eliteTag: '⚡ 充能星晶', color: '#0077b6', eyeColor: '#72efdd',
        intentLabel: '⚡ 敲碎回3战魂+减CD',
        firstTip: '⚡ 首次发现战场机关【充能星晶】：选中敲碎它不会反击，反而立刻为你补充 +3 格战魂并让全部技能冷却 -1 回合！',
      },
    ];
    const ELITE_AFFIXES = [
      { key: 'berserk', tag: '🔥狂暴精英', desc: '半血以下攻击+25%' },
      { key: 'thorns', tag: '🌵棘甲精英', desc: '反弹15%所受伤害' },
      { key: 'siphon', tag: '🌑噬魂精英', desc: '命中吸取1点战魂' },
      { key: 'fortified', tag: '🛡️铁壁精英', desc: '入场自带35%护盾' },
    ];
    if (!state.isBossStage) {
      // 1. 单关随机悬赏挑战目标
      const bountyPool = [
        { id: 'fast', icon: '⚡', label: '4回合内速杀', turnLimit: 4, rewardText: '额外多掉1件装备' },
        { id: 'nopot', icon: '🛡️', label: '全程不喝药通关', rewardText: '星辰碎片×2' },
        { id: 'parry', icon: '💥', label: '触发1次弹反或破防', rewardText: '金币+60%' },
      ];
      state.bounty = Object.assign({}, bountyPool[Math.floor(Math.random() * bountyPool.length)], { completed: false });
      state.usedPotionInBattle = false;
      state.bountyShardMult = 1;

      // 2. 伏兵第 2 波增援标记（第 2 关起 35% 概率触发）
      state._hasAmbush = (runState.currentStage >= 1 && Math.random() < 0.35);
      state.ambushTriggered = false;

      // 3. 55% 概率刷出 1 个可破坏战场机关（并检测首次出现教学提示！）
      if (state.enemies.length < 3 && Math.random() < 0.55) {
        const pd = PROP_DEFS[Math.floor(Math.random() * PROP_DEFS.length)];
        const refHp = state.enemies[0] ? state.enemies[0].maxHp : 120;
        const propHp = Math.max(35, Math.round(refHp * (pd.kind === 'totem' ? 0.52 : 0.35)));
        const propUnit = {
          id: 'prop_' + pd.kind,
          uid: 'prop_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
          baseName: pd.name,
          name: pd.name,
          isProp: true,
          propKind: pd.kind,
          eliteTag: pd.eliteTag,
          isBoss: false,
          isFinal: false,
          isEgg: false,
          isThrall: false,
          maxHp: propHp,
          hp: propHp,
          atk: 0,
          def: 0,
          gold: 18 + chapterIdx * 10,
          color: pd.color,
          eyeColor: pd.eyeColor,
          style: chapter.key,
          helmet: 'none',
          weapon: 'none',
          size: 0.78,
          traits: {},
          maxStagger: 0,
          stagger: 0,
          brokenTurns: 0,
          shield: 0,
          x: 540,
          y: 266,
          lunge: 0,
          lungeTarget: 0,
          knockback: 0,
          weaponSwing: 0,
          weaponSwingTarget: 0,
          hitFlash: 0,
          woundTimer: 0,
          expr: 'normal',
          exprTimer: 0,
          deadAlpha: 1,
          statuses: { vuln: 0, burn: 0, burnDmg: 0, bleed: 0, bleedDmg: 0, poison: 0, poisonDmg: 0, stun: 0, stunType: '', sin: 0 },
          nextIntent: { kind: 'prop_idle', val: 0, label: pd.intentLabel, bg: 'rgba(12,38,46,0.92)', border: '#72efdd' },
        };
        state.enemies.push(propUnit);

        // 首次出现机关时弹出一次性教学提示！
        try {
          const seenRaw = localStorage.getItem('hakimi_seen_props_v1');
          const seenArr = seenRaw ? JSON.parse(seenRaw) : [];
          if (!seenArr.includes(pd.kind)) {
            seenArr.push(pd.kind);
            localStorage.setItem('hakimi_seen_props_v1', JSON.stringify(seenArr));
            state.propFirstTip = pd.firstTip;
          }
        } catch {}
      }
    }

    layoutEnemyPositions();
    syncVampireLiveVamp();

    // 指挥官开局侍从
    if (cls.id === 'commander') {
      spawnMinions(state.player.passive.startMinions || 1);
    }
    // 盾卫/装备开局首回合护盾
    const initShPct = (cls.id === 'shield' ? 0.14 : 0) + (state.player.passive.turnShieldPct || 0);
    if (initShPct > 0) {
      state.player.shield += Math.round(state.player.maxHp * initShPct);
    }

    function syncMusicIntensity() {
      if (!Audio || !Audio.setIntensity) return;
      const p = state.player;
      const hpRatio = p.maxHp > 0 ? p.hp / p.maxHp : 1;
      const bossHalf = state.enemies.some((e) => e.isBoss && e.hp > 0 && e.hp / e.maxHp <= 0.5);
      const anyBroken = state.enemies.some((e) => e.hp > 0 && e.brokenTurns > 0);
      let lv = 1;
      if (state.isBossStage || activeNemesis || state.turn >= 4 || hpRatio < 0.6 || p.soul >= p.maxSoul || state.erosionStacks >= 4) {
        lv = 2;
      }
      if (hpRatio < 0.32 || p.overcharged || state.finalPhase2 || bossHalf || anyBroken || state.erosionStacks >= 8) {
        lv = 3;
      }
      Audio.setIntensity(lv, state.erosionStacks);
    }

    Audio.setScene(state.isBossStage ? 'boss' : 'battle', chapter.key);
    syncMusicIntensity();
    if (activeNemesis) {
      Audio.bossRoar();
      state.logs.unshift(`🔥 【宿敌再临】${activeNemesis.name} 嘲笑着再度现身（血+25% 攻+15%）！斩杀它必爆双倍金币 + 额外高阶神装 + 回血35%！`);
    }
    if (state.isBossStage) {
      Audio.bossRoar();
      // BOSS 登场电影镜头特写缩放（聚焦 BOSS 1.8秒后平滑拉回全景！）
      const bossUnit = state.enemies.find((e) => e.isBoss) || state.enemies[0];
      if (bossUnit) {
        state.cameraZoomTarget = 1.28;
        state.cameraFocusXTarget = bossUnit.x - 45;
        state.cameraFocusYTarget = bossUnit.y - 12;
        setTimeout(() => {
          if (!state.running) return;
          state.cameraZoomTarget = 1;
          state.cameraFocusXTarget = 460;
          state.cameraFocusYTarget = 240;
        }, 1850);
      }
      state.logs.unshift(`⚠️ 遭遇强敌【${stage.name}】！打空金色韧性条可触发 BREAK 破防打断大招！`);
    }
    // 💬 10 职业专属性格开战吐槽（按章节语境自动匹配，让每个骑士有血有肉！）
    const openBanter = window.Hakimi.Story && window.Hakimi.Story.pickClassBanter
      ? window.Hakimi.Story.pickClassBanter(cls.id, chapter.key, 'open')
      : '';
    if (openBanter) {
      state.logs.unshift(`💬 【${cls.name}】${openBanter}`);
      setTimeout(() => {
        if (state.running && state.phase === 'player') {
          spawnFloat(state.player.x + 12, state.player.y - 84, openBanter, '#ffe8a3', 14);
        }
      }, state.isBossStage ? 1200 : 320);
    } else {
      state.logs.unshift(`⚔️ ${stage.name} — ${chapter.mechanicHint}`);
    }

    function wait(ms) {
      return new Promise((resolve) => setTimeout(resolve, Math.max(40, ms / state.speed)));
    }

    function addLog(msg) {
      state.logs.unshift(msg);
      if (state.logs.length > 35) state.logs.pop();
      if (callbacks.onUpdate) callbacks.onUpdate(state);
    }

    function spawnFloat(x, y, text, color, size) {
      // 智能纵轴防重叠队列：若同区域刚生成过飘字，自动向上错开 24px，杜绝暴击/破防/掉宝叠成一团！
      let fy = y;
      for (let step = 0; step < 5; step++) {
        const clash = state.floats.some(
          (f) => f.life > f.maxLife * 0.52 && Math.abs(f.x - x) < 78 && Math.abs(f.y - fy) < 23
        );
        if (!clash) break;
        fy -= 24;
      }
      state.floats.push({
        x: x + (Math.random() - 0.5) * 18,
        y: Math.max(48, fy),
        vy: -34,
        text,
        color,
        size: size || 21,
        life: 1.38,
        maxLife: 1.38,
      });
    }

    function showBanner(text, color, isArtifact, isEnemy) {
      state.skillBanner = {
        text,
        color: color || '#ffd166',
        isArtifact: !!isArtifact,
        isEnemy: !!isEnemy,
        life: 0.92,
        maxLife: 0.92,
      };
    }

    function spawnVFX(type, sx, sy, tx, ty, color, dur) {
      const life = dur || 0.72;
      state.vfx.push({ type, sx, sy, tx, ty, color, life, maxLife: life });
    }

    function pickSkillVfx(sk, classId, isGear) {
      const eff = sk.effect || {};
      if (eff.vfx) return eff.vfx;
      if (isGear && sk.isArtifact) return 'artifact_ult';
      if (classId === 'pope' || eff.judgement) return 'pope_judgement';
      if (classId === 'wuwang' || (eff.trueDmgPct && eff.trueDmgPct >= 0.5)) return 'wuwang_rift';
      if (classId === 'alchemist') return 'alchemy_bomb';
      if (classId === 'priest') return 'priest_seraph';
      if (eff.stunType === 'freeze') return 'frost_nova';
      if (eff.dot && eff.dot.type === 'burn' && !eff.aoe) return 'fire_blast';
      if (eff.hits && eff.hits >= 3 && eff.aoe) return 'meteor_rain';
      if (eff.hits && eff.hits >= 3) return 'spear_flurry';
      if (classId === 'heavy') return eff.aoe ? 'whirlwind' : 'heavy_cleave';
      if (classId === 'magic') return eff.aoe ? 'meteor_rain' : 'fire_blast';
      if (classId === 'commander') return 'war_horn';
      if (classId === 'shield') return 'shield_slam';
      if (classId === 'spear') return 'spear_flurry';
      if (classId === 'paladin') return 'holy_smite';
      return eff.aoe ? 'whirlwind' : 'heavy_cleave';
    }

    function pickBasicVfx(classId) {
      if (classId === 'pope') return 'pope_judgement';
      if (classId === 'wuwang') return 'wuwang_rift';
      if (classId === 'alchemist') return 'alchemy_bomb';
      if (classId === 'priest') return 'priest_seraph';
      if (classId === 'spear') return 'spear_flurry';
      if (classId === 'magic') return 'fire_blast';
      if (classId === 'shield') return 'shield_slam';
      if (classId === 'paladin') return 'holy_smite';
      return 'heavy_cleave';
    }

    function punchImpactCamera(targetX, targetY, zoomVal, durationMs) {
      state.cameraZoomTarget = zoomVal || 1.14;
      state.cameraFocusXTarget = Math.max(360, Math.min(620, targetX - 70));
      state.cameraFocusYTarget = targetY - 8;
      setTimeout(() => {
        if (!state.running) return;
        state.cameraZoomTarget = 1;
        state.cameraFocusXTarget = 460;
        state.cameraFocusYTarget = 240;
      }, Math.max(240, (durationMs || 480) / state.speed));
    }

    function spawnBurst(x, y, color, countNum, shape) {
      for (let i = 0; i < countNum; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 125;
        state.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 22,
          color,
          size: shape === 'ring' ? 36 : shape === 'slash' ? 5 : 3 + Math.random() * 4,
          shape: shape || 'dot',
          life: 0.45 + Math.random() * 0.22,
          maxLife: 0.67,
        });
      }
    }

    function spawnBeam(x1, y1, x2, y2, color, width) {
      state.beams.push({ x1, y1, x2, y2, color, width: width || 4, life: 0.52, maxLife: 0.52 });
    }

    function spawnLootBeam(x, y, rarityId) {
      const r = RARITIES[rarityId] || RARITIES.iron;
      state.lootBeams.push({
        x: x + (Math.random() - 0.5) * 32,
        y: y + 32,
        color: r.color,
        width: rarityId === 'artifact' ? 56 : rarityId === 'star' ? 38 : 24,
        life: rarityId === 'artifact' ? 2.4 : 1.5,
        maxLife: rarityId === 'artifact' ? 2.4 : 1.5,
      });
    }

    function setExpr(unit, expr, sec) {
      unit.expr = expr;
      unit.exprTimer = sec || 0.6;
    }

    function spawnMinions(num) {
      const maxM = state.player.passive.maxMinions || 3;
      let added = 0;
      for (let i = 0; i < num; i++) {
        if (state.minions.length >= maxM) break;
        const idx = state.minions.length;
        state.minions.push({
          x: 102 + (idx % 2) * 44,
          y: 230 + Math.floor(idx / 2) * 52 + (idx % 2) * 14,
          lunge: 0,
          expr: 'normal',
        });
        added++;
      }
      if (added > 0) spawnBurst(130, 260, '#ffd166', 10);
      return added;
    }

    // 计算当前侵蚀层数封锁了哪些技能槽 (4层禁1技能, 8层禁2技能, 12层禁3技能)
    function isSkillLockedByErosion(skillIdx) {
      const thresholds = [4, 8, 12];
      return state.erosionStacks >= thresholds[skillIdx];
    }

    function rollIntent(enemy) {
      if (enemy.isProp) {
        const lbl = enemy.propKind === 'barrel' ? '🧨 敲碎炸全敌32%真伤'
          : enemy.propKind === 'totem' ? '🔮 强化全敌+回血8%'
          : '⚡ 敲碎回3战魂+减CD';
        enemy.nextIntent = {
          kind: enemy.propKind === 'totem' ? 'prop_totem' : 'prop_idle',
          val: 0,
          label: lbl,
          bg: 'rgba(12,38,46,0.92)',
          border: '#72efdd',
        };
        return;
      }
      if (enemy.isEgg) {
        const turns = Math.max(1, enemy.hatchTurns || 1);
        enemy.nextIntent = {
          kind: 'egg_wait',
          val: 0,
          label: `🥚 ${turns}回合后孵化${enemy.eggStack > 1 ? ` ×${enemy.eggStack}` : ''}`,
          bg: enemy.isBossEgg ? 'rgba(60,9,108,0.95)' : 'rgba(22,52,22,0.94)',
          border: enemy.isBossEgg ? '#c77dff' : '#9ef01a',
        };
        return;
      }
      const rage = enemy.isFinal && state.finalPhase2 ? 1.24 : 1;
      const atk = Math.round(enemy.atk * rage);
      const pool = enemy.skillPool || [];

      // 优先使用敌人专属命名技能库（让每个怪物与 BOSS 都有辨识度极高的特色技能预告！）
      if (pool.length > 0 && ENEMY_SKILLS) {
        const skId = pool[enemy.skillCursor % pool.length];
        enemy.skillCursor++;
        const sk = ENEMY_SKILLS[skId];
        if (sk) {
          const val =
            sk.kind === 'shield' ? Math.round(enemy.maxHp * (sk.shieldPct || 0.25)) :
            sk.kind === 'abyss' ? Math.round(enemy.maxHp * (enemy.traits.abyssHealPct || 0.09)) :
            sk.kind === 'hatch' ? atk :
            Math.round(atk * (sk.mult || 1.2));
          const numTxt = sk.kind === 'hatch' ? '' : sk.kind === 'shield' || sk.kind === 'abyss' ? ` +${val}` : ` ${val}`;
          enemy.nextIntent = {
            kind: sk.kind,
            skillId: skId,
            skill: sk,
            val,
            label: `${sk.icon} ${sk.name}${numTxt}`,
            bg: sk.kind === 'ultimate' ? 'rgba(55,6,78,0.96)' : sk.kind === 'abyss' ? 'rgba(60,9,108,0.95)' : sk.kind === 'vamp_bite' ? 'rgba(89,13,34,0.95)' : 'rgba(26,18,38,0.94)',
            border: sk.color || '#ffd166',
          };
          return;
        }
      }

      // 兜底基础意图
      enemy.nextIntent = {
        kind: 'attack',
        val: atk,
        label: `⚔️ 进攻 ${atk}`,
        bg: 'rgba(28,24,38,0.92)',
        border: '#f4a261',
      };
    }

    function ensureValidTarget() {
      if (state.enemies[state.selectedEnemy] && state.enemies[state.selectedEnemy].hp > 0) {
        return state.enemies[state.selectedEnemy];
      }
      const idx = state.enemies.findIndex((e) => e.hp > 0);
      state.selectedEnemy = idx >= 0 ? idx : 0;
      return state.enemies[state.selectedEnemy];
    }

    function aliveEnemies() {
      return state.enemies.filter((e) => e.hp > 0);
    }

    function aliveCombatEnemies() {
      return state.enemies.filter((e) => e.hp > 0 && !e.isProp);
    }

    // 同步全部血族主人的实时吸血倍率（基础吸血 + 每名存活眷族 +20%！）
    function syncVampireLiveVamp() {
      const thrallCnt = aliveEnemies().filter((u) => u.isThrall).length;
      state.enemies.forEach((u) => {
        if (u.hp > 0 && u.traits && u.traits.vampire && !u.isThrall) {
          const base = u.traits.vampRatio || 0.6;
          const bonus = (u.traits.thrallBonusVamp || 0.2) * thrallCnt;
          u._liveVampRatio = base + bonus;
        }
      });
      return thrallCnt;
    }

    // 🥚 虫族产卵核心（普虫/幼虫产 1 卵，高级幼虫产 2 卵，BOSS 产 3 枚 BOSS 卵；满 6 位自动叠层防爆屏！）
    function laySwarmEggs(parent, count, eggId) {
      const actualId = eggId || 'swarm_egg';
      let spawned = 0;
      let stacked = 0;
      for (let i = 0; i < count; i++) {
        if (aliveEnemies().length < 6) {
          const egg = createEnemyUnit(actualId, parent.x - 45 - i * 24, parent.y + 18);
          egg.hatchTurns = 1;
          rollIntent(egg);
          state.enemies.push(egg);
          spawned++;
        } else {
          // 场满 6 格：自动叠加进现有虫卵的卵群层数（血量与孵化后狂暴倍率提升）
          const hostEgg = aliveEnemies().find((u) => u.isEgg && u.id === actualId) || aliveEnemies().find((u) => u.isEgg);
          if (hostEgg) {
            hostEgg.eggStack = (hostEgg.eggStack || 1) + 1;
            const bonusHp = Math.round(ENEMIES[actualId].hp * 0.45);
            hostEgg.maxHp += bonusHp;
            hostEgg.hp += bonusHp;
            rollIntent(hostEgg);
            stacked++;
          }
        }
      }
      if (spawned > 0 || stacked > 0) {
        layoutEnemyPositions();
    syncVampireLiveVamp();
        Audio.hatch();
        spawnBurst(parent.x, parent.y, actualId === 'swarm_boss_egg' ? '#c77dff' : '#9ef01a', 18, 'ring');
        const label = actualId === 'swarm_boss_egg' ? 'BOSS虫卵' : '虫卵';
        spawnFloat(parent.x, parent.y - 54, `🥚 产下 ${count} 枚${label}!`, actualId === 'swarm_boss_egg' ? '#e0aaff' : '#ccff33', 18);
        addLog(`🥚 ${parent.name} 产下了 ${count} 枚【${label}】（1 回合后孵化，请速拍碎！）${stacked > 0 ? `（含 ${stacked} 枚叠层强化）` : ''}`);
      }
    }

    // 🐣 虫卵 1 回合到期破壳孵化（普通卵 → 普通幼虫[每回合产1卵]；BOSS卵 → 高级幼虫[每回合产2卵]！）
    function hatchSwarmEgg(egg) {
      if (!egg || egg.hp <= 0) return;
      const hatchId = egg.hatchInto || 'swarm_larva';
      const stacks = egg.eggStack || 1;
      // 虫卵破壳消失（不触发击杀掉宝）
      egg.hp = 0;
      egg.deadAlpha = 0;
      egg.lootDropped = true;

      const baby = createEnemyUnit(hatchId, egg.x, egg.y);
      baby._justHatched = true;
      baby.isSummoned = true;
      let extraSpawns = 0;
      let rageStacks = 0;
      for (let s = 1; s < stacks; s++) {
        if (aliveEnemies().length + 1 + extraSpawns < 6) {
          const extra = createEnemyUnit(hatchId, egg.x - 25, egg.y + 10);
          extra._justHatched = true;
          extra.isSummoned = true;
          state.enemies.push(extra);
          extraSpawns++;
        } else {
          rageStacks++;
        }
      }
      if (rageStacks > 0) {
        const mult = 1 + rageStacks * 0.25;
        baby.maxHp = Math.round(baby.maxHp * mult);
        baby.hp = baby.maxHp;
        baby.atk = Math.round(baby.atk * mult);
        baby.name = `${baby.name}·狂潮×${rageStacks + 1}`;
      }
      state.enemies.push(baby);
      layoutEnemyPositions();
    syncVampireLiveVamp();
      Audio.hatch();
      spawnBurst(baby.x, baby.y, egg.isBossEgg ? '#c77dff' : '#9ef01a', 24, 'ring');
      spawnFloat(baby.x, baby.y - 46, `🐣 孵出 ${baby.name}!`, egg.isBossEgg ? '#ffbe0b' : '#ccff33', 20);
      addLog(`🐣 【${egg.name}】破壳孵化出 ${1 + extraSpawns} 只【${baby.name}】（每回合可再产 ${baby.traits.eggPerTurn || 1} 枚虫卵）！`);
    }

    // 🦇 血族每 2 回合召唤永驻【血族眷族】
    function summonVampThrall(master) {
      if (aliveEnemies().length >= 6) return;
      const thrall = createEnemyUnit('vamp_thrall', master.x - 65, master.y + 20);
      state.enemies.push(thrall);
      layoutEnemyPositions();
    syncVampireLiveVamp();
      const cnt = syncVampireLiveVamp();
      Audio.blood();
      spawnBeam(master.x, master.y, thrall.x, thrall.y, '#ff0054', 5);
      spawnBurst(thrall.x, thrall.y, '#ff0054', 20, 'ring');
      spawnFloat(thrall.x, thrall.y - 48, '🦇 血族眷族降临!', '#ff4d6d', 20);
      addLog(`🦇 ${master.name} 召唤永驻【血族眷族】（场上共 ${cnt} 名）：主人伤害优先由眷族吸收，主人吸血升至 ${Math.round((master._liveVampRatio || 0.7) * 100)}%！`);
    }

    function gainSoul(amount) {
      const p = state.player;
      if (!amount || amount <= 0 || p.soul >= p.maxSoul) return;
      const before = p.soul;
      p.soul = Math.min(p.maxSoul, p.soul + amount);
      if (p.soul >= p.maxSoul && before < p.maxSoul) {
        Audio.soulReady();
        spawnBurst(p.x, p.y, '#ffd166', 24, 'ring');
        spawnFloat(p.x, p.y - 78, '🔥 战魂满载！可开启超载 [V]', '#ffd166', 19);
        addLog('🔥 【骑士战魂满载 5/5】！点击技能台上方的「🔥 战魂超载」或按 V 键，让下次技能觉醒核爆！');
      } else {
        spawnFloat(p.x - 18, p.y - 64, `+${amount} 战魂`, '#ffe082', 14);
      }
      syncMusicIntensity();
      if (callbacks.onUpdate) callbacks.onUpdate(state);
    }

    function toggleOvercharge() {
      if (!state.running || state.phase !== 'player') return false;
      const p = state.player;
      if (p.soul < p.maxSoul) return false;
      p.overcharged = !p.overcharged;
      if (p.overcharged) {
        Audio.soulReady();
        spawnBurst(p.x, p.y, '#ff9e00', 22, 'ring');
        spawnFloat(p.x, p.y - 74, '🔥 战魂超载已武装！', '#ff9e00', 20);
      } else {
        Audio.click();
      }
      syncMusicIntensity();
      if (callbacks.onUpdate) callbacks.onUpdate(state);
      return p.overcharged;
    }

    // 5 大章节专属怪物死亡解体粒子爆发（替代单调透明淡出！）
    function spawnDeathDisintegration(enemy) {
      const st = enemy.style || state.chapterKey;
      const count = enemy.isBoss ? 52 : 32;
      const palette =
        st === 'swarm' ? ['#9ef01a', '#70e000', '#386641', '#d9ed92'] :
        st === 'ghost' ? ['#72efdd', '#48cae4', '#caf0f8', '#56cfe1'] :
        st === 'abyss' ? ['#c77dff', '#ff006e', '#7b2cbf', '#e0aaff'] :
        st === 'vampire' || st === 'demon' || st === 'blood' ? ['#ff4d6d', '#e63946', '#ff9e00', '#800f2f'] :
        ['#ffd166', '#ffffff', '#ff9e00', '#c77dff'];
      const floatUp = st === 'ghost' || st === 'finale';
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const spd = (enemy.isBoss ? 90 : 65) + Math.random() * 195;
        state.particles.push({
          x: enemy.x + (Math.random() - 0.5) * 28,
          y: enemy.y + (Math.random() - 0.5) * 28,
          vx: Math.cos(ang) * spd * (floatUp ? 0.55 : 1),
          vy: floatUp ? -75 - Math.random() * 135 : Math.sin(ang) * spd - 65,
          color: palette[i % palette.length],
          size: (enemy.isBoss ? 4.5 : 3.2) + Math.random() * 4.5,
          life: 0.65 + Math.random() * 0.45,
          maxLife: 1.1,
          kind: st === 'abyss' || st === 'finale' ? 'slash' : 'dot',
          noGravity: floatUp,
        });
      }
      spawnBurst(enemy.x, enemy.y, palette[0], 12, 'ring');
    }

    function healPlayer(amount) {
      if (amount <= 0) return;
      const p = state.player;
      const missing = p.maxHp - p.hp;
      const actual = Math.min(missing, amount);
      p.hp = Math.min(p.maxHp, p.hp + actual);
      spawnFloat(p.x, p.y - 44, `+${Math.round(amount)}`, '#52b788', 20);
      spawnBurst(p.x, p.y, '#52b788', 9);
      if ((p.classId === 'paladin' || p.classId === 'priest') && amount > missing) {
        const overflow = Math.round(amount - missing);
        if (overflow > 0) {
          p.shield += overflow;
          spawnFloat(p.x, p.y - 68, `圣盾 +${overflow}`, '#72efdd', 16);
        }
      }
    }

    // 处理敌人阵亡（第二章鬼魂强化：最多复活 5 次且每次复活召唤 1 只无复活【幽冥鬼兵】；破防/超载斩杀直接【✨圣光超度】！）
    function handleEnemyDeathCheck(enemy, killMeta) {
      if (!enemy || enemy.hp > 0 || enemy.lootDropped) return;

      // v26.1 战场机关被敲碎时的专属战术回报！
      if (enemy.isProp) {
        enemy.lootDropped = true;
        const foes = aliveCombatEnemies();
        if (enemy.propKind === 'barrel') {
          Audio.heavyHit();
          state.shake = 1.45;
          spawnBurst(enemy.x, enemy.y, '#ff6b35', 32, 'ring');
          showBanner('🧨 火药桶剧烈引爆！全敌遭受 32% 真伤 + 灼烧！', '#ff9e00', true, false);
          foes.forEach((f) => {
            const dmg = Math.max(25, Math.round(f.maxHp * 0.32));
            f.hp = Math.max(0, f.hp - dmg);
            f.hitFlash = 0.3;
            f.statuses.burn = Math.max(f.statuses.burn || 0, 2);
            f.statuses.burnDmg = Math.max(f.statuses.burnDmg || 0, Math.round(state.player.atk * 0.45));
            spawnBeam(enemy.x, enemy.y, f.x, f.y, '#ff6b35', 5);
            spawnFloat(f.x, f.y - 46, `🧨爆破 -${dmg}`, '#ff9e00', 22);
            if (f.hp <= 0) handleEnemyDeathCheck(f);
          });
          addLog('🧨 敲碎【烈焰火药桶】！剧烈爆炸横扫全敌，造成 32% 真伤并附加 2 回合灼烧！');
        } else if (enemy.propKind === 'totem') {
          Audio.breakShatter();
          spawnBurst(enemy.x, enemy.y, '#c77dff', 26, 'ring');
          showBanner('🔮 诅咒图腾粉碎！全敌护盾清空 + 破韧！', '#e0aaff', false, false);
          foes.forEach((f) => {
            f.shield = 0;
            spawnFloat(f.x, f.y - 46, '🔮破盾+削韧!', '#e0aaff', 18);
            if (f.brokenTurns <= 0 && f.maxStagger > 0) chipEnemyStagger(f, 1);
          });
          addLog('🔮 摧毁【诅咒祭坛图腾】！敌军全部护盾粉碎并削减 1 点韧性！');
        } else if (enemy.propKind === 'crystal') {
          Audio.soulReady();
          spawnBurst(enemy.x, enemy.y, '#72efdd', 26, 'ring');
          gainSoul(3);
          state.player.cooldowns = state.player.cooldowns.map((c) => Math.max(0, c - 1));
          state.player.gearCooldowns = state.player.gearCooldowns.map((c) => Math.max(0, c - 1));
          showBanner('⚡ 充能星晶破碎！战魂 +3 · 全技能冷却 -1！', '#72efdd', false, false);
          spawnFloat(state.player.x, state.player.y - 68, '⚡战魂+3 · CD-1!', '#72efdd', 21);
          addLog('⚡ 敲碎【充能星晶】！瞬间回复 3 格战魂并使全部技能冷却 -1 回合！');
        }
        return;
      }

      const maxRev = (enemy.traits && enemy.traits.maxRevives) || 3;
      if (enemy.traits && enemy.traits.ghost && enemy.revivesUsed < maxRev) {
        const exorcised = (enemy.brokenTurns > 0) || (killMeta && killMeta.usedOvercharge);
        if (exorcised) {
          spawnBurst(enemy.x, enemy.y, '#ffd166', 24, 'ring');
          spawnFloat(enemy.x, enemy.y - 62, '✨ 圣光超度·封印复活!', '#ffd166', 21);
          showBanner(`✨ 圣光超度！【${enemy.name}】在破防/超载下被彻底净化，无法复活！`, '#ffd166', false, false);
          addLog(`✨ 【圣光超度】在 BREAK 破防 / 战魂超载状态下斩杀【${enemy.name}】，彻底封印其亡灵复活！`);
        } else if (Math.random() < (enemy.traits.reviveChance || 0.52)) {
          enemy.revivesUsed++;
          enemy.hp = Math.max(12, Math.round(enemy.maxHp * (enemy.traits.reviveHpPct || 0.42)));
          enemy.deadAlpha = 1;
          enemy.statuses.stun = 0;
          Audio.revive();
          spawnBurst(enemy.x, enemy.y, '#72efdd', 22, 'ring');
          spawnLootBeam(enemy.x, enemy.y, 'diamond');
          spawnFloat(enemy.x, enemy.y - 62, `👻 亡灵复活 (${enemy.revivesUsed}/${maxRev})!`, '#72efdd', 21);

          // 强化特性：第二章鬼魂每次复活额外召唤 1 只没有复活次数的【幽冥鬼兵】！
          let summonNote = '';
          if (enemy.traits.reviveSummon && ENEMIES[enemy.traits.reviveSummon]) {
            if (aliveEnemies().length < 6) {
              const sol = createEnemyUnit(enemy.traits.reviveSummon, enemy.x - 56, enemy.y + 18);
              sol.isSummoned = true;
              state.enemies.push(sol);
              layoutEnemyPositions();
              spawnBurst(sol.x, sol.y, '#90e0ef', 18, 'ring');
              spawnFloat(sol.x, sol.y - 44, '👻 召唤幽冥鬼兵!', '#90e0ef', 18);
              summonNote = ' 并召唤了 1 只无复活次数的【幽冥鬼兵】！';
            } else {
              enemy.shield += Math.round(enemy.maxHp * 0.15);
              summonNote = '（敌阵已满，转化为鬼盾护体！）';
            }
          }
          addLog(`👻 ${enemy.name} 触发亡灵复活（第 ${enemy.revivesUsed}/${maxRev} 次），重燃 ${enemy.hp} 生命！${summonNote}（提示：破防或超载斩杀可直接超度！）`);
          return;
        }
      }

      // 彻底阵亡：章节解体爆散 + 击杀顿帧 + 爆金币 + 经验值 + 爆装备！
      enemy.lootDropped = true;
      state.hitstop = Math.max(state.hitstop, enemy.isBoss ? 0.11 : 0.068);
      spawnDeathDisintegration(enemy);
      syncVampireLiveVamp();
      const goldMult = (1 + (state.player.passive.goldBonus || 0)) * (runState && runState.rushMode ? 1.8 : 1) * (mut && mut.goldMult ? mut.goldMult : 1);
      const xpRushMult = (runState && runState.rushMode ? 2.5 : 1) * (1 + (state.player.passive.xpBonus || 0));
      const isMinorSummon = !!(enemy.isEgg || enemy.isThrall || enemy.isSummoned);
      const EGG_GOLD_CAP = 12;
      let eggCapReached = false;
      if (enemy.isEgg) {
        if ((state.eggsGoldGranted || 0) < EGG_GOLD_CAP) {
          state.eggsGoldGranted = (state.eggsGoldGranted || 0) + 1;
        } else {
          eggCapReached = true;
        }
      }
      const gGain = eggCapReached ? 0 : Math.round((enemy.isSummoned ? enemy.gold * 0.35 : enemy.gold) * goldMult);
      const xpGain = Math.round((enemy.isEgg
        ? 6
        : enemy.isSummoned
          ? 10
          : enemy.isThrall
            ? 14
            : Math.round(enemy.gold * 1.45 + (enemy.isBoss ? 75 : 22))) * xpRushMult);
      state.totalGoldEarned += gGain;
      state.totalXpEarned += xpGain;

      // 虫卵/眷族/孵化幼虫/鬼兵被击杀不刷满屏装备与神器，只给少量金币与经验（防刷无限装备与经验漏洞！）
      if (isMinorSummon) {
        const killFloat = enemy.isEgg ? (eggCapReached ? '💥 酸爆!(赏金已满)' : '💥 虫卵已拍碎!') : enemy.isThrall ? '🦇 眷族伏诛!' : enemy.isGhostSoldier ? '👻 鬼兵消散!' : '🐛 孵化幼虫清除!';
        const killLog = enemy.isEgg
          ? (eggCapReached
            ? `💥 拍碎了【${enemy.name}】（单场前 12 颗虫卵赏金已领满，仍触发碎卵酸爆！）。`
            : `💥 你成功拍碎了【${enemy.name}】（${state.eggsGoldGranted}/${EGG_GOLD_CAP} 卵赏金 +${gGain}金），阻止了虫群孵化！`)
          : enemy.isThrall
            ? `🦇 击杀【血族眷族】！血族主人的护卫与吸血增幅已削弱！`
            : enemy.isGhostSoldier
              ? `👻 击溃了召唤出的【幽冥鬼兵】（无复活次数，获赏金 +${gGain}金）。`
              : `🐛 清除了孵化出的【${enemy.name}】（召唤物不掉装备，获少量赏金 +${gGain}金）。`;
        spawnFloat(enemy.x, enemy.y - 42, killFloat, '#ffd166', 18);
        addLog(killLog);
        return;
      }

      // ⚗️ 炼金术士独家特性：击杀正式敌人必爆其他职业爆不出的专属【炼金素材】！
      if (state.player.classId === 'alchemist' && window.Hakimi.ALCHEMY_MATERIALS) {
        const matPool = window.Hakimi.ALCHEMY_MATERIALS;
        if (!runState.alchemyMats) runState.alchemyMats = {};
        const matCount = (enemy.isBoss ? 2 : 1) * (runState && runState.rushMode ? 2 : 1);
        const gainedNames = [];
        for (let m = 0; m < matCount; m++) {
          const pickedMat = matPool[Math.floor(Math.random() * matPool.length)];
          runState.alchemyMats[pickedMat.id] = (runState.alchemyMats[pickedMat.id] || 0) + 1;
          gainedNames.push(`${pickedMat.icon}${pickedMat.name}`);
        }
        spawnFloat(enemy.x, enemy.y - 70, `⚗️ 炼金素材 ${gainedNames.join(' ')}`, '#9ef01a', 17);
        addLog(`⚗️ 【炼金萃取】从 ${enemy.name} 提炼出专属素材：${gainedNames.join('、')}（可在胜利结算【炼金熔炉】合成秘药/神装）！`);
      }

      if (enemy.isBoss && window.Hakimi.Story && window.Hakimi.Story.BOSS_DRAMA[enemy.id]) {
        const bd = window.Hakimi.Story.BOSS_DRAMA[enemy.id];
        if (bd.death) addLog(`🕯️ 【${enemy.name} 临终遗言】${bd.death}`);
      }

      let rawDrops = Loot.rollDropsForEnemy(chapterIdx, enemy.isBoss, state.dropBuff, runState);
      if (state.player.passive && state.player.passive.superDropMult > 1) {
        const extra = Loot.rollDropsForEnemy(chapterIdx, enemy.isBoss, state.dropBuff, runState);
        rawDrops = rawDrops.concat(extra);
      }
      if (state.dropBuff) state.dropBuff.extraGoldItem = false;

      // 🔥 斩杀宿敌终极复仇赏金：清除宿敌印记 + 立即回血 35% + 必爆额外 1 件高阶装备！
      if (enemy.isNemesis) {
        runState.nemesis = null;
        healPlayer(Math.round(state.player.maxHp * 0.35));
        const nemDrop = Loot.rollGuaranteedHighItem(chapterIdx, Math.min(5, chapterIdx + 3), 2.5, runState);
        if (nemDrop) rawDrops.push(nemDrop);
        showBanner(`🔥 复仇雪耻！斩杀【${enemy.name}】· 回血35% + 必爆高阶装备！`, '#ffd166', true, false);
        addLog(`🔥 【宿敌复仇达成】你亲手斩杀了【${enemy.name}】！恢复 35% 生命，缴获双倍金币并额外爆出高阶战利品！`);
      }

      // 🌟 神器防重：统计已穿戴/背包/本关已爆出的神话神器名，杜绝同战连出两把同名神器
      const ownedArtNames = Loot.collectOwnedArtifactNames
        ? Loot.collectOwnedArtifactNames(runState, state.stageDrops)
        : new Set();
      const drops = rawDrops.map((d) => (Loot.dedupeArtifact ? Loot.dedupeArtifact(d, ownedArtNames, chapterIdx, runState) : d));

      drops.forEach((d) => {
        state.stageDrops.push(d);
        spawnLootBeam(enemy.x, enemy.y, d.rarity);
        const rInfo = RARITIES[d.rarity];
        if (d.isArtifact) {
          Audio.artifact();
          spawnFloat(enemy.x, enemy.y - 78, `🌟神器突变·${d.name}!`, '#ffd166', 23);
          addLog(`🌟 【神器突变】击败 ${enemy.name} 爆出神话神器【${d.name}】！`);
        } else if (d.kind === 'accessory') {
          spawnFloat(enemy.x, enemy.y - 62, `💎饰品·${d.name}`, rInfo.color, 16);
          addLog(`💎 击败 ${enemy.name} 爆出无上限饰品【${d.name}】！`);
        } else {
          Audio.loot();
          spawnFloat(enemy.x, enemy.y - 54, `📦${rInfo.name}·${d.name}`, rInfo.color, 16);
        }
      });

      // v26.0 日蚀异变【复仇遗志】：每倒下 1 名非卵敌人，其余存活敌回血 15% 且攻 +12%
      if (mut && mut.enemyVengeance && !enemy.isEgg) {
        const survivors = aliveEnemies().filter((u) => !u.isEgg);
        if (survivors.length > 0) {
          survivors.forEach((u) => {
            const hl = Math.max(12, Math.round(u.maxHp * 0.15));
            u.hp = Math.min(u.maxHp, u.hp + hl);
            u.atk = Math.round(u.atk * 1.12);
            spawnFloat(u.x, u.y - 64, `⚔️复仇 +${hl}血/攻+12%`, '#f59e0b', 16);
          });
          addLog(`⚔️ 【复仇遗志】触发！其余存活敌人回复 15% 生命并提升 12% 攻击！`);
        }
      }
    }

    function dealPlayerDamage(enemy, opts) {
      if (!enemy || enemy.hp <= 0) return 0;
      const p = state.player;
      const ps = p.passive;

      // v26.0 日蚀异变【暗影步法】：敌方闪避率（超载/必爆或破防状态下必定命中！）
      if (mut && mut.enemyDodgeBonus && !opts.usedOvercharge && !(enemy.brokenTurns > 0) && !enemy.isEgg) {
        if (Math.random() * 100 < mut.enemyDodgeBonus) {
          Audio.pierce();
          spawnFloat(enemy.x, enemy.y - 44, '💨暗影闪避!', '#90e0ef', 19);
          addLog(`💨 ${enemy.name} 借【暗影步法】闪避了攻击！（提示：战魂超载或破防必定命中）`);
          return 0;
        }
      }

      // 诅咒降低玩家 25% 攻击
      const curseAtkMult = p.statuses.curse > 0 ? 0.75 : 1;
      let raw = p.atk * curseAtkMult * (opts.mult || 1);
      if (opts.defToDmg) raw += p.def * opts.defToDmg;
      if (opts.shieldToDmg) raw += p.shield * opts.shieldToDmg;
      if (ps.hpToDmgPct) raw += p.maxHp * ps.hpToDmgPct;

      let dmgMult = 1 + (ps.allDmgBonus || 0) + (computed.skillDmgBonus || 0) + (state.godslayerActive ? 0.45 : 0);
      if (p.classId === 'heavy' && p.hp / p.maxHp < 0.6) {
        dmgMult += 0.24 + (ps.bonusLowHpDmg || 0);
      }
      if (p.classId === 'magic') {
        const hasStatus = enemy.statuses.burn > 0 || enemy.statuses.bleed > 0 || enemy.statuses.vuln > 0 || enemy.statuses.stun > 0;
        if (hasStatus) {
          dmgMult += 0.20;
          healPlayer(Math.round(p.maxHp * 0.04));
        }
      }
      if (p.classId === 'commander' && ps.minionAuraDmg) {
        dmgMult += state.minions.length * ps.minionAuraDmg;
      }
      // 👑 帝国教皇：对鬼魂/魔族/血族额外 +16% 圣裁伤，且【审判】引爆敌方【罪孽】层数！
      let sinTriggered = 0;
      if (p.classId === 'pope') {
        if (enemy.traits && (enemy.traits.ghost || enemy.traits.demon || enemy.traits.vampire)) {
          dmgMult += 0.16;
        }
        if (opts.judgement) {
          sinTriggered = enemy.statuses.sin || 0;
          if (sinTriggered > 0) {
            dmgMult += sinTriggered * (opts.sinBonusPerStack ? Math.min(opts.sinBonusPerStack, 0.38) : 0.24);
            if (opts.consumeSin) enemy.statuses.sin = 0;
          }
        }
      }
      if (opts.executePct && enemy.hp / enemy.maxHp <= opts.executePct) {
        dmgMult += opts.executeBonus || 0.45;
      }
      if (enemy.statuses.vuln > 0) dmgMult *= 1.22;
      if (enemy.brokenTurns > 0) dmgMult *= 1.35; // 💥 BREAK 破防期间受到 1.35 倍易伤！（v26.0 硬核收敛）
      if (p.statuses.fury > 0) dmgMult *= 1.5;

      raw *= dmgMult;

      // 🗡️ 【无妄骑士绝对独占】真实伤害 + 超神器专属终焉破防真伤（独立标识，不改动无妄独占规则）
      const isWuwang = p.classId === 'wuwang';
      const baseTruePct = isWuwang ? (0.35 + (ps.trueDmgBonus || 0)) : 0;
      const superTruePct = Math.min(1, (ps.superTrueDmgPct || 0) + (opts.superTrue ? 0.45 : 0));
      const truePct = isWuwang
        ? Math.min(1, Math.max(Math.min(1, baseTruePct), opts.trueDmgPct || 0, superTruePct))
        : Math.min(1, superTruePct);
      const basePen = p.classId === 'spear' ? 0.34 : 0;
      const pen = Math.min(1, Math.max(basePen, opts.armorPen || 0, ps.armorPen || 0));

      const rawNormal = raw * (1 - truePct);
      const rawTrue = raw * truePct;
      let normalDmg = rawNormal > 0 ? Math.max(2, rawNormal - enemy.def * (1 - pen) * 0.72) : 0;
      let trueDmg = rawTrue > 0 ? Math.max(2, rawTrue) : 0;

      const critRate = p.crit + (opts.bonusCrit || 0) + (p.classId === 'commander' && ps.minionAuraDmg ? state.minions.length * 15 : 0);
      const isCrit = opts.forceCrit || p.statuses.fury > 0 || Math.random() * 100 < critRate;
      if (isCrit) {
        const cm = 1.45 + (ps.critMultBonus || 0);
        normalDmg *= cm;
        trueDmg *= cm;
        if (p.classId === 'spear' && !state.critReducedThisTurn) {
          state.critReducedThisTurn = true;
          p.cooldowns = p.cooldowns.map((c) => Math.max(0, c - 1));
          spawnFloat(p.x, p.y - 72, '⚡破阵CD-1', '#90e0ef', 15);
        }
        if (ps.cdResetChance && Math.random() < ps.cdResetChance) {
          p.cooldowns = [0, 0, 0];
          p.gearCooldowns = p.gearCooldowns.map(() => 0);
          spawnFloat(p.x, p.y - 90, '✨冷却全清!', '#ffd166', 16);
        }
        if (ps.superCritCdReduce && Math.random() < ps.superCritCdReduce) {
          p.cooldowns = p.cooldowns.map((c) => Math.max(0, c - 1));
          p.gearCooldowns = p.gearCooldowns.map((c) => Math.max(0, c - 1));
        }
        if (ps.superCritSoul && !state.superCritSoulUsed) {
          state.superCritSoulUsed = true;
          gainSoul(1);
        }
        if (ps.skinFirstCritBreak && !state.skinFirstCritUsed && enemy.brokenTurns <= 0 && enemy.maxStagger > 0) {
          state.skinFirstCritUsed = true;
          chipEnemyStagger(enemy, 1);
          spawnFloat(enemy.x, enemy.y - 84, '圣衣震荡 · 削韧!', '#00f5d4', 17);
        }
        if (ps.superCritShock && !state.superCritShockUsed && enemy.brokenTurns <= 0 && enemy.maxStagger > 0) {
          state.superCritShockUsed = true;
          chipEnemyStagger(enemy, 1);
        }
        // 特级及以上皮肤：暴击全屏微闪帧
        if (p.skin && p.skinOverride !== false && p.skin.hasCritFlash) {
          state.critFlashAlpha = Math.max(state.critFlashAlpha || 0, 0.28);
          state.critFlashColor = (p.skin.palette && p.skin.palette.eyeColor) || '#fff2c2';
        }
      }

      const rollVar = 0.95 + Math.random() * 0.1;
      normalDmg = Math.round(normalDmg * rollVar);
      trueDmg = Math.round(trueDmg * rollVar);

      // ☀️ 真最终 BOSS【原初星神 · 虚伪圣光】炽白圣光态：普通伤减免 50%，但吃【真实伤害】与【BREAK破防】额外 +80%！
      if (enemy.stance === 'radiant') {
        if (enemy.brokenTurns > 0) {
          normalDmg = Math.round(normalDmg * 1.4);
          trueDmg = Math.round(trueDmg * 1.8);
        } else {
          normalDmg = Math.round(normalDmg * 0.5);
          trueDmg = Math.round(trueDmg * 1.8);
        }
      }

      const finalDmg = Math.max(4, normalDmg + trueDmg);

      let dmgToHp = normalDmg;
      let trueToHp = trueDmg;
      // 🦇 血族眷族核心机制：普通伤害优先由存活的【血族眷族】吸收转移（真实伤害可穿透部分直接斩向本体！）
      if (enemy.traits && enemy.traits.vampire && !enemy.isThrall && dmgToHp > 0) {
        const thralls = aliveEnemies().filter((u) => u.isThrall);
        if (thralls.length > 0) {
          for (const th of thralls) {
            if (dmgToHp <= 0) break;
            const absorbed = Math.min(th.hp, dmgToHp);
            th.hp = Math.max(0, th.hp - absorbed);
            th.hitFlash = 0.26;
            dmgToHp -= absorbed;
            spawnBeam(enemy.x, enemy.y, th.x, th.y, '#ff0054', 5.5);
            spawnBurst(th.x, th.y, '#ff4d6d', 12, 'ring');
            spawnFloat(th.x, th.y - 44, `🩸代受 -${absorbed}`, '#ff4d6d', 21);
            addLog(`🦇 【血族眷族】挺身吸收了本该命中 ${enemy.name} 的 ${absorbed} 点伤害！`);
            if (th.hp <= 0) handleEnemyDeathCheck(th);
          }
          if (dmgToHp <= 0 && trueToHp <= 0) {
            state.stats.dmgDealt += finalDmg;
            if (finalDmg > state.stats.maxHit) state.stats.maxHit = finalDmg;
            spawnFloat(enemy.x, enemy.y - 38, '🩸眷族代伤!', '#ff758f', 18);
            const ls = Math.min(0.55, (opts.lifesteal || 0) + (ps.lifesteal || 0) + (computed.gearLifesteal || 0));
            if (ls > 0 && finalDmg > 0) healPlayer(Math.max(2, Math.round(finalDmg * ls)));
            return finalDmg;
          }
        }
      }

      if (enemy.shield > 0 && !opts.ignoreShield && !ps.ignoreShield && dmgToHp > 0) {
        const abs = Math.min(enemy.shield, dmgToHp);
        enemy.shield -= abs;
        dmgToHp -= abs;
      }

      // v27.3 暴雪级首领防一刀秒杀韧壁保护 & 50% 锁血保护
      // 💠 无妄骑士【真实伤害】霸权规则：无视韧壁限伤、无视 Boss 50% 锁血门、无视形态转换护壁，强制扣减真实生命！
      let totalHpHit = dmgToHp + trueToHp;
      let hitCapped = false;
      let phaseGated = false;
      let truePiercedLock = false;

      if (trueToHp > 0) {
        // v29.2 P1：无妄混伤改为总和统一封顶 1.5× hitCap（杜绝 1.0+1.5=2.5× 穿透）
        if (enemy.maxSingleHitPct > 0 && enemy.maxHp > 0) {
          const hitCap = Math.max(120, Math.round(enemy.maxHp * enemy.maxSingleHitPct));
          const combinedCap = Math.round(hitCap * 1.5);
          if (totalHpHit > combinedCap) {
            totalHpHit = combinedCap;
            hitCapped = true;
          }
        }
        if (enemy.isBoss && !enemy._phaseGateTriggered && enemy.maxHp > 0 && enemy.hp > enemy.maxHp * 0.5 && (enemy.hp - totalHpHit) < enemy.maxHp * 0.5) {
          enemy._phaseGateTriggered = true;
          truePiercedLock = true;
        }
      } else {
        if (enemy.maxSingleHitPct > 0 && enemy.maxHp > 0) {
          const hitCap = Math.max(120, Math.round(enemy.maxHp * enemy.maxSingleHitPct));
          if (totalHpHit > hitCap) {
            totalHpHit = hitCap;
            hitCapped = true;
          }
        }
        if (enemy.isBoss && !enemy._phaseGateTriggered && enemy.maxHp > 0 && enemy.hp > enemy.maxHp * 0.5 && (enemy.hp - totalHpHit) < enemy.maxHp * 0.5) {
          if (state.godslayerActive && !state.godslayerPierceUsed) {
            state.godslayerPierceUsed = true;
            enemy._phaseGateTriggered = true;
            spawnFloat(enemy.x, enemy.y - 98, '弑神赤髓 · 无视锁血!', '#e85a6a', 19);
            addLog(`【弑神赤髓露】强制无视 ${enemy.name} 的 50% 锁血护壁！`);
          } else {
            const halfHp = Math.ceil(enemy.maxHp * 0.5);
            totalHpHit = Math.max(1, enemy.hp - halfHp);
            enemy._phaseGateTriggered = true;
            phaseGated = true;
            if (!enemy.isFinal) {
              enemy.shield += Math.round(enemy.maxHp * 0.12);
            }
          }
        }
      }
      enemy.hp = Math.max(0, enemy.hp - totalHpHit);
      state.stats.dmgDealt += totalHpHit;
      if (totalHpHit > state.stats.maxHit) state.stats.maxHit = totalHpHit;
      enemy.hitFlash = 0.24;
      enemy.knockback = Math.min(44, (enemy.knockback || 0) + (isCrit ? 32 : 16));
      enemy.woundTimer = 0.36;
      enemy.woundColor = trueToHp > 0 ? '#00f5d4' : p.eyeColor || '#ffd166';
      setExpr(enemy, enemy.hp <= 0 ? 'dead' : 'hurt', 0.55);
      state.shake = Math.max(state.shake, isCrit ? 1.05 : 0.48);
      if (isCrit) state.hitstop = Math.max(state.hitstop, 0.06);

      if (truePiercedLock) {
        spawnFloat(enemy.x, enemy.y - 98, '💠无妄真伤·击穿锁血与形态!', '#00f5d4', 19);
        addLog(`💠 【无妄真伤霸权】无视 ${enemy.name} 的半血锁血与形态转换护壁，强制贯透造成 ${trueToHp} 点真实伤害！`);
      } else if (phaseGated) {
        spawnFloat(enemy.x, enemy.y - 98, '🔥半血锁血·进入二阶段!', '#ff4d6d', 18);
        addLog(`🔥 【首领转阶段】${enemy.name} 在 50% 血量触发锁血护壁，进入狂暴二阶段！`);
      } else if (hitCapped) {
        spawnFloat(enemy.x, enemy.y - 84, '🛡️首领韧壁限伤!', '#ffd166', 16);
      }
      const skinFloatCol = (p.skin && p.skinOverride !== false && p.skin.rank >= 5 && p.skin.palette && p.skin.palette.floatColor) || '#ffd166';
      if (trueToHp > 0) {
        const trueLabel = dmgToHp > 0 ? `${isCrit ? '💥' : ''}${totalHpHit} (真伤${Math.min(trueToHp, totalHpHit)})` : `💠真伤 ${totalHpHit}!`;
        spawnFloat(enemy.x, enemy.y - 34, trueLabel, '#00f5d4', isCrit ? 24 : 21);
      } else {
        spawnFloat(enemy.x, enemy.y - 34, isCrit ? `💥${totalHpHit}!` : `${totalHpHit}`, isCrit ? skinFloatCol : '#ffffff', isCrit ? 26 : 21);
      }

      // 第六章星庭圣盾反伤 / v26.1 棘甲精英词缀反伤（保底留 1 血，护盾优先抵挡）
      const reflectRatio = (enemy.traits && enemy.traits.sanctumThorns ? enemy.traits.sanctumThorns : 0) + (enemy.eliteAffix === 'thorns' ? 0.15 : 0);
      if (reflectRatio > 0 && totalHpHit > 0 && p.hp > 1) {
        let thDmg = Math.min(Math.round(p.maxHp * 0.1), Math.max(8, Math.round(totalHpHit * reflectRatio)));
        if (p.shield > 0) {
          const abs = Math.min(p.shield, thDmg);
          p.shield -= abs;
          thDmg -= abs;
        }
        if (thDmg > 0) {
          p.hp = Math.max(1, p.hp - thDmg);
          spawnFloat(p.x, p.y - 54, enemy.eliteAffix === 'thorns' ? `🌵棘甲反伤 -${thDmg}` : `☀️圣辉反震 -${thDmg}`, '#ffd166', 15);
        }
      }
      if (sinTriggered > 0) {
        spawnFloat(enemy.x, enemy.y - 68, `⚖️审判×${sinTriggered}层!`, '#ffd166', 20);
        spawnBurst(enemy.x, enemy.y, '#ffd166', 16, 'ring');
      }
      spawnBurst(enemy.x, enemy.y, isCrit ? '#ffd166' : p.eyeColor, isCrit ? 16 : 9, isCrit ? 'slash' : 'dot');

      // 👑 帝国教皇：命中自动为敌方铭刻【罪孽】印记（上限 5 层）
      if (enemy.hp > 0 && (p.classId === 'pope' || opts.applySin)) {
        const addSin = opts.applySin || 1;
        enemy.statuses.sin = Math.min(5, (enemy.statuses.sin || 0) + addSin);
      }

      const ls = Math.min(0.55, (opts.lifesteal || 0) + (ps.lifesteal || 0) + (computed.gearLifesteal || 0));
      if (ls > 0 && totalHpHit > 0) {
        healPlayer(Math.max(2, Math.round(totalHpHit * ls)));
      }

      if (enemy.isFinal && !state.finalPhase2 && enemy.hp > 0 && enemy.hp / enemy.maxHp <= 0.5) {
        state.finalPhase2 = true;
        enemy.shield += Math.round(enemy.maxHp * 0.18);
        Audio.bossRoar();
        state.shake = 1.5;
        spawnBurst(enemy.x, enemy.y, enemy.isTrueFinal ? '#ffd700' : '#ff0054', 32, 'ring');
        const dramaKey = enemy.isTrueFinal ? 'boss_false_dawn' : 'boss_final_emperor';
        const p2Line = (window.Hakimi.Story && window.Hakimi.Story.BOSS_DRAMA[dramaKey] && window.Hakimi.Story.BOSS_DRAMA[dramaKey].phase2) || '“来吧！终结我这三百年的噩梦！”';
        showBanner(enemy.isTrueFinal ? `☀️🌑 真神觉醒二阶段：${p2Line}` : `🔥 暗影皇二阶段：${p2Line}`, enemy.isTrueFinal ? '#ffd700' : '#ff4d6d', true, true);
        if (callbacks.onCutIn) {
          callbacks.onCutIn({
            kind: 'boss',
            img: 'assets/boss_final_emperor.webp',
            kicker: 'FINAL PHASE II · 终焉解放',
            title: '哈基米暗影皇 · 封印尽碎！',
            accent: '#ff0054',
          });
        }
        addLog(`🔥 【哈基米暗影皇 · 终焉二阶段】${p2Line}`);
        syncMusicIntensity();
      }

      if (enemy.hp <= 0) {
        // 💥 章节化学反制 #1：拍碎任意虫卵即可触发【碎卵酸爆】25%真伤溅射；暴击/控制破卵升级为 55% 真伤 + 破韧！
        const isEggKill = !!enemy.isEgg;
        const isCritEgg = isEggKill && (isCrit || opts.hasStun);
        handleEnemyDeathCheck(enemy, { usedOvercharge: !!opts.usedOvercharge });
        if (isEggKill) {
          const stackMult = 1 + ((enemy.eggStack || 1) - 1) * 0.25;
          const splash = Math.max(isCritEgg ? 24 : 12, Math.round(enemy.maxHp * (isCritEgg ? 0.55 : 0.28) * stackMult));
          const others = aliveEnemies().filter((u) => u !== enemy && u.hp > 0);
          if (others.length > 0) {
            spawnBurst(enemy.x, enemy.y, '#9ef01a', isCritEgg ? 26 : 16, 'ring');
            if (isCritEgg) {
              showBanner(`💥 剧烈碎卵酸爆！暴击/控制引爆酸囊，溅射全敌 ${splash} 真伤 + 破韧！`, '#ccff33', false, false);
              addLog(`💥 【剧烈碎卵酸爆】暴击/控制拍碎【${enemy.name}】，溅射其余敌人 ${splash} 真伤并削减 1 点韧性！`);
            } else {
              addLog(`💥 【碎卵酸爆】拍碎【${enemy.name}】溅射酸液，对周围敌人造成 ${splash} 点真伤！`);
            }
            others.forEach((other) => {
              other.hp = Math.max(0, other.hp - splash);
              other.hitFlash = 0.24;
              spawnBeam(enemy.x, enemy.y, other.x, other.y, '#9ef01a', isCritEgg ? 4.5 : 3);
              spawnFloat(other.x, other.y - 46, `💥酸爆 -${splash}`, '#ccff33', isCritEgg ? 20 : 17);
              if (other.hp <= 0) handleEnemyDeathCheck(other);
              else if (isCritEgg && other.brokenTurns <= 0 && other.maxStagger > 0) chipEnemyStagger(other, 1);
            });
          }
        }
      } else if (opts.poiseDmg && enemy.brokenTurns <= 0 && enemy.maxStagger > 0) {
        chipEnemyStagger(enemy, opts.poiseDmg);
      }

      return finalDmg;
    }

    // 削减敌人金色韧性条，归零立即触发 💥 BREAK 破防（打断当前技能 + 1回合眩晕 + 50%易伤！）
    function chipEnemyStagger(enemy, amount) {
      if (!enemy || enemy.hp <= 0 || enemy.brokenTurns > 0) return;
      // 敌人准备大招/蓄力/孵化/深渊技能时，命中可额外多削 1 点韧性，鼓励看准时机打断！
      const intentKind = enemy.nextIntent && enemy.nextIntent.kind;
      const bonus = (intentKind === 'ultimate' || intentKind === 'hatch' || intentKind === 'abyss' || intentKind === 'queen_decree') ? 1 : 0;
      enemy.stagger = Math.max(0, enemy.stagger - (amount + bonus));
      if (enemy.stagger <= 0) {
        state.stats.breaks++;
        enemy.brokenTurns = 1;
        enemy.statuses.stun = 1;
        enemy.statuses.stunType = 'break';
        Audio.breakShatter();
        state.hitstop = Math.max(state.hitstop, 0.088);
        state.shake = Math.max(state.shake, 1.35);
        state.screenDim = 0.72;
        spawnVFX('break_shatter', state.player.x, state.player.y, enemy.x, enemy.y, '#ffd166', 0.78);
        showBanner(`⚡ BREAK 破防！${enemy.name} 行动被打断 · 易伤 +50%！`, '#ffd166', true, false);
        spawnFloat(enemy.x, enemy.y - 76, '⚡ BREAK 破防!', '#ffd166', 26);
        addLog(`⚡ 【BREAK 破防】击碎 ${enemy.name} 韧性！成功打断其蓄力技能并陷入 1 回合 50% 易伤！`);
        gainSoul(2);
        syncMusicIntensity();
      }
    }

    function applyEnemyDebuffs(enemy, eff) {
      if (!enemy || enemy.hp <= 0) return;
      if (eff.debuff && eff.debuff.type === 'vuln') {
        enemy.statuses.vuln = Math.max(enemy.statuses.vuln, eff.debuff.turns);
        spawnFloat(enemy.x, enemy.y - 58, '💔破甲', '#ff758f', 15);
      }
      if (eff.dot) {
        const d = eff.dot;
        if (d.type === 'burn') {
          enemy.statuses.burn = Math.max(enemy.statuses.burn, d.turns);
          enemy.statuses.burnDmg = Math.max(enemy.statuses.burnDmg || 0, Math.round(state.player.atk * d.mult));
          spawnFloat(enemy.x, enemy.y - 58, '🔥灼烧', '#ff9e00', 15);
        } else if (d.type === 'bleed') {
          enemy.statuses.bleed = Math.max(enemy.statuses.bleed, d.turns);
          enemy.statuses.bleedDmg = Math.max(enemy.statuses.bleedDmg || 0, Math.round(state.player.atk * d.mult));
          spawnFloat(enemy.x, enemy.y - 58, '🩸流血', '#e63946', 15);
        }
      }
      if (eff.stunChance && Math.random() < eff.stunChance) {
        enemy.statuses.stun = 1;
        enemy.statuses.stunType = eff.stunType || 'stun';
        spawnFloat(enemy.x, enemy.y - 76, eff.stunType === 'freeze' ? '❄️冻结!' : '💫眩晕!', '#72efdd', 18);
      }
    }

    // ---- 玩家执行行动：'basic' | 'skill' (0..2) | 'gearSkill' (idx) | 'guard' ----
    async function executePlayerAction(actionType, skillIdx) {
      if (!state.running || state.phase !== 'player') return;
      const p = state.player;
      const ps = p.passive;

      if (actionType === 'guard') {
        if ((p.guardCd || 0) > 0) return;
      }
      if (actionType === 'skill') {
        if (!p.skills[skillIdx] || p.skills[skillIdx].level <= 0) return;
        if (isSkillLockedByErosion(skillIdx)) return;
        if (p.cooldowns[skillIdx] > 0) return;
      }
      if (actionType === 'gearSkill') {
        if (p.gearCooldowns[skillIdx] > 0) return;
      }

      state.phase = 'animating';
      state.critReducedThisTurn = false;
      p.guarding = false;
      const primaryTarget = ensureValidTarget();
      if (callbacks.onUpdate) callbacks.onUpdate(state);

      if (actionType === 'guard') {
        // 🛡️ 骑士铁壁架势（1回合冷却）：本回合减伤 55% + 获 14% 护盾 + 全技能冷却-1 + 受击触发弹反重斩削 2 韧性并 +2 战魂！
        p.guarding = true;
        p.guardCd = 2; // 本回合末 -1 后，下个玩家回合剩余 1 回合冷却
        const sh = Math.round(p.maxHp * 0.14);
        p.shield += sh;
        p.cooldowns = p.cooldowns.map((c) => Math.max(0, c - 1));
        p.gearCooldowns = p.gearCooldowns.map((c) => Math.max(0, c - 1));
        setExpr(p, 'cast', 0.8);
        Audio.shield();
        showBanner('🛡️ 骑士铁壁架势！减伤 55% · 准备精准弹反！', '#ffd166', false, false);
        spawnBurst(p.x, p.y, '#ffd166', 18, 'ring');
        spawnFloat(p.x, p.y - 54, `🛡️格挡架势 +${sh}盾 · CD-1`, '#ffd166', 19);
        addLog(`🛡️ 你摆出【骑士铁壁架势】（冷却1回合）：本回合减伤 55%、获 ${sh} 护盾、全冷却 -1，受击将触发弹反破韧！`);
        await wait(440);
        await executeEnemyTurn();
        return;
      }

      if (actionType === 'basic') {
        const b = p.basic;
        const useOC = !!p.overcharged;
        let abyssBonus = 0;
        if (useOC) {
          p.soul = 0;
          p.overcharged = false;
          state.screenDim = 0.85;
          if (state.erosionStacks >= 8) {
            abyssBonus = state.erosionStacks * 0.08;
            state.erosionStacks = Math.max(0, state.erosionStacks - 2);
            spawnBurst(p.x, p.y, '#c77dff', 26, 'ring');
            showBanner(`👁️ 深渊禁咒逆转！超载增伤 +${Math.round(abyssBonus * 100)}% · 侵蚀 -2！`, '#e0aaff', true, false);
            addLog(`👁️ 【深渊禁咒逆转】高侵蚀下引爆战魂超载：额外增伤 +${Math.round(abyssBonus * 100)}%，并强行净化 2 层深渊侵蚀！`);
          } else {
            showBanner(`🔥 战魂超载 · ${b.name} 觉醒斩！`, '#ff9e00', true, false);
          }
          if (callbacks.onCutIn) {
            callbacks.onCutIn({
              kind: 'hero',
              img: window.Hakimi.HERO_PORTRAITS && window.Hakimi.HERO_PORTRAITS[p.classId],
              kicker: abyssBonus > 0 ? 'ABYSS REVERSAL · 深渊禁咒逆转' : 'KNIGHT OVERCHARGE · 战魂超载',
              title: `${p.name} · ${b.name}！`,
              accent: abyssBonus > 0 ? '#c77dff' : '#ffd166',
            });
          }
          Audio.overchargeCast();
        }
        setExpr(p, 'attack', 0.75);
        // 平滑后蓄力 -> 前冲挥砍 -> 命中停留 -> 回位
        p.lungeTarget = -14;
        p.weaponSwingTarget = -0.55;
        await wait(160);
        p.lungeTarget = 88;
        p.weaponSwingTarget = 1.15;
        if (!useOC) Audio[b.sfx || 'slash']();
        spawnVFX(pickBasicVfx(p.classId), p.x, p.y, primaryTarget.x, primaryTarget.y, useOC ? '#ff9e00' : p.eyeColor, useOC ? 0.72 : 0.48);
        if (useOC) {
          spawnVFX('ult_shockwave', p.x, p.y, primaryTarget.x, primaryTarget.y, '#ff9e00', 0.75);
          punchImpactCamera(primaryTarget.x, primaryTarget.y, 1.15, 480);
        }
        await wait(240);
        if (useOC) {
          state.hitstop = Math.max(state.hitstop, 0.092);
          state.shake = Math.max(state.shake, 1.5);
        }
        const dmg = dealPlayerDamage(primaryTarget, {
          mult: b.mult * ((useOC ? 1.25 : 1) + abyssBonus),
          armorPen: (b.armorPen || 0) + (useOC ? 0.2 : 0),
          defToDmg: b.defToDmg || 0,
          bonusCrit: b.bonusCrit || 0,
          trueDmgPct: b.trueDmgPct || 0,
          applySin: b.applySin || 0,
          forceCrit: useOC,
          usedOvercharge: useOC,
          lifesteal: useOC ? 0.08 : 0,
          poiseDmg: useOC ? 3 : 1,
        });
        if (!useOC) gainSoul(1);
        if (b.dot && primaryTarget.hp > 0 && (!b.dotChance || Math.random() < b.dotChance)) {
          if (b.dot.type === 'poison') {
            primaryTarget.statuses.poison = Math.max(primaryTarget.statuses.poison || 0, b.dot.turns);
            primaryTarget.statuses.poisonDmg = Math.max(primaryTarget.statuses.poisonDmg || 0, Math.round(p.atk * b.dot.mult));
            spawnFloat(primaryTarget.x, primaryTarget.y - 54, '🧪中毒', '#9ef01a', 15);
          }
        }
        if (ps.basicBleed && primaryTarget.hp > 0) {
          primaryTarget.statuses.bleed = Math.max(primaryTarget.statuses.bleed, 2);
          primaryTarget.statuses.bleedDmg = Math.max(primaryTarget.statuses.bleedDmg || 0, Math.round(p.atk * 0.38));
        }
        if (ps.basicBurn && primaryTarget.hp > 0) {
          primaryTarget.statuses.burn = Math.max(primaryTarget.statuses.burn, 2);
          primaryTarget.statuses.burnDmg = Math.max(primaryTarget.statuses.burnDmg || 0, Math.round(p.atk * 0.38));
        }
        if (b.healPct) healPlayer(Math.round(p.maxHp * b.healPct));
        addLog(`${useOC ? '🔥【战魂超载】' : '⚔️ '}施放【${b.name}】，对 ${primaryTarget.name} 造成 ${dmg} 点伤害${useOC ? '（必爆·吸血）' : ''}。`);
        await wait(210);
        p.lungeTarget = 0;
        p.weaponSwingTarget = 0;

        if (b.triggerMinion && state.minions.length > 0 && aliveEnemies().length > 0) {
          await wait(180);
          const m = state.minions[0];
          const tEnemy = ensureValidTarget();
          m.lunge = 58;
          Audio.pierce();
          dealPlayerDamage(tEnemy, { mult: 0.55 * (1 + (ps.minionDmgBonus || 0)) });
          await wait(200);
          m.lunge = 0;
        }
      } else {
        const isGear = actionType === 'gearSkill';
        const isSuper = actionType === 'superSkill';
        let sk = isSuper ? p.superActiveSkills[skillIdx] : isGear ? p.gearActiveSkills[skillIdx] : p.skills[skillIdx];
        if (!sk) { state.phase = 'player'; return; }
        let eff = Object.assign({}, sk.effect || {});
        if (eff.echoLastSkill) {
          const prevIdx = state.lastSkillIdx !== null && p.skills[state.lastSkillIdx] ? state.lastSkillIdx : 0;
          const prevSk = p.skills[prevIdx];
          if (prevSk && prevSk.effect) {
            eff = Object.assign({}, prevSk.effect, { dmgMult: (prevSk.effect.dmgMult || 0) * 1.15 });
            sk = Object.assign({}, sk, { name: `回响·${prevSk.name}` });
          }
        }
        if (!isGear && !isSuper) state.lastSkillIdx = skillIdx;
        const useOC = !!p.overcharged;
        let abyssBonus = 0;
        if (useOC) {
          p.soul = 0;
          p.overcharged = false;
          if (state.erosionStacks >= 8) {
            abyssBonus = state.erosionStacks * 0.08;
            state.erosionStacks = Math.max(0, state.erosionStacks - 2);
            spawnBurst(p.x, p.y, '#c77dff', 26, 'ring');
            addLog(`👁️ 【深渊禁咒逆转】高侵蚀引爆超载技能：额外增伤 +${Math.round(abyssBonus * 100)}%，强行净化 2 层深渊侵蚀！`);
          }
        }
        const baseCd = Math.max(1, sk.cd - (ps.cdReduce || 0) - (mut && mut.cdReduce ? mut.cdReduce : 0));
        if (isSuper) p.superCooldowns[skillIdx] = baseCd;
        else if (isGear) p.gearCooldowns[skillIdx] = baseCd;
        else p.cooldowns[skillIdx] = baseCd + (skillIdx === 2 && mut && mut.ultCdIncrease ? mut.ultCdIncrease : 0);

        if (eff.reduceAllCd) {
          p.cooldowns = p.cooldowns.map((c) => Math.max(0, c - eff.reduceAllCd));
          p.gearCooldowns = p.gearCooldowns.map((c) => Math.max(0, c - eff.reduceAllCd));
        }
        if (eff.resetAllCd) {
          p.cooldowns = [0, 0, 0];
          p.gearCooldowns = p.gearCooldowns.map(() => 0);
        }
        if (eff.invulnTurns) {
          p.statuses.invuln = Math.max(p.statuses.invuln || 0, eff.invulnTurns);
          spawnFloat(p.x, p.y - 96, '无敌圣域!', '#ffe6a3', 19);
        }
        if (eff.grantExtraTurn) {
          state.extraTurns = (state.extraTurns || 0) + 1;
          spawnFloat(p.x, p.y - 108, '额外回合 +1!', '#63d2ff', 20);
        }
        if (eff.gainSoul) gainSoul(eff.gainSoul);
        if (eff.bonusGoldBattlePct) state.bonusGoldBattlePct = (state.bonusGoldBattlePct || 0) + eff.bonusGoldBattlePct;

        // 1. 史诗技能起手演出：战场微暗聚光 + 招式名横幅 + 蓄力光环（超载时全面升格为全屏爆发！）
        setExpr(p, eff.dmgMult ? 'attack' : 'cast', 1.15);
        state.screenDim = useOC ? 0.92 : (isGear && sk.isArtifact ? 0.95 : 0.65);
        p.castCharge = 1.0;
        p.lungeTarget = -18;
        p.weaponSwingTarget = -0.75;
        showBanner(
          abyssBonus > 0
            ? `👁️ 深渊逆转超载 · ${sk.name}（+${Math.round(abyssBonus * 100)}% · 侵蚀-2）！`
            : useOC ? `🔥 战魂超载 · ${sk.name} 觉醒爆发！` : `${sk.icon || '✨'} ${sk.name}！`,
          abyssBonus > 0 ? '#e0aaff' : useOC || (isGear && sk.isArtifact) ? '#ff9e00' : p.eyeColor,
          useOC || (isGear && sk.isArtifact),
          false
        );
        if (useOC) {
          if (callbacks.onCutIn) {
            callbacks.onCutIn({
              kind: 'hero',
              img: window.Hakimi.HERO_PORTRAITS && window.Hakimi.HERO_PORTRAITS[p.classId],
              kicker: abyssBonus > 0 ? 'ABYSS REVERSAL · 深渊禁咒逆转' : 'KNIGHT OVERCHARGE · 战魂超载',
              title: `${p.name} · ${sk.name}！`,
              accent: abyssBonus > 0 ? '#c77dff' : '#ffd166',
            });
          }
          Audio.overchargeCast();
        }
        else Audio[eff.sfx || 'magic']();
        if ((!isGear && skillIdx === 2) || useOC) {
          const ultLine = window.Hakimi.Story && window.Hakimi.Story.pickClassBanter
            ? window.Hakimi.Story.pickClassBanter(p.classId, chapter.key, 'ult')
            : '';
          if (ultLine) {
            spawnFloat(p.x + 10, p.y - 92, ultLine, '#ffd166', 15);
            addLog(`💬 【${p.name}】${ultLine}`);
          }
        }
        await wait(340);
        p.castCharge = 0;

        const ocSupportMult = useOC ? 1.5 : 1;
        if (!isGear && (p.classId === 'heavy' || ps.skillShieldPct > 0)) {
          const shPct = (p.classId === 'heavy' ? 0.12 : 0) + (ps.skillShieldPct || 0);
          if (shPct > 0) {
            const g = Math.round(p.maxHp * shPct * ocSupportMult);
            p.shield += g;
            spawnFloat(p.x, p.y - 60, `护盾 +${g}`, '#72efdd', 17);
          }
        }

        if (eff.selfShieldPct) {
          const sh = Math.round(p.maxHp * eff.selfShieldPct * ocSupportMult);
          p.shield += sh;
          spawnFloat(p.x, p.y - 52, `🛡️护盾 +${sh}`, '#72efdd', 21);
          spawnBurst(p.x, p.y, '#72efdd', 18, 'ring');
        }
        if (eff.healPct) healPlayer(Math.round(p.maxHp * eff.healPct * ocSupportMult));
        if (eff.cleanse) {
          p.statuses.vuln = 0;
          p.statuses.burn = 0;
          p.statuses.bleed = 0;
          p.statuses.poison = 0;
          p.statuses.curse = 0;
          p.statuses.sleep = 0;
          p.statuses.grievous = 0;
          if (state.erosionStacks > 0) {
            state.erosionStacks = Math.max(0, state.erosionStacks - 1);
            spawnFloat(p.x, p.y - 96, '✨净化异常 · 深渊侵蚀 -1层!', '#fff3b0', 17);
            addLog(`✨ 【圣光净化】驱散全部异常，并顺势压制 1 层深渊侵蚀（当前 ${state.erosionStacks}/15 层）！`);
          } else {
            spawnFloat(p.x, p.y - 78, '✨净化全部异常(含沉睡/重伤)!', '#fff3b0', 17);
          }
        }
        if (p.classId === 'shield' && (eff.selfShieldPct || 0) >= 0.35 && state.erosionStacks > 0) {
          state.erosionStacks = Math.max(0, state.erosionStacks - 1);
          spawnFloat(p.x, p.y - 96, '🛡️铁壁压制深渊 -1层!', '#72efdd', 16);
          addLog(`🛡️ 【钢铁壁垒】重盾稳固心神，压制 1 层深渊侵蚀（当前 ${state.erosionStacks}/15 层）！`);
        }
        if (eff.buff) {
          p.statuses[eff.buff.type] = Math.max(p.statuses[eff.buff.type] || 0, eff.buff.turns + (useOC ? 1 : 0));
          spawnFloat(p.x, p.y - 72, eff.buff.type === 'thorns' ? '🌵荆棘反伤!' : eff.buff.type === 'fury' ? '🔥狂暴!' : '💨身轻如燕!', '#95d5b2', 18);
        }
        if (eff.summon) {
          const got = spawnMinions(eff.summon + (useOC ? 1 : 0));
          spawnVFX('war_horn', p.x, p.y, primaryTarget.x, primaryTarget.y, '#ffd166', 0.65);
          addLog(`🚩 施放【${sk.name}】，召唤了 ${got} 名铁盔侍从（当前 ${state.minions.length} 名）！`);
        }
        if (eff.reduceOtherCd && !isGear) {
          p.cooldowns = p.cooldowns.map((c, i) => (i === skillIdx ? c : Math.max(0, c - eff.reduceOtherCd)));
        }
        if (eff.aoeDefPulse) {
          spawnVFX('shield_slam', p.x, p.y, primaryTarget.x, primaryTarget.y, '#72efdd', 0.65);
          for (const e of aliveEnemies()) dealPlayerDamage(e, { mult: 0.2 * (useOC ? 1.65 : 1), defToDmg: eff.aoeDefPulse, forceCrit: useOC, poiseDmg: useOC ? 2 : 0 });
        }

        if (eff.dmgMult) {
          // 2. 冲锋释放专属全屏级 2D 技能特效（3 号终极大招 / 超载 / 神器附带动态推进镜头 + 震撼冲击波 + 重顿帧！）
          const isUlt = (!isGear && skillIdx === 2) || useOC || (isGear && sk.isArtifact);
          const vfxType = pickSkillVfx(sk, p.classId, isGear);
          const vfxTx = eff.aoe ? 640 : primaryTarget.x;
          const vfxTy = eff.aoe ? 250 : primaryTarget.y;
          p.lungeTarget = eff.aoe ? 68 : 112;
          p.weaponSwingTarget = 1.38;
          spawnVFX(vfxType, p.x, p.y, vfxTx, vfxTy, useOC || (isGear && sk.isArtifact) ? '#ff9e00' : p.eyeColor, isUlt ? 0.96 : 0.78);
          if (isUlt) {
            spawnVFX('ult_shockwave', p.x, p.y, vfxTx, vfxTy, useOC ? '#ff9e00' : p.eyeColor, 0.86);
            punchImpactCamera(vfxTx, vfxTy, useOC ? 1.18 : 1.13, 560);
          }
          if (useOC) spawnVFX('artifact_ult', p.x, p.y, vfxTx, vfxTy, '#ff9e00', 0.85);
          await wait(300);
          if (isUlt) {
            state.hitstop = Math.max(state.hitstop, useOC ? 0.098 : 0.072);
            state.shake = Math.max(state.shake, useOC ? 1.75 : 1.25);
          }

          const targets = eff.aoe ? aliveEnemies() : [primaryTarget];
          const hits = eff.hits || 1;
          let totalDmg = 0;

          const alcMatTypes = eff.alchemyScale
            ? Object.values((runState && runState.alchemyMats) || {}).filter((v) => v > 0).length
            : 0;
          for (let h = 0; h < hits; h++) {
            const perHit = ((eff.dmgMult + (eff.minionScaleAll ? state.minions.length * eff.minionScaleAll : 0) + (alcMatTypes * (eff.alchemyScale || 0))) / hits) * ((useOC ? 1.28 : 1) + abyssBonus);
            for (const tEnemy of targets) {
              if (tEnemy.hp <= 0) continue;
              let extra = 0;
              if (eff.detonateBurn && tEnemy.statuses.burn > 0 && h === 0) {
                extra = eff.detonateBurn;
                spawnVFX('fire_blast', p.x, p.y, tEnemy.x, tEnemy.y, '#ff5400', 0.65);
                spawnFloat(tEnemy.x, tEnemy.y - 78, '🔥烈焰引爆!', '#ff9e00', 22);
              }
              totalDmg += dealPlayerDamage(tEnemy, {
                mult: perHit + extra,
                armorPen: (eff.armorPen || 0) + (useOC ? 0.15 : 0),
                ignoreShield: !!eff.ignoreShield,
                forceCrit: !!eff.forceCrit || useOC,
                bonusCrit: eff.bonusCrit || 0,
                trueDmgPct: eff.trueDmgPct || 0,
                superTrue: !!eff.superTrue,
                judgement: !!eff.judgement,
                sinBonusPerStack: eff.sinBonusPerStack || 0.26,
                consumeSin: !!eff.consumeSin && h === hits - 1,
                applySin: h === hits - 1 ? (eff.applySin || 0) : 0,
                usedOvercharge: useOC,
                hasStun: !!eff.stunChance,
                executePct: eff.executePct || 0,
                executeBonus: eff.executeBonus || 0,
                lifesteal: (eff.lifesteal || 0) + (useOC ? 0.12 : 0),
                shieldToDmg: h === 0 ? eff.shieldToDmg || 0 : 0,
                defToDmg: h === 0 ? eff.defToDmg || 0 : 0,
                poiseDmg: h === hits - 1 ? (isGear && sk.isArtifact ? 4 : eff.stunChance ? 3 : 2) + (useOC ? 2 : 0) : 0,
              });
              if (h === hits - 1) applyEnemyDebuffs(tEnemy, eff);
            }
            if (hits > 1 && h < hits - 1) {
              Audio[eff.sfx || 'pierce']();
              await wait(165);
            }
          }
          await wait(290);
          p.lungeTarget = 0;
          p.weaponSwingTarget = 0;
          addLog(`${useOC ? '🔥【战魂超载】' : '✨ '}施放【${sk.name}】，总计造成 ${totalDmg} 点伤害${useOC ? '（1.28倍必爆·+2破韧·12%吸血）' : ''}！`);

          if (eff.volleyMult && state.minions.length > 0 && aliveEnemies().length > 0) {
            for (const m of state.minions) {
              const tEnemy = ensureValidTarget();
              if (!tEnemy || tEnemy.hp <= 0) break;
              await wait(140);
              m.lunge = 65;
              Audio.pierce();
              dealPlayerDamage(tEnemy, { mult: eff.volleyMult * (1 + (ps.minionDmgBonus || 0)), forceCrit: !!eff.forceCrit });
              await wait(150);
              m.lunge = 0;
            }
          }
        } else {
          await wait(360);
          p.lungeTarget = 0;
          p.weaponSwingTarget = 0;
        }

        if (!useOC) {
          gainSoul(1);
        }

        if (ps.cdResetChance && Math.random() < ps.cdResetChance) {
          p.cooldowns = p.cooldowns.map((c) => Math.max(0, c - 1));
          spawnFloat(p.x, p.y - 88, '⚡瞬发祝福 CD-1', '#ffd166', 16);
        }
      }

      p.statuses.fury = 0;

      // 指挥官回合末侍从自动追击
      if (p.classId === 'commander' && state.minions.length > 0 && aliveEnemies().length > 0) {
        await wait(220);
        for (const m of state.minions) {
          const tEnemy = ensureValidTarget();
          if (!tEnemy || tEnemy.hp <= 0) break;
          m.lunge = 48;
          Audio.slash();
          dealPlayerDamage(tEnemy, { mult: 0.44 * (1 + (ps.minionDmgBonus || 0)) });
          await wait(160);
          m.lunge = 0;
        }
      }

      const regenPct = ((p.classId === 'paladin' ? 0.08 : p.classId === 'priest' ? 0.06 : 0) + (ps.turnRegenPct || 0)) * 0.7;
      if (regenPct > 0 && p.hp > 0 && aliveEnemies().length > 0) healPlayer(Math.round(p.maxHp * regenPct));
      if (ps.turnAoeBurn && aliveEnemies().length > 0) {
        for (const e of aliveEnemies()) {
          e.statuses.burn = Math.max(e.statuses.burn, 2);
          e.statuses.burnDmg = Math.max(e.statuses.burnDmg || 0, Math.round(p.atk * 0.45));
        }
      }
      if (ps.autoSummon && p.classId === 'commander') spawnMinions(1);

      // 虚空追击 & 原初双生回响
      if (ps.superChasePct && Math.random() < ps.superChasePct && aliveEnemies().length > 0 && p.hp > 0) {
        const ct = ensureValidTarget();
        if (ct && ct.hp > 0) {
          await wait(140);
          const cd = dealPlayerDamage(ct, { mult: 0.85, armorPen: 0.4 });
          spawnFloat(ct.x, ct.y - 72, `虚空追击 ${cd}!`, '#b692f6', 18);
        }
      }
      if (actionType === 'skill' && ps.superEchoChance && Math.random() < ps.superEchoChance && aliveEnemies().length > 0 && p.hp > 0) {
        const et = ensureValidTarget();
        if (et && et.hp > 0) {
          await wait(160);
          const ed = dealPlayerDamage(et, { mult: 1.15, armorPen: 0.5 });
          spawnFloat(et.x, et.y - 82, `双生回响 ${ed}!`, '#ff9e5c', 18);
        }
      }

      if (checkVictory()) return;
      // 额外回合（来自「时间凝固琥珀」或「时停陨星战靴/虚空跨步胫甲」）
      if ((state.extraTurns || 0) > 0) {
        state.extraTurns--;
        state.turn++;
        p.guarding = false;
        p.cooldowns = p.cooldowns.map((c) => Math.max(0, c - 1));
        p.gearCooldowns = p.gearCooldowns.map((c) => Math.max(0, c - 1));
        p.superCooldowns = (p.superCooldowns || []).map((c) => Math.max(0, c - 1));
        state.superCritShockUsed = false;
        state.superCritSoulUsed = false;
        state.phase = 'player';
        showBanner('时停额外回合 · 再次出手！', '#63d2ff', false, false);
        addLog('【时间凝固 / 先手双动】跳过敌方回合，立即再次行动！');
        if (callbacks.onUpdate) callbacks.onUpdate(state);
        return;
      }
      await wait(360);
      await executeEnemyTurn();
    }

    // v26.13 恢复深渊 15 层穿透护盾与复活强制必死（硬核倒计时！可通过超载/精准弹反/圣光净化压制层数）
    function triggerErosionBurst() {
      const p = state.player;
      state.erosionStacks = 15;
      p.shield = 0;
      p.hp = 0;
      syncMusicIntensity();
      state.shake = 2.0;
      setExpr(p, 'dead', 1.2);
      spawnBurst(p.x, p.y, '#ff0054', 28, 'ring');
      spawnFloat(p.x, p.y - 54, '☠️15层深渊吞噬 · 穿透复活必死!', '#ff0054', 22);
      addLog('☠️ 深渊侵蚀达到 15/15 层！【深渊彻底吞噬】穿透护盾与一切复活效果，骑士当场陨落！（提示：精准弹反或 5 战魂【V 超载】可净化 -2 层侵蚀）');
      return true;
    }

    // ---- 触发深渊侵蚀（v26.1 封顶修复：按玩家最大生命严格封顶，8层约扣20%血，告别无解暴毙！） ----
    function triggerAbyssErosion(enemy) {
      const p = state.player;
      state.lastAttacker = enemy;
      const rawHealPct = enemy.traits.abyssHealPct || 0.08;
      const healPct = enemy.isBoss ? Math.min(rawHealPct, 0.05) : rawHealPct;
      const healVal = Math.max(10, Math.round(enemy.maxHp * healPct));
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + healVal);

      const addStacks = Math.min(enemy.traits.abyssStacks || 1, Math.max(0, 2 - (state._erosionGainedThisTurn || 0)));
      state._erosionGainedThisTurn = (state._erosionGainedThisTurn || 0) + addStacks;
      state.erosionStacks = Math.min(15, state.erosionStacks + addStacks);
      syncMusicIntensity();

      // 侵蚀伤害按比例递增，但严格以玩家自身最大生命百分比封顶（1层~9%，8层~20%，12层~26%！）
      const ratio = enemy.traits.abyssRatio || 0.44;
      const resist = p.passive.abyssResist || 0;
      const uncapped = Math.round(healVal * ratio * (1 + state.erosionStacks * 0.22));
      const playerCap = Math.round(p.maxHp * (0.08 + state.erosionStacks * 0.015));
      const erosionDmg = Math.max(6, Math.round(Math.min(uncapped, playerCap) * (1 - resist)));

      Audio.abyss();
      spawnBeam(enemy.x, enemy.y, p.x, p.y, '#c77dff', 5);
      spawnBurst(p.x, p.y, '#9d4edd', 14, 'ring');
      spawnFloat(enemy.x, enemy.y - 44, `👁️回血 +${healVal}`, '#c77dff', 17);

      // 达到 15 层：穿透护盾与一切复活效果强制必死！
      if (state.erosionStacks >= 15) {
        return triggerErosionBurst();
      }

      let rem = erosionDmg;
      if (p.shield > 0) {
        const abs = Math.min(p.shield, rem);
        p.shield -= abs;
        rem -= abs;
      }
      p.hp = Math.max(0, p.hp - rem);
      p.hitFlash = 0.24;
      setExpr(p, 'hurt', 0.5);
      spawnFloat(p.x, p.y - 40, `👁️侵蚀 -${erosionDmg} (${state.erosionStacks}/15)`, '#e0aaff', 19);

      const lockMsg =
        state.erosionStacks === 4 ? '【技能1已被深渊锁死！】' :
        state.erosionStacks === 8 ? '【技能2已被深渊锁死！】' :
        state.erosionStacks === 12 ? '【技能3已被深渊锁死！警告：15层将穿透复活必死！】' : '';
      addLog(`👁️ ${enemy.name} 吸取深渊回复 ${healVal} 血，造成 ${erosionDmg} 点侵蚀伤（侵蚀 ${state.erosionStacks}/15）${lockMsg}`);
      return false;
    }

    // ---- 敌方回合 ----
    async function executeEnemyTurn() {
      state.phase = 'enemy';
      const p = state.player;
      const ps = p.passive;

      // 1. 敌方持续灼烧/流血结算
      for (const e of aliveEnemies()) {
        if (e.statuses.burn > 0) {
          const bd = e.statuses.burnDmg || Math.round(p.atk * 0.4);
          e.hp = Math.max(0, e.hp - bd);
          e.statuses.burn--;
          spawnFloat(e.x, e.y - 38, `🔥-${bd}`, '#ff9e00', 18);
          spawnBurst(e.x, e.y, '#ff9e00', 7);
          if (e.hp <= 0) handleEnemyDeathCheck(e);
          await wait(130);
        }
        if (e.hp > 0 && e.statuses.bleed > 0) {
          const bld = e.statuses.bleedDmg || Math.round(p.atk * 0.4);
          e.hp = Math.max(0, e.hp - bld);
          e.statuses.bleed--;
          spawnFloat(e.x, e.y - 46, `🩸-${bld}`, '#e63946', 18);
          spawnBurst(e.x, e.y, '#e63946', 7);
          if (e.hp <= 0) handleEnemyDeathCheck(e);
          await wait(130);
        }
        if (e.hp > 0 && e.statuses.poison > 0) {
          const pd = e.statuses.poisonDmg || Math.round(p.atk * 0.45);
          e.hp = Math.max(0, e.hp - pd);
          e.statuses.poison--;
          spawnFloat(e.x, e.y - 52, `☠️-${pd}`, '#9ef01a', 18);
          spawnBurst(e.x, e.y, '#9ef01a', 7);
          if (e.hp <= 0) handleEnemyDeathCheck(e);
          await wait(130);
        }
      }

      if (checkVictory()) return;

      // 2. 先结算已到期的虫卵孵化（存在 1 回合后破壳孵出普通幼虫 / 高级幼虫！刚孵出的幼虫下回合再行动与产卵）
      const eggsNow = aliveEnemies().filter((u) => u.isEgg);
      for (const egg of eggsNow) {
        if (egg.hp <= 0) continue;
        egg.hatchTurns = (egg.hatchTurns || 1) - 1;
        if (egg.hatchTurns <= 0) {
          hatchSwarmEgg(egg);
          await wait(240);
        } else {
          rollIntent(egg);
        }
      }

      // 2.2 战场机关【诅咒图腾】每回合强化存活敌军（逼迫玩家优先切目标敲碎！）
      const totems = aliveEnemies().filter((u) => u.isProp && u.propKind === 'totem');
      for (const tm of totems) {
        const foes = aliveCombatEnemies();
        if (foes.length > 0) {
          Audio.magic();
          spawnBurst(tm.x, tm.y, '#c77dff', 14, 'ring');
          foes.forEach((f) => {
            const hl = Math.max(8, Math.round(f.maxHp * 0.08));
            f.hp = Math.min(f.maxHp, f.hp + hl);
            f.atk = Math.round(f.atk * 1.08);
            spawnBeam(tm.x, tm.y, f.x, f.y, '#c77dff', 3.5);
            spawnFloat(f.x, f.y - 54, `🔮图腾+${hl}血/攻+8%`, '#e0aaff', 15);
          });
          addLog('🔮 【诅咒祭坛图腾】脉动！全敌回复 8% 生命且攻击 +8%（优先敲碎图腾！）');
          await wait(240);
        }
      }

      // 2.5 每个存活非虫卵非机关敌人按意图行动（快照防止刚孵化的小虫本回合立刻出手）
      const actors = aliveEnemies().filter((u) => !u.isEgg && !u.isProp && u.turnsAlive !== undefined);
      // 剔除本回合刚由虫卵破壳的新幼虫（让它们先在场上亮相，下一回合再进攻与产卵！）
      const actingUnits = actors.filter((u) => !(u._justHatched));
      actors.forEach((u) => { u._justHatched = false; });
      let abyssPassiveCountThisTurn = 0;
      state._erosionGainedThisTurn = 0;

      for (const e of actingUnits) {
        if (e.hp <= 0) continue;
        e.turnsAlive++;

        if (e.statuses.stun > 0) {
          e.statuses.stun--;
          const wasBreak = e.brokenTurns > 0;
          if (wasBreak) {
            e.brokenTurns--;
            if (e.brokenTurns <= 0) e.stagger = e.maxStagger; // 破防结束恢复满韧性
          }
          spawnFloat(e.x, e.y - 44, wasBreak ? '⚡破防硬直跳过!' : e.statuses.stunType === 'freeze' ? '❄️被冻结!' : '💫眩晕跳过!', '#ffd166', 19);
          addLog(wasBreak ? `⚡ ${e.name} 处于【BREAK 破防】硬直，行动被彻底打断！` : `💫 ${e.name} 被控制跳过回合！`);
          rollIntent(e);
          await wait(280);
          continue;
        }

        const intent = e.nextIntent;
        const sk = intent.skill || null;
        setExpr(e, 'attack', 0.65);

        if (intent.kind === 'queen_decree') {
          // 虫皇狂潮号令：全军攻击提升 + 发动攻击（虫卵在回合末由 Boss 每回合产 3 枚 BOSS 卵规则统一产出！）
          showBanner(`👑 ${e.name} · ${sk.name}！`, sk.color, false, true);
          spawnVFX('war_horn', e.x, e.y, p.x, p.y, '#ccff33', 0.72);
          Audio.horn();
          await wait(320);
          aliveEnemies().filter((al) => !al.isEgg).forEach((al) => {
            al.atk = Math.round(al.atk * 1.12);
            spawnFloat(al.x, al.y - 48, '⚔️虫群狂暴+12%', '#ccff33', 16);
          });
          addLog(`👑 ${e.name} 施放【${sk.name}】：令全体虫群攻击 +12% 并发动猛攻！`);
          await wait(240);
          await performEnemyAttack(e, intent.val, 'attack', sk);
          if (p.hp <= 0) { triggerDefeat(); return; }
        } else if (intent.kind === 'hatch') {
          // 虫巢产卵强化意图：本回合专注产卵（不直接生幼虫！回合末统一产卵并额外再产 1 枚虫卵或发动轻攻）
          showBanner(`🥚 ${e.name} · 虫巢蓄卵！`, '#9ef01a', false, true);
          e.castCharge = 1;
          await wait(260);
          e.castCharge = 0;
          await performEnemyAttack(e, Math.round(e.atk * 0.85), 'attack', sk);
          if (p.hp <= 0) { triggerDefeat(); return; }
        } else if (intent.kind === 'abyss') {
          showBanner(`👁️ ${e.name} · ${sk ? sk.name : '深渊侵蚀'}！`, '#c77dff', false, true);
          spawnVFX('abyss_curse', e.x, e.y, p.x, p.y, '#c77dff', 0.72);
          await wait(300);
          const abyssKill = triggerAbyssErosion(e);
          if (abyssKill) {
            triggerDefeat();
            return;
          }
          if (p.hp <= 0 && !tryRevivePlayer()) {
            triggerDefeat();
            return;
          }
        } else if (intent.kind === 'shield') {
          if (sk) showBanner(`${sk.icon} ${e.name} · ${sk.name}！`, sk.color, false, true);
          e.shield += intent.val;
          Audio.shield();
          spawnVFX(sk && sk.vfx ? sk.vfx : 'shield_slam', e.x, e.y, e.x, e.y, (sk && sk.color) || '#72efdd', 0.58);
          spawnFloat(e.x, e.y - 45, `🛡️+${intent.val}`, '#72efdd', 20);
          if (sk && sk.healAllPct) {
            aliveEnemies().forEach((al) => {
              const hl = Math.round(al.maxHp * sk.healAllPct);
              al.hp = Math.min(al.maxHp, al.hp + hl);
              spawnFloat(al.x, al.y - 68, `💚+${hl}`, '#52b788', 16);
            });
          }
          if (sk && sk.extraErosion) {
            state.erosionStacks = Math.min(15, state.erosionStacks + sk.extraErosion);
            spawnFloat(p.x, p.y - 54, `👁️侵蚀+${sk.extraErosion} (${state.erosionStacks}/15)`, '#e0aaff', 18);
            if (state.erosionStacks >= 15 && triggerErosionBurst()) { triggerDefeat(); return; }
          }
          addLog(`🛡️ ${e.name} 施放【${sk ? sk.name : '护盾'}】，获得 ${intent.val} 护盾！`);
        } else if (intent.kind === 'heal') {
          const actual = Math.min(e.maxHp - e.hp, intent.val);
          e.hp += actual;
          Audio.heal();
          spawnFloat(e.x, e.y - 45, `💚+${actual}`, '#52b788', 19);
          addLog(`💚 ${e.name} 施展治愈回复 ${actual} 生命。`);
        } else {
          await performEnemyAttack(e, intent.val, intent.kind, sk);
          if (p.hp <= 0) {
            triggerDefeat();
            return;
          }
        }

        // 第三章/第五章深渊被动：深渊怪每回合回血并叠加侵蚀（同回合多怪上限最多触发 2 次被动侵蚀，杜绝第5章3怪同回合4层必死墙！）
        if (e.hp > 0 && e.traits && e.traits.abyss && intent.kind !== 'abyss' && abyssPassiveCountThisTurn < 2) {
          abyssPassiveCountThisTurn++;
          await wait(160);
          const abyssKill = triggerAbyssErosion(e);
          if (abyssKill) {
            triggerDefeat();
            return;
          }
          if (p.hp <= 0 && !tryRevivePlayer()) {
            triggerDefeat();
            return;
          }
        }

        // 🥚 第一章/第五章虫族核心生态（v29.0 方案 A）：默认每回合产卵（单场前 12 颗全额给金，超出仅触发酸爆）
        const eggPeriod = (e.traits && e.traits.eggEvery) || 1;
        if (e.hp > 0 && !e.isEgg && e.traits && e.traits.swarm && e.traits.eggPerTurn && e.turnsAlive % eggPeriod === 0) {
          await wait(150);
          laySwarmEggs(e, e.traits.eggPerTurn, e.traits.eggId || 'swarm_egg');
        }

        // 🦇 第四章/第五章血族核心生态：每 2 个回合召唤 1 名永驻【血族眷族】代受伤害并狂叠吸血！
        if (e.hp > 0 && !e.isThrall && e.traits && e.traits.vampire && e.turnsAlive % (e.traits.summonThrallEvery || 2) === 0) {
          await wait(180);
          summonVampThrall(e);
        }

        if (e.statuses.vuln > 0) e.statuses.vuln--;
        // ☀️🌑 真最终 BOSS【原初星神 · 虚伪圣光】每 2 回合在「炽白圣光态」与「漆黑日蚀态」间轮转！
        if (e.hp > 0 && e.traits && e.traits.dualStance) {
          e.stanceTurns = (e.stanceTurns || 0) + 1;
          if (e.stanceTurns % 2 === 0) {
            e.stance = e.stance === 'radiant' ? 'eclipse' : 'radiant';
            const isRad = e.stance === 'radiant';
            spawnBurst(e.x, e.y, isRad ? '#ffd700' : '#7209b7', 26, 'ring');
            spawnFloat(e.x, e.y - 72, isRad ? '☀️ 切换·炽白圣光态!' : '🌑 切换·漆黑日蚀态!', isRad ? '#ffd700' : '#e0aaff', 22);
            showBanner(
              isRad
                ? '☀️ 【原初星神】切入「炽白圣光态」：普伤减免50%，吃【真伤/破防】翻倍！'
                : '🌑 【原初星神】切入「漆黑日蚀态」：攻击+35%！开【G 铁壁弹反】可破神眩晕！',
              isRad ? '#ffd700' : '#c77dff',
              true,
              true
            );
            addLog(isRad ? '☀️ 原初星神切入【炽白圣光态】（普通伤-50%，真实伤害/破防+80%）！' : '🌑 原初星神切入【漆黑日蚀态】（攻击+35%，用 G 弹反可重创破神并眩晕）！');
          }
        }
        rollIntent(e);
        if (callbacks.onUpdate) callbacks.onUpdate(state);
        if (checkVictory()) return;
        await wait(e.isBoss ? 220 : 165);
      }

      // 3. 玩家持续异常伤害结算（毒/烧/流血）
      if (p.statuses.poison > 0) {
        const pd = Math.max(5, Math.round(p.maxHp * 0.06));
        p.hp = Math.max(1, p.hp - pd);
        p.statuses.poison--;
        spawnFloat(p.x, p.y - 48, `🧪-${pd}`, '#c77dff', 17);
      }
      if (p.statuses.burn > 0) {
        const bd = Math.max(5, Math.round(p.maxHp * 0.06));
        p.hp = Math.max(1, p.hp - bd);
        p.statuses.burn--;
        spawnFloat(p.x, p.y - 48, `🔥-${bd}`, '#ff9e00', 17);
      }
      if (p.statuses.bleed > 0) {
        const bld = Math.max(5, Math.round(p.maxHp * 0.06));
        p.hp = Math.max(1, p.hp - bld);
        p.statuses.bleed--;
        spawnFloat(p.x, p.y - 48, `🩸-${bld}`, '#e63946', 17);
      }

      if (p.statuses.vuln > 0) p.statuses.vuln--;
      if (p.statuses.curse > 0) p.statuses.curse--;
      if (p.statuses.grievous > 0) p.statuses.grievous--;
      if (p.statuses.thorns > 0) p.statuses.thorns--;
      if (p.statuses.evade > 0) p.statuses.evade--;
      if (p.statuses.invuln > 0) p.statuses.invuln--;
      p.cooldowns = p.cooldowns.map((c) => Math.max(0, c - 1));
      p.gearCooldowns = p.gearCooldowns.map((c) => Math.max(0, c - 1));
      p.superCooldowns = (p.superCooldowns || []).map((c) => Math.max(0, c - 1));
      p.guardCd = Math.max(0, (p.guardCd || 0) - 1);
      state.noExecuteHitUsed = false;
      state.superCritShockUsed = false;
      state.superCritSoulUsed = false;

      const turnSh = ((p.classId === 'shield' ? 0.14 : 0) + (ps.turnShieldPct || 0)) * 0.7;
      if (turnSh > 0) {
        const g = Math.round(p.maxHp * turnSh);
        p.shield += g;
        spawnFloat(p.x, p.y - 54, `🛡️+${g}`, '#72efdd', 16);
      }
      // v26.0 日蚀异变【铁壁圣盾】：敌方每 2 回合自动获 18% 护盾
      if (mut && mut.enemyPeriodicShieldPct && state.turn % 2 === 0) {
        aliveEnemies().forEach((e) => {
          if (!e.isEgg) {
            const sh = Math.round(e.maxHp * mut.enemyPeriodicShieldPct);
            e.shield += sh;
            spawnFloat(e.x, e.y - 58, `🛡️日蚀护盾+${sh}`, '#72efdd', 15);
          }
        });
      }
      // v26.0 日蚀异变【腐毒大地】：我方每回合受 4% 最大生命毒伤（护盾优先吸收）
      if (mut && mut.playerTurnDotPct && p.hp > 1) {
        let dot = Math.max(6, Math.round(p.maxHp * mut.playerTurnDotPct));
        if (p.shield > 0) {
          const abs = Math.min(p.shield, dot);
          p.shield -= abs;
          dot -= abs;
        }
        if (dot > 0) {
          p.hp = Math.max(1, p.hp - dot);
          spawnFloat(p.x, p.y - 62, `☠️腐毒大地 -${dot}`, '#9ef01a', 15);
        }
      }
      // v26.0 日蚀异变【魔力枯竭】：每回合开始扣除我方 1 点战魂
      if (mut && mut.turnSoulDrain && p.soul > 0) {
        p.soul = Math.max(0, p.soul - mut.turnSoulDrain);
        if (p.soul < p.maxSoul) p.overcharged = false;
        spawnFloat(p.x, p.y - 76, `🌑战魂枯竭 -${mut.turnSoulDrain}`, '#c77dff', 14);
      }

      state.turn++;
      p.guarding = false;
      ensureValidTarget();

      // 魔族【冰冻】或【沉睡】控制：跳过玩家本回合行动！
      if (p.statuses.stun > 0) {
        p.statuses.stun--;
        spawnFloat(p.x, p.y - 62, '❄️ 被魔族冰冻跳过回合!', '#72efdd', 20);
        addLog('❄️ 你被魔族寒冰冻结，跳过本回合行动！');
        if (callbacks.onUpdate) callbacks.onUpdate(state);
        await wait(520);
        await executeEnemyTurn();
        return;
      }
      if (p.statuses.sleep > 0) {
        p.statuses.sleep--;
        spawnFloat(p.x, p.y - 62, '💤 陷入魔族沉睡跳过回合!', '#c77dff', 20);
        addLog('💤 你中了魔族【沉睡】魔咒，跳过本回合行动！');
        if (callbacks.onUpdate) callbacks.onUpdate(state);
        await wait(520);
        await executeEnemyTurn();
        return;
      }

      state.phase = 'player';
      syncMusicIntensity();
      if (callbacks.onUpdate) callbacks.onUpdate(state);
    }

    async function performEnemyAttack(e, baseVal, kind, sk) {
      const p = state.player;
      const ps = p.passive;
      state.lastAttacker = e;
      // 敌方命名技能均展示醒目招式名横幅 + 蓄力光环 + 专属全屏级技能特效！
      e.castCharge = 1.0;
      e.lungeTarget = 18;
      e.weaponSwingTarget = -0.6;
      if (sk) {
        showBanner(`${sk.icon} ${e.name} · ${sk.name}！`, sk.color || '#ff4d6d', kind === 'ultimate', true);
        if (e.isBoss || kind === 'ultimate') state.screenDim = 0.65;
      }
      const isFastMob = !e.isBoss && kind !== 'ultimate';
      await wait(isFastMob ? 225 : 285);
      e.castCharge = 0;

      e.lungeTarget = -86;
      e.weaponSwingTarget = 1.1;
      const vfxType = (sk && sk.vfx) || (kind === 'ultimate' ? 'artifact_ult' : 'heavy_cleave');
      spawnVFX(vfxType, e.x, e.y, p.x, p.y, (sk && sk.color) || '#ff4d6d', 0.65);
      await wait(isFastMob ? 205 : 260);

      // 技能护盾粉碎特性（如腐蚀酸液 / 裂隙碾压 / 终焉灭世）
      if (sk && sk.shredShield && p.shield > 0) {
        const lostSh = Math.round(p.shield * sk.shredShield);
        p.shield = Math.max(0, p.shield - lostSh);
        spawnFloat(p.x, p.y - 82, `💔碎盾 -${lostSh}`, '#ff9e00', 17);
      }
      // 技能额外深渊侵蚀叠加
      if (sk && sk.extraErosion) {
        state.erosionStacks = Math.min(15, state.erosionStacks + sk.extraErosion);
        spawnFloat(p.x, p.y - 96, `👁️侵蚀+${sk.extraErosion} (${state.erosionStacks}/15)`, '#e0aaff', 18);
        if (state.erosionStacks >= 15 && triggerErosionBurst()) {
          e.lungeTarget = 0;
          e.weaponSwingTarget = 0;
          return;
        }
      }

      if (p.statuses.invuln > 0) {
        Audio.shield();
        spawnFloat(p.x, p.y - 52, '无敌免疫!', '#ffe6a3', 22);
        addLog(`你处于无敌状态，完全免疫了 ${e.name} 的攻击！`);
        e.lungeTarget = 0;
        e.weaponSwingTarget = 0;
        return;
      }

      const dodgeChance = Math.min(65, p.dodge + (ps.dodgeBonus || 0) + (p.statuses.evade > 0 ? 32 : 0));
      if (Math.random() * 100 < dodgeChance) {
        Audio.pierce();
        spawnFloat(p.x, p.y - 46, '💨闪避!', '#90e0ef', 22);
        addLog(`💨 你完美闪避了 ${e.name} 的进攻！`);
        if (ps.dodgeCounter) {
          await wait(100);
          const cdmg = dealPlayerDamage(e, { mult: ps.dodgeCounter, forceCrit: true });
          addLog(`⚡ 闪避反击重创 ${e.name} ${cdmg} 点伤害！`);
        }
        e.lunge = 0;
        return;
      }

      let dmg = baseVal;
      if (e.stance === 'eclipse') dmg *= 1.35; // 🌑 漆黑日蚀态攻击 +35%！
      if (mut && mut.enemyLowHpAtkBonus && e.hp / e.maxHp <= 0.5) dmg *= (1 + mut.enemyLowHpAtkBonus);
      if (e.eliteAffix === 'berserk' && e.hp / e.maxHp <= 0.5) dmg *= 1.25;
      if (p.statuses.vuln > 0) dmg *= 1.25;
      if (p.statuses.curse > 0) dmg *= 1.2;
      if (p.statuses.grievous > 0) dmg *= 1.5; // 🩸 魔族【重伤】：后续所受伤害 +50%！
      if (p.classId === 'commander' && state.minions.length > 0) {
        dmg *= 1 - Math.min(0.4, state.minions.length * 0.1);
      }
      const didGuard = !!p.guarding || (ps.superAutoParryChance && Math.random() < ps.superAutoParryChance);
      if (didGuard) {
        dmg *= 0.45; // 🛡️ 精准架势减伤 55%（同时暴降血族吸血量！）
      }
      // v18.0 暴雪递减护甲减伤曲线（彻底消除高防后怪物只打 3 点挠痒痒的问题，最高减伤 62%！）
      const enemyPen = Math.min(0.8, (e.armorPen || 0) + (mut && mut.enemyPenBonus ? mut.enemyPenBonus : 0));
      const effDef = Math.max(0, p.def * (1 - enemyPen));
      const defMit = Math.min(0.62, effDef / (effDef + 85 + chapterIdx * 55));
      dmg = Math.max(8, Math.round(dmg * (1 - defMit)));
      if (ps.superNoExecute && !state.noExecuteHitUsed) {
        state.noExecuteHitUsed = true;
        const cap = Math.round(p.maxHp * 0.35);
        if (dmg > cap) {
          dmg = cap;
          spawnFloat(p.x, p.y - 72, '圣壁限伤!', '#72efdd', 18);
        }
      }

      let remain = dmg;
      if (p.shield > 0) {
        const abs = Math.min(p.shield, remain);
        p.shield -= abs;
        remain -= abs;
      }
      p.hp = Math.max(0, p.hp - remain);
      // v26.1 噬魂精英词缀：命中吸取 1 点战魂
      if (e.eliteAffix === 'siphon' && dmg > 0 && p.soul > 0) {
        p.soul = Math.max(0, p.soul - 1);
        if (p.soul < p.maxSoul) p.overcharged = false;
        spawnFloat(p.x, p.y - 68, '🌑噬魂 -1战魂', '#c77dff', 16);
      }
      // v26.0 日蚀异变【嗜血魔潮】：敌方攻击附带 20% 吸血
      if (mut && mut.enemyLifesteal && dmg > 0 && e.hp > 0) {
        const eHeal = Math.max(8, Math.round(dmg * mut.enemyLifesteal));
        e.hp = Math.min(e.maxHp, e.hp + eHeal);
        spawnFloat(e.x, e.y - 52, `🩸吸血 +${eHeal}`, '#ff4d6d', 15);
      }
      p.hitFlash = didGuard ? 0.1 : 0.24;
      p.knockback = didGuard ? 8 : Math.min(30, 14 + Math.round((remain / Math.max(1, p.maxHp)) * 40));
      setExpr(p, p.hp <= 0 ? 'dead' : didGuard ? 'attack' : 'hurt', 0.55);
      state.shake = Math.max(state.shake, kind === 'heavy' || kind === 'ultimate' ? 1.05 : 0.52);
      Audio[didGuard ? 'parryClang' : (e.traits && e.traits.vampire ? 'blood' : 'hurt')]();

      spawnFloat(p.x, p.y - 36, didGuard ? `🛡️弹反减伤(${dmg})` : remain > 0 ? `-${remain}` : `🛡️格挡(${dmg})`, didGuard ? '#ffd166' : remain > 0 ? '#ff4d6d' : '#72efdd', remain > 0 ? 23 : 19);
      spawnBurst(p.x, p.y, didGuard ? '#ffd166' : '#ff4d6d', didGuard ? 18 : 10, didGuard ? 'ring' : 'dot');
      addLog(didGuard ? `🛡️ 精准格挡了 ${e.name} 的进攻（仅受 ${dmg} 伤）并立即反击破韧！` : `💥 ${e.name} 攻击造成 ${dmg} 伤害（实际扣血 ${remain}）。`);

      // 🛡️ 铁壁架势触发精准弹反：立即反斩 85% 攻击伤害 + 削 2 点韧性 + 暴涨 2 点战魂 + 净化 2 层侵蚀 + 65ms 顿帧！
      if (didGuard && e.hp > 0 && p.hp > 0) {
        state.stats.parries++;
        if (state.erosionStacks > 0) {
          state.erosionStacks = Math.max(0, state.erosionStacks - 2);
          syncMusicIntensity();
          spawnFloat(p.x, p.y - 78, `🛡️弹反净蚀 -2 (${state.erosionStacks}/15)`, '#72efdd', 16);
        }
        state.hitstop = Math.max(state.hitstop, 0.065);
        await wait(160);
        p.lungeTarget = 62;
        p.weaponSwingTarget = 1.1;
        spawnVFX('heavy_cleave', p.x, p.y, e.x, e.y, '#ffd166', 0.45);
        const ripDmg = dealPlayerDamage(e, { mult: 0.85, poiseDmg: e.stance === 'eclipse' ? 5 : 2 });
        spawnFloat(e.x, e.y - 62, e.stance === 'eclipse' ? `⚡弹反破神 ${ripDmg}!` : `⚔️弹反 ${ripDmg}!`, '#ffd166', 22);
        if (e.stance === 'eclipse' && e.hp > 0) {
          e.statuses.stun = 1;
          e.statuses.vuln = 2;
          showBanner('⚡ 弹反破神！精准铁壁震碎了原初星神的漆黑日蚀攻势（眩晕+破甲）！', '#ffd700', true, false);
          addLog('⚡ 【弹反破神】在漆黑日蚀态下精准弹反，震晕原初星神并附加 2 回合破甲！');
        }
        gainSoul(2);
        await wait(180);
        p.lungeTarget = 0;
        p.weaponSwingTarget = 0;
      }

      // 第四/五章血族核心机制：全部攻击按造成伤害比例吸血，且每存活 1 名眷族额外 +20% 吸血！
      // 🧪 章节化学反制 #2：血族身负【灼烧/流血/中毒】时强行吸血 → 触发【蚀血反噬】回血暴降 65% 并反遭 110% 真伤反噬！
      if (e.traits && e.traits.vampire && !e.isThrall && dmg > 0 && e.hp > 0) {
        const thrallCnt = syncVampireLiveVamp();
        const vampRatio = e._liveVampRatio || e.traits.vampRatio || 0.6;
        const rawVampHeal = Math.max(4, Math.round(dmg * vampRatio));
        const tainted = (e.statuses.burn > 0) || (e.statuses.poison > 0) || (e.statuses.bleed > 0);
        if (tainted) {
          const reducedHeal = Math.max(1, Math.round(rawVampHeal * 0.35));
          const backlash = Math.max(10, Math.round(rawVampHeal * 1.1));
          e.hp = Math.max(0, Math.min(e.maxHp, e.hp + reducedHeal) - backlash);
          e.hitFlash = 0.25;
          spawnBurst(e.x, e.y, '#9ef01a', 18, 'ring');
          spawnFloat(e.x, e.y - 52, `🧪蚀血反噬 -${backlash}!`, '#9ef01a', 22);
          showBanner(`🧪 蚀血反噬！${e.name} 带伤强吸反遭 ${backlash} 点真伤！`, '#9ef01a', false, false);
          addLog(`🧪 【蚀血反噬】${e.name} 身负灼烧/流血/中毒却强行吸血！回血暴降 65%（仅+${reducedHeal}），反遭 ${backlash} 点暗黑真伤反噬！`);
          if (e.hp <= 0) handleEnemyDeathCheck(e);
        } else {
          e.hp = Math.min(e.maxHp, e.hp + rawVampHeal);
          spawnBeam(p.x, p.y, e.x, e.y, '#ff0054', 4.5);
          spawnFloat(e.x, e.y - 46, `🩸吸血 +${rawVampHeal} (${Math.round(vampRatio * 100)}%)`, '#ff4d6d', 18);
          addLog(`🩸 ${e.name} 发动血族吸血${thrallCnt > 0 ? `（${thrallCnt}名眷族增幅至 ${Math.round(vampRatio * 100)}%）` : ''}，回复 ${rawVampHeal} 点生命！`);
        }
      }

      // 第四/五章魔族核心机制：技能/攻击附带随机 6 大异常（冰冻/燃烧/诅咒/中毒/沉睡/重伤）！
      // 😈 章节化学反制 #5：【魔咒弹反】开铁壁架势(G)受击时，100% 免疫并将该随机魔咒原样弹回魔族脸上！
      if ((e.traits && e.traits.demon) || kind === 'demon_hex') {
        const pool = ['freeze', 'burn', 'curse', 'poison', 'sleep', 'grievous'];
        const pick = pool[Math.floor(Math.random() * pool.length)];
        if (didGuard && e.hp > 0) {
          const hexNames = { freeze: '❄️冰冻', burn: '🔥魔焰燃烧', curse: '💔诅咒破甲', poison: '☠️魔毒侵体', sleep: '💤沉睡', grievous: '🩸重伤反噬' };
          if (pick === 'freeze' || pick === 'sleep') {
            e.statuses.stun = 1;
            e.statuses.stunType = pick === 'sleep' ? 'sleep' : 'freeze';
          } else if (pick === 'burn') {
            e.statuses.burn = Math.max(e.statuses.burn || 0, 3);
            e.statuses.burnDmg = Math.max(e.statuses.burnDmg || 0, Math.round(p.atk * 0.55));
          } else if (pick === 'curse') {
            e.statuses.vuln = Math.max(e.statuses.vuln || 0, 2);
          } else if (pick === 'grievous') {
            const recoil = Math.max(25, Math.round(e.maxHp * 0.14));
            e.hp = Math.max(0, e.hp - recoil);
            e.statuses.vuln = Math.max(e.statuses.vuln || 0, 2);
            if (e.hp <= 0) handleEnemyDeathCheck(e);
          } else {
            e.statuses.poison = Math.max(e.statuses.poison || 0, 3);
            e.statuses.poisonDmg = Math.max(e.statuses.poisonDmg || 0, Math.round(p.atk * 0.55));
          }
          spawnBeam(p.x, p.y, e.x, e.y, '#ff9e00', 5);
          spawnBurst(e.x, e.y, '#ff9e00', 16, 'ring');
          spawnFloat(e.x, e.y - 68, `🛡️弹反魔咒·${hexNames[pick]}!`, '#ffd166', 20);
          showBanner(`😈 魔咒弹反！铁壁架势将【${hexNames[pick]}】原样弹回 ${e.name}！`, '#ffd166', false, false);
          addLog(`🛡️ 【魔咒弹反】你的铁壁架势免疫了 ${e.name} 的魔咒，并将【${hexNames[pick]}】原样反弹到它自己身上！`);
        } else if (pick === 'sleep') {
          if (p.statuses.sleep === 0) {
            p.statuses.sleep = 1;
            spawnFloat(p.x, p.y - 68, '💤魔族沉睡!', '#c77dff', 19);
            addLog(`😈 ${e.name} 附带随机异常：【💤沉睡】（下回合跳过 1 次行动）！`);
          }
        } else if (pick === 'grievous') {
          if (p.statuses.grievous === 0 && p.hp > 0) {
            p.statuses.grievous = 2;
            const rawCut = Math.round(p.maxHp * 0.5);
            let gwRem = rawCut;
            if (p.shield > 0) {
              const abs = Math.min(p.shield, gwRem);
              p.shield -= abs;
              gwRem -= abs;
            }
            const actualLost = Math.min(Math.max(0, p.hp - 1), gwRem);
            p.hp = Math.max(1, p.hp - actualLost);
            p.hitFlash = 0.28;
            spawnBurst(p.x, p.y, '#ff0054', 18, 'ring');
            spawnFloat(p.x, p.y - 74, `🩸重伤 -${rawCut} (承伤+50%)!`, '#ff0054', 21);
            addLog(`😈 ${e.name} 附带随机异常：【🩸重伤】！立扣 50% 最大生命（-${rawCut}，保底留 1 血），且 2 回合内后续承受伤害 +50%！`);
          }
        } else if (pick === 'freeze') {
          p.statuses.stun = 1;
          p.statuses.stunType = 'freeze';
          spawnFloat(p.x, p.y - 68, '❄️魔族冰冻!', '#72efdd', 17);
          addLog(`😈 ${e.name} 附带随机异常：【❄️冰冻】（下回合跳过行动）！`);
        } else if (pick === 'burn') {
          p.statuses.burn = 2;
          spawnFloat(p.x, p.y - 68, '🔥魔焰燃烧!', '#ff9e00', 17);
          addLog(`😈 ${e.name} 附带随机异常：【🔥燃烧】！`);
        } else if (pick === 'curse') {
          p.statuses.curse = 2;
          spawnFloat(p.x, p.y - 68, '🕯️暗黑诅咒!', '#c77dff', 17);
          addLog(`😈 ${e.name} 附带随机异常：【🕯️诅咒】（攻-25%，受伤害+20%）！`);
        } else {
          p.statuses.poison = 2;
          spawnFloat(p.x, p.y - 68, '🧪魔毒侵体!', '#9ef01a', 17);
          addLog(`😈 ${e.name} 附带随机异常：【🧪中毒】！`);
        }
      } else if (kind === 'poison') {
        p.statuses.poison = 2;
        spawnFloat(p.x, p.y - 62, '🧪中毒', '#c77dff', 15);
      } else if (kind === 'bleed') {
        p.statuses.bleed = 2;
        spawnFloat(p.x, p.y - 62, '🩸流血', '#e63946', 15);
      } else if (kind === 'vuln') {
        p.statuses.vuln = 2;
        spawnFloat(p.x, p.y - 62, '💔破甲', '#ffd166', 15);
      }

      // 技能附带异常（如腐蚀酸液施毒 / 亡灵哀嚎破甲 / 镰刃三连流血 / 古神低语诅咒）
      if (sk && sk.debuff === 'poison') {
        p.statuses.poison = 2;
        spawnFloat(p.x, p.y - 66, '🧪中毒', '#9ef01a', 16);
      } else if (sk && sk.debuff === 'bleed') {
        p.statuses.bleed = 2;
        spawnFloat(p.x, p.y - 66, '🩸流血', '#e63946', 16);
      } else if (sk && sk.debuff === 'vuln') {
        p.statuses.vuln = 2;
        spawnFloat(p.x, p.y - 66, '💔破甲', '#ffd166', 16);
      } else if (sk && sk.debuff === 'curse') {
        p.statuses.curse = 2;
        spawnFloat(p.x, p.y - 66, '🕯️诅咒', '#c77dff', 16);
      }
      // 技能自带吸血（如幽冥吸魂斩）
      if (sk && sk.vamp && !(e.traits && e.traits.vampire) && dmg > 0) {
        const vh = Math.max(4, Math.round(dmg * sk.vamp));
        e.hp = Math.min(e.maxHp, e.hp + vh);
        spawnBeam(p.x, p.y, e.x, e.y, '#72efdd', 4);
        spawnFloat(e.x, e.y - 46, `👻吸魂 +${vh}`, '#72efdd', 17);
      }

      // 反伤结算
      let reflect = 0;
      if (p.classId === 'shield') reflect += Math.round(p.def * (1.8 + (ps.defReflectBonus || 0)));
      else if (ps.defReflectBonus) reflect += Math.round(p.def * ps.defReflectBonus);
      const thornPct = (p.statuses.thorns > 0 ? 0.5 + (ps.thornsBonus || 0) : 0) + (ps.permanentThorns || 0);
      if (thornPct > 0) reflect += Math.round(dmg * thornPct);
      if (reflect > 0 && e.hp > 0) {
        e.hp = Math.max(0, e.hp - reflect);
        e.hitFlash = 0.2;
        spawnFloat(e.x, e.y - 42, `🌵反伤 ${reflect}`, '#52b788', 18);
        if (e.hp <= 0) handleEnemyDeathCheck(e);
      }

      if (p.hp <= 0) {
        tryRevivePlayer();
      }
      await wait(220);
      e.lungeTarget = 0;
      e.weaponSwingTarget = 0;
    }

    function tryRevivePlayer() {
      const p = state.player;
      // 携带即生效：深渊回魂凝霜（每场限 1 次，满血复活 + 清空负面 + 无敌 1 回合）
      if (runState && runState.specialPotions && (runState.specialPotions.elixir_revive || 0) > 0 && !state.reviveElixirUsed) {
        state.reviveElixirUsed = true;
        runState.specialPotions.elixir_revive = Math.max(0, runState.specialPotions.elixir_revive - 1);
        p.hp = p.maxHp;
        p.statuses.vuln = 0; p.statuses.burn = 0; p.statuses.bleed = 0;
        p.statuses.poison = 0; p.statuses.curse = 0; p.statuses.sleep = 0; p.statuses.grievous = 0;
        p.statuses.invuln = 1;
        Audio.heal();
        spawnFloat(p.x, p.y - 68, '回魂凝霜 · 满血复活无敌!', '#b692f6', 23);
        spawnBurst(p.x, p.y, '#b692f6', 28, 'ring');
        addLog('【深渊回魂凝霜】生效！原地满血复活、清空负面并获得 1 回合无敌！');
        return true;
      }
      // 15 层深渊侵蚀强制无视普通复活！
      if (state.erosionStacks >= 15) return false;
      if (p.passive.cheatDeath && !state.cheatDeathUsed) {
        state.cheatDeathUsed = true;
        p.hp = Math.round(p.maxHp * 0.7);
        p.shield += Math.round(p.maxHp * 0.35);
        Audio.heal();
        spawnFloat(p.x, p.y - 66, '🌟 神佑凤凰复活!', '#ffd166', 24);
        spawnBurst(p.x, p.y, '#ffd166', 26, 'ring');
        addLog('🌟 触发【凤凰涅槃 / 不灭复活】！重燃 70% 生命与护盾！');
        return true;
      }
      return false;
    }

    function usePotion(potionId) {
      if (!state.running || state.phase !== 'player') return false;
      const p = state.player;
      // v29.0 支持 4 种秘商特殊药水
      if (potionId && potionId.startsWith('elixir_')) {
        if (!runState.specialPotions || !runState.specialPotions[potionId] || runState.specialPotions[potionId] <= 0) return false;
        if (potionId === 'elixir_revive') {
          addLog('【深渊回魂凝霜】携带即自动生效，阵亡时将自动触发满血复活。');
          return false;
        }
        state.usedPotionInBattle = true;
        const refunded = p.passive && p.passive.superPotionRefund && Math.random() < p.passive.superPotionRefund;
        if (!refunded) runState.specialPotions[potionId]--;
        if (potionId === 'elixir_gold') {
          state.goldAlchemyActive = true;
          Audio.ascend();
          spawnFloat(p.x, p.y - 58, '黄金炼成 · 战利品升阶+2!', '#e6b85c', 19);
          addLog('饮用【黄金炼成圣液】：本关胜利后战利品品质整体 +1 档，并额外多爆 2 件！');
        } else if (potionId === 'elixir_godslayer') {
          state.godslayerActive = true;
          const cost = Math.round(p.hp * 0.2);
          p.hp = Math.max(1, p.hp - cost);
          Audio.horn();
          spawnFloat(p.x, p.y - 58, '弑神赤髓 · 伤+45%破锁血!', '#e85a6a', 19);
          addLog(`饮用【弑神赤髓露】：扣除 ${cost} 当前生命，本场伤害 +45% 且无视首领锁血前置 1 次！`);
        } else if (potionId === 'elixir_chrono') {
          state.extraTurns = (state.extraTurns || 0) + 1;
          p.cooldowns = p.cooldowns.map((c) => Math.max(0, c - 2));
          p.gearCooldowns = p.gearCooldowns.map((c) => Math.max(0, c - 2));
          p.superCooldowns = (p.superCooldowns || []).map((c) => Math.max(0, c - 2));
          Audio.magic();
          spawnFloat(p.x, p.y - 58, '时间凝固 · 额外回合+冷却-2!', '#63d2ff', 19);
          addLog('捏碎【时间凝固琥珀】：额外获得 1 个完整回合，并使全部技能冷却 -2！');
        }
        if (refunded) addLog('【万象乾坤圣匣】触发药水返还，本次未消耗瓶数！');
        if (callbacks.onUpdate) callbacks.onUpdate(state);
        return true;
      }
      if (!runState.potions[potionId] || runState.potions[potionId] <= 0) return false;
      state.usedPotionInBattle = true;
      const refundedNormal = p.passive && p.passive.superPotionRefund && Math.random() < p.passive.superPotionRefund;
      if (!refundedNormal) runState.potions[potionId]--;
      else addLog('【万象乾坤圣匣】触发药水返还，本次未消耗瓶数！');

      const potBoost = 1 + ((p.passive && p.passive.potionPowerBonus) || 0);
      if (potionId === 'heal') {
        Audio.heal();
        healPlayer(Math.round(p.maxHp * 0.48 * potBoost));
        addLog('🧪 饮用【生命药水】，回复大量生命（不占回合）！');
      } else if (potionId === 'shield') {
        Audio.shield();
        const sh = Math.round(p.maxHp * 0.42 * potBoost);
        p.shield += sh;
        spawnFloat(p.x, p.y - 52, `🛡️护盾 +${sh}`, '#72efdd', 21);
        spawnBurst(p.x, p.y, '#72efdd', 14, 'ring');
        addLog(`🛡️ 使用【铁壁合剂】，获得 ${sh} 点护盾！`);
      } else if (potionId === 'haste') {
        Audio.magic();
        p.cooldowns = p.cooldowns.map((c) => Math.max(0, c - 2));
        p.gearCooldowns = p.gearCooldowns.map((c) => Math.max(0, c - 2));
        spawnFloat(p.x, p.y - 56, '⏳全技能CD-2!', '#ffd166', 20);
        addLog('⏳ 捏碎【迅捷沙漏】，所有技能冷却 -2 回合！');
      } else if (potionId === 'fury') {
        Audio.horn();
        p.statuses.fury = 1;
        spawnFloat(p.x, p.y - 56, '🔥本回合必爆+70%!', '#ff5400', 20);
        spawnBurst(p.x, p.y, '#ff5400', 14, 'ring');
        addLog('🔥 饮用【狂战药剂】，本回合攻击必爆且伤害 +70%！');
      } else if (potionId === 'venom') {
        Audio.magic();
        aliveEnemies().forEach((en) => {
          en.statuses.poison = Math.max(en.statuses.poison || 0, 3);
          en.statuses.poisonDmg = Math.max(en.statuses.poisonDmg || 0, Math.round(p.atk * 0.48));
          spawnBurst(en.x, en.y, '#9ef01a', 12, 'ring');
          spawnFloat(en.x, en.y - 54, '☠️蚀血剧毒 3回合!', '#9ef01a', 17);
        });
        addLog('☠️ 泼洒【蚀血毒油】，全体敌人中毒 3 回合（血族吸血将触发 110% 剧毒反噬）！');
      }

      if (callbacks.onUpdate) callbacks.onUpdate(state);
      return true;
    }

    function checkVictory() {
      if (aliveCombatEnemies().length === 0 && state.phase !== 'won') {
        // v26.1 伏兵第 2 波突袭（v26.3 修复 stage/createEnemyUnit 引用错误，彻底根治清完第1波卡死！）
        if (!state.isBossStage && state._hasAmbush && !state.ambushTriggered) {
          state.ambushTriggered = true;
          const ambushIds = (stage && stage.enemies ? stage.enemies : []).slice(0, Math.min(2, Math.max(1, (stage && stage.enemies && stage.enemies.length) || 1)));
          const affix = ELITE_AFFIXES[Math.floor(Math.random() * ELITE_AFFIXES.length)];
          ambushIds.forEach((eid, aIdx) => {
            const u = createEnemyUnit(eid, 580 + aIdx * 160, 260);
            if (!u) return;
            u._justHatched = true; // 伏兵登场先亮明意图，下一回合再进攻，给玩家反应博弈空间！
            if (aIdx === 0) {
              u.eliteAffix = affix.key;
              u.eliteTag = `${affix.tag}`;
              u.maxHp = Math.round(u.maxHp * 1.25);
              u.hp = u.maxHp;
              u.atk = Math.round(u.atk * 1.12);
              u.gold = Math.round(u.gold * 1.8);
              if (affix.key === 'fortified') u.shield += Math.round(u.maxHp * 0.35);
            }
            rollIntent(u);
            state.enemies.push(u);
          });
          layoutEnemyPositions();
          ensureValidTarget();
          Audio.horn();
          state.shake = 1.15;
          // v26.2 伏兵突袭自动宽限「4回合速杀」悬赏 +2 回合，绝不委屈玩家！
          if (state.bounty && state.bounty.id === 'fast') {
            state.bounty.turnLimit = (state.bounty.turnLimit || 4) + 2;
            state.bounty.label = `${state.bounty.turnLimit}回合内速杀(伏兵宽限)`;
            addLog(`⏳ 【悬赏宽限】遭遇伏兵增援，速杀悬赏时限自动放宽至 ${state.bounty.turnLimit} 回合！`);
          }
          showBanner(`⚠️ 伏兵突袭！【${affix.tag}】率队增援（${affix.desc} · 击杀多掉装备）！`, '#ffd166', true, true);
          addLog(`⚠️ 【伏兵第 2 波突袭】${affix.tag}（${affix.desc}）率队杀出！击败伏兵将额外掉落高阶装备！`);
          state.stageDrops.push(Loot.rollBaseItem(chapterIdx, false, runState));
          if (callbacks.onUpdate) callbacks.onUpdate(state);
          return false;
        }

        // 清空未打破的残留战场机关
        state.enemies.forEach((e) => { if (e.isProp && e.hp > 0) e.hp = 0; });

        // v26.1 结算本关「悬赏挑战目标」奖励！
        if (state.bounty && !state.bounty.completed) {
          const ok =
            (state.bounty.id === 'fast' && state.turn <= (state.bounty.turnLimit || 4)) ||
            (state.bounty.id === 'nopot' && !state.usedPotionInBattle) ||
            (state.bounty.id === 'parry' && ((state.stats.parries || 0) > 0 || (state.stats.breaks || 0) > 0));
          if (ok) {
            state.bounty.completed = true;
            if (state.bounty.id === 'fast') {
              state.stageDrops.push(Loot.rollBaseItem(chapterIdx, true, runState));
              addLog(`🎯 【悬赏达成 · 4回合速杀】额外获得 1 件高阶战利品！`);
            } else if (state.bounty.id === 'nopot') {
              state.bountyShardMult = 2;
              addLog(`🎯 【悬赏达成 · 全程不喝药】本关星辰碎片收益 ×2！`);
            } else if (state.bounty.id === 'parry') {
              const bonusGold = Math.max(30, Math.round(state.totalGoldEarned * 0.6));
              state.totalGoldEarned += bonusGold;
              addLog(`🎯 【悬赏达成 · 弹反/破防大师】额外赏金 +${bonusGold} 金币！`);
            }
          }
        }

        state.phase = 'won';
        setExpr(state.player, 'victory', 5);
        Audio.victory();
        spawnBurst(state.player.x, state.player.y, '#ffd166', 26);

        // 保底至少掉落 1 件装备（v29.0 取消 MAX_DISPLAY_DROPS 掉落上限，爆几件全部展示！）
        if (state.stageDrops.length === 0) {
          state.stageDrops.push(Loot.rollBaseItem(chapterIdx, !!state.isBossStage, runState));
        }
        if (state.bonusGoldBattlePct > 0) {
          state.totalGoldEarned = Math.round(state.totalGoldEarned * (1 + state.bonusGoldBattlePct));
        }
        // 黄金炼成圣液：全体非神器战利品品质整体 +1 档，额外多爆 2 件
        if (state.goldAlchemyActive) {
          const order = ['iron', 'bronze', 'silver', 'gold', 'diamond', 'star'];
          state.stageDrops.forEach((it) => {
            if (!it || it.isArtifact) return;
            const ci = order.indexOf(it.rarity);
            if (ci >= 0 && ci < order.length - 1) {
              const nextR = order[ci + 1];
              it.rarity = nextR;
              const mult = (RARITIES[nextR].mult || 1) / (RARITIES[order[ci]].mult || 1);
              if (it.stats) {
                Object.keys(it.stats).forEach((k) => { it.stats[k] = Math.round(it.stats[k] * mult); });
              }
              it.sell = RARITIES[nextR].sell || it.sell;
            }
          });
          state.stageDrops.push(Loot.rollBaseItem(chapterIdx, true, runState));
          state.stageDrops.push(Loot.rollBaseItem(chapterIdx, true, runState));
          addLog('【黄金炼成圣液】结算生效：全部非神器战利品品质整体 +1 档，并额外多爆 2 件！');
        }

        addLog(`🏆 关卡胜利！缴获金币 +${state.totalGoldEarned}，全部战利品 ${state.stageDrops.length} 件已展示！`);
        if (callbacks.onUpdate) callbacks.onUpdate(state);
        const p = state.player;
        const hpRatio = p.maxHp > 0 ? p.hp / p.maxHp : 1;
        let score = hpRatio * 55 + Math.max(0, 35 - (state.turn - 1) * 4) + state.stats.breaks * 9 + state.stats.parries * 8;
        const grade = score >= 76 ? 'S' : score >= 52 ? 'A' : 'B';
        const battleReport = {
          turns: state.turn,
          maxHit: state.stats.maxHit,
          dmgDealt: state.stats.dmgDealt,
          breaks: state.stats.breaks,
          parries: state.stats.parries,
          hpRatio,
          grade,
        };
        setTimeout(() => {
          if (state.running && callbacks.onVictory) callbacks.onVictory(state.totalGoldEarned, state.stageDrops, state.totalXpEarned, battleReport);
        }, Math.max(420, 850 / state.speed));
        return true;
      }
      return false;
    }

    function triggerDefeat() {
      state.phase = 'lost';
      setExpr(state.player, 'dead', 10);
      Audio.defeat();

      // 🔥 宿敌晋升：记录击败你的强敌，下次挑战本关它将以【宿敌】姿态嚣张登场！
      const killer = (state.lastAttacker && !state.lastAttacker.isEgg && !state.lastAttacker.isThrall)
        ? state.lastAttacker
        : aliveEnemies().find((u) => !u.isEgg && !u.isThrall) || state.enemies[0];
      if (killer && !killer.isEgg && !killer.isThrall) {
        const baseName = killer.baseName || killer.name.replace(/^宿敌·/, '');
        const shortName = baseName.slice(0, 4);
        const prevKills = (runState.nemesis && runState.nemesis.stageNum === runState.currentStage && runState.nemesis.id === killer.id)
          ? (runState.nemesis.kills || 1) + 1
          : 1;
        runState.nemesis = {
          id: killer.id,
          baseName,
          title: `宿敌·${shortName}`,
          stageNum: runState.currentStage,
          kills: prevKills,
        };
        addLog(`🔥 【宿敌晋升】击倒你的【${baseName}】已晋升为【${runState.nemesis.title}】！再战斩杀它可爆双倍金币与高阶神装！`);
      }

      addLog('💀 骑士力竭倒下……金币、装备与全部无上限饰品完整保留，随时重战！');
      if (callbacks.onUpdate) callbacks.onUpdate(state);
      const nonEggs = state.enemies.filter((e) => !e.isEgg);
      const maxEnemyLostRatio = nonEggs.length > 0
        ? Math.max(0, ...nonEggs.map((e) => (e.maxHp - Math.max(0, e.hp)) / Math.max(1, e.maxHp)))
        : 0;
      const defeatInfo = { turns: state.turn || 1, maxEnemyLostRatio, dmgDealt: state.stats.dmgDealt || 0 };
      setTimeout(() => {
        if (state.running && callbacks.onDefeat) callbacks.onDefeat(defeatInfo);
      }, 720);
    }

    // ---- 动画主循环 ----
    let rafId = null;
    let lastTs = performance.now();
    let elapsed = 0;

    function loop(ts) {
      if (!state.running) return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;

      // 暴雪级打击顿帧（Hitstop）：定格动作与粒子 55~110ms，只保留微震与冲击张力！
      if (state.hitstop > 0) {
        state.hitstop = Math.max(0, state.hitstop - dt);
        Renderer.renderBattleFrame(canvas, state, elapsed);
        rafId = requestAnimationFrame(loop);
        return;
      }
      elapsed += dt;

      if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 3.2);
      if (state.screenDim > 0) state.screenDim = Math.max(0, state.screenDim - dt * 1.45);
      if (state.critFlashAlpha > 0) state.critFlashAlpha = Math.max(0, state.critFlashAlpha - dt * 2.1);
      if (state.skillBanner && state.skillBanner.life > 0) {
        state.skillBanner.life -= dt;
        if (state.skillBanner.life <= 0) state.skillBanner = null;
      }

      // 平滑插值镜头缩放、冲锋与武器挥砍
      const camLerp = Math.min(1, dt * 4.5);
      state.cameraZoom += ((state.cameraZoomTarget || 1) - state.cameraZoom) * camLerp;
      state.cameraFocusX += ((state.cameraFocusXTarget !== undefined ? state.cameraFocusXTarget : 460) - state.cameraFocusX) * camLerp;
      state.cameraFocusY += ((state.cameraFocusYTarget !== undefined ? state.cameraFocusYTarget : 240) - state.cameraFocusY) * camLerp;

      const lerpFactor = Math.min(1, dt * 14);
      state.player.lunge += ((state.player.lungeTarget || 0) - state.player.lunge) * lerpFactor;
      state.player.knockback = (state.player.knockback || 0) * Math.max(0, 1 - dt * 11);
      state.player.weaponSwing += ((state.player.weaponSwingTarget || 0) - state.player.weaponSwing) * lerpFactor;
      if (state.player.hitFlash > 0) state.player.hitFlash = Math.max(0, state.player.hitFlash - dt);
      if (state.player.exprTimer > 0) {
        state.player.exprTimer -= dt;
        if (state.player.exprTimer <= 0 && state.phase !== 'won' && state.phase !== 'lost') {
          state.player.expr = state.player.hp / state.player.maxHp < 0.3 ? 'lowhp' : 'normal';
        }
      }

      state.enemies.forEach((e) => {
        e.lunge += ((e.lungeTarget || 0) - e.lunge) * lerpFactor;
        e.knockback = (e.knockback || 0) * Math.max(0, 1 - dt * 11);
        if (e.woundTimer > 0) e.woundTimer = Math.max(0, e.woundTimer - dt);
        e.weaponSwing += ((e.weaponSwingTarget || 0) - e.weaponSwing) * lerpFactor;
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.exprTimer > 0) {
          e.exprTimer -= dt;
          if (e.exprTimer <= 0 && e.hp > 0) e.expr = 'normal';
        }
        if (e.hp <= 0 && e.deadAlpha > 0) e.deadAlpha = Math.max(0, e.deadAlpha - dt * 1.8);
      });

      [state.particles, state.floats, state.beams, state.vfx, state.lootBeams].forEach((arr) => {
        for (let i = arr.length - 1; i >= 0; i--) {
          const item = arr[i];
          if (item.vx !== undefined) item.x += item.vx * dt;
          if (item.vy !== undefined) item.y += item.vy * dt;
          if (arr === state.particles && !item.noGravity) item.vy += 175 * dt;
          item.life -= dt;
          if (item.life <= 0) arr.splice(i, 1);
        }
      });

      Renderer.renderBattleFrame(canvas, state, elapsed);
      rafId = requestAnimationFrame(loop);
    }

    rafId = requestAnimationFrame(loop);

    function onCanvasClick(ev) {
      const rect = canvas.getBoundingClientRect();
      const px = ev.clientX - rect.left;
      const py = ev.clientY - rect.top;
      const v = state._view || { scale: rect.width / 920, offsetX: 0, offsetY: 0 };
      const mx = (px - v.offsetX) / v.scale;
      const my = (py - v.offsetY) / v.scale;
      state.enemies.forEach((e, idx) => {
        if (e.hp <= 0) return;
        const rad = 64 * (e.size || 1);
        if (Math.hypot(mx - e.x, my - e.y) <= rad) {
          state.selectedEnemy = idx;
          Audio.click();
          if (callbacks.onUpdate) callbacks.onUpdate(state);
        }
      });
    }
    canvas.addEventListener('click', onCanvasClick);

    function cycleTarget() {
      const aliveIdxs = [];
      state.enemies.forEach((e, idx) => { if (e.hp > 0) aliveIdxs.push(idx); });
      if (aliveIdxs.length <= 1) return;
      const curPos = aliveIdxs.indexOf(state.selectedEnemy);
      state.selectedEnemy = aliveIdxs[(curPos + 1) % aliveIdxs.length];
      Audio.click();
      const target = state.enemies[state.selectedEnemy];
      if (target) spawnFloat(target.x, target.y - 52, '🎯锁定!', target.isProp ? '#72efdd' : '#ff4d6d', 16);
      if (callbacks.onUpdate) callbacks.onUpdate(state);
    }

    function syncAppearance(latestRun) {
      if (!latestRun) return;
      const comp = window.Hakimi.computePlayerStats(latestRun);
      const p = state.player;
      const oldMax = p.maxHp;
      p.gearVisual = Renderer.buildGearVisual(latestRun);
      p.skin = comp.activeSkin || null;
      p.skinOverride = comp.skinOverride !== false;
      p.setAura = comp.activeSetAura || null;
      p.maxHp = comp.maxHp;
      if (comp.maxHp > oldMax) p.hp = Math.min(comp.maxHp, p.hp + (comp.maxHp - oldMax));
      else p.hp = Math.min(comp.maxHp, p.hp);
      p.atk = comp.atk;
      p.def = comp.def;
      p.crit = comp.crit;
      p.dodge = comp.dodge;
      p.passive = comp.passive;
      p.skills = comp.skills;
      p.gearActiveSkills = comp.gearActiveSkills;
      while (p.gearCooldowns.length < p.gearActiveSkills.length) p.gearCooldowns.push(0);
      p.superActiveSkills = comp.superActiveSkills || [];
      while ((p.superCooldowns || []).length < p.superActiveSkills.length) {
        if (!p.superCooldowns) p.superCooldowns = [];
        p.superCooldowns.push(0);
      }
      if (callbacks.onUpdate) callbacks.onUpdate(state);
    }

    return {
      state,
      executePlayerAction,
      usePotion,
      toggleOvercharge,
      cycleTarget,
      isSkillLockedByErosion,
      syncAppearance,
      setSpeed: (sp) => (state.speed = sp),
      destroy() {
        state.running = false;
        if (rafId) cancelAnimationFrame(rafId);
        canvas.removeEventListener('click', onCanvasClick);
      },
    };
  }

  return { createBattle };
})();
