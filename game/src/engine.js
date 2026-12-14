// Pure tactics engine — no DOM. Node-testable: AI-vs-AI simulation runs headless.
// THE DROWNING CLOCK: every tile has elevation 0..3. The tide level rises one step
// every two rounds, peaks, then ebbs. Tiles at or below the tide are FLOODED:
// they cost +2 move, deal 3 damage at turn start, halve accuracy from them, and
// double Drowning Grip. High ground (+1 elevation over target) grants +10 hit, +2 damage.
import { TERRAINS, terrainById, CLASSES, ENEMIES, CHAPTERS, HERO_NAMES, WEAPON_TRIANGLE, abilityById } from './content.js';

export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export const W = 12, H = 9;
export const key = (x, y) => x + ',' + y;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function tideAt(round) {
  // -1 dry, 0 shoals flood, 1 plains flood, 2 most of map, then ebbs back
  const cycle = [ -1, -1, 0, 0, 1, 1, 2, 2, 1, 1, 0, 0 ];
  return cycle[(round - 1) % cycle.length];
}
export const flooded = (tile, tide) => tile.elev <= tide;

export function makeMap(seed, chapterN = 1) {
  const r = rng(seed);
  const tiles = [];
  const bag = ['plain','plain','plain','plain','dune','forest','forest','reef','ruin','marsh','shoal','shoal','dock','cliff','vent','shrine','tower'];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    // elevation ridge in the middle, low coasts at both edges
    const coast = Math.min(x, W - 1 - x);
    let id = bag[Math.floor(r() * bag.length)];
    if (coast === 0 && r() < 0.7) id = r() < 0.5 ? 'shoal' : 'marsh';
    if (coast >= 4 && r() < 0.35) id = r() < 0.5 ? 'cliff' : 'dune';
    const t = terrainById[id];
    tiles.push({ x, y, terrain: id, elev: t.elev });
  }
  // guaranteed shrine + tower landmarks
  tiles[4 * W + 5] = { x:5, y:4, terrain:'shrine', elev:2 };
  tiles[2 * W + 8] = { x:8, y:2, terrain:'tower', elev:3 };
  tiles[6 * W + 3] = { x:3, y:6, terrain:'tower', elev:3 };
  return tiles;
}
export const tileAt = (state, x, y) => state.tiles[y * W + x];

let uid = 1;
export function makeUnit(spec, side, x, y, level = 1, name = null) {
  const grow = level - 1;
  return {
    uid: uid++, side, x, y, name: name || spec.name, kind: spec.name,
    weapon: spec.weapon, glyph: spec.glyph, color: spec.color,
    maxHp: spec.hp + grow * 2, hp: spec.hp + grow * 2,
    atk: spec.atk + Math.floor(grow * 0.7), def: spec.def + Math.floor(grow * 0.4),
    spd: spec.spd, mov: spec.mov, rng: spec.rng, level,
    abilities: spec.abilities || [], cds: {}, statuses: {},
    moved: false, acted: false, shield: 0, boss: !!spec.boss, relic: null,
  };
}

export function newBattle({ seed = 1, chapter = null, squadSize = 5, difficulty = 1, mode = 'campaign' } = {}) {
  const ch = chapter || CHAPTERS[0];
  const r = rng(seed * 7919 + 13);
  const state = {
    seed, mode, chapter: ch, tiles: makeMap(seed, ch.n), units: [],
    round: 1, phase: 'player', tide: tideAt(1), log: [], winner: null,
    objective: ch.objective, gold: 0, kills: 0, floodedHits: 0, startedAt: Date.now(),
  };
  const heroOrder = [...CLASSES].sort(() => r() - 0.5).slice(0, squadSize);
  heroOrder.forEach((cls, i) => {
    const u = makeUnit(cls, 'player', 0, 1 + i, ch.level + 1, HERO_NAMES[CLASSES.indexOf(cls)]);
    state.units.push(u);
  });
  const foeCount = Math.round((ch.foes || 6) * difficulty);
  for (let i = 0; i < foeCount; i++) {
    const tier = Math.min(2, Math.floor((ch.level - 1) / 4) + (r() < 0.25 ? 1 : 0));
    const pool = ENEMIES.slice(tier * 12, tier * 12 + 12);
    const spec = pool[Math.floor(r() * pool.length)];
    let x, y, tries = 0;
    do { x = W - 1 - Math.floor(r() * 3); y = Math.floor(r() * H); tries++; }
    while (state.units.some(u => u.x === x && u.y === y) && tries < 40);
    state.units.push(makeUnit(spec, 'enemy', x, y, Math.max(1, ch.level - 1)));
  }
  if (ch.boss) {
    const b = makeUnit({ ...ch.boss, boss: true }, 'enemy', W - 1, 4, ch.level, ch.boss.name);
    state.units = state.units.filter(u => !(u.x === b.x && u.y === b.y));
    state.units.push(b);
  }
  state.log.push(`Chapter ${ch.n}: ${ch.name} — ${objectiveText(state)}`);
  state.log.push('The Drowning Clock starts dry. Shoals flood on round 3.');
  return state;
}
export function objectiveText(state) {
  return { rout:'Rout every enemy.', seize:'Seize the Tide Shrine (centre) and hold it a full round.',
    survive:'Survive 8 rounds.', boss:'Defeat the boss.' }[state.objective] || 'Rout every enemy.';
}

