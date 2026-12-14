// TIDEBORNE COMMAND — content books.
// Every count in the title is a real array below: 24 chapters, 18 hero classes,
// 36 enemy kinds, 48 abilities, 60 relics, 12 terrains, 16 bosses, 120 medals, 8 modes.

export const TERRAINS = [
  { id:'plain',   name:'Salt Plain',   glyph:'·', move:1, def:0, avo:0,  elev:1, color:'#c9b37e', dark:'#b39d63' },
  { id:'dune',    name:'Dune Crest',   glyph:'^', move:2, def:1, avo:5,  elev:2, color:'#e3cd8f', dark:'#cdb276' },
  { id:'forest',  name:'Kelpwood',     glyph:'♣', move:2, def:2, avo:15, elev:1, color:'#5d8a5a', dark:'#4a7349' },
  { id:'reef',    name:'Coral Reef',   glyph:'✦', move:2, def:3, avo:10, elev:1, color:'#d98a7e', dark:'#c27163' },
  { id:'cliff',   name:'Sea Cliff',    glyph:'▲', move:3, def:3, avo:10, elev:3, color:'#9a8f85', dark:'#7f756c' },
  { id:'ruin',    name:'Drowned Ruin', glyph:'⌂', move:1, def:2, avo:10, elev:2, color:'#a8a29a', dark:'#8d877d' },
  { id:'marsh',   name:'Brine Marsh',  glyph:'≋', move:3, def:0, avo:5,  elev:0, color:'#7d9b76', dark:'#68855f' },
  { id:'shoal',   name:'Low Shoal',    glyph:'~', move:2, def:0, avo:0,  elev:0, color:'#d8c690', dark:'#c2ab72' },
  { id:'dock',    name:'Harbour Dock', glyph:'═', move:1, def:1, avo:0,  elev:2, color:'#a97c50', dark:'#8f653d' },
  { id:'tower',   name:'Watch Tower',  glyph:'♜', move:2, def:4, avo:15, elev:3, color:'#b8b0a4', dark:'#9c9488' },
  { id:'vent',    name:'Steam Vent',   glyph:'♨', move:2, def:0, avo:0,  elev:1, color:'#c4a08a', dark:'#ab8770', hazard:3 },
  { id:'shrine',  name:'Tide Shrine',  glyph:'✧', move:1, def:2, avo:10, elev:2, color:'#cfd8c8', dark:'#b3bfa9', heal:4 },
];
export const terrainById = Object.fromEntries(TERRAINS.map(t => [t.id, t]));

