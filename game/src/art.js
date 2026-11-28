// All art in Gobble Dash is drawn in code — no image files. Every sprite
// is a small canvas routine with a squash-and-stretch pose, so the turkey,
// the farmer and the kitchen all share one hand-drawn look.

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

// Giblet the turkey. pose: {runPhase, jumping, sliding, hidden, blink}
export function drawTurkey(ctx, x, y, s, pose) {
  const bob = pose.jumping ? 0 : Math.sin(pose.runPhase) * 2 * s;
  const squash = pose.sliding ? 0.62 : pose.jumping ? 1.12 : 1 + Math.sin(pose.runPhase * 2) * 0.04;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(1, squash);
  if (pose.hidden) ctx.globalAlpha = 0.35;

  // Tail fan: five autumn feathers.
  const featherColors = ['#c1440e', '#e07b39', '#f2a541', '#8a5a2b', '#d95d39'];
  for (let i = 0; i < 5; i++) {
    const ang = -0.9 + i * 0.45;
    const fx = -18 * s + Math.cos(ang) * 16 * s;
    const fy = -16 * s + Math.sin(ang) * 16 * s;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = featherColors[i];
    ctx.beginPath();
    ctx.ellipse(0, 0, 6 * s, 15 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f7ead1';
    ctx.beginPath();
    ctx.ellipse(0, -6 * s, 3 * s, 6 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Body: a plump brown oval.
  ctx.fillStyle = '#7a4a21';
  ellipse(ctx, 0, -14 * s, 17 * s, 15 * s);
  ctx.fillStyle = '#9c6632';
  ellipse(ctx, 2 * s, -12 * s, 12 * s, 10 * s);
  // Wing.
  ctx.fillStyle = '#5d3413';
  ctx.beginPath();
  ctx.ellipse(-2 * s, -12 * s, 9 * s, 6 * s, -0.5 + Math.sin(pose.runPhase) * 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Legs: two orange sticks, alternating while running.
  ctx.strokeStyle = '#e07b39';
  ctx.lineWidth = 3 * s;
  ctx.lineCap = 'round';
  const legSwing = pose.jumping ? 0.3 : Math.sin(pose.runPhase) * 0.7;
  ctx.beginPath();
  ctx.moveTo(-5 * s, -2 * s);
  ctx.lineTo(-5 * s + legSwing * 8 * s, 0);
  ctx.moveTo(5 * s, -2 * s);
  ctx.lineTo(5 * s - legSwing * 8 * s, 0);
  ctx.stroke();

  // Neck and head.
  ctx.fillStyle = '#7a4a21';
  ctx.fillRect(8 * s, -34 * s, 8 * s, 16 * s);
  ctx.fillStyle = '#a85f2e';
  circle(ctx, 13 * s, -36 * s, 9 * s);
  // Red wattle and snood.
  ctx.fillStyle = '#d23b2e';
  ctx.beginPath();
  ctx.ellipse(16 * s, -29 * s, 3.5 * s, 6 * s, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(20 * s, -38 * s);
  ctx.lineTo(26 * s, -34 * s);
  ctx.lineTo(20 * s, -33 * s);
  ctx.closePath();
  ctx.fill();
  // Beak.
  ctx.fillStyle = '#f2a541';
  ctx.beginPath();
  ctx.moveTo(20 * s, -38 * s);
  ctx.lineTo(30 * s, -35 * s);
  ctx.lineTo(20 * s, -32 * s);
  ctx.closePath();
  ctx.fill();
  // Eye: wide and worried, blinking now and then.
  if (pose.blink) {
    ctx.strokeStyle = '#2b1a12';
    ctx.lineWidth = 1.5 * s;
    ctx.beginPath();
    ctx.moveTo(11 * s, -38 * s);
    ctx.lineTo(17 * s, -38 * s);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#ffffff';
    circle(ctx, 14 * s, -38 * s, 3.4 * s);
    ctx.fillStyle = '#1d120b';
    circle(ctx, 15 * s, -38 * s, 1.8 * s);
  }
  ctx.restore();
}

// Farmer Gus: overall-wearing, red-faced, knife in hand when close.
export function drawFarmer(ctx, x, y, s, pose) {
  const bob = Math.abs(Math.sin(pose.runPhase)) * -3 * s;
  ctx.save();
  ctx.translate(x, y + bob);
  // Legs pumping.
  ctx.strokeStyle = '#3a3a55';
  ctx.lineWidth = 5 * s;
  ctx.lineCap = 'round';
  const swing = Math.sin(pose.runPhase) * 0.8;
  ctx.beginPath();
  ctx.moveTo(-4 * s, -26 * s);
  ctx.lineTo(-4 * s + swing * 10 * s, 0);
  ctx.moveTo(4 * s, -26 * s);
  ctx.lineTo(4 * s - swing * 10 * s, 0);
  ctx.stroke();
  // Blue overalls body.
  ctx.fillStyle = '#3a5a8c';
  roundRect(ctx, -13 * s, -52 * s, 26 * s, 30 * s, 6 * s);
  ctx.fill();
  // Red plaid shirt arms.
  ctx.fillStyle = '#b83226';
  ctx.save();
  ctx.translate(-12 * s, -48 * s);
  ctx.rotate(pose.lunging ? -1.2 : -0.5 + swing * 0.2);
  ctx.fillRect(-4 * s, 0, 8 * s, 22 * s);
  ctx.restore();
  ctx.save();
  ctx.translate(12 * s, -48 * s);
  ctx.rotate(pose.lunging ? -1.4 : 0.5 - swing * 0.2);
  ctx.fillRect(-4 * s, 0, 8 * s, 22 * s);
  ctx.restore();
  // Head: round, red-cheeked, moustached, straw hat.
  ctx.fillStyle = '#e8b88a';
  circle(ctx, 0, -60 * s, 11 * s);
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(0, -55 * s, 8 * s, 3 * s, 0, 0, Math.PI);
  ctx.fill();
  // Angry eyes under the hat brim.
  ctx.fillStyle = '#1d120b';
  circle(ctx, -4 * s, -62 * s, 1.6 * s);
  circle(ctx, 4 * s, -62 * s, 1.6 * s);
  ctx.strokeStyle = '#1d120b';
  ctx.lineWidth = 2 * s;
  ctx.beginPath();
  ctx.moveTo(-7 * s, -66 * s);
  ctx.lineTo(-2 * s, -64 * s);
  ctx.moveTo(7 * s, -66 * s);
  ctx.lineTo(2 * s, -64 * s);
  ctx.stroke();
  // Straw hat.
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(0, -68 * s, 15 * s, 4 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -70 * s, 9 * s, 5 * s, 0, Math.PI, 0);
  ctx.fill();
  // The carving knife, glinting, in his right hand when he lunges.
  if (pose.lunging || pose.armed) {
    ctx.save();
    ctx.translate(16 * s, -30 * s);
    ctx.rotate(-0.7);
    ctx.fillStyle = '#c8c8d8';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(16 * s, -3 * s);
    ctx.lineTo(18 * s, 0);
    ctx.lineTo(0, 4 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d3413';
    ctx.fillRect(-7 * s, -2 * s, 7 * s, 4 * s);
    ctx.restore();
  }
  ctx.restore();
}

export function drawFence(ctx, x, y, w, h) {
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(x, y - h, 6, h);
  ctx.fillRect(x + w - 6, y - h, 6, h);
  ctx.fillStyle = '#a9713a';
  ctx.fillRect(x, y - h + 6, w, 8);
  ctx.fillRect(x, y - h * 0.55, w, 8);
  ctx.fillStyle = '#c98a2e';
  ctx.fillRect(x, y - h + 6, w, 2);
}

export function drawHaybale(ctx, x, y, w, h) {
  ctx.fillStyle = '#d9a441';
  roundRect(ctx, x, y - h, w, h, 8);
  ctx.fill();
  ctx.strokeStyle = '#a5711f';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(x + 6 + i * (w / 4), y - h + 5);
    ctx.lineTo(x + 6 + i * (w / 4), y - 5);
    ctx.stroke();
  }
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 3, y - h / 2);
  ctx.lineTo(x + w - 3, y - h / 2);
  ctx.stroke();
}

export function drawPumpkin(ctx, x, y, r) {
  ctx.fillStyle = '#e07840';
  ellipse(ctx, x, y - r, r, r * 0.9);
  ctx.fillStyle = '#d95d39';
  ellipse(ctx, x - r * 0.4, y - r, r * 0.35, r * 0.85);
  ellipse(ctx, x + r * 0.4, y - r, r * 0.35, r * 0.85);
  ctx.fillStyle = '#5d7a2e';
  ctx.fillRect(x - 2, y - r * 2 - 4, 5, 8);
  ctx.fillStyle = '#1d120b';
  circle(ctx, x - r * 0.35, y - r * 1.15, 2.5);
  circle(ctx, x + r * 0.35, y - r * 1.15, 2.5);
}

export function drawCorn(ctx, x, y, s, golden, t) {
  const sway = Math.sin(t * 3 + x) * 2;
  ctx.save();
  ctx.translate(x + sway, y);
  ctx.fillStyle = golden ? '#ffd700' : '#f2c230';
  ctx.beginPath();
  ctx.ellipse(0, -12 * s, 7 * s, 13 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = golden ? '#fff3a0' : '#ffe9a8';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.ellipse(i * 4 * s, -12 * s, 1.6 * s, 9 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#5d7a2e';
  ctx.beginPath();
  ctx.ellipse(-6 * s, -6 * s, 4 * s, 10 * s, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(6 * s, -6 * s, 4 * s, 10 * s, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawScarecrow(ctx, x, y, s, t) {
  const sway = Math.sin(t * 1.5) * 0.06;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sway);
  ctx.strokeStyle = '#6b4530';
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -64 * s);
  ctx.moveTo(-22 * s, -50 * s);
  ctx.lineTo(22 * s, -50 * s);
  ctx.stroke();
  // Shirt and head.
  ctx.fillStyle = '#7a2e2e';
  ctx.fillRect(-14 * s, -62 * s, 28 * s, 26 * s);
  ctx.fillStyle = '#e8c85a';
  circle(ctx, 0, -68 * s, 10 * s);
  ctx.fillStyle = '#1d120b';
  circle(ctx, -3.5 * s, -70 * s, 1.5 * s);
  circle(ctx, 3.5 * s, -70 * s, 1.5 * s);
  // Straw hat.
  ctx.fillStyle = '#8a5a2b';
  ctx.beginPath();
  ctx.ellipse(0, -76 * s, 14 * s, 4 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawOven(ctx, x, y, w, h, t) {
  // A roaring kitchen oven, door glowing, heat shimmering above it.
  ctx.fillStyle = '#3a3a44';
  roundRect(ctx, x, y - h, w, h, 6);
  ctx.fill();
  ctx.fillStyle = '#e05545';
  const flicker = 0.75 + Math.sin(t * 9) * 0.15 + Math.sin(t * 23) * 0.1;
  ctx.globalAlpha = flicker;
  roundRect(ctx, x + 8, y - h + 14, w - 16, h * 0.55, 4);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffb347';
  roundRect(ctx, x + 14, y - h + 20, w - 28, h * 0.4, 3);
  ctx.fill();
  // Stovetop knobs and a pot on top.
  ctx.fillStyle = '#c8c8d8';
  for (let i = 0; i < 3; i++) circle(ctx, x + 16 + i * 18, y - h + 6, 3);
  ctx.fillStyle = '#5a5a66';
  ctx.fillRect(x + w * 0.2, y - h - 12, w * 0.6, 12);
  // Heat waves.
  ctx.strokeStyle = 'rgba(255, 179, 71, 0.6)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const wx = x + w * (0.25 + i * 0.25);
    ctx.beginPath();
    ctx.moveTo(wx, y - h - 16);
    ctx.quadraticCurveTo(wx + 6, y - h - 26 - Math.sin(t * 5 + i) * 4, wx, y - h - 36);
    ctx.stroke();
  }
}

export function drawKnife(ctx, x, y, s, t, swinging) {
  // A carving knife on a string, swinging from the kitchen ceiling rail.
  const ang = swinging ? Math.sin(t * 2.2) * 0.5 : 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  // The ceiling rail the knife hangs from.
  ctx.fillStyle = '#3a3a44';
  ctx.fillRect(-14 * s, -56 * s, 28 * s, 5 * s);
  ctx.strokeStyle = '#6a6a78';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -52 * s);
  ctx.lineTo(0, 0);
  ctx.stroke();
  ctx.fillStyle = '#d8d8e8';
  ctx.beginPath();
  ctx.moveTo(-4 * s, 0);
  ctx.lineTo(4 * s, 0);
  ctx.lineTo(2 * s, 34 * s);
  ctx.lineTo(-2 * s, 34 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(-4 * s, 0);
  ctx.lineTo(0, 0);
  ctx.lineTo(-1 * s, 30 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d3413';
  ctx.fillRect(-5 * s, -12 * s, 10 * s, 12 * s);
  ctx.restore();
}

export function drawPot(ctx, x, y, w, h, t) {
  ctx.fillStyle = '#4a4a55';
  roundRect(ctx, x, y - h, w, h, 8);
  ctx.fill();
  ctx.fillStyle = '#6a6a78';
  ctx.fillRect(x - 6, y - h + 6, 6, 10);
  ctx.fillRect(x + w, y - h + 6, 6, 10);
  // Bubbling stew.
  ctx.fillStyle = '#7a4a21';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y - h + 2, w / 2 - 4, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 240, 200, 0.8)';
  const b = Math.sin(t * 6) * 2;
  circle(ctx, x + w * 0.3, y - h - 2 + b, 3);
  circle(ctx, x + w * 0.65, y - h - 4 - b, 2.5);
}

export function drawRollingPin(ctx, x, y, s, t) {
  const roll = t * 4;
  ctx.save();
  ctx.translate(x, y - 10 * s);
  ctx.rotate(roll * 0.05);
  ctx.fillStyle = '#c98a2e';
  roundRect(ctx, -22 * s, -6 * s, 44 * s, 12 * s, 6 * s);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-28 * s, -3 * s, 6 * s, 6 * s);
  ctx.fillRect(22 * s, -3 * s, 6 * s, 6 * s);
  ctx.restore();
}

export function drawWashingLine(ctx, x, y, w, h, t) {
  ctx.strokeStyle = '#3a3a44';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.lineTo(x + w, y - h);
  ctx.stroke();
  const shirts = ['#e05545', '#3a5a8c', '#f2ead1'];
  for (let i = 0; i < 3; i++) {
    const sx = x + w * (0.2 + i * 0.3);
    const sway = Math.sin(t * 2 + i * 2) * 3;
    ctx.fillStyle = shirts[i];
    ctx.beginPath();
    ctx.moveTo(sx - 12 + sway, y - h);
    ctx.lineTo(sx + 12 + sway, y - h);
    ctx.lineTo(sx + 10 + sway, y - h + 26);
    ctx.lineTo(sx - 10 + sway, y - h + 26);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawCornstalk(ctx, x, y, h, t) {
  const sway = Math.sin(t * 1.8 + x * 0.05) * 4;
  ctx.strokeStyle = '#5d7a2e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + sway, y - h * 0.6, x + sway * 1.4, y - h);
  ctx.stroke();
  ctx.fillStyle = '#7a9a3a';
  ctx.beginPath();
  ctx.ellipse(x - 10, y - h * 0.55, 12, 5, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x + 12, y - h * 0.75, 12, 5, 0.6, 0, Math.PI * 2);
  ctx.fill();
}

export function drawForestGate(ctx, x, y, w, h) {
  // The finish: a wooden arch into the autumn forest, freedom beyond.
  ctx.fillStyle = '#5d3413';
  ctx.fillRect(x, y - h, 14, h);
  ctx.fillRect(x + w - 14, y - h, 14, h);
  ctx.fillStyle = '#7a4a21';
  roundRect(ctx, x - 8, y - h - 10, w + 16, 22, 10);
  ctx.fill();
  ctx.fillStyle = '#f2ead1';
  ctx.font = 'bold 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOREST', x + w / 2, y - h + 6);
  ctx.fillStyle = '#5d7a2e';
  for (let i = 0; i < 5; i++) {
    const tx = x + w + 30 + i * 26;
    ctx.beginPath();
    ctx.moveTo(tx, y - 70);
    ctx.lineTo(tx - 16, y);
    ctx.lineTo(tx + 16, y);
    ctx.closePath();
    ctx.fill();
  }
}

// Parallax backdrop: sky gradient, sun, drifting clouds, far hills and barn
// silhouettes, then the near ground strip. scrollX in px.
export function drawBackground(ctx, stage, scrollX, w, h, groundY, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, groundY);
  grad.addColorStop(0, stage.skyTop);
  grad.addColorStop(0.55, stage.skyMid);
  grad.addColorStop(1, stage.skyBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, groundY + 2);

  // Low autumn sun.
  ctx.fillStyle = stage.sunColor;
  ctx.globalAlpha = 0.9;
  circle(ctx, w * 0.78, groundY * 0.22, 34);
  ctx.globalAlpha = 0.35;
  circle(ctx, w * 0.78, groundY * 0.22, 52);
  ctx.globalAlpha = 1;

  // Clouds, drifting slowly.
  ctx.fillStyle = 'rgba(255, 240, 210, 0.75)';
  for (let i = 0; i < 4; i++) {
    const cx = (((i * 340 - scrollX * 0.08) % (w + 400)) + w + 400) % (w + 400) - 200;
    const cy = 40 + i * 34;
    ellipse(ctx, cx, cy, 46, 14);
    ellipse(ctx, cx + 30, cy + 4, 32, 11);
    ellipse(ctx, cx - 32, cy + 5, 28, 10);
  }

  // Far hills.
  ctx.fillStyle = 'rgba(90, 40, 16, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = 0; x <= w; x += 40) {
    const hill = Math.sin((x + scrollX * 0.15) * 0.006) * 26;
    ctx.lineTo(x, groundY - 46 - hill);
  }
  ctx.lineTo(w, groundY);
  ctx.closePath();
  ctx.fill();

  // Barn silhouette on the farmyard, bare trees in the cornfield,
  // kitchen window frames in the kitchen.
  ctx.fillStyle = 'rgba(60, 25, 10, 0.5)';
  if (stage.id === 'farmyard') {
    const bx = w * 0.2 - ((scrollX * 0.3) % (w + 500));
    ctx.fillRect(bx, groundY - 110, 130, 110);
    ctx.beginPath();
    ctx.moveTo(bx - 12, groundY - 110);
    ctx.lineTo(bx + 65, groundY - 150);
    ctx.lineTo(bx + 142, groundY - 110);
    ctx.closePath();
    ctx.fill();
  } else if (stage.id === 'cornfield') {
    for (let i = 0; i < 3; i++) {
      const tx = (((i * 420 - scrollX * 0.3) % (w + 300)) + w + 300) % (w + 300) - 150;
      ctx.fillRect(tx, groundY - 90, 8, 90);
      ctx.beginPath();
      ctx.moveTo(tx + 4, groundY - 90);
      ctx.lineTo(tx - 26, groundY - 130);
      ctx.moveTo(tx + 4, groundY - 90);
      ctx.lineTo(tx + 30, groundY - 125);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = 'rgba(255, 200, 120, 0.16)';
    ctx.fillRect(w * 0.1, groundY - 190, 120, 150);
    ctx.fillRect(w * 0.68, groundY - 190, 120, 150);
    ctx.fillStyle = 'rgba(60, 25, 10, 0.5)';
    ctx.fillRect(w * 0.1 + 56, groundY - 190, 8, 150);
    ctx.fillRect(w * 0.68 + 56, groundY - 190, 8, 150);
  }

  // Ground.
  ctx.fillStyle = stage.ground;
  ctx.fillRect(0, groundY, w, h - groundY);
  ctx.fillStyle = stage.groundTop;
  ctx.fillRect(0, groundY, w, 10);
  // Scattered autumn leaves on the ground.
  ctx.fillStyle = stage.accent;
  for (let i = 0; i < 14; i++) {
    const lx = (((i * 173 - scrollX * 0.9) % (w + 60)) + w + 60) % (w + 60) - 30;
    const ly = groundY + 22 + ((i * 37) % (h - groundY - 30));
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(i * 0.7);
    ctx.fillRect(-4, -2, 8, 4);
    ctx.restore();
  }
}