export const alive = u => u.hp > 0;
export const unitAt = (state, x, y) => state.units.find(u => alive(u) && u.x === x && u.y === y);

// BFS movement range honouring terrain cost, flooding and blocking units
export function moveRange(state, unit) {
  const tide = state.tide;
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  const mov = unit.mov + (unit.statuses.frozen ? -2 : 0) + (unit.statuses.haste ? 2 : 0);
  while (queue.length) {
    const cur = queue.shift();
    for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const x = cur.x + dx, y = cur.y + dy;
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const occ = unitAt(state, x, y);
      if (occ && occ.side !== unit.side) continue;
      const tile = tileAt(state, x, y);
      let cost = terrainById[tile.terrain].move + (flooded(tile, tide) ? 2 : 0);
      if (unit.relic === 'iron-boot') cost = Math.min(cost, 1);
      const total = cur.cost + cost;
      if (total > mov) continue;
      const k = key(x, y);
      if (best.has(k) && best.get(k) <= total) continue;
      best.set(k, total); queue.push({ x, y, cost: total });
    }
  }
  // cannot stop on an occupied tile
  for (const u of state.units) if (alive(u) && u !== unit) best.delete(key(u.x, u.y));
  return best;
}

export function forecast(state, att, def) {
  const at = tileAt(state, att.x, att.y), dt = tileAt(state, def.x, def.y);
  const terr = terrainById[dt.terrain];
  let hit = 85 + (att.spd - def.spd) * 2 - terr.avo;
  if (at.elev > dt.elev) hit += 10;
  if (flooded(at, state.tide)) hit -= 25;
  if (att.statuses.blind) hit = Math.floor(hit / 2);
  if (att.statuses.beacon) hit += 15;
  if (def.statuses.mist) hit -= 20;
  let dmg = att.atk - Math.floor((def.def + terr.def) / 1);
  if (WEAPON_TRIANGLE[att.weapon] === def.weapon) { dmg += 2; hit += 10; }
  if (WEAPON_TRIANGLE[def.weapon] === att.weapon) { dmg -= 2; hit -= 10; }
  if (at.elev > dt.elev) dmg += 2;
  if (att.statuses.rally) dmg += 2;
  if (def.statuses.marked) dmg += 3;
  dmg = Math.max(1, dmg);
  const crit = Math.min(60, Math.max(0, (att.spd - def.spd) * 2 + (att.statuses.focus ? 100 : 5)));
  const doubles = att.spd >= def.spd + 4;
  return { hit: Math.max(5, Math.min(100, hit)), dmg, crit: Math.min(100, crit), doubles };
}

function dealDamage(state, target, amount, source, events) {
  let left = amount;
  if (target.shield > 0) { const absorbed = Math.min(target.shield, left); target.shield -= absorbed; left -= absorbed; }
  target.hp -= left;
  events.push({ type:'damage', uid: target.uid, amount: left, x: target.x, y: target.y });
  if (target.hp <= 0) {
    target.hp = 0;
    events.push({ type:'death', uid: target.uid, x: target.x, y: target.y });
    state.log.push(`${target.name} is taken by the tide.`);
    if (target.side === 'enemy') { state.kills++; state.gold += target.boss ? 200 : 25; }
  }
  return left;
}

