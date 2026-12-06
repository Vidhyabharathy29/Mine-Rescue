(function (global) {
  'use strict';

  const STORAGE_KEY = 'mine_rescue_save_v1';

  const DEFAULT_SAVE = {
    highScore: 0,
    unlockedLevel: 1,
    completedLevels: [],
    soundEnabled: true,
    levelStats: {}
  };

  function cloneDefault() {
    return {
      highScore: DEFAULT_SAVE.highScore,
      unlockedLevel: DEFAULT_SAVE.unlockedLevel,
      completedLevels: [],
      soundEnabled: DEFAULT_SAVE.soundEnabled,
      levelStats: {}
    };
  }

  function loadProgress() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefault();
      const parsed = JSON.parse(raw);
      return {
        highScore: Number.isFinite(parsed.highScore) ? Math.max(0, parsed.highScore) : 0,
        unlockedLevel: Number.isFinite(parsed.unlockedLevel) ? Math.min(3, Math.max(1, parsed.unlockedLevel)) : 1,
        completedLevels: Array.isArray(parsed.completedLevels) ? parsed.completedLevels.slice() : [],
        soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
        levelStats: parsed.levelStats && typeof parsed.levelStats === 'object' ? parsed.levelStats : {}
      };
    } catch (_err) {
      return cloneDefault();
    }
  }

  function saveProgress(data) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      return true;
    } catch (_err) {
      return false;
    }
  }

  function recordLevelComplete(levelId, stats) {
    const save = loadProgress();
    if (!save.completedLevels.includes(levelId)) {
      save.completedLevels.push(levelId);
      save.completedLevels.sort((a, b) => a - b);
    }
    if (levelId >= save.unlockedLevel && levelId < 3) {
      save.unlockedLevel = levelId + 1;
    }
    if (stats.totalScore > save.highScore) {
      save.highScore = stats.totalScore;
    }

    const prev = save.levelStats[levelId] || {
      bestScore: 0,
      bestDiamonds: 0,
      totalDiamonds: stats.totalDiamonds,
      bestMiners: 0,
      totalMiners: stats.totalMiners,
      bestO2Left: 0
    };

    save.levelStats[levelId] = {
      bestScore: Math.max(prev.bestScore || 0, stats.levelScore),
      bestDiamonds: Math.max(prev.bestDiamonds || 0, stats.diamondsCollected),
      totalDiamonds: stats.totalDiamonds,
      bestMiners: Math.max(prev.bestMiners || 0, stats.minersRescued),
      totalMiners: stats.totalMiners,
      bestO2Left: Math.max(prev.bestO2Left || 0, stats.oxygenLeft)
    };

    saveProgress(save);
    return save;
  }

  function updateHighScore(score) {
    const save = loadProgress();
    if (score > save.highScore) {
      save.highScore = score;
      saveProgress(save);
    }
    return save.highScore;
  }

  function setSoundEnabled(enabled) {
    const save = loadProgress();
    save.soundEnabled = Boolean(enabled);
    saveProgress(save);
    return save.soundEnabled;
  }

  global.MineRescueStorage = {
    loadProgress,
    saveProgress,
    recordLevelComplete,
    updateHighScore,
    setSoundEnabled
  };
})(window);
