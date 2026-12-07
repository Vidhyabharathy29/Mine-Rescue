(function (global) {
  'use strict';

  const Sprites = global.MineRescueSprites;
  const Entities = global.MineRescueEntities;
  const Storage = global.MineRescueStorage;
  const Audio = global.MineRescueAudio;
  const Levels = global.MineRescueLevels;

  const TILE = 32;
  const VIEW_W = 960;
  const VIEW_H = 540;
  const MOVE_SPEED = 230;
  const GRAVITY = 1200;
  const JUMP_VEL = -500;
  const MAX_FALL = 640;

  class MineRescueGame {
    constructor(canvas, uiCallbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ctx.imageSmoothingEnabled = false;
      this.ui = uiCallbacks;

      this.state = 'menu'; // 'menu' | 'playing' | 'paused' | 'levelComplete' | 'gameOver' | 'victory'
      this.currentLevelIndex = 0;
      this.score = 0;
      this.levelStartScore = 0;
      this.time = 0;
      this.shakeTimer = 0;
      this.shakeIntensity = 0;

      this.keys = {
        left: false,
        right: false,
        jump: false
      };
      this.jumpJustPressed = false;
      this.interactJustPressed = false;

      this.level = null;
      this.player = null;
      this.miners = [];
      this.collectibles = [];
      this.enemies = [];
      this.fallingRocks = [];
      this.collapsingPlatforms = [];
      this.mineCarts = [];
      this.exitDoor = null;
      this.particles = [];
      this.floatingTexts = [];
      this.camera = { x: 0, y: 0 };
      this.keyCollected = false;

      this.bgDust = Array.from({ length: 42 }, () => ({
        x: Math.random() * VIEW_W,
        y: Math.random() * VIEW_H,
        r: 1 + Math.random() * 1.8,
        speed: 8 + Math.random() * 16,
        alpha: 0.15 + Math.random() * 0.35
      }));

      this.lastFrame = 0;
      this._rafId = null;
    }

    startLoop() {
      if (this._rafId) return;
      this.lastFrame = performance.now();
      const tick = (now) => {
        const dt = Math.min(0.033, Math.max(0.001, (now - this.lastFrame) / 1000));
        this.lastFrame = now;
        this.update(dt);
        this.render();
        this._rafId = requestAnimationFrame(tick);
      };
      this._rafId = requestAnimationFrame(tick);
    }

    startCampaign() {
      this.score = 0;
      this.loadLevel(0, false);
    }

    startLevelById(levelId, resetScore = false) {
      const idx = Levels.findIndex((l) => l.id === levelId);
      if (idx === -1) return;
      if (resetScore) this.score = 0;
      this.loadLevel(idx, !resetScore);
    }

    restartCurrentLevel() {
      this.score = this.levelStartScore;
      this.loadLevel(this.currentLevelIndex, false);
    }

    loadLevel(index, keepLives = false) {
      this.currentLevelIndex = index;
      this.levelStartScore = this.score;
      const def = Levels[index];
      this.level = def;
      this.worldW = def.grid[0].length * TILE;
      this.worldH = def.grid.length * TILE;

      const prevLives = keepLives && this.player && this.player.lives > 0 ? this.player.lives : 3;
      this.player = Entities.createPlayer(def.spawn.col * TILE + 5, def.spawn.row * TILE + 2);
      this.player.lives = prevLives;

      this.miners = def.miners.map((m) => Entities.createMiner(m.col, m.row, m.name));
      this.collectibles = def.collectibles.map((c) => Entities.createCollectible(c.kind, c.col, c.row));
      this.enemies = def.enemies.map((e) => Entities.createEnemy(e));
      this.fallingRocks = def.fallingRocks.map((r) => Entities.createFallingRock(r));
      this.collapsingPlatforms = def.collapsingPlatforms.map((p) =>
        Entities.createCollapsingPlatform(p.col, p.row, p.widthTiles)
      );
      this.mineCarts = def.mineCarts.map((mc) => Entities.createMineCart(mc));
      this.exitDoor = Entities.createExitDoor(def.exit.col, def.exit.row);

      this.particles = [];
      this.floatingTexts = [];
      this.keyCollected = false;
      this.shakeTimer = 0;
      this.camera.x = 0;
      this.camera.y = 0;
      this.clearInputs();

      this.state = 'playing';
      Audio.startAmbience();
      this.ui.onStateChange('playing', this.getSnapshot());
    }

    clearInputs() {
      this.keys.left = false;
      this.keys.right = false;
      this.keys.jump = false;
      this.jumpJustPressed = false;
      this.interactJustPressed = false;
    }

    setControl(name, pressed) {
      if (name === 'left' || name === 'right') {
        this.keys[name] = pressed;
      } else if (name === 'jump') {
        if (pressed && !this.keys.jump) {
          this.jumpJustPressed = true;
        }
        this.keys.jump = pressed;
      } else if (name === 'interact' && pressed) {
        this.interactJustPressed = true;
      }
    }

    togglePause() {
      if (this.state === 'playing') {
        this.state = 'paused';
        this.clearInputs();
        this.ui.onStateChange('paused', this.getSnapshot());
      } else if (this.state === 'paused') {
        this.state = 'playing';
        this.ui.onStateChange('playing', this.getSnapshot());
      }
    }

    returnToMenu() {
      this.state = 'menu';
      this.clearInputs();
      Audio.stopAmbience();
      this.ui.onStateChange('menu', this.getSnapshot());
    }

    tileAt(col, row) {
      if (!this.level) return '#';
      if (row < 0 || row >= this.level.grid.length || col < 0 || col >= this.level.grid[0].length) {
        return '#';
      }
      return this.level.grid[row][col];
    }

    isSolidTile(col, row) {
      return this.tileAt(col, row) === '#';
    }

    isSolidAtPoint(px, py) {
      return this.isSolidTile(Math.floor(px / TILE), Math.floor(py / TILE));
    }

    spawnParticles(x, y, color, count = 10) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 40 + Math.random() * 140;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 40,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
          color,
          size: 2 + Math.random() * 3
        });
      }
    }

    addFloatingText(x, y, text, color = '#fbbf24') {
      this.floatingTexts.push({
        x,
        y,
        text,
        color,
        life: 1.15
      });
    }

    triggerShake(intensity = 5, duration = 0.22) {
      this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
      this.shakeTimer = Math.max(this.shakeTimer, duration);
    }

    update(dt) {
      this.time += dt;

      // Ambient dust always drifts gently
      for (const d of this.bgDust) {
        d.y -= d.speed * dt;
        if (d.y < -4) {
          d.y = VIEW_H + 4;
          d.x = Math.random() * VIEW_W;
        }
      }

      if (this.state !== 'playing' || !this.level || !this.player) {
        return;
      }

      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        if (this.shakeTimer === 0) this.shakeIntensity = 0;
      }

      this.updateOxygen(dt);
      if (this.state !== 'playing') return;

      this.updateMineCarts(dt);
      this.updateCollapsingPlatforms(dt);
      this.updatePlayer(dt);
      if (this.state !== 'playing') return;

      this.updateEnemies(dt);
      this.updateFallingRocks(dt);
      this.updateCollectibles();
      this.checkHazards();
      this.updateInteractions();
      this.updateEffects(dt);
      this.updateCamera(dt);

      this.jumpJustPressed = false;
      this.interactJustPressed = false;

      this.ui.onHudUpdate(this.getSnapshot());
    }

    updateOxygen(dt) {
      const p = this.player;
      p.oxygen = Math.max(0, p.oxygen - this.level.oxygenDrain * dt);
      if (p.oxygen <= 0) {
        p.suffocateTimer += dt;
        if (p.suffocateTimer >= 0.9) {
          p.suffocateTimer = 0;
          this.damagePlayer(15, 0, 'You ran out of oxygen!', true);
        }
      } else {
        p.suffocateTimer = 0;
      }
    }

    updateMineCarts(dt) {
      for (const cart of this.mineCarts) {
        Entities.updateMineCart(cart, dt);
      }
    }

    updateCollapsingPlatforms(dt) {
      for (const plat of this.collapsingPlatforms) {
        Entities.updateCollapsingPlatform(plat, dt);
      }
    }

    updatePlayer(dt) {
      const p = this.player;
      if (p.invulnTimer > 0) {
        p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      }

      // Horizontal velocity
      let moveDir = 0;
      if (this.keys.left) moveDir -= 1;
      if (this.keys.right) moveDir += 1;

      if (moveDir !== 0) {
        p.vx = moveDir * MOVE_SPEED;
        p.facing = moveDir;
      } else {
        p.vx *= Math.pow(0.001, dt);
        if (Math.abs(p.vx) < 8) p.vx = 0;
      }

      // Apply riding cart horizontal delta
      if (p.ridingCart) {
        p.x += p.ridingCart.dx;
      }

      // Jump buffering, coyote time & double jump
      if (p.onGround) {
        p.coyoteTimer = 0.1;
        p.jumpsLeft = p.maxJumps;
      } else {
        p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
      }

      if (this.jumpJustPressed) {
        p.jumpBufferTimer = 0.11;
      } else {
        p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
      }

      if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
        p.vy = JUMP_VEL;
        p.onGround = false;
        p.coyoteTimer = 0;
        p.jumpBufferTimer = 0;
        p.jumpsLeft = p.maxJumps - 1;
        p.ridingCart = null;
        Audio.playJump();
        this.spawnParticles(p.x + p.w / 2, p.y + p.h, '#94a3b8', 5);
      } else if (this.jumpJustPressed && p.jumpsLeft > 0) {
        p.vy = JUMP_VEL * 0.94;
        p.onGround = false;
        p.jumpBufferTimer = 0;
        p.jumpsLeft -= 1;
        p.ridingCart = null;
        Audio.playJump();
        this.spawnParticles(p.x + p.w / 2, p.y + p.h, '#38bdf8', 7);
      }

      // Gravity
      p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * dt);

      // Move X and resolve solid # tiles
      p.x += p.vx * dt;
      this.resolveHorizontalCollisions(p);

      // Move Y and resolve solid # tiles, wooden P platforms, collapsing planks, mine carts
      const prevBottom = p.y + p.h;
      p.y += p.vy * dt;
      p.onGround = false;
      p.ridingCart = null;
      this.resolveVerticalCollisions(p, prevBottom);
      if (p.onGround) {
        p.jumpsLeft = p.maxJumps;
      }

      // Pit fall check
      if (p.y > this.worldH + 36) {
        this.loseLife('Fell into the abyss!');
      }
    }

    resolveHorizontalCollisions(p) {
      const topRow = Math.floor((p.y + 2) / TILE);
      const bottomRow = Math.floor((p.y + p.h - 2) / TILE);

      if (p.vx > 0 || p.ridingCart) {
        const rightCol = Math.floor((p.x + p.w) / TILE);
        for (let r = topRow; r <= bottomRow; r++) {
          if (this.isSolidTile(rightCol, r)) {
            p.x = rightCol * TILE - p.w - 0.01;
            p.vx = 0;
            break;
          }
        }
      }

      if (p.vx < 0 || p.ridingCart) {
        const leftCol = Math.floor(p.x / TILE);
        for (let r = topRow; r <= bottomRow; r++) {
          if (this.isSolidTile(leftCol, r)) {
            p.x = (leftCol + 1) * TILE + 0.01;
            p.vx = 0;
            break;
          }
        }
      }

      p.x = Math.max(TILE, Math.min(this.worldW - TILE - p.w, p.x));
    }

    resolveVerticalCollisions(p, prevBottom) {
      const leftCol = Math.floor((p.x + 2) / TILE);
      const rightCol = Math.floor((p.x + p.w - 2) / TILE);

      if (p.vy < 0) {
        const topRow = Math.floor(p.y / TILE);
        for (let c = leftCol; c <= rightCol; c++) {
          if (this.isSolidTile(c, topRow)) {
            p.y = (topRow + 1) * TILE + 0.01;
            p.vy = 0;
            break;
          }
        }
        return;
      }

      // Falling or grounded: check solid # tiles
      const bottomRow = Math.floor((p.y + p.h) / TILE);
      for (let c = leftCol; c <= rightCol; c++) {
        if (this.isSolidTile(c, bottomRow)) {
          p.y = bottomRow * TILE - p.h;
          p.vy = 0;
          p.onGround = true;
          return;
        }
      }

      // Check one-way wooden platforms ('P')
      for (let r = Math.floor(prevBottom / TILE); r <= bottomRow; r++) {
        const platTop = r * TILE;
        if (prevBottom <= platTop + 8 && p.y + p.h >= platTop) {
          for (let c = leftCol; c <= rightCol; c++) {
            if (this.tileAt(c, r) === 'P') {
              p.y = platTop - p.h;
              p.vy = 0;
              p.onGround = true;
              return;
            }
          }
        }
      }

      // Check collapsing platforms
      for (const plat of this.collapsingPlatforms) {
        if (plat.state === 'gone' || plat.state === 'falling') continue;
        if (
          p.x + p.w > plat.x + 2 &&
          p.x < plat.x + plat.w - 2 &&
          prevBottom <= plat.y + 8 &&
          p.y + p.h >= plat.y
        ) {
          p.y = plat.y - p.h;
          p.vy = 0;
          p.onGround = true;
          if (plat.state === 'solid') {
            plat.state = 'shaking';
            plat.timer = 0.55;
          }
          return;
        }
      }

      // Check mine carts
      for (const cart of this.mineCarts) {
        if (
          p.x + p.w > cart.x + 4 &&
          p.x < cart.x + cart.w - 4 &&
          prevBottom <= cart.y + 10 &&
          p.y + p.h >= cart.y
        ) {
          p.y = cart.y - p.h;
          p.vy = 0;
          p.onGround = true;
          p.ridingCart = cart;
          return;
        }
      }
    }

    updateEnemies(dt) {
      const p = this.player;
      for (const enemy of this.enemies) {
        Entities.updateEnemy(enemy, dt);
        if (Entities.aabbOverlap(p, enemy)) {
          const knockDir = p.x + p.w / 2 < enemy.x + enemy.w / 2 ? -1 : 1;
          this.damagePlayer(enemy.damage, knockDir, 'Injured by mine hazards!');
        }
      }
    }

    updateFallingRocks(dt) {
      const p = this.player;
      for (const rock of this.fallingRocks) {
        const prevState = rock.state;
        Entities.updateFallingRock(
          rock,
          p,
          (px, py) => this.isSolidAtPoint(px, py),
          dt,
          () => {
            Audio.playRockFall();
            this.triggerShake(4, 0.2);
          }
        );
        if (prevState === 'falling' && rock.state === 'cooldown') {
          this.spawnParticles(rock.x + rock.w / 2, rock.y + rock.h, '#78716c', 10);
          this.triggerShake(5, 0.22);
        }
        if (rock.state === 'falling' && Entities.aabbOverlap(p, rock)) {
          this.damagePlayer(rock.damage, 0, 'Crushed by falling rock!');
          rock.state = 'cooldown';
          rock.timer = 2.6;
          this.spawnParticles(rock.x + rock.w / 2, rock.y + rock.h / 2, '#a8a29e', 12);
        }
      }
    }

    updateCollectibles() {
      const p = this.player;
      for (const item of this.collectibles) {
        if (item.collected) continue;
        if (!Entities.aabbOverlap(p, item)) continue;

        item.collected = true;
        if (item.kind === 'diamond') {
          this.score += 100;
          Audio.playDiamond();
          this.spawnParticles(item.x + 10, item.y + 10, '#22d3ee', 12);
          this.addFloatingText(item.x, item.y, '+100', '#67e8f9');
        } else if (item.kind === 'key') {
          this.keyCollected = true;
          this.score += 250;
          Audio.playKey();
          this.spawnParticles(item.x + 10, item.y + 10, '#facc15', 16);
          this.addFloatingText(item.x, item.y, 'EXIT KEY +250', '#fde047');
        } else if (item.kind === 'oxygen') {
          p.oxygen = Math.min(p.maxOxygen, p.oxygen + 45);
          Audio.playPickup();
          this.spawnParticles(item.x + 10, item.y + 10, '#38bdf8', 10);
          this.addFloatingText(item.x, item.y, 'O2 +45%', '#38bdf8');
        } else if (item.kind === 'medkit') {
          p.hp = Math.min(p.maxHp, p.hp + 40);
          Audio.playPickup();
          this.spawnParticles(item.x + 10, item.y + 10, '#34d399', 10);
          this.addFloatingText(item.x, item.y, 'HP +40', '#34d399');
        }
      }
    }

    checkHazards() {
      const p = this.player;
      const leftCol = Math.floor((p.x + 4) / TILE);
      const rightCol = Math.floor((p.x + p.w - 4) / TILE);
      const topRow = Math.floor((p.y + 6) / TILE);
      const bottomRow = Math.floor((p.y + p.h - 2) / TILE);

      for (let r = topRow; r <= bottomRow; r++) {
        for (let c = leftCol; c <= rightCol; c++) {
          const tile = this.tileAt(c, r);
          if (tile === '~') {
            this.loseLife('Consumed by underground magma!');
            return;
          }
          if (tile === '^') {
            // Spikes sit in lower half of tile
            const spikeBox = { x: c * TILE + 2, y: r * TILE + 12, w: TILE - 4, h: 20 };
            if (Entities.aabbOverlap(p, spikeBox)) {
              this.damagePlayer(25, -p.facing, 'Impaled on mine spikes!');
              return;
            }
          }
          if (tile === 'J' && p.vy >= -40) {
            const padBox = { x: c * TILE + 2, y: r * TILE + 14, w: TILE - 4, h: 18 };
            if (Entities.aabbOverlap(p, padBox)) {
              p.vy = -660;
              p.onGround = false;
              p.jumpsLeft = 1;
              p.ridingCart = null;
              Audio.playPickup();
              this.spawnParticles(c * TILE + 16, r * TILE + 16, '#34d399', 10);
              return;
            }
          }
        }
      }
    }

    damagePlayer(amount, knockDir = 0, reason = 'Took fatal damage!', ignoreInvuln = false) {
      const p = this.player;
      if (!ignoreInvuln && p.invulnTimer > 0) return;

      p.hp = Math.max(0, p.hp - amount);
      if (!ignoreInvuln) {
        p.invulnTimer = 1.0;
      }
      if (knockDir !== 0) {
        p.vx = knockDir * 190;
        p.vy = -250;
      }
      Audio.playDamage();
      this.triggerShake(6, 0.22);
      this.spawnParticles(p.x + p.w / 2, p.y + p.h / 2, '#f43f5e', 10);
      this.addFloatingText(p.x, p.y - 6, `-${amount} HP`, '#fb7185');

      if (p.hp <= 0) {
        this.loseLife(reason);
      }
    }

    loseLife(reason) {
      if (this.state !== 'playing') return;
      const p = this.player;
      p.lives -= 1;
      Audio.playDamage();
      this.triggerShake(8, 0.35);

      if (p.lives <= 0) {
        this.state = 'gameOver';
        this.clearInputs();
        Audio.stopAmbience();
        Audio.playGameOver();
        const highScore = Storage.updateHighScore(this.score);
        this.ui.onGameOver({
          reason,
          score: this.score,
          highScore
        });
        return;
      }

      // Respawn safely at sector start with full HP & Oxygen
      p.x = this.level.spawn.col * TILE + 5;
      p.y = this.level.spawn.row * TILE + 2;
      p.vx = 0;
      p.vy = 0;
      p.hp = p.maxHp;
      p.oxygen = p.maxOxygen;
      p.invulnTimer = 1.5;
      p.ridingCart = null;
      this.addFloatingText(p.x, p.y - 10, `RESPAWN (${p.lives} LEFT)`, '#fbbf24');
    }

    updateInteractions() {
      const p = this.player;
      const pCx = p.x + p.w / 2;
      const pCy = p.y + p.h / 2;

      let promptText = '';

      // Check nearby unrescued miner
      for (const miner of this.miners) {
        if (miner.rescued) continue;
        const mCx = miner.x + miner.w / 2;
        const mCy = miner.y + miner.h / 2;
        const dist = Math.hypot(pCx - mCx, pCy - mCy);
        if (dist <= 52) {
          promptText = `Press Enter to rescue ${miner.name}!`;
          if (this.interactJustPressed) {
            miner.rescued = true;
            this.score += 500;
            Audio.playRescue();
            this.spawnParticles(mCx, mCy, '#34d399', 18);
            this.addFloatingText(miner.x - 10, miner.y - 10, `RESCUED ${miner.name}! +500`, '#34d399');
            promptText = '';
          }
          break;
        }
      }

      // Check exit door
      const minersRescued = this.miners.filter((m) => m.rescued).length;
      const allMinersSaved = minersRescued === this.miners.length;
      const doorUnlocked = this.keyCollected && allMinersSaved;

      if (Entities.aabbOverlap(p, this.exitDoor)) {
        if (doorUnlocked) {
          this.completeLevel();
          return;
        } else if (!allMinersSaved) {
          promptText = `Rescue all miners first! (${minersRescued}/${this.miners.length})`;
        } else {
          promptText = 'Find the Golden Exit Key first!';
        }
      }

      this.ui.setPrompt(promptText);
    }

    completeLevel() {
      const oxygenLeft = Math.round(this.player.oxygen);
      const oxygenBonus = oxygenLeft * 10;
      const clearBonus = 500 * this.level.id;
      this.score += oxygenBonus + clearBonus;

      const totalDiamonds = this.collectibles.filter((c) => c.kind === 'diamond').length;
      const diamondsCollected = this.collectibles.filter((c) => c.kind === 'diamond' && c.collected).length;
      const minersRescued = this.miners.filter((m) => m.rescued).length;

      const save = Storage.recordLevelComplete(this.level.id, {
        levelScore: this.score - this.levelStartScore,
        totalScore: this.score,
        diamondsCollected,
        totalDiamonds,
        minersRescued,
        totalMiners: this.miners.length,
        oxygenLeft
      });

      this.clearInputs();
      Audio.stopAmbience();
      Audio.playVictory();

      const payload = {
        levelId: this.level.id,
        levelName: this.level.subtitle,
        diamondsCollected,
        totalDiamonds,
        minersRescued,
        totalMiners: this.miners.length,
        oxygenLeft,
        oxygenBonus,
        clearBonus,
        totalScore: this.score,
        highScore: save.highScore
      };

      if (this.level.id >= Levels.length) {
        this.state = 'victory';
        this.ui.onFinalVictory(payload);
      } else {
        this.state = 'levelComplete';
        this.ui.onLevelComplete(payload);
      }
    }

    updateEffects(dt) {
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 260 * dt;
        pt.life -= dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.y -= 28 * dt;
        ft.life -= dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }
    }

    updateCamera(dt) {
      const targetX = this.player.x + this.player.w / 2 - VIEW_W / 2;
      const targetY = this.player.y + this.player.h / 2 - VIEW_H / 2;
      const maxX = Math.max(0, this.worldW - VIEW_W);
      const maxY = Math.max(0, this.worldH - VIEW_H);

      const clampedX = Math.max(0, Math.min(maxX, targetX));
      const clampedY = Math.max(0, Math.min(maxY, targetY));

      const lerp = 1 - Math.pow(0.0005, dt);
      this.camera.x += (clampedX - this.camera.x) * lerp;
      this.camera.y += (clampedY - this.camera.y) * lerp;
    }

    getSnapshot() {
      if (!this.level || !this.player) return null;
      const totalDiamonds = this.collectibles.filter((c) => c.kind === 'diamond').length;
      const diamondsCollected = this.collectibles.filter((c) => c.kind === 'diamond' && c.collected).length;
      const minersRescued = this.miners.filter((m) => m.rescued).length;
      return {
        levelId: this.level.id,
        levelName: this.level.shortName,
        hp: Math.ceil(this.player.hp),
        maxHp: this.player.maxHp,
        oxygen: Math.ceil(this.player.oxygen),
        lives: this.player.lives,
        diamondsCollected,
        totalDiamonds,
        minersRescued,
        totalMiners: this.miners.length,
        keyCollected: this.keyCollected,
        score: this.score
      };
    }

    render() {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, VIEW_W, VIEW_H);

      const bgColor = this.level ? this.level.bgTint : '#0f4c46';
      const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
      grad.addColorStop(0, '#052221');
      grad.addColorStop(1, bgColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, VIEW_W, VIEW_H);

      // Parallax background cave pillars
      const camX = this.camera.x || 0;
      ctx.fillStyle = 'rgba(14, 78, 72, 0.45)';
      for (let i = 0; i < 12; i++) {
        const px = ((i * 180 - camX * 0.25) % (VIEW_W + 220) + (VIEW_W + 220)) % (VIEW_W + 220) - 100;
        ctx.fillRect(px, 0, 44, VIEW_H);
      }

      // Ambient cave dust
      for (const d of this.bgDust) {
        ctx.fillStyle = `rgba(153, 246, 228, ${d.alpha})`;
        ctx.fillRect(d.x, d.y, d.r, d.r);
      }

      if (!this.level || !this.player) return;

      ctx.save();
      const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;
      const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;
      ctx.translate(-Math.round(this.camera.x + shakeX), -Math.round(this.camera.y + shakeY));

      // Visible tile bounds
      const startCol = Math.max(0, Math.floor(this.camera.x / TILE) - 1);
      const endCol = Math.min(this.level.grid[0].length - 1, Math.ceil((this.camera.x + VIEW_W) / TILE) + 1);
      const startRow = Math.max(0, Math.floor(this.camera.y / TILE) - 1);
      const endRow = Math.min(this.level.grid.length - 1, Math.ceil((this.camera.y + VIEW_H) / TILE) + 1);

      // Draw world tiles
      for (let r = startRow; r <= endRow; r++) {
        for (let c = startCol; c <= endCol; c++) {
          const ch = this.level.grid[r][c];
          if (ch !== '.') {
            Sprites.drawTile(ctx, ch, c * TILE, r * TILE, this.time, this.level.grid, r, c);
          }
        }
      }

      // Tutorial / world signs
      if (this.level.signs) {
        ctx.font = 'bold 11px monospace';
        ctx.textAlign = 'center';
        for (const s of this.level.signs) {
          const sx = s.col * TILE;
          const sy = s.row * TILE;
          const tw = ctx.measureText(s.text).width + 14;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
          ctx.fillRect(sx - tw / 2, sy - 16, tw, 18);
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.5)';
          ctx.strokeRect(sx - tw / 2, sy - 16, tw, 18);
          ctx.fillStyle = '#fde68a';
          ctx.fillText(s.text, sx, sy - 4);
        }
      }

      // Collapsing platforms
      for (const plat of this.collapsingPlatforms) {
        if (plat.state !== 'gone') {
          Sprites.drawCrackedPlatform(ctx, plat);
        }
      }

      // Mine carts
      for (const cart of this.mineCarts) {
        Sprites.drawMineCart(ctx, cart);
      }

      // Exit Door
      const minersRescued = this.miners.filter((m) => m.rescued).length;
      const unlocked = this.keyCollected && minersRescued === this.miners.length;
      Sprites.drawExitDoor(ctx, this.exitDoor, unlocked, this.time);

      // Miners
      for (const miner of this.miners) {
        Sprites.drawMiner(ctx, miner, this.time);
      }

      // Collectibles
      for (const item of this.collectibles) {
        if (item.kind === 'diamond') Sprites.drawDiamond(ctx, item, this.time);
        else if (item.kind === 'key') Sprites.drawKey(ctx, item, this.time);
        else if (item.kind === 'oxygen') Sprites.drawOxygenTank(ctx, item, this.time);
        else if (item.kind === 'medkit') Sprites.drawMedkit(ctx, item, this.time);
      }

      // Falling rocks
      for (const rock of this.fallingRocks) {
        if (rock.state !== 'cooldown') {
          Sprites.drawFallingRock(ctx, rock);
        }
      }

      // Enemies
      for (const enemy of this.enemies) {
        Sprites.drawEnemy(ctx, enemy, this.time);
      }

      // Player
      Sprites.drawPlayer(ctx, this.player, this.time);

      // Particles
      for (const pt of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, pt.size, pt.size);
        ctx.restore();
      }

      // Floating texts
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      for (const ft of this.floatingTexts) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, ft.life * 1.4);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x + 12, ft.y);
        ctx.restore();
      }

      ctx.restore();
    }
  }

  global.MineRescueGame = MineRescueGame;
})(window);