// 48 abilities: id, name, kind, range, power, cooldown, blurb
const AB = [
  ['cleave','Tidecleave','strike',1,6,2,'Heavy blow that splashes neighbours'],
  ['lunge','Breaker Lunge','strike',2,5,2,'Strike from two tiles away'],
  ['volley','Gull Volley','strike',3,4,2,'Arrows rain on a distant tile'],
  ['pierce','Harpoon Pierce','strike',2,7,3,'Ignores half of defence'],
  ['frost','Rime Nova','magic',2,5,3,'Freezes: target loses 2 move'],
  ['ember','Ember Psalm','magic',2,6,2,'Burns for 2 turns'],
  ['storm','Storm Psalm','magic',3,5,3,'Lightning arcs to a second foe'],
  ['mend','Mend Wounds','heal',2,9,2,'Restore an ally'],
  ['rally','Rallying Horn','buff',2,0,3,'Allies in range +2 attack'],
  ['ward','Salt Ward','buff',1,0,3,'Ally gains a shield of 8'],
  ['dash','Rip Dash','move',0,0,2,'Move again after acting'],
  ['swap','Undertow Swap','move',3,0,3,'Swap places with an ally'],
  ['pull','Grapple Pull','strike',3,3,2,'Drag a foe one tile closer'],
  ['push','Wave Shove','strike',1,3,2,'Knock a foe back two tiles'],
  ['snipe','Crow\u2019s Nest Shot','strike',4,6,3,'Extreme range, high crit'],
  ['bomb','Powder Keg','strike',2,8,4,'Blast hits a 3x3 area, friend or foe'],
  ['poison','Brine Venom','strike',1,3,2,'Poisons for 3 turns'],
  ['drain','Leech Tide','magic',2,5,3,'Heals you for half the damage'],
  ['quake','Seabed Quake','magic',1,5,4,'Hits every adjacent foe'],
  ['gale','Gale Step','move',0,0,3,'Teleport up to 3 tiles'],
  ['focus','Dead Calm','buff',0,0,3,'Next attack always crits'],
  ['guard','Bulwark Stance','buff',0,0,2,'+4 defence until next turn'],
  ['taunt','Siren Call','debuff',3,0,3,'Foes in range must approach you'],
  ['blind','Ink Cloud','debuff',2,0,3,'Target accuracy halved'],
  ['haste','Tailwind','buff',2,0,3,'Ally may act again'],
  ['revive','Second Breath','heal',1,1,5,'Raise a fallen ally at 1 HP'],
  ['smite','Judgement Tide','magic',2,9,4,'Bonus damage to bosses'],
  ['net','Cast Net','debuff',2,0,2,'Target cannot move next turn'],
  ['flurry','Seven Cuts','strike',1,2,3,'Hits three times'],
  ['anchor','Drop Anchor','strike',1,8,3,'You cannot be moved; foe is rooted'],
  ['mist','Sea Mist','buff',0,0,4,'Whole squad +20 avoid for a turn'],
  ['beacon','Beacon Light','buff',0,0,4,'Whole squad +15 accuracy for a turn'],
  ['siphon','Mana Siphon','debuff',2,0,3,'Steal an enemy cooldown charge'],
  ['mirror','Mirror Current','buff',0,0,4,'Reflect the next hit'],
  ['surge','Flood Surge','magic',3,4,4,'Raises the tide one step early'],
  ['ebb','Call the Ebb','magic',3,0,4,'Lowers the tide one step'],
  ['thorn','Coral Thorns','buff',0,0,3,'Attackers take 3 back'],
  ['leap','Dolphin Leap','move',0,0,2,'Jump over units and water'],
  ['mark','Hunter\u2019s Mark','debuff',3,0,2,'Target takes +3 from every hit'],
  ['feast','Feast of Gulls','heal',0,6,3,'Heal yourself and adjacent allies'],
  ['wall','Raise Reefwall','move',2,0,4,'Block a tile with coral for 2 turns'],
  ['drown','Drowning Grip','strike',1,4,3,'Double damage on flooded tiles'],
  ['spark','Static Lash','magic',2,4,2,'Chains through wet targets'],
  ['oath','Oath of the Deep','buff',0,0,5,'+3 attack, -2 defence, permanently'],
  ['song','Dawn Chorus','heal',3,5,4,'Heal every ally in range'],
  ['rend','Hull Rend','strike',1,7,3,'Shreds 2 defence permanently'],
  ['veil','Veil of Spray','buff',2,0,3,'Ally becomes untargetable for a turn'],
  ['finale','The Ninth Wave','magic',3,12,6,'The sea itself strikes. Once per battle.'],
];
export const ABILITIES = AB.map(([id,name,kind,range,power,cd,blurb]) =>
  ({ id, name, kind, range, power, cd, blurb }));
export const abilityById = Object.fromEntries(ABILITIES.map(a => [a.id, a]));

// 18 hero classes. stats: hp atk def spd mov rng ; weapon triangle: blade>axe>lance>blade, bow/magic neutral
const CL = [
  ['captain','Tide Captain','blade',26,9,6,7,5,1,['cleave','rally','finale'],'#3e7cb1','⚓'],
  ['corsair','Corsair','blade',22,10,4,10,6,1,['flurry','dash','drown'],'#c05746','☠'],
  ['lancer','Reef Lancer','lance',24,9,6,8,5,1,['lunge','anchor','push'],'#4a9e8f','♞'],
  ['warden','Harbour Warden','axe',30,10,8,4,4,1,['quake','guard','taunt'],'#7a6c5d','♜'],
  ['archer','Gull Archer','bow',20,8,3,9,5,2,['volley','snipe','mark'],'#8aa653','➶'],
  ['harpooner','Harpooner','lance',23,9,5,7,5,2,['pierce','pull','net'],'#5b8e7d','⚓'],
  ['stormcaller','Stormcaller','magic',19,11,3,8,5,2,['storm','spark','surge'],'#6c5ce7','ϟ'],
  ['emberpriest','Ember Priest','magic',20,10,4,6,5,2,['ember','smite','song'],'#d97b36','♨'],
  ['frostseer','Frost Seer','magic',19,10,3,7,5,2,['frost','veil','ebb'],'#7fb8d8','❄'],
  ['chirurgeon','Ship Chirurgeon','staff',21,5,4,8,5,1,['mend','ward','revive'],'#e8e3d5','✚'],
  ['bard','Shanty Bard','staff',20,6,4,9,6,1,['rally','haste','beacon'],'#c98bb9','♫'],
  ['duelist','Salt Duelist','blade',22,10,5,12,6,1,['focus','leap','rend'],'#b03a5b','⚔'],
  ['bombardier','Bombardier','bow',22,9,4,5,4,2,['bomb','wall','blind'],'#8a5a44','✸'],
  ['tideknight','Tide Knight','lance',28,9,9,5,5,1,['drown','mirror','guard'],'#35586c','♟'],
  ['scout','Lookout Scout','bow',20,7,3,11,7,2,['mark','gale','swap'],'#a3b18a','◎'],
  ['alchemist','Brine Alchemist','magic',20,8,4,7,5,2,['poison','drain','siphon'],'#588157','⚗'],
  ['berserker','Storm Berserker','axe',27,12,3,8,5,1,['cleave','oath','thorn'],'#9d3b3b','🪓'],
  ['oracle','Deep Oracle','magic',18,9,3,6,5,3,['mist','feast','finale'],'#463f7a','☾'],
];
export const CLASSES = CL.map(([id,name,weapon,hp,atk,def,spd,mov,rng,abilities,color,glyph]) =>
  ({ id, name, weapon, hp, atk, def, spd, mov, rng, abilities, color, glyph }));
