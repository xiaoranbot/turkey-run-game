// The world Giblet runs through: obstacles, corn, the forest gate.
// Spawning is distance-based, so the run gets denser and faster the
// further Giblet gets, and each stage brings its own dangers.

import { TUNING, STAGES, PX_PER_METRE, ESCAPE_DISTANCE } from './config.js';
import {
  drawFence, drawHaybale, drawPumpkin, drawCorn, drawScarecrow,
  drawOven, drawKnife, drawPot, drawRollingPin, drawWashingLine,
  drawCornstalk, drawForestGate,
} from './art.js';
import { clamp } from './rng.js';

export function stageIndexAt(distance) {
  if (distance >= 1000) return 2;
  if (distance >= 500) return 1;
  return 0;
}

// Solid heights: what the turkey must clear or slide under.
// hit: the danger band, in px above the ground — its top and bottom.
// A slide-under obstacle (washing line, scarecrow, knife) leaves a gap
// below its band that a sliding turkey, 20 px tall, fits through.
const OBSTACLE_DEFS = {
  fence: { w: 54, h: 56, jump: true, slide: false, score: 0, hit: { top: 56, bottom: 0 } },
  haybale: { w: 64, h: 46, jump: true, slide: false, score: 0, hide: true, hit: { top: 46, bottom: 0 } },
  pumpkin: { w: 46, h: 34, jump: true, slide: false, score: 0, rolls: true, hit: { top: 34, bottom: 0 } },
  washingline: { w: 120, h: 78, jump: false, slide: true, score: 0, hit: { top: 78, bottom: 38 } },
  scarecrow: { w: 52, h: 92, jump: false, slide: true, score: 0, hit: { top: 92, bottom: 30 } },
  cornstalk: { w: 40, h: 74, jump: true, slide: false, score: 0, hit: { top: 74, bottom: 0 } },
  oven: { w: 96, h: 84, jump: true, slide: false, score: 0, hot: true, hit: { top: 84, bottom: 0 } },
  knife: { w: 30, h: 96, jump: true, slide: true, score: 0, swings: true, hit: { top: 46, bottom: 10 } },
  pot: { w: 70, h: 48, jump: true, slide: false, score: 0, hot: true, hit: { top: 48, bottom: 0 } },
  rollingpin: { w: 58, h: 22, jump: true, slide: false, score: 0, rolls: true, hit: { top: 22, bottom: 0 } },
};

export class World {
  constructor(rng) {
    this.rng = rng;
    this.obstacles = [];
    this.pickups = [];
    this.nextSpawnX = 0;
    this.distance = 0;
    this.scrollX = 0;
    this.gateShown = false;
  }

  reset(viewW, groundY) {
    this.obstacles = [];
    this.pickups = [];
    this.distance = 0;
    this.scrollX = 0;
    this.gateShown = false;
    this.nextSpawnX = viewW + TUNING.firstObstacleAt;
    this.groundY = groundY;
  }

  stageIndex() {
    return stageIndexAt(this.distance);
  }

  stage() {
    return STAGES[this.stageIndex()];
  }

  // Spawn ahead of the right edge while the run continues.
  update(dt, speed, viewW, groundY) {
    this.groundY = groundY;
    this.scrollX += speed * dt;
    this.distance += (speed * dt) / PX_PER_METRE;
    const stage = this.stage();
    const density = 1 - this.distance / (ESCAPE_DISTANCE * 1.6);

    while (this.nextSpawnX < this.scrollX + viewW + 300) {
      this.spawnAt(this.nextSpawnX, stage);
      const gap = this.rng.range(TUNING.minGapPx, TUNING.maxGapPx) * clamp(density, 0.55, 1);
      this.nextSpawnX += gap;
    }
    // Drop what scrolled off the left edge.
    const cut = this.scrollX - 200;
    this.obstacles = this.obstacles.filter((o) => o.x + o.w > cut);
    this.pickups = this.pickups.filter((p) => p.x > cut);
    // Move rolling pumpkins and pins.
    for (const o of this.obstacles) {
      if (o.def.rolls) o.x -= 60 * dt;
    }
  }

