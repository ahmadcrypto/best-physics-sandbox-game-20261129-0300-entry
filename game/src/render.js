// Everything the eye sees, drawn on one canvas: a dusk sky with hills, a dirt
// ground, wooden and metal parts with grain and rivets, spinning wheels, wind
// streaks, impact dust and the red challenge line. No images, no fonts from
// the network — every pixel is drawn here.
import { VIEW_W, VIEW_H, GROUND_Y, TARGET_Y, PALETTE } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSky(ctx, t, clouds) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, PALETTE.skyTop);
  g.addColorStop(0.55, PALETTE.skyMid);
  g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Low sun.
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath();
  ctx.arc(1050, 150, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 138, 0.25)';
  ctx.beginPath();
  ctx.arc(1050, 150, 84, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  for (const c of clouds) {
    const x = ((c.x + t * c.speed) % (VIEW_W + 260)) - 130;
    ctx.beginPath();
    ctx.ellipse(x, c.y, 62, 18, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 42, c.y + 6, 44, 14, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 44, c.y + 8, 38, 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Far and near hills.
  ctx.fillStyle = PALETTE.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    ctx.lineTo(x, GROUND_Y - 90 - Math.sin(x * 0.006) * 46);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    ctx.lineTo(x, GROUND_Y - 42 - Math.sin(x * 0.009 + 2) * 26);
  }
  ctx.lineTo(VIEW_W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
}

export function drawGround(ctx) {
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = PALETTE.grass;
  ctx.fillRect(0, GROUND_Y, VIEW_W, 10);
  ctx.fillStyle = PALETTE.groundDark;
  for (let x = 24; x < VIEW_W; x += 74) {
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y + 34, 16, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let x = 58; x < VIEW_W; x += 96) {
    ctx.beginPath();
    ctx.ellipse(x, GROUND_Y + 56, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBoxBody(ctx, b) {
  const p = b.particles;
  ctx.beginPath();
  ctx.moveTo(p[0].x, p[0].y);
  for (let i = 1; i < 4; i++) ctx.lineTo(p[i].x, p[i].y);
  ctx.closePath();
  if (b.material === 'wood') {
    ctx.fillStyle = PALETTE.wood;
    ctx.fill();
    ctx.strokeStyle = PALETTE.woodDark;
    ctx.lineWidth = 2;
    ctx.stroke();
    // Wood grain along the long edge.
    ctx.strokeStyle = 'rgba(138, 90, 40, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo((p[0].x + p[3].x) / 2, (p[0].y + p[3].y) / 2);
    ctx.lineTo((p[1].x + p[2].x) / 2, (p[1].y + p[2].y) / 2);
    ctx.stroke();
  } else if (b.material === 'metal') {
    ctx.fillStyle = PALETTE.metal;
    ctx.fill();
    ctx.strokeStyle = PALETTE.metalDark;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.metalDark;
    for (const q of p) {
      ctx.beginPath();
      ctx.arc(q.x, q.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.fillStyle = '#8d8d94';
    ctx.fill();
    ctx.strokeStyle = '#5d5d66';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawBallBody(ctx, b) {
  const p = b.particles[0];
  const g = ctx.createRadialGradient(p.x - b.r * 0.35, p.y - b.r * 0.4, b.r * 0.15, p.x, p.y, b.r);
  g.addColorStop(0, '#ff8a7a');
  g.addColorStop(1, PALETTE.rubberDark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.arc(p.x - b.r * 0.35, p.y - b.r * 0.4, b.r * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

function drawWheelBody(ctx, b) {
  const p = b.particles[0];
  ctx.fillStyle = PALETTE.wheel;
  ctx.beginPath();
  ctx.arc(p.x, p.y, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#454b55';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = PALETTE.hub;
  ctx.beginPath();
  ctx.arc(p.x, p.y, b.r * 0.42, 0, Math.PI * 2);
  ctx.fill();
  // Spokes turn with the wheel so rolling reads on screen.
  ctx.strokeStyle = '#5d646e';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    const a = b.spinAngle + (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + Math.cos(a) * b.r * 0.9, p.y + Math.sin(a) * b.r * 0.9);
    ctx.stroke();
  }
}

export function drawBody(ctx, b) {
  if (b.kind === 'box' || b.kind === 'plank') drawBoxBody(ctx, b);
  else if (b.kind === 'ball') drawBallBody(ctx, b);
  else if (b.kind === 'wheel') drawWheelBody(ctx, b);
  // Hinge pins where bodies are linked.
  if (b.hinges) {
    ctx.fillStyle = '#e8e2c8';
    ctx.strokeStyle = '#7a6f4d';
    ctx.lineWidth = 1.5;
    for (const h of b.hinges) {
      ctx.beginPath();
      ctx.arc(h.x, h.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}

export function drawGhost(ctx, ghost) {
  if (!ghost) return;
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.translate(ghost.x, ghost.y);
  ctx.rotate(ghost.angle);
  if (ghost.kind === 'box' || ghost.kind === 'plank') {
    ctx.fillStyle = ghost.kind === 'plank' ? PALETTE.metal : PALETTE.wood;
    roundRect(ctx, -ghost.w / 2, -ghost.h / 2, ghost.w, ghost.h, 4);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
  } else {
    ctx.fillStyle = ghost.kind === 'wheel' ? PALETTE.wheel : PALETTE.rubber;
    ctx.beginPath();
    ctx.arc(0, 0, ghost.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawWind(ctx, windTime, windDir, t) {
  if (windTime <= 0) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const y = 90 + ((i * 47) % 480);
    const speed = 620 + (i % 4) * 90;
    const x = ((i * 173 + t * speed * windDir) % (VIEW_W + 320)) - 160;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 70 * windDir, y);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawDust(ctx, dust) {
  for (const d of dust) {
    ctx.fillStyle = `rgba(214, 196, 160, ${d.life})`;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawChallengeLine(ctx, standing, holdTime) {
  ctx.save();
  ctx.strokeStyle = PALETTE.target;
  ctx.lineWidth = 3;
  ctx.setLineDash([14, 10]);
  ctx.beginPath();
  ctx.moveTo(0, TARGET_Y);
  ctx.lineTo(VIEW_W, TARGET_Y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = standing ? '#7be495' : PALETTE.target;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  const label = standing
    ? '★ MENARA BERDIRI! +500'
    : holdTime > 0
      ? `TAHAN… ${holdTime.toFixed(1)} / 5 dtk`
      : 'TARGET — 4 m';
  ctx.fillText(label, 16, TARGET_Y - 10);
  ctx.restore();
}

export function drawHeightRuler(ctx, heightM) {
  ctx.save();
  ctx.fillStyle = 'rgba(16, 26, 38, 0.55)';
  roundRect(ctx, VIEW_W - 92, 84, 76, 150, 8);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('TINGGI', VIEW_W - 54, 106);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`${heightM.toFixed(1)}m`, VIEW_W - 54, 140);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#cfe3ff';
  ctx.fillText('terbaik', VIEW_W - 54, 164);
  ctx.fillText('menara', VIEW_W - 54, 182);
  ctx.restore();
}