export const classById = Object.fromEntries(CLASSES.map(c => [c.id, c]));

export const HERO_NAMES = ['Mara','Ilya','Senn','Odile','Bram','Kaia','Tomas','Rune','Alba','Joren',
  'Petra','Silas','Noor','Cas','Ines','Halloran','Vesna','Odo'];

// 36 enemy kinds: 12 base kinds x 3 ranks (deckhand / veteran / dread)
const FOE_BASE = [
  ['raider','Reef Raider','axe',20,8,4,6,5,1,'#8c4a3c','♟'],
  ['cutthroat','Cutthroat','blade',18,9,3,10,6,1,'#6e3b4e','⚔'],
  ['pikeman','Drowned Pikeman','lance',22,8,6,5,4,1,'#4e6e5d','♞'],
  ['crossbow','Crossbow Wretch','bow',17,8,3,6,4,2,'#7d6a4f','➶'],
  ['hexer','Salt Hexer','magic',16,10,2,7,5,2,'#5d4a7a','ϟ'],
  ['brute','Bilge Brute','axe',30,11,5,3,4,1,'#5a4a3a','♜'],
  ['stalker','Mist Stalker','blade',18,9,3,12,7,1,'#3f5a6b','☾'],
  ['cultist','Deep Cultist','magic',18,9,3,6,5,2,'#2f4858','☠'],
  ['sapper','Powder Sapper','bow',19,9,4,6,5,2,'#96613f','✸'],
  ['lancer2','Black Lancer','lance',24,10,7,7,6,1,'#33393f','♟'],
  ['siren','Siren','magic',17,8,2,9,6,2,'#7a5c8f','♫'],
  ['hulk','Coral Hulk','axe',36,12,9,2,3,1,'#a05c4a','✦'],
];
const RANKS = [['',1,0],['Veteran ',1.35,2],['Dread ',1.8,4]];
export const ENEMIES = [];
for (const [prefix, mult, bonus] of RANKS)
  for (const [id,name,weapon,hp,atk,def,spd,mov,rng,color,glyph] of FOE_BASE)
    ENEMIES.push({ id: prefix.toLowerCase().replace(' ','') + id, name: prefix + name, weapon,
      hp: Math.round(hp*mult), atk: atk+bonus, def: def+Math.floor(bonus/2), spd, mov, rng, color, glyph });

// 16 bosses
export const BOSSES = [
  'Admiral Vex of the Ninth Wave','The Drowned King','Mother of Storms','Captain Hollow',
  'The Reef That Walks','Sister Maelstrom','Old Man Undertow','The Gilded Kraken',
  'Warden of the Sunken Vault','The Choir of Bells','General Salt','The Last Lighthouse Keeper',
  'Prince of the Ebb','The Cartographer of Wrecks','Abbess of the Deep','The Tide Itself',
].map((name,i) => ({ id:'boss'+i, name, hp:44+i*3, atk:12+Math.floor(i/2), def:7+Math.floor(i/3),
  spd:6, mov:4, rng:i%3===0?2:1, weapon:['axe','blade','lance','magic'][i%4],
  color:'#402a4a', glyph:'♛' }));

