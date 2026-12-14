// Persistent campaign / medals / high scores in localStorage.
const KEY = 'tideborne-command-v1';
const blank = () => ({ unlocked: 1, medals: [], bestScores: {}, endlessBest: 0,
  cupPoints: 0, wins: 0, battles: 0, gold: 0, relics: [] });
export function loadSave() {
  try { return { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
  catch { return blank(); }
}
export function storeSave(save) {
  try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {}
}
export function awardBattle(save, state, score) {
  save.battles++;
  const ch = state.chapter;
  if (state.winner === 'player') {
    save.wins++;
    save.gold += state.gold;
    save.unlocked = Math.max(save.unlocked, Math.min(24, ch.n + 1));
    const survivors = state.units.filter(u => u.hp > 0 && u.side === 'player').length;
    const squad = state.units.filter(u => u.side === 'player').length;
    const earned = [`m${ch.n}-cleared`];
    if (state.round <= ch.par) earned.push(`m${ch.n}-under`);
    if (survivors === squad) earned.push(`m${ch.n}-no`);
    if (state.floodedHits === 0) earned.push(`m${ch.n}-dry`);
    if (state.gold >= 150) earned.push(`m${ch.n}-full`);
    for (const m of earned) if (!save.medals.includes(m)) save.medals.push(m);
  }
  if (!save.bestScores[ch.n] || score > save.bestScores[ch.n]) save.bestScores[ch.n] = score;
  storeSave(save);
  return save;
}
