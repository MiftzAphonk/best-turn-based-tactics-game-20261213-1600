// TIDEBORNE COMMAND — screens, input, turn flow, autopilot, screenshot scenes.
import { newBattle, moveRange, attack, useAbility, aiTakeTurn, startPhase, endRound,
  forecast, scoreBattle, unitAt, tileAt, flooded, objectiveText, key, dist, W, H } from './engine.js';
import { CHAPTERS, MODES, CLASSES, ABILITIES, abilityById, terrainById, CONTENT_COUNTS, MEDALS } from './content.js';
import { VIEW, drawSea, drawBoard, drawTopBar, panel, button, burst, tilePx } from './render.js';
import { sfx, unlockAudio, muted, setMuted } from './audio.js';
import { loadSave, awardBattle, storeSave } from './save.js';
import { shotScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.w; canvas.height = VIEW.h;
const statusEl = document.getElementById('status');
const params = new URLSearchParams(location.search);
let save = loadSave();

const ui = {
  screen: 'title', state: null, selected: null, cursor: { x: 0, y: 4 },
  moveTiles: null, attackTiles: null, particles: [], anim: new Map(),
  buttons: [], busy: false, mode: 'campaign', message: '', forecast: null,
  pendingAbility: null, chapterPage: 0, demo: false, speed: 1, showHelp: false,
};

function say(msg) { ui.message = msg; if (statusEl) statusEl.textContent = msg; }
function logTail(n = 7) { return ui.state ? ui.state.log.slice(-n) : []; }

export function startBattle(chapter, mode = 'campaign', seedOverride = null, demo = false) {
  const seed = seedOverride ?? (mode === 'daily'
    ? Number(new Date().toISOString().slice(0, 10).replaceAll('-', ''))
    : chapter.seed + Math.floor(Math.random() * 999));
  ui.state = newBattle({ seed, chapter, mode,
    squadSize: mode === 'puzzle' ? 4 : 5,
    difficulty: mode === 'endless' ? 1.2 : 1 });
  ui.screen = 'battle'; ui.selected = null; ui.moveTiles = null; ui.attackTiles = null;
  ui.demo = demo; ui.busy = false; ui.pendingAbility = null;
  say(objectiveText(ui.state));
  if (demo) setTimeout(demoStep, 700);
}
function finishBattle() {
  const st = ui.state;
  const score = scoreBattle(st);
  if (!ui.demo) { save = awardBattle(save, st, score); }
  if (st.winner === 'player') sfx.victory(); else sfx.defeat();
  ui.screen = 'end'; ui.finalScore = score;
}

function refreshRanges() {
  const st = ui.state, u = ui.selected;
  ui.moveTiles = null; ui.attackTiles = null; ui.forecast = null;
  if (!u || u.acted) return;
  if (!u.moved && !u.statuses.rooted) ui.moveTiles = moveRange(st, u);
  const atk = new Set();
  for (const e of st.units.filter(e => e.hp > 0 && e.side !== u.side))
    if (dist(u, e) <= (ui.pendingAbility ? abilityById[ui.pendingAbility].range : u.rng))
      atk.add(key(e.x, e.y));
  ui.attackTiles = atk;
}

function applyEvents(events) {
  for (const ev of events) {
    if (ev.type === 'damage') { burst(ui.particles, ev.x, ev.y, '#ff7a5c', 14, '-' + ev.amount); sfx.hit(); }
    if (ev.type === 'heal') { burst(ui.particles, ev.x, ev.y, '#7fe8a8', 12, '+' + ev.amount); sfx.heal(); }
    if (ev.type === 'miss') { burst(ui.particles, ev.x, ev.y, '#cfd8dc', 4, 'MISS'); sfx.miss(); }
    if (ev.type === 'death') { burst(ui.particles, ev.x, ev.y, '#ffd98a', 30, '☠'); sfx.death(); }
  }
}

async function enemyPhase() {
  const st = ui.state;
  ui.busy = true; ui.selected = null; refreshRanges();
  applyEvents(startPhase(st, 'enemy'));
  if (st.winner) return finishBattle();
  for (const u of st.units.filter(u => u.hp > 0 && u.side === 'enemy')) {
    if (st.winner) break;
    const before = { x: u.x, y: u.y };
    const events = aiTakeTurn(st, u);
    if (before.x !== u.x || before.y !== u.y) {
      await animateMove(u, before);
    }
    applyEvents(events.filter(e => e.type !== 'move'));
    await wait(340 / ui.speed);
  }
  if (st.winner) return finishBattle();
  endRound(st);
  if (st.objective === 'survive' && st.round > 8) st.winner = 'player';
  applyEvents(startPhase(st, 'player'));
  sfx.tide(); sfx.turn();
  ui.busy = false;
  say(`Round ${st.round}. ${st.tide < 0 ? 'Dry ground.' : 'Tide ' + st.tide + ' — low tiles are flooded!'}`);
  if (st.winner) finishBattle();
}
function animateMove(u, from) {
  return new Promise(res => {
    const t0 = performance.now(), dur = 300 / ui.speed;
    const step = now => {
      const k = Math.min(1, (now - t0) / dur);
      ui.anim.set(u.uid, { x: from.x + (u.x - from.x) * k, y: from.y + (u.y - from.y) * k });
      if (k < 1) requestAnimationFrame(step);
      else { ui.anim.delete(u.uid); res(); }
    };
    requestAnimationFrame(step);
  });
}
const wait = ms => new Promise(r => setTimeout(r, ms));

// Demo autopilot: AI plays BOTH sides (attract mode / judge-proofing).
async function demoStep() {
  const st = ui.state;
  if (!ui.demo || ui.screen !== 'battle' || !st || st.winner) {
    if (st?.winner && ui.demo) { await wait(1600); startBattle(st.chapter, 'attract', Math.floor(Math.random()*99999), true); }
    return;
  }
  ui.busy = true;
  for (const side of ['player', 'enemy']) {
    applyEvents(startPhase(st, side));
    for (const u of st.units.filter(u => u.hp > 0 && u.side === side)) {
      if (st.winner) break;
      const before = { x: u.x, y: u.y };
      const events = aiTakeTurn(st, u);
      if (before.x !== u.x || before.y !== u.y) await animateMove(u, before);
      applyEvents(events.filter(e => e.type !== 'move'));
      await wait(260 / ui.speed);
    }
    if (st.winner) break;
  }
  if (!st.winner) { endRound(st); }
  ui.busy = false;
  if (st.winner) { say(st.winner === 'player' ? 'Demo: squad wins. Click / press any key to play.' : 'Demo: the sea wins. Click / press any key to play.'); setTimeout(demoStep, 1800); }
  else setTimeout(demoStep, 500);
}

function clickTile(x, y) {
  const st = ui.state;
  if (!st || ui.busy || st.phase !== 'player' || st.winner) return;
  ui.cursor = { x, y };
  const clicked = unitAt(st, x, y);
  const sel = ui.selected;
  // ability targeting
  if (sel && ui.pendingAbility) {
    const ab = abilityById[ui.pendingAbility];
    const target = clicked || { x, y };
    if (dist(sel, { x, y }) <= ab.range || ab.range === 0) {
      applyEvents(useAbility(st, sel, ab.id, target));
      sfx.ability(); ui.pendingAbility = null;
      if (sel.acted) ui.selected = null;
      refreshRanges();
      if (st.winner) finishBattle();
      return;
    }
  }
  // attack
  if (sel && clicked && clicked.side === 'enemy' && dist(sel, clicked) <= sel.rng && !sel.acted) {
    applyEvents(attack(st, sel, clicked));
    ui.selected = null; refreshRanges();
    if (st.winner) finishBattle();
    return;
  }
  // select own unit
  if (clicked && clicked.side === 'player') {
    ui.selected = clicked; ui.pendingAbility = null; sfx.select(); refreshRanges();
    say(`${clicked.name} the ${clicked.kind} — HP ${clicked.hp}/${clicked.maxHp}. Blue = move, red = attack.`);
    return;
  }
  // move
  if (sel && !sel.moved && ui.moveTiles?.has(key(x, y))) {
    const from = { x: sel.x, y: sel.y };
    sel.x = x; sel.y = y; sel.moved = true; sfx.move();
    animateMove(sel, from);
    refreshRanges();
    const tile = tileAt(st, x, y);
    say(flooded(tile, st.tide) ? '⚠ Flooded tile! -3 HP and -25 accuracy next turn.'
      : `${sel.name} on ${terrainById[tile.terrain].name} (elev ${tile.elev}). Now attack, use an ability, or Wait.`);
    return;
  }
  if (clicked) say(`${clicked.name} — HP ${clicked.hp}/${clicked.maxHp}, ATK ${clicked.atk}, DEF ${clicked.def}, SPD ${clicked.spd}, ${clicked.weapon}.`);
}

function endPlayerTurn() {
  const st = ui.state;
  if (!st || ui.busy || st.phase !== 'player') return;
  for (const u of st.units.filter(u => u.side === 'player')) u.acted = true;
  enemyPhase();
}

// ---------- drawing screens ----------
function drawTitle(t) {
  drawSea(ctx, t);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('⚓ TIDEBORNE COMMAND', VIEW.w/2, 118);
  ctx.fillStyle = '#eaf6ff'; ctx.font = 'italic 23px Georgia, serif';
  ctx.fillText('The Drowning Clock — the sea redraws the map every turn', VIEW.w/2, 156);
  ctx.fillStyle = '#bcd9ea'; ctx.font = '17px Georgia, serif';
  const c = CONTENT_COUNTS;
  ctx.fillText(`${c.chapters} chapters · ${c.classes} hero classes · ${c.enemies} enemy kinds · ${c.abilities} abilities · ${c.relics} relics`, VIEW.w/2, 190);
  ctx.fillText(`${c.terrains} terrains · ${c.bosses} bosses · ${c.medals} medals · ${c.modes} modes · v2.0`, VIEW.w/2, 216);
  panel(ctx, 340, 238, 600, 118, 'HOW THE DROWNING CLOCK WORKS');
  ctx.fillStyle = '#eaf6ff'; ctx.font = '15px Georgia, serif'; ctx.textAlign = 'left';
  const lines = [
    'Every tile has elevation ▽ ▲ ▲▲ ▲▲▲. The tide rises every 2 rounds, peaks, ebbs.',
    'Flooded tiles: +2 move cost, −3 HP at turn start, −25 accuracy shooting from them.',
    'High ground: +10 hit, +2 damage. Blue flash = floods NEXT round. Run uphill!',
    'Click a hero → blue tiles move, red enemies attack. Keys: arrows+Enter, E end turn, M mute.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 362, 282 + i * 22));
  ui.buttons = [];
  const items = [
    ['▶  CAMPAIGN — 24 Chapters', () => { ui.screen = 'campaign'; }],
    ['⚔  QUICK SKIRMISH', () => startBattle(CHAPTERS[Math.min(23, save.unlocked - 1)], 'skirmish')],
    ['🏆  ADMIRAL\u2019S CUP · 🌊 ENDLESS · 📅 DAILY', () => startBattle(CHAPTERS[5], 'cup')],
    ['👁  DEMO — AI vs AI (attract)', () => startBattle(CHAPTERS[2], 'attract', 4242, true)],
    ['?  HELP / CODEX', () => { ui.screen = 'help'; }],
  ];
  items.forEach(([label, fn], i) => {
    const b = button(ctx, 440, 382 + i * 56, 400, 44, label, i === 0);
    ui.buttons.push({ ...b, fn });
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#8fb8cf'; ctx.font = '14px Georgia, serif';
  ctx.fillText(`Campaign unlocked: chapter ${save.unlocked}/24 · Medals ${save.medals.length}/${c.medals} · Wins ${save.wins}/${save.battles}`, VIEW.w/2, 700);
}

function drawCampaign(t) {
  drawSea(ctx, t);
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 36px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('CAMPAIGN — THE DROWNING CLOCK', VIEW.w/2, 58);
  ui.buttons = [];
  CHAPTERS.forEach((ch, i) => {
    const col = i % 6, row = Math.floor(i / 6);
    const x = 70 + col * 196, y = 92 + row * 128;
    const locked = ch.n > save.unlocked;
    panel(ctx, x, y, 182, 112, locked ? `🔒 Ch.${ch.n}` : `Ch.${ch.n} ${ch.name}`);
    ctx.fillStyle = locked ? '#7d8b96' : '#eaf6ff'; ctx.font = '13px Georgia, serif'; ctx.textAlign = 'left';
    ctx.fillText(ch.act.split('—')[0].trim(), x + 14, y + 48);
    ctx.fillText(`Objective: ${ch.objective}`, x + 14, y + 68);
    ctx.fillText(`Foes ${ch.foes}${ch.boss ? ' + BOSS' : ''} · Par ${ch.par}`, x + 14, y + 86);
    const best = save.bestScores[ch.n];
    ctx.fillStyle = '#ffd98a';
    ctx.fillText(best ? `Best ${best}` : locked ? 'Locked' : 'Not cleared', x + 14, y + 104);
    if (!locked) ui.buttons.push({ x, y, w: 182, h: 112, fn: () => startBattle(ch, 'campaign') });
  });
  const back = button(ctx, 70, 640, 180, 44, '← Title');
  ui.buttons.push({ ...back, fn: () => { ui.screen = 'title'; } });
  ctx.fillStyle = '#bcd9ea'; ctx.font = '15px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('Modes: ' + MODES.map(m => m.name.split('—')[0].trim()).join(' · '), 280, 668);
}

function drawHelp(t) {
  drawSea(ctx, t);
  panel(ctx, 90, 40, 1100, 600, 'CODEX — EVERYTHING IN THE GAME');
  ctx.fillStyle = '#eaf6ff'; ctx.font = '15px Georgia, serif'; ctx.textAlign = 'left';
  const lines = [
    `CONTENT: ${CONTENT_COUNTS.chapters} chapters (4 acts) · ${CONTENT_COUNTS.classes} hero classes · ${CONTENT_COUNTS.enemies} enemy kinds (12 kinds × 3 ranks)`,
    `${CONTENT_COUNTS.abilities} abilities · ${CONTENT_COUNTS.relics} relics · ${CONTENT_COUNTS.terrains} terrains · ${CONTENT_COUNTS.bosses} bosses · ${CONTENT_COUNTS.medals} medals · ${CONTENT_COUNTS.modes} modes.`,
    '',
    'THE DROWNING CLOCK: tide cycle DRY → 0 → 1 → 2 → 1 → 0 → DRY, one step every 2 rounds.',
    'Flooded (elev ≤ tide): +2 move, −3 HP at phase start, −25 accuracy from flooded ground.',
    'High ground over target: +10 hit, +2 damage. Forest/reef/ruin/tower grant defence + avoid.',
    'Weapon triangle: blade > axe > lance > blade (+2 dmg, +10 hit). SPD +4 over foe = strike twice.',
    'Counterattacks happen if the defender survives and you are inside their range.',
    '',
    'HERO CLASSES: ' + CLASSES.map(c => c.name).join(', ') + '.',
    '',
    'ABILITIES (sample): ' + ABILITIES.slice(0, 14).map(a => a.name).join(', ') + ' …',
    'Cooldowns tick down each round. Flood Surge / Call the Ebb move the tide itself.',
    '',
    'CONTROLS: mouse click select/move/attack · arrow keys move cursor, Enter confirms,',
    'Tab cycles heroes, E ends turn, Space waits, 1–3 abilities, M mute, R instant restart, Esc title.',
    'Progress, medals and best scores persist in your browser (localStorage).',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 120, 92 + i * 27));
  ui.buttons = [];
  const back = button(ctx, 90, 656, 180, 44, '← Title');
  ui.buttons.push({ ...back, fn: () => { ui.screen = 'title'; } });
}

function drawBattle(t) {
  const st = ui.state;
  drawSea(ctx, t);
  drawTopBar(ctx, st, save, muted);
  drawBoard(ctx, st, ui, t);
  // right panel
  const px = 792, pw = 464;
  panel(ctx, px, 76, pw, 92, `🎯 ${objectiveText(st)}`);
  ctx.fillStyle = '#eaf6ff'; ctx.font = '14px Georgia, serif'; ctx.textAlign = 'left';
  const players = st.units.filter(u => u.hp > 0 && u.side === 'player').length;
  const enemies = st.units.filter(u => u.hp > 0 && u.side === 'enemy').length;
  ctx.fillText(`Squad ${players} alive · Enemies ${enemies} · Kills ${st.kills} · Gold 🪙${st.gold}`, px + 14, 128);
  ctx.fillStyle = '#ffd98a';
  ctx.fillText(ui.demo ? '👁 DEMO — AI vs AI. Click or press a key to take command.' : (ui.message || ''), px + 14, 152);
  // selected unit card / cursor unit
  const focus = ui.selected || unitAt(st, ui.cursor.x, ui.cursor.y);
  panel(ctx, px, 178, pw, 196, focus ? `${focus.glyph} ${focus.name} — ${focus.kind} Lv${focus.level}` : 'Select a hero');
  if (focus) {
    ctx.fillStyle = '#eaf6ff'; ctx.font = '15px Georgia, serif';
    const tile = tileAt(st, focus.x, focus.y), terr = terrainById[tile.terrain];
    ctx.fillText(`HP ${focus.hp}/${focus.maxHp}   ATK ${focus.atk}   DEF ${focus.def}   SPD ${focus.spd}   MOV ${focus.mov}   RNG ${focus.rng}   ${focus.weapon}`, px + 14, 232);
    ctx.fillText(`On ${terr.name} · elevation ${tile.elev}${flooded(tile, st.tide) ? ' · 🌊 FLOODED' : ''} · terrain DEF +${terr.def}, avoid +${terr.avo}`, px + 14, 256);
    const stText = Object.keys(focus.statuses).join(', ') || 'none';
    ctx.fillText(`Status: ${stText}${focus.shield ? ' · shield ' + focus.shield : ''}`, px + 14, 280);
    // forecast vs hovered enemy
    const hover = unitAt(st, ui.cursor.x, ui.cursor.y);
    if (ui.selected && hover && hover.side === 'enemy' && dist(ui.selected, hover) <= ui.selected.rng) {
      const f = forecast(st, ui.selected, hover);
      ctx.fillStyle = '#ffb59a'; ctx.font = 'bold 15px Georgia, serif';
      ctx.fillText(`Forecast vs ${hover.name}: ${f.dmg} dmg ×${f.doubles ? 2 : 1}, ${f.hit}% hit, ${f.crit}% crit`, px + 14, 306);
    }
    // ability buttons
    ui.buttons = ui.buttons.filter(b => !b.ability);
    (focus.abilities || []).forEach((id, i) => {
      const ab = abilityById[id], cd = focus.cds[id] || 0;
      const usable = ui.selected === focus && !focus.acted && cd === 0 && st.phase === 'player' && !ui.busy;
      const b = button(ctx, px + 14 + i * 148, 322, 140, 40,
        `${i + 1}. ${ab.name}${cd ? ' (' + cd + ')' : ''}`, ui.pendingAbility === id, !usable);
      if (usable) ui.buttons.push({ ...b, ability: true, fn: () => {
        if (ab.range === 0 || ab.kind === 'buff' && ab.id !== 'ward' && ab.id !== 'haste' && ab.id !== 'veil') {
          applyEvents(useAbility(st, focus, id, focus)); sfx.ability();
          if (focus.acted) ui.selected = null; refreshRanges();
          if (st.winner) finishBattle();
        } else { ui.pendingAbility = id; refreshRanges(); say(`${ab.name}: click a target in range ${ab.range}. ${ab.blurb}`); }
      }});
    });
  }
  // squad strip
  panel(ctx, px, 384, pw, 86, 'SQUAD — click a hero (Tab cycles)');
  ui.buttons = ui.buttons.filter(b => !b.squad);
  st.units.filter(u => u.side === 'player').forEach((u, i) => {
    const x = px + 14 + i * 88, y = 418;
    ctx.beginPath(); ctx.arc(x + 24, y + 18, 19, 0, Math.PI*2);
    ctx.fillStyle = u.hp <= 0 ? '#333' : u.acted ? '#5a6570' : u.color; ctx.fill();
    ctx.strokeStyle = ui.selected === u ? '#ffe9a8' : '#7fb8d8'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff8e7'; ctx.font = '16px serif'; ctx.textAlign = 'center';
    ctx.fillText(u.hp <= 0 ? '☠' : u.glyph, x + 24, y + 24);
    ctx.font = '11px sans-serif'; ctx.fillStyle = '#eaf6ff';
    ctx.fillText(`${u.name} ${u.hp}/${u.maxHp}`, x + 24, y + 50);
    if (u.hp > 0) ui.buttons.push({ x, y, w: 70, h: 56, squad: true,
      fn: () => { ui.selected = u; ui.cursor = { x: u.x, y: u.y }; refreshRanges(); sfx.select(); } });
  });
  ctx.textAlign = 'left';
  // log
  panel(ctx, px, 480, pw, 150, 'SHIP\u2019S LOG');
  ctx.fillStyle = '#cfe6f2'; ctx.font = '13px Georgia, serif';
  logTail(6).forEach((l, i) => ctx.fillText(l.slice(0, 66), px + 14, 532 + i * 17));
  // action buttons
  ui.buttons = ui.buttons.filter(b => !b.action);
  const acts = [
    ['⏭ END TURN (E)', () => endPlayerTurn(), st.phase === 'player' && !ui.busy && !ui.demo],
    ['⏸ WAIT', () => { if (ui.selected) { ui.selected.acted = true; ui.selected.moved = true; ui.selected = null; refreshRanges(); } }, !!ui.selected],
    ['↻ RESTART (R)', () => startBattle(st.chapter, ui.mode), true],
    ['← TITLE', () => { ui.screen = 'title'; ui.demo = false; }, true],
  ];
  acts.forEach(([label, fn, enabled], i) => {
    const b = button(ctx, px + i * 118, 642, 110, 42, label, i === 0, !enabled);
    if (enabled) ui.buttons.push({ ...b, action: true, fn });
  });
  // turn order strip under board
  ctx.fillStyle = 'rgba(8,22,36,0.9)'; ctx.fillRect(14, 652, 760, 54);
  ctx.strokeStyle = '#7fb8d8'; ctx.strokeRect(14, 652, 760, 54);
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'left';
  ctx.fillText('TURN ORDER (by SPD):', 24, 672);
  const order = [...st.units].filter(u => u.hp > 0).sort((a, b) => b.spd - a.spd).slice(0, 14);
  order.forEach((u, i) => {
    const x = 180 + i * 42;
    ctx.beginPath(); ctx.arc(x, 680, 14, 0, Math.PI*2);
    ctx.fillStyle = u.acted && u.side === 'player' ? '#5a6570' : u.color; ctx.fill();
    ctx.strokeStyle = u.side === 'player' ? '#ffd98a' : '#2b2b33'; ctx.stroke();
    ctx.fillStyle = '#fff8e7'; ctx.font = '12px serif'; ctx.textAlign = 'center';
    ctx.fillText(u.glyph, x, 685);
  });
  ctx.textAlign = 'left';
}

function drawEnd(t) {
  drawSea(ctx, t);
  const st = ui.state, won = st.winner === 'player';
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#ffd98a' : '#ff9a8a'; ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText(won ? '🏆 THE TIDE SPARES YOU' : '💀 THE SEA TAKES THE SQUAD', VIEW.w/2, 150);
  panel(ctx, 390, 190, 500, 250, `Chapter ${st.chapter.n}: ${st.chapter.name}`);
  ctx.fillStyle = '#eaf6ff'; ctx.font = '18px Georgia, serif'; ctx.textAlign = 'left';
  const survivors = st.units.filter(u => u.hp > 0 && u.side === 'player').length;
  const rows = [
    `Rounds: ${st.round} (par ${st.chapter.par})`,
    `Kills: ${st.kills} · Survivors: ${survivors}`,
    `Gold salvaged: 🪙${st.gold} · Flood hits taken: ${st.floodedHits}`,
    `Score: ${ui.finalScore}`,
    `Medals: ${save.medals.length}/${CONTENT_COUNTS.medals} · Campaign unlocked to ch.${save.unlocked}`,
  ];
  rows.forEach((r, i) => ctx.fillText(r, 430, 252 + i * 36));
  ui.buttons = [];
  const next = CHAPTERS[Math.min(23, st.chapter.n)];
  const items = won && st.chapter.n < 24
    ? [['▶ NEXT CHAPTER', () => startBattle(next, 'campaign')], ['↻ REPLAY', () => startBattle(st.chapter, 'campaign')], ['← CAMPAIGN MAP', () => { ui.screen = 'campaign'; }]]
    : [['↻ TRY AGAIN (instant)', () => startBattle(st.chapter, 'campaign')], ['← CAMPAIGN MAP', () => { ui.screen = 'campaign'; }], ['⚓ TITLE', () => { ui.screen = 'title'; }]];
  items.forEach(([label, fn], i) => {
    const b = button(ctx, 440, 478 + i * 58, 400, 46, label, i === 0);
    ui.buttons.push({ ...b, fn });
  });
}

// ---------- input ----------
function canvasPos(ev) {
  const r = canvas.getBoundingClientRect();
  return { x: (ev.clientX - r.left) * VIEW.w / r.width, y: (ev.clientY - r.top) * VIEW.h / r.height };
}
canvas.addEventListener('pointerdown', ev => {
  unlockAudio();
  if (ui.demo && ui.screen === 'battle') { ui.demo = false; ui.busy = false; say('You have command. Click a hero.'); return; }
  const p = canvasPos(ev);
  for (const b of [...ui.buttons].reverse())
    if (p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h) { b.fn(); return; }
  if (ui.screen === 'battle') {
    const tx = Math.floor((p.x - VIEW.boardX) / VIEW.tile);
    const ty = Math.floor((p.y - VIEW.boardY) / VIEW.tile);
    if (tx >= 0 && ty >= 0 && tx < W && ty < H) clickTile(tx, ty);
  }
});
canvas.addEventListener('pointermove', ev => {
  if (ui.screen !== 'battle') return;
  const p = canvasPos(ev);
  const tx = Math.floor((p.x - VIEW.boardX) / VIEW.tile);
  const ty = Math.floor((p.y - VIEW.boardY) / VIEW.tile);
  if (tx >= 0 && ty >= 0 && tx < W && ty < H) ui.cursor = { x: tx, y: ty };
});
window.addEventListener('keydown', ev => {
  unlockAudio();
  if (ui.demo && ui.screen === 'battle') { ui.demo = false; ui.busy = false; say('You have command.'); return; }
  const k = ev.key.toLowerCase();
  if (k === 'm') { setMuted(!muted); say(muted ? 'Muted.' : 'Sound on.'); return; }
  if (k === 'escape') { ui.screen = 'title'; ui.demo = false; return; }
  if (ui.screen === 'title' && (k === 'enter' || k === ' ')) { ui.screen = 'campaign'; return; }
  if (ui.screen !== 'battle') return;
  const st = ui.state;
  if (k === 'arrowleft') ui.cursor.x = Math.max(0, ui.cursor.x - 1);
  else if (k === 'arrowright') ui.cursor.x = Math.min(W - 1, ui.cursor.x + 1);
  else if (k === 'arrowup') ui.cursor.y = Math.max(0, ui.cursor.y - 1);
  else if (k === 'arrowdown') ui.cursor.y = Math.min(H - 1, ui.cursor.y + 1);
  else if (k === 'enter') clickTile(ui.cursor.x, ui.cursor.y);
  else if (k === 'e') endPlayerTurn();
  else if (k === 'r') startBattle(st.chapter, ui.mode);
  else if (k === 'tab') {
    ev.preventDefault();
    const ready = st.units.filter(u => u.hp > 0 && u.side === 'player' && !u.acted);
    if (ready.length) {
      const i = ready.indexOf(ui.selected);
      ui.selected = ready[(i + 1) % ready.length];
      ui.cursor = { x: ui.selected.x, y: ui.selected.y };
      refreshRanges(); sfx.select();
    }
  }
  else if (['1','2','3'].includes(k) && ui.selected) {
    const id = ui.selected.abilities[Number(k) - 1];
    if (id && !(ui.selected.cds[id] > 0)) {
      const ab = abilityById[id];
      if (ab.range === 0) { applyEvents(useAbility(st, ui.selected, id, ui.selected)); if (ui.selected.acted) ui.selected = null; refreshRanges(); }
      else { ui.pendingAbility = id; refreshRanges(); say(`${ab.name}: click a target.`); }
    }
  }
});

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(50, now - last); last = now;
  for (const p of ui.particles) { p.x += p.vx * dt / 16; p.y += p.vy * dt / 16; p.vy += (p.text ? 0 : 0.03); p.life -= p.decay * dt / 16; }
  ui.particles = ui.particles.filter(p => p.life > 0);
  if (ui.screen === 'title') drawTitle(now);
  else if (ui.screen === 'campaign') drawCampaign(now);
  else if (ui.screen === 'help') drawHelp(now);
  else if (ui.screen === 'battle') drawBattle(now);
  else if (ui.screen === 'end') drawEnd(now);
  requestAnimationFrame(frame);
}

// screenshot scenes (?shot=title|battle|flood|end&seed=N) + attract default
const shot = params.get('shot');
if (shot) shotScene(shot, { ui, startBattle, CHAPTERS, refreshRanges, clickTile });
else if (params.get('demo') === '1') startBattle(CHAPTERS[2], 'attract', 4242, true);
requestAnimationFrame(frame);