// 60 relics: 20 charms x 3 tiers
const RELIC_BASE = [
  ['Compass','+1 move'],['Spyglass','+1 range for bows'],['Salt Charm','+2 defence'],
  ['Storm Pearl','+2 magic attack'],['Iron Boot','ignore marsh cost'],['Gull Feather','+15 avoid'],
  ['Powder Horn','+2 bow attack'],['Kraken Tooth','+2 attack'],['Tide Bell','cooldowns -1'],
  ['Drowned Coin','+50% gold'],['Coral Ring','heal 2 each turn'],['Anchor Chain','cannot be pushed'],
  ['Mist Cloak','flood damage halved'],['Beacon Shard','+10 accuracy'],['Serpent Oil','crit +15%'],
  ['Whalebone Bow','bow range +1'],['Captain\u2019s Coat','+6 max HP'],['Rune of Ebb','tide harms you less'],
  ['Lucky Doubloon','first miss becomes a hit'],['Deep Lantern','see through mist'],
];
export const RELICS = [];
for (const [tier, mult] of [['',1],['Bright ',2],['Mythic ',3]])
  for (const [name, effect] of RELIC_BASE)
    RELICS.push({ id:(tier+name).toLowerCase().replace(/[^a-z]+/g,'-'), name: tier+name,
      effect: effect.replace(/\d+/, m => String(Number(m)*mult)), tier: mult });

// 24 chapters in 4 acts; objective cycles rout / seize / survive / boss
const ACTS = [
  ['Act I — The Rising Water',['Port of Bells','First Flood','Kelpwood Ambush','The Sunken Market','Gullrock','Admiral\u2019s Wake']],
  ['Act II — The Drowned Roads',['Causeway of Teeth','Marsh of Lanterns','The Broken Aqueduct','Reef of Bells','Night Ferry','Mother of Storms']],
  ['Act III — The Sunken Vault',['Stairs of Salt','Hall of Anchors','The Cartographer\u2019s Grave','Choir Deep','Vault of Tides','The Drowned King']],
  ['Act IV — The Ninth Wave',['The Last Lighthouse','Fleet of Wrecks','Eye of the Maelstrom','The Ebbing World','Throne of Coral','The Tide Itself']],
];
const OBJECTIVES = ['rout','seize','survive','boss'];
export const CHAPTERS = [];
ACTS.forEach(([act, names], a) => names.forEach((name, i) => {
  const n = a*6 + i;
  CHAPTERS.push({ n: n+1, act, name, objective: OBJECTIVES[n%4],
    foes: 5 + Math.floor(n*0.45), level: 1 + Math.floor(n/2),
    boss: n%4===3 ? BOSSES[Math.min(15, Math.floor(n/4)*2 + (a%2))] : null,
    par: 6 + (n%5), seed: 1000 + n*137 });
}));

export const MODES = [
  { id:'campaign', name:'Campaign — 24 Chapters', desc:'Four acts. The sea rises a little more each chapter.' },
  { id:'skirmish', name:'Skirmish', desc:'One seeded map, pick your squad size and difficulty.' },
  { id:'cup', name:'Admiral\u2019s Cup', desc:'8-round ladder; points for speed, survivors and style.' },
  { id:'endless', name:'Endless Tide', desc:'Waves until the water takes you. High score saved.' },
  { id:'daily', name:'Daily Drowning', desc:'One shared seed per day. Same flood for everyone.' },
  { id:'ironman', name:'Ironman', desc:'No restarts, fallen heroes stay fallen.' },
  { id:'puzzle', name:'Tide Puzzles', desc:'Win in the par number of turns or the sea wins.' },
  { id:'attract', name:'Demo — AI vs AI', desc:'Watch two admirals fight the flood. Any key to take over.' },
];

// 120 medals: 24 chapters x 5 honours
const HONOURS = ['Cleared','Under Par','No Losses','Dry Boots (nobody flooded)','Full Salvage'];
export const MEDALS = [];
for (const ch of CHAPTERS) for (const h of HONOURS)
  MEDALS.push({ id:`m${ch.n}-${h.split(' ')[0].toLowerCase()}`, chapter: ch.n,
    name: `Ch.${ch.n} ${ch.name} — ${h}` });

export const WEAPON_TRIANGLE = { blade:'axe', axe:'lance', lance:'blade' };
export const CONTENT_COUNTS = {
  chapters: CHAPTERS.length, classes: CLASSES.length, enemies: ENEMIES.length,
  abilities: ABILITIES.length, relics: RELICS.length, terrains: TERRAINS.length,
  bosses: BOSSES.length, medals: MEDALS.length, modes: MODES.length,
};
