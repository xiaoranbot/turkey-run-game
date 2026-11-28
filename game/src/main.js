// Gobble Dash boot: wire the canvas, the input and the game loop,
// then hand over to the screenshot staging when ?shot= is present.

import { Game } from './game.js';
import { Input } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');

const game = new Game(canvas, null);
const input = new Input(canvas, () => game.sound.ensure());
game.input = input;

// Expose the game for debugging and for the screenshot script.
window.__game = game;

window.addEventListener('resize', () => game.resize());

// Screenshot mode: a fixed scene, no loop needed beyond one frame.
if (applyShot(game)) {
  // Keep rendering so banners and particles settle, then stop.
  let frames = 0;
  const tick = () => {
    frames++;
    if (frames < 12) {
      game.render();
      requestAnimationFrame(tick);
    } else {
      window.__shotReady = true;
    }
  };
  requestAnimationFrame(tick);
} else {
  // Normal play: the loop.
  let last = performance.now();
  const loop = (now) => {
    const dt = (now - last) / 1000;
    last = now;
    game.frame(dt);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
