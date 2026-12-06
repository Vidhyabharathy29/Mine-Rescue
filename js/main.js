(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game-canvas');
    const ui = new global.MineRescueUI();

    const game = new global.MineRescueGame(canvas, {
      onStateChange: (state, snapshot) => ui.onStateChange(state, snapshot),
      onHudUpdate: (snapshot) => ui.onHudUpdate(snapshot),
      onLevelComplete: (data) => ui.onLevelComplete(data),
      onGameOver: (data) => ui.onGameOver(data),
      onFinalVictory: (data) => ui.onFinalVictory(data),
      setPrompt: (text) => ui.setPrompt(text)
    });

    ui.bindGame(game);
    game.startLoop();
  });
})(window);