  spawnAt(x, stage) {
    const kind = this.rng.pick(stage.obstacles);
    const def = OBSTACLE_DEFS[kind];
    this.obstacles.push({
      kind, def, x, y: this.groundY,
      w: def.w, h: def.h,
      passed: false, nearMissed: false,
      seed: this.rng.next() * 10,
    });
    // Corn trails: a little reward for the risk of jumping close.
    if (this.rng.chance(TUNING.collectibleChance)) {
      const golden = this.rng.chance(TUNING.goldenCornChance);
      const n = golden ? 1 : this.rng.int(2, 3);
      for (let i = 0; i < n; i++) {
        this.pickups.push({
          x: x + 40 + i * 34,
          y: this.groundY - (def.jump ? 92 : 46),
          golden: golden && i === 0,
          taken: false,
          bob: this.rng.next() * 6,
        });
      }
    }
  }

  // AABB test with a little forgiveness on the sides.
  static overlaps(a, b) {
    return a.x < b.x + b.w - 6 && a.x + a.w > b.x + 6 && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  // Returns {hit, nearMiss, picked} for this frame.
  collide(turkey, farmer) {
    const result = { hit: null, nearMiss: false, picked: [] };
    const body = turkey.bodyBox();
    for (const o of this.obstacles) {
      // The danger band, not the whole drawing: a sliding turkey fits
      // under a washing line, a scarecrow's arms and a hanging knife.
      const box = {
        x: o.x - this.scrollX,
        y: o.y - o.def.hit.top,
        w: o.w,
        h: o.def.hit.top - o.def.hit.bottom,
      };
      if (!o.passed && box.x + box.w < body.x) {
        o.passed = true;
      }
      if (!o.nearMissed && !o.passed && box.x < body.x + body.w + 26 && box.x + box.w > body.x - 10) {
        // Jumped clean over it at the last moment: a near miss.
        if (turkey.y < o.y - o.h - 6) {
          o.nearMissed = true;
          result.nearMiss = true;
        }
      }
      if (World.overlaps(body, box)) result.hit = o;
    }
    for (const p of this.pickups) {
      if (p.taken) continue;
      const px = p.x - this.scrollX;
      const box = { x: px - 12, y: p.y - 26, w: 24, h: 30 };
      if (World.overlaps(body, box)) {
        p.taken = true;
        result.picked.push(p);
      }
    }
    return result;
  }

  // Nearest haystack the turkey could hide in (screen space).
  nearestHaystack(turkey) {
    for (const o of this.obstacles) {
      if (o.kind !== 'haybale') continue;
      const box = o.x - this.scrollX;
      if (Math.abs(box + o.w / 2 - turkey.x) < 70) return o;
    }
    return null;
  }

  draw(ctx, viewW, groundY, t) {
    const stage = this.stage();
    // The forest gate waits at the end of the kitchen.
    const gateX = ESCAPE_DISTANCE * PX_PER_METRE - this.scrollX;
    if (this.distance > ESCAPE_DISTANCE - 120) {
      drawForestGate(ctx, gateX, groundY, 110, 130);
    }
    for (const o of this.obstacles) {
      const x = o.x - this.scrollX;
      if (x < -160 || x > viewW + 160) continue;
      const y = o.y;
      switch (o.kind) {
        case 'fence': drawFence(ctx, x, y, o.w, o.h); break;
        case 'haybale': drawHaybale(ctx, x, y, o.w, o.h); break;
        case 'pumpkin': drawPumpkin(ctx, x + o.w / 2, y, 22); break;
        case 'washingline': drawWashingLine(ctx, x, y, o.w, o.h, t + o.seed); break;
        case 'scarecrow': drawScarecrow(ctx, x + o.w / 2, y, 1, t + o.seed); break;
        case 'cornstalk': drawCornstalk(ctx, x + o.w / 2, y, o.h, t + o.seed); break;
        case 'oven': drawOven(ctx, x, y, o.w, o.h, t + o.seed); break;
        case 'knife': drawKnife(ctx, x + o.w / 2, y - 44, 1, t + o.seed, true); break;
        case 'pot': drawPot(ctx, x, y, o.w, o.h, t + o.seed); break;
        case 'rollingpin': drawRollingPin(ctx, x + o.w / 2, y, 1, t + o.seed); break;
        default: break;
      }
    }
    for (const p of this.pickups) {
      if (p.taken) continue;
      const x = p.x - this.scrollX;
      if (x < -40 || x > viewW + 40) continue;
      drawCorn(ctx, x, p.y + Math.sin(t * 3 + p.bob) * 3, 1, p.golden, t);
    }
  }
}
