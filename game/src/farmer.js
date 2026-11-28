// Farmer Gus: the chase. He starts far behind and closes in whenever
// Giblet stumbles; corn pushes him back. Three states — chase, lunge,
// search — plus a stumble when Giblet slips past him at the last moment.

import { TUNING, FARMER_NAME } from './config.js';
import { drawFarmer } from './art.js';
import { clamp } from './rng.js';

export class Farmer {
  constructor() {
    this.behind = TUNING.farmerStartBehind; // metres behind the turkey
    this.state = 'chase'; // chase | lunge | search | stumble
    this.stateTimer = 0;
    this.runPhase = 0;
    this.lungeCooldown = 3;
    this.searchTimer = 0;
    this.shouted = false;
  }

  reset() {
    this.behind = TUNING.farmerStartBehind;
    this.state = 'chase';
    this.stateTimer = 0;
    this.runPhase = 0;
    this.lungeCooldown = 3;
    this.searchTimer = 0;
    this.shouted = false;
  }

  get x() {
    // Rendered from the turkey's x and the gap in metres.
    return this._turkeyX - this.behind * 9;
  }

  get armed() {
    return this.behind < 40;
  }

  get close() {
    return this.behind < 25;
  }

  get caught() {
    return this.behind <= TUNING.farmerCatchDistance;
  }

  // Giblet stumbled: Gus closes in fast.
  gainGround() {
    this.behind = Math.max(4, this.behind - TUNING.farmerGainOnStumble);
  }

  pushBack(metres) {
    this.behind = clamp(this.behind + metres, 4, 160);
  }

  update(dt, speed, turkeyHidden, turkeyJustDodged) {
    this.runPhase += dt * 9 * (0.6 + speed / TUNING.maxSpeed);
    if (this.lungeCooldown > 0) this.lungeCooldown -= dt;

    if (this.state === 'stumble') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) this.state = 'chase';
      return;
    }
    if (this.state === 'search') {
      this.searchTimer -= dt;
      // While Giblet hides, Gus stops, scratches his head and looks around.
      if (this.searchTimer <= 0) this.state = 'chase';
      return;
    }
    if (this.state === 'lunge') {
      this.stateTimer -= dt;
      // A lunge covers ground fast — unless Giblet dodged it.
      if (turkeyJustDodged) {
        this.state = 'stumble';
        this.stateTimer = TUNING.farmerStumbleTime;
        this.behind += 18;
        return;
      }
      this.behind -= 26 * dt;
      if (this.stateTimer <= 0) this.state = 'chase';
      return;
    }

    // Chase: Gus gains slowly on his own, faster when Giblet is slow.
    this.behind -= TUNING.farmerGainPerSecond * dt;
    if (turkeyHidden) {
      this.state = 'search';
      this.searchTimer = 2.0;
      return;
    }
    // In range and off cooldown: Gus lunges for the turkey.
    if (this.behind < TUNING.farmerLungeRange && this.lungeCooldown <= 0) {
      this.state = 'lunge';
      this.stateTimer = 0.7;
      this.lungeCooldown = 4;
    }
  }

  draw(ctx, turkeyX, groundY, viewW) {
    this._turkeyX = turkeyX;
    if (this.behind > 60) return; // too far back to see
    const x = this.x;
    // Only the part of Gus that is on screen is drawn.
    if (x < -80 || x > viewW + 40) return;
    drawFarmer(ctx, x, groundY, 1, {
      runPhase: this.runPhase,
      lunging: this.state === 'lunge',
      armed: this.armed,
    });
    if (this.state === 'search') {
      ctx.fillStyle = '#2b1a12';
      ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', x, groundY - 96);
    }
  }
}

export { FARMER_NAME };
