(function (global) {
  'use strict';

  const TILE = 32;

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function drawPixelRect(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Build crisp 32x32 stone tile
  function createStoneTile(variant) {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');

    drawPixelRect(ctx, 0, 0, 32, 32, '#2a303c');
    // Rock blocks
    drawPixelRect(ctx, 2, 2, 13, 12, '#353d4d');
    drawPixelRect(ctx, 17, 2, 13, 10, '#3b4456');
    drawPixelRect(ctx, 2, 16, 16, 14, '#323a49');
    drawPixelRect(ctx, 20, 14, 10, 16, '#394253');

    // Highlights
    drawPixelRect(ctx, 2, 2, 13, 2, '#4b556b');
    drawPixelRect(ctx, 17, 2, 13, 2, '#515c73');
    drawPixelRect(ctx, 2, 16, 16, 2, '#475166');

    if (variant === 'top') {
      drawPixelRect(ctx, 0, 0, 32, 4, '#5e6b85');
      drawPixelRect(ctx, 0, 4, 32, 2, '#434d61');
    } else if (variant === 'ore') {
      drawPixelRect(ctx, 6, 6, 4, 4, '#22d3ee');
      drawPixelRect(ctx, 22, 18, 4, 4, '#fbbf24');
      drawPixelRect(ctx, 8, 22, 3, 3, '#38bdf8');
    }

    return c;
  }

  function createWoodPlatformTile(cracked) {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    // Top plank (one-way platform thickness 12px)
    drawPixelRect(ctx, 0, 0, 32, 12, cracked ? '#7c3f26' : '#78492a');
    drawPixelRect(ctx, 0, 0, 32, 3, cracked ? '#b45309' : '#a1623b');
    drawPixelRect(ctx, 0, 9, 32, 3, '#4a2c18');

    // Plank seams & nails
    drawPixelRect(ctx, 10, 0, 2, 12, '#3b2112');
    drawPixelRect(ctx, 22, 0, 2, 12, '#3b2112');
    drawPixelRect(ctx, 4, 4, 2, 2, '#94a3b8');
    drawPixelRect(ctx, 16, 4, 2, 2, '#94a3b8');
    drawPixelRect(ctx, 27, 4, 2, 2, '#94a3b8');

    if (cracked) {
      drawPixelRect(ctx, 6, 2, 2, 6, '#1e1b18');
      drawPixelRect(ctx, 8, 5, 3, 4, '#1e1b18');
      drawPixelRect(ctx, 19, 1, 2, 7, '#f59e0b');
      drawPixelRect(ctx, 21, 5, 2, 6, '#1e1b18');
    }
    return c;
  }

  function createSupportTile() {
    const c = makeCanvas(TILE, TILE);
    const ctx = c.getContext('2d');
    drawPixelRect(ctx, 11, 0, 10, 32, '#4a2e1b');
    drawPixelRect(ctx, 13, 0, 3, 32, '#694329');
    drawPixelRect(ctx, 8, 6, 16, 4, '#3a2314');
    drawPixelRect(ctx, 8, 22, 16, 4, '#3a2314');
    return c;
  }

  const cache = {
    initialized: false,
    stone: null,
    stoneTop: null,
    stoneOre: null,
    wood: null,
    crackedWood: null,
    support: null
  };

  function initTiles() {
    if (cache.initialized) return;
    cache.stone = createStoneTile('plain');
    cache.stoneTop = createStoneTile('top');
    cache.stoneOre = createStoneTile('ore');
    cache.wood = createWoodPlatformTile(false);
    cache.crackedWood = createWoodPlatformTile(true);
    cache.support = createSupportTile();
    cache.initialized = true;
  }

  function drawTile(ctx, kind, x, y, time, grid, row, col) {
    initTiles();
    if (kind === '#') {
      const above = row > 0 ? grid[row - 1][col] : '#';
      const isTop = above !== '#';
      const isOre = ((row * 7 + col * 13) % 11) === 0;
      const img = isTop ? cache.stoneTop : (isOre ? cache.stoneOre : cache.stone);
      ctx.drawImage(img, x, y);
    } else if (kind === 'P') {
      ctx.drawImage(cache.wood, x, y);
    } else if (kind === 'B') {
      ctx.drawImage(cache.support, x, y);
    } else if (kind === '^') {
      // Metallic floor spikes
      ctx.fillStyle = '#475569';
      ctx.fillRect(x, y + 26, 32, 6);
      for (let i = 0; i < 4; i++) {
        const sx = x + i * 8;
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.moveTo(sx + 1, y + 26);
        ctx.lineTo(sx + 4, y + 10);
        ctx.lineTo(sx + 7, y + 26);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(sx + 3, y + 10, 2, 4);
      }
    } else if (kind === '~') {
      // Glowing lava/acid magma pool
      const wave = Math.sin(time * 4 + col * 0.9) * 2;
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(x, y + 6, 32, 26);
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(x, y + 6 + wave * 0.4, 32, 8);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(x + ((col * 9 + Math.floor(time * 12)) % 22), y + 8 + wave * 0.3, 6, 3);
    } else if (kind === 'J') {
      // Spring jump pad (launches player high)
      const pulse = 0.7 + 0.3 * Math.sin(time * 6 + col);
      drawPixelRect(ctx, x + 2, y + 26, 28, 6, '#334155');
      drawPixelRect(ctx, x + 8, y + 20, 16, 6, '#64748b');
      drawPixelRect(ctx, x + 4, y + 14, 24, 6, '#f59e0b');
      drawPixelRect(ctx, x + 6, y + 15, 20, 2, '#fde68a');
      ctx.save();
      ctx.globalAlpha = 0.75 * pulse;
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.moveTo(x + 16, y + 4);
      ctx.lineTo(x + 22, y + 11);
      ctx.lineTo(x + 10, y + 11);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (kind === 'G') {
      // Glowing crystal cluster decoration (non-solid)
      const glow = 0.65 + 0.35 * Math.sin(time * 3 + col);
      ctx.save();
      ctx.globalAlpha = 0.22 * glow;
      ctx.fillStyle = '#22d3ee';
      ctx.beginPath();
      ctx.arc(x + 16, y + 20, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = '#0891b2';
      ctx.fillRect(x + 12, y + 14, 8, 18);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(x + 14, y + 10, 4, 22);
      ctx.fillStyle = '#67e8f9';
      ctx.fillRect(x + 6, y + 20, 5, 12);
      ctx.fillRect(x + 21, y + 18, 5, 14);
    } else if (kind === 'L') {
      // Hanging mining lantern (non-solid)
      const flicker = 0.8 + 0.2 * Math.sin(time * 8 + row);
      ctx.fillStyle = '#475569';
      ctx.fillRect(x + 15, y, 2, 10);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(x + 11, y + 10, 10, 12);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(x + 13, y + 12, 6, 8);
      ctx.save();
      ctx.globalAlpha = 0.24 * flicker;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(x + 16, y + 16, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawCrackedPlatform(ctx, plat) {
    initTiles();
    const shakeX = plat.state === 'shaking' ? (Math.random() - 0.5) * 4 : 0;
    const shakeY = plat.state === 'shaking' ? (Math.random() - 0.5) * 2 : 0;
    const tiles = Math.max(1, Math.round(plat.w / TILE));
    ctx.save();
    if (plat.state === 'falling') {
      ctx.globalAlpha = Math.max(0, 1 - plat.fallTimer / 0.6);
    }
    for (let i = 0; i < tiles; i++) {
      ctx.drawImage(cache.crackedWood, plat.x + i * TILE + shakeX, plat.y + shakeY);
    }
    ctx.restore();
  }

  function drawPlayer(ctx, player, time) {
    if (player.invulnTimer > 0 && Math.floor(time * 18) % 2 === 0) {
      return; // hit blink
    }
    ctx.save();
    const cx = player.x + player.w / 2;
    const cy = player.y + player.h / 2;
    ctx.translate(cx, cy);
    ctx.scale(player.facing, 1);

    // Headlamp glow cone
    ctx.save();
    const grad = ctx.createRadialGradient(8, -10, 2, 68, -6, 70);
    grad.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
    grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(6, -11);
    ctx.lineTo(115, -38);
    ctx.lineTo(115, 24);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    const walkCycle = player.onGround && Math.abs(player.vx) > 15 ? Math.sin(time * 16) : 0;
    const legSwing = walkCycle * 4;

    // Legs / Boots
    drawPixelRect(ctx, -7 + legSwing, 6, 5, 9, '#1e293b');
    drawPixelRect(ctx, 2 - legSwing, 6, 5, 9, '#334155');
    drawPixelRect(ctx, -7 + legSwing, 12, 6, 3, '#0f172a');
    drawPixelRect(ctx, 2 - legSwing, 12, 6, 3, '#0f172a');

    // Oxygen tank backpack
    drawPixelRect(ctx, -11, -5, 5, 12, '#0284c7');
    drawPixelRect(ctx, -10, -4, 3, 4, '#67e8f9');

    // Torso (Rescue Orange Suit)
    drawPixelRect(ctx, -7, -6, 14, 13, '#ea580c');
    drawPixelRect(ctx, -7, 0, 14, 3, '#facc15'); // reflective stripe

    // Arm
    const armY = player.onGround ? -3 + Math.abs(walkCycle) * 1.5 : -7;
    drawPixelRect(ctx, 2, armY, 5, 8, '#f97316');
    drawPixelRect(ctx, 3, armY + 6, 4, 3, '#fde68a');

    // Head
    drawPixelRect(ctx, -6, -14, 12, 9, '#fed7aa');
    // Visor / Eyes
    drawPixelRect(ctx, 1, -11, 5, 3, '#0f172a');
    drawPixelRect(ctx, 3, -11, 2, 2, '#38bdf8');

    // Rescue Helmet & Headlamp
    drawPixelRect(ctx, -7, -17, 15, 5, '#facc15');
    drawPixelRect(ctx, 5, -16, 4, 4, '#fef08a');

    ctx.restore();
  }

  function drawMiner(ctx, miner, time) {
    if (miner.rescued) return;
    ctx.save();
    const cx = miner.x + miner.w / 2;
    const cy = miner.y + miner.h / 2;
    ctx.translate(cx, cy);

    const wave = Math.sin(time * 7) * 3;
    // Legs
    drawPixelRect(ctx, -6, 6, 5, 9, '#1e293b');
    drawPixelRect(ctx, 1, 6, 5, 9, '#1e293b');
    // Suit
    drawPixelRect(ctx, -7, -5, 14, 12, '#2563eb');
    drawPixelRect(ctx, -7, 1, 14, 2, '#93c5fd');
    // Waving arm
    drawPixelRect(ctx, 6, -11 + wave, 4, 9, '#3b82f6');
    // Head & Helmet
    drawPixelRect(ctx, -5, -13, 10, 8, '#fed7aa');
    drawPixelRect(ctx, -6, -16, 12, 4, '#f59e0b');

    // Floating SOS indicator
    const bob = Math.sin(time * 5) * 3;
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-13, -33 + bob, 26, 13);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SOS!', 0, -23 + bob);
    ctx.restore();
  }

  function drawDiamond(ctx, item, time) {
    if (item.collected) return;
    const bob = Math.sin(time * 5 + item.x * 0.1) * 3;
    const cx = item.x + item.w / 2;
    const cy = item.y + item.h / 2 + bob;

    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc(cx, cy, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 9);
    ctx.lineTo(cx + 8, cy);
    ctx.lineTo(cx, cy + 9);
    ctx.lineTo(cx - 8, cy);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#a5f3fc';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 6);
    ctx.lineTo(cx + 4, cy - 1);
    ctx.lineTo(cx, cy + 2);
    ctx.lineTo(cx - 4, cy - 1);
    ctx.closePath();
    ctx.fill();
  }

  function drawKey(ctx, item, time) {
    if (item.collected) return;
    const bob = Math.sin(time * 4) * 3;
    const x = item.x + 2;
    const y = item.y + 4 + bob;

    ctx.save();
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(x + 10, y + 10, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    drawPixelRect(ctx, x, y + 4, 9, 9, '#facc15');
    drawPixelRect(ctx, x + 2, y + 6, 5, 5, '#422006');
    drawPixelRect(ctx, x + 9, y + 7, 11, 3, '#facc15');
    drawPixelRect(ctx, x + 15, y + 10, 2, 4, '#eab308');
    drawPixelRect(ctx, x + 18, y + 10, 2, 4, '#eab308');
  }

  function drawOxygenTank(ctx, item, time) {
    if (item.collected) return;
    const bob = Math.sin(time * 4 + 1) * 2.5;
    const x = item.x + 4;
    const y = item.y + 2 + bob;
    drawPixelRect(ctx, x + 4, y, 6, 3, '#94a3b8');
    drawPixelRect(ctx, x + 2, y + 3, 10, 16, '#0284c7');
    drawPixelRect(ctx, x + 3, y + 5, 8, 5, '#e0f2fe');
    ctx.fillStyle = '#0369a1';
    ctx.font = 'bold 7px monospace';
    ctx.fillText('O2', x + 3, y + 15);
  }

  function drawMedkit(ctx, item, time) {
    if (item.collected) return;
    const bob = Math.sin(time * 4 + 2) * 2.5;
    const x = item.x + 3;
    const y = item.y + 4 + bob;
    drawPixelRect(ctx, x + 4, y - 2, 8, 3, '#94a3b8');
    drawPixelRect(ctx, x, y + 1, 16, 13, '#f8fafc');
    drawPixelRect(ctx, x + 6, y + 3, 4, 9, '#ef4444');
    drawPixelRect(ctx, x + 3, y + 6, 10, 3, '#ef4444');
  }

  function drawEnemy(ctx, enemy, time) {
    const cx = enemy.x + enemy.w / 2;
    const cy = enemy.y + enemy.h / 2;
    if (enemy.kind === 'bat') {
      const flap = Math.sin(time * 16) * 5;
      ctx.fillStyle = '#4c1d95';
      // Wings
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - 14, cy - 6 + flap);
      ctx.lineTo(cx - 8, cy + 5);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 14, cy - 6 + flap);
      ctx.lineTo(cx + 8, cy + 5);
      ctx.closePath();
      ctx.fill();
      // Body & glowing eyes
      drawPixelRect(ctx, cx - 5, cy - 5, 10, 10, '#6d28d9');
      drawPixelRect(ctx, cx - 3, cy - 2, 2, 2, '#f43f5e');
      drawPixelRect(ctx, cx + 1, cy - 2, 2, 2, '#f43f5e');
    } else if (enemy.kind === 'crawler') {
      const legBob = Math.sin(time * 14) * 2;
      drawPixelRect(ctx, enemy.x + 2, enemy.y + 4, enemy.w - 4, enemy.h - 8, '#7f1d1d');
      drawPixelRect(ctx, enemy.x + 5, enemy.y + 2, enemy.w - 10, 6, '#dc2626');
      // Eyes
      const eyeX = enemy.vx >= 0 ? enemy.x + enemy.w - 9 : enemy.x + 4;
      drawPixelRect(ctx, eyeX, enemy.y + 7, 5, 3, '#fde047');
      // Legs
      drawPixelRect(ctx, enemy.x + 2, enemy.y + enemy.h - 4 + legBob * 0.5, 4, 4, '#450a0a');
      drawPixelRect(ctx, enemy.x + enemy.w - 6, enemy.y + enemy.h - 4 - legBob * 0.5, 4, 4, '#450a0a');
    } else if (enemy.kind === 'saw') {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(time * 10);
      ctx.fillStyle = '#cbd5e1';
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-3, -15, 6, 30);
      }
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawFallingRock(ctx, rock) {
    if (rock.state === 'idle') {
      // Hanging stalactite boulder
      ctx.fillStyle = '#57534e';
      ctx.beginPath();
      ctx.moveTo(rock.x + 2, rock.y);
      ctx.lineTo(rock.x + rock.w - 2, rock.y);
      ctx.lineTo(rock.x + rock.w / 2, rock.y + rock.h);
      ctx.closePath();
      ctx.fill();
    } else {
      const shake = rock.state === 'warning' ? (Math.random() - 0.5) * 3 : 0;
      drawPixelRect(ctx, rock.x + 2 + shake, rock.y + 2, rock.w - 4, rock.h - 4, '#78716c');
      drawPixelRect(ctx, rock.x + 5 + shake, rock.y + 5, rock.w - 12, 6, '#a8a29e');
      if (rock.state === 'warning') {
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(rock.x + rock.w / 2 - 2, rock.y + rock.h + 4, 4, 8);
      }
    }
  }

  function drawMineCart(ctx, cart) {
    // Draw rail track first
    ctx.fillStyle = '#475569';
    ctx.fillRect(cart.minX, cart.y + cart.h - 4, cart.maxX - cart.minX + cart.w, 4);
    for (let rx = cart.minX; rx <= cart.maxX + cart.w; rx += 16) {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(rx, cart.y + cart.h, 6, 4);
    }

    // Cart body
    drawPixelRect(ctx, cart.x, cart.y + 4, cart.w, cart.h - 10, '#475569');
    drawPixelRect(ctx, cart.x + 3, cart.y + 6, cart.w - 6, 4, '#94a3b8');
    drawPixelRect(ctx, cart.x + 4, cart.y, cart.w - 8, 5, '#f59e0b');
    // Wheels
    drawPixelRect(ctx, cart.x + 6, cart.y + cart.h - 8, 8, 8, '#1e293b');
    drawPixelRect(ctx, cart.x + cart.w - 14, cart.y + cart.h - 8, 8, 8, '#1e293b');
    drawPixelRect(ctx, cart.x + 8, cart.y + cart.h - 6, 4, 4, '#cbd5e1');
    drawPixelRect(ctx, cart.x + cart.w - 12, cart.y + cart.h - 6, 4, 4, '#cbd5e1');
  }

  function drawExitDoor(ctx, door, unlocked, time) {
    // Frame
    drawPixelRect(ctx, door.x, door.y, door.w, door.h, '#334155');
    drawPixelRect(ctx, door.x + 4, door.y + 6, door.w - 8, door.h - 6, unlocked ? '#064e3b' : '#450a0a');

    // Blast door bars or portal glow
    if (unlocked) {
      const pulse = 0.6 + 0.4 * Math.sin(time * 6);
      ctx.save();
      ctx.globalAlpha = 0.45 * pulse;
      ctx.fillStyle = '#34d399';
      ctx.fillRect(door.x + 6, door.y + 8, door.w - 12, door.h - 8);
      ctx.restore();
      drawPixelRect(ctx, door.x + door.w / 2 - 4, door.y - 8, 8, 6, '#34d399');
    } else {
      drawPixelRect(ctx, door.x + 6, door.y + 16, door.w - 12, 4, '#64748b');
      drawPixelRect(ctx, door.x + 6, door.y + 30, door.w - 12, 4, '#64748b');
      drawPixelRect(ctx, door.x + door.w / 2 - 4, door.y - 8, 8, 6, '#ef4444');
    }
  }

  global.MineRescueSprites = {
    TILE,
    drawTile,
    drawCrackedPlatform,
    drawPlayer,
    drawMiner,
    drawDiamond,
    drawKey,
    drawOxygenTank,
    drawMedkit,
    drawEnemy,
    drawFallingRock,
    drawMineCart,
    drawExitDoor
  };
})(window);