export function attack(state, att, def, rand = Math.random) {
  const events = [];
  const strikes = forecast(state, att, def).doubles ? 2 : 1;
  for (let i = 0; i < strikes && alive(def) && alive(att); i++) {
    const f = forecast(state, att, def);
    if (rand() * 100 < f.hit) {
      const crit = rand() * 100 < f.crit;
      const dealt = dealDamage(state, def, crit ? f.dmg * 3 : f.dmg, att, events);
      state.log.push(`${att.name} hits ${def.name} for ${dealt}${crit ? ' — CRITICAL!' : ''}`);
      if (def.statuses.thorns && alive(att)) dealDamage(state, att, 3, def, events);
    } else {
      events.push({ type:'miss', uid: def.uid, x: def.x, y: def.y });
      state.log.push(`${att.name} misses ${def.name}.`);
    }
  }
  // counterattack if defender survives and attacker is in defender range
  if (alive(def) && alive(att) && dist(att, def) <= def.rng) {
    const f = forecast(state, def, att);
    if (rand() * 100 < f.hit) {
      const dealt = dealDamage(state, att, f.dmg, def, events);
      state.log.push(`${def.name} counters ${att.name} for ${dealt}.`);
    } else state.log.push(`${def.name}\u2019s counter misses.`);
  }
  att.acted = true; att.moved = true;
  delete att.statuses.focus;
  checkEnd(state);
  return events;
}

