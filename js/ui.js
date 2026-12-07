(function (global) {
  'use strict';

  const Storage = global.MineRescueStorage;
  const Audio = global.MineRescueAudio;
  const Levels = global.MineRescueLevels;

  class UIController {
    constructor() {
      this.screens = {
        menu: document.getElementById('screen-menu'),
        levels: document.getElementById('screen-levels'),
        instructions: document.getElementById('screen-instructions'),
        pause: document.getElementById('screen-pause'),
        levelComplete: document.getElementById('screen-level-complete'),
        gameOver: document.getElementById('screen-gameover'),
        victory: document.getElementById('screen-victory')
      };

      this.hud = document.getElementById('hud');
      this.promptEl = document.getElementById('game-prompt');
      this.touchControls = document.getElementById('touch-controls');

      this.hpFill = document.getElementById('hud-hp-fill');
      this.hpText = document.getElementById('hud-hp-text');
      this.o2Fill = document.getElementById('hud-o2-fill');
      this.o2Text = document.getElementById('hud-o2-text');
      this.livesEl = document.getElementById('hud-lives');
      this.levelNameEl = document.getElementById('hud-level-name');
      this.diamondsEl = document.getElementById('hud-diamonds');
      this.minersEl = document.getElementById('hud-miners');
      this.keyChipEl = document.getElementById('hud-key-chip');
      this.keyEl = document.getElementById('hud-key');
      this.scoreEl = document.getElementById('hud-score');
      this.menuHighScoreEl = document.getElementById('menu-highscore');

      this.soundBtns = [
        document.getElementById('btn-menu-sound'),
        document.getElementById('btn-pause-sound'),
        document.getElementById('btn-hud-sound')
      ];

      this.game = null;
      this.lastCompletedLevelId = 1;
      this.isTouchDevice =
        'ontouchstart' in global ||
        (navigator && navigator.maxTouchPoints > 0) ||
        global.matchMedia('(pointer: coarse)').matches;
    }

    bindGame(game) {
      this.game = game;
      this.syncSoundUI(Storage.loadProgress().soundEnabled);
      this.refreshMenu();
      this.bindButtons();
      this.bindKeyboard();
      this.bindTouchControls();
    }

    showScreen(name) {
      Object.entries(this.screens).forEach(([key, el]) => {
        if (!el) return;
        el.classList.toggle('active', key === name);
      });
    }

    setPlayingChrome(visible) {
      this.hud.classList.toggle('hidden', !visible);
      const showTouch = visible && (this.isTouchDevice || global.innerWidth <= 860);
      this.touchControls.classList.toggle('hidden', !showTouch);
      if (!visible) {
        this.setPrompt('');
      }
    }

    setPrompt(text) {
      if (!text) {
        this.promptEl.classList.add('hidden');
      } else {
        this.promptEl.textContent = text;
        this.promptEl.classList.remove('hidden');
      }
    }

    syncSoundUI(enabled) {
      Audio.setEnabled(enabled);
      const label = enabled ? '🔊 SOUND: ON' : '🔇 SOUND: OFF';
      if (this.soundBtns[0]) this.soundBtns[0].textContent = label;
      if (this.soundBtns[1]) this.soundBtns[1].textContent = label;
      if (this.soundBtns[2]) this.soundBtns[2].textContent = enabled ? '🔊' : '🔇';
    }

    toggleSound() {
      const current = Storage.loadProgress().soundEnabled;
      const next = Storage.setSoundEnabled(!current);
      this.syncSoundUI(next);
      if (next) {
        Audio.playClick();
        if (this.game && this.game.state === 'playing') {
          Audio.startAmbience();
        }
      }
    }

    refreshMenu() {
      const save = Storage.loadProgress();
      this.menuHighScoreEl.textContent = String(save.highScore);
    }

    renderLevelGrid() {
      const save = Storage.loadProgress();
      const gridEl = document.getElementById('level-grid');
      gridEl.innerHTML = '';

      Levels.forEach((lvl) => {
        const unlocked = lvl.id <= save.unlockedLevel;
        const completed = save.completedLevels.includes(lvl.id);
        const stats = save.levelStats[lvl.id];

        const card = document.createElement('div');
        card.className = `level-card ${unlocked ? 'unlocked' : 'locked'} ${completed ? 'completed' : ''}`;

        const statusBadge = completed
          ? '<span class="level-badge done">COMPLETED</span>'
          : (unlocked ? '<span class="level-badge open">UNLOCKED</span>' : '<span class="level-badge lock">LOCKED</span>');

        const metaText = stats
          ? `Best: ${stats.bestScore} pts · ◆ ${stats.bestDiamonds}/${stats.totalDiamonds}`
          : (unlocked ? 'Ready for deployment' : `Clear Level ${lvl.id - 1} to unlock`);

        card.innerHTML = `
          <div>
            <div class="level-num">SECTOR ${lvl.id}</div>
            <div class="level-title">${lvl.subtitle}</div>
            ${statusBadge}
            <p class="level-desc">${lvl.description}</p>
          </div>
          <div>
            <div class="level-meta">${metaText}</div>
            <button class="btn ${unlocked ? 'btn-primary' : 'btn-outline'} btn-small" style="width:100%;margin-top:8px;" ${unlocked ? '' : 'disabled'}>
              ${unlocked ? '▶ DEPLOY' : '🔒 LOCKED'}
            </button>
          </div>
        `;

        const btn = card.querySelector('button');
        if (unlocked) {
          btn.addEventListener('click', () => {
            btn.blur();
            Audio.playClick();
            this.showScreen(null);
            this.game.startLevelById(lvl.id, true);
          });
        }

        gridEl.appendChild(card);
      });
    }

    onStateChange(state, snapshot) {
      if (state === 'playing') {
        this.showScreen(null);
        this.setPlayingChrome(true);
        if (snapshot) this.onHudUpdate(snapshot);
      } else if (state === 'paused') {
        this.showScreen('pause');
        this.setPlayingChrome(true);
      } else if (state === 'menu') {
        this.refreshMenu();
        this.showScreen('menu');
        this.setPlayingChrome(false);
      }
    }

    onHudUpdate(s) {
      if (!s) return;
      const hpPct = Math.max(0, Math.min(100, (s.hp / s.maxHp) * 100));
      const o2Pct = Math.max(0, Math.min(100, s.oxygen));

      this.hpFill.style.width = `${hpPct}%`;
      this.hpFill.classList.toggle('low', hpPct <= 30);
      this.hpText.textContent = String(s.hp);

      this.o2Fill.style.width = `${o2Pct}%`;
      this.o2Fill.classList.toggle('low', o2Pct <= 25);
      this.o2Text.textContent = `${o2Pct}%`;

      this.livesEl.textContent = String(s.lives);
      this.levelNameEl.textContent = `LEVEL ${s.levelId}: ${s.levelName}`;
      this.diamondsEl.textContent = `${s.diamondsCollected}/${s.totalDiamonds}`;
      this.minersEl.textContent = `${s.minersRescued}/${s.totalMiners}`;
      this.keyEl.textContent = s.keyCollected ? '1/1' : '0/1';
      this.keyChipEl.classList.toggle('key-collected', s.keyCollected);
      this.keyChipEl.classList.toggle('key-locked', !s.keyCollected);
      this.scoreEl.textContent = String(s.score);
    }

    onLevelComplete(data) {
      this.lastCompletedLevelId = data.levelId;
      this.setPlayingChrome(false);
      document.getElementById('lc-title').textContent = `LEVEL ${data.levelId} COMPLETE!`;
      document.getElementById('lc-diamonds').textContent = `${data.diamondsCollected} / ${data.totalDiamonds}`;
      document.getElementById('lc-miners').textContent = `${data.minersRescued} / ${data.totalMiners}`;
      document.getElementById('lc-o2-bonus').textContent = `+${data.oxygenBonus} (${data.oxygenLeft}%)`;
      document.getElementById('lc-clear-bonus').textContent = `+${data.clearBonus}`;
      document.getElementById('lc-total-score').textContent = String(data.totalScore);
      document.getElementById('lc-high-score').textContent = String(data.highScore);
      this.showScreen('levelComplete');
    }

    onGameOver(data) {
      this.setPlayingChrome(false);
      document.getElementById('go-reason').textContent = data.reason;
      document.getElementById('go-score').textContent = String(data.score);
      document.getElementById('go-highscore').textContent = String(data.highScore);
      this.showScreen('gameOver');
    }

    onFinalVictory(data) {
      this.setPlayingChrome(false);
      document.getElementById('vic-o2-bonus').textContent = `+${data.oxygenBonus} (${data.oxygenLeft}%)`;
      document.getElementById('vic-total-score').textContent = String(data.totalScore);
      document.getElementById('vic-high-score').textContent = String(data.highScore);
      this.showScreen('victory');
    }

    bindButtons() {
      const click = (id, handler) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('click', () => {
          el.blur();
          Audio.playClick();
          handler();
        });
      };

      // Main menu
      click('btn-play', () => this.game.startCampaign());
      click('btn-levels', () => {
        this.renderLevelGrid();
        this.showScreen('levels');
      });
      click('btn-instructions', () => this.showScreen('instructions'));
      click('btn-menu-sound', () => this.toggleSound());

      // Back buttons
      click('btn-levels-back', () => {
        if (this.game.state === 'paused') this.showScreen('pause');
        else this.showScreen('menu');
      });
      click('btn-instructions-back', () => this.showScreen('menu'));

      // HUD
      click('btn-hud-sound', () => this.toggleSound());
      click('btn-hud-pause', () => this.game.togglePause());

      // Pause
      click('btn-resume', () => this.game.togglePause());
      click('btn-pause-restart', () => this.game.restartCurrentLevel());
      click('btn-pause-sound', () => this.toggleSound());
      click('btn-pause-levels', () => {
        this.renderLevelGrid();
        this.showScreen('levels');
      });
      click('btn-pause-menu', () => this.game.returnToMenu());

      // Level complete
      click('btn-next-level', () => {
        const nextId = Math.min(Levels.length, this.lastCompletedLevelId + 1);
        this.game.startLevelById(nextId, false);
      });
      click('btn-lc-replay', () => this.game.restartCurrentLevel());
      click('btn-lc-menu', () => this.game.returnToMenu());

      // Game over
      click('btn-go-retry', () => this.game.restartCurrentLevel());
      click('btn-go-levels', () => {
        this.renderLevelGrid();
        this.showScreen('levels');
      });
      click('btn-go-menu', () => this.game.returnToMenu());

      // Victory
      click('btn-vic-play-again', () => this.game.startCampaign());
      click('btn-vic-levels', () => {
        this.renderLevelGrid();
        this.showScreen('levels');
      });
      click('btn-vic-menu', () => this.game.returnToMenu());

      global.addEventListener('resize', () => {
        if (this.game && (this.game.state === 'playing' || this.game.state === 'paused')) {
          this.setPlayingChrome(true);
        }
      });
    }

    bindKeyboard() {
      const handleKey = (e, pressed) => {
        const code = e.code;
        if (code === 'Escape' && pressed) {
          if (this.game.state === 'playing' || this.game.state === 'paused') {
            e.preventDefault();
            this.game.togglePause();
          }
          return;
        }

        if (this.game.state !== 'playing') return;

        if (code === 'ArrowLeft' || code === 'KeyA') {
          e.preventDefault();
          this.game.setControl('left', pressed);
        } else if (code === 'ArrowRight' || code === 'KeyD') {
          e.preventDefault();
          this.game.setControl('right', pressed);
        } else if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
          e.preventDefault();
          this.game.setControl('jump', pressed);
        } else if (code === 'Enter' || code === 'NumpadEnter') {
          e.preventDefault();
          this.game.setControl('interact', pressed);
        }
      };

      global.addEventListener('keydown', (e) => handleKey(e, true));
      global.addEventListener('keyup', (e) => handleKey(e, false));
      global.addEventListener('blur', () => {
        if (this.game) this.game.clearInputs();
      });
    }

    bindTouchControls() {
      const bindBtn = (id, control) => {
        const el = document.getElementById(id);
        if (!el) return;

        const down = (e) => {
          e.preventDefault();
          el.classList.add('active');
          if (this.game) this.game.setControl(control, true);
        };
        const up = (e) => {
          e.preventDefault();
          el.classList.remove('active');
          if (this.game) this.game.setControl(control, false);
        };

        el.addEventListener('pointerdown', down);
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
        el.addEventListener('pointerleave', up);
      };

      bindBtn('touch-left', 'left');
      bindBtn('touch-right', 'right');
      bindBtn('touch-jump', 'jump');
      bindBtn('touch-interact', 'interact');
    }
  }

  global.MineRescueUI = UIController;
})(window);
