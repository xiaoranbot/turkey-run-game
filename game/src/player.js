// Giblet the turkey: run, jump (double), slide, hide. All physics lives
// here; the game only asks it to move and tells it when it is hurt.

import { TUNING, TURKEY_X_SHARE } from './config.js';
import { drawTurkey } from './art.js';

export class Turkey {
  constructor() {
    this.xShare = TURKEY_X_SHARE;
    this.y = 0; // feet position, in px from the top
    this.vy = 0;
    this.onGround = true;
    this.jumpsUsed = 0;
    this.sliding = false;
    this.slideTimer = 0;
    this.hidden = false;
    this.hideTimer = 0;
    this.hearts = TUNING.maxLives;
    this.invincibleTimer = 0;
    this.runPhase = 0;
    this.blinkTimer = 2;
    this.blink = false;
    this.width = 46;
    this.height = 52;
    this.hurtFlash = 0;
  }

  reset(groundY) {
    this.y = groundY;
    this.vy = 0;
    this.onGround = true;
    this.jumpsUsed = 0;
    this.sliding = false;
    this.slideTimer = 0;
    this.hidden = false;
    this.hideTimer = 0;
    this.hearts = TUNING.maxLives;
    this.invincibleTimer = 0;
    this.runPhase = 0;
    this.hurtFlash = 0;
  }

  get x() {
    return this._viewW * this.xShare;
  }

  // The solid body, smaller than the drawing so near misses feel fair.
  bodyBox() {
    if (this.sliding) {
      return { x: this.x - 22, y: this.y - 20, w: 46, h: 20 };
    }
    return { x: this.x - 17, y: this.y - 48, w: 36, h: 48 };
  }

  jump(sound) {
    if (this.hidden) return false;
    if (this.onGround) {
      this.vy = -TUNING.jumpVelocity;
      this.onGround = false;
      this.jumpsUsed = 1;
      this.sliding = false;
      this.slideTimer = 0;
      if (sound) sound.jump();
      return true;
    }
    if (this.jumpsUsed < 2) {
      this.vy = -TUNING.doubleJumpVelocity;
      this.jumpsUsed = 2;
      if (sound) sound.doubleJump();
      return true;
    }
    return false;
  }

  startSlide(sound) {
    if (!this.onGround || this.hidden) return false;
    if (!this.sliding) {
      this.sliding = true;
      this.slideTimer = TUNING.slideTime;
      if (sound) sound.slide();
    }
    return true;
  }

  // Duck into a haystack: the farmer cannot see Giblet while hidden.
  hide(duration) {
    if (!this.onGround || this.hidden) return false;
    this.hidden = true;
    this.hideTimer = duration;
    this.sliding = false;
    return true;
  }

  hurt() {
    if (this.invincibleTimer > 0) return false;
    this.hearts -= 1;
    this.invincibleTimer = TUNING.invincibleTime;
    this.hurtFlash = 0.35;
    return true;
  }

  update(dt, speed, groundY, viewW) {
    this._viewW = viewW;
    // Gravity and landing.
    if (!this.onGround) {
      this.vy += TUNING.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= groundY) {
        this.y = groundY;
        this.vy = 0;
        this.onGround = true;
        this.jumpsUsed = 0;
      }
    }
    // Slide timer.
    if (this.sliding) {
      this.slideTimer -= dt;
      if (this.slideTimer <= 0) this.sliding = false;
    }
    // Hiding timer.
    if (this.hidden) {
      this.hideTimer -= dt;
      if (this.hideTimer <= 0) this.hidden = false;
    }
    // Timers.
    if (this.invincibleTimer > 0) this.invincibleTimer -= dt;
    if (this.hurtFlash > 0) this.hurtFlash -= dt;
    // Run cycle and blinking.
    this.runPhase += dt * TUNING.runBobHz * (0.6 + speed / TUNING.maxSpeed);
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blink = !this.blink;
      this.blinkTimer = this.blink ? 0.12 : 2 + Math.random() * 3;
    }
  }

  draw(ctx) {
    if (this.invincibleTimer > 0 && Math.floor(this.invincibleTimer * 12) % 2 === 0) {
      ctx.globalAlpha = 0.45;
    }
    if (this.hurtFlash > 0) {
      ctx.save();
      ctx.shadowColor = '#ff3b2e';
      ctx.shadowBlur = 18;
    }
    drawTurkey(ctx, this.x, this.y, 1, {
      runPhase: this.runPhase,
      jumping: !this.onGround,
      sliding: this.sliding,
      hidden: this.hidden,
      blink: this.blink,
    });
    if (this.hurtFlash > 0) ctx.restore();
    ctx.globalAlpha = 1;
  }
}