export function useAbility(state, unit, abilityId, target, rand = Math.random) {
  const ab = abilityById[abilityId];
  const events = [];
  if (!ab || (unit.cds[abilityId] || 0) > 0) return events;
  unit.cds[abilityId] = ab.cd;
  const foesNear = (x, y, r) => state.units.filter(u => alive(u) && u.side !== unit.side && Math.abs(u.x-x)+Math.abs(u.y-y) <= r);
  switch (ab.id) {
    case 'mend': case 'revive': case 'song': case 'feast': {
      const allies = ab.id === 'song' || ab.id === 'feast'
        ? state.units.filter(u => alive(u) && u.side === unit.side && dist(u, unit) <= 3)
        : [target].filter(Boolean);
      for (const a of allies) { a.hp = Math.min(a.maxHp, a.hp + (ab.power || 6));
        events.push({ type:'heal', uid:a.uid, amount:ab.power || 6, x:a.x, y:a.y }); }
      state.log.push(`${unit.name} uses ${ab.name}.`); break; }
    case 'ward': if (target) { target.shield += 8; state.log.push(`${target.name} gains a Salt Ward.`); } break;
    case 'rally': case 'beacon': case 'mist':
      for (const a of state.units.filter(u => alive(u) && u.side === unit.side)) {
        a.statuses[ab.id === 'rally' ? 'rally' : ab.id] = 1; }
      state.log.push(`${unit.name} sounds ${ab.name}!`); break;
    case 'haste': if (target) { target.acted = false; target.moved = false; target.statuses.haste = 1; } break;
    case 'guard': unit.statuses.guard = 1; unit.def += 0; break;
    case 'focus': unit.statuses.focus = 1; break;
    case 'oath': unit.atk += 3; unit.def = Math.max(0, unit.def - 2); break;
    case 'thorn': unit.statuses.thorns = 2; break;
    case 'mirror': unit.statuses.mirror = 1; break;
    case 'dash': case 'gale': case 'leap': unit.moved = false; unit.statuses.haste = 1; break;
    case 'swap': if (target) { [unit.x, target.x] = [target.x, unit.x]; [unit.y, target.y] = [target.y, unit.y]; } break;
    case 'surge': state.tide = Math.min(2, state.tide + 1); state.log.push('The flood surges early!'); break;
    case 'ebb': state.tide = Math.max(-1, state.tide - 1); state.log.push('The ebb is called.'); break;
    case 'wall': if (target) { const t = tileAt(state, target.x, target.y); t.terrain = 'reef'; t.elev = Math.max(t.elev, 1); } break;
    default: {
      // damaging / debuff abilities aimed at a target unit or tile
      const tx = target ? target.x : unit.x, ty = target ? target.y : unit.y;
      let victims = ab.id === 'bomb' ? foesNear(tx, ty, 1)
        : ab.id === 'quake' ? foesNear(unit.x, unit.y, 1)
        : target && target.side !== unit.side ? [target] : [];
      if (ab.id === 'storm' && victims.length) {
        const extra = foesNear(victims[0].x, victims[0].y, 2).find(u => u !== victims[0]);
        if (extra) victims.push(extra);
      }
      for (const v of victims) {
        let power = ab.power + Math.floor(unit.atk / 2);
        if (ab.id === 'pierce') power += Math.floor(v.def / 2);
        if (ab.id === 'drown' && flooded(tileAt(state, v.x, v.y), state.tide)) power *= 2;
        if (ab.id === 'smite' && v.boss) power += 8;
        if (ab.id === 'flurry') { for (let i=0;i<3;i++) dealDamage(state, v, Math.max(1, ab.power), unit, events); }
        else if (power > 0) dealDamage(state, v, Math.max(1, power - Math.floor(v.def/2)), unit, events);
        if (ab.id === 'frost') v.statuses.frozen = 1;
        if (ab.id === 'ember') v.statuses.burn = 2;
        if (ab.id === 'poison') v.statuses.poison = 3;
        if (ab.id === 'blind') v.statuses.blind = 1;
        if (ab.id === 'net' || ab.id === 'anchor') v.statuses.rooted = 1;
        if (ab.id === 'mark') v.statuses.marked = 2;
        if (ab.id === 'rend') v.def = Math.max(0, v.def - 2);
        if (ab.id === 'drain') unit.hp = Math.min(unit.maxHp, unit.hp + 3);
        if (ab.id === 'push' && alive(v)) { const dx = Math.sign(v.x-unit.x), dy = Math.sign(v.y-unit.y);
          for (let s=0;s<2;s++){ const nx=v.x+dx, ny=v.y+dy;
            if (nx>=0&&ny>=0&&nx<W&&ny<H&&!unitAt(state,nx,ny)){v.x=nx;v.y=ny;} } }
        if (ab.id === 'pull' && alive(v)) { const dx = Math.sign(unit.x-v.x), dy = Math.sign(unit.y-v.y);
          const nx=v.x+dx, ny=v.y+dy; if (!unitAt(state,nx,ny)){v.x=nx;v.y=ny;} }
      }
      state.log.push(`${unit.name} uses ${ab.name}!`);
    }
  }
  if (!['dash','gale','leap','focus','guard'].includes(ab.id)) { unit.acted = true; unit.moved = true; }
  checkEnd(state);
  return events;
}

export function startPhase(state, side) {
  const events = [];
  state.phase = side;
  for (const u of state.units.filter(u => alive(u) && u.side === side)) {
    u.moved = false; u.acted = false;
    for (const k of Object.keys(u.cds)) if (u.cds[k] > 0) u.cds[k]--;
    const tile = tileAt(state, u.x, u.y);
    if (flooded(tile, state.tide)) {
      state.floodedHits++;
      dealDamage(state, u, 3, null, events);
      state.log.push(`${u.name} is caught by the flood (-3 HP).`);
    }
    if (u.statuses.burn) dealDamage(state, u, 2, null, events);
    if (u.statuses.poison) dealDamage(state, u, 2, null, events);
    const terr = terrainById[tile.terrain];
    if (terr.heal && alive(u)) u.hp = Math.min(u.maxHp, u.hp + terr.heal);
    if (terr.hazard && alive(u)) dealDamage(state, u, terr.hazard, null, events);
    for (const k of ['frozen','blind','rooted','rally','beacon','mist','haste','guard'])
      if (u.statuses[k]) { u.statuses[k]--; if (!u.statuses[k]) delete u.statuses[k]; }
    for (const k of ['burn','poison','marked','thorns'])
      if (u.statuses[k]) { u.statuses[k]--; if (!u.statuses[k]) delete u.statuses[k]; }
  }
  checkEnd(state);
  return events;
}

