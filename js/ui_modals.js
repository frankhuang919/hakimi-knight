// 哈基米骑士 - 全部独立弹窗 UI 模块（星盘 / 存档码 / 军械库 / 血统晋升 / 铁匠铺强化重铸 / 奇遇事件 / 地图 / 圣殿典籍 / 通关结算 / 技能圣殿）
window.Hakimi = window.Hakimi || {};

window.Hakimi.createUIModals = function (appCtx) {
  const {
    CLASSES, CLASS_ORDER, CHAPTERS, CHAPTER_LORE, RARITIES, EQUIP_SLOTS, POTIONS,
    Loot, Audio, Renderer, Battle, ItemIcons, Events, PlayerStats,
    getEvolutionChoices, xpForNextLevel,
  } = window.Hakimi;
  const {
    stageIndexToCoords, formatStatBrief, formatStatDeltaHtml,
    getSkillUpgradeCost, calcTotalSpentSp, loadRun,
  } = PlayerStats;
  const {
    $, saveRun, saveCodex, updateTopBar, renderBattleControls,
    startStage, grantExperience, hideTooltip, isSanctumUnlocked,
    getNextStageNum, openPrologueCinema, closeAllModals,
  } = appCtx;

  let selectedAstNodeId = 'ast_atk';
  function openAstrolabeModal() {
    Audio.click();
    renderAstrolabeModal();
    $('modal-astrolabe').classList.remove('hidden');
  }

  function renderAstrolabeModal() {
    const nodes = window.Hakimi.ASTROLABE_NODES || [];
    if (!appCtx.getCodex().astrolabe) appCtx.getCodex().astrolabe = {};
    const shards = appCtx.getCodex().starShards || 0;
    const totalLv = nodes.reduce((s, n) => s + (appCtx.getCodex().astrolabe[n.id] || 0), 0);
    const maxTotal = nodes.reduce((s, n) => s + n.maxLv, 0);
    $('astrolabe-shards').textContent = `星辰碎片 ${shards}`;
    $('astrolabe-summary').textContent = `已点亮星核等级：${totalLv} / ${maxTotal}（星盘加成永久跨局生效，战败亦得碎片，支持免费洗点返还！）`;

    // 绘制连线星图 Canvas
    const canvas = $('astrolabe-canvas');
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const W = canvas.width, H = canvas.height;
      ctx.clearRect(0, 0, W, H);
      // 双层星轨圆环
      ctx.save();
      ctx.strokeStyle = 'rgba(212, 175, 55, 0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(W / 2, H / 2, W * 0.39, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([6, 6]);
      ctx.beginPath(); ctx.arc(W / 2, H / 2, W * 0.22, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      // 7 外环星位连至中枢 + 相邻连线
      const center = nodes.find((n) => n.id === 'ast_pen');
      const outer = nodes.filter((n) => n.id !== 'ast_pen');
      outer.forEach((n, i) => {
        const nxt = outer[(i + 1) % outer.length];
        const litA = (appCtx.getCodex().astrolabe[n.id] || 0) > 0;
        const litB = (appCtx.getCodex().astrolabe[nxt.id] || 0) > 0;
        ctx.strokeStyle = litA && litB ? 'rgba(255, 209, 102, 0.72)' : 'rgba(180, 165, 210, 0.2)';
        ctx.lineWidth = litA && litB ? 2.4 : 1.2;
        ctx.beginPath();
        ctx.moveTo((n.x / 100) * W, (n.y / 100) * H);
        ctx.lineTo((nxt.x / 100) * W, (nxt.y / 100) * H);
        ctx.stroke();
        if (center) {
          const litC = (appCtx.getCodex().astrolabe[center.id] || 0) > 0;
          ctx.strokeStyle = litA && litC ? 'rgba(199, 125, 255, 0.78)' : 'rgba(180, 165, 210, 0.14)';
          ctx.beginPath();
          ctx.moveTo((n.x / 100) * W, (n.y / 100) * H);
          ctx.lineTo((center.x / 100) * W, (center.y / 100) * H);
          ctx.stroke();
        }
      });
      ctx.restore();
    }

    const layer = $('astrolabe-nodes-layer');
    layer.innerHTML = '';
    nodes.forEach((n) => {
      const lv = appCtx.getCodex().astrolabe[n.id] || 0;
      const btn = document.createElement('button');
      btn.className = 'ast-star-btn' + (lv > 0 ? ' lit' : '') + (n.id === selectedAstNodeId ? ' selected' : '');
      btn.style.left = `${n.x}%`;
      btn.style.top = `${n.y}%`;
      btn.style.setProperty('--sc', n.color);
      btn.innerHTML = `<span class="ast-star-ico">${n.icon}</span><span class="ast-star-lv">${lv}/${n.maxLv}</span>`;
      btn.onclick = () => {
        selectedAstNodeId = n.id;
        Audio.click();
        renderAstrolabeModal();
      };
      layer.appendChild(btn);
    });

    const cur = nodes.find((n) => n.id === selectedAstNodeId) || nodes[0];
    const curLv = appCtx.getCodex().astrolabe[cur.id] || 0;
    const isMax = curLv >= cur.maxLv;
    const cost = window.Hakimi.getAstrolabeCost ? window.Hakimi.getAstrolabeCost(cur, curLv) : 15;
    const canBuy = !isMax && shards >= cost;

    const activeSummary = nodes
      .filter((n) => (appCtx.getCodex().astrolabe[n.id] || 0) > 0)
      .map((n) => `${n.icon} <b>${n.name}</b> Lv.${appCtx.getCodex().astrolabe[n.id]}`)
      .join(' ｜ ') || '尚未点亮任何星位，点击星图升级永久强化！';

    const coreMaxed = window.Hakimi.isAstrolabeCoreMaxed ? window.Hakimi.isAstrolabeCoreMaxed(appCtx.getCodex().astrolabe) : totalLv >= maxTotal;
    const emberLv = appCtx.getCodex().astrolabe.ast_ember || 0;
    const emberCost = window.Hakimi.ASTROLABE_EMBER_COST || 30;
    const canBuyEmber = coreMaxed && shards >= emberCost;
    const emberHtml = coreMaxed
      ? `
        <div class="ast-ember-box">
          <div class="ast-ember-head"><span>◆ 终局无限节点 · 星穹余烬</span><span>当前 Lv.${emberLv}（攻/血 +${emberLv * 2}%）</span></div>
          <div class="ast-ember-desc">8 大星核已圆满！消耗多余碎片无限淬炼星穹余烬（每次 +2% 全攻与 +2% 最大生命，支持免费洗点全额返还）。</div>
          <button id="btn-ast-ember" class="btn btn-sm ${canBuyEmber ? 'btn-gold' : 'btn-muted'}" ${canBuyEmber ? '' : 'disabled'}>
            ${canBuyEmber ? `淬炼星穹余烬 Lv.${emberLv + 1}（消耗 ${emberCost} 碎片）` : `需 ${emberCost} 碎片（当前 ${shards}）`}
          </button>
        </div>
      `
      : `<div class="ast-ember-box"><div class="ast-ember-head"><span>◇ 终局无限节点 · 星穹余烬</span><span>${totalLv} / ${maxTotal}</span></div><div class="ast-ember-desc">点满全部 8 颗星核（40/40）后解锁无限叠层淬炼，多余星辰碎片永不浪费！</div></div>`;

    $('astrolabe-inspector').innerHTML = `
      <div class="ast-ins-title">${cur.icon} ${cur.name}</div>
      <div class="ast-ins-lv">当前等级：Lv.${curLv} / ${cur.maxLv} ${isMax ? '· 圆满' : ''}</div>
      <div class="ast-ins-desc">${cur.desc}</div>
      <button id="btn-ast-upgrade" class="btn ${canBuy ? 'btn-gold' : 'btn-muted'}" ${canBuy ? '' : 'disabled'}>
        ${isMax ? '◆ 星位已满级' : canBuy ? `点亮至 Lv.${curLv + 1}（消耗 ${cost} 星辰碎片）` : `星辰碎片不足（需 ${cost}，当前 ${shards}）`}
      </button>
      ${emberHtml}
      <div class="ast-bonus-list"><b>当前已激活星盘总览：</b><br>${activeSummary}${emberLv > 0 ? ` ｜ ◆ <b>星穹余烬</b> Lv.${emberLv}` : ''}</div>
    `;

    const upBtn = $('btn-ast-upgrade');
    if (upBtn && canBuy) {
      upBtn.onclick = () => {
        appCtx.getCodex().starShards -= cost;
        appCtx.getCodex().astrolabe[cur.id] = curLv + 1;
        saveCodex();
        Audio.ascend();
        if (appCtx.getRunState()) {
          updateTopBar();
          if (appCtx.getBattle() && appCtx.getBattle().syncAppearance) appCtx.getBattle().syncAppearance(appCtx.getRunState());
        }
        renderAstrolabeModal();
      };
    }

    const emberBtn = $('btn-ast-ember');
    if (emberBtn && canBuyEmber) {
      emberBtn.onclick = () => {
        appCtx.getCodex().starShards -= emberCost;
        appCtx.getCodex().astrolabe.ast_ember = emberLv + 1;
        saveCodex();
        Audio.ascend();
        if (appCtx.getRunState()) {
          updateTopBar();
          if (appCtx.getBattle() && appCtx.getBattle().syncAppearance) appCtx.getBattle().syncAppearance(appCtx.getRunState());
        }
        renderAstrolabeModal();
      };
    }

    const resetBtn = $('btn-astrolabe-reset');
    if (resetBtn) {
      resetBtn.disabled = totalLv === 0 && emberLv === 0;
      resetBtn.onclick = () => {
        let refund = 0;
        nodes.forEach((n) => {
          const l = appCtx.getCodex().astrolabe[n.id] || 0;
          for (let k = 0; k < l; k++) {
            refund += window.Hakimi.getAstrolabeCost ? window.Hakimi.getAstrolabeCost(n, k) : 15;
          }
          appCtx.getCodex().astrolabe[n.id] = 0;
        });
        if (appCtx.getCodex().astrolabe.ast_ember > 0) {
          refund += appCtx.getCodex().astrolabe.ast_ember * emberCost;
          appCtx.getCodex().astrolabe.ast_ember = 0;
        }
        appCtx.getCodex().starShards = (appCtx.getCodex().starShards || 0) + refund;
        saveCodex();
        Audio.coin();
        if (appCtx.getRunState()) {
          updateTopBar();
          if (appCtx.getBattle() && appCtx.getBattle().syncAppearance) appCtx.getBattle().syncAppearance(appCtx.getRunState());
        }
        renderAstrolabeModal();
      };
    }
  }


  function openSaveCodeModal() {
    Audio.click();
    const code = PlayerStats.encodeSaveCode(appCtx.getCodex(), appCtx.getRunState());
    const expEl = $('savecode-export-area');
    const impEl = $('savecode-import-area');
    const copyMsg = $('savecode-copy-msg');
    const impMsg = $('savecode-import-msg');
    const sumEl = $('savecode-summary');
    if (expEl) expEl.value = code;
    if (impEl) impEl.value = '';
    if (copyMsg) { copyMsg.textContent = '◆ 已同步保存当前战斗进度'; copyMsg.classList.remove('is-err'); }
    if (impMsg) { impMsg.textContent = ''; impMsg.classList.remove('is-err'); }
    const activeRun = appCtx.getRunState() || loadRun();
    if (sumEl) {
      if (activeRun && CLASSES[activeRun.classId]) {
        const stInfo = stageIndexToCoords(activeRun.currentStage || 0);
        sumEl.textContent = `已封存：${CLASSES[activeRun.classId].name} Lv.${activeRun.level || 1}（第 ${stInfo.chapterIdx + 1}-${stInfo.groupIdx * 4 + stInfo.stageIdx + 1} 关入口，导入后从本关满血重战）｜ 通关 ${appCtx.getCodex().wins || 0} 次 ｜ 星辰碎片 ${appCtx.getCodex().starShards || 0}`;
      } else {
        sumEl.textContent = `已封存局外进度：通关 ${appCtx.getCodex().wins || 0} 次 ｜ 星辰碎片 ${appCtx.getCodex().starShards || 0} ｜ 神器 ${appCtx.getCodex().artifactsFound.length} 件`;
      }
    }
    $('modal-savecode').classList.remove('hidden');
  }

  // ---- 穿戴 / 卸下 / 丢弃 / 一键穿最强 / 6槽装备与6格饰品圣柜 ----
  const MAX_ACC = window.Hakimi.MAX_ACCESSORIES || 6;

  function syncBattleEquipment(rs) {
    if (appCtx.getBattle()) {
      const fresh = window.Hakimi.computePlayerStats(rs);
      appCtx.getBattle().state.player.gearActiveSkills = fresh.gearActiveSkills;
      appCtx.getBattle().state.player.gearCooldowns = fresh.gearActiveSkills.map(() => 0);
      if (appCtx.getBattle().syncAppearance) appCtx.getBattle().syncAppearance(rs);
      renderBattleControls(appCtx.getBattle().state);
    }
  }

  function unequipSlot(slot) {
    const rs = appCtx.getRunState();
    if (!rs || !rs.equipped || !rs.equipped[slot]) return;
    const old = rs.equipped[slot];
    rs.equipped[slot] = null;
    rs.bag.unshift(old);
    selectedBagUid = old.uid;
    Audio.click();
    saveRun();
    syncBattleEquipment(rs);
    if (rs.bag.length > Loot.getBagCapacity(rs)) {
      openBagOverflowModal(() => { renderEquipModal(); updateTopBar(); });
    }
  }

  function unequipAccessory(uid) {
    const rs = appCtx.getRunState();
    if (!rs || !rs.accessories) return;
    const idx = rs.accessories.findIndex((a) => a.uid === uid);
    if (idx < 0) return;
    const old = rs.accessories.splice(idx, 1)[0];
    rs.bag.unshift(old);
    selectedBagUid = old.uid;
    Audio.click();
    saveRun();
    syncBattleEquipment(rs);
    if (rs.bag.length > Loot.getBagCapacity(rs)) {
      openBagOverflowModal(() => { renderEquipModal(); updateTopBar(); });
    }
  }

  function sellAccessoryEquipped(uid) {
    const rs = appCtx.getRunState();
    if (!rs || !rs.accessories) return;
    const idx = rs.accessories.findIndex((a) => a.uid === uid);
    if (idx < 0) return;
    const item = rs.accessories.splice(idx, 1)[0];
    rs.gold += item.sell || 25;
    rs.dust = (rs.dust || 0) + Loot.getDustYield(item);
    Audio.coin();
    saveRun();
    syncBattleEquipment(rs);
  }

  function equipAccessoryFromBag(uid) {
    const rs = appCtx.getRunState();
    if (!rs) return;
    const idx = rs.bag.findIndex((i) => i.uid === uid);
    if (idx < 0) return;
    const item = rs.bag.splice(idx, 1)[0];
    if (!rs.accessories) rs.accessories = [];
    // v29.2：饰品佩戴无上限（∞）
    rs.accessories.push(item);
    Audio.shield();
    saveRun();
    syncBattleEquipment(rs);
  }

  function equipItemFromBag(uid) {
    const rs = appCtx.getRunState();
    const idx = rs.bag.findIndex((i) => i.uid === uid);
    if (idx < 0) return;
    if (rs.bag[idx].kind === 'accessory') {
      equipAccessoryFromBag(uid);
      return;
    }
    const item = rs.bag.splice(idx, 1)[0];
    const old = rs.equipped[item.slot];
    if (old) rs.bag.unshift(old);
    rs.equipped[item.slot] = item;
    Audio.shield();
    saveRun();
    syncBattleEquipment(rs);
    if (rs.bag.length > Loot.getBagCapacity(rs)) {
      openBagOverflowModal(() => { renderEquipModal(); updateTopBar(); });
    }
  }

  function sellItemFromBag(uid) {
    const rs = appCtx.getRunState();
    const idx = rs.bag.findIndex((i) => i.uid === uid);
    if (idx < 0) return;
    const item = rs.bag.splice(idx, 1)[0];
    rs.gold += item.sell || 15;
    rs.dust = (rs.dust || 0) + Loot.getDustYield(item);
    Audio.coin();
    saveRun();
  }

  function discardItemFromBag(uid) {
    const rs = appCtx.getRunState();
    const idx = rs.bag.findIndex((i) => i.uid === uid);
    if (idx < 0) return;
    rs.bag.splice(idx, 1);
    Audio.click();
    saveRun();
  }

  // ---- 背包超载强制整理弹窗（容量不足时必须出售/丢弃/穿戴至 <= 上限方可继续） ----
  let overflowOnDone = null;
  function checkBagOverflow(onResolved) {
    const rs = appCtx.getRunState();
    if (!rs) { if (onResolved) onResolved(); return false; }
    const cap = Loot.getBagCapacity(rs);
    if ((rs.bag || []).length > cap) {
      openBagOverflowModal(onResolved);
      return true;
    }
    if (onResolved) onResolved();
    return false;
  }

  function openBagOverflowModal(onResolved) {
    overflowOnDone = onResolved || null;
    renderBagOverflowModal();
    $('modal-bag-overflow').classList.remove('hidden');
  }

  function renderBagOverflowModal() {
    const rs = appCtx.getRunState();
    if (!rs) return;
    const cap = Loot.getBagCapacity(rs);
    const cur = rs.bag.length;
    const over = Math.max(0, cur - cap);
    const bp = rs.equipped && rs.equipped.backpack;
    const bpName = bp ? `[${RARITIES[bp.rarity].name}] ${bp.name}` : '未装备背包（基础 4 格）';
    $('overflow-summary-bar').innerHTML = over > 0
      ? `当前背包：<b>${bpName}</b> ｜ 容量 <b>${cur} / ${cap}</b> 格 ｜ <span style="color:#ff6b7a"><b>超载 ${over} 件</b>（请穿戴、出售或丢弃多余道具）</span>`
      : `当前背包：<b>${bpName}</b> ｜ 容量 <b>${cur} / ${cap}</b> 格 ｜ <span style="color:#e6c67c"><b>已整理完毕，可继续征途</b></span>`;

    const doneBtn = $('btn-overflow-done');
    doneBtn.disabled = over > 0;
    doneBtn.textContent = over > 0 ? `还需清理 ${over} 件` : '整理完毕 · 继续征途';
    doneBtn.onclick = () => {
      if (rs.bag.length > Loot.getBagCapacity(rs)) return;
      Audio.click();
      $('modal-bag-overflow').classList.add('hidden');
      const cb = overflowOnDone;
      overflowOnDone = null;
      if (cb) cb();
    };

    const grid = $('overflow-grid');
    grid.innerHTML = '';
    rs.bag.forEach((item) => {
      const r = RARITIES[item.rarity] || RARITIES.iron;
      const isAcc = item.kind === 'accessory';
      const slotInfo = isAcc ? { name: '饰品' } : (EQUIP_SLOTS.find((s) => s.id === item.slot) || { name: item.slot });
      const dustGain = Loot.getDustYield(item);
      const sellGold = item.sell || 15;
      const card = document.createElement('div');
      card.className = 'overflow-item-card' + (item.isArtifact ? ' is-artifact' : '');
      card.style.borderColor = r.color;
      const bpHint = item.slot === 'backpack' ? ` · 容量 ${Loot.getBackpackSlots(item)} 格` : '';
      card.innerHTML = `
        <div class="ov-top">
          ${ItemIcons.renderImgHtml(item, 'item-art-icon item-art-sm', 48)}
          <div class="ov-meta">
            <div class="lc-head"><span style="color:${r.color}">[${r.name}] ${item.name}</span><span class="lc-set">${slotInfo.name}${bpHint}</span></div>
            <div class="lc-stats">${formatStatBrief(Loot.getEffectiveStats(item))}</div>
          </div>
        </div>
        <div class="ov-actions">
          <button class="btn btn-gold btn-sm ov-eq-btn">${isAcc ? '佩戴' : '穿戴'}</button>
          <button class="btn btn-outline btn-sm ov-sell-btn">售出 +${sellGold}金 +${dustGain}星尘</button>
          <button class="btn btn-outline btn-sm ov-drop-btn">丢弃</button>
        </div>
      `;
      card.querySelector('.ov-eq-btn').onclick = () => {
        equipItemFromBag(item.uid);
        renderBagOverflowModal();
        updateTopBar();
      };
      card.querySelector('.ov-sell-btn').onclick = () => {
        sellItemFromBag(item.uid);
        renderBagOverflowModal();
        updateTopBar();
      };
      card.querySelector('.ov-drop-btn').onclick = () => {
        discardItemFromBag(item.uid);
        renderBagOverflowModal();
        updateTopBar();
      };
      grid.appendChild(card);
    });
  }

  function autoEquipBest() {
    let changed = false;
    EQUIP_SLOTS.forEach((slotObj) => {
      const candidates = appCtx.getRunState().bag.filter((i) => i.slot === slotObj.id);
      if (candidates.length === 0) return;
      candidates.sort((a, b) => Loot.calcGearScore(b) - Loot.calcGearScore(a));
      const best = candidates[0];
      const cur = appCtx.getRunState().equipped[slotObj.id];
      if (!cur || Loot.calcGearScore(best) > Loot.calcGearScore(cur)) {
        equipItemFromBag(best.uid);
        changed = true;
      }
    });
    if (changed) {
      Audio.ascend();
      renderEquipModal();
      updateTopBar();
    }
  }

  function sellLowRarityBag() {
    let total = 0;
    let totalDust = 0;
    appCtx.getRunState().bag = appCtx.getRunState().bag.filter((item) => {
      if (item.rarity === 'iron' || item.rarity === 'bronze') {
        total += item.sell || 15;
        totalDust += Loot.getDustYield(item);
        return false;
      }
      return true;
    });
    if (total > 0) {
      appCtx.getRunState().gold += total;
      appCtx.getRunState().dust = (appCtx.getRunState().dust || 0) + totalDust;
      Audio.coin();
      saveRun();
      renderEquipModal();
      updateTopBar();
    }
  }

  function openEquipModal() {
    Audio.click();
    renderEquipModal();
    $('modal-equip').classList.remove('hidden');
  }

  let selectedBagUid = null;
  let shopTab = 'forge';
  let selectedReforgeUid = null;
  let mapChapterTab = 0;
  let codexTab = 'tree';
  let codexClassId = 'heavy';

  function renderEquipModal() {
    const rs = appCtx.getRunState();
    const comp = window.Hakimi.computePlayerStats(rs);
    const cls = CLASSES[rs.classId];
    const bagCap = Loot.getBagCapacity(rs);
    const bagUsed = (rs.bag || []).length;
    const accCnt = (rs.accessories || []).length;
    $('equip-summary-bar').textContent = `总战力：生命 ${comp.maxHp} · 攻击 ${comp.atk} · 防御 ${comp.def} · 暴击 ${comp.crit}% · 闪避 ${comp.dodge}% ｜ 星尘 ${rs.dust || 0} ｜ 背包 ${bagUsed}/${bagCap} 格 ｜ 饰品 ${accCnt} 件（∞）`;
    $('pd-hero-name').textContent = `${rs.currentTitle}（Lv.${rs.level || 1}）`;
    const bagLbl = $('equip-bag-label');
    if (bagLbl) {
      bagLbl.innerHTML = bagUsed > bagCap
        ? `◆ 背包空间（<span style="color:#ff6b7a">已超载 ${bagUsed} / ${bagCap} 格</span> · 请清理多余道具）`
        : `◆ 背包空间（已用 ${bagUsed} / ${bagCap} 格 · 升级或淬炼背包可扩容）`;
    }
    const accLbl = $('equip-acc-label');
    if (accLbl) {
      accLbl.textContent = `◆ 饰品圣柜（已佩戴 ${accCnt} 件 · 无限佩戴 ∞ · 点击可卸下或出售）`;
    }

    const activeSkin = comp.activeSkin || null;
    const skinOverride = comp.skinOverride !== false;
    Renderer.renderPreview($('equip-hero-canvas'), {
      color: cls.color, accent: cls.accent,
      eyeColor: (rs.visual && rs.visual.eyeColor) || cls.eyeColor,
      helmet: cls.helmet, weapon: cls.weapon,
      visual: rs.visual || {}, gearVisual: Renderer.buildGearVisual(rs),
      tier: rs.tier || 1, setAura: comp.activeSetAura || null,
      skin: activeSkin, skinOverride, t: 0.6,
    });
    const ovBtn = $('btn-toggle-skin-override');
    if (ovBtn) {
      if (activeSkin) {
        ovBtn.classList.remove('hidden');
        ovBtn.textContent = skinOverride ? `圣衣：${activeSkin.name}（切回原貌）` : `已切回原貌（恢复：${activeSkin.name}）`;
        ovBtn.onclick = () => {
          const codex = PlayerStats.ensureCodexFields(appCtx.getCodex());
          codex.skinOverride = codex.skinOverride === false;
          saveCodex();
          Audio.click();
          if (appCtx.getBattle() && appCtx.getBattle().syncAppearance) appCtx.getBattle().syncAppearance(rs);
          renderEquipModal();
        };
      } else {
        ovBtn.classList.add('hidden');
      }
    }
    const supBadge = $('equip-super-badge');
    if (supBadge) {
      const codex = PlayerStats.ensureCodexFields(appCtx.getCodex());
      if (PlayerStats.hasSuperArtifact(codex)) {
        const sup = window.Hakimi.getSuperArtifactById ? window.Hakimi.getSuperArtifactById(codex.superArtifact.id) : null;
        const on = codex.superArtifact.equipped !== false;
        supBadge.classList.remove('hidden');
        supBadge.textContent = sup ? `唯一超神器：${sup.name}${on ? '（已携入）' : '（已卸下）'}` : '唯一超神器已解锁';
        supBadge.onclick = () => {
          codex.superArtifact.equipped = !on;
          saveCodex();
          Audio.click();
          if (appCtx.getBattle() && appCtx.getBattle().syncAppearance) appCtx.getBattle().syncAppearance(rs);
          renderEquipModal();
        };
      } else {
        supBadge.classList.add('hidden');
      }
    }

    // 环绕 6 基础装备槽（含背包槽位！）
    document.querySelectorAll('.pd-slot').forEach((slotEl) => {
      const slotId = slotEl.dataset.slot;
      const slotObj = EQUIP_SLOTS.find((s) => s.id === slotId);
      const item = rs.equipped[slotId];
      slotEl.classList.toggle('is-artifact', !!(item && item.isArtifact));
      if (item) {
        const r = RARITIES[item.rarity];
        const bpTag = slotId === 'backpack' ? ` · ${Loot.getBackpackSlots(item)}格` : '';
        slotEl.style.borderColor = r.color;
        slotEl.innerHTML = `
          ${ItemIcons.renderImgHtml(item, 'item-art-icon', 58)}
          <span class="pds-name" style="color:${r.color}">${item.name}</span>
          <span class="pds-lbl">[${r.name}] ${slotObj.name}${bpTag}</span>
        `;
        slotEl.onclick = () => showEquipInspector(item, true);
      } else {
        slotEl.style.borderColor = '#4e4066';
        slotEl.innerHTML = `
          <span class="pds-ico" style="opacity:0.35">◇</span>
          <span class="pds-lbl">${slotObj.name} · 空${slotId === 'backpack' ? '(4格)' : ''}</span>
        `;
        slotEl.onclick = () => {
          $('equip-inspector').innerHTML = `<div class="muted-txt">【${slotObj.name}】槽位空缺：打怪或暗黑神炉锻造获取神装${slotId === 'backpack' ? '（未装备背包默认容量 4 格）' : ''}。</div>`;
        };
      }
    });

    // 同系列同品质套装共鸣
    const setsEl = $('equip-sets-active');
    if (comp.activeSets.length === 0) {
      setsEl.innerHTML = `<div class="muted-txt" style="text-align:center">穿齐 2 / 4 / 5 件同系列同品质套装激活共鸣（神器百搭 +1 件）</div>`;
    } else {
      setsEl.innerHTML = comp.activeSets
        .map((a) => `
          <div class="set-active-box" style="border-color:${RARITIES[a.setDef.rarity].color}">
            <div class="set-active-title" style="color:${RARITIES[a.setDef.rarity].color}">✦ ${a.setDef.name}（${RARITIES[a.setDef.rarity].name} · ${a.count}/5）</div>
            ${a.unlockedTiers.map((t) => `<div class="set-tier-line"><b>[${t.req}件]</b> ${t.desc}</div>`).join('')}
          </div>
        `)
        .join('');
    }

    // 中区：4列暗黑网格图标背包
    const bagGrid = $('equip-bag-grid');
    bagGrid.innerHTML = '';
    if (appCtx.getRunState().bag.length === 0) {
      bagGrid.innerHTML = `<div class="muted-txt" style="grid-column:1/-1;text-align:center;padding:24px 0">行囊空空如也，去闯关刷怪或神炉锻造吧！</div>`;
      $('equip-inspector').innerHTML = `<div class="muted-txt">点击左侧已穿装备或上方行囊图标，查看完整属性与特技</div>`;
    } else {
      let inspectedItem = appCtx.getRunState().bag.find((i) => i.uid === selectedBagUid) || appCtx.getRunState().bag[0];
      selectedBagUid = inspectedItem.uid;
      appCtx.getRunState().bag.forEach((item) => {
        const r = RARITIES[item.rarity];
        const tile = document.createElement('div');
        tile.className = 'bag-tile' + (item.isArtifact ? ' is-artifact' : '') + (item.uid === selectedBagUid ? ' active' : '');
        tile.style.borderColor = r.color;
        tile.innerHTML = `
          <span class="bt-r" style="color:${r.color}">${r.name}</span>
          ${ItemIcons.renderImgHtml(item, 'item-art-icon', 56)}
          <span class="bt-tag" style="color:${r.color}">${item.subtype || item.name}</span>
        `;
        tile.addEventListener('click', () => {
          selectedBagUid = item.uid;
          bagGrid.querySelectorAll('.bag-tile').forEach((t) => t.classList.remove('active'));
          tile.classList.add('active');
          showEquipInspector(item, false);
        });
        bagGrid.appendChild(tile);
      });
      showEquipInspector(inspectedItem, false);
    }

    // 右区：6 格独立饰品圣柜（含神话神器饰品，点击可检视、卸下或出售）
    const accGrid = $('equip-acc-grid');
    accGrid.innerHTML = '';
    if (appCtx.getRunState().accessories.length === 0) {
      accGrid.innerHTML = `
        <div class="muted-txt" style="grid-column:1/-1;text-align:center;padding:22px 10px;line-height:1.7">
          击败敌人概率爆出独立饰品（<b>无限佩戴 ∞</b> · 含神话神器饰品）<br>也可在 <b>暗黑神炉 · 珠宝工坊</b> 锻造高阶饰品。<br>
          <button id="btn-acc-go-forge" class="btn btn-outline btn-sm" style="margin-top:10px">前往神炉打造饰品</button>
        </div>`;
      const goForge = $('btn-acc-go-forge');
      if (goForge) {
        goForge.onclick = () => {
          $('modal-equip').classList.add('hidden');
          openShopModal('forge');
        };
      }
    } else {
      appCtx.getRunState().accessories.forEach((acc) => {
        const r = RARITIES[acc.rarity] || RARITIES.iron;
        const gem = document.createElement('div');
        gem.className = 'trophy-gem' + (acc.isArtifact ? ' is-artifact' : '');
        gem.style.borderColor = r.color;
        gem.style.cursor = 'pointer';
        gem.title = `${acc.name}：${formatStatBrief(acc.stats)}（点击查看/卸下）`;
        gem.innerHTML = `
          ${ItemIcons.renderImgHtml(acc, 'item-art-icon', 54)}
          <span class="tg-name" style="color:${r.color}">${acc.name.replace(/^.*?·/, '')}</span>
          <span class="tg-stat">${formatStatBrief(acc.stats)}</span>
        `;
        gem.onclick = () => showEquipInspector(acc, true);
        accGrid.appendChild(gem);
      });
    }
  }

  function showEquipInspector(item, isEquipped) {
    const r = RARITIES[item.rarity] || RARITIES.iron;
    const isAcc = item.kind === 'accessory';
    const slotInfo = isAcc ? { name: item.isArtifact ? '神话神器饰品' : '独立饰品' } : (EQUIP_SLOTS.find((s) => s.id === item.slot) || { name: item.slot });
    const curEq = isAcc ? null : appCtx.getRunState().equipped[item.slot];
    const effStats = Loot.getEffectiveStats(item);
    const dustGain = Loot.getDustYield(item);
    const sellGold = item.sell || 18;
    const enhTag = item.enhance > 0 ? ` +${item.enhance}` : '';
    const bpCapTag = (!isAcc && item.slot === 'backpack') ? ` · 背包容量 ${Loot.getBackpackSlots(item)} 格` : '';
    const accFull = false;
    const box = $('equip-inspector');
    box.style.borderColor = r.color;
    box.innerHTML = `
      <div class="insp-top-row">
        ${ItemIcons.renderImgHtml(item, 'item-art-icon item-art-lg', 68)}
        <div class="insp-top-meta">
          <div class="lc-head">
            <span style="color:${r.color}">[${r.name}] ${item.name}${enhTag}</span>
            <span class="lc-set">${slotInfo.name}${isAcc ? `（无限佩戴 ∞）` : ` · ${item.setName || '独立名器'}`}${bpCapTag}</span>
          </div>
          <div class="lc-stats">${formatStatBrief(effStats)}</div>
          ${!isEquipped && !isAcc ? formatStatDeltaHtml(item, curEq) : ''}
        </div>
      </div>
      ${(item.skills || []).map((s) => `<div class="lc-skill">${s.type === 'active' ? '◆' : '✦'} <b>${s.name}</b>：${s.desc}</div>`).join('')}
      ${
        isEquipped
          ? (isAcc
            ? `<div class="bag-btns">
                <button id="insp-uneq-acc-btn" class="btn btn-outline btn-sm">卸下放回背包</button>
                <button id="insp-sell-acc-btn" class="btn btn-outline btn-sm">出售 +${sellGold}金 +${dustGain}星尘</button>
              </div>`
            : `<div class="bag-btns">
                <button id="insp-uneq-btn" class="btn btn-outline btn-sm">卸下放回背包</button>
                <button id="insp-forge-btn" class="btn btn-gold btn-sm">前往神炉淬炼</button>
              </div>`)
          : `<div class="bag-btns">
              <button id="insp-eq-btn" class="btn btn-gold btn-sm">${isAcc ? (accFull ? '佩戴并替换最弱饰品' : '佩戴饰品') : (curEq ? '穿戴并替换当前装备' : '立即穿戴')}</button>
              <button id="insp-sell-btn" class="btn btn-outline btn-sm">分解 +${sellGold}金 +${dustGain}星尘</button>
              <button id="insp-drop-btn" class="btn btn-outline btn-sm">丢弃</button>
            </div>`
      }
    `;
    if (isEquipped) {
      if (isAcc) {
        const ua = $('insp-uneq-acc-btn');
        if (ua) ua.onclick = () => { unequipAccessory(item.uid); renderEquipModal(); updateTopBar(); };
        const sa = $('insp-sell-acc-btn');
        if (sa) sa.onclick = () => { sellAccessoryEquipped(item.uid); renderEquipModal(); updateTopBar(); };
      } else {
        const uneqBtn = $('insp-uneq-btn');
        if (uneqBtn) {
          uneqBtn.onclick = () => {
            unequipSlot(item.slot);
            renderEquipModal();
            updateTopBar();
          };
        }
        const forgeBtn = $('insp-forge-btn');
        if (forgeBtn) {
          forgeBtn.onclick = () => {
            $('modal-equip').classList.add('hidden');
            openShopModal('enhance');
          };
        }
      }
    } else {
      $('insp-eq-btn').onclick = () => {
        equipItemFromBag(item.uid);
        renderEquipModal();
        updateTopBar();
      };
      $('insp-sell-btn').onclick = () => {
        sellItemFromBag(item.uid);
        renderEquipModal();
        updateTopBar();
      };
      const dropBtn = $('insp-drop-btn');
      if (dropBtn) {
        dropBtn.onclick = () => {
          discardItemFromBag(item.uid);
          renderEquipModal();
          updateTopBar();
        };
      }
    }
  }

  // ---- 独立血统骑士升阶仪式（3 选 1） ----
  function openAscensionModal(depth) {
    const cls = CLASSES[appCtx.getRunState().classId];
    const choices = getEvolutionChoices(appCtx.getRunState().classId, appCtx.getRunState().pathIndices);
    const tierNames = ['', '', '二阶转职', '三阶专属进阶', '四阶传奇圣化', '五阶神话冠位'];
    const targetTier = depth + 2;

    $('ascend-subtitle').textContent = `当前血统：${appCtx.getRunState().evolutionNames.join(' › ')} ｜ 请选择专属「${tierNames[targetTier]}」路线（每条分支后续完全独立）：`;
    const grid = $('ascend-grid');
    grid.innerHTML = '';

    choices.forEach((evo) => {
      const mergedVisual = Object.assign({}, appCtx.getRunState().visual, evo.visual || {});
      const card = document.createElement('div');
      card.className = 'ascend-card';
      card.innerHTML = `
        <div class="ascend-badge">${evo.tag}</div>
        <canvas class="ascend-preview" width="128" height="128"></canvas>
        <div class="ascend-name">${evo.name}</div>
        <div class="ascend-lineage">${evo.lineageDesc}</div>
        <p class="ascend-desc">${evo.desc}</p>
        <div class="ascend-bonuses">${formatStatBrief(evo.bonuses)}</div>
        ${
          evo.skillUpgrade
            ? `<div class="ascend-skill-up"><b>◆ 技能蜕变 · ${evo.skillUpgrade.name}</b><br>${evo.skillUpgrade.desc}</div>`
            : `<div class="ascend-skill-up"><b>◆ 血统神威觉醒</b><br>${evo.desc}</div>`
        }
        <button class="btn btn-gold ascend-pick">升阶为 ${evo.name}</button>
      `;

      Renderer.renderPreview(card.querySelector('canvas'), {
        color: cls.color, accent: cls.accent, eyeColor: mergedVisual.eyeColor || cls.eyeColor,
        helmet: cls.helmet, weapon: cls.weapon, visual: mergedVisual, tier: targetTier, expression: 'victory',
      });

      card.querySelector('.ascend-pick').addEventListener('click', () => {
        Audio.ascend();
        appCtx.getRunState().tier = targetTier;
        appCtx.getRunState().currentTitle = evo.name;
        appCtx.getRunState().pathIndices.push(evo.branchIndex);
        appCtx.getRunState().evolutionNames.push(evo.name);
        appCtx.getRunState().visual = mergedVisual;
        appCtx.getRunState().pendingAscensionDepth = null;
        if (!appCtx.getCodex().unlockedEvos.includes(evo.id)) {
          appCtx.getCodex().unlockedEvos.push(evo.id);
          saveCodex();
        }
        saveRun();
        $('modal-ascend').classList.add('hidden');
        startStage(getNextStageNum(appCtx.getRunState().currentStage));
      });
      grid.appendChild(card);
    });

    Audio.ascend();
    $('modal-ascend').classList.remove('hidden');
  }

  // ---- 3A 暗黑神炉 2.0：三页签（圣物锻造药柜 / +1~+10 淬炼强化 / 套装定向重铸） ----
  function openShopModal(defaultTab) {
    Audio.click();
    if (defaultTab) shopTab = defaultTab;
    renderShopContent();
    $('modal-shop').classList.remove('hidden');
  }

  function renderShopContent() {
    $('shop-gold').textContent = `金币 ${appCtx.getRunState().gold}`;
    const dustEl = $('shop-dust');
    if (dustEl) dustEl.textContent = `星尘 ${appCtx.getRunState().dust || 0}`;

    $('tab-shop-forge').className = 'btn btn-sm ' + (shopTab === 'forge' ? 'btn-gold' : 'btn-outline');
    $('tab-shop-enhance').className = 'btn btn-sm ' + (shopTab === 'enhance' ? 'btn-gold' : 'btn-outline');
    $('tab-shop-reforge').className = 'btn btn-sm ' + (shopTab === 'reforge' ? 'btn-gold' : 'btn-outline');

    $('shop-pane-forge').classList.toggle('hidden', shopTab !== 'forge');
    $('shop-pane-enhance').classList.toggle('hidden', shopTab !== 'enhance');
    $('shop-pane-reforge').classList.toggle('hidden', shopTab !== 'reforge');

    const { chapterIdx } = stageIndexToCoords(appCtx.getRunState().currentStage);

    if (shopTab === 'enhance') {
      renderEnhanceTab();
      return;
    }
    if (shopTab === 'reforge') {
      renderReforgeTab(chapterIdx);
      return;
    }
    // 圣衣铸造台已直接合并进首页签下方，打开神炉一眼可见！
    if (appCtx.renderFurnaceSkinsTab) appCtx.renderFurnaceSkinsTab($('shop-skins-container'));

    // 页签1：3 座暗黑铁匠神炉祭坛 + 2x2 炼金药水陈列柜（v25.0 动态递增物价 + 珠宝每章限购 3 件防通胀！）
    const forgeEl = $('shop-forge-list');
    appCtx.getRunState().shopCounts = appCtx.getRunState().shopCounts || { normalByCh: {}, bossByCh: {}, accByCh: {}, accTotal: 0 };
    const sc = appCtx.getRunState().shopCounts;
    const chKey = String(chapterIdx);
    const nCnt = (sc.normalByCh && sc.normalByCh[chKey]) || 0;
    const bCnt = (sc.bossByCh && sc.bossByCh[chKey]) || 0;
    const accChCnt = (sc.accByCh && sc.accByCh[chKey]) || 0;
    const gearCost = Math.round((70 + chapterIdx * 55) * Math.pow(1.22, nCnt));
    const bossGearCost = Math.round((180 + chapterIdx * 120) * Math.pow(1.28, bCnt));
    // v29.0 取消饰品限购，价格改为温和按本章递增（1.18^本章次数，封顶 4.5x，新章重置！）
    const accCost = Math.round((180 + chapterIdx * 90) * Math.min(4.5, Math.pow(1.18, accChCnt)));
    forgeEl.innerHTML = `
      <div class="forge-altar-card">
        <div class="forge-emblem">I</div>
        <div class="forge-title">铁匠锻造</div>
        <div class="forge-sub">按第 ${chapterIdx + 1} 章阶梯爆率锻造 6 槽套装/独立名器（含品质背包，本章已锻 ${nCnt} 次）</div>
        <button id="btn-forge-normal" class="btn ${appCtx.getRunState().gold >= gearCost ? 'btn-gold' : 'btn-muted'}" style="width:100%" ${appCtx.getRunState().gold >= gearCost ? '' : 'disabled'}>金币 ${gearCost}</button>
      </div>
      <div class="forge-altar-card" style="border-color:rgba(226,186,102,0.55)">
        <div class="forge-emblem">II</div>
        <div class="forge-title">秘银高炉</div>
        <div class="forge-sub">BOSS 级高阶爆率（含神话神器与虚空纳戒囊，本章已锻 ${bCnt} 次）</div>
        <button id="btn-forge-boss" class="btn ${appCtx.getRunState().gold >= bossGearCost ? 'btn-gold' : 'btn-muted'}" style="width:100%" ${appCtx.getRunState().gold >= bossGearCost ? '' : 'disabled'}>金币 ${bossGearCost}</button>
      </div>
      <div class="forge-altar-card" style="border-color:rgba(212,172,88,0.48)">
        <div class="forge-emblem">III</div>
        <div class="forge-title">珠宝工坊</div>
        <div class="forge-sub">锻造高阶饰品（概率出神话神器饰品 · <b>无限佩戴 ∞</b> · 无限购），本章已锻 <b>${accChCnt}</b> 次</div>
        <button id="btn-forge-acc" class="btn ${appCtx.getRunState().gold >= accCost ? 'btn-gold' : 'btn-muted'}" style="width:100%" ${appCtx.getRunState().gold >= accCost ? '' : 'disabled'}>金币 ${accCost}</button>
      </div>
    `;

    $('btn-forge-normal').onclick = () => doForge(gearCost, false, false, chapterIdx, 'normal');
    $('btn-forge-boss').onclick = () => doForge(bossGearCost, true, false, chapterIdx, 'boss');
    $('btn-forge-acc').onclick = () => doForge(accCost, true, true, chapterIdx, 'acc');

    // 2x2 炼金药水玻璃陈列柜
    const potEl = $('shop-potion-list');
    potEl.innerHTML = '';
    const POTION_SVG_MAP = {
      heal: '<svg viewBox="0 0 24 24"><path d="M9 3h6M10 3v5l-5 9a3 3 0 0 0 2.6 4.5h8.8A3 3 0 0 0 19 17l-5-9V3"/><path d="M8 15h8"/></svg>',
      shield: '<svg viewBox="0 0 24 24"><path d="M12 3l7 3v6c0 5-3.2 8.2-7 9.5C8.2 20.2 5 17 5 12V6z"/><path d="M12 7v10"/></svg>',
      haste: '<svg viewBox="0 0 24 24"><path d="M6 3h12M6 21h12"/><path d="M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9"/></svg>',
      fury: '<svg viewBox="0 0 24 24"><path d="M12 2c2.5 3.5 6 6.2 6 10.5a6 6 0 0 1-12 0c0-2.8 1.5-5.2 3.2-7 0 2 1 3.3 2.3 3.7-.3-2.5.5-5.1.5-7.2z"/></svg>',
      venom: '<svg viewBox="0 0 24 24"><path d="M12 2l6 8.5a6 6 0 1 1-12 0z"/><path d="M9.5 14.5h5"/></svg>',
    };
    const POTION_COLOR_MAP = {
      heal: '#6fd39e',
      shield: '#72d8e8',
      haste: '#f0cc75',
      fury: '#f07c56',
      venom: '#a6e35c',
    };
    Object.values(POTIONS).forEach((pot) => {
      const cnt = appCtx.getRunState().potions[pot.id] || 0;
      const maxCarry = appCtx.getRunState().classId === 'priest' ? Math.min(6, pot.maxCarry + 2) : pot.maxCarry;
      const full = cnt >= maxCarry;
      const dynCost = Math.round(pot.cost * (1 + chapterIdx * 0.45));
      const afford = appCtx.getRunState().gold >= dynCost && !full;
      const pCol = POTION_COLOR_MAP[pot.id] || '#c8a45c';
      const card = document.createElement('div');
      card.className = 'flask-shelf-card';
      card.style.setProperty('--fl-col', pCol);
      card.innerHTML = `
        <div class="flask-orb-lg" style="color:${pCol};border-color:${pCol}66">${POTION_SVG_MAP[pot.id] || ''}<span class="flask-cnt">${cnt}/${maxCarry}</span></div>
        <div class="shop-item-title">${pot.name}</div>
        <div class="forge-sub">${pot.desc}</div>
        <button class="btn btn-sm ${afford ? 'btn-gold' : 'btn-muted'} buy-btn" style="width:100%" ${afford ? '' : 'disabled'}>${full ? '已满' : `金币 ${dynCost}`}</button>
      `;
      card.querySelector('.buy-btn').addEventListener('click', () => {
        if (!afford) return;
        appCtx.getRunState().gold -= dynCost;
        appCtx.getRunState().potions[pot.id] = cnt + 1;
        Audio.coin();
        saveRun();
        renderShopContent();
        if (appCtx.getBattle()) renderBattleControls(appCtx.getBattle().state);
      });
      potEl.appendChild(card);
    });
  }

  function doForge(cost, isBossPool, isAcc, chapterIdx, kindTag) {
    if (appCtx.getRunState().gold < cost) return;
    appCtx.getRunState().shopCounts = appCtx.getRunState().shopCounts || { normalByCh: {}, bossByCh: {}, accByCh: {}, accTotal: 0 };
    const sc = appCtx.getRunState().shopCounts;
    const chKey = String(chapterIdx);
    if (isAcc) {
      sc.accByCh = sc.accByCh || {};
      sc.accByCh[chKey] = (sc.accByCh[chKey] || 0) + 1;
      sc.accTotal = (sc.accTotal || 0) + 1;
    } else if (kindTag === 'boss') {
      sc.bossByCh = sc.bossByCh || {};
      sc.bossByCh[chKey] = (sc.bossByCh[chKey] || 0) + 1;
    } else {
      sc.normalByCh = sc.normalByCh || {};
      sc.normalByCh[chKey] = (sc.normalByCh[chKey] || 0) + 1;
    }
    const rs = appCtx.getRunState();
    rs.gold -= cost;
    const item = isAcc ? Loot.rollAccessory(chapterIdx, true, rs) : Loot.rollBaseItem(chapterIdx, isBossPool, rs);
    let placeNote = ' — 已收入背包';
    if (isAcc) {
      if (!rs.accessories) rs.accessories = [];
      rs.accessories.push(item);
      placeNote = ` — 已佩戴（第 ${rs.accessories.length} 件 · ∞）`;
      if (item.isArtifact) Audio.artifact();
      else Audio.loot();
    } else {
      rs.bag.unshift(item);
      if (item.isArtifact) {
        Audio.artifact();
        if (!appCtx.getCodex().artifactsFound.includes(item.name)) {
          appCtx.getCodex().artifactsFound.push(item.name);
          saveCodex();
        }
      } else {
        Audio.loot();
      }
    }
    saveRun();
    if (isAcc && appCtx.getBattle() && appCtx.getBattle().syncAppearance) appCtx.getBattle().syncAppearance(rs);
    renderShopContent();
    updateTopBar();
    const r = RARITIES[item.rarity];
    $('forge-result-box').innerHTML = `<div class="forge-toast" style="border-color:${r.color};color:${r.color}">${ItemIcons.renderImgHtml(item, 'item-art-icon item-art-sm', 52)}<div>◆ 锻造成功：【${r.name}】${item.name}（${formatStatBrief(item.stats)}）${placeNote}</div></div>`;
    if (rs.bag.length > Loot.getBagCapacity(rs)) {
      openBagOverflowModal(() => { renderShopContent(); updateTopBar(); });
    }
  }

  // ---- 页签2：装备 +1 ~ +10 零碎装淬炼强化 ----
  function renderEnhanceTab() {
    const grid = $('shop-enhance-grid');
    grid.innerHTML = '';
    const anyEquipped = EQUIP_SLOTS.some((s) => !!appCtx.getRunState().equipped[s.id]);
    if (!anyEquipped && (appCtx.getRunState().bag || []).length > 0) {
      $('enhance-result-box').innerHTML = `
        <div class="forge-toast" style="border-color:#ffd166;color:#ffe082;justify-content:space-between;flex-wrap:wrap">
          <span>💡 行囊中有 ${appCtx.getRunState().bag.length} 件装备尚未穿戴，穿上后即可在此 100% 强化至 +10！</span>
          <button id="btn-enh-go-armory" class="btn btn-gold btn-sm">🛡️ 一键去军械库穿戴</button>
        </div>`;
      const goArm = $('btn-enh-go-armory');
      if (goArm) {
        goArm.onclick = () => {
          $('modal-shop').classList.add('hidden');
          openEquipModal();
        };
      }
    }
    EQUIP_SLOTS.forEach((slotObj) => {
      const item = appCtx.getRunState().equipped[slotObj.id];
      const card = document.createElement('div');
      if (!item) {
        card.className = 'enh-card empty';
        card.style.cursor = 'pointer';
        card.innerHTML = `<span style="font-size:28px">${slotObj.icon}</span><div class="muted-txt">${slotObj.name}槽空缺</div><span class="enh-empty-hint">点击去军械库穿戴 ➔</span>`;
        card.onclick = () => {
          $('modal-shop').classList.add('hidden');
          openEquipModal();
        };
        grid.appendChild(card);
        return;
      }
      const r = RARITIES[item.rarity];
      const curLv = item.enhance || 0;
      const isMax = curLv >= 10;
      const cost = Loot.getEnhanceCost(item);
      const lackGold = appCtx.getRunState().gold < cost.gold;
      const lackDust = (appCtx.getRunState().dust || 0) < cost.dust;
      const canPay = !isMax && !lackGold && !lackDust;
      const curSt = Loot.getEffectiveStats(item, curLv);
      const nxtSt = isMax ? curSt : Loot.getEffectiveStats(item, curLv + 1);
      const previewLines = Object.keys(curSt)
        .map((k) => {
          const ico = k === 'hp' ? '生命' : k === 'atk' ? '攻击' : k === 'def' ? '防御' : k === 'crit' ? '暴击' : '闪避';
          return isMax ? `${ico}${curSt[k]}` : `${ico}${curSt[k]} → <b>${nxtSt[k]}</b>`;
        })
        .join('<br>');

      card.className = 'enh-card' + (item.isArtifact ? ' is-artifact' : '');
      card.style.borderColor = r.color;
      card.innerHTML = `
        <div class="enh-slot-tag" style="color:${r.color}">[${r.name} · ${slotObj.name}]</div>
        ${ItemIcons.renderImgHtml(item, 'item-art-icon item-art-lg', 64)}
        <div class="enh-name" style="color:${r.color}">${item.name}</div>
        <div class="enh-cur-lv">${isMax ? '◆ 淬炼圆满 +10' : `当前 +${curLv} → +${curLv + 1}`}</div>
        <div class="enh-preview">${previewLines}</div>
        <div class="enh-foot">
          ${isMax ? '<div class="enh-cost" style="color:#ffd166">◆ 已达满级</div>' : `<div class="enh-cost"><span class="${lackGold ? 'cost-lack' : ''}">💰${cost.gold}</span> · <span class="${lackDust ? 'cost-lack' : ''}">✨${cost.dust}粉尘</span></div>`}
          <button class="btn btn-sm ${canPay ? 'btn-gold' : 'btn-muted'} enh-do-btn" style="width:100%" ${canPay ? '' : 'disabled'}>
            ${isMax ? '◆ 已达巅峰' : canPay ? `淬炼至 +${curLv + 1}` : lackGold && lackDust ? '金币与粉尘不足' : lackGold ? '金币不足' : '星尘不足'}
          </button>
        </div>
      `;
      card.querySelector('.enh-do-btn').addEventListener('click', () => {
        if (!canPay) return;
        appCtx.getRunState().gold -= cost.gold;
        appCtx.getRunState().dust = (appCtx.getRunState().dust || 0) - cost.dust;
        Loot.enhanceItem(item);
        Audio.ascend();
        saveRun();
        if (appCtx.getBattle() && appCtx.getBattle().syncAppearance) appCtx.getBattle().syncAppearance(appCtx.getRunState());
        updateTopBar();
        renderEnhanceTab();
        $('shop-gold').textContent = `金币 ${appCtx.getRunState().gold}`;
        $('shop-dust').textContent = `星尘 ${appCtx.getRunState().dust || 0}`;
        const mile = item.enhance === 5 ? ' ◆【解锁 +5 炽金星辉外观】' : item.enhance === 10 ? ' ◆【解锁 +10 神话双星环】' : '';
        $('enhance-result-box').innerHTML = `<div class="forge-toast" style="border-color:${r.color};color:${r.color}">${ItemIcons.renderImgHtml(item, 'item-art-icon item-art-sm', 52)}<div>⚡ 淬炼成功！<b>${item.name} +${item.enhance}</b>（${formatStatBrief(Loot.getEffectiveStats(item))}）${mile}</div></div>`;
      });
      grid.appendChild(card);
    });
  }

  // ---- 页签3：套装同品质定向重铸（终结 4 缺 1！） ----
  function renderReforgeTab(chapterIdx) {
    const listEl = $('reforge-bag-list');
    const wbEl = $('reforge-workbench');
    const setItems = (appCtx.getRunState().bag || []).filter((i) => i.setId && i.setId !== '__wildcard__');
    listEl.innerHTML = '';

    if (setItems.length === 0) {
      listEl.innerHTML = `<div class="muted-txt" style="padding:20px;text-align:center">行囊中暂无可重铸的【套装装备】。<br>刷怪或锻造出多余套装件后即可在此定向重铸缺失部位！</div>`;
      wbEl.innerHTML = `<div class="muted-txt" style="margin:auto;text-align:center">◆ 定向重铸说明：<br>选中行囊里任意一件套装装备，可 100% 保留原系列与品质，重铸成该套装还缺失的部位！</div>`;
      return;
    }

    let chosen = setItems.find((i) => i.uid === selectedReforgeUid) || setItems[0];
    selectedReforgeUid = chosen.uid;

    setItems.forEach((it) => {
      const r = RARITIES[it.rarity];
      const slotInfo = EQUIP_SLOTS.find((s) => s.id === it.slot);
      const row = document.createElement('div');
      row.className = 'rf-bag-row' + (it.uid === selectedReforgeUid ? ' active' : '');
      row.style.borderColor = it.uid === selectedReforgeUid ? '#ffd166' : r.color;
      row.innerHTML = `
        ${ItemIcons.renderImgHtml(it, 'item-art-icon item-art-sm', 50)}
        <div class="rf-row-meta">
          <div class="rf-row-title" style="color:${r.color}">[${r.name}] ${it.name}</div>
          <div class="rf-row-sub">${it.setName} · 当前部位：${slotInfo.name}</div>
        </div>
      `;
      row.onclick = () => {
        selectedReforgeUid = it.uid;
        Audio.click();
        renderReforgeTab(chapterIdx);
      };
      listEl.appendChild(row);
    });

    // 右侧重铸工作台：自动标出身上这套还缺的部位！
    const r = RARITIES[chosen.rarity];
    const hasToken = (appCtx.getRunState().reforgeTokens || 0) > 0;
    const cost = Loot.getReforgeCost(chosen);
    const lackGold = !hasToken && appCtx.getRunState().gold < cost.gold;
    const lackDust = !hasToken && (appCtx.getRunState().dust || 0) < cost.dust;
    const canPay = hasToken || (!lackGold && !lackDust);
    const ownedSlotsOfSet = new Set();
    Object.values(appCtx.getRunState().equipped || {}).forEach((eq) => {
      if (eq && eq.setId === chosen.setId) ownedSlotsOfSet.add(eq.slot);
    });

    wbEl.innerHTML = `
      <div class="insp-top-row" style="margin:0">
        ${ItemIcons.renderImgHtml(chosen, 'item-art-icon item-art-lg', 64)}
        <div class="insp-top-meta">
          <div style="font-size:15px;font-weight:900;color:${r.color}">${chosen.name}</div>
          <div class="muted-txt">系列：<b>${chosen.setName}</b>（${r.name}品质）｜ 保留原强化 +${chosen.enhance || 0}</div>
          <div class="enh-cost" style="margin-top:4px">${hasToken ? `<span style="color:#c49ef0">拥有定向洗练印记 ×${appCtx.getRunState().reforgeTokens} · 本次免费抵扣</span>` : `重铸消耗：<span class="${lackGold ? 'cost-lack' : ''}">金币 ${cost.gold}${lackGold ? '(缺)' : ''}</span> + <span class="${lackDust ? 'cost-lack' : ''}">粉尘 ${cost.dust}${lackDust ? '(缺)' : ''}</span>`}</div>
        </div>
      </div>
      <div class="pane-label" style="margin:2px 0 0">点击想要重铸成的目标部位（金框高亮为当前未穿齐的缺口部位）：</div>
      <div class="rf-target-grid" id="rf-target-grid"></div>
      <div id="reforge-result-box" class="forge-result-box"></div>
    `;

    const tGrid = $('rf-target-grid');
    EQUIP_SLOTS.forEach((slotObj) => {
      const sameSlot = slotObj.id === chosen.slot;
      const isMissing = !ownedSlotsOfSet.has(slotObj.id) && !sameSlot;
      const btn = document.createElement('button');
      btn.className = 'rf-slot-btn' + (isMissing ? ' is-missing' : '');
      btn.disabled = sameSlot || !canPay;
      btn.innerHTML = `
        <span style="font-size:20px">${slotObj.icon}</span>
        <span>${slotObj.name}</span>
        ${sameSlot ? '<span style="font-size:9px">当前部位</span>' : isMissing ? '<span class="rf-miss-badge">★ 缺口</span>' : '<span style="font-size:9px;opacity:0.7">已穿</span>'}
      `;
      btn.onclick = () => {
        if (sameSlot || !canPay) return;
        const bagIdx = appCtx.getRunState().bag.findIndex((b) => b.uid === chosen.uid);
        if (bagIdx < 0) return;
        const fresh = Loot.reforgeSetItem(chosen, slotObj.id, chapterIdx);
        if (!fresh) return;
        if (hasToken) {
          appCtx.getRunState().reforgeTokens = Math.max(0, (appCtx.getRunState().reforgeTokens || 0) - 1);
        } else {
          appCtx.getRunState().gold -= cost.gold;
          appCtx.getRunState().dust = (appCtx.getRunState().dust || 0) - cost.dust;
        }
        appCtx.getRunState().bag[bagIdx] = fresh;
        selectedReforgeUid = fresh.uid;
        Audio.ascend();
        saveRun();
        updateTopBar();
        renderReforgeTab(chapterIdx);
        $('shop-gold').textContent = `金币 ${appCtx.getRunState().gold}`;
        $('shop-dust').textContent = `星尘 ${appCtx.getRunState().dust || 0}`;
        const rb = $('reforge-result-box');
        if (rb) {
          rb.innerHTML = `<div class="forge-toast" style="border-color:${r.color};color:${r.color}">${ItemIcons.renderImgHtml(fresh, 'item-art-icon item-art-sm', 52)}<div>◆ 定向重铸成功：获得 <b>[${r.name}] ${fresh.name}</b>（${formatStatBrief(Loot.getEffectiveStats(fresh))}），已放入行囊！</div></div>`;
        }
      };
      tGrid.appendChild(btn);
    });
  }

  // ---- 3A 篝火营地 & 9 大暗黑肉鸽奇遇事件弹窗 ----
  function openEventModal(clearedStageNum, nextStageNum) {
    const { chapterIdx } = stageIndexToCoords(nextStageNum);
    const ev = Events.pickEventForStage(clearedStageNum, appCtx.getRunState());
    if (!appCtx.getRunState().triggeredEvents) appCtx.getRunState().triggeredEvents = [];
    if (!appCtx.getRunState().seenEvents) appCtx.getRunState().seenEvents = [];
    if (!appCtx.getRunState().triggeredEvents.includes(clearedStageNum)) appCtx.getRunState().triggeredEvents.push(clearedStageNum);
    appCtx.getRunState().seenEvents.push(ev.id);
    saveRun();

    const hlNum = (txt) => String(txt || '').replace(/(\+?\d+(?:\.\d+)?%?(?:\s*回合|\s*层|\s*格|\s*级|\s*瓶)?|【[^】]+】)/g, '<span class="hl-num">$1</span>');
    const eventSvg = ev.id === 'campfire'
      ? '<svg class="svg-ico" viewBox="0 0 24 24"><path d="M12 3c2 3 5 5.2 5 9a5 5 0 1 1-10 0c0-2.4 1.3-4.6 3-6.2 0 1.8.9 2.8 2 3.2-.4-2.2 0-4.2 0-6z"/><path d="M6 20h12"/></svg>'
      : '<svg class="svg-ico" viewBox="0 0 24 24"><path d="M12 3l8 9-8 9-8-9z"/><circle cx="12" cy="12" r="2.2"/></svg>';
    $('event-icon').innerHTML = `<span>${eventSvg}</span>`;
    $('event-kicker').textContent = ev.kicker;
    $('event-title').textContent = ev.title;
    $('event-story').textContent = ev.story;
    $('event-outcome').classList.add('hidden');
    $('event-footer').classList.add('hidden');

    const choicesEl = $('event-choices');
    choicesEl.classList.remove('hidden');
    choicesEl.innerHTML = '';
    const roman = ['I', 'II', 'III', 'IV'];

    ev.choices.forEach((ch, idx) => {
      const ok = !ch.canPick || ch.canPick(appCtx.getRunState());
      const btn = document.createElement('button');
      btn.className = 'event-choice-btn';
      btn.disabled = !ok;
      btn.innerHTML = `
        <span class="ec-sigil">${roman[idx] || idx + 1}</span>
        <div class="ec-body">
          <div class="ec-top">
            <span class="ec-title">${ch.title}</span>
            <span class="ec-tag">${ch.tag}</span>
          </div>
          <div class="ec-desc">${ok ? hlNum(ch.desc) : '条件不足（金币或行囊装备不够）'}</div>
        </div>
      `;
      btn.onclick = () => {
        if (!ok) return;
        const res = ch.apply(appCtx.getRunState(), { chapterIdx, grantExperience });
        Audio.ascend();
        saveRun();
        updateTopBar();
        if (appCtx.getBattle() && appCtx.getBattle().syncAppearance) appCtx.getBattle().syncAppearance(appCtx.getRunState());

        choicesEl.classList.add('hidden');
        const outEl = $('event-outcome');
        outEl.classList.remove('hidden');
        outEl.innerHTML = `
          ${res.item ? ItemIcons.renderImgHtml(res.item, 'item-art-icon item-art-lg', 64) : `<span style="font-size:36px">${ch.icon}</span>`}
          <div>
            <h3>✨ ${res.title}</h3>
            <p>${res.outcome}</p>
          </div>
        `;
        $('event-footer').classList.remove('hidden');
        $('btn-event-continue').onclick = () => {
          $('modal-event').classList.add('hidden');
          startStage(nextStageNum);
        };
      };
      choicesEl.appendChild(btn);
    });

    Audio.chapterSting('ghost');
    $('modal-event').classList.remove('hidden');
  }

  // ---- 3A 远征沙盘节点地图（分页 5 大灾难境域 + 连线节点路径） ----
  function openMapModal() {
    Audio.click();
    mapChapterTab = stageIndexToCoords(appCtx.getRunState().currentStage).chapterIdx;
    renderMapBoard();
    $('modal-map').classList.remove('hidden');
  }

  function renderMapBoard() {
    const tabsEl = $('map-chapter-tabs');
    tabsEl.innerHTML = '';
    const romans = ['I', 'II', 'III', 'IV', 'V', 'VI'];
    const sanctumOpen = isSanctumUnlocked();
    CHAPTERS.forEach((ch, idx) => {
      const lockedHidden = !!ch.isHidden && !sanctumOpen;
      const btn = document.createElement('button');
      btn.className = 'realm-tab' + (idx === mapChapterTab ? ' active' : '') + (lockedHidden ? ' off' : '');
      const rangeStr = idx === 5 ? '41~44 关' : `${idx * 8 + 1}~${idx * 8 + 8} 关`;
      btn.innerHTML = `<b>${romans[idx]} · ${lockedHidden ? '🔒 隐藏境' : ch.name.replace(/^.*?·\s*/, '')}</b><span>${lockedHidden ? '通关第5章解封' : rangeStr}</span>`;
      btn.addEventListener('click', () => {
        if (lockedHidden) return;
        Audio.click();
        mapChapterTab = idx;
        renderMapBoard();
      });
      tabsEl.appendChild(btn);
    });

    const ch = CHAPTERS[mapChapterTab];
    const board = $('map-content');
    const rsMap = appCtx.getRunState();
    const codexMap = appCtx.getCodex();
    const runEndlessReady = appCtx.canRunEnterEndless ? appCtx.canRunEnterEndless(rsMap) : false;
    const accEndlessOpen = appCtx.isEndlessUnlocked ? appCtx.isEndlessUnlocked() : runEndlessReady;
    const bestEndless = (codexMap && codexMap.bestEndlessFloor) || 0;
    const curEndlessF = (rsMap && rsMap.endlessFloor > 0)
      ? (rsMap.endlessFloorCleared ? rsMap.endlessFloor + 1 : rsMap.endlessFloor)
      : 0;
    const endlessReadyBannerHtml = runEndlessReady
      ? `<div class="map-endless-banner">
          <div class="map-endless-info">
            <div class="map-endless-title-row">
              <span class="map-endless-title">神域无尽试炼</span>
              <span class="map-endless-badge">${bestEndless > 0 ? `最高第 ${bestEndless} 层` : '终局已解封'}</span>
            </div>
            <div class="map-endless-desc">五大终章首领随机轮换，10 层起双词缀，每 5 层双首领同屏必掉高阶饰品与额外星辰碎片。</div>
          </div>
          <div class="map-endless-actions">
            ${curEndlessF > 0
              ? `<button type="button" id="btn-map-endless-go" class="btn btn-gold btn-sm">继续第 ${curEndlessF} 层</button>
                 <button type="button" id="btn-map-endless-reset" class="btn btn-outline btn-sm">重开第 1 层</button>`
              : `<button type="button" id="btn-map-endless-go" class="btn btn-gold btn-sm">直达神域第 1 层</button>`}
          </div>
        </div>`
      : '';

    board.innerHTML = `
      ${endlessReadyBannerHtml}
      <div class="map-board-banner">
        <div>
          <h3>${ch.name}</h3>
          <p>${ch.mechanicHint}</p>
        </div>
      </div>
    `;

    const btnMapEndGo = $('btn-map-endless-go');
    if (btnMapEndGo && appCtx.enterEndlessFromMenu) {
      btnMapEndGo.onclick = () => appCtx.enterEndlessFromMenu(curEndlessF <= 0);
    }
    const btnMapEndReset = $('btn-map-endless-reset');
    if (btnMapEndReset && appCtx.enterEndlessFromMenu) {
      btnMapEndReset.onclick = () => appCtx.enterEndlessFromMenu(true);
    }

    ch.groups.forEach((grp, gIdx) => {
      const wrap = document.createElement('div');
      wrap.innerHTML = `<div class="node-track-label">${grp.name} <span style="font-size:11px;color:#72efdd;font-weight:700">（第2关后触发 🕯️暗黑奇遇 ｜ 第4关后触发 🔥篝火营地/升阶）</span></div><div class="node-track-row"></div>`;
      const row = wrap.querySelector('.node-track-row');
      grp.stages.forEach((st, sIdx) => {
        const absIdx = mapChapterTab === 5 ? (40 + sIdx) : (mapChapterTab * 8 + gIdx * 4 + sIdx);
        const unlocked = !!appCtx.getCodex().devUnlockAll || absIdx <= appCtx.getRunState().maxUnlockedStage;
        const cleared = absIdx < appCtx.getRunState().maxUnlockedStage;
        const isNow = absIdx === appCtx.getRunState().currentStage;
        if (sIdx > 0) {
          const link = document.createElement('div');
          link.className = 'node-link' + (cleared || unlocked ? ' lit' : '');
          row.appendChild(link);
        }
        const node = document.createElement('button');
        node.className = 'campaign-node' + (st.isBoss ? ' is-boss' : '') + (cleared ? ' is-cleared' : '') + (isNow ? ' is-now' : '');
        node.disabled = !unlocked;
        node.innerHTML = `
          <div class="cn-orb">${st.isBoss ? (st.bossType === 'final' ? '终' : '王') : cleared ? '✓' : unlocked ? '战' : '封'}</div>
          <span class="cn-code">第 ${mapChapterTab + 1}-${gIdx * 4 + sIdx + 1} 关</span>
          <span class="cn-name">${st.name.replace(/【.*?】/, '')}</span>
        `;
        node.addEventListener('click', () => startStage(absIdx));
        row.appendChild(node);
      });
      board.appendChild(wrap);
    });

    if (!runEndlessReady && accEndlessOpen) {
      const lockHint = document.createElement('div');
      lockHint.className = 'map-endless-banner is-locked';
      lockHint.innerHTML = `
        <div class="map-endless-info">
          <div class="map-endless-title-row">
            <span class="map-endless-title">神域无尽试炼</span>
            ${bestEndless > 0 ? `<span class="map-endless-badge">历史最高第 ${bestEndless} 层</span>` : ''}
          </div>
          <div class="map-endless-desc">当前骑士通关第六章第 44 关后，即可随时从此处直达神域挑战。</div>
        </div>
      `;
      board.appendChild(lockHint);
    }
  }

  // ---- 3A 骑士典籍（双页签：6职业树状独立进化树 + 15大传说神器殿堂） ----
  function openCodexModal() {
    Audio.click();
    if (appCtx.getRunState()) codexClassId = appCtx.getRunState().classId;
    renderCodexContent();
    $('modal-codex').classList.remove('hidden');
  }

  function renderCodexContent() {
    const storyTabBtn = $('tab-codex-story');
    if (storyTabBtn) storyTabBtn.className = 'btn btn-sm ' + (codexTab === 'story' ? 'btn-gold' : 'btn-outline');
    $('tab-codex-tree').className = 'btn btn-sm ' + (codexTab === 'tree' ? 'btn-gold' : 'btn-outline');
    $('tab-codex-art').className = 'btn btn-sm ' + (codexTab === 'art' ? 'btn-gold' : 'btn-outline');
    const wrap = $('codex-content');

    if (codexTab === 'story') {
      const chrons = (window.Hakimi.Story && window.Hakimi.Story.CHRONICLES) || [];
      const reached = Math.max(appCtx.getCodex().maxStageReached || 0, appCtx.getRunState() ? appCtx.getRunState().maxUnlockedStage || 0 : 0, (appCtx.getCodex().wins || 0) > 0 ? 40 : 0);
      const unlockedCnt = chrons.filter((c) => reached >= c.unlockStage).length;
      let html = `
        <div class="codex-story-head">
          <div class="codex-summary" style="margin:0">圣殿编年史已解锁：<b>${unlockedCnt} / ${chrons.length} 幕</b>（随远征通关章节自动解锁完整三百年日蚀真相）</div>
          <button id="btn-codex-replay-pro" class="btn btn-gold btn-sm">重温开场序幕</button>
        </div>
        <div class="chronicle-list">
      `;
      chrons.forEach((c) => {
        const isOpen = reached >= c.unlockStage;
        html += `
          <div class="chronicle-card ${isOpen ? 'open' : 'locked'}">
            <div class="chron-top">
              <span class="chron-act">${isOpen ? '◆' : '◇'} ${c.act}</span>
              <span class="chron-title">${isOpen ? c.title : '未解锁篇章'}</span>
            </div>
            <p class="chron-body">${isOpen ? c.body : `推进至第 ${c.unlockStage + 1} 关后自动解锁本幕圣殿密卷……`}</p>
          </div>
        `;
      });
      html += `</div>`;
      wrap.innerHTML = html;
      const repBtn = $('btn-codex-replay-pro');
      if (repBtn) {
        repBtn.onclick = () => {
          $('modal-codex').classList.add('hidden');
          if (window.Hakimi.IntroCinema) {
            window.Hakimi.IntroCinema.play();
          } else {
            openPrologueCinema();
          }
        };
      }
      return;
    }

    if (codexTab === 'art') {
      const allArts = window.Hakimi.ARTIFACTS || [];
      const hlNum = (txt) => String(txt || '').replace(/(\+?\d+(?:\.\d+)?%?(?:\s*回合|\s*层)?|【[^】]+】)/g, '<span class="hl-num">$1</span>');
      const formatArtStats = (s) => {
        if (!s) return '';
        const items = [];
        if (s.hp) items.push(`生命 +${s.hp}`);
        if (s.atk) items.push(`攻击 +${s.atk}`);
        if (s.def) items.push(`防御 +${s.def}`);
        if (s.crit) items.push(`暴击 +${s.crit}%`);
        if (s.dodge) items.push(`闪避 +${s.dodge}%`);
        if (s.startShield) items.push(`开战盾 +${s.startShield}`);
        if (s.lifesteal) items.push(`吸血 +${Math.round(s.lifesteal * 100)}%`);
        if (s.skillDmg) items.push(`技伤 +${Math.round(s.skillDmg * 100)}%`);
        return items.map((t) => `<span class="art-stat-pill">${t}</span>`).join('');
      };
      let html = `<div class="codex-summary">已收录传说突变神器：<b>${appCtx.getCodex().artifactsFound.length} / ${allArts.length}</b>（15 件通用神器 + 10 件职业专属核心神器 · 每件自带 3 大特技 + 百搭套装 +1）</div><div class="artifact-hall-grid">`;
      allArts.forEach((a) => {
        const got = appCtx.getCodex().artifactsFound.includes(a.name);
        const slotObj = EQUIP_SLOTS.find((s) => s.id === a.slot);
        const fakeItem = { kind: 'gear', slot: a.slot, rarity: 'artifact', isArtifact: true, name: a.name };
        const sigPill = a.signatureLabel ? `<span class="art-sig-badge">${a.signatureLabel}</span>` : '';
        html += `
          <div class="art-hall-card ${got ? 'is-collected' : 'is-uncollected'}">
            <div class="art-hall-top">
              <div class="art-icon-frame">${ItemIcons.renderImgHtml(fakeItem, 'item-art-icon item-art-md', 56)}</div>
              <div class="art-hall-meta">
                <div class="art-hall-head">
                  <div class="art-title-wrap">
                    <span class="art-name">${a.name}</span>
                    <span class="art-slot-tag">${slotObj ? slotObj.name : a.slot}</span>
                    ${sigPill}
                  </div>
                  <span class="codex-state-pill ${got ? 'is-got' : ''}">${got ? '◆ 已收录' : '◇ 未收录'}</span>
                </div>
                <div class="art-stat-pills">${formatArtStats(a.stats)}</div>
              </div>
            </div>
            <div class="art-skills-list">
              ${a.skills.map((s) => `
                <div class="art-skill-row">
                  <span class="art-sk-type ${s.type === 'active' ? 'is-active' : ''}">${s.type === 'active' ? '主动' : '被动'}</span>
                  <div class="art-sk-body"><b>${s.name}</b> — ${hlNum(s.desc)}</div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      });
      html += `</div>`;
      wrap.innerHTML = html;
      return;
    }

    let html = '';
    if (appCtx.getRunState()) {
      html += `<div class="codex-path"><b>◆ 本局独立血统路径：</b>${appCtx.getRunState().evolutionNames.join(' › ')}</div>`;
    }
    html += `<div class="codex-summary">已解锁职业：<b>${appCtx.getCodex().unlockedClasses.length}/${CLASS_ORDER.length}</b> ｜ 已探索血统节点：<b>${appCtx.getCodex().unlockedEvos.length}/${CLASS_ORDER.length * 120}</b> ｜ 通关次数：<b>${appCtx.getCodex().wins || 0}</b></div>`;
    html += `<div class="codex-tree-tabs">${CLASS_ORDER.map((cid) => `<button class="btn btn-sm ${cid === codexClassId ? 'btn-gold' : 'btn-outline'} codex-cls-tab" data-cid="${cid}">${CLASSES[cid].name}</button>`).join('')}</div>`;

    const cls = CLASSES[codexClassId];
    const romanBranch = ['I', 'II', 'III'];
    html += `<div class="tree-branch-grid">`;
    cls.branches.forEach((b, i) => {
      const id1 = `${codexClassId}:${i}`;
      const got1 = appCtx.getCodex().unlockedEvos.includes(id1);
      html += `
        <div class="tree-branch-col ${got1 ? 'is-awakened' : ''}">
          <div class="tb-root-head">
            <span class="tb-sigil">${romanBranch[i] || i + 1}</span>
            <div class="tb-root-title">
              <div class="tb-root">2阶 · ${b.name} ${got1 ? '<em class="tb-got-badge">已觉醒</em>' : ''}</div>
              <div class="tb-tag">${b.tag}</div>
            </div>
          </div>
          <div class="tb-desc">${b.desc}</div>
          <div class="tb-sub-list">
            ${b.subBranches
              .map((sb, j) => {
                const got2 = appCtx.getCodex().unlockedEvos.includes(`${codexClassId}:${i}-${j}`);
                const t4List = getEvolutionChoices(codexClassId, [i, j]) || [];
                const t4Pills = t4List.map((t4) => `<span class="tb-t4-pill">${t4.name}</span>`).join('');
                return `
                  <div class="tb-sub ${got2 ? 'got' : ''}">
                    <div class="tb-sub-head"><b>3阶 · ${sb.name}</b><span class="tb-sub-tag">${sb.tag}</span></div>
                    <div class="tb-t4-row"><span class="tb-t4-lbl">4阶分支</span>${t4Pills}</div>
                    <div class="tb-t5-note">衍生 9 条 5阶神话冠位</div>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      `;
    });
    html += `</div>`;
    wrap.innerHTML = html;
    wrap.querySelectorAll('.codex-cls-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        Audio.click();
        codexClassId = btn.dataset.cid;
        renderCodexContent();
      });
    });
  }

  function openFinalVictoryModal(goldEarned, isTrueEnding) {
    const secs = Math.max(1, (Date.now() - (appCtx.getRunState().startedAt || Date.now())) / 1000);
    const m = Math.floor(secs / 60), s = Math.floor(secs % 60);
    const story = window.Hakimi.Story || {};
    const trueObj = story.getTrueEndingForClass ? story.getTrueEndingForClass(appCtx.getRunState().classId) : { kicker: 'TRUE ENDING · 破晓传火', posterTitle: '原初星庭 · 真结局', beats: story.TRUE_ENDING_BEATS || [] };
    const beats = isTrueEnding ? trueObj.beats : (story.FALSE_ENDING_BEATS || story.TRUE_ENDING_BEATS || []);
    const rsNow = appCtx.getRunState();
    const isEndlessWin = !!(rsNow && rsNow.endlessFloor > 0);
    const eFloor = isEndlessWin ? rsNow.endlessFloor : 0;
    const eAffixes = isEndlessWin
      ? (Array.isArray(rsNow.endlessAffixes) && rsNow.endlessAffixes.length > 0
        ? rsNow.endlessAffixes
        : (rsNow.endlessAffix ? [rsNow.endlessAffix] : []))
      : [];
    const eAffixLabel = eAffixes.map((a) => a.name).join(' + ');
    const eShard = (isEndlessWin && rsNow.lastEndlessReward) ? rsNow.lastEndlessReward : (10 + eFloor * 2);
    const eMilestone = (isEndlessWin && rsNow.endlessMilestoneReward) ? rsNow.endlessMilestoneReward : null;
    const kicker = isEndlessWin
      ? `DIVINE REALM · 第 ${eFloor} 层突破${eAffixLabel ? `（词缀：${eAffixLabel}）` : ''}`
      : isTrueEnding
      ? trueObj.kicker
      : 'ACT V CLEAR · 表结局反转 · 隐藏第六章解封';
    const headingEl = $('final-modal-heading');
    if (headingEl) headingEl.textContent = isEndlessWin
      ? `神 域 · 第 ${eFloor} 层 突 破`
      : isTrueEnding
      ? '真 结 局 · 弑 神 破 晓'
      : '终 焉 王 座 已 破 · 隐 藏 境 开 启';

    const milestoneHtml = eMilestone
      ? `<div style="margin:8px 0;padding:8px 12px;border:1px solid rgba(255,209,102,0.55);border-radius:8px;background:rgba(68,45,14,0.35);font-size:13px;color:#f5d782;">
          <b>${eMilestone.floor} 层里程碑${eMilestone.isFirst ? '首通' : '奖励'}：</b>额外星辰碎片 +${eMilestone.bonusShards}${eMilestone.accessoryName ? `，并获赠高阶饰品「${eMilestone.accessoryRarity ? `${eMilestone.accessoryRarity}·` : ''}${eMilestone.accessoryName}」` : ''}
        </div>`
      : '';

    const boonCounts = (isEndlessWin && window.Hakimi.getEndlessBoonCounts)
      ? window.Hakimi.getEndlessBoonCounts(rsNow.endlessBoons)
      : {};
    const boonCount = (isEndlessWin && Array.isArray(rsNow.endlessBoons))
      ? (window.Hakimi.normalizeEndlessBoonIds ? window.Hakimi.normalizeEndlessBoonIds(rsNow.endlessBoons).length : rsNow.endlessBoons.length)
      : 0;
    const rawChoices = (isEndlessWin && Array.isArray(rsNow.pendingEndlessBoonChoices)) ? rsNow.pendingEndlessBoonChoices : [];
    const boonChoices = rawChoices
      .map((c) => (window.Hakimi.getEndlessBoonById ? window.Hakimi.getEndlessBoonById(c) : c))
      .filter(Boolean);
    const maxBoonStacks = window.Hakimi.ENDLESS_BOON_MAX_STACKS || 5;
    const diminishArr = window.Hakimi.ENDLESS_BOON_DIMINISH || [1, 1, 0.7, 0.7, 0.5];
    const fullBoonBonus = (isEndlessWin && rsNow.endlessBoonFullBonus) ? rsNow.endlessBoonFullBonus : 0;
    const boonsHtml = (isEndlessWin && boonChoices.length > 0)
      ? `<div id="endless-boon-wrap" style="margin-top:10px;text-align:left;">
          <div style="font-size:12px;color:#e8c973;font-weight:700;margin-bottom:6px;">
            神域赐福（3 选 1，单种上限 ${maxBoonStacks} 层，当前总计 ${boonCount} 层）
          </div>
          <div class="endless-boon-grid">
            ${boonChoices.map((b, idx) => {
              const curSt = boonCounts[b.id] || 0;
              const capSt = b.maxStacks || maxBoonStacks;
              const nextRate = diminishArr[curSt] !== undefined ? diminishArr[curSt] : 0.5;
              const rateHint = nextRate < 1 ? `<div style="font-size:10.5px;color:#e0b76a;margin-top:2px;">高层递减：本层按 ${Math.round(nextRate * 100)}% 生效</div>` : '';
              return `
              <button type="button" class="endless-boon-card" data-boon-idx="${idx}" style="text-align:left;padding:9px 10px;border-radius:8px;border:1px solid rgba(212,160,23,0.42);background:rgba(24,17,36,0.92);color:#f3ecf8;cursor:pointer;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <span style="font-size:13px;font-weight:800;color:#ffd166;">${b.name}</span>
                  <span class="boon-stack-tag" style="font-size:10.5px;color:#f6df9d;opacity:0.9;">${curSt}/${capSt} 层</span>
                </div>
                <div style="font-size:11px;color:#c9bce0;margin-top:3px;">${b.short}</div>
                ${rateHint}
              </button>
            `;
            }).join('')}
          </div>
        </div>`
      : (isEndlessWin && fullBoonBonus > 0)
      ? `<div style="margin-top:10px;padding:8px 12px;border:1px solid rgba(212,160,23,0.45);border-radius:8px;background:rgba(36,24,14,0.52);font-size:12px;color:#f5d782;text-align:left;">
          全部神域赐福均已修满 ${maxBoonStacks} 层上限，本层自动折算额外星辰碎片 +${fullBoonBonus}。
        </div>`
      : '';

    const beatsHtml = isEndlessWin
      ? `<p class="ending-beat">神域震颤，第 <b>${eFloor}</b> 层强敌已在你剑下溃散。本层奖励：<b>星辰碎片 +${eShard}</b>，<b>金币 +${goldEarned}</b>。</p>${milestoneHtml}${boonsHtml}`
      : beats.map((b) => `<p class="ending-beat">${b}</p>`).join('');
    $('final-summary').innerHTML = `
      <div class="ending-kicker">${kicker}</div>
      ${beatsHtml}
      <div class="ending-stats">
        <div><b>神话血统传记：</b>${(appCtx.getRunState().evolutionNames || [cls.name]).join(' › ')}</div>
        <div><b>通关耗时：</b>${m}分${s}秒 ｜ <b>无上限饰品：</b>${(appCtx.getRunState().accessories || []).length} 件 ｜ <b>终战赏金：</b>+${goldEarned} 金</div>
      </div>
    `;
    if (isEndlessWin && boonChoices.length > 0) {
      const wrap = $('endless-boon-wrap');
      const cards = wrap ? wrap.querySelectorAll('.endless-boon-card') : [];
      cards.forEach((btn) => {
        btn.onclick = () => {
          const rs = appCtx.getRunState();
          if (!rs || rs.endlessBoonPickedThisFloor) return;
          const idx = Number(btn.getAttribute('data-boon-idx'));
          const picked = boonChoices[idx];
          if (!picked || !picked.id) return;
          if (!Array.isArray(rs.endlessBoons)) rs.endlessBoons = [];
          rs.endlessBoons.push(picked.id);
          if (window.Hakimi.normalizeEndlessBoonIds) {
            rs.endlessBoons = window.Hakimi.normalizeEndlessBoonIds(rs.endlessBoons);
          }
          rs.endlessBoonPickedThisFloor = true;
          appCtx.saveRun();
          Audio.click();
          const newCounts = window.Hakimi.getEndlessBoonCounts ? window.Hakimi.getEndlessBoonCounts(rs.endlessBoons) : {};
          cards.forEach((other, oi) => {
            other.disabled = true;
            if (oi === idx) {
              other.style.borderColor = '#ffd166';
              other.style.background = 'rgba(84,54,14,0.68)';
              const tagEl = other.querySelector('.boon-stack-tag');
              if (tagEl) tagEl.textContent = `${newCounts[picked.id] || 1}/${picked.maxStacks || maxBoonStacks} 层`;
            } else {
              other.style.opacity = '0.45';
            }
          });
          const titleEl = wrap.querySelector('div');
          if (titleEl) {
            titleEl.textContent = `已选定「${picked.name}」（当前总计 ${rs.endlessBoons.length} 层）`;
          }
        };
      });
    }
    const cls = CLASSES[appCtx.getRunState().classId];
    Renderer.renderHeroPortrait($('final-knight-canvas'), appCtx.getRunState().classId, {
      t: 0.6,
      rimColor: cls.eyeColor,
      large: true,
      circle: false,
      fallback: {
        color: cls.color, accent: cls.accent, eyeColor: (appCtx.getRunState().visual && appCtx.getRunState().visual.eyeColor) || cls.eyeColor,
        helmet: cls.helmet, weapon: cls.weapon, visual: appCtx.getRunState().visual || {}, gearVisual: Renderer.buildGearVisual(appCtx.getRunState()),
        tier: appCtx.getRunState().tier, expression: 'victory',
      },
    });
    const sanctumBtn = $('btn-final-sanctum');
    if (sanctumBtn) {
      sanctumBtn.classList.toggle('hidden', !!isTrueEnding);
      sanctumBtn.onclick = () => {
        Audio.horn();
        closeAllModals();
        if (window.Hakimi.clearEndlessState) window.Hakimi.clearEndlessState(appCtx.getRunState());
        startStage(40);
      };
    }
    const endlessBtn = $('btn-final-endless');
    if (endlessBtn) {
      const rsNow = appCtx.getRunState();
      const curFloor = (rsNow && rsNow.endlessFloor) || 0;
      const nextFloor = curFloor > 0 ? curFloor + 1 : 1;
      endlessBtn.classList.toggle('hidden', !isTrueEnding && curFloor <= 0);
      endlessBtn.textContent = curFloor > 0
        ? `神域 · 继续第 ${nextFloor} 层（最高 ${appCtx.getCodex().bestEndlessFloor || curFloor} 层）`
        : '神域 · 挑战第 1 层';
      endlessBtn.onclick = () => {
        Audio.horn();
        closeAllModals();
        if (window.Hakimi.startEndlessRiftFloor) window.Hakimi.startEndlessRiftFloor(nextFloor);
      };
    }
    const fPoster = $('btn-final-poster');
    if (fPoster) {
      fPoster.textContent = isEndlessWin
        ? '保存神域战绩海报'
        : (isTrueEnding ? '保存真结局荣耀海报' : '保存终局通关海报');
      fPoster.onclick = async () => {
        Audio.click();
        fPoster.textContent = '生成海报中…';
        if (window.Hakimi.Poster) {
          await window.Hakimi.Poster.downloadBattlePoster(
            appCtx.getRunState(),
            isEndlessWin ? `神域 · 第 ${eFloor} 层` : (isTrueEnding ? trueObj.posterTitle : '终焉王座 · 哈基米暗影皇'),
            { grade: 'S', turns: 0, breaks: 0, parries: 0 },
            !isEndlessWin
          );
          fPoster.textContent = isEndlessWin ? '神域海报已保存' : '终局海报已保存';
        }
      };
    }
    $('modal-final').classList.remove('hidden');
  }


  function openSkillsModal() {
    Audio.click();
    renderSkillsModal();
    $('modal-skills').classList.remove('hidden');
  }


  function renderSkillsModal() {
    const comp = window.Hakimi.computePlayerStats(appCtx.getRunState());
    const sp = appCtx.getRunState().skillPoints || 0;
    const spentSp = calcTotalSpentSp(appCtx.getRunState());
    const spBar = $('skills-sp-bar');
    spBar.innerHTML = `
      <span>当前骑士等级：Lv.${appCtx.getRunState().level || 1} ｜ 可用技能点（SP）：<b>${sp}</b> 点（升级消耗：Lv.2需1 · Lv.3需2 · Lv.4需3 · Lv.5需4）</span>
      ${spentSp > 0 ? `<button id="btn-skills-respec" class="btn btn-outline btn-sm" style="margin-left:10px;padding:3px 10px;font-size:11px;">免费洗点返还 ${spentSp} SP</button>` : ''}
    `;
    const respecBtn = $('btn-skills-respec');
    if (respecBtn) {
      respecBtn.onclick = () => {
        appCtx.getRunState().skillPoints = (appCtx.getRunState().skillPoints || 0) + spentSp;
        appCtx.getRunState().skillLevels = (appCtx.getRunState().skillLevels || [1, 1, 1]).map((lv) => (lv > 0 ? 1 : 0));
        appCtx.getRunState().potentialLv = 0;
        Audio.ascend();
        saveRun();
        if (appCtx.getBattle()) {
          const fresh = window.Hakimi.computePlayerStats(appCtx.getRunState());
          appCtx.getBattle().state.player.skills = fresh.skills;
          if (appCtx.getBattle().syncAppearance) appCtx.getBattle().syncAppearance(appCtx.getRunState());
          renderBattleControls(appCtx.getBattle().state);
        }
        renderSkillsModal();
        updateTopBar();
      };
    }
    const grid = $('skills-upgrade-grid');
    grid.innerHTML = '';

    const romanIdx = ['I', 'II', 'III'];
    const hlNum = (txt) => String(txt || '').replace(/(\+?\d+(?:\.\d+)?%?(?:\s*回合|\s*层)?|【[^】]+】)/g, '<span class="hl-num">$1</span>');
    comp.skills.forEach((sk, idx) => {
      const lv = sk.level;
      const isMax = lv >= 5;
      const locked = lv <= 0;
      const cost = getSkillUpgradeCost(lv);
      const canAfford = !locked && !isMax && sp >= cost;
      const card = document.createElement('div');
      card.className = 'sk-up-card' + (isMax ? ' is-max' : '');
      const pips = [1, 2, 3, 4, 5].map((n) => `<span class="sk-pip ${lv >= n ? 'on' : ''}"></span>`).join('');
      let nextPreviewHtml = '';
      if (!isMax && !locked) {
        const dmgScale = window.Hakimi.SKILL_DMG_SCALE || [1, 1, 1.15, 1.32, 1.50, 1.72];
        const curBoost = Math.round((dmgScale[lv] - 1) * 100);
        const nxtBoost = Math.round((dmgScale[lv + 1] - 1) * 100);
        const perks = [`威力加成 +${curBoost}% → +${nxtBoost}%`];
        if (lv + 1 === 3) perks.push('解锁职业专属机制进阶');
        if (lv + 1 === 4) perks.push(sk.cd > 2 ? '基础冷却 -1 回合 + 高阶特效' : '解锁宗师高阶特效');
        if (lv + 1 === 5) perks.push('圆满质变：必定暴击 + 特效倍增');
        nextPreviewHtml = `<div class="sk-next-preview"><b>升至 Lv.${lv + 1} 预览（消耗 ${cost} SP）：</b>${perks.join(' · ')}</div>`;
      } else if (isMax) {
        nextPreviewHtml = `<div class="sk-next-preview is-max-preview"><b>◆ 体系圆满：</b>技能威力与专属质变特效已全面觉醒。</div>`;
      }
      card.innerHTML = `
        <div class="sk-rune-orb"><span>${locked ? '封' : (romanIdx[idx] || idx + 1)}</span></div>
        <div class="sk-up-head">
          <span>${sk.name}</span>
          <span>${locked ? `Lv.${sk.unlockLevel} 解锁` : `Lv.${lv} / 5`}</span>
        </div>
        <div class="sk-up-pips">${pips}</div>
        <div class="lc-stats">基础冷却 · ${sk.cd} 回合</div>
        <div class="lc-skill">${hlNum(sk.desc)}</div>
        ${nextPreviewHtml}
        <button class="btn ${canAfford ? 'btn-gold' : 'btn-muted'} sk-up-btn" ${canAfford ? '' : 'disabled'}>
          ${locked ? `达到 Lv.${sk.unlockLevel} 自动习得` : isMax ? '◆ 已达体系圆满 Lv.5' : canAfford ? `消耗 ${cost} SP · 研习至 Lv.${lv + 1}` : `需 ${cost} SP（还差 ${cost - sp} 点）`}
        </button>
      `;
      const btn = card.querySelector('.sk-up-btn');
      btn.addEventListener('click', () => {
        if (locked || isMax || (appCtx.getRunState().skillPoints || 0) < cost) return;
        appCtx.getRunState().skillPoints -= cost;
        appCtx.getRunState().skillLevels[idx] = lv + 1;
        Audio.ascend();
        saveRun();
        // 若正在战场首回合/玩家回合，立刻刷新当前战斗技能威力
        if (appCtx.getBattle()) {
          const fresh = window.Hakimi.computePlayerStats(appCtx.getRunState());
          appCtx.getBattle().state.player.skills = fresh.skills;
          renderBattleControls(appCtx.getBattle().state);
        }
        renderSkillsModal();
        updateTopBar();
      });
      grid.appendChild(card);
    });

    // v25.0 溢出技能点回收槽：全 3 技能达到 Lv.5 圆满后，自动解锁「星核潜能突破」，杜绝技能点浪费！
    const allSkillsMaxed = comp.skills.every((s) => s.level >= 5);
    const potLv = appCtx.getRunState().potentialLv || 0;
    if (allSkillsMaxed || potLv > 0) {
      const potCard = document.createElement('div');
      potCard.className = 'sk-up-card is-max';
      potCard.style.gridColumn = '1 / -1';
      potCard.style.borderColor = 'rgba(226, 186, 102, 0.72)';
      potCard.innerHTML = `
        <div class="sk-up-head" style="justify-content:center;gap:12px;">
          <span>◆ 星核潜能突破（溢出技能点回收）</span>
          <span style="color:#e6c67c">当前 Lv.${potLv}（基础全属性 +${potLv * 4}%）</span>
        </div>
        <div class="lc-skill" style="text-align:center;">三大技能均已圆满！每消耗 1 点溢出技能点（SP），永久提升基础生命、攻击、防御 +4%。</div>
        <button id="btn-sp-potential" class="btn ${sp > 0 ? 'btn-gold' : 'btn-muted'} sk-up-btn" ${sp > 0 ? '' : 'disabled'}>
          ${sp > 0 ? `消耗 1 SP · 突破至潜能 Lv.${potLv + 1}（全属性 +${(potLv + 1) * 4}%）` : '继续升级获取更多技能点'}
        </button>
      `;
      potCard.querySelector('#btn-sp-potential').addEventListener('click', () => {
        if ((appCtx.getRunState().skillPoints || 0) <= 0) return;
        appCtx.getRunState().skillPoints--;
        appCtx.getRunState().potentialLv = (appCtx.getRunState().potentialLv || 0) + 1;
        Audio.ascend();
        saveRun();
        if (appCtx.getBattle() && appCtx.getBattle().syncAppearance) appCtx.getBattle().syncAppearance(appCtx.getRunState());
        renderSkillsModal();
        updateTopBar();
      });
      grid.appendChild(potCard);
    }
  }

  return {
    openAstrolabeModal,
    renderAstrolabeModal,
    openSaveCodeModal,
    equipItemFromBag,
    sellItemFromBag,
    autoEquipBest,
    sellLowRarityBag,
    openEquipModal,
    renderEquipModal,
    openAscensionModal,
    openShopModal,
    renderShopContent,
    setShopTab(tab) { shopTab = tab; },
    openEventModal,
    openMapModal,
    renderMapBoard,
    openCodexModal,
    renderCodexContent,
    setCodexTab(tab) { codexTab = tab; },
    openFinalVictoryModal,
    openSkillsModal,
    renderSkillsModal,
    checkBagOverflow,
    openBagOverflowModal,
  };
};
