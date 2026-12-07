(function (global) {
  'use strict';

  const TILE = 32;

  function aabbOverlap(a, b) {
    return (
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    );
  }

  function createPlayer(spawnX, spawnY) {
    return {
      x: spawnX,
      y: spawnY,
      w: 22,
      h: 30,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpsLeft: 2,
      maxJumps: 2,
      hp: 100,
      maxHp: 100,
      oxygen: 100,
      maxOxygen: 100,
      lives: 3,
      invulnTimer: 0,
      suffocateTimer: 0,
      ridingCart: null
    };
  }

  function createEnemy(cfg) {
    const startX = cfg.col * TILE;
    const startY = cfg.row * TILE;
    return {
      kind: cfg.kind, // 'bat' | 'crawler' | 'saw'
      x: startX,
      y: startY,
      w: cfg.kind === 'saw' ? 28 : 26,
      h: cfg.kind === 'bat' ? 20 : (cfg.kind === 'saw' ? 28 : 24),
      minX: cfg.minCol * TILE,
      maxX: cfg.maxCol * TILE,
      minY: (cfg.minRow !== undefined ? cfg.minRow : cfg.row) * TILE,
      maxY: (cfg.maxRow !== undefined ? cfg.maxRow : cfg.row) * TILE,
      vx: cfg.vx !== undefined ? cfg.vx : 80,
      vy: cfg.vy !== undefined ? cfg.vy : 0,
      damage: cfg.damage !== undefined ? cfg.damage : 25
    };
  }

  function createFallingRock(cfg) {
    return {
      spawnX: cfg.col * TILE + 2,
      spawnY: cfg.row * TILE,
      x: cfg.col * TILE + 2,
      y: cfg.row * TILE,
      w: 28,
      h: 28,
      vy: 0,
      state: 'idle', // 'idle' | 'warning' | 'falling' | 'cooldown'
      timer: 0,
      triggerRangeX: 52,
      damage: cfg.damage || 30
    };
  }

  function createCollapsingPlatform(col, row, widthTiles) {
    return {
      x: col * TILE,
      y: row * TILE,
      w: (widthTiles || 2) * TILE,
      h: 12,
      state: 'solid', // 'solid' | 'shaking' | 'falling' | 'gone'
      timer: 0,
      fallTimer: 0
    };
  }

  function createMineCart(cfg) {
    return {
      x: cfg.startCol * TILE,
      y: cfg.row * TILE,
      w: 44,
      h: 26,
      minX: cfg.minCol * TILE,
      maxX: cfg.maxCol * TILE,
      vx: cfg.speed || 105,
      dx: 0
    };
  }

  function createCollectible(kind, col, row) {
    return {
      kind, // 'diamond' | 'key' | 'oxygen' | 'medkit'
      x: col * TILE + 6,
      y: row * TILE + 6,
      w: 20,
      h: 20,
      collected: false
    };
  }

  function createMiner(col, row, name) {
    return {
      x: col * TILE + 4,
      y: row * TILE + 2,
      w: 24,
      h: 30,
      name: name || 'Miner',
      rescued: false
    };
  }

  function createExitDoor(col, row) {
    return {
      x: col * TILE,
      y: (row - 1) * TILE,
      w: 36,
      h: 64
    };
  }

  function updateEnemy(enemy, dt) {
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    if (enemy.vx !== 0) {
      if (enemy.x <= enemy.minX) {
        enemy.x = enemy.minX;
        enemy.vx = Math.abs(enemy.vx);
      } else if (enemy.x + enemy.w >= enemy.maxX + TILE) {
        enemy.x = enemy.maxX + TILE - enemy.w;
        enemy.vx = -Math.abs(enemy.vx);
      }
    }
    if (enemy.vy !== 0) {
      if (enemy.y <= enemy.minY) {
        enemy.y = enemy.minY;
        enemy.vy = Math.abs(enemy.vy);
      } else if (enemy.y + enemy.h >= enemy.maxY + TILE) {
        enemy.y = enemy.maxY + TILE - enemy.h;
        enemy.vy = -Math.abs(enemy.vy);
      }
    }
  }

  function updateFallingRock(rock, player, isSolidAtPoint, dt, onFallSound) {
    if (rock.state === 'idle') {
      const rockCx = rock.x + rock.w / 2;
      const playerCx = player.x + player.w / 2;
      if (
        Math.abs(playerCx - rockCx) <= rock.triggerRangeX &&
        player.y > rock.y &&
        player.y - rock.y < 320
      ) {
        rock.state = 'warning';
        rock.timer = 0.48;
      }
    } else if (rock.state === 'warning') {
      rock.timer -= dt;
      if (rock.timer <= 0) {
        rock.state = 'falling';
        rock.vy = 40;
        if (onFallSound) onFallSound();
      }
    } else if (rock.state === 'falling') {
      rock.vy = Math.min(540, rock.vy + 980 * dt);
      rock.y += rock.vy * dt;
      // Check ground collision
      if (
        isSolidAtPoint(rock.x + 6, rock.y + rock.h) ||
        isSolidAtPoint(rock.x + rock.w - 6, rock.y + rock.h) ||
        rock.y > 900
      ) {
        rock.state = 'cooldown';
        rock.timer = 2.6;
      }
    } else if (rock.state === 'cooldown') {
      rock.timer -= dt;
      if (rock.timer <= 0) {
        rock.x = rock.spawnX;
        rock.y = rock.spawnY;
        rock.vy = 0;
        rock.state = 'idle';
      }
    }
  }

  function updateCollapsingPlatform(plat, dt) {
    if (plat.state === 'shaking') {
      plat.timer -= dt;
      if (plat.timer <= 0) {
        plat.state = 'falling';
        plat.fallTimer = 0;
      }
    } else if (plat.state === 'falling') {
      plat.fallTimer += dt;
      if (plat.fallTimer >= 0.45) {
        plat.state = 'gone';
        plat.timer = 2.8;
      }
    } else if (plat.state === 'gone') {
      plat.timer -= dt;
      if (plat.timer <= 0) {
        plat.state = 'solid';
        plat.timer = 0;
        plat.fallTimer = 0;
      }
    }
  }

  function updateMineCart(cart, dt) {
    const prevX = cart.x;
    cart.x += cart.vx * dt;
    if (cart.x <= cart.minX) {
      cart.x = cart.minX;
      cart.vx = Math.abs(cart.vx);
    } else if (cart.x + cart.w >= cart.maxX + TILE) {
      cart.x = cart.maxX + TILE - cart.w;
      cart.vx = -Math.abs(cart.vx);
    }
    cart.dx = cart.x - prevX;
  }

  global.MineRescueEntities = {
    TILE,
    aabbOverlap,
    createPlayer,
    createEnemy,
    createFallingRock,
    createCollapsingPlatform,
    createMineCart,
    createCollectible,
    createMiner,
    createExitDoor,
    updateEnemy,
    updateFallingRock,
    updateCollapsingPlatform,
    updateMineCart
  };
})(window);
