// Canvas renderer: isometric-leaning top-down grid, animated flood, particles,
// floating combat text, unit portraits as glyph medallions, full HUD panels.
import { W, H, tileAt, flooded, tideAt } from './engine.js';
import { terrainById, CONTENT_COUNTS } from './content.js';

export const VIEW = { w: 1280, h: 720, boardX: 24, boardY: 84, tile: 62 };
export const tilePx = (x, y) => ({ px: VIEW.boardX + x * VIEW.tile, py: VIEW.boardY + y * VIEW.tile });

export function makeParticles() { return []; }
export function burst(particles, x, y, color, n = 16, text = null) {
  const { px, py } = tilePx(x, y);
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = 0.5 + Math.random() * 2.4;
    particles.push({ x: px + VIEW.tile/2, y: py + VIEW.tile/2, vx: Math.cos(a)*v, vy: Math.sin(a)*v - 1,
      life: 1, decay: 0.02 + Math.random()*0.03, color, size: 2 + Math.random()*3 });
  }
  if (text) particles.push({ text, x: px + VIEW.tile/2, y: py + 6, vx: 0, vy: -0.9,
    life: 1, decay: 0.016, color, size: 17 });
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r);
  ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath();
}
export function panel(ctx, x, y, w, h, title = null) {
  ctx.fillStyle = 'rgba(13,27,42,0.92)'; rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(127,184,216,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
  if (title) { ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left'; ctx.fillText(title, x + 14, y + 24); }
}
export function button(ctx, x, y, w, h, label, hot = false, disabled = false) {
  ctx.fillStyle = disabled ? '#33414f' : hot ? '#b7791f' : '#1d4258';
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = hot ? '#ffd98a' : '#7fb8d8'; ctx.lineWidth = hot ? 2 : 1; ctx.stroke();
  ctx.fillStyle = disabled ? '#8a97a3' : '#f4ecd8';
  ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w/2, y + h/2 + 1); ctx.textBaseline = 'alphabetic';
  return { x, y, w, h, label };
}

export function drawSea(ctx, t) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, '#0a2239'); g.addColorStop(0.6, '#0e3552'); g.addColorStop(1, '#082a3f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.strokeStyle = 'rgba(140,200,230,0.13)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    for (let x = 0; x <= VIEW.w; x += 16) {
      const y = 40 + i * 82 + Math.sin(x / 90 + t / 900 + i) * 7;
      x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

export function drawBoard(ctx, state, ui, t) {
  const { boardX, boardY, tile } = VIEW;
  // board frame
  ctx.fillStyle = 'rgba(6,18,30,0.85)';
  rr(ctx, boardX - 10, boardY - 10, W*tile + 20, H*tile + 20, 14); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = 2; ctx.stroke();
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const tl = tileAt(state, x, y), terr = terrainById[tl.terrain];
    const { px, py } = tilePx(x, y);
    const isFlood = flooded(tl, state.tide);
    const willFlood = flooded(tl, tideAt(state.round + 1)) && !isFlood;
    ctx.fillStyle = (x + y) % 2 ? terr.color : terr.dark;
    ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
    // elevation shading: higher = lighter rim
    if (tl.elev >= 2) { ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(px+1, py+1, tile-2, 7); }
    if (tl.elev === 0) { ctx.fillStyle = 'rgba(30,60,80,0.18)'; ctx.fillRect(px+1, py+tile-9, tile-2, 8); }
    ctx.fillStyle = 'rgba(20,30,40,0.55)';
    ctx.font = '17px serif'; ctx.textAlign = 'center';
    ctx.fillText(terr.glyph, px + tile/2, py + tile - 8);
    ctx.font = '10px sans-serif'; ctx.fillStyle = 'rgba(20,30,40,0.65)';
    ctx.fillText('▲'.repeat(tl.elev) || '▽', px + 11, py + 13);
    if (isFlood) {
      const wave = 0.45 + Math.sin(t / 420 + x * 0.9 + y) * 0.12;
      ctx.fillStyle = `rgba(24,110,170,${wave})`;
      ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
      ctx.strokeStyle = 'rgba(190,235,255,0.75)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= tile; i += 6) {
        const wy = py + 12 + Math.sin(i / 9 + t / 300 + x) * 2.5;
        i === 0 ? ctx.moveTo(px + i, wy) : ctx.lineTo(px + i, wy);
      }
      ctx.stroke();
    } else if (willFlood) {
      ctx.fillStyle = `rgba(40,140,200,${0.16 + Math.sin(t/260)*0.08})`;
      ctx.fillRect(px + 1, py + 1, tile - 2, tile - 2);
      ctx.fillStyle = '#0b3d5c'; ctx.font = 'bold 12px sans-serif';
      ctx.fillText('🌊 next', px + tile/2, py + 16);
    }
    if (ui.moveTiles?.has(x + ',' + y)) {
      ctx.fillStyle = 'rgba(60,220,255,0.42)'; ctx.fillRect(px+2, py+2, tile-4, tile-4);
      ctx.strokeStyle = '#aef3ff'; ctx.lineWidth = 2.5; ctx.strokeRect(px+3, py+3, tile-6, tile-6);
      ctx.beginPath(); ctx.arc(px + tile/2, py + tile/2, 5, 0, Math.PI*2);
      ctx.fillStyle = 'rgba(230,255,255,0.95)'; ctx.fill();
    }
    if (ui.attackTiles?.has(x + ',' + y)) {
      ctx.fillStyle = 'rgba(255,80,60,0.30)'; ctx.fillRect(px+2, py+2, tile-4, tile-4);
    }
    if (ui.cursor.x === x && ui.cursor.y === y) {
      ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3;
      ctx.strokeRect(px + 2, py + 2, tile - 4, tile - 4);
    }
  }
  // units
  for (const u of state.units) {
    if (u.hp <= 0) continue;
    const anim = ui.anim?.get(u.uid);
    const gx = anim ? anim.x : u.x, gy = anim ? anim.y : u.y;
    const { px, py } = tilePx(gx, gy);
    const cx = px + tile/2, cy = py + tile/2 - 3;
    const bob = Math.sin(t / 500 + u.uid) * 1.6;
    const done = u.side === 'player' && u.acted;
    ctx.beginPath(); ctx.ellipse(cx, py + tile - 9, 17, 5, 0, 0, Math.PI*2);
    ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy + bob, 21, 0, Math.PI*2);
    ctx.fillStyle = done ? '#5a6570' : u.color; ctx.fill();
    ctx.lineWidth = u.boss ? 4 : 2.5;
    ctx.strokeStyle = u.side === 'player' ? '#ffd98a' : (u.boss ? '#ff5a5a' : '#2b2b33');
    ctx.stroke();
    if (ui.selected === u) {
      ctx.beginPath(); ctx.arc(cx, cy + bob, 26 + Math.sin(t/180)*2, 0, Math.PI*2);
      ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 2.5; ctx.stroke();
    }
    ctx.fillStyle = '#fff8e7'; ctx.font = '19px serif'; ctx.textAlign = 'center';
    ctx.fillText(u.glyph, cx, cy + bob + 7);
    // hp bar
    const frac = Math.max(0, u.hp / u.maxHp);
    ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(px + 7, py + tile - 13, tile - 14, 6);
    ctx.fillStyle = frac > 0.5 ? '#5fd35f' : frac > 0.25 ? '#e8c33c' : '#e04a3a';
    ctx.fillRect(px + 8, py + tile - 12, (tile - 16) * frac, 4);
    if (u.shield > 0) { ctx.fillStyle = '#9adfff'; ctx.font = '11px sans-serif';
      ctx.fillText('🛡' + u.shield, px + tile - 13, py + 13); }
    const st = Object.keys(u.statuses).slice(0, 2).join(' ');
    if (st) { ctx.fillStyle = '#fff'; ctx.font = '9px sans-serif'; ctx.fillText(st, cx, py + 10); }
  }
  // particles
  for (const p of ui.particles) {
    if (p.text) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color; ctx.font = `bold ${p.size}px Georgia, serif`; ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineWidth = 3;
      ctx.strokeText(p.text, p.x, p.y); ctx.fillText(p.text, p.x, p.y);
      ctx.globalAlpha = 1;
    } else {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI*2); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

