// All drawing for SCRAPYARD SKYLINE.
// One job: paint the golden-hour yard, the physics bodies with stress
// colouring and procedural textures, the trial meters and the toolbar.
import {
  VIEW, GROUND_Y, GAP, PX_PER_M, CART_START_X, PALETTE, PARTS, TOOLBAR_H,
  PLAY_H, TOWER_ZONE,
} from './config.js';

function sky(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, PLAY_H);
  g.addColorStop(0, PALETTE.skyTop); g.addColorStop(0.45, PALETTE.skyMid); g.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.width, PLAY_H);
  // Slow golden clouds drifting across the yard.
  ctx.fillStyle = 'rgba(255,214,160,0.28)';
  const clouds = [[180, 120, 130], [560, 90, 170], [900, 190, 120], [1180, 110, 150]];
  for (const [bx, by, w] of clouds) {
    const x = ((bx + world.time * 7) % 1500) - 110;
    ctx.beginPath(); ctx.ellipse(x, by, w / 2, 16, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(x + w / 4, by - 10, w / 3, 12, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Low sun with haze rings.
  ctx.fillStyle = PALETTE.sun;
  ctx.beginPath(); ctx.arc(1010, 150, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,217,138,0.25)';
  ctx.beginPath(); ctx.arc(1010, 150, 78, 0, Math.PI * 2); ctx.fill();
  // Distant crane silhouettes and container stacks.
  ctx.fillStyle = 'rgba(43,32,24,0.55)';
  ctx.fillRect(60, 300, 10, 240); ctx.fillRect(60, 300, 260, 10);
  ctx.fillRect(60, 300, 14, 60); ctx.fillRect(300, 310, 8, 200);
  ctx.fillRect(1120, 330, 8, 210); ctx.fillRect(1120, 330, 140, 8);
  drawContainer(ctx, 40, 560, 150, 52, PALETTE.containerTeal, 'SCRAP-07');
  drawContainer(ctx, 1080, 560, 170, 52, PALETTE.containerRust, 'TEAL-22');
  drawContainer(ctx, 1096, 508, 140, 50, PALETTE.containerOchre, 'RUST-9');
  ctx.fillStyle = 'rgba(242,166,90,0.18)';
  ctx.fillRect(0, 420, VIEW.width, 120);
}

function drawContainer(ctx, x, y, w, h, colour, label) {
  ctx.fillStyle = colour; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (let i = 1; i < 6; i++) ctx.fillRect(x + (w / 6) * i, y, 3, h);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = 'bold 13px monospace'; ctx.textAlign = 'left';
  ctx.fillText(label, x + 10, y + 22);
}

function ground(ctx) {
  // Left deck, right deck, and the pit between them.
  ctx.fillStyle = PALETTE.pit;
  ctx.fillRect(GAP.left, GROUND_Y, GAP.right - GAP.left, GAP.depth + 40);
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, GROUND_Y, GAP.left, PLAY_H - GROUND_Y);
  ctx.fillRect(GAP.right, GROUND_Y, VIEW.width - GAP.right, PLAY_H - GROUND_Y);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, GROUND_Y, GAP.left, 10);
  ctx.fillRect(GAP.right, GROUND_Y, VIEW.width - GAP.right, 10);
  // Hazard stripes on the gap lips.
  for (let x = GAP.left - 46; x < GAP.left; x += 12) {
    ctx.fillStyle = (x / 12) % 2 ? '#f7c948' : '#1d1712';
    ctx.fillRect(x, GROUND_Y, 12, 8);
  }
  for (let x = GAP.right; x < GAP.right + 46; x += 12) {
    ctx.fillStyle = (x / 12) % 2 ? '#f7c948' : '#1d1712';
    ctx.fillRect(x, GROUND_Y, 12, 8);
  }
  // Start line for the launch trial + tower-zone label.
  ctx.fillStyle = '#f6ead2'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
  ctx.fillText('START', CART_START_X, GROUND_Y + 34);
  ctx.fillStyle = 'rgba(246,234,210,0.85)';
  ctx.fillText('TOWER ZONE', (TOWER_ZONE.left + TOWER_ZONE.right) / 2, GROUND_Y + 34);
  ctx.fillText('6 m GAP — BRIDGE IT', (GAP.left + GAP.right) / 2, GROUND_Y + GAP.depth - 8);
  // Rivet dots along the deck edge.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  for (let x = 20; x < VIEW.width; x += 40) {
    if (x > GAP.left - 10 && x < GAP.right + 10) continue;
    ctx.beginPath(); ctx.arc(x, GROUND_Y + 5, 2, 0, Math.PI * 2); ctx.fill();
  }
}