export function endRound(state) {
  state.round++;
  const newTide = tideAt(state.round);
  if (newTide !== state.tide) {
    state.tide = newTide;
    state.log.push(newTide > tideAt(state.round - 1)
      ? `🌊 Round ${state.round}: the tide rises — elevation ${newTide} and below is flooded!`
      : `Round ${state.round}: the tide ebbs to ${newTide}.`);
  } else state.log.push(`— Round ${state.round} —`);
}

// Enemy / autopilot AI: score every (move tile, target) pair, take the best.
// Values kills, damage, high ground, dry ground, shrine control; fears flooding.
export function aiTakeTurn(state, unit, rand = Math.random) {
  const events = [];
  if (!alive(unit) || unit.acted) return events;
  const foes = state.units.filter(u => alive(u) && u.side !== unit.side);
  if (!foes.length) return events;
  const range = unit.statuses.rooted ? new Map([[key(unit.x,unit.y),0]]) : moveRange(state, unit);
  let best = null;
  for (const k of range.keys()) {
    const [x, y] = k.split(',').map(Number);
    const tile = tileAt(state, x, y);
    let tileScore = tile.elev * 2 + terrainById[tile.terrain].def * 1.5;
    if (flooded(tile, state.tide)) tileScore -= 14;
    if (tile.terrain === 'shrine') tileScore += state.objective === 'seize' ? 30 : 6;
    if (tile.terrain === 'vent') tileScore -= 8;
    const ghost = { ...unit, x, y };
    for (const foe of foes) {
      const d = dist(ghost, foe);
      if (d <= unit.rng) {
        const f = forecast(state, ghost, foe);
        let s = tileScore + f.dmg * (f.hit / 100) * 3 + (f.dmg >= foe.hp ? 60 : 0)
          + (foe.hp < foe.maxHp * 0.4 ? 8 : 0) - (dist(ghost, foe) <= foe.rng ? 4 : 0);
        if (!best || s > best.score) best = { score: s, x, y, target: foe };
      }
    }
    // approach score when nothing in range
    const nearest = Math.min(...foes.map(f => dist(ghost, f)));
    const s = tileScore - nearest * 2.2;
    if (!best || s > best.score) best = { score: s, x, y, target: null };
  }
  if (best) {
    unit.x = best.x; unit.y = best.y; unit.moved = true;
    events.push({ type:'move', uid: unit.uid, x: unit.x, y: unit.y });
    // use a ready damaging ability sometimes instead of a plain attack
    const readyAb = (unit.abilities || []).find(id => !(unit.cds[id] > 0)
      && ['strike','magic'].includes(abilityById[id]?.kind) && abilityById[id].power >= 5);
    if (best.target && readyAb && rand() < 0.45 && dist(unit, best.target) <= abilityById[readyAb].range) {
      events.push(...useAbility(state, unit, readyAb, best.target, rand));
    } else if (best.target) {
      events.push(...attack(state, unit, best.target, rand));
    } else { unit.acted = true; }
  }
  return events;
}

export function checkEnd(state) {
  if (state.winner) return state.winner;
  const players = state.units.filter(u => alive(u) && u.side === 'player');
  const enemies = state.units.filter(u => alive(u) && u.side === 'enemy');
  if (!players.length) state.winner = 'enemy';
  else if (state.objective === 'boss' && !enemies.some(u => u.boss)) state.winner = 'player';
  else if (!enemies.length) state.winner = 'player';
  else if (state.objective === 'survive' && state.round > 8) state.winner = 'player';
  else if (state.objective === 'seize') {
    const holder = unitAt(state, 5, 4);
    if (holder && holder.side === 'player' && state.round >= 6) state.winner = 'player';
  }
  if (!state.winner && state.round > 30) state.winner = 'enemy'; // the sea always wins eventually
  if (state.winner) state.log.push(state.winner === 'player' ? '🏆 Victory — the tide spares you.' : '💀 The sea takes the squad.');
  return state.winner;
}

export function scoreBattle(state) {
  const survivors = state.units.filter(u => alive(u) && u.side === 'player').length;
  const par = state.chapter.par || 8;
  return Math.max(0, state.kills * 100 + survivors * 150 + state.gold
    + Math.max(0, (par - state.round)) * 80 - state.floodedHits * 15
    + (state.winner === 'player' ? 500 : 0));
}
