// Screenshot staging for Gobble Dash: ?shot=title|farm|kitchen|end
// puts the game into a fixed, lively scene with a seeded world, then
// sets window.__shotReady so the screenshot script knows when to shoot.
// Real play never uses this file's presets — only the query string does.

import { STAGES } from './config.js';

function setPlayingScene(game, seed, distance, hearts, score, stageBanner) {
  game.startRun(seed);
  // Fast-forward the world to the wanted distance without playing it:
  // step the world in fixed slices so obstacles and corn are laid out
  // exactly as a real run would have laid them.
  const target = distance;
  let guard = 0;
  while (game.world.distance < target && guard < 4000) {
    game.world.update(1 / 60, 340, game.viewW, game.groundY);
    guard++;
  }
  game.distance = game.world.distance;
  game.score = score;
  // The stage name, sky and music follow the world, not the run loop —
  // the fast-forward skips updatePlaying, so sync the stage here.
  game.stageIdx = game.world.stageIndex();
  game.turkey.hearts = hearts;
  game.turkey.reset(game.groundY);
  game.turkey.hearts = hearts;
  game.farmer.reset();
  // Farmer visible but not on top of the turkey, for a dramatic shot.
  game.farmer.behind = 26;
  game.farmer.state = 'chase';
  // A mid-air jump over a fence reads as action.
  game.turkey.y = game.groundY - 90;
  game.turkey.vy = -260;
  game.turkey.onGround = false;
  game.turkey.jumpsUsed = 1;
  if (stageBanner) {
    const stage = STAGES[game.world.stageIndex()];
    game.showBanner(stage.banner, stage.hint);
    game.bannerTimer = 2.4;
  }
  // One rendered frame, then signal ready.
  game.render();
  window.__shotReady = true;
}

export function applyShot(game) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return false;
  const seed = parseInt(params.get('seed') || '7', 10);

  if (shot === 'title') {
    game.state = 'title';
    game.turkey.reset(game.groundY);
    game.render();
    window.__shotReady = true;
    return true;
  }
  if (shot === 'farm') {
    setPlayingScene(game, seed, 240, 3, 1250, true);
    return true;
  }
  if (shot === 'kitchen') {
    // The seed picks the kitchen's layout; 42 was best under the old
    // spacing, re-check after any tuning change.
    setPlayingScene(game, seed, 1180, 2, 4860, true);
    return true;
  }
  if (shot === 'end') {
    // An escaped run: fast-forward the world to the forest gate so it
    // shows behind the end overlay, then close the run as escaped.
    game.startRun(seed + 23);
    let guard = 0;
    while (game.world.distance < 1470 && guard < 6000) {
      game.world.update(1 / 60, 340, game.viewW, game.groundY);
      guard++;
    }
    game.distance = game.world.distance;
    game.stageIdx = game.world.stageIndex();
    game.score = 7320;
    game.playTime = 96.4;
    game.turkey.reset(game.groundY);
    game.farmer.reset();
    game.farmer.behind = 120;
    game.endRun(true, 'Giblet burst through the forest gate — free!');
    // The escape counts the full 1500 m, whatever the fast-forward stopped at.
    game.endStats.distance = 1500;
    game.distance = 1500;
    game.render();
    window.__shotReady = true;
    return true;
  }
  return false;
}
