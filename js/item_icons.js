// 哈基米骑士 - 暗黑中世纪 2D 装备/饰品/神器程序化绘像引擎
// 根据 部位 × 兵器/防具造型 × 7档品质材质 实时生成高精手绘质感图标，并与角色实时换装共享外观解析！
window.Hakimi = window.Hakimi || {};

window.Hakimi.ItemIcons = (function () {
  const iconCache = {};

  // 7 档品质完整金属材质与发光宝石配色（高光 / 主材 / 暗部 / 镶边 / 宝石 / 背景底光）
  const MAT_PALETTES = {
    iron: {
      hi: '#d1d5db', mid: '#7d8594', dark: '#2e333d',
      trim: '#a1a8b5', gem: '#cbd5e1', bgTop: '#262a33', bgBot: '#101218', glow: 'rgba(156,163,175,0.45)',
    },
    bronze: {
      hi: '#ffd09b', mid: '#c97b3b', dark: '#542c0f',
      trim: '#eab36c', gem: '#fbbf24', bgTop: '#332215', bgBot: '#140c07', glow: 'rgba(217,140,74,0.55)',
    },
    silver: {
      hi: '#ffffff', mid: '#cbd5e1', dark: '#4b5a70',
      trim: '#e0f2fe', gem: '#60a5fa', bgTop: '#222d3d', bgBot: '#0d131c', glow: 'rgba(226,232,240,0.62)',
    },
    gold: {
      hi: '#fff7c2', mid: '#eab326', dark: '#754605',
      trim: '#fde047', gem: '#ef4444', bgTop: '#3b2b0e', bgBot: '#171005', glow: 'rgba(255,209,102,0.75)',
    },
    diamond: {
      hi: '#ecfeff', mid: '#38bdf8', dark: '#0e4866',
      trim: '#a5f3fc', gem: '#f0abfc', bgTop: '#0d3142', bgBot: '#06151f', glow: 'rgba(72,202,228,0.82)',
    },
    star: {
      hi: '#fae8ff', mid: '#a855f7', dark: '#36115c',
      trim: '#e879f9', gem: '#38bdf8', bgTop: '#2c1147', bgBot: '#10061c', glow: 'rgba(199,125,255,0.88)',
    },
    artifact: {
      hi: '#fffbeb', mid: '#ff9e00', dark: '#7c1717',
      trim: '#fde047', gem: '#ff2a5f', bgTop: '#47151a', bgBot: '#17060a', glow: 'rgba(255,158,0,0.98)',
    },
  };

  function getPalette(rarity) {
    return MAT_PALETTES[rarity] || MAT_PALETTES.iron;
  }

  // 解析每件装备的视觉造型子类（供图标与纸娃娃换装共用，确保图标和身上穿的 100% 一致！）
  function detectVisualStyle(item) {
    if (!item) return { kind: 'empty', subtype: 'none', rarity: 'iron', palette: MAT_PALETTES.iron };
    const name = (item.name || '') + ' ' + (item.subtype || '') + ' ' + (item.setName || '');
    const rarity = item.isArtifact ? 'artifact' : (item.rarity || 'iron');
    const palette = getPalette(rarity);

    if (item.kind === 'accessory') {
      let sub = 'amulet';
      if (/戒|环/.test(name)) sub = 'ring';
      else if (/杯|壶|血瓶/.test(name)) sub = 'chalice';
      else if (/眼|瞳|珠|核|石|晶|镜/.test(name)) sub = 'orb';
      else if (/章|徽|勋|封|针|十字/.test(name)) sub = 'crest';
      else if (/牙|骨|爪|角|颅|骸/.test(name)) sub = 'relic';
      else if (/羽|翼|风/.test(name)) sub = 'feather';
      else if (/书|卷|鼓|经|典/.test(name)) sub = 'tome';
      return { kind: 'accessory', subtype: sub, rarity, palette };
    }

    const slot = item.slot || 'weapon';
    let sub = 'default';
    if (slot === 'weapon') {
      if (/瓶|壶|杯|樽|药|露|炉|坩埚/.test(name)) sub = 'flask';
      else if (/盾|壁垒/.test(name)) sub = 'shield';
      else if (/天平|秤/.test(name)) sub = 'scale';
      else if (/法典|卷轴|经书|圣书/.test(name)) sub = 'tome';
      else if (/斧/.test(name)) sub = 'axe';
      else if (/锤|链枷|破城|晨星/.test(name)) sub = 'hammer';
      else if (/枪|戟|矛/.test(name)) sub = 'spear';
      else if (/镰/.test(name)) sub = 'scythe';
      else if (/杖|权杖/.test(name)) sub = 'staff';
      else if (/细剑|刺剑|轻剑/.test(name)) sub = 'rapier';
      else sub = 'greatsword';
    } else if (slot === 'helmet') {
      if (/角|龙|魔|噬|血/.test(name)) sub = 'horned';
      else if (/冠|王|圣|翼|皇|光|神/.test(name)) sub = 'crowned';
      else if (/喙|比武|幽|暗|面甲|荆棘/.test(name)) sub = 'beaked';
      else sub = 'greathelm';
    } else if (slot === 'armor') {
      if (/袍|法|影|幽|教团|织/.test(name)) sub = 'robe';
      else if (/鳞|锁子|虫|甲壳/.test(name)) sub = 'scale';
      else sub = 'plate';
    } else if (slot === 'pants') {
      if (/裙|袍|圣|王/.test(name)) sub = 'skirt';
      else sub = 'greaves';
    } else if (slot === 'boots') {
      if (/羽|风|星|影|舞/.test(name)) sub = 'winged';
      else sub = 'heavy';
    } else if (slot === 'backpack') {
      sub = 'pack';
    }

    return { kind: 'gear', slot, subtype: sub, rarity, palette, isArtifact: !!item.isArtifact };
  }

  function drawMetalPath(ctx, pal, x1, y1, x2, y2) {
    const g = ctx.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, pal.hi);
    g.addColorStop(0.45, pal.mid);
    g.addColorStop(1, pal.dark);
    return g;
  }

  function drawGem(ctx, x, y, r, color) {
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = 7;
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.45, color);
    g.addColorStop(1, '#12081a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r * 0.85, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r * 0.85, y);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // ---- 各类暗黑装备高精绘法（标准 64×64 坐标系） ----
  function drawWeaponIcon(ctx, sub, pal, rarity) {
    ctx.save();
    ctx.translate(32, 32);

    if (sub === 'flask') {
      // 炼金秘瓶 / 熔炉药壶
      ctx.fillStyle = '#3c2a1d';
      ctx.strokeStyle = '#140c06';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-5, -23, 10, 6);
      ctx.strokeRect(-5, -23, 10, 6);
      ctx.fillStyle = drawMetalPath(ctx, pal, -6, -18, 6, -10);
      ctx.fillRect(-6, -18, 12, 9);
      ctx.strokeRect(-6, -18, 12, 9);
      ctx.fillStyle = '#181322';
      ctx.beginPath();
      ctx.moveTo(-6, -9);
      ctx.lineTo(-17, 13);
      ctx.quadraticCurveTo(-18, 22, -8, 23);
      ctx.lineTo(8, 23);
      ctx.quadraticCurveTo(18, 22, 17, 13);
      ctx.lineTo(6, -9);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.hi;
      ctx.lineWidth = 1.6;
      ctx.stroke();
      // 瓶内发光秘液
      ctx.fillStyle = pal.gem || '#72efdd';
      ctx.beginPath();
      ctx.moveTo(-11, 5);
      ctx.lineTo(-14, 14);
      ctx.quadraticCurveTo(-14, 19, -7, 20);
      ctx.lineTo(7, 20);
      ctx.quadraticCurveTo(14, 19, 14, 14);
      ctx.lineTo(11, 5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(-7, 11, 2.2, 5.5, 0.25, 0, Math.PI * 2);
      ctx.fill();
      drawGem(ctx, 0, 12, 3.6, '#fff3c4');
    } else if (sub === 'shield') {
      // 重装塔盾
      ctx.fillStyle = drawMetalPath(ctx, pal, -19, -22, 19, 22);
      ctx.strokeStyle = '#140c06';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, -23);
      ctx.lineTo(18, -16);
      ctx.lineTo(16, 4);
      ctx.quadraticCurveTo(12, 17, 0, 24);
      ctx.quadraticCurveTo(-12, 17, -16, 4);
      ctx.lineTo(-18, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = pal.hi;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(13, -12);
      ctx.lineTo(11, 3);
      ctx.quadraticCurveTo(8, 13, 0, 18);
      ctx.quadraticCurveTo(-8, 13, -11, 3);
      ctx.lineTo(-13, -12);
      ctx.closePath();
      ctx.stroke();
      drawGem(ctx, 0, -2, 5, pal.gem);
    } else if (sub === 'scale') {
      // 帝国圣座天秤
      ctx.strokeStyle = pal.hi || '#f3d28f';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.lineTo(0, 21);
      ctx.moveTo(-12, 21);
      ctx.lineTo(12, 21);
      ctx.moveTo(-19, -12);
      ctx.lineTo(19, -12);
      ctx.stroke();
      ctx.lineWidth = 1.4;
      [-17, 17].forEach((sx) => {
        ctx.beginPath();
        ctx.moveTo(sx, -12);
        ctx.lineTo(sx - 6, 4);
        ctx.moveTo(sx, -12);
        ctx.lineTo(sx + 6, 4);
        ctx.stroke();
        ctx.fillStyle = pal.mid;
        ctx.beginPath();
        ctx.arc(sx, 4, 6.5, 0, Math.PI);
        ctx.fill();
        ctx.stroke();
      });
      drawGem(ctx, 0, -21, 3.6, pal.gem);
    } else if (sub === 'tome') {
      // 圣典卷册
      ctx.fillStyle = pal.dark;
      ctx.strokeStyle = pal.hi;
      ctx.lineWidth = 1.8;
      ctx.fillRect(-16, -20, 32, 40);
      ctx.strokeRect(-16, -20, 32, 40);
      ctx.fillStyle = pal.mid;
      ctx.fillRect(-11, -16, 23, 32);
      drawGem(ctx, 0, 0, 5.5, pal.gem);
    } else if (sub === 'axe') {
      ctx.rotate(-Math.PI / 5);
      // 战斧长柄
      ctx.fillStyle = '#5c3a21';
      ctx.strokeStyle = '#140c06';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-3, -24, 6, 48);
      ctx.strokeRect(-3, -24, 6, 48);
      // 双刃斧头
      ctx.fillStyle = drawMetalPath(ctx, pal, -22, -20, 22, 6);
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(18, -24, 21, -8);
      ctx.quadraticCurveTo(17, 6, 3, 2);
      ctx.lineTo(3, -12);
      ctx.lineTo(-3, -12);
      ctx.lineTo(-3, 2);
      ctx.quadraticCurveTo(-17, 6, -21, -8);
      ctx.quadraticCurveTo(-18, -24, 0, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 刃口亮边
      ctx.strokeStyle = pal.hi;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(19, -14); ctx.quadraticCurveTo(22, -8, 17, 1);
      ctx.moveTo(-19, -14); ctx.quadraticCurveTo(-22, -8, -17, 1);
      ctx.stroke();
      drawGem(ctx, 0, -10, 4.5, pal.gem);
    } else if (sub === 'hammer') {
      ctx.rotate(-Math.PI / 5);
      ctx.fillStyle = '#4f321e';
      ctx.strokeStyle = '#140c06';
      ctx.lineWidth = 1.6;
      ctx.fillRect(-3, -18, 6, 42);
      ctx.strokeRect(-3, -18, 6, 42);
      // 哥特重战锤头
      ctx.fillStyle = drawMetalPath(ctx, pal, -19, -22, 19, -2);
      ctx.beginPath();
      ctx.roundRect(-18, -21, 36, 17, 3);
      ctx.fill();
      ctx.stroke();
      // 金边束带
      ctx.fillStyle = pal.trim;
      ctx.fillRect(-4, -22, 8, 19);
      ctx.strokeRect(-4, -22, 8, 19);
      // 顶刺
      ctx.fillStyle = pal.hi;
      ctx.beginPath();
      ctx.moveTo(-4, -22); ctx.lineTo(0, -29); ctx.lineTo(4, -22); ctx.closePath();
      ctx.fill();
      drawGem(ctx, 0, -12.5, 4.2, pal.gem);
    } else if (sub === 'spear') {
      ctx.rotate(-Math.PI / 4);
      // 骑枪长杆
      ctx.fillStyle = '#5c3a21';
      ctx.strokeStyle = '#140c06';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-2.2, -10, 4.4, 38);
      ctx.strokeRect(-2.2, -10, 4.4, 38);
      // 绯红战旗
      ctx.fillStyle = pal.gem;
      ctx.beginPath();
      ctx.moveTo(2.2, -6); ctx.lineTo(14, -2); ctx.lineTo(8, 3); ctx.lineTo(13, 8); ctx.lineTo(2.2, 6);
      ctx.closePath();
      ctx.fill();
      // 尖锐枪刃
      ctx.fillStyle = drawMetalPath(ctx, pal, -7, -30, 7, -6);
      ctx.beginPath();
      ctx.moveTo(0, -31);
      ctx.lineTo(7, -14);
      ctx.lineTo(3, -8);
      ctx.lineTo(-3, -8);
      ctx.lineTo(-7, -14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 横翼护手
      ctx.fillStyle = pal.trim;
      ctx.fillRect(-8, -9, 16, 3.5);
    } else if (sub === 'scythe') {
      ctx.rotate(-Math.PI / 8);
      // 曲柄
      ctx.strokeStyle = '#472d1c';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-6, 24);
      ctx.quadraticCurveTo(-4, 0, 2, -20);
      ctx.stroke();
      // 月轮巨镰刀身
      ctx.fillStyle = drawMetalPath(ctx, pal, -18, -26, 24, -4);
      ctx.strokeStyle = '#140c06';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(2, -21);
      ctx.quadraticCurveTo(22, -24, 24, -4);
      ctx.quadraticCurveTo(13, -15, -4, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 寒光刃锋
      ctx.strokeStyle = pal.hi;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(4, -20); ctx.quadraticCurveTo(20, -21, 22, -6);
      ctx.stroke();
      drawGem(ctx, 2, -16, 4.2, pal.gem);
    } else if (sub === 'staff') {
      ctx.rotate(-Math.PI / 5);
      // 符文法杖
      ctx.fillStyle = drawMetalPath(ctx, pal, -3, -10, 3, 26);
      ctx.strokeStyle = '#140c06';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-2.6, -9, 5.2, 35);
      ctx.strokeRect(-2.6, -9, 5.2, 35);
      // 顶部法爪
      ctx.strokeStyle = pal.trim;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -16, 9, 0.25 * Math.PI, 0.75 * Math.PI, true);
      ctx.stroke();
      // 悬空魔法晶球
      ctx.save();
      ctx.shadowColor = pal.gem;
      ctx.shadowBlur = 12;
      const og = ctx.createRadialGradient(-2, -18, 1, 0, -16, 7.5);
      og.addColorStop(0, '#ffffff');
      og.addColorStop(0.5, pal.gem);
      og.addColorStop(1, pal.dark);
      ctx.fillStyle = og;
      ctx.beginPath();
      ctx.arc(0, -16, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (sub === 'rapier') {
      ctx.rotate(-Math.PI / 4);
      // 细剑长刃
      ctx.fillStyle = drawMetalPath(ctx, pal, -3, -30, 3, 10);
      ctx.strokeStyle = '#140c06';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(0, -31); ctx.lineTo(3, 10); ctx.lineTo(-3, 10); ctx.closePath();
      ctx.fill(); ctx.stroke();
      // 华丽笼手护锷
      ctx.strokeStyle = pal.trim;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(0, 12, 9, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#4a1d24';
      ctx.fillRect(-2, 13, 4, 11);
      drawGem(ctx, 0, 11, 3.5, pal.gem);
    } else {
      // 斩马巨剑（默认经典骑士阔剑）
      ctx.rotate(-Math.PI / 4);
      // 阔刃剑身
      ctx.fillStyle = drawMetalPath(ctx, pal, -7, -28, 7, 10);
      ctx.strokeStyle = '#120b16';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, -30);
      ctx.lineTo(6.5, -20);
      ctx.lineTo(5.2, 9);
      ctx.lineTo(-5.2, 9);
      ctx.lineTo(-6.5, -20);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 中央血槽反光
      ctx.strokeStyle = pal.hi;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, -24); ctx.lineTo(0, 6);
      ctx.stroke();
      // 雕花十字护手
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.moveTo(-13, 8); ctx.lineTo(13, 8); ctx.lineTo(10, 13); ctx.lineTo(-10, 13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // 剑柄与球首
      ctx.fillStyle = '#451a24';
      ctx.fillRect(-2.5, 13, 5, 10);
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.arc(0, 24.5, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      drawGem(ctx, 0, 10.5, 4, pal.gem);
    }

    // 钻石/星辰/神器级附魔剑气光点
    if (rarity === 'diamond' || rarity === 'star' || rarity === 'artifact') {
      ctx.fillStyle = pal.hi;
      ctx.shadowColor = pal.trim;
      ctx.shadowBlur = 8;
      [[-15, -14], [16, -6], [-12, 14]].forEach(([px, py]) => {
        ctx.beginPath();
        ctx.arc(px, py, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.restore();
  }

  function drawHelmetIcon(ctx, sub, pal) {
    ctx.save();
    ctx.translate(32, 34);
    ctx.strokeStyle = '#120b16';
    ctx.lineWidth = 1.6;

    // 背后羽饰 / 角 / 王冠
    if (sub === 'horned') {
      ctx.fillStyle = drawMetalPath(ctx, pal, -26, -24, -10, -4);
      ctx.beginPath();
      ctx.moveTo(-14, -8); ctx.quadraticCurveTo(-26, -14, -22, -26); ctx.quadraticCurveTo(-17, -17, -10, -15);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(14, -8); ctx.quadraticCurveTo(26, -14, 22, -26); ctx.quadraticCurveTo(17, -17, 10, -15);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (sub === 'crowned') {
      // 双圣翼 + 王冠
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.moveTo(-14, -6); ctx.lineTo(-24, -18); ctx.lineTo(-18, -2); ctx.closePath();
      ctx.moveTo(14, -6); ctx.lineTo(24, -18); ctx.lineTo(18, -2); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-11, -16); ctx.lineTo(-9, -25); ctx.lineTo(-3, -20); ctx.lineTo(0, -27);
      ctx.lineTo(3, -20); ctx.lineTo(9, -25); ctx.lineTo(11, -16);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if (sub === 'beaked') {
      // 飘逸绯红盔缨
      ctx.fillStyle = pal.gem;
      ctx.beginPath();
      ctx.moveTo(0, -18); ctx.quadraticCurveTo(16, -28, 22, -12); ctx.quadraticCurveTo(10, -16, 2, -13);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = pal.gem;
      ctx.beginPath();
      ctx.moveTo(-4, -18); ctx.quadraticCurveTo(-18, -27, -21, -11); ctx.quadraticCurveTo(-10, -14, -2, -15);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // 头盔主体
    ctx.fillStyle = drawMetalPath(ctx, pal, -16, -18, 16, 18);
    ctx.beginPath();
    if (sub === 'beaked') {
      ctx.moveTo(-14, -10);
      ctx.quadraticCurveTo(0, -24, 14, -10);
      ctx.lineTo(17, 4);
      ctx.lineTo(0, 17);
      ctx.lineTo(-17, 4);
      ctx.closePath();
    } else {
      ctx.roundRect(-16, -17, 32, 33, [12, 12, 6, 6]);
    }
    ctx.fill();
    ctx.stroke();

    // 十字金边护额
    ctx.fillStyle = pal.trim;
    ctx.fillRect(-2.5, -16, 5, 31);
    ctx.fillRect(-15, -3, 30, 5);

    // 暗影眼缝 + 发光双眸
    ctx.fillStyle = '#0a0710';
    ctx.fillRect(-12, -2, 24, 4.5);
    ctx.fillStyle = pal.gem;
    ctx.shadowColor = pal.gem;
    ctx.shadowBlur = 7;
    ctx.fillRect(-9, -1, 5.5, 2.5);
    ctx.fillRect(3.5, -1, 5.5, 2.5);
    ctx.shadowBlur = 0;

    // 透气孔
    ctx.fillStyle = '#140f1c';
    [-8, -5, 5, 8].forEach((bx) => {
      ctx.beginPath();
      ctx.arc(bx, 8, 1.3, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawArmorIcon(ctx, sub, pal) {
    ctx.save();
    ctx.translate(32, 33);
    ctx.strokeStyle = '#120b16';
    ctx.lineWidth = 1.6;

    // 两侧厚重肩甲
    ctx.fillStyle = drawMetalPath(ctx, pal, -24, -18, -8, 2);
    ctx.beginPath();
    ctx.ellipse(-16, -9, 9, 8, -0.35, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(16, -9, 9, 8, 0.35, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();

    // 胸甲主体
    ctx.fillStyle = drawMetalPath(ctx, pal, -16, -16, 16, 20);
    ctx.beginPath();
    ctx.moveTo(-14, -16);
    ctx.lineTo(-5, -12);
    ctx.lineTo(5, -12);
    ctx.lineTo(14, -16);
    ctx.lineTo(16, 2);
    ctx.lineTo(11, 18);
    ctx.lineTo(0, 22);
    ctx.lineTo(-11, 18);
    ctx.lineTo(-16, 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    if (sub === 'scale') {
      // 龙鳞纹路
      ctx.strokeStyle = pal.dark;
      ctx.lineWidth = 1.2;
      for (let ry = -6; ry <= 12; ry += 6) {
        for (let rx = -9; rx <= 9; rx += 6) {
          ctx.beginPath();
          ctx.arc(rx + (ry % 12 === 0 ? 0 : 3), ry, 3.2, 0, Math.PI);
          ctx.stroke();
        }
      }
    } else if (sub === 'robe') {
      // 教团中轴披挂战袍
      ctx.fillStyle = pal.gem;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(-5, -11, 10, 31);
      ctx.globalAlpha = 1;
    }

    // 鎏金镶边与胸口核心宝石
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-11, -11); ctx.lineTo(0, 4); ctx.lineTo(11, -11);
    ctx.moveTo(-10, 12); ctx.lineTo(10, 12);
    ctx.stroke();
    drawGem(ctx, 0, -2, 5, pal.gem);
    ctx.restore();
  }

  function drawPantsIcon(ctx, sub, pal) {
    ctx.save();
    ctx.translate(32, 33);
    ctx.strokeStyle = '#120b16';
    ctx.lineWidth = 1.6;

    // 战腰带
    ctx.fillStyle = pal.trim;
    ctx.fillRect(-16, -20, 32, 7);
    ctx.strokeRect(-16, -20, 32, 7);

    // 腿甲双腿 / 战裙甲片
    ctx.fillStyle = drawMetalPath(ctx, pal, -16, -13, 16, 22);
    if (sub === 'skirt') {
      ctx.beginPath();
      ctx.moveTo(-15, -13); ctx.lineTo(15, -13); ctx.lineTo(20, 18);
      ctx.lineTo(4, 21); ctx.lineTo(0, 11); ctx.lineTo(-4, 21); ctx.lineTo(-20, 18);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // 中央战裙布幡
      ctx.fillStyle = pal.gem;
      ctx.beginPath();
      ctx.moveTo(-5, -12); ctx.lineTo(5, -12); ctx.lineTo(7, 16); ctx.lineTo(0, 21); ctx.lineTo(-7, 16);
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-15, -13); ctx.lineTo(15, -13); ctx.lineTo(17, 21);
      ctx.lineTo(4, 21); ctx.lineTo(0, 0); ctx.lineTo(-4, 21); ctx.lineTo(-17, 21);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // 护膝浮雕
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.ellipse(-10, 7, 4.5, 5.5, 0, 0, Math.PI * 2);
      ctx.ellipse(10, 7, 4.5, 5.5, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
    drawGem(ctx, 0, -16.5, 4, pal.gem);
    ctx.restore();
  }

  function drawBootsIcon(ctx, sub, pal) {
    ctx.save();
    ctx.translate(32, 34);
    ctx.strokeStyle = '#120b16';
    ctx.lineWidth = 1.6;

    // 疾风小银翼
    if (sub === 'winged') {
      ctx.fillStyle = pal.hi;
      ctx.beginPath();
      ctx.moveTo(-12, -12); ctx.lineTo(-25, -22); ctx.lineTo(-18, -8); ctx.lineTo(-24, -4); ctx.lineTo(-12, -2);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    // 中世纪铁靴主体
    ctx.fillStyle = drawMetalPath(ctx, pal, -14, -20, 20, 18);
    ctx.beginPath();
    ctx.moveTo(-12, -19);
    ctx.lineTo(5, -19);
    ctx.lineTo(6, 2);
    ctx.quadraticCurveTo(22, 4, 22, 14);
    ctx.lineTo(20, 18);
    ctx.lineTo(-14, 18);
    ctx.lineTo(-14, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // 护胫金边与靴扣
    ctx.fillStyle = pal.trim;
    ctx.fillRect(-13, -19, 19, 5);
    ctx.strokeRect(-13, -19, 19, 5);
    ctx.fillRect(-14, 14, 34, 4);
    drawGem(ctx, -3, -4, 4, pal.gem);
    ctx.restore();
  }

  function drawBackpackIcon(ctx, sub, pal) {
    ctx.save();
    // 顶部金属挂环与双肩背带
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(32, 14, 5, Math.PI, 0);
    ctx.stroke();
    // 囊身主体（中世纪铆钉皮革/圣金行军囊）
    ctx.fillStyle = pal.mid;
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(14, 17, 36, 36, 8);
    ctx.fill();
    ctx.stroke();
    // 顶部翻盖
    ctx.fillStyle = pal.hi;
    ctx.beginPath();
    ctx.moveTo(14, 24);
    ctx.quadraticCurveTo(32, 34, 50, 24);
    ctx.lineTo(50, 19);
    ctx.quadraticCurveTo(32, 14, 14, 19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // 中央鎏金卡扣与魔纹宝石
    ctx.fillStyle = pal.trim;
    ctx.fillRect(28, 28, 8, 9);
    drawGem(ctx, 32, 32.5, 2.8, pal.gem || '#ffd166');
    // 左右侧袋铆钉
    ctx.fillStyle = pal.dark;
    ctx.fillRect(18, 40, 8, 8);
    ctx.fillRect(38, 40, 8, 8);
    ctx.restore();
  }

  function drawAccessoryIcon(ctx, sub, pal) {
    ctx.save();
    ctx.translate(32, 32);
    ctx.strokeStyle = '#120b16';
    ctx.lineWidth = 1.5;

    if (sub === 'ring') {
      ctx.strokeStyle = pal.trim;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.arc(0, 4, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = pal.hi;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 4, 14, -Math.PI * 0.85, -Math.PI * 0.15);
      ctx.stroke();
      drawGem(ctx, 0, -11, 7.5, pal.gem);
    } else if (sub === 'chalice') {
      ctx.fillStyle = drawMetalPath(ctx, pal, -14, -18, 14, 20);
      ctx.beginPath();
      ctx.moveTo(-14, -17); ctx.lineTo(14, -17);
      ctx.quadraticCurveTo(13, 0, 3, 4);
      ctx.lineTo(4, 14); ctx.lineTo(12, 19); ctx.lineTo(-12, 19); ctx.lineTo(-4, 14); ctx.lineTo(-3, 4);
      ctx.quadraticCurveTo(-13, 0, -14, -17);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      drawGem(ctx, 0, -8, 4.5, pal.gem);
    } else if (sub === 'orb') {
      // 魔眼 / 星核晶球
      ctx.strokeStyle = pal.trim;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(0, 0, 21, 10, -0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.save();
      ctx.shadowColor = pal.gem;
      ctx.shadowBlur = 14;
      const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 14);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.45, pal.gem);
      g.addColorStop(1, pal.dark);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (sub === 'crest') {
      // 骑士盾徽勋章
      ctx.fillStyle = drawMetalPath(ctx, pal, -16, -18, 16, 20);
      ctx.beginPath();
      ctx.moveTo(0, -20); ctx.lineTo(16, -11); ctx.lineTo(13, 8); ctx.lineTo(0, 21); ctx.lineTo(-13, 8); ctx.lineTo(-16, -11);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = pal.trim; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -13); ctx.lineTo(0, 13); ctx.moveTo(-9, -3); ctx.lineTo(9, -3);
      ctx.stroke();
      drawGem(ctx, 0, -3, 4.5, pal.gem);
    } else if (sub === 'relic') {
      // 古兽牙/龙骨圣物
      ctx.fillStyle = drawMetalPath(ctx, pal, -10, -20, 16, 20);
      ctx.beginPath();
      ctx.moveTo(-6, -20); ctx.quadraticCurveTo(16, -6, 10, 20); ctx.quadraticCurveTo(-6, 6, -12, -10);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.trim;
      ctx.fillRect(-13, -19, 14, 7);
      drawGem(ctx, -6, -15.5, 3.8, pal.gem);
    } else if (sub === 'feather') {
      // 圣羽徽记
      ctx.rotate(-0.35);
      ctx.fillStyle = drawMetalPath(ctx, pal, -10, -24, 12, 20);
      ctx.beginPath();
      ctx.moveTo(0, -24); ctx.quadraticCurveTo(14, -8, 6, 12); ctx.lineTo(0, 22); ctx.lineTo(-6, 12); ctx.quadraticCurveTo(-14, -8, 0, -24);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = pal.hi; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, 23); ctx.stroke();
      drawGem(ctx, 0, -3, 4.2, pal.gem);
    } else if (sub === 'tome') {
      // 暗黑圣典
      ctx.fillStyle = drawMetalPath(ctx, pal, -15, -18, 15, 18);
      ctx.beginPath();
      ctx.roundRect(-14, -18, 28, 36, 4);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = pal.trim;
      ctx.fillRect(-14, -18, 6, 36);
      drawGem(ctx, 3, 0, 6, pal.gem);
    } else {
      // 宝石护符吊坠
      ctx.strokeStyle = pal.trim;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, -14, 9, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.fillStyle = drawMetalPath(ctx, pal, -14, -10, 14, 20);
      ctx.beginPath();
      ctx.moveTo(0, -14); ctx.lineTo(14, 2); ctx.lineTo(0, 20); ctx.lineTo(-14, 2);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      drawGem(ctx, 0, 3, 7.5, pal.gem);
    }
    ctx.restore();
  }

  function renderIconCanvas(item, size) {
    const s = size || 68;
    const style = detectVisualStyle(item);
    const pal = style.palette;
    const key = `${style.kind}|${style.slot || ''}|${style.subtype}|${style.rarity}|${s}`;
    if (iconCache[key]) return iconCache[key];

    const c = document.createElement('canvas');
    c.width = s;
    c.height = s;
    const ctx = c.getContext('2d');
    const sc = s / 64;
    ctx.scale(sc, sc);

    // 1. 暗黑品质衬底渐变 + 径向圣光
    const bg = ctx.createLinearGradient(0, 0, 0, 64);
    bg.addColorStop(0, pal.bgTop);
    bg.addColorStop(1, pal.bgBot);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(1, 1, 62, 62, 10);
    ctx.fill();

    const rad = ctx.createRadialGradient(32, 32, 3, 32, 32, 30);
    rad.addColorStop(0, pal.glow);
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rad;
    ctx.fillRect(2, 2, 60, 60);

    // 神器/星辰/钻石专属背面符文光环
    if (style.rarity === 'artifact' || style.rarity === 'star' || style.rarity === 'diamond') {
      ctx.save();
      ctx.strokeStyle = pal.trim;
      ctx.globalAlpha = style.rarity === 'artifact' ? 0.55 : 0.35;
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(32, 32, 23, 0, Math.PI * 2);
      ctx.stroke();
      if (style.rarity === 'artifact') {
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(32, 6); ctx.lineTo(58, 32); ctx.lineTo(32, 58); ctx.lineTo(6, 32);
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. 绘制对应装备/饰品高精造型
    if (style.kind === 'accessory') {
      drawAccessoryIcon(ctx, style.subtype, pal);
    } else if (style.slot === 'weapon') {
      drawWeaponIcon(ctx, style.subtype, pal, style.rarity);
    } else if (style.slot === 'helmet') {
      drawHelmetIcon(ctx, style.subtype, pal);
    } else if (style.slot === 'armor') {
      drawArmorIcon(ctx, style.subtype, pal);
    } else if (style.slot === 'pants') {
      drawPantsIcon(ctx, style.subtype, pal);
    } else if (style.slot === 'boots') {
      drawBootsIcon(ctx, style.subtype, pal);
    } else if (style.slot === 'backpack') {
      drawBackpackIcon(ctx, style.subtype, pal);
    }

    // 3. 雕花金属品质外框 + 四角钉饰
    ctx.strokeStyle = pal.trim;
    ctx.lineWidth = style.rarity === 'artifact' ? 2.4 : 1.7;
    ctx.beginPath();
    ctx.roundRect(1.5, 1.5, 61, 61, 10);
    ctx.stroke();

    ctx.fillStyle = pal.hi;
    [[6, 6], [58, 6], [6, 58], [58, 58]].forEach(([rx, ry]) => {
      ctx.beginPath();
      ctx.arc(rx, ry, 1.4, 0, Math.PI * 2);
      ctx.fill();
    });

    const url = c.toDataURL('image/png');
    iconCache[key] = url;
    return url;
  }

  function renderImgHtml(item, clsName, size) {
    const url = renderIconCanvas(item, size || 68);
    const img = `<img class="${clsName || 'item-art-icon'}" src="${url}" alt="${(item && item.name) || ''}" draggable="false" />`;
    const enh = (item && item.enhance) || 0;
    if (enh > 0) {
      const tierCls = enh >= 10 ? 'enh-max' : enh >= 5 ? 'enh-hi' : '';
      return `<span class="item-art-wrap">${img}<span class="item-enh-tag ${tierCls}">+${enh}</span></span>`;
    }
    return img;
  }

  return {
    MAT_PALETTES,
    getPalette,
    detectVisualStyle,
    getDataURL: renderIconCanvas,
    renderImgHtml,
  };
})();
