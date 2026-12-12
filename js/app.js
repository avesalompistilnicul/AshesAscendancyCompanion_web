/* Ashes Ascendancy companion: vanilla JS single page app. State lives in localStorage. */
{
const view = document.getElementById('view');
const modal = document.getElementById('modal');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const save = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } };

let G = load('aa.game', null);          // game in progress
let H = load('aa.history', []);         // finished games
let D = load('aa.draft', null);         // new game being configured
let page = load('aa.page', 1);          // rulebook page
let gTab = 'terms', gQuery = '', zoom = false;
const persist = () => { save('aa.game', G); save('aa.history', H); save('aa.draft', D); };

const MODES = {
  solo: { name: 'Solo', long: 'Solo vs the Dragonborn', players: 1, pve: true },
  coop: { name: 'Co-op', long: 'Co-op vs the Dragonborn', players: 2, pve: true },
  pvp: { name: 'PvP', long: 'Player vs player', players: 2, pve: false }
};
const PHASES = { dragon: 'Dragon', prepare: 'Prepare', turns: 'Player turns', recovery: 'Recovery' };
const ROMAN = ['I', 'II', 'III'];
const pbData = id => PHOENIXBORN.find(p => p.id === id);
const dbData = id => DRAGONBORN.find(d => d.id === id);
const img = (src, alt = '', cls = '') => `<img src="${esc(src)}" alt="${esc(alt)}" class="${cls}" loading="lazy">`;
const tok = n => `<img src="img/tokens/${n}.webp" alt="" class="tk">`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ---------- new game configuration ---------- */
function newDraft(mode) {
  const m = MODES[mode];
  return {
    mode, difficulty: 'standard', campaignWins: 0, campaignHeroic: false, dragon: 'scatha',
    dLife: dbData('scatha').life, dThreat: dbData('scatha').threat, dName: '',
    players: Array.from({ length: m.players }, (_, i) => ({ name: `Player ${i + 1}`, pb: PHOENIXBORN[i % 2].id, custom: '', customLife: 20 }))
  };
}
const threatTokens = d => d.difficulty === 'heroic' ? 1 : d.difficulty === 'campaign' ? (d.campaignHeroic ? 1 : 0) + Number(d.campaignWins) : 0;

