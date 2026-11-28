// Gobble Dash: the game itself. States (title / playing / paused /
// caught / escaped), the score, the HUD, particles, banners and the
// end screens. It owns the loop; the player, farmer and world own
// their own behaviour.

import {
  TUNING, STAGES, ESCAPE_DISTANCE, GAME_TITLE, GAME_SUBTITLE,
  STORY_LINES, CONTROLS_LINES, TURKEY_NAME, FARMER_NAME,
} from './config.js';
import { Turkey } from './player.js';
import { Farmer } from './farmer.js';
import { World, stageIndexAt } from './world.js';
import { SoundBank } from './audio.js';
import { drawBackground } from './art.js';
import { makeRng, randomSeed, clamp, easeOutCubic } from './rng.js';

export const BEST_KEY = 'gobble-dash-best';

export class Game {
  constructor(canvas, input) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = input;
    this.sound = new SoundBank();
    this.state = 'title';
    this.rng = makeRng(randomSeed());
    this.turkey = new Turkey();
    this.farmer = new Farmer();
    this.world = new World(this.rng);
    this.score = 0;
    this.distance = 0;
    this.speed = TUNING.baseSpeed;
    this.speedNudge = 0;
    this.stageIdx = 0;
    this.banner = null;
    this.bannerTimer = 0;
    this.particles = [];
    this.floaters = [];
    this.shake = 0;
    this.time = 0;
    this.playTime = 0;
    this.best = this.loadBest();
    this.muted = false;
    this.paused = false;
    this.endReason = '';
    this.endStats = null;
    this.groundY = 0;
    this.viewW = 0;
    this.viewH = 0;
    this.alarmSounded = false;
    this.resize();
  }

  loadBest() {
    try {
      const raw = localStorage.getItem(BEST_KEY);
      if (!raw) return { score: 0, distance: 0 };
      return JSON.parse(raw);
    } catch (err) {
      return { score: 0, distance: 0 };
    }
  }

  saveBest() {
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify(this.best));
    } catch (err) { /* private mode: best score just lives for the session */ }
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.canvas.width = Math.floor(this.viewW * dpr);
    this.canvas.height = Math.floor(this.viewH * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.groundY = Math.floor(this.viewH - Math.max(70, this.viewH * 0.16));
    // The turkey's x comes from the view width; keep it set even before
    // the first update so staged screenshots can draw it.
    this.turkey._viewW = this.viewW;
    if (this.state === 'title') this.turkey.y = this.groundY;
  }

  startRun(seed) {
    this.rng = makeRng(seed === undefined ? randomSeed() : seed);
    this.world = new World(this.rng);
    this.world.reset(this.viewW, this.groundY);
    this.turkey.reset(this.groundY);
    this.farmer.reset();
    this.score = 0;
    this.distance = 0;
    this.speed = TUNING.baseSpeed;
    this.speedNudge = 0;
    this.stageIdx = 0;
    this.particles = [];
    this.floaters = [];
    this.shake = 0;
    this.playTime = 0;
    this.alarmSounded = false;
    this.endReason = '';
    this.endStats = null;
    this.showBanner(STAGES[0].banner, STAGES[0].hint);
    this.state = 'playing';
    this.sound.ensure();
    this.sound.startMusic(STAGES[0].musicRoot, STAGES[0].musicTempo);
    this.sound.gobble();
  }

  showBanner(text, sub) {
    this.banner = { text, sub };
    this.bannerTimer = 2.4;
  }

  endRun(escaped, reason) {
    this.state = escaped ? 'escaped' : 'caught';
    this.endReason = reason;
    const newBest = this.score > this.best.score;
    if (newBest) {
      this.best = { score: Math.floor(this.score), distance: Math.floor(this.distance) };
      this.saveBest();
    }
    this.endStats = {
      score: Math.floor(this.score),
      distance: Math.floor(this.distance),
      time: this.playTime,
      newBest,
    };
    this.sound.stopMusic();
    if (escaped) this.sound.fanfare();
    else this.sound.caughtSting();
  }

  addScore(n, x, y, label) {
    this.score += n;
    if (x !== undefined) {
      this.floaters.push({ x, y, text: (n > 0 ? '+' : '') + n + (label ? ' ' + label : ''), life: 1.1, max: 1.1 });
    }
  }

  burstFeathers(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x, y,
        vx: (Math.random() - 0.5) * 260,
        vy: -Math.random() * 260 - 40,
        life: 0.9 + Math.random() * 0.5,
        max: 1.4,
        size: 3 + Math.random() * 5,
        color: ['#c1440e', '#e07b39', '#f2a541', '#f7ead1'][i % 4],
        spin: (Math.random() - 0.5) * 8,
        rot: Math.random() * Math.PI,
      });
    }
  }

  burstDust(x, y, n) {
    for (let i = 0; i < n; i++) {
      this.particles.push({
        x, y: y - Math.random() * 6,
        vx: -40 - Math.random() * 60,
        vy: -20 - Math.random() * 40,
        life: 0.4 + Math.random() * 0.3,
        max: 0.7,
        size: 2 + Math.random() * 3,
        color: 'rgba(180, 140, 90, 0.7)',
        spin: 0,
        rot: 0,
      });
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    this.sound.setMuted(this.muted);
  }

  togglePause() {
    if (this.state !== 'playing') return;
    this.paused = !this.paused;
  }

  // One frame. dt is clamped so a tab-switch never teleports the turkey.
  frame(rawDt) {
    const dt = Math.min(rawDt, 0.05);
    this.time += dt;
    const input = this.input;

    if (input.hit('KeyM')) this.toggleMute();
    if (input.hit('KeyP') || input.hit('Escape')) this.togglePause();

    if (this.state === 'title') this.updateTitle(dt);
    else if (this.state === 'playing' && !this.paused) this.updatePlaying(dt);
    else if (this.state === 'caught' || this.state === 'escaped') this.updateEnd(dt);

    this.updateParticles(dt);
    this.render();
    input.endFrame();
  }

  updateTitle(dt) {
    this.turkey.update(dt, 0, this.groundY, this.viewW);
    this.turkey.y = this.groundY;
    // The turkey idles on the farmhouse step, looking worried.
    if (this.input.jumpHit() || this.input.hit('Enter')) {
      this.sound.ensure();
      this.sound.click();
      this.startRun();
    }
    this.handleTitleClicks();
  }

  handleTitleClicks() {
    for (const c of this.input.consumeClicks()) {
      const btn = this.layoutButton('start');
      if (c.x >= btn.x && c.x <= btn.x + btn.w && c.y >= btn.y && c.y <= btn.y + btn.h) {
        this.sound.ensure();
        this.sound.click();
        this.startRun();
      }
    }
  }

  updatePlaying(dt) {
    this.playTime += dt;
    const input = this.input;

    // Speed: grows with distance, nudged by the arrow keys.
    const target = Math.min(
      TUNING.maxSpeed,
      TUNING.baseSpeed + this.distance * TUNING.speedPerMetre,
    );
    if (input.down('ArrowRight') || input.down('KeyD')) this.speedNudge = TUNING.speedNudge;
    else if (input.down('ArrowLeft') || input.down('KeyA')) this.speedNudge = -TUNING.speedNudge;
    else this.speedNudge = 0;
    this.speed = clamp(target + this.speedNudge, 180, TUNING.maxSpeed);

    // Actions.
    if (input.jumpHit()) this.turkey.jump(this.sound);
    if (input.slideHeld()) this.turkey.startSlide(this.sound);
    if (input.hit('KeyH') || (input.slideHeld() && this.world.nearestHaystack(this.turkey))) {
      if (this.world.nearestHaystack(this.turkey) && this.turkey.hide(TUNING.hideDuration)) {
        this.sound.slide();
        this.addScore(5, this.turkey.x, this.turkey.y - 70, 'HIDDEN!');
      }
    }

    // Stage changes.
    const newStage = stageIndexAt(this.distance);
    if (newStage !== this.stageIdx) {
      this.stageIdx = newStage;
      this.addScore(TUNING.stageBonus, this.turkey.x, this.turkey.y - 80, 'STAGE BONUS');
      this.showBanner(STAGES[newStage].banner, STAGES[newStage].hint);
      this.sound.stageClear();
      this.sound.retuneMusic(STAGES[newStage].musicRoot, STAGES[newStage].musicTempo);
    }

    // World, player, farmer.
    this.world.update(dt, this.speed, this.viewW, this.groundY);
    this.distance = this.world.distance;
    this.turkey.update(dt, this.speed, this.groundY, this.viewW);
    const dodged = this.farmer.state === 'lunge' && this.turkey.y < this.groundY - 40;
    this.farmer.update(dt, this.speed, this.turkey.hidden, dodged);
    if (dodged && this.farmer.state === 'stumble') {
      this.addScore(20, this.turkey.x + 40, this.turkey.y - 70, 'DODGED GUS!');
    }

    // Dust while running on the ground.
    if (this.turkey.onGround && Math.random() < dt * 14) {
      this.burstDust(this.turkey.x - 14, this.groundY, 1);
    }

    // Collisions.
    const hit = this.world.collide(this.turkey, this.farmer);
    if (hit.hit) {
      if (this.turkey.hurt()) {
        this.farmer.gainGround();
        this.shake = 0.35;
        this.sound.thud();
        this.burstFeathers(this.turkey.x, this.turkey.y - 30, 12);
        this.addScore(0, this.turkey.x, this.turkey.y - 70, 'OUCH!');
        if (this.turkey.hearts <= 0) {
          this.endRun(false, 'Three hard knocks — Giblet is too battered to run on.');
          return;
        }
      }
    }
    if (hit.nearMiss) {
      this.addScore(TUNING.nearMissScore, this.turkey.x + 30, this.turkey.y - 70, 'CLOSE!');
      this.sound.pickup(false);
    }
    for (const p of hit.picked) {
      this.addScore(p.golden ? TUNING.goldenCornScore : TUNING.cornScore,
        this.turkey.x + 20, this.turkey.y - 70, p.golden ? 'GOLDEN CORN!' : 'CORN!');
      this.farmer.pushBack(TUNING.farmerPushbackPerCorn);
      this.sound.pickup(p.golden);
    }

    // Farmer alarm when he gets close.
    if (this.farmer.close && !this.alarmSounded) {
      this.alarmSounded = true;
      this.sound.alarm();
      this.floaters.push({
        x: this.viewW / 2, y: 120,
        text: 'GUS IS RIGHT BEHIND YOU!', life: 1.4, max: 1.4,
      });
    }
    if (!this.farmer.close) this.alarmSounded = false;

    // Distance score trickles in; the escape is the goal.
    this.score += this.speed * dt * 0.06;

    // Caught by the farmer.
    if (this.farmer.caught) {
      this.endRun(false, 'Gus caught up — no more running.');
      return;
    }
    // Escaped: through the forest gate.
    if (this.distance >= ESCAPE_DISTANCE) {
      this.addScore(TUNING.escapeBonus);
      this.endRun(true, 'Giblet burst through the forest gate — free!');
      return;
    }

    // Banner timer.
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (this.shake > 0) this.shake -= dt;
  }

  updateEnd(dt) {
    this.turkey.update(dt, 0, this.groundY, this.viewW);
    if (this.input.jumpHit() || this.input.hit('Enter') || this.input.hit('KeyR')) {
      this.sound.click();
      this.startRun();
      return;
    }
    for (const c of this.input.consumeClicks()) {
      const btn = this.layoutButton('restart');
      if (c.x >= btn.x && c.x <= btn.x + btn.w && c.y >= btn.y && c.y <= btn.y + btn.h) {
        this.sound.click();
        this.startRun();
        return;
      }
    }
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 500 * dt;
      p.rot += p.spin * dt;
      p.life -= dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) {
      f.y -= 34 * dt;
      f.life -= dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
  }

  layoutButton(kind) {
    const w = 330;
    const h = 56;
    const x = (this.viewW - w) / 2;
    const y = kind === 'start'
      ? this.viewH * 0.62
      : this.viewH * 0.66;
    return { x, y, w, h };
  }

  // ---- Rendering ----

  render() {
    const ctx = this.ctx;
    const stage = STAGES[this.stageIdx];
    ctx.save();
    // Round joins: the HUD's stroked text has sharp letter apexes (A, Y),
    // and a mitered join turns them into long spikes above the text.
    ctx.lineJoin = 'round';
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake * 30, (Math.random() - 0.5) * this.shake * 30);
    }
    drawBackground(ctx, stage, this.world.scrollX, this.viewW, this.viewH, this.groundY, this.time);

    if (this.state === 'title') {
      this.renderTitle(ctx);
    } else {
      this.world.draw(ctx, this.viewW, this.groundY, this.time);
      this.farmer.draw(ctx, this.turkey.x, this.groundY, this.viewW);
      this.turkey.draw(ctx);
      this.renderParticles(ctx);
      this.renderHud(ctx);
      if (this.state === 'playing' && this.banner && this.bannerTimer > 0) {
        this.renderBanner(ctx);
      }
      if (this.paused) this.renderPaused(ctx);
      if (this.state === 'caught' || this.state === 'escaped') {
        this.renderEnd(ctx);
      }
    }
    ctx.restore();
  }

  renderParticles(ctx) {
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
      ctx.restore();
    }
    ctx.textAlign = 'center';
    for (const f of this.floaters) {
      ctx.save();
      ctx.globalAlpha = clamp(f.life / f.max, 0, 1);
      ctx.font = 'bold 17px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#fff3d0';
      ctx.strokeStyle = 'rgba(43, 26, 18, 0.8)';
      ctx.lineWidth = 3;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  renderHud(ctx) {
    const pad = 16;
    const w = this.viewW;
    // Top bar: score, distance, stage.
    ctx.textAlign = 'left';
    ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff3d0';
    ctx.strokeStyle = 'rgba(43, 26, 18, 0.75)';
    ctx.lineWidth = 4;
    const scoreText = 'SCORE ' + Math.floor(this.score);
    ctx.strokeText(scoreText, pad, 38);
    ctx.fillText(scoreText, pad, 38);
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    const distText = Math.floor(this.distance) + ' m / ' + ESCAPE_DISTANCE + ' m';
    ctx.strokeText(distText, pad, 66);
    ctx.fillText(distText, pad, 66);
    // Distance progress bar.
    const barW = 210;
    const barX = pad;
    const barY = 76;
    ctx.fillStyle = 'rgba(43, 26, 18, 0.55)';
    ctx.fillRect(barX, barY, barW, 10);
    ctx.fillStyle = '#f2a541';
    ctx.fillRect(barX, barY, barW * clamp(this.distance / ESCAPE_DISTANCE, 0, 1), 10);
    ctx.fillStyle = '#5d7a2e';
    ctx.fillRect(barX + barW - 4, barY - 4, 8, 18);
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff3d0';
    ctx.fillText('FOREST GATE', barX + barW + 10, barY + 10);

    // Stage name, top centre.
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
    ctx.strokeText(STAGES[this.stageIdx].name.toUpperCase(), w / 2, 34);
    ctx.fillText(STAGES[this.stageIdx].name.toUpperCase(), w / 2, 34);

    // Lives: hearts, top right.
    ctx.textAlign = 'right';
    ctx.font = '26px "Trebuchet MS", sans-serif';
    let hearts = '';
    for (let i = 0; i < TUNING.maxLives; i++) {
      hearts += i < this.turkey.hearts ? '❤' : '♡';
    }
    ctx.fillStyle = '#ff6b5e';
    ctx.strokeText(hearts, w - pad, 38);
    ctx.fillText(hearts, w - pad, 38);
    // Farmer proximity, under the hearts.
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = this.farmer.close ? '#ff8a7a' : '#ffe9a8';
    const gusText = FARMER_NAME.toUpperCase() + ': ' + Math.max(0, Math.floor(this.farmer.behind)) + ' m BEHIND';
    ctx.strokeText(gusText, w - pad, 64);
    ctx.fillText(gusText, w - pad, 64);
    // Speed, bottom left.
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(255, 243, 208, 0.85)';
    ctx.fillText('SPEED ' + Math.round(this.speed / 10) + ' km/h', pad, this.viewH - 14);
    ctx.textAlign = 'right';
    ctx.fillText(this.muted ? 'MUTED (M)' : 'M mute · P pause', w - pad, this.viewH - 14);
  }

  renderBanner(ctx) {
    const a = clamp(this.bannerTimer / 0.6, 0, 1);
    const slide = (1 - easeOutCubic(clamp((2.4 - this.bannerTimer) / 0.4, 0, 1))) * -30;
    ctx.save();
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff3d0';
    ctx.strokeStyle = 'rgba(43, 26, 18, 0.85)';
    ctx.lineWidth = 6;
    const y = this.viewH * 0.3 + slide;
    ctx.strokeText(this.banner.text, this.viewW / 2, y);
    ctx.fillText(this.banner.text, this.viewW / 2, y);
    ctx.font = 'bold 18px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.strokeText(this.banner.sub, this.viewW / 2, y + 30);
    ctx.fillText(this.banner.sub, this.viewW / 2, y + 30);
    ctx.restore();
  }

  renderPaused(ctx) {
    ctx.fillStyle = 'rgba(43, 26, 18, 0.55)';
    ctx.fillRect(0, 0, this.viewW, this.viewH);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3d0';
    ctx.font = 'bold 44px "Trebuchet MS", sans-serif';
    ctx.fillText('PAUSED', this.viewW / 2, this.viewH / 2 - 10);
    ctx.font = '18px "Trebuchet MS", sans-serif';
    ctx.fillText('Press P to keep running', this.viewW / 2, this.viewH / 2 + 26);
  }

  renderTitle(ctx) {
    const w = this.viewW;
    const h = this.viewH;
    // Dim the farmyard so the title reads.
    ctx.fillStyle = 'rgba(43, 26, 18, 0.35)';
    ctx.fillRect(0, 0, w, h);
    // Giblet, big, centre-left, looking at the player.
    this.turkey.draw(ctx);
    ctx.textAlign = 'center';
    // Title.
    ctx.font = 'bold 64px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#fff3d0';
    ctx.strokeStyle = '#7a2e0e';
    ctx.lineWidth = 8;
    ctx.strokeText(GAME_TITLE, w / 2, h * 0.2);
    ctx.fillText(GAME_TITLE, w / 2, h * 0.2);
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffe9a8';
    ctx.lineWidth = 4;
    ctx.strokeText(GAME_SUBTITLE, w / 2, h * 0.2 + 36);
    ctx.fillText(GAME_SUBTITLE, w / 2, h * 0.2 + 36);
    // Story.
    ctx.font = '17px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#f7ead1';
    STORY_LINES.forEach((line, i) => {
      ctx.fillText(line, w / 2, h * 0.32 + i * 24);
    });
    // Controls.
    ctx.font = '15px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#ffe9a8';
    CONTROLS_LINES.forEach((line, i) => {
      ctx.fillText(line, w / 2, h * 0.44 + i * 22);
    });
    if (this.best.score > 0) {
      ctx.font = 'bold 16px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#f2a541';
      ctx.fillText('BEST: ' + this.best.score + ' points · ' + this.best.distance + ' m', w / 2, h * 0.56);
    }
    // Start button.
    const btn = this.layoutButton('start');
    ctx.fillStyle = '#c1440e';
    ctx.beginPath();
    ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#fff3d0';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 24px "Trebuchet MS", sans-serif';
    ctx.fillText('▶  START THE ESCAPE', w / 2, btn.y + 36);
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(255, 243, 208, 0.8)';
    ctx.fillText('or press SPACE', w / 2, btn.y + btn.h + 24);
  }

  renderEnd(ctx) {
    const w = this.viewW;
    const h = this.viewH;
    const escaped = this.state === 'escaped';
    ctx.fillStyle = escaped ? 'rgba(40, 80, 30, 0.45)' : 'rgba(60, 15, 10, 0.55)';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.font = 'bold 56px "Trebuchet MS", sans-serif';
    ctx.fillStyle = escaped ? '#b8e986' : '#ff8a7a';
    ctx.strokeStyle = 'rgba(43, 26, 18, 0.85)';
    ctx.lineWidth = 7;
    const title = escaped ? 'ESCAPED!' : 'CAUGHT!';
    ctx.strokeText(title, w / 2, h * 0.24);
    ctx.fillText(title, w / 2, h * 0.24);
    ctx.font = '20px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#f7ead1';
    ctx.fillText(this.endReason, w / 2, h * 0.24 + 36);
    if (this.endStats) {
      ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#fff3d0';
      ctx.fillText('SCORE  ' + this.endStats.score, w / 2, h * 0.38);
      ctx.fillText('DISTANCE  ' + this.endStats.distance + ' m of ' + ESCAPE_DISTANCE + ' m', w / 2, h * 0.38 + 32);
      ctx.fillText('TIME  ' + this.endStats.time.toFixed(1) + ' s', w / 2, h * 0.38 + 64);
      if (this.endStats.newBest) {
        ctx.fillStyle = '#f2a541';
        ctx.font = 'bold 20px "Trebuchet MS", sans-serif';
        ctx.fillText('★ NEW BEST! ★', w / 2, h * 0.38 + 98);
      }
    }
    const btn = this.layoutButton('restart');
    ctx.fillStyle = '#c1440e';
    ctx.beginPath();
    ctx.roundRect(btn.x, btn.y, btn.w, btn.h, 12);
    ctx.fill();
    ctx.strokeStyle = '#fff3d0';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px "Trebuchet MS", sans-serif';
    ctx.fillText('↻  RUN AGAIN', w / 2, btn.y + 35);
    ctx.font = '14px "Trebuchet MS", sans-serif';
    ctx.fillStyle = 'rgba(255, 243, 208, 0.8)';
    ctx.fillText('or press R / SPACE', w / 2, btn.y + btn.h + 24);
  }
}