function stressColour(strain, plank) {
  const s = Math.min(1, Math.abs(strain) / 0.22);
  if (s < 0.45) return plank ? PALETTE.plank : PALETTE.girder;
  if (s < 0.75) return '#e88a2e';
  return PALETTE.girderHot;
}

function drawBodies(ctx, engine) {
  // Constraints first (beams under the circles).
  for (const c of engine.constraints) {
    if (c.dead) continue;
    const { a, b } = c;
    if (c.type === 'rope') {
      ctx.strokeStyle = PALETTE.rope; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(a.x, a.y);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + 4;
      ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.stroke();
      continue;
    }
    const colour = stressColour(c.strain, c.plank);
    const w = c.plank ? 7 : 10;
    ctx.strokeStyle = colour; ctx.lineWidth = w; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    // Rivets along girders, grain along planks.
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const n = Math.floor(len / 26);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (let i = 1; i <= n; i++) {
      const t = i / (n + 1);
      ctx.beginPath(); ctx.arc(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 1.8, 0, Math.PI * 2); ctx.fill();
    }
    if (Math.abs(c.strain) > 0.16) {
      ctx.strokeStyle = 'rgba(255,90,42,0.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
  }
  // Points: joints, wheels, balloons, thrusters, weights, wrecking ball.
  for (const p of engine.points) {
    if (p.dead) continue;
    if (p.pinned) {
      ctx.fillStyle = '#d8d3c3';
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
      continue;
    }
    switch (p.kind) {
      case 'wheel': {
        ctx.fillStyle = PALETTE.wheel;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = PALETTE.wheelHub; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius - 5, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = PALETTE.wheelHub;
        ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
        // Spokes, so rolling reads.
        ctx.strokeStyle = 'rgba(216,211,195,0.7)'; ctx.lineWidth = 2;
        const a = Math.atan2(p.y - p.py, p.x - p.px);
        for (let i = 0; i < 3; i++) {
          const s = a + (i * Math.PI * 2) / 3;
          ctx.beginPath(); ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + Math.cos(s) * (p.radius - 4), p.y + Math.sin(s) * (p.radius - 4)); ctx.stroke();
        }
        break;
      }
      case 'balloon': {
        ctx.fillStyle = PALETTE.balloon;
        ctx.beginPath(); ctx.ellipse(p.x, p.y - 6, 24, 28, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.beginPath(); ctx.ellipse(p.x - 8, p.y - 16, 7, 10, -0.4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7a1f1a';
        ctx.beginPath(); ctx.moveTo(p.x - 6, p.y + 20); ctx.lineTo(p.x + 6, p.y + 20); ctx.lineTo(p.x, p.y + 28); ctx.fill();
        break;
      }
      case 'thruster': {
        ctx.fillStyle = PALETTE.thruster;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = PALETTE.flame;
        ctx.beginPath(); ctx.arc(p.x + p.thrustX * 4, p.y + p.thrustY * 4, 4, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'weight': {
        ctx.fillStyle = PALETTE.weight;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x - 5, p.y - 6, 8, Math.PI, Math.PI * 1.6); ctx.stroke();
        break;
      }
      case 'wreckball': {
        ctx.fillStyle = PALETTE.ball;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#4a4f58'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.radius - 6, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#8a8f98';
        ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
        ctx.fillText('2t', p.x, p.y + 5);
        break;
      }
      default: {
        // Plain joint: a bolt head.
        ctx.fillStyle = '#e8e0cc';
        ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#5d4632';
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.8, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
}

function drawCrane(ctx, crane) {
  // The yard crane: mast, jib, and the cable to the wrecking ball.
  ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(crane.pivotX + 40, GROUND_Y); ctx.lineTo(crane.pivotX + 40, crane.pivotY); ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(crane.pivotX + 40, crane.pivotY); ctx.lineTo(crane.pivotX - 170, crane.pivotY + 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(crane.pivotX + 40, crane.pivotY); ctx.lineTo(crane.pivotX + 60, crane.pivotY + 30); ctx.stroke();
  ctx.fillStyle = '#3a2c20';
  ctx.fillRect(crane.pivotX + 18, crane.pivotY - 14, 46, 28);
  ctx.fillStyle = '#f6ead2'; ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center';
  ctx.fillText('CRANE 2', crane.pivotX + 41, crane.pivotY + 180);
  if (crane.ball) {
    ctx.strokeStyle = PALETTE.chain; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(crane.pivotX, crane.pivotY); ctx.lineTo(crane.ball.x, crane.ball.y); ctx.stroke();
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    const a = Math.max(0, pt.life / pt.maxLife);
    if (pt.kind === 'flame') {
      ctx.fillStyle = `rgba(255,${Math.floor(120 + 120 * a)},58,${a})`;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size * a + 1, 0, Math.PI * 2); ctx.fill();
    } else if (pt.kind === 'debris') {
      ctx.fillStyle = pt.colour; ctx.globalAlpha = a;
      ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = pt.colour; ctx.globalAlpha = 0.35 * a;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
  for (const f of world.flashes) {
    ctx.strokeStyle = `rgba(255,220,150,${f.life / 0.35})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(f.x, f.y, 8 + (0.35 - f.life) * 90, 0, Math.PI * 2); ctx.stroke();
  }
}

function meter(ctx, x, y, w, label, value, best, unit, held) {
  ctx.fillStyle = 'rgba(24,16,10,0.78)';
  ctx.fillRect(x, y, w, 52);
  ctx.strokeStyle = 'rgba(246,234,210,0.35)'; ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, 52);
  ctx.fillStyle = PALETTE.paper; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'left';
  ctx.fillText(label, x + 10, y + 18);
  ctx.font = 'bold 20px monospace';
  ctx.fillStyle = held ? PALETTE.meterGood : PALETTE.paper;
  ctx.fillText(`${value.toFixed(1)}${unit}`, x + 10, y + 42);
  ctx.fillStyle = 'rgba(246,234,210,0.65)'; ctx.font = '12px monospace'; ctx.textAlign = 'right';
  ctx.fillText(`BEST ${best.toFixed(1)}${unit}`, x + w - 10, y + 18);
  ctx.fillText(held ? 'HELD ✓' : '—', x + w - 10, y + 42);
}

function drawHud(ctx, world) {
  // Title + trial meters across the top.
  ctx.fillStyle = PALETTE.hudBg;
  ctx.fillRect(12, 12, 300, 52);
  ctx.fillStyle = PALETTE.paper; ctx.font = 'bold 22px monospace'; ctx.textAlign = 'left';
  ctx.fillText('SCRAPYARD SKYLINE', 24, 36);
  ctx.font = '12px monospace'; ctx.fillStyle = 'rgba(246,234,210,0.75)';
  ctx.fillText(`yard boss · 💥 ${world.broken} broken`, 24, 54);
  const mw = 218;
  meter(ctx, 330, 12, mw, 'SKYLINE', world.skyline, world.skylineBest, ' m', false);
  meter(ctx, 560, 12, mw, 'SPAN · hold 3 s', world.spanHold, world.spanBest, ' s', world.spanDone);
  meter(ctx, 790, 12, mw, 'LAUNCH', world.launch, world.launchBest, ' m', false);
  // Wind + pause state, top right.
  ctx.fillStyle = PALETTE.hudBg; ctx.fillRect(1020, 12, 248, 52);
  ctx.fillStyle = PALETTE.paper; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'left';
  ctx.fillText(world.playing ? '▶ RUNNING' : '❚❚ PAUSED', 1032, 32);
  ctx.font = '12px monospace'; ctx.fillStyle = 'rgba(246,234,210,0.75)';
  const wind = world.engine.wind;
  // Wind + pause hint on ONE line. The old second string sat at x=1140
  // and ran past the panel edge (1268) and the 1280 viewport — it was
  // sliced mid-word ("Space pause · C clea"). "C clear" already lives on
  // the CLEAR toolbar button, so nothing is lost.
  const windText = wind === 0 ? 'wind: calm' : `wind: ${wind > 0 ? '→' : '←'} ${Math.abs(Math.round(wind))}`;
  ctx.fillText(`${windText} · Space pause`, 1032, 52);
  // Transient message banner.
  if (world.messageT > 0) {
    ctx.fillStyle = 'rgba(24,16,10,0.85)';
    const w = ctx.measureText(world.message).width + 36;
    ctx.fillRect((VIEW.width - w) / 2, 84, w, 34);
    ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 15px monospace'; ctx.textAlign = 'center';
    ctx.fillText(world.message, VIEW.width / 2, 106);
  }
  // Height ruler in the tower zone.
  ctx.strokeStyle = 'rgba(246,234,210,0.5)'; ctx.lineWidth = 1;
  ctx.fillStyle = 'rgba(246,234,210,0.8)'; ctx.font = '11px monospace'; ctx.textAlign = 'left';
  for (let m = 2; m <= 16; m += 2) {
    const y = GROUND_Y - m * PX_PER_M;
    ctx.beginPath(); ctx.moveTo(TOWER_ZONE.left - 14, y); ctx.lineTo(TOWER_ZONE.left - 4, y); ctx.stroke();
    ctx.fillText(`${m}m`, TOWER_ZONE.left - 38, y + 4);
  }
}

export function toolbarRects(world) {
  const rects = [];
  const bw = 100, bh = 62, gap = 10;
  const total = PARTS.length * bw + (PARTS.length - 1) * gap;
  let x = 12;
  for (const part of PARTS) {
    rects.push({ kind: 'part', id: part.id, x, y: PLAY_H + 15, w: bw, h: bh });
    x += bw + gap;
  }
  const tx = 12 + total + 16;
  rects.push({ kind: 'tool', id: 'wreck', x: tx, y: PLAY_H + 15, w: 120, h: bh, label: '💥 WRECK' });
  rects.push({ kind: 'tool', id: 'wind', x: tx + 130, y: PLAY_H + 15, w: 120, h: bh, label: '🌬 WIND' });
  rects.push({ kind: 'tool', id: 'pause', x: tx + 260, y: PLAY_H + 15, w: 96, h: bh, label: world.playing ? '❚❚ PAUSE' : '▶ PLAY' });
  rects.push({ kind: 'tool', id: 'clear', x: tx + 366, y: PLAY_H + 15, w: 96, h: bh, label: '✕ CLEAR' });
  return rects;
}

function drawToolbar(ctx, world) {
  ctx.fillStyle = '#241a12';
  ctx.fillRect(0, PLAY_H, VIEW.width, TOOLBAR_H);
  ctx.fillStyle = '#3a2c20'; ctx.fillRect(0, PLAY_H, VIEW.width, 4);
  for (const r of toolbarRects(world)) {
    const active = r.kind === 'part' && world.selected === r.id;
    const part = PARTS.find((p) => p.id === r.id);
    ctx.fillStyle = active ? '#7a4a1e' : '#4a3423';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = active ? '#ffd98a' : 'rgba(246,234,210,0.3)';
    ctx.lineWidth = active ? 2.5 : 1;
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w, r.h);
    ctx.fillStyle = PALETTE.paper; ctx.textAlign = 'center';
    if (r.kind === 'part') {
      ctx.font = 'bold 13px monospace';
      ctx.fillText(`${part.key} · ${part.name}`, r.x + r.w / 2, r.y + 22);
      ctx.font = '11px monospace'; ctx.fillStyle = 'rgba(246,234,210,0.7)';
      ctx.fillText(part.verb, r.x + r.w / 2, r.y + 40);
      // Mini glyph of the part.
      ctx.fillStyle = part.colour;
      if (part.id === 'wheel') { ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 52, 7, 0, Math.PI * 2); ctx.fill(); }
      else if (part.id === 'balloon') { ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 50, 8, 0, Math.PI * 2); ctx.fill(); }
      else if (part.id === 'weight') { ctx.beginPath(); ctx.arc(r.x + r.w / 2, r.y + 52, 7, 0, Math.PI * 2); ctx.fill(); }
      else { ctx.fillRect(r.x + r.w / 2 - 22, r.y + 50, 44, 4); }
    } else {
      ctx.font = 'bold 13px monospace';
      ctx.fillText(r.label, r.x + r.w / 2, r.y + 26);
      ctx.font = '11px monospace'; ctx.fillStyle = 'rgba(246,234,210,0.7)';
      const sub = { wreck: 'swing the ball', wind: 'gust sideways', pause: 'Space', clear: 'C' }[r.id];
      ctx.fillText(sub, r.x + r.w / 2, r.y + 44);
    }
  }
  // Hint line for the selected part.
  const part = PARTS.find((p) => p.id === world.selected);
  ctx.fillStyle = 'rgba(246,234,210,0.85)'; ctx.font = '12px monospace'; ctx.textAlign = 'left';
  ctx.fillText(part ? part.hint : '', 12, PLAY_H + 84);
  ctx.textAlign = 'right';
  // End 24 px inside the viewport (was 12): the line used to sit flush
  // to the right edge and read as cut off.
  ctx.fillText('right-click / E: erase · drag: place · R: rotate thruster', VIEW.width - 24, PLAY_H + 84);
}

export function drawGhost(ctx, world, drag) {
  if (!drag || drag.y > PLAY_H) return;
  const part = PARTS.find((p) => p.id === world.selected);
  if (!part) return;
  ctx.save();
  ctx.globalAlpha = 0.75;
  ctx.strokeStyle = part.colour; ctx.fillStyle = part.colour;
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  if (['girder', 'plank', 'rope'].includes(part.id)) {
    ctx.beginPath(); ctx.moveTo(drag.x0, drag.y0); ctx.lineTo(drag.x, drag.y); ctx.stroke();
    ctx.beginPath(); ctx.arc(drag.x0, drag.y0, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(drag.x, drag.y, 5, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.beginPath(); ctx.arc(drag.x0, drag.y0, part.id === 'balloon' ? 24 : 19, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

export function render(ctx, world, drag) {
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  sky(ctx, world);
  ground(ctx);
  drawCrane(ctx, world.crane);
  drawBodies(ctx, world.engine);
  drawParticles(ctx, world);
  drawHud(ctx, world);
  drawToolbar(ctx, world);
  drawGhost(ctx, world, drag);
}