function renderNew(mode) {
  if (!D || D.mode !== mode) { D = newDraft(mode); persist(); }
  const m = MODES[mode];
  const pbTiles = (p, i) => PHOENIXBORN.map(pb => `
      <button class="tile" aria-pressed="${p.pb === pb.id}" data-act="pickpb" data-i="${i}" data-v="${pb.id}">
        ${img(pb.art, pb.name)}<span class="t"><b>${esc(pb.name)}</b><span>Life ${pb.life} · Battlefield ${pb.battlefield} · Spellboard ${pb.spellboard}</span></span>
      </button>`).join('') + `
      <button class="tile other" aria-pressed="${p.pb === 'other'}" data-act="pickpb" data-i="${i}" data-v="other">
        <span class="t"><b>Other Phoenixborn</b><span>From an expansion</span></span>
      </button>`;
  const players = D.players.map((p, i) => `
    <div class="player-block">
      <label class="f" for="pn${i}">${m.players > 1 ? `Player ${i + 1} name` : 'Your name'}</label>
      <input id="pn${i}" data-in="pname" data-i="${i}" value="${esc(p.name)}" autocomplete="off">
      <label class="f">Phoenixborn</label>
      <div class="tiles">${pbTiles(p, i)}</div>
      ${p.pb === 'other' ? `<div class="row" style="margin-top:8px">
        <div style="flex:2"><label class="f" for="pc${i}">Phoenixborn name</label><input id="pc${i}" data-in="pcustom" data-i="${i}" value="${esc(p.custom)}"></div>
        <div style="flex:1"><label class="f" for="pl${i}">Life value</label><input id="pl${i}" type="number" min="1" data-in="plife" data-i="${i}" value="${esc(p.customLife)}"></div></div>` : ''}
    </div>`).join('');
  const tokens = threatTokens(D);
  const dragon = m.pve ? `
    <h2>Dragonborn</h2>
    <div class="tiles">${DRAGONBORN.map(d => `
      <button class="tile" aria-pressed="${D.dragon === d.id}" data-act="pickdb" data-v="${d.id}">
        ${img(d.art, d.name)}<span class="t"><b>${esc(d.name)}</b><span>${esc(d.title)}</span></span></button>`).join('')}
      <button class="tile other" aria-pressed="${D.dragon === 'other'}" data-act="pickdb" data-v="other"><span class="t"><b>Other Dragonborn</b><span>From an expansion</span></span></button>
    </div>
    <div class="row" style="margin-top:8px">
      ${D.dragon === 'other' ? `<div style="flex:2"><label class="f" for="dn">Dragonborn name</label><input id="dn" data-in="dname" value="${esc(D.dName)}"></div>` : ''}
      <div style="flex:1"><label class="f" for="dl">Life value</label><input id="dl" type="number" min="1" data-in="dlife" value="${esc(D.dLife)}"></div>
      <div style="flex:1"><label class="f" for="dt">Threat value</label><input id="dt" type="number" min="1" data-in="dthreat" value="${esc(D.dThreat)}"></div>
    </div>
    <p class="small muted">${m.players === 2 ? 'Two players use the Dragonborn card’s 2-player side: check its life and threat values there.' : 'Values from the card’s 1-player side.'}</p>
    <h2>Difficulty</h2>
    <div class="seg">${DIFFICULTY.map(x => `<button aria-pressed="${D.difficulty === x.id}" data-act="pickdiff" data-v="${x.id}">${x.name}</button>`).join('')}</div>
    ${D.difficulty === 'campaign' ? `<div class="row" style="margin-top:10px">
        <div style="flex:1"><label class="f" for="cw">Campaign games won so far</label>
        <select id="cw" data-in="cwins">${[0, 1, 2].map(n => `<option ${Number(D.campaignWins) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div style="flex:1"><label class="f" for="ch">Campaign difficulty</label>
        <select id="ch" data-in="cheroic"><option value="0">Standard campaign</option><option value="1" ${D.campaignHeroic ? 'selected' : ''}>Heroic campaign</option></select></div></div>` : ''}
    <p class="summary" style="margin-top:12px"><span class="chip">${tok('threat')} ${plural(tokens, 'threat token')}</span>
      <span class="chip">Threat value ${Number(D.dThreat) + tokens}</span><span class="chip">${tok('wound')} Life ${esc(D.dLife)}</span></p>` : '';
  view.innerHTML = `<div class="wrap">
    <a href="#home" class="btn ghost">← Back</a>
    <h1>${esc(m.long)}</h1>
    <h2>${m.players > 1 ? 'Players' : 'Player'}</h2>
    <div>${players}</div>
    ${dragon}
    <div class="row end" style="margin-top:20px">
      ${G ? '<span class="small muted">Starting will replace the game in progress.</span>' : ''}
      <button class="primary big" data-act="begin">Begin setup →</button></div>
  </div>`;
}

function pbOf(p) {
  if (p.pb === 'other') return { name: p.custom || 'Phoenixborn', life: Number(p.customLife) || 20, art: 'img/art/cover.webp' };
  const pb = pbData(p.pb);
  return { ...pb, art: pb.portrait };
}

function beginGame() {
  const m = MODES[D.mode];
  const tokens = threatTokens(D);
  G = {
    id: Date.now(), mode: D.mode, difficulty: m.pve ? D.difficulty : null, campaignWins: Number(D.campaignWins), campaignHeroic: D.campaignHeroic,
    players: D.players.map(p => { const pb = pbOf(p); return { name: p.name || 'Player', pb: p.pb, pbName: pb.name, art: pb.art, life: pb.life, wounds: 0 }; }),
    dragon: m.pve ? (() => {
      const d = dbData(D.dragon);
      return { id: D.dragon, name: d ? d.name : (D.dName || 'Dragonborn'), art: d ? d.portrait : 'img/art/scatha-feathers.webp', life: Number(D.dLife) || 30,
        baseThreat: Number(D.dThreat) || 4, tokens, wounds: 0, spell: 0, stamina: m.players === 2 ? 3 : 2 };
    })() : null,
    stage: 'setup', setup: {}, round: 1, phase: 'prepare', checks: {}, first: null, tokenPlayer: 0, t: null, started: Date.now()
  };
  persist();
  location.hash = 'setup';
}

/* ---------- setup tracker ---------- */
function setupSteps(g) {
  const m = MODES[g.mode];
  const per = fn => g.players.map((p, i) => { const pb = pbData(p.pb); return fn(p, pb, i); }).join('');
  const who = p => g.players.length > 1 ? `<b>${esc(p.name)}</b> (${esc(p.pbName)})` : `<b>${esc(p.pbName)}</b>`;
  const s = [];
  const P = g.players.length > 1 ? 'Each player' : 'You';
  s.push({ g: 'Player setup', t: 'Choose a deck', d: `Pick a preconstructed deck or build one (30 cards, max 3 copies of a card, 10 dice).` + per((p, pb) => pb ? `<details><summary>${who(p)}: ${esc(pb.deck.name)}</summary><ul>${pb.deck.cards.map(c => `<li>${esc(c)}</li>`).join('')}</ul><p class="small muted">Dice: 10 × ${esc(pb.dice)}</p></details>` : '') });
  s.push({ g: 'Player setup', t: 'Place your Phoenixborn in your play area', d: per((p, pb) => `<p>${who(p)}: life ${p.life}${pb ? ` · battlefield ${pb.battlefield} · spellboard ${pb.spellboard}` : ''}</p>`) });
  s.push({ g: 'Player setup', t: 'Place your conjuration pile face down', d: 'Copies of each conjured card equal to its conjuration limit.' + per((p, pb) => pb ? `<p>${who(p)}: ${pb.deck.conjurations.map(esc).join(', ')}</p>` : '') });
  s.push({ g: 'Player setup', t: 'Place dice power reference cards', d: 'One for each dice type you use, plus a phases of play reference card if needed.' + per((p, pb) => pb ? `<p class="row">${img(`img/dice/${pb.dice}.webp`, pb.dice, 'ico')} ${who(p)}: ${esc(pb.dice)} magic</p>` : '') });
  s.push({ g: 'Player setup', t: 'Place all ten dice in your exhausted pool', d: 'Put them to the right of your dice power reference cards.' });
  s.push({ g: 'Player setup', t: 'Choose your First Five', d: 'Five different cards from your deck as your starting hand, with at most one Phoenixborn unique card. Shuffle the rest into a face-down draw pile.' });
  s.push({ g: 'Player setup', t: 'Put the tokens within reach', d: `<span class="tokens"><div>${tok('wound')} Wound</div><div>${tok('exhaustion')} Exhaustion</div><div>${tok('status')} Status</div></span>` });
  if (m.pve) {
    const d = g.dragon, th = d.baseThreat + d.tokens, two = g.players.length === 2;
    s.push({ g: 'Dragonborn setup', t: `Collect all of ${d.name}’s cards`, d: 'Dragonborn, behaviour, ready spells, aspects and any conjured cards.' });
    s.push({ g: 'Dragonborn setup', t: 'Place the dragon board in the play area' });
    s.push({ g: 'Dragonborn setup', t: `Place ${d.name} on the dragon board`, d: `Use the <b>${two ? '2-player' : '1-player'}</b> side.` });
    s.push({ g: 'Dragonborn setup', t: d.tokens ? `Add ${plural(d.tokens, 'threat token')} to the dragon board` : 'No threat tokens (standard difficulty)', d: `<span class="row">${tok('threat')} Threat value is now <b>${th}</b>.</span>` });
    s.push({ g: 'Dragonborn setup', t: 'Place the behaviour card onto the dragon board' });
    s.push({ g: 'Dragonborn setup', t: 'Stack the ready spells on the dragon board', d: 'In order, with Ready Spell I on top.' });
    s.push({ g: 'Dragonborn setup', t: `Place ${th} random face-down aspects ${two ? 'on each of two battlefields' : 'on its battlefield'}`, d: `Left to right, starting with a 1-blood aspect and alternating between 1- and 2-blood aspects.${two ? ' Make two full battlefields, one facing each player.' : ''}` });
    s.push({ g: 'Dragonborn setup', t: 'Make the draw pile and place the stamina card', d: `Shuffle the remaining aspects into the draw pile. Put the stamina card at the bottom with <b>Stamina ${two ? 3 : 2}</b> face up at the top, then place the pile on the dragon board.` });
    s.push({ g: 'Dragonborn setup', t: 'Set all 5 dragon dice to their basic side', d: `<span class="row">${img('img/dice/dragon-basic.webp', 'Basic symbol', 'ico')} Place them in the dragon board’s active pool.</span>` });
    const dd = dbData(d.id);
    s.push({ g: 'Dragonborn setup', t: 'Make Dragonborn conjuration piles', d: dd && !dd.conjured ? `${esc(d.name)} has no conjured cards in the Starter Set: skip this.` : 'If it has conjured cards, make a separate pile for each of its battlefields, with copies equal to each card’s conjuration limit.' });
  }
  return s;
}

function renderSetup() {
  if (!G) { location.hash = 'home'; return; }
  const steps = setupSteps(G);
  const done = steps.filter((_, i) => G.setup[i]).length;
  const cur = steps.findIndex((_, i) => !G.setup[i]);
  let lastG = '';
  const list = steps.map((st, i) => {
    const h = st.g !== lastG ? `<li class="group-h" aria-hidden="true">${esc(st.g)}</li>` : ''; lastG = st.g;
    return `${h}<li class="${G.setup[i] ? 'done' : ''} ${i === cur ? 'now' : ''}"><button data-act="togglestep" data-i="${i}"><span class="box">${G.setup[i] ? '✓' : i + 1}</span><span class="lbl">${st.t}</span></button></li>`;
  }).join('');
  view.innerHTML = `<div class="wrap">
    <div class="row"><h1 style="margin:0">Setup</h1><span class="spacer"></span><span class="muted">${done} of ${steps.length}</span></div>
    <div class="progress"><i style="width:${(done / steps.length) * 100}%"></i></div>
    ${cur >= 0 ? `<section class="current" aria-live="polite">
        <span class="grp">${esc(steps[cur].g)} · step ${cur + 1}</span>
        <h3>${steps[cur].t}</h3>
        ${steps[cur].d ? `<div class="detail">${steps[cur].d}</div>` : ''}
        <div class="row"><button class="primary big" data-act="stepdone" data-i="${cur}">Done</button>
        ${cur > 0 ? `<button class="ghost" data-act="togglestep" data-i="${cur - 1}">Back</button>` : ''}</div>
      </section>` : `<section class="current"><h3>All set</h3><p>${MODES[G.mode].pve ? 'Round 1 skips the dragon phase and starts with Prepare.' : 'Round 1 starts with Prepare.'}</p>
        <div class="row"><button class="primary big" data-act="startplay">Start round 1 →</button></div></section>`}
    <ul class="steps" style="margin-top:16px">${list}</ul>
    <div class="row end" style="margin-top:16px"><button class="ghost" data-act="startplay">Skip setup and play</button></div>
  </div>`;
}

/* ---------- play ---------- */
const phaseList = g => MODES[g.mode].pve ? ['dragon', 'prepare', 'turns', 'recovery'] : ['prepare', 'turns', 'recovery'];
const sideName = (g, s) => s === 'dragon' ? g.dragon.name : s === 'players' ? (g.players.length > 1 ? 'Phoenixborn players' : g.players[0].name) : g.players[Number(s[1])].name;

function trackers() {
  const pl = G.players.map((p, i) => trk(p.art, p.name, p.pbName, p.wounds, p.life, `p${i}`)).join('');
  if (!G.dragon) return `<div class="trackers">${pl}</div>`;
  const d = G.dragon, th = d.baseThreat + d.tokens;
  const db = trk(d.art, d.name, 'Dragonborn', d.wounds, d.life, 'd', `
    <div class="dmeta">
      <span class="chip">${tok('threat')} Threat ${th}</span>
      <button data-act="spell" title="Progress to the next ready spell">Ready spell ${ROMAN[d.spell] || '—'}${d.spell < 2 ? ' ›' : ''}</button>
      <button data-act="stamina" title="The Dragonborn’s draw pile became empty">${d.stamina > 0 ? `Stamina ${d.stamina} −` : 'Fatigued'}</button>
    </div>`);
  return `<div class="trackers">${pl}${db}</div>`;
}
function trk(art, name, sub, w, life, id, extra = '') {
  return `<div class="trk">${img(art, name)}<div><div class="nm">${esc(name)}<small>${esc(sub)}</small></div>
    <div class="ctr"><button data-act="wound" data-id="${id}" data-v="-1" aria-label="Remove a wound from ${esc(name)}">−</button>
    <span class="val" aria-live="polite">${tok('wound')}${w}<span class="muted small">/${life}</span></span>
    <button data-act="wound" data-id="${id}" data-v="1" aria-label="Add a wound to ${esc(name)}">+</button></div>
    <div class="bar"><i style="width:${Math.min(100, (w / life) * 100)}%"></i></div></div>${extra}</div>`;
}

function checklist(key, items) {
  return `<ul class="checks">${items.map((it, i) => {
    const k = `${G.round}-${key}-${i}`;
    return `<li><input type="checkbox" id="c${k}" data-act="check" data-k="${k}" ${G.checks[k] ? 'checked' : ''}><label for="c${k}"><b>${it[0]}</b> ${it[1] || ''}${it[2] ? `<span class="note">${it[2]}</span>` : ''}</label></li>`;
  }).join('')}</ul>`;
}

function renderPlay() {
  if (!G) { location.hash = 'home'; return; }
  if (G.stage === 'setup') G.stage = 'play';
  const phases = phaseList(G);
  const pi = phases.indexOf(G.phase);
  const pills = phases.map((p, i) => `<span class="${p === G.phase ? 'on' : i < pi ? 'done' : ''} ${p === 'dragon' && G.round === 1 ? 'skip' : ''}">${PHASES[p]}</span>`).join('');
  const firstName = G.first ? sideName(G, G.first) : '—';
  view.innerHTML = `<div class="wrap">
    ${trackers()}
    <div class="roundbar"><span class="rd">Round ${G.round}</span><div class="phases">${pills}</div><span class="spacer"></span>
      <span class="chip" title="First player">${tok('first-player')} ${esc(firstName)}</span>
      <button class="ghost" data-act="endgame">End game</button></div>
    <section class="phase">${phaseBody()}</section>
    <div class="row" style="margin-top:12px"><a class="btn ghost" href="#setup">Setup checklist</a><span class="spacer"></span>
      ${G.phase !== phases[0] || G.round > 1 ? `<button class="ghost" data-act="prevphase">← Previous phase</button>` : ''}</div>
  </div>`;
}

function phaseBody() {
  const pve = MODES[G.mode].pve, two = G.players.length === 2;
  if (G.phase === 'dragon') {
    const d = G.dragon, th = d.baseThreat + d.tokens, rs = (dbData(d.id) || {}).readySpells;
    const prog = rs && rs[d.spell] ? rs[d.spell].progress : 'Resolve the bottom (Progress) box of the current ready spell.';
    return `<h2>Dragon phase</h2>${checklist('dragon', [
      ['Cleanse:', 'the Dragonborn discards all cards it controls but does not own.'],
      ['Gain status:', `place 1 status token on ${esc(d.name)} for each face-up aspect. Refill each face-up aspect’s status ability up to its circles.`],
      ['Replenish aspects:', `add face-down aspects until ${two ? 'each battlefield has' : 'its battlefield has'} ${th} aspects (face up or face down).`, two ? 'Add them one at a time, alternating between battlefields.' : ''],
      ['Progress:', `Ready Spell ${ROMAN[d.spell] || ''}: ${esc(prog)}`, d.spell < 2 ? 'Tap “Ready spell” on the Dragonborn tracker when it moves on.' : '']
    ])}<div class="row end"><button class="primary big" data-act="nextphase">On to Prepare →</button></div>`;
  }
  if (G.phase === 'prepare') {
    const pick = G.round === 1 ? (pve
      ? (two ? `<div class="hint">The player who rolled the most basic symbols chooses which Phoenixborn player takes the first player token. Ties re-roll.<div class="seg" style="margin-top:8px">${G.players.map((p, i) => `<button aria-pressed="${G.first === 'players' && G.tokenPlayer === i}" data-act="first" data-v="players" data-i="${i}">${esc(p.name)}</button>`).join('')}</div></div>` : '')
      : `<div class="hint">Who rolled the most basic symbols? They choose who goes first (ties re-roll).<div class="seg" style="margin-top:8px">${G.players.map((p, i) => `<button aria-pressed="${G.first === 'p' + i}" data-act="first" data-v="p${i}">${esc(p.name)} goes first</button>`).join('')}</div></div>`) : '';
    if (G.round === 1 && pve && !two && !G.first) G.first = 'players';
    return `<h2>Prepare phase</h2>${pve ? '<p class="muted">The Dragonborn skips these steps.</p>' : ''}${checklist('prepare', [
      ['Roll dice:', 'roll all dice in your exhausted pool to form your active pool.'],
      ['Discard cards:', 'you may discard any number of cards from your hand.'],
      ['Draw cards:', 'draw up to 5 cards.', 'Fatigue: for each card you could not draw, place 1 wound on your Phoenixborn (players alternate, starting with the first player).']
    ])}${pick}<div class="row end"><button class="primary big" data-act="nextphase" ${G.first ? '' : 'disabled'}>Start player turns →</button></div>`;
  }
  if (G.phase === 'recovery') {
    const passTxt = pve ? (G.first === 'dragon' ? `${esc(G.dragon.name)} passes the first player token to ${esc(G.players[G.tokenPlayer].name)}.` : `Pass the first player token to ${esc(G.dragon.name)}${two ? ', pointing it toward your teammate' : ''}.`) : 'Pass the first player token to the other player.';
    return `<h2>Recovery phase</h2>${checklist('recovery', [
      ['Recover:', 'remove wound tokens from each unit you control equal to its recover value.', pve ? 'Aspects have no recover value and do not recover.' : ''],
      ['Remove exhaustion:', 'remove 1 exhaustion token from each card you control. Rotate your Phoenixborn upright.'],
      ['Exhaust dice:', 'move all dice on cards to their owners’ exhausted pools. Move any number of dice from your active pool to your exhausted pool.'],
      ['End of round:', 'resolve “end of round” effects, starting with the first player.', passTxt + ' Then end effects that last “until…”.']
    ])}<div class="row end"><button class="primary big" data-act="nextround">Start round ${G.round + 1} →</button></div>`;
  }
  return turnsBody();
}

/* player turns phase */
function sides() {
  if (!MODES[G.mode].pve) return G.first === 'p1' ? ['p1', 'p0'] : ['p0', 'p1'];
  return G.first === 'dragon' ? ['dragon', 'players'] : ['players', 'dragon'];
}
function freshTurn(side) {
  if (side === 'dragon') {
    const order = G.players.length === 2 ? [G.tokenPlayer, 1 - G.tokenPlayer] : [0];
    return { side, sub: 0, subs: order.map(p => ({ vs: p, step: 'status', face: null, out: null })) };
  }
  const idx = side === 'players' ? G.players.map((_, i) => i) : [Number(side[1])];
  return { side, acts: idx.map(i => ({ p: i, main: null, side: null })) };
}
function ensureTurns() {
  if (!G.t) G.t = { n: 0, streak: 0, log: [], cur: freshTurn(sides()[0]), prev: null };
}

const MAIN = [['pay', 'Pay a cost', 'Play or activate a card'], ['attack', 'Attack', 'A Phoenixborn or a unit'], ['pass', 'Pass', 'Do nothing']];
const SIDE = [['pay', 'Pay a cost', 'Side-action card'], ['dice', 'Dice power', 'Exhaust a power die'], ['meditate', 'Meditate', 'Discard to set a die'], ['none', 'None', 'Skip it']];

function mainHint(a, p) {
  const pve = MODES[G.mode].pve, two = G.players.length === 2;
  if (a === 'pay') return `<div class="hint">Play a card from your hand, or activate one in play, whose cost has the main action symbol. Costs can include: main/side action, exhaust (1 exhaustion token on the card), discard, and magic (exhaust dice; a higher level pays for a lower one).</div>`;
  if (a === 'pass') return `<div class="hint">Your main action is to do nothing. You may still take a side action.${pve ? ` If there are face-down aspects on the battlefield opposing you, <b>raise 1 basic dragon die one level</b>.` : ''}</div>`;
  if (a !== 'attack') return '';
  if (!pve) return `<div class="hint"><ol>
    <li><b>Declare attackers:</b> any number of unexhausted units against a Phoenixborn, or one against a unit.</li>
    <li><b>Opponent responds:</b> one blocker per attacker (vs a Phoenixborn), or one guard (vs a unit): their Phoenixborn (once per round, even exhausted) or a Unit Guard unit.</li>
    <li><b>Battle:</b> each attacker deals damage equal to its attack. Blockers and guards must counter; the original target may choose to. Exhaust every unit that attacked or countered.</li></ol></div>`;
  return `<div class="hint"><ol>
    <li><b>Target</b> ${esc(G.dragon.name)} or an aspect${two ? ' on either battlefield' : ''}, and declare attackers (any number vs the Dragonborn, one vs an aspect).</li>
    <li><b>Attacking the Dragonborn:</b> it blocks each attacker with an unexhausted shield aspect ${img('img/tokens/shield.webp', 'shield', 'ico-s')}, assigned left to right${two ? ' (only shield aspects opposing the attacker)' : ''}.</li>
    <li><b>Attacking a non-shield aspect:</b> the leftmost unexhausted shield aspect${two ? ' on that battlefield' : ''} guards. If none can, roll 1 basic dragon die: on a ${img('img/dice/dragon-basic.webp', 'basic', 'ico-s')} basic symbol the Dragonborn guards itself.</li>
    <li><b>Battle:</b> aspects always counter if unexhausted and never exhaust from countering.</li>
    <li>An aspect destroyed or discarded puts wounds on the Dragonborn equal to its <b>blood</b>: <button data-act="wound" data-id="d" data-v="1">+1</button> <button data-act="wound" data-id="d" data-v="2">+2</button></li></ol></div>`;
}
function sideHint(a, p) {
  if (a === 'pay') return '<div class="hint">Play or activate a card whose cost has the side action symbol.</div>';
  if (a === 'dice') { const pb = pbData(G.players[p].pb); const die = pb && DICE.find(x => x.id === pb.dice);
    return `<div class="hint">Exhaust a die on its power side to use its dice power.${die ? `<span class="row" style="margin-top:6px">${img(`img/dice/${die.id}.webp`, die.name, 'ico')} <span><b>${die.name}:</b> ${esc(die.power)}</span></span>` : ''}</div>`; }
  if (a === 'meditate') return '<div class="hint">Discard cards from your hand, the top of your draw pile, or ready spells from your spellboard, one at a time. For each, change a die in your active pool to a side of your choice.</div>';
  return '';
}

function playerPanel(act, k) {
  const p = G.players[act.p];
  return `<div>
    <div class="who">${img(p.art, p.pbName)}<div class="lead">${esc(p.name)}<small>${esc(p.pbName)}</small></div></div>
    <div class="subturn">Main action (required)</div>
    <div class="acts">${MAIN.map(([v, l, s]) => `<button aria-pressed="${act.main === v}" data-act="main" data-k="${k}" data-v="${v}">${l}<small>${s}</small></button>`).join('')}</div>
    ${mainHint(act.main, act.p)}
    <div class="subturn">Side action (optional)</div>
    <div class="acts">${SIDE.map(([v, l, s]) => `<button aria-pressed="${act.side === v}" data-act="side" data-k="${k}" data-v="${v}">${l}<small>${s}</small></button>`).join('')}</div>
    ${sideHint(act.side, act.p)}
  </div>`;
}

function dragonPanel(cur) {
  const d = G.dragon, two = G.players.length === 2, st = cur.subs[cur.sub];
  const vs = G.players[st.vs];
  const bf = two ? `the battlefield facing ${esc(vs.name)}` : 'its battlefield';
  const dd = dbData(d.id);
  let body = '';
  if (st.step === 'status') {
    body = `<div class="hint"><b>1. Resolve status abilities</b>: ${esc(d.name)}’s own first${dd ? ` (${esc(dd.ability)})` : ''}, then its aspects on ${bf}, left to right.</div>
      <div class="hint">If the dragon dice pool has <b>no basic dice</b>: place 1 status token on ${esc(d.name)} and set all dragon dice to basic.</div>
      <div class="row"><button class="primary" data-act="dstep" data-v="q">Done</button></div>`;
  } else if (st.step === 'q') {
    body = `<h3>2. Are there any face-down aspects on ${bf}?</h3><div class="row"><button class="primary big" data-act="dstep" data-v="roll">Yes</button><button class="big" data-act="dstep" data-v="none">No</button></div>`;
  } else if (st.step === 'roll') {
    body = `<h3>Roll 1 basic dragon die. Which symbol came up?</h3>
      <div class="faces">${[['power', 'Power'], ['class', 'Class'], ['basic', 'Basic']].map(([f, l]) => `<button data-act="dface" data-v="${f}">${img(`img/dice/dragon-${f}.webp`, l)}${l}</button>`).join('')}</div>
      <p class="small muted">The rolled die stays in the active pool on the side rolled.</p>`;
  } else {
    const b = st.face ? BEHAVIOUR[st.face] : BEHAVIOUR.none;
    const rs = dd && dd.readySpells[d.spell];
    const spellTxt = st.face === 'class' ? `<div class="hint"><b>Ready Spell ${ROMAN[d.spell] || ''}, Activated:</b> ${esc(rs ? rs.activated : 'resolve the top box of the current ready spell.')} If the ready spell is exhausted, remove 1 exhaustion token from it instead.</div>` : '';
    body = `<div class="result">${st.face ? `<span class="row">${img(`img/dice/dragon-${st.face}.webp`, st.face, 'ico')} <span class="lbl">Rolled ${st.face}</span></span>` : '<span class="lbl">No face-down aspects</span>'}
        <span class="lbl">Main action</span><p>${esc(b.main)}</p>${b.side ? `<span class="lbl">Side action</span><p>${esc(b.side)}</p>` : ''}</div>
      ${spellTxt}
      <details><summary>How the Dragonborn attacks</summary>
        <p>Look at the leftmost unit that can attack (or the revealed one) and follow its intent icon:</p>
        <ul><li><b>Center:</b> it and every other center-icon aspect that can attack target ${esc(vs.name)}’s Phoenixborn.</li>
        <li><b>Left / Right:</b> only this unit attacks ${esc(vs.name)}’s leftmost / rightmost unit it can target; with no target it attacks the Phoenixborn.</li>
        <li><b>None:</b> an aspect with no icon cannot attack.</li></ul>
        ${two ? `<p>Only ${esc(vs.name)} may declare blockers or a guard.</p>` : '<p>Declare blockers or a guard as normal.</p>'}</details>
      <details><summary>How to Reveal</summary><p>Flip the leftmost face-down aspect on ${bf}. If it has a status ability, it comes into play with status tokens equal to its circles.</p></details>
      <div class="row">${st.face ? `<button class="primary big" data-act="dout" data-v="act">Turn done</button>` : `<button class="primary big" data-act="dout" data-v="act">It attacked</button><button class="big" data-act="dout" data-v="pass">It passed</button>`}</div>`;
  }
  return `<div class="who">${img(d.art, d.name)}<div class="lead">${esc(d.name)}<small>${two ? `Turn ${cur.sub + 1} of 2 · against ${esc(vs.name)}` : 'Dragonborn turn'}</small></div></div>${body}`;
}

function turnsBody() {
  ensureTurns();
  const t = G.t, cur = t.cur;
  const over = t.streak >= 2;
  let panel;
  if (over) panel = `<div class="banner"><b>Everyone passed in a row.</b> The player turns phase is over.</div>`;
  else if (cur.side === 'dragon') panel = dragonPanel(cur);
  else {
    const ready = cur.acts.every(a => a.main);
    panel = `<div class="${cur.acts.length > 1 ? 'mates' : ''}">${cur.acts.map((a, k) => `<div>${playerPanel(a, k)}</div>`).join('')}</div>
      ${cur.acts.length > 1 ? '<p class="small muted">You take your turn together: each player takes a main action and may take a side action, one action at a time, in any order.</p>' : ''}
      <p class="small muted">Reactions: each player may play one per turn${MODES[G.mode].pve && G.players.length > 1 ? ' (one in your shared turn and one in each Dragonborn turn)' : ''}.</p>
      <div class="row end"><button class="primary big" data-act="endturn" ${ready ? '' : 'disabled'}>End turn</button></div>`;
  }
  const log = t.log.slice(-8).map(l => `<span>${esc(l)}</span>`).join('');
  return `<div class="row"><h2 style="margin:0;border:0">Player turns</h2><span class="spacer"></span><span class="muted small">Turn ${t.n + 1}${t.streak ? ` · ${t.streak} pass in a row` : ''}</span></div>
    ${panel}
    ${log ? `<div class="log" aria-label="Recent turns">${log}</div>` : ''}
    <div class="row" style="margin-top:12px">${t.prev ? '<button class="ghost" data-act="undoturn">Undo last turn</button>' : ''}<span class="spacer"></span>
      <button class="${over ? 'primary big' : 'ghost'}" data-act="nextphase">${over ? 'Go to recovery →' : 'End phase early'}</button></div>`;
}

function endTurn() {
  const t = G.t, cur = t.cur;
  t.prev = JSON.stringify({ ...t, prev: null });
  let passed, txt;
  if (cur.side === 'dragon') {
    passed = cur.subs.every(s => s.out === 'pass');
    txt = `${G.dragon.name}: ${cur.subs.map(s => s.out === 'pass' ? 'pass' : s.face ? `rolled ${s.face}` : 'attack').join(', ')}`;
  } else {
    passed = cur.acts.every(a => a.main === 'pass');
    txt = cur.acts.map(a => `${G.players[a.p].name}: ${MAIN.find(m => m[0] === a.main)[1].toLowerCase()}${a.side && a.side !== 'none' ? ' + ' + SIDE.find(s => s[0] === a.side)[1].toLowerCase() : ''}`).join(' · ');
  }
  t.streak = passed ? t.streak + 1 : 0;
  t.log.push(txt);
  t.n++;
  t.cur = freshTurn(sides()[t.n % 2]);
  persist(); render(); focusPhase();
}

function nextPhase() {
  const ph = phaseList(G), i = ph.indexOf(G.phase);
  if (i < ph.length - 1) G.phase = ph[i + 1];
  if (G.phase === 'turns') G.t = null;
  persist(); render(); scrollTo(0, 0);
}
function nextRound() {
  const pve = MODES[G.mode].pve;
  if (pve) {
    if (G.first === 'dragon') G.first = 'players';
    else { G.first = 'dragon'; if (G.players.length === 2) G.tokenPlayer = 1 - G.tokenPlayer; }
  } else G.first = G.first === 'p0' ? 'p1' : 'p0';
  G.round++; G.phase = phaseList(G)[0]; G.t = null;
  persist(); render(); scrollTo(0, 0);
}

/* end of game */
function checkDefeat(id) {
  const who = id === 'd' ? G.dragon : G.players[Number(id[1])];
  if (who.wounds < who.life) return;
  const name = id === 'd' ? G.dragon.name : who.pbName;
  showEnd(`${name} has as many wounds as its life value.`, id === 'd' ? 'win' : MODES[G.mode].pve ? 'loss' : `p${1 - Number(id[1])}`);
}
function showEnd(msg = '', suggest = null) {
  const pve = MODES[G.mode].pve;
  const opts = pve ? [['win', `Victory over ${G.dragon.name}`], ['loss', 'Defeat']] : G.players.map((p, i) => [`p${i}`, `${p.name} won`]);
  modal.querySelector('.sheet').innerHTML = `<h2>End game</h2>${msg ? `<p>${esc(msg)}</p>` : ''}
    <div class="seg" style="flex-direction:column">${opts.map(([v, l]) => `<button class="${v === suggest ? 'primary' : ''} big" data-act="record" data-v="${v}">${esc(l)}</button>`).join('')}</div>
    <label class="f" for="notes">Notes (optional)</label><textarea id="notes" rows="2"></textarea>
    <div class="row" style="margin-top:12px"><button class="ghost" data-act="abandon">Abandon without saving</button><span class="spacer"></span><button data-act="closemodal">Keep playing</button></div>`;
  modal.hidden = false;
  modal.querySelector('button').focus();
}
function record(res) {
  const notes = (document.getElementById('notes') || {}).value || '';
  H.unshift({
    id: G.id, date: G.started, mins: Math.round((Date.now() - G.started) / 60000), mode: G.mode, difficulty: G.difficulty,
    campaignWins: G.campaignWins, players: G.players.map(p => ({ name: p.name, pb: p.pbName })), dragon: G.dragon ? G.dragon.name : null,
    result: res, rounds: G.round, notes
  });
  G = null; closeModal(); persist(); location.hash = 'history';
}
function closeModal() { modal.hidden = true; }

/* ---------- home ---------- */
function renderHome() {
  const resume = G ? (() => {
    const m = MODES[G.mode];
    const vs = m.pve ? `vs ${G.dragon.name}` : G.players.map(p => p.pbName).join(' vs ');
    const where = G.stage === 'setup' ? 'Setting up' : `Round ${G.round} · ${PHASES[G.phase]}`;
    return `<div class="resume"><div><b>${esc(m.name)} ${esc(vs)}</b></div><div>${esc(where)}</div>
      <div class="row" style="margin-top:10px"><a class="btn primary" href="#${G.stage === 'setup' ? 'setup' : 'play'}">Continue game</a></div></div>`;
  })() : '';
  const pics = { solo: [PHOENIXBORN[0].portrait], coop: [PHOENIXBORN[0].portrait, PHOENIXBORN[1].portrait], pvp: [PHOENIXBORN[1].portrait, PHOENIXBORN[0].portrait] };
  view.innerHTML = `<section class="hero">${img('img/art/scatha-kalani.webp', '', 'art')}<div class="wrap">
      <p class="kicker">Ashes</p><h1>Ascendancy</h1>
      <p class="tag">Set up, play and track your games of Ashes, solo or with a friend.</p>
      ${resume}
    </div></section>
    <div class="wrap">
      <h2>New game</h2>
      <div class="modes">${Object.entries(MODES).map(([k, m]) => `
        <a class="mode" href="#new-${k}"><span class="pics">${pics[k].map(s => img(s, '')).join('')}${m.pve ? img(DRAGONBORN[0].portrait, '') : ''}</span>
          <span><h3>${m.long}</h3><p>${k === 'solo' ? 'Pick a Phoenixborn, a Dragonborn and a difficulty.' : k === 'coop' ? 'Two Phoenixborn share the fight against one Dragonborn.' : 'Two Phoenixborn duel each other.'}</p></span></a>`).join('')}
      </div>
    </div>`;
}

/* ---------- rules ---------- */
let pdfOk = null;
function renderRules() {
  const n = Math.min(32, Math.max(1, page));
  const sec = RULES_TOC.find(r => r[0] === n);
  view.innerHTML = `<div class="wrap">
    <div class="row"><h1 style="margin:0">Rulebook</h1><span class="spacer"></span>${pdfOk ? '<a class="btn" href="rules/ashes-ascendancy-rules.pdf" target="_blank" rel="noopener">Open the PDF</a>' : ''}</div>
    <p class="muted">Comprehensive Rulebook v1.0. Pinch or use your browser’s zoom to read small print.</p>
    <div class="reader">
      <nav class="toc" aria-label="Rulebook contents">${RULES_TOC.map(([p, t]) => `<button class="${p === n ? 'on' : ''}" data-act="page" data-v="${p}"><b>${p}</b>${esc(t)}</button>`).join('')}</nav>
      <div>
        <div class="pager"><button data-act="page" data-v="${n - 1}" ${n <= 1 ? 'disabled' : ''} aria-label="Previous page">‹</button>
          <select data-in="page" aria-label="Go to page">${RULES_TOC.map(([p, t]) => `<option value="${p}" ${p === n ? 'selected' : ''}>${p} · ${esc(t)}</option>`).join('')}</select>
          <button data-act="page" data-v="${n + 1}" ${n >= 32 ? 'disabled' : ''} aria-label="Next page">›</button>
          <button class="zoombtn" data-act="zoom" aria-pressed="${zoom}">${zoom ? 'Fit' : 'Zoom'}</button></div>
        <div class="pagebox ${zoom ? 'zoom' : ''}">${img(`rules/pages/p-${String(n).padStart(2, '0')}.webp`, `Rulebook page ${n}: ${sec ? sec[1] : ''}`)}</div>
      </div>
    </div></div>`;
  if (pdfOk === null) fetch('rules/ashes-ascendancy-rules.pdf', { method: 'HEAD' }).then(r => { pdfOk = r.ok; if (pdfOk && location.hash === '#rules') renderRules(); }).catch(() => { pdfOk = false; });
}

/* ---------- glossary ---------- */
function renderGlossary() {
  const tabs = [['terms', 'Terms'], ['dice', 'Dice powers'], ['turn', 'Turn summary']];
  let body = '';
  if (gTab === 'terms') {
    const q = gQuery.trim().toLowerCase();
    const list = GLOSSARY.filter(([t, d]) => !q || t.toLowerCase().includes(q) || d.toLowerCase().includes(q));
    body = `<div class="search"><input type="search" data-in="gq" placeholder="Search ${GLOSSARY.length} terms" value="${esc(gQuery)}" aria-label="Search the glossary"></div>
      <ul class="terms">${list.map(([t, d, p]) => `<li><b>${esc(t)}</b><a href="#rules" class="pg" data-act="page" data-v="${p}">p. ${p}</a><div>${esc(d)}</div></li>`).join('') || '<li class="muted">No matching terms.</li>'}</ul>`;
  } else if (gTab === 'dice') {
    body = `<p class="muted">Spend a side action and exhaust a die showing its power symbol to use its dice power. Power can pay for class or basic; class can pay for basic.</p>
      <div class="dice">${DICE.map(d => `<div class="die">${img(`img/dice/${d.id}.webp`, d.name)}<div><b>${d.name}</b><div>${esc(d.power)}</div></div></div>`).join('')}</div>
      <h2>Dragon dice</h2><div class="dice">${[['power', 'Power'], ['class', 'Class'], ['basic', 'Basic']].map(([f, l]) => `<div class="die">${img(`img/dice/dragon-${f}.webp`, l)}<div><b>${l} symbol</b><div>${esc(BEHAVIOUR[f].main)}${BEHAVIOUR[f].side ? ' Side: ' + esc(BEHAVIOUR[f].side) : ''}</div></div></div>`).join('')}</div>
      <h2>Tokens</h2><div class="tokens"><div>${tok('wound')} Wound</div><div>${tok('exhaustion')} Exhaustion</div><div>${tok('status')} Status</div><div>${tok('first-player')} First player</div><div>${tok('threat')} Threat</div></div>`;
  } else {
    body = `<h2>Round</h2><ol><li><b>Dragon</b> (PvE, not on round 1): cleanse, gain status, replenish aspects, progress.</li><li><b>Prepare:</b> roll dice, discard, draw to 5.</li><li><b>Player turns:</b> alternate turns until everyone passes in a row.</li><li><b>Recovery:</b> recover, remove exhaustion, exhaust dice, end of round, pass the first player token.</li></ol>
      <h2>Your turn</h2><p><b>One main action</b> (required): pay a cost, attack, or pass.<br><b>One side action</b> (optional): pay a cost, activate a dice power, or meditate.<br>Take them in either order. One reaction per player per turn.</p>
      <h2>Dragonborn turn</h2><ol><li>Resolve status abilities: its own card, then aspects left to right.</li><li>Face-down aspects? Roll 1 basic dragon die and follow the behaviour card. None? Attack with the leftmost unit that can; otherwise pass.</li></ol>
      <h2>End of game</h2><p>A Phoenixborn or Dragonborn with wounds equal to or greater than its life value loses. In co-op, if either Phoenixborn falls, both players lose.</p>`;
  }
  view.innerHTML = `<div class="wrap"><h1>Glossary</h1>
    <div class="seg" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${gTab === k}" aria-pressed="${gTab === k}" data-act="gtab" data-v="${k}">${l}</button>`).join('')}</div>
    <div style="margin-top:12px">${body}</div></div>`;
}

/* ---------- history ---------- */
function renderHistory() {
  const pve = H.filter(g => g.mode !== 'pvp'), wins = pve.filter(g => g.result === 'win').length;
  const pvp = H.filter(g => g.mode === 'pvp');
  const tally = {};
  pvp.forEach(g => { const w = g.players[Number(g.result[1])]; if (w) tally[w.name] = (tally[w.name] || 0) + 1; });
  const fmt = ts => new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const row = g => {
    const m = MODES[g.mode];
    const res = g.mode === 'pvp' ? `<span class="res pvp">${esc((g.players[Number(g.result[1])] || {}).name || '')} won</span>` : `<span class="res ${g.result}">${g.result === 'win' ? 'Victory' : 'Defeat'}</span>`;
    const who = g.mode === 'pvp' ? g.players.map(p => `${p.name} (${p.pb})`).join(' vs ') : `${g.players.map(p => p.pb).join(' & ')} vs ${g.dragon}`;
    const diff = g.difficulty ? ` · ${DIFFICULTY.find(x => x.id === g.difficulty).name}${g.difficulty === 'campaign' ? ` game ${g.campaignWins + 1}` : ''}` : '';
    return `<li>${res}<div><b>${esc(who)}</b><div class="small muted">${esc(m.name)}${esc(diff)} · ${fmt(g.date)} · ${plural(g.rounds, 'round')} · ${g.mins} min${g.notes ? ' · ' + esc(g.notes) : ''}</div></div>
      <button class="ghost" data-act="delgame" data-v="${g.id}" aria-label="Delete this game">✕</button></li>`;
  };
  view.innerHTML = `<div class="wrap"><h1>Games played</h1>
    ${H.length ? `<div class="stats">
      <div class="stat"><b>${H.length}</b><span>games played</span></div>
      <div class="stat"><b>${pve.length ? Math.round((wins / pve.length) * 100) + '%' : '—'}</b><span>won vs the Dragonborn (${wins} of ${pve.length})</span></div>
      ${Object.entries(tally).map(([n, c]) => `<div class="stat"><b>${c}</b><span>PvP wins · ${esc(n)}</span></div>`).join('')}
    </div><ul class="games">${H.map(row).join('')}</ul>` : `<div class="empty">${img('img/art/scatha-feathers.webp', '')}<p>No games recorded yet. Finish a game and record the result to see it here.</p><a class="btn primary" href="#home">Start a game</a></div>`}
  </div>`;
}

/* ---------- routing & events ---------- */
function render() {
  const h = (location.hash || '#home').slice(1);
  const tab = ['rules', 'glossary', 'history'].includes(h) ? h : 'home';
  document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  if (h.startsWith('new-') && MODES[h.slice(4)]) renderNew(h.slice(4));
  else if (h === 'setup') renderSetup();
  else if (h === 'play') renderPlay();
  else if (h === 'rules') renderRules();
  else if (h === 'glossary') renderGlossary();
  else if (h === 'history') renderHistory();
  else renderHome();
}
window.addEventListener('hashchange', () => { render(); scrollTo(0, 0); });

function onAct(el) {
  const a = el.dataset.act, v = el.dataset.v, i = Number(el.dataset.i);
  switch (a) {
    case 'pickpb': D.players[i].pb = v; break;
    case 'pickdb': D.dragon = v; { const d = dbData(v); if (d) { D.dLife = d.life; D.dThreat = d.threat; } } break;
    case 'pickdiff': D.difficulty = v; break;
    case 'begin': beginGame(); return;
    case 'stepdone': G.setup[i] = true; break;
    case 'togglestep': G.setup[i] = !G.setup[i]; break;
    case 'startplay': G.stage = 'play'; persist(); location.hash = 'play'; return;
    case 'check': G.checks[el.dataset.k] = el.checked; persist(); return;
    case 'nextphase': nextPhase(); return;
    case 'prevphase': { const ph = phaseList(G), j = ph.indexOf(G.phase); if (j > 0) G.phase = ph[j - 1]; break; }
    case 'nextround': nextRound(); return;
    case 'first': G.first = v; if (v === 'players') G.tokenPlayer = i; break;
    case 'main': G.t.cur.acts[Number(el.dataset.k)].main = v; break;
    case 'side': G.t.cur.acts[Number(el.dataset.k)].side = v; break;
    case 'endturn': endTurn(); return;
    case 'undoturn': G.t = JSON.parse(G.t.prev); break;
    case 'dstep': { const st = G.t.cur.subs[G.t.cur.sub]; if (v === 'none') { st.step = 'res'; st.face = null; } else st.step = v; break; }
    case 'dface': { const st = G.t.cur.subs[G.t.cur.sub]; st.face = v; st.step = 'res'; break; }
    case 'dout': { const c = G.t.cur; c.subs[c.sub].out = v; if (c.sub < c.subs.length - 1) { c.sub++; persist(); render(); focusPhase(); return; } endTurn(); return; }
    case 'wound': {
      const id = el.dataset.id, who = id === 'd' ? G.dragon : G.players[Number(id[1])];
      who.wounds = Math.max(0, who.wounds + Number(v)); persist(); render();
      if (Number(v) > 0) checkDefeat(id);
      return;
    }
    case 'spell': if (G.dragon.spell < 2) G.dragon.spell++; break;
    case 'stamina': if (G.dragon.stamina > 0) G.dragon.stamina--; if (G.dragon.stamina === 0) {
      modal.querySelector('.sheet').innerHTML = `<h2>${esc(G.dragon.name)} is fatigued</h2><ul>
        <li>Effects cannot make it draw cards.</li><li>Each card discarded off the top of its draw pile puts 1 wound on it.</li>
        <li>When its draw pile empties: 1 exhaustion token on it, then shuffle its discard pile into a new draw pile.</li>
        <li>For all other effects, its draw pile counts as empty.</li></ul><div class="row end"><button class="primary" data-act="closemodal">Got it</button></div>`;
      modal.hidden = false; } else if (G.dragon.stamina > 0) {
      modal.querySelector('.sheet').innerHTML = `<h2>Stamina ${G.dragon.stamina}</h2><p>Turn the stamina card so Stamina ${G.dragon.stamina} is at the top, then shuffle ${esc(G.dragon.name)}’s discard pile into a new draw pile, keeping the stamina card beneath it.</p><div class="row end"><button class="primary" data-act="closemodal">Done</button></div>`;
      modal.hidden = false; }
      break;
    case 'endgame': showEnd(); return;
    case 'record': record(v); return;
    case 'abandon': G = null; closeModal(); persist(); location.hash = 'home'; return;
    case 'closemodal': closeModal(); return;
    case 'page': page = Math.min(32, Math.max(1, Number(v))); save('aa.page', page); if (location.hash !== '#rules') { location.hash = 'rules'; return; } renderRules(); scrollTo(0, 0); return;
    case 'gtab': gTab = v; break;
    case 'zoom': zoom = !zoom; renderRules(); return;
    case 'delgame': H = H.filter(g => String(g.id) !== v); break;
    default: return;
  }
  persist(); render();
}
function focusPhase() {
  const ph = view.querySelector('.phase');
  if (ph && ph.getBoundingClientRect().top < 56) ph.scrollIntoView({ block: 'start' });
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  if (el.tagName === 'A' && el.dataset.act === 'page') e.preventDefault();
  onAct(el);
});
document.addEventListener('change', e => { if (e.target.matches('input[type=checkbox][data-act]')) return; onInput(e.target, true); });
document.addEventListener('input', e => onInput(e.target, false));
function onInput(el, changed) {
  const k = el.dataset && el.dataset.in; if (!k) return;
  const i = Number(el.dataset.i), v = el.value;
  if (k === 'gq') { if (changed) return; gQuery = v; const pos = el.selectionStart; renderGlossary(); const n = view.querySelector('[data-in=gq]'); n.focus(); n.setSelectionRange(pos, pos); return; }
  if (k === 'page') { if (changed) { page = Number(v); save('aa.page', page); setTimeout(renderRules); } return; }
  if (!D) return;
  if (k === 'pname') D.players[i].name = v;
  if (k === 'pcustom') D.players[i].custom = v;
  if (k === 'plife') D.players[i].customLife = v;
  if (k === 'dname') D.dName = v;
  if (k === 'dlife') D.dLife = v;
  if (k === 'dthreat') D.dThreat = v;
  if (k === 'cwins') D.campaignWins = Number(v);
  if (k === 'cheroic') D.campaignHeroic = v === '1';
  persist();
  if (changed && ['dthreat', 'dlife', 'cwins', 'cheroic'].includes(k)) setTimeout(render);
}
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !modal.hidden) closeModal();
  if (location.hash === '#rules' && !e.target.closest('input,select,textarea')) {
    if (e.key === 'ArrowLeft' && page > 1) onAct({ dataset: { act: 'page', v: page - 1 } });
    if (e.key === 'ArrowRight' && page < 32) onAct({ dataset: { act: 'page', v: page + 1 } });
  }
});

render();
}
