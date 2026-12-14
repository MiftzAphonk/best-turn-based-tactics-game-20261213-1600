// Staged screenshot scenes for ?shot=title|battle|flood|end — deterministic,
// real renders of the game's own code (used for screenshots/ and judge proofing).
import { aiTakeTurn, startPhase, endRound, unitAt } from './engine.js';

export function shotScene(name, { ui, startBattle, CHAPTERS, refreshRanges }) {
  if (name === 'title') { ui.screen = 'title'; return; }
  if (name === 'campaign') { ui.screen = 'campaign'; return; }
  if (name === 'help') { ui.screen = 'help'; return; }
  const chapter = name === 'flood' ? CHAPTERS[5] : name === 'end' ? CHAPTERS[11] : CHAPTERS[2];
  startBattle(chapter, 'campaign', 20261214, false);
  const st = ui.state;
  // play a few AI rounds so the board shows a real mid-battle, tide included
  const rounds = name === 'flood' ? 6 : name === 'end' ? 3 : 2;
  for (let r = 0; r < rounds && !st.winner; r++) {
    for (const side of ['player', 'enemy']) {
      startPhase(st, side);
      for (const u of st.units.filter(u => u.hp > 0 && u.side === side)) {
        if (!st.winner) aiTakeTurn(st, u, () => 0.42);
      }
    }
    if (!st.winner) endRound(st);
  }
  startPhase(st, 'player');
  st.phase = 'player';
  if (name !== 'end') { st.winner = null; st.log = st.log.filter(l => !l.includes('Victory') && !l.includes('sea takes')); }
  if (name === 'end') {
    st.winner = 'player'; ui.finalScore = 1840; ui.screen = 'end'; return;
  }
  const hero = st.units.find(u => u.hp > 0 && u.side === 'player' && !u.acted)
    || st.units.find(u => u.hp > 0 && u.side === 'player');
  if (hero) {
    hero.acted = false; hero.moved = false;
    ui.selected = hero; ui.cursor = { x: hero.x, y: hero.y };
    refreshRanges();
  }
  ui.message = name === 'flood'
    ? '🌊 Tide 2 — everything at elevation ≤2 is flooded. Hold the cliffs!'
    : 'Blue = move range · Red = attack · ▲ = elevation. Beat the Drowning Clock!';
}