export function drawTopBar(ctx, state, save, mutedFlag) {
  ctx.fillStyle = 'rgba(8,22,36,0.94)'; ctx.fillRect(0, 0, VIEW.w, 62);
  ctx.strokeStyle = '#c9a45c'; ctx.beginPath(); ctx.moveTo(0, 62); ctx.lineTo(VIEW.w, 62); ctx.stroke();
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 24px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('⚓ TIDEBORNE COMMAND', 20, 30);
  ctx.fillStyle = '#bcd9ea'; ctx.font = '13px Georgia, serif';
  ctx.fillText(`Ch.${state.chapter.n} ${state.chapter.name} · Round ${state.round} · ${state.phase === 'player' ? 'Your move' : 'Enemy phase'}`, 20, 52);
  // Drowning Clock dial
  const cx = 640, cy = 31;
  ctx.beginPath(); ctx.arc(cx, cy, 25, 0, Math.PI*2);
  ctx.fillStyle = '#0e3552'; ctx.fill(); ctx.strokeStyle = '#7fb8d8'; ctx.lineWidth = 2; ctx.stroke();
  const levels = [-1, 0, 1, 2];
  levels.forEach((lv, i) => {
    const a = -Math.PI/2 + i * (Math.PI/2);
    ctx.fillStyle = state.tide === lv ? '#ffd98a' : '#5f87a0';
    ctx.beginPath(); ctx.arc(cx + Math.cos(a)*17, cy + Math.sin(a)*17, state.tide === lv ? 5 : 3, 0, Math.PI*2); ctx.fill();
  });
  ctx.fillStyle = '#eaf6ff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(state.tide < 0 ? 'DRY' : 'TIDE ' + state.tide, cx, cy + 4);
  ctx.fillStyle = '#bcd9ea'; ctx.font = '12px Georgia, serif';
  ctx.fillText('THE DROWNING CLOCK', cx, 58);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText(`🪙 ${state.gold + (save?.gold || 0)}   🏅 ${save?.medals.length || 0}/${CONTENT_COUNTS.medals}   ${mutedFlag ? '🔇 M' : '🔊 M'}`, VIEW.w - 20, 30);
  ctx.fillStyle = '#bcd9ea'; ctx.font = '12px Georgia, serif';
  const next = tideAt(state.round + 1);
  ctx.fillText(next > state.tide ? `🌊 Tide rises next round (floods elev ≤ ${next})`
    : next < state.tide ? 'Tide ebbs next round' : 'Tide holds next round', VIEW.w - 20, 52);
  ctx.textAlign = 'left';
}
