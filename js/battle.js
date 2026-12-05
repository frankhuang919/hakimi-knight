// 哈基米骑士 - 纯冷却制回合制战斗核心引擎
window.Hakimi = window.Hakimi || {};

window.Hakimi.Battle = (function () {
  const { CLASSES, CHAPTERS, ENEMIES, POTIONS, Audio, Renderer } = window.Hakimi;

  function createBattle(canvas, runState, chapterIdx, groupIdx, stageIdx, callbacks) {
    const ctx = canvas.getContext('2d');
    const chapter = CHAPTERS[chapterIdx];
    const group = chapter.groups[groupIdx];
    const stage = group.stages[stageIdx];
    const cls = CLASSES[runState.classId];

    // 计算玩家综合属性与被动词条
    const computed = window.Hakimi.computePlayerStats(runState);

    const state = {
      running: true,
      phase: 'player', // 'player' | 'animating' | 'enemy' | 'won' | 'lost'
      turn: 1,
      speed: runState.battleSpeed || 1,
      theme: chapter.theme,
      stageName: stage.name,
      isBossStage: !!stage.isBoss,
      bossType: stage.bossType || null,
      selectedEnemy: 0,
      shake: 0,
      particles: [],
      floats: [],
      minions: [],
      logs: [],
      critReducedThisTurn: false,
      cheatDeathUsed: false,
      finalPhase2: false,
      player: {
        name: runState.currentTitle || cls.name,
        classId: cls.id,
        color: cls.color,
        accent: cls.accent,
        helmet: cls.helmet,
        weapon: cls.weapon,
        tier: runState.tier,
        visual: Object.assign({}, runState.visual),
        maxHp: computed.maxHp,
        hp: computed.maxHp,
        atk: computed.atk,
        def: computed.def,
        crit: computed.crit,
        dodge: computed.dodge,
        shield: computed.startShield,
        x: 215,
        y: 258,
        lunge: 0,
        hitFlash: 0,
        expr: 'normal',
        exprTimer: 0,
        cooldowns: [0, 0, 0],
        statuses: { vuln: 0, burn: 0, bleed: 0, poison: 0, stun: 0, thorns: 0, evade: 0, fury: 0 },
        passive: computed.passive,
        skills: computed.skills,
        basic: cls.basic,
      },
      enemies: [],
    };

    // 初始化敌人站位
    const count = stage.enemies.length;
    stage.enemies.forEach((eid, idx) => {
      const tpl = ENEMIES[eid];
      const baseX = count === 1 ? 660 : count === 2 ? 595 + idx * 145 : 535 + idx * 120;
      const baseY = count === 3 && idx === 1 ? 236 : 258 + (idx % 2) * 14;
      const enemy = {
        id: eid,
        name: tpl.name,
        maxHp: tpl.hp,
        hp: tpl.hp,
        atk: tpl.atk,
        def: tpl.def,
        gold: tpl.gold,
        color: tpl.color,
        helmet: tpl.helmet,
        weapon: tpl.weapon,
        size: tpl.size || 1,
        isBoss: !!tpl.isBoss,
        isFinal: !!tpl.isFinal,
        intents: tpl.intents,
        intentIdx: idx % tpl.intents.length,
        nextIntent: null,
        shield: 0,
        x: baseX,
        y: baseY,
        lunge: 0,
        hitFlash: 0,
        expr: 'normal',
        exprTimer: 0,
        deadAlpha: 1,
        statuses: { vuln: 0, burn: 0, burnDmg: 0, bleed: 0, bleedDmg: 0, poison: 0, poisonDmg: 0, stun: 0, stunType: '' },
      };
      rollIntent(enemy);
      state.enemies.push(enemy);
    });

    // 骑士指挥官开局召唤侍从
    if (cls.id === 'commander') {
      const startM = state.player.passive.startMinions || 1;
      spawnMinions(startM);
    }

    // 盾卫开战首回合被动护盾
    if (cls.id === 'shield' || state.player.passive.turnShieldPct > 0) {
      const pct = (cls.id === 'shield' ? 0.12 : 0) + (state.player.passive.turnShieldPct || 0);
      if (pct > 0) {
        const gain = Math.round(state.player.maxHp * pct);
        state.player.shield += gain;
      }
    }

    if (state.isBossStage) {
      Audio.bossRoar();
      addLog(`⚠️ 遭遇强敌：${stage.name}！注意观察头顶行动意图！`);
    } else {
      addLog(`⚔️ 进入关卡：${stage.name}，战斗开始！`);
    }

    function wait(ms) {
      return new Promise((resolve) => setTimeout(resolve, Math.max(40, ms / state.speed)));
    }

    function addLog(msg) {
      state.logs.unshift(msg);
      if (state.logs.length > 30) state.logs.pop();
      if (callbacks.onUpdate) callbacks.onUpdate(state);
    }

    function spawnFloat(x, y, text, color, size) {
      state.floats.push({
        x: x + (Math.random() - 0.5) * 26,
        y,
        vy: -42,
        text,
        color,
        size: size || 20,
        life: 0.95,
        maxLife: 0.95,
      });
    }

    function spawnBurst(x, y, color, countNum, shape) {
      for (let i = 0; i < countNum; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 45 + Math.random() * 115;
        state.particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          color,
          size: shape === 'ring' ? 34 : 3 + Math.random() * 4,
          shape: shape || 'dot',
          life: 0.45 + Math.random() * 0.2,
          maxLife: 0.65,
        });
      }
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
          x: 112 + (idx % 2) * 44,
          y: 230 + Math.floor(idx / 2) * 52 + (idx % 2) * 16,
          lunge: 0,
          expr: 'normal',
        });
        added++;
      }
      if (added > 0) {
        spawnBurst(140, 265, '#ffd166', 12);
      }
      return added;
    }

    function rollIntent(enemy) {
      const kind = enemy.intents[enemy.intentIdx % enemy.intents.length];
      enemy.intentIdx++;
      const rageMult = enemy.isFinal && state.finalPhase2 ? 1.2 : 1;
      const atk = Math.round(enemy.atk * rageMult);

      if (kind === 'heavy') {
        enemy.nextIntent = {
          kind: 'heavy',
          val: Math.round(atk * 1.55),
          label: `💥 蓄力重击 ${Math.round(atk * 1.55)}`,
          bg: 'rgba(157,2,8,0.9)',
          border: '#ff4d6d',
        };
      } else if (kind === 'ultimate') {
        enemy.nextIntent = {
          kind: 'ultimate',
          val: Math.round(atk * 1.95),
          label: `☠️ 终焉灭世 ${Math.round(atk * 1.95)}`,
          bg: 'rgba(60,9,108,0.95)',
          border: '#e0aaff',
        };
      } else if (kind === 'shield') {
        const sh = Math.round(enemy.maxHp * 0.22);
        enemy.nextIntent = {
          kind: 'shield',
          val: sh,
          label: `🛡️ 铁壁护盾 +${sh}`,
          bg: 'rgba(29,53,87,0.9)',
          border: '#72efdd',
        };
      } else if (kind === 'heal') {
        const hl = Math.round(enemy.maxHp * 0.16);
        enemy.nextIntent = {
          kind: 'heal',
          val: hl,
          label: `💚 秘法治愈 +${hl}`,
          bg: 'rgba(27,67,50,0.9)',
          border: '#52b788',
        };
      } else if (kind === 'poison') {
        enemy.nextIntent = {
          kind: 'poison',
          val: Math.round(atk * 0.85),
          label: `🧪 剧毒喷吐 ${Math.round(atk * 0.85)}`,
          bg: 'rgba(90,24,154,0.9)',
          border: '#c77dff',
        };
      } else if (kind === 'burn') {
        enemy.nextIntent = {
          kind: 'burn',
          val: Math.round(atk * 1.05),
          label: `🔥 烈焰灼击 ${Math.round(atk * 1.05)}`,
          bg: 'rgba(155,34,38,0.9)',
          border: '#ff9e00',
        };
      } else if (kind === 'bleed') {
        enemy.nextIntent = {
          kind: 'bleed',
          val: Math.round(atk * 1.0),
          label: `🩸 撕裂爪击 ${Math.round(atk * 1.0)}`,
          bg: 'rgba(128,15,47,0.9)',
          border: '#ff758f',
        };
      } else if (kind === 'vuln') {
        enemy.nextIntent = {
          kind: 'vuln',
          val: Math.round(atk * 0.9),
          label: `💔 破甲诅咒 ${Math.round(atk * 0.9)}`,
          bg: 'rgba(106,4,15,0.9)',
          border: '#ffd166',
        };
      } else {
        enemy.nextIntent = {
          kind: 'attack',
          val: atk,
          label: `⚔️ 进攻 ${atk}`,
          bg: 'rgba(35,35,48,0.88)',
          border: '#f4a261',
        };
      }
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

    function healPlayer(amount) {
      if (amount <= 0) return;
      const p = state.player;
      const missing = p.maxHp - p.hp;
      const actual = Math.min(missing, amount);
      p.hp = Math.min(p.maxHp, p.hp + actual);
      spawnFloat(p.x, p.y - 44, `+${Math.round(amount)}`, '#52b788', 21);
      spawnBurst(p.x, p.y, '#52b788', 10);
      // 圣骑士被动：溢出治疗转为圣光护盾
      if (p.classId === 'paladin' && amount > missing) {
        const overflow = Math.round(amount - missing);
        if (overflow > 0) {
          p.shield += overflow;
          spawnFloat(p.x, p.y - 68, `圣盾 +${overflow}`, '#72efdd', 16);
        }
      }
    }

    function dealPlayerDamage(enemy, opts) {
      if (!enemy || enemy.hp <= 0) return 0;
      const p = state.player;
      const ps = p.passive;

      let raw = p.atk * (opts.mult || 1);
      if (opts.defToDmg) raw += p.def * opts.defToDmg;
      if (opts.shieldToDmg) raw += p.shield * opts.shieldToDmg;
      if (ps.hpToDmgPct) raw += p.maxHp * ps.hpToDmgPct;

      // 各类被动增伤
      let dmgMult = 1 + (ps.allDmgBonus || 0) + (computed.skillDmgBonus || 0);
      if (p.classId === 'heavy' && p.hp / p.maxHp < 0.6) {
        dmgMult += 0.22 + (ps.bonusLowHpDmg || 0);
      }
      if (p.classId === 'magic') {
        const hasStatus = enemy.statuses.burn > 0 || enemy.statuses.bleed > 0 || enemy.statuses.vuln > 0 || enemy.statuses.stun > 0;
        if (hasStatus) {
          dmgMult += 0.25;
          healPlayer(Math.round(p.maxHp * 0.06));
        }
      }
      if (p.classId === 'commander' && ps.minionAuraDmg) {
        dmgMult += state.minions.length * ps.minionAuraDmg;
      }
      if (opts.executePct && enemy.hp / enemy.maxHp <= opts.executePct) {
        dmgMult += opts.executeBonus || 0.4;
      }
      if (enemy.statuses.vuln > 0) {
        dmgMult *= 1.3;
      }
      if (p.statuses.fury > 0) {
        dmgMult *= 1.65;
      }

      raw *= dmgMult;

      // 破甲穿透
      const basePen = p.classId === 'spear' ? 0.25 : 0;
      const pen = Math.min(1, Math.max(basePen, opts.armorPen || 0, ps.armorPen || 0));
      const effDef = enemy.def * (1 - pen);
      let finalDmg = Math.max(4, raw - effDef * 0.72);

      // 暴击判定
      const critRate = p.crit + (opts.bonusCrit || 0) + (p.classId === 'commander' && ps.minionAuraDmg ? state.minions.length * 15 : 0);
      const isCrit = opts.forceCrit || p.statuses.fury > 0 || Math.random() * 100 < critRate;
      if (isCrit) {
        const critM = 1.55 + (ps.critMultBonus || 0);
        finalDmg *= critM;
        // 长矛骑士被动：暴击冷却 -1（每回合 1 次）
        if (p.classId === 'spear' && !state.critReducedThisTurn) {
          state.critReducedThisTurn = true;
          p.cooldowns = p.cooldowns.map((c) => Math.max(0, c - 1));
          spawnFloat(p.x, p.y - 72, '⚡破阵CD-1!', '#90e0ef', 15);
        }
        if (ps.cdResetChance && Math.random() < ps.cdResetChance) {
          p.cooldowns = [0, 0, 0];
          spawnFloat(p.x, p.y - 90, '✨冷却全清!', '#ffd166', 16);
        }
      }

      finalDmg = Math.max(3, Math.round(finalDmg * (0.95 + Math.random() * 0.1)));

      // 护盾扣除
      let dmgToHp = finalDmg;
      if (enemy.shield > 0 && !opts.ignoreShield && !ps.ignoreShield) {
        const absorbed = Math.min(enemy.shield, dmgToHp);
        enemy.shield -= absorbed;
        dmgToHp -= absorbed;
      }
      enemy.hp = Math.max(0, enemy.hp - dmgToHp);
      enemy.hitFlash = 0.22;
      setExpr(enemy, enemy.hp <= 0 ? 'dead' : 'hurt', 0.55);
      state.shake = Math.max(state.shake, isCrit ? 0.9 : 0.45);

      spawnFloat(
        enemy.x,
        enemy.y - 34,
        isCrit ? `💥${finalDmg}!` : `${finalDmg}`,
        isCrit ? '#ffd166' : '#ffffff',
        isCrit ? 26 : 21
      );
      spawnBurst(enemy.x, enemy.y, isCrit ? '#ffd166' : p.color, isCrit ? 16 : 9, isCrit ? 'slash' : 'dot');

      // 吸血
      const ls = (opts.lifesteal || 0) + (ps.lifesteal || 0) + (computed.gearLifesteal || 0);
      if (ls > 0 && finalDmg > 0) {
        healPlayer(Math.max(2, Math.round(finalDmg * ls)));
      }

      // 终极 Boss 二阶段检测
      if (enemy.isFinal && !state.finalPhase2 && enemy.hp > 0 && enemy.hp / enemy.maxHp <= 0.5) {
        state.finalPhase2 = true;
        enemy.shield += Math.round(enemy.maxHp * 0.16);
        Audio.bossRoar();
        state.shake = 1.4;
        spawnBurst(enemy.x, enemy.y, '#9d4edd', 28, 'ring');
        addLog('🔥 哈基米暗影皇血量跌破 50%！进入终焉二阶段：攻击大幅提升并展开暗影护盾！');
      }

      return finalDmg;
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
        // Boss 控制略微抗性但仍高概率生效
        enemy.statuses.stun = 1;
        enemy.statuses.stunType = eff.stunType || 'stun';
        spawnFloat(enemy.x, enemy.y - 76, eff.stunType === 'freeze' ? '❄️冻结!' : '💫眩晕!', '#72efdd', 18);
      }
    }

    // ---- 玩家执行行动：'basic' 或 skillIndex (0,1,2) ----
    async function executePlayerAction(actionType, skillIdx) {
      if (!state.running || state.phase !== 'player') return;
      const p = state.player;
      const ps = p.passive;

      if (actionType === 'skill') {
        if (p.cooldowns[skillIdx] > 0) return;
      }

      state.phase = 'animating';
      state.critReducedThisTurn = false;
      const primaryTarget = ensureValidTarget();
      if (callbacks.onUpdate) callbacks.onUpdate(state);

      if (actionType === 'basic') {
        const b = p.basic;
        setExpr(p, 'attack', 0.45);
        p.lunge = 58;
        Audio[b.sfx || 'slash']();
        await wait(140);
        const dmg = dealPlayerDamage(primaryTarget, {
          mult: b.mult,
          armorPen: b.armorPen || 0,
          defToDmg: b.defToDmg || 0,
          bonusCrit: b.bonusCrit || 0,
        });
        if (ps.basicBleed && primaryTarget.hp > 0) {
          primaryTarget.statuses.bleed = Math.max(primaryTarget.statuses.bleed, 2);
          primaryTarget.statuses.bleedDmg = Math.max(primaryTarget.statuses.bleedDmg || 0, Math.round(p.atk * 0.35));
        }
        if (ps.basicBurn && primaryTarget.hp > 0) {
          primaryTarget.statuses.burn = Math.max(primaryTarget.statuses.burn, 2);
          primaryTarget.statuses.burnDmg = Math.max(primaryTarget.statuses.burnDmg || 0, Math.round(p.atk * 0.35));
        }
        if (b.healPct) healPlayer(Math.round(p.maxHp * b.healPct));
        addLog(`⚔️ 你施放【${b.name}】，对 ${primaryTarget.name} 造成 ${dmg} 点伤害。`);
        p.lunge = 0;

        // 指挥官普攻触发 1 名侍从协击
        if (b.triggerMinion && state.minions.length > 0 && aliveEnemies().length > 0) {
          await wait(130);
          const m = state.minions[0];
          const tEnemy = ensureValidTarget();
          m.lunge = 45;
          Audio.pierce();
          const mMult = 0.55 * (1 + (ps.minionDmgBonus || 0));
          const mdmg = dealPlayerDamage(tEnemy, { mult: mMult });
          addLog(`🛡️ 侍从球发起协击，造成 ${mdmg} 点伤害！`);
          await wait(120);
          m.lunge = 0;
        }
      } else {
        // 主动技能
        const sk = p.skills[skillIdx];
        const eff = sk.effect;
        const baseCd = Math.max(1, sk.cd - (ps.cdReduce || 0));
        p.cooldowns[skillIdx] = baseCd;

        setExpr(p, eff.dmgMult ? 'attack' : 'cast', 0.55);
        Audio[eff.sfx || 'magic']();

        // 重骑士被动：释放主动技能获护盾
        if (p.classId === 'heavy' || ps.skillShieldPct > 0) {
          const shPct = (p.classId === 'heavy' ? 0.1 : 0) + (ps.skillShieldPct || 0);
          if (shPct > 0) {
            const g = Math.round(p.maxHp * shPct);
            p.shield += g;
            spawnFloat(p.x, p.y - 60, `护盾 +${g}`, '#72efdd', 16);
          }
        }

        // 自身增益/召唤/回血/净化
        if (eff.selfShieldPct) {
          const sh = Math.round(p.maxHp * eff.selfShieldPct);
          p.shield += sh;
          spawnFloat(p.x, p.y - 52, `🛡️护盾 +${sh}`, '#72efdd', 20);
          spawnBurst(p.x, p.y, '#72efdd', 14, 'ring');
        }
        if (eff.healPct) {
          healPlayer(Math.round(p.maxHp * eff.healPct));
        }
        if (eff.cleanse) {
          p.statuses.vuln = 0;
          p.statuses.burn = 0;
          p.statuses.bleed = 0;
          p.statuses.poison = 0;
          spawnFloat(p.x, p.y - 78, '✨净化负面!', '#fff3b0', 17);
        }
        if (eff.buff) {
          p.statuses[eff.buff.type] = Math.max(p.statuses[eff.buff.type] || 0, eff.buff.turns);
          spawnFloat(p.x, p.y - 72, eff.buff.type === 'thorns' ? '🌵荆棘反伤!' : '💨身轻如燕!', '#95d5b2', 17);
        }
        if (eff.summon) {
          const got = spawnMinions(eff.summon);
          addLog(`🚩 施放【${sk.name}】，召唤了 ${got} 名骑士侍从（当前 ${state.minions.length} 名）！`);
        }
        if (eff.reduceOtherCd) {
          p.cooldowns = p.cooldowns.map((c, i) => (i === skillIdx ? c : Math.max(0, c - eff.reduceOtherCd)));
        }

        // 盾卫反震脉冲
        if (eff.aoeDefPulse) {
          for (const e of aliveEnemies()) {
            dealPlayerDamage(e, { mult: 0.2, defToDmg: eff.aoeDefPulse });
          }
        }

        // 伤害结算
        if (eff.dmgMult) {
          p.lunge = eff.aoe ? 40 : 72;
          await wait(140);
          const targets = eff.aoe ? aliveEnemies() : [primaryTarget];
          const hits = eff.hits || 1;
          let totalDmg = 0;

          for (let h = 0; h < hits; h++) {
            const perHitMult = (eff.dmgMult + (eff.minionScaleAll ? state.minions.length * eff.minionScaleAll : 0)) / hits;
            for (const tEnemy of targets) {
              if (tEnemy.hp <= 0) continue;
              // 火焰引爆检测
              let extra = 0;
              if (eff.detonateBurn && tEnemy.statuses.burn > 0 && h === 0) {
                extra = eff.detonateBurn;
                spawnFloat(tEnemy.x, tEnemy.y - 75, '🔥烈焰引爆!', '#ff9e00', 20);
              }
              totalDmg += dealPlayerDamage(tEnemy, {
                mult: perHitMult + extra,
                armorPen: eff.armorPen || 0,
                ignoreShield: !!eff.ignoreShield,
                forceCrit: !!eff.forceCrit,
                executePct: eff.executePct || 0,
                executeBonus: eff.executeBonus || 0,
                lifesteal: eff.lifesteal || 0,
                shieldToDmg: h === 0 ? eff.shieldToDmg || 0 : 0,
                defToDmg: h === 0 ? eff.defToDmg || 0 : 0,
              });
              if (h === hits - 1) {
                applyEnemyDebuffs(tEnemy, eff);
              }
            }
            if (hits > 1 && h < hits - 1) {
              Audio[eff.sfx || 'pierce']();
              await wait(105);
            }
          }
          p.lunge = 0;
          addLog(`✨ 施放【${sk.name}】，总计造成 ${totalDmg} 点伤害！`);

          // 指挥官全军冲锋（每名侍从追加冲锋）
          if (eff.volleyMult && state.minions.length > 0 && aliveEnemies().length > 0) {
            for (const m of state.minions) {
              const tEnemy = ensureValidTarget();
              if (!tEnemy || tEnemy.hp <= 0) break;
              await wait(110);
              m.lunge = 52;
              Audio.pierce();
              const mult = eff.volleyMult * (1 + (ps.minionDmgBonus || 0));
              const mdmg = dealPlayerDamage(tEnemy, { mult, forceCrit: !!eff.forceCrit });
              addLog(`📯 侍从冲锋命中 ${tEnemy.name}，造成 ${mdmg} 点伤害！`);
              await wait(90);
              m.lunge = 0;
            }
          }
        } else if (!eff.summon) {
          addLog(`✨ 施放了【${sk.name}】！`);
        }

        // 5阶随机减冷却被动
        if (ps.cdResetChance && Math.random() < ps.cdResetChance) {
          p.cooldowns = p.cooldowns.map((c) => Math.max(0, c - 1));
          spawnFloat(p.x, p.y - 88, '⚡瞬发祝福 CD-1', '#ffd166', 15);
        }
      }

      // 本回合狂暴药剂消耗
      p.statuses.fury = 0;

      // 指挥官回合末所有侍从自动追击
      if (p.classId === 'commander' && state.minions.length > 0 && aliveEnemies().length > 0) {
        await wait(160);
        for (const m of state.minions) {
          const tEnemy = ensureValidTarget();
          if (!tEnemy || tEnemy.hp <= 0) break;
          m.lunge = 38;
          Audio.slash();
          const mMult = 0.42 * (1 + (ps.minionDmgBonus || 0));
          dealPlayerDamage(tEnemy, { mult: mMult });
          await wait(90);
          m.lunge = 0;
        }
      }

      // 玩家回合末被动回血 & 自动全体灼烧
      const regenPct = (p.classId === 'paladin' ? 0.07 : 0) + (ps.turnRegenPct || 0);
      if (regenPct > 0 && p.hp > 0 && aliveEnemies().length > 0) {
        healPlayer(Math.round(p.maxHp * regenPct));
      }
      if (ps.turnAoeBurn && aliveEnemies().length > 0) {
        for (const e of aliveEnemies()) {
          e.statuses.burn = Math.max(e.statuses.burn, 2);
          e.statuses.burnDmg = Math.max(e.statuses.burnDmg || 0, Math.round(p.atk * 0.45));
        }
      }
      if (ps.autoSummon && p.classId === 'commander') {
        spawnMinions(1);
      }

      if (checkVictory()) return;
      await wait(240);
      await executeEnemyTurn();
    }

    // ---- 敌方回合 ----
    async function executeEnemyTurn() {
      state.phase = 'enemy';
      const p = state.player;
      const ps = p.passive;

      // 先结算敌方身上的持续伤害（灼烧/流血）
      for (const e of aliveEnemies()) {
        if (e.statuses.burn > 0) {
          const bd = e.statuses.burnDmg || Math.round(p.atk * 0.38);
          e.hp = Math.max(0, e.hp - bd);
          e.statuses.burn--;
          spawnFloat(e.x, e.y - 38, `🔥-${bd}`, '#ff9e00', 18);
          spawnBurst(e.x, e.y, '#ff9e00', 7);
          await wait(140);
        }
        if (e.hp > 0 && e.statuses.bleed > 0) {
          const bld = e.statuses.bleedDmg || Math.round(p.atk * 0.38);
          e.hp = Math.max(0, e.hp - bld);
          e.statuses.bleed--;
          spawnFloat(e.x, e.y - 46, `🩸-${bld}`, '#e63946', 18);
          spawnBurst(e.x, e.y, '#e63946', 7);
          await wait(140);
        }
      }

      if (checkVictory()) return;

      // 每个存活敌人按头顶意图行动
      for (const e of aliveEnemies()) {
        if (e.statuses.stun > 0) {
          e.statuses.stun--;
          spawnFloat(e.x, e.y - 44, e.statuses.stunType === 'freeze' ? '❄️被冻结!' : '💫眩晕跳过!', '#72efdd', 18);
          addLog(`💫 ${e.name} 被控制，本回合无法行动！`);
          rollIntent(e);
          await wait(260);
          continue;
        }

        const intent = e.nextIntent;
        setExpr(e, 'attack', 0.45);

        if (intent.kind === 'shield') {
          e.shield += intent.val;
          Audio.shield();
          spawnFloat(e.x, e.y - 45, `🛡️+${intent.val}`, '#72efdd', 19);
          spawnBurst(e.x, e.y, '#72efdd', 12, 'ring');
          addLog(`🛡️ ${e.name} 展开护盾 +${intent.val}。`);
        } else if (intent.kind === 'heal') {
          const actual = Math.min(e.maxHp - e.hp, intent.val);
          e.hp += actual;
          Audio.heal();
          spawnFloat(e.x, e.y - 45, `💚+${actual}`, '#52b788', 19);
          addLog(`💚 ${e.name} 施展治愈回复 ${actual} 生命。`);
        } else {
          // 攻击类意图
          e.lunge = -60;
          await wait(140);

          // 闪避判定
          const dodgeChance = Math.min(68, p.dodge + (ps.dodgeBonus || 0) + (p.statuses.evade > 0 ? 32 : 0));
          if (Math.random() * 100 < dodgeChance) {
            Audio.pierce();
            spawnFloat(p.x, p.y - 45, '💨闪避!', '#90e0ef', 22);
            addLog(`💨 你灵巧闪避了 ${e.name} 的【${intent.label}】！`);
            // 闪避反击被动
            if (ps.dodgeCounter) {
              await wait(110);
              const cdmg = dealPlayerDamage(e, { mult: ps.dodgeCounter });
              addLog(`⚡ 闪避反击！刺伤 ${e.name} 造成 ${cdmg} 点伤害！`);
            }
          } else {
            let dmg = intent.val;
            if (p.statuses.vuln > 0) dmg *= 1.25;
            // 指挥官侍从减伤
            if (p.classId === 'commander' && state.minions.length > 0) {
              const dr = Math.min(0.4, state.minions.length * 0.1);
              dmg *= 1 - dr;
            }
            // 防御减伤
            dmg = Math.max(3, Math.round(dmg - p.def * 0.72));

            let remain = dmg;
            if (p.shield > 0) {
              const abs = Math.min(p.shield, remain);
              p.shield -= abs;
              remain -= abs;
            }
            p.hp = Math.max(0, p.hp - remain);
            p.hitFlash = 0.25;
            setExpr(p, p.hp <= 0 ? 'dead' : 'hurt', 0.55);
            state.shake = Math.max(state.shake, intent.kind === 'heavy' || intent.kind === 'ultimate' ? 1.0 : 0.5);
            Audio.hurt();

            spawnFloat(
              p.x,
              p.y - 36,
              remain > 0 ? `-${remain}` : `🛡️格挡(${dmg})`,
              remain > 0 ? '#ff4d6d' : '#72efdd',
              remain > 0 ? 23 : 18
            );
            spawnBurst(p.x, p.y, '#ff4d6d', 10);
            addLog(`💥 ${e.name} 发动攻击，造成 ${dmg} 伤害（实际扣血 ${remain}）。`);

            // 负面状态附加
            if (intent.kind === 'poison') {
              p.statuses.poison = 2;
              spawnFloat(p.x, p.y - 62, '🧪中毒', '#c77dff', 15);
            } else if (intent.kind === 'burn') {
              p.statuses.burn = 2;
              spawnFloat(p.x, p.y - 62, '🔥灼烧', '#ff9e00', 15);
            } else if (intent.kind === 'bleed') {
              p.statuses.bleed = 2;
              spawnFloat(p.x, p.y - 62, '🩸流血', '#e63946', 15);
            } else if (intent.kind === 'vuln') {
              p.statuses.vuln = 2;
              spawnFloat(p.x, p.y - 62, '💔破甲', '#ffd166', 15);
            }

            // 盾卫反伤 & 荆棘反伤
            let reflect = 0;
            if (p.classId === 'shield') {
              reflect += Math.round(p.def * (1.6 + (ps.defReflectBonus || 0)));
            }
            const thornPct = (p.statuses.thorns > 0 ? 0.45 + (ps.thornsBonus || 0) : 0) + (ps.permanentThorns || 0);
            if (thornPct > 0) {
              reflect += Math.round(dmg * thornPct);
            }
            if (reflect > 0 && e.hp > 0) {
              e.hp = Math.max(0, e.hp - reflect);
              e.hitFlash = 0.2;
              spawnFloat(e.x, e.y - 42, `🌵反伤 ${reflect}`, '#52b788', 19);
              addLog(`🌵 钢铁荆棘反弹 ${reflect} 点伤害给 ${e.name}！`);
            }

            // 致命伤免死复活被动
            if (p.hp <= 0 && ps.cheatDeath && !state.cheatDeathUsed) {
              state.cheatDeathUsed = true;
              p.hp = Math.round(p.maxHp * 0.6);
              p.shield += Math.round(p.maxHp * 0.35);
              Audio.heal();
              spawnFloat(p.x, p.y - 64, '🌟不灭复活!', '#ffd166', 24);
              spawnBurst(p.x, p.y, '#ffd166', 24, 'ring');
              addLog('🌟 触发传奇被动【不灭复活】！锁血重生并获得巨额圣盾！');
            }
          }
          e.lunge = 0;
        }

        // 敌人状态倒计时 & 刷新下回合意图
        if (e.statuses.vuln > 0) e.statuses.vuln--;
        rollIntent(e);
        if (callbacks.onUpdate) callbacks.onUpdate(state);

        if (checkVictory()) return;
        if (p.hp <= 0) {
          triggerDefeat();
          return;
        }
        await wait(260);
      }

      // 玩家回合开始前的持续毒/烧伤结算
      if (p.statuses.poison > 0) {
        const pd = Math.max(4, Math.round(p.maxHp * 0.06));
        p.hp = Math.max(1, p.hp - pd);
        p.statuses.poison--;
        spawnFloat(p.x, p.y - 46, `🧪-${pd}`, '#c77dff', 17);
      }
      if (p.statuses.burn > 0) {
        const bd = Math.max(4, Math.round(p.maxHp * 0.06));
        p.hp = Math.max(1, p.hp - bd);
        p.statuses.burn--;
        spawnFloat(p.x, p.y - 46, `🔥-${bd}`, '#ff9e00', 17);
      }
      if (p.statuses.bleed > 0) {
        const bld = Math.max(4, Math.round(p.maxHp * 0.06));
        p.hp = Math.max(1, p.hp - bld);
        p.statuses.bleed--;
        spawnFloat(p.x, p.y - 46, `🩸-${bld}`, '#e63946', 17);
      }

      // 状态 & 冷却递减，开启下一玩家回合
      if (p.statuses.vuln > 0) p.statuses.vuln--;
      if (p.statuses.thorns > 0) p.statuses.thorns--;
      if (p.statuses.evade > 0) p.statuses.evade--;
      p.cooldowns = p.cooldowns.map((c) => Math.max(0, c - 1));

      // 每回合自动护盾（盾卫/被动）
      const turnSh = (p.classId === 'shield' ? 0.12 : 0) + (ps.turnShieldPct || 0);
      if (turnSh > 0) {
        const g = Math.round(p.maxHp * turnSh);
        p.shield += g;
        spawnFloat(p.x, p.y - 54, `🛡️+${g}`, '#72efdd', 16);
      }

      state.turn++;
      state.phase = 'player';
      ensureValidTarget();
      if (callbacks.onUpdate) callbacks.onUpdate(state);
    }

    // ---- 战斗中使用炼金药水（不消耗回合！） ----
    function usePotion(potionId) {
      if (!state.running || state.phase !== 'player') return false;
      if (!runState.potions[potionId] || runState.potions[potionId] <= 0) return false;
      const p = state.player;
      runState.potions[potionId]--;

      if (potionId === 'heal') {
        Audio.heal();
        healPlayer(Math.round(p.maxHp * 0.45));
        addLog('🧪 饮用【生命药水】，回复大量生命（不消耗回合）！');
      } else if (potionId === 'shield') {
        Audio.shield();
        const sh = Math.round(p.maxHp * 0.4);
        p.shield += sh;
        spawnFloat(p.x, p.y - 52, `🛡️护盾 +${sh}`, '#72efdd', 21);
        spawnBurst(p.x, p.y, '#72efdd', 14, 'ring');
        addLog(`🛡️ 使用【铁壁合剂】，获得 ${sh} 点护盾！`);
      } else if (potionId === 'haste') {
        Audio.magic();
        p.cooldowns = p.cooldowns.map((c) => Math.max(0, c - 2));
        spawnFloat(p.x, p.y - 56, '⏳全技能CD-2!', '#ffd166', 20);
        addLog('⏳ 捏碎【迅捷沙漏】，所有技能冷却 -2 回合！');
      } else if (potionId === 'fury') {
        Audio.horn();
        p.statuses.fury = 1;
        spawnFloat(p.x, p.y - 56, '🔥本回合必爆+65%!', '#ff5400', 20);
        spawnBurst(p.x, p.y, '#ff5400', 14, 'ring');
        addLog('🔥 饮用【狂战药剂】，本回合攻击必爆且伤害 +65%！');
      }

      if (callbacks.onUpdate) callbacks.onUpdate(state);
      return true;
    }

    function checkVictory() {
      if (aliveEnemies().length === 0 && state.phase !== 'won') {
        state.phase = 'won';
        setExpr(state.player, 'victory', 5);
        Audio.victory();
        const totalGold = state.enemies.reduce((s, e) => s + e.gold, 0);
        spawnBurst(state.player.x, state.player.y, '#ffd166', 24);
        addLog(`🏆 关卡胜利！缴获金币 +${totalGold}！`);
        if (callbacks.onUpdate) callbacks.onUpdate(state);
        setTimeout(() => {
          if (state.running && callbacks.onVictory) callbacks.onVictory(totalGold);
        }, Math.max(350, 750 / state.speed));
        return true;
      }
      return false;
    }

    function triggerDefeat() {
      state.phase = 'lost';
      setExpr(state.player, 'dead', 10);
      Audio.defeat();
      addLog('💀 骑士力竭倒下……金币和装备完整保留，随时重整旗鼓再战！');
      if (callbacks.onUpdate) callbacks.onUpdate(state);
      setTimeout(() => {
        if (state.running && callbacks.onDefeat) callbacks.onDefeat();
      }, 650);
    }

    // ---- 动画主循环 ----
    let rafId = null;
    let lastTs = performance.now();
    let elapsed = 0;

    function loop(ts) {
      if (!state.running) return;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      elapsed += dt;

      // 更新震动、闪白、表情倒计时、死亡渐隐
      if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 3.5);
      if (state.player.hitFlash > 0) state.player.hitFlash = Math.max(0, state.player.hitFlash - dt);
      if (state.player.exprTimer > 0) {
        state.player.exprTimer -= dt;
        if (state.player.exprTimer <= 0 && state.phase !== 'won' && state.phase !== 'lost') {
          state.player.expr = state.player.hp / state.player.maxHp < 0.3 ? 'lowhp' : 'normal';
        }
      }

      state.enemies.forEach((e) => {
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.exprTimer > 0) {
          e.exprTimer -= dt;
          if (e.exprTimer <= 0 && e.hp > 0) e.expr = 'normal';
        }
        if (e.hp <= 0 && e.deadAlpha > 0) {
          e.deadAlpha = Math.max(0, e.deadAlpha - dt * 2.2);
        }
      });

      // 粒子与飘字物理
      for (let i = state.particles.length - 1; i >= 0; i--) {
        const pt = state.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 180 * dt;
        pt.life -= dt;
        if (pt.life <= 0) state.particles.splice(i, 1);
      }
      for (let i = state.floats.length - 1; i >= 0; i--) {
        const f = state.floats[i];
        f.y += f.vy * dt;
        f.life -= dt;
        if (f.life <= 0) state.floats.splice(i, 1);
      }

      Renderer.renderBattleFrame(ctx, canvas.width, canvas.height, state, elapsed);
      rafId = requestAnimationFrame(loop);
    }

    rafId = requestAnimationFrame(loop);

    // 点击画布切换锁定目标敌人
    function onCanvasClick(ev) {
      const rect = canvas.getBoundingClientRect();
      const mx = ((ev.clientX - rect.left) / rect.width) * canvas.width;
      const my = ((ev.clientY - rect.top) / rect.height) * canvas.height;
      state.enemies.forEach((e, idx) => {
        if (e.hp <= 0) return;
        const rad = 46 * (e.size || 1);
        const dist = Math.hypot(mx - e.x, my - e.y);
        if (dist <= rad) {
          state.selectedEnemy = idx;
          Audio.click();
          if (callbacks.onUpdate) callbacks.onUpdate(state);
        }
      });
    }
    canvas.addEventListener('click', onCanvasClick);

    return {
      state,
      executePlayerAction,
      usePotion,
      setSpeed(sp) {
        state.speed = sp;
      },
      destroy() {
        state.running = false;
        if (rafId) cancelAnimationFrame(rafId);
        canvas.removeEventListener('click', onCanvasClick);
      },
    };
  }

  return { createBattle };
})();
