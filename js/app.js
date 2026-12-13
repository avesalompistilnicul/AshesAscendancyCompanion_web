/* Ashes Ascendancy companion. Vanilla JS, screens routed on the URL hash, state in localStorage.
   Screen layout follows the Core Worlds helper: menu of big buttons, top bar with Back and Rules,
   checklists of step cards with ? buttons that open the rulebook page. */
{
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const load = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
const save = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } };

let G = load('aa.game', null);      // game in progress
let H = load('aa.history', []);     // finished games
let D = load('aa.draft', null);     // new game being configured
let page = load('aa.page', 1);      // rulebook page
let gTab = 'terms', gQuery = '', zoom = false, setupFilter = 'all';
const persist = () => { save('aa.game', G); save('aa.history', H); save('aa.draft', D); };

const MODES = {
  solo: { name: 'Solo', long: 'Solo vs the Dragonborn', sub: 'One Phoenixborn against a Dragonborn', players: 1, pve: true },
  coop: { name: 'Co-op', long: 'Co-op vs the Dragonborn', sub: 'Two Phoenixborn against one Dragonborn', players: 2, pve: true },
  pvp: { name: 'PvP', long: 'Player vs player', sub: 'Two Phoenixborn duel each other', players: 2, pve: false }
};
const PHASES = { dragon: 'Dragon', prepare: 'Prepare', turns: 'Turns', recovery: 'Recovery' };
const ROMAN = ['I', 'II', 'III'];
const pbData = id => PHOENIXBORN.find(p => p.id === id);
const dbData = id => DRAGONBORN.find(d => d.id === id);
/* ---------- symbols (tap for an explanation) ---------- */
const SYMBOLS = {
  main: ['Main action', 'img/sym/main.png', 'Paying this cost uses your main action for the turn. You get exactly one main action each turn, and you must take it (passing counts).', 12],
  side: ['Side action', 'img/sym/side.png', 'Paying this cost uses your side action for the turn. You get at most one side action each turn, before or after your main action.', 12],
  exhaust: ['Exhaust', 'img/sym/exhaust.png', 'Place 1 exhaustion token on this card. An exhausted card cannot attack, block, guard, counter or pay further exhaust costs until the token is removed in the recovery phase.', 12],
  discard: ['Discard', 'img/sym/discard.png', 'Discard cards from your hand equal to the number shown.', 12],
  basic: ['Basic / magic cost', 'img/sym/basic.png', 'Exhaust dice from your active pool to pay. A basic symbol can be paid with any die. A class or power symbol needs a die of that type, and a higher level die side can pay for a lower one.', 12],
  center: ['Center intent', 'img/sym/intent-center.png', 'This aspect, and every other center-icon aspect that can attack, attacks the opposing Phoenixborn.', 20],
  left: ['Left intent', 'img/sym/intent-left.png', 'Only this aspect attacks: it targets the leftmost opposing unit it can. If there is none, it attacks the Phoenixborn.', 20],
  right: ['Right intent', 'img/sym/intent-right.png', 'Only this aspect attacks: it targets the rightmost opposing unit it can. If there is none, it attacks the Phoenixborn.', 20],
  two: ['2-player side', 'img/sym/two-player.png', 'This icon marks the side of the Dragonborn card used when two Phoenixborn play together. Use the other side when playing solo.', 20],
  shield: ['Shield aspect', 'img/tokens/shield.webp', 'Aspects with the shield icon protect the Dragonborn: they block attackers aimed at it, and guard other aspects, left to right while unexhausted.', 16],
  dbasic: ['Basic dragon die face', 'img/dice/dragon-basic.webp', 'The basic face of a dragon die. When rolled for guarding, on this face the Dragonborn guards itself. On a behavior roll, take the actions listed for this symbol on the behavior card.', 7],
  dclass: ['Class dragon die face', 'img/dice/dragon-class.webp', 'The class face of a dragon die. On a behavior roll, take the actions listed for this symbol on the behavior card.', 7],
  dpower: ['Power dragon die face', 'img/dice/dragon-power.webp', 'The power face of a dragon die. On a behavior roll, take the actions listed for this symbol on the behavior card.', 7],
};
const symIcon = k => { const [t, src] = SYMBOLS[k]; return `<span class="sym plain" role="img" aria-label="${esc(t)}"><span style="-webkit-mask-image:url(${src});mask-image:url(${src})"></span></span>`; };
const sym = k => { const [t, src] = SYMBOLS[k]; const mono = src.endsWith('.png');
  return `<button type="button" class="sym${mono ? '' : ' full'}" data-act="sym" data-v="${k}" aria-label="${esc(t)} symbol: what it means">${mono ? `<span style="-webkit-mask-image:url(${src});mask-image:url(${src})"></span>` : `<img src="${src}" alt="">`}</button>`; };
const img = (src, alt = '', cls = '') => `<img src="${esc(src)}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ''} loading="lazy">`;
const tok = n => `<img src="img/tokens/${n}.webp" alt="" style="width:18px;height:18px;display:inline-block;vertical-align:-3px">`;
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const q = p => `<button class="qbtn" data-act="rule" data-v="${p}" aria-label="Rulebook page ${p}">?</button>`;
const sechead = (t, s, p) => `<div class="sechead"><div class="grow"><div class="t">${t}</div>${s ? `<div class="s">${s}</div>` : ''}</div>${p ? q(p) : ''}</div>`;
const grouphead = (t, crim) => `<div class="grouphead${crim ? ' crim' : ''}"><div class="t">${t}</div><div class="line"></div></div>`;
const big = (act, t, s, cls = '') => `<button class="bigbtn ${cls}" data-act="${act}"><span class="grow"><span class="bt">${t}</span>${s ? `<span class="bs" style="display:block">${s}</span>` : ''}</span><span class="chev" aria-hidden="true">›</span></button>`;
const goBtn = (to, t, s, cls = '') => big(`go" data-v="${to}`, t, s, cls);

function topbar(title, back, backLabel = 'Back') {
  return `<header class="topbar"><div class="in">
    <div class="tb-side">${back ? `<button class="tb-btn" data-act="go" data-v="${back}">‹ ${backLabel}</button>` : ''}</div>
    <h1>${esc(title)}</h1>
    <div class="tb-side right"><button class="tb-btn tb-sm" data-act="timing" aria-label="Advanced timing considerations">Timing</button><button class="tb-btn" data-act="rule" data-v="0">Rules</button></div></div></header>`;
}
const screen = (title, back, body, backLabel) => { app.innerHTML = topbar(title, back, backLabel) + `<main class="wrap"><div class="stack">${body}</div></main>`; };

/* ---------- main menu ---------- */
function renderHome() {
  const cont = G ? (() => {
    const m = MODES[G.mode];
    const vs = m.pve ? `vs ${G.dragon.name}` : G.players.map(p => p.pbName).join(' vs ');
    return goBtn('game', 'Continue game', `${esc(m.name)} ${esc(vs)} · ${G.stage === 'setup' ? 'setting up' : `round ${G.round}, ${PHASES[G.phase].toLowerCase()}`}`, 'flame');
  })() : `<button class="bigbtn dark" disabled><span class="grow"><span class="bt">Continue game</span><span class="bs" style="display:block">No saved game. Start a new game.</span></span></button>`;
  app.innerHTML = `<main class="wrap" style="padding-top:calc(14px + env(safe-area-inset-top))"><div class="stack">
    <div class="logo"><img src="img/art/title-art.webp" alt="Ashes Ascendancy"></div>
    <div class="subtitle-tag">Companion</div>
    <div class="menu-tiles stack">
      ${goBtn('new', 'New game', 'Solo or co-op vs the Dragonborn, or player vs player')}
      ${cont}
      ${goBtn('history', 'Games played', H.length ? `${plural(H.length, 'game')} recorded` : 'Results, Phoenixborn and who won', 'dark')}
      ${goBtn('rules', 'Rulebook', 'All 32 pages of the comprehensive rulebook', 'dark')}
      ${goBtn('glossary', 'Glossary', 'Terms and a turn summary', 'dark span2')}
    </div>
    <div class="center"><button class="tb-btn tb-sm" data-act="timing">Advanced timing</button></div>
    <p class="footer-note">Unofficial, fan-made helper for Ashes Ascendancy.<br>Ashes, its rulebook and artwork belong to Plaid Hat Games.<br>Your games are saved in this browser only.</p>
  </div></main>`;
}

/* ---------- new game ---------- */
function newDraft(mode) {
  const m = MODES[mode], old = D;
  const d = {
    mode, difficulty: old ? old.difficulty : 'standard', campaignWins: 0, campaignHeroic: false, dragon: 'scatha',
    dLife: dbData('scatha').life, dThreat: dbData('scatha').threat, dName: '',
    players: Array.from({ length: m.players }, (_, i) => {
      const p = { ...((old && old.players && old.players[i]) || { name: `Player ${i + 1}`, custom: '', customLife: 20 }), pb: '' }; // no Phoenixborn picked by default
      if (mode === 'solo' && (!p.name || p.name === 'Player 1')) p.name = 'Cioli';
      return p;
    })
  };
  return d;
}
const threatTokens = d => d.difficulty === 'heroic' ? 1 : d.difficulty === 'campaign' ? (d.campaignHeroic ? 1 : 0) + Number(d.campaignWins) : 0;
const tog = on => `<span class="tog">${on ? '✓' : ''}</span>`;

function renderNew() {
  if (!D || !MODES[D.mode]) { D = newDraft('solo'); persist(); }
  if (D.mode === 'solo' && D.players[0].name === 'Player 1') { D.players[0].name = 'Cioli'; persist(); }
  const m = MODES[D.mode];
  const steps = m.pve ? ['mode', 'players', 'dragon', 'difficulty'] : ['mode', 'players'];
  const si = Math.min(D.step || 0, steps.length - 1), step = steps[si], last = si === steps.length - 1;
  const names = { mode: 'Game mode', players: m.players > 1 ? 'Players' : 'Your Phoenixborn', dragon: 'Dragonborn', difficulty: 'Difficulty' };
  const dots = `<div class="wiz">${steps.map((k, i) => `<button class="wd ${i === si ? 'cur' : i < si ? 'ok' : ''}" data-act="wiz" data-v="${i}" ${i > si ? 'disabled' : ''} aria-current="${i === si}"><b>${i < si ? '✓' : i + 1}</b>${{ mode: 'Mode', players: m.players > 1 ? 'Players' : 'Player', dragon: 'Dragonborn', difficulty: 'Difficulty' }[k]}</button>`).join('')}</div>`;
  let body = '';
  if (step === 'mode') {
    body = sechead('Game mode', 'Pick a mode, then tap Next.', 3) + `<div class="stack tight">${Object.entries(MODES).map(([k, x]) => {
      const pics = k === 'solo' ? [PHOENIXBORN[0].portrait, DRAGONBORN[0].portrait] : k === 'coop' ? [PHOENIXBORN[1].portrait, DRAGONBORN[0].portrait] : [PHOENIXBORN[0].portrait, PHOENIXBORN[1].portrait];
      return `<button class="panel selcard ${D.mode === k ? 'on' : 'off'}" data-act="mode" data-v="${k}" aria-pressed="${D.mode === k}">
        <span class="art pair">${pics.map(src => img(src, '')).join('')}</span>
        <span class="txt"><span class="tt" style="display:block">${x.long}</span><span class="ts">${x.sub}</span></span>${tog(D.mode === k)}</button>`;
    }).join('')}</div>`;
  } else if (step === 'players') {
    body = sechead(names.players, m.players > 1 ? 'Each player picks a Phoenixborn.' : 'Pick your Phoenixborn.', 4) + D.players.map((p, i) => `<div class="panel stack tight">
      <div class="field"><label for="pn${i}">${m.players > 1 ? `Player ${i + 1} name` : 'Your name'}</label><input id="pn${i}" data-in="pname" data-i="${i}" value="${esc(p.name)}" autocomplete="off"></div>
      <div class="row pbrow">${PHOENIXBORN.map(pb => { const taken = D.players.some((o, j) => j !== i && o.pb === pb.id); return `<button class="chal pbt ${p.pb === pb.id ? 'sel' : ''}${taken ? ' taken' : ''}" data-act="pickpb" data-i="${i}" data-v="${pb.id}" aria-pressed="${p.pb === pb.id}" ${taken ? 'disabled' : ''}>${img(pb.portrait, '')}<div class="tt">${esc(pb.name.split(' ')[0])}</div><div class="ts">${taken ? 'Taken' : esc(pb.name.split(' ').slice(1).join(' '))}</div></button>`; }).join('')}
        <button class="chal pbt ${p.pb === 'other' ? 'sel' : ''}" data-act="pickpb" data-i="${i}" data-v="other" aria-pressed="${p.pb === 'other'}"><span class="oth">+</span><div class="tt">Other</div><div class="ts">Expansion</div></button></div>
      ${p.pb === 'other' ? `<div class="field"><label for="pc${i}">Phoenixborn name</label><input id="pc${i}" data-in="pcustom" data-i="${i}" value="${esc(p.custom)}"></div>` : ''}</div>`).join('');
  } else if (step === 'dragon') {
    body = sechead('Dragonborn', 'Your shared enemy.', 6) + `<div class="stack tight">
      ${DRAGONBORN.map(d => `<button class="panel selcard ${D.dragon === d.id ? 'on' : 'off'}" data-act="pickdb" data-v="${d.id}" aria-pressed="${D.dragon === d.id}">
        ${img(d.portrait, d.name, 'art')}<span class="txt"><span class="tt" style="display:block">${esc(d.name)}</span><span class="ts">${esc(d.title)}</span></span>${tog(D.dragon === d.id)}</button>`).join('')}
      <button class="panel selcard ${D.dragon === 'other' ? 'on' : 'off'}" data-act="pickdb" data-v="other" aria-pressed="${D.dragon === 'other'}"><span class="txt" style="padding-left:14px"><span class="tt" style="display:block">Other Dragonborn</span><span class="ts">From an expansion</span></span>${tog(D.dragon === 'other')}</button></div>
      ${D.dragon === 'other' ? `<div class="field"><label for="dn">Dragonborn name</label><input id="dn" data-in="dname" value="${esc(D.dName)}"></div>` : ''}
      <div class="field"><label for="dt">Threat value</label><input id="dt" type="number" inputmode="numeric" min="1" data-in="dthreat" value="${esc(D.dThreat)}"></div>
      <p class="small muted" style="margin:0">${m.players === 2 ? `Two players use the ${sym('two')} 2-player side of the Dragonborn card: check its threat value there.` : 'Value from the 1-player side of the card.'}</p>`;
  } else {
    const tokens = threatTokens(D);
    const diffImg = { standard: 'img/dice/dragon-basic.webp', heroic: 'img/tokens/threat.webp', campaign: 'img/dice/dragon-class.webp' };
    body = sechead('Difficulty', 'Threat tokens raise the Dragonborn’s threat value.', 9) + `
      <div class="row">${DIFFICULTY.map(x => `<button class="chal ${D.difficulty === x.id ? 'sel' : ''}" data-act="pickdiff" data-v="${x.id}" aria-pressed="${D.difficulty === x.id}">
        ${img(diffImg[x.id], '')}<div class="tt">${x.name}</div><div class="ts">${x.id === 'campaign' ? '+1 per win' : x.note}</div></button>`).join('')}</div>
      ${D.difficulty === 'campaign' ? `<div class="grid2"><div class="field"><label for="cw">Games won so far</label>
          <select id="cw" data-in="cwins">${[0, 1, 2].map(n => `<option ${Number(D.campaignWins) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
          <div class="field"><label for="ch">Campaign</label><select id="ch" data-in="cheroic"><option value="0">Standard</option><option value="1" ${D.campaignHeroic ? 'selected' : ''}>Heroic</option></select></div></div>` : ''}
      <div class="chips"><span class="chip">${tok('threat')} ${plural(tokens, 'threat token')}</span><span class="chip ice">Threat value ${Number(D.dThreat) + tokens}</span></div>`;
  }
  const summary = si > 0 ? `<div class="chips">${[m.long, si > 1 ? D.players.map(p => pbOf(p).name).join(' & ') : '', si > 2 ? (dbData(D.dragon) || { name: D.dName || 'Dragonborn' }).name : ''].filter(Boolean).map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>` : '';
  const blocked = step === 'players' && D.players.some(p => !p.pb);
  const nav = `${blocked ? '<p class="small muted center" style="margin:0">Pick a Phoenixborn for each player to continue.</p>' : ''}<div class="wiznav">
      ${si > 0 ? `<button class="bigbtn dark center" data-act="wiz" data-v="${si - 1}"><span class="bt">‹ Back</span></button>` : ''}
      ${last ? `<button class="bigbtn flame center" data-act="begin" ${blocked ? 'disabled' : ''}><span class="bt">Begin setup</span></button>` : `<button class="bigbtn flame center${si === 0 ? ' span2' : ''}" data-act="wiz" data-v="${si + 1}" ${blocked ? 'disabled' : ''}><span class="bt">Next ›</span></button>`}</div>
    ${last && G ? '<p class="small muted center" style="margin:0">Starting replaces the game in progress.</p>' : ''}`;
  screen('New game', 'home', `${dots}${summary}${body}${nav}`, 'Menu');
  if (si > 0) { const bb = app.querySelector('.topbar .tb-btn'); bb.dataset.act = 'wiz'; bb.dataset.v = si - 1; bb.textContent = '‹ Back'; }
}

function pbOf(p) {
  if (p.pb === 'other') return { name: p.custom || 'Phoenixborn', life: Number(p.customLife) || 20, art: 'img/art/scatha-feathers.webp' };
  const pb = pbData(p.pb);
  return pb ? { ...pb, art: pb.portrait } : { name: 'Phoenixborn', life: 20, art: 'img/art/scatha-feathers.webp' };
}
function beginGame() {
  if (D.players.some(p => !p.pb)) return;
  const m = MODES[D.mode], tokens = threatTokens(D), d = dbData(D.dragon);
  G = {
    id: Date.now(), mode: D.mode, difficulty: m.pve ? D.difficulty : null, campaignWins: Number(D.campaignWins), campaignHeroic: D.campaignHeroic,
    players: D.players.map(p => { const pb = pbOf(p); return { name: p.name || 'Player', pb: p.pb, pbName: pb.name, art: pb.art, life: pb.life, wounds: 0 }; }),
    dragon: m.pve ? { id: D.dragon, name: d ? d.name : (D.dName || 'Dragonborn'), art: d ? d.portrait : 'img/art/scatha-feathers.webp', life: Number(D.dLife) || 30,
      baseThreat: Number(D.dThreat) || 4, tokens, wounds: 0, spell: 0, stamina: m.players === 2 ? 3 : 2 } : null,
    stage: 'setup', setup: {}, round: 1, phase: 'prepare', checks: {}, first: null, tokenPlayer: 0, t: null, started: Date.now()
  };
  setupFilter = 'all';
  persist(); go('setup');
}

/* ---------- game hub ---------- */
function renderGame() {
  if (!G) return go('home');
  const m = MODES[G.mode], steps = setupSteps(G), done = steps.filter((_, i) => G.setup[i]).length;
  const vs = m.pve ? `${G.players.map(p => esc(p.pbName)).join(' & ')} vs ${esc(G.dragon.name)}` : G.players.map(p => `${esc(p.name)} (${esc(p.pbName)})`).join(' vs ');
  const diff = G.difficulty ? DIFFICULTY.find(x => x.id === G.difficulty).name : '';
  const faces = [...G.players.map(p => p.art), ...(G.dragon ? [G.dragon.art] : [])].map(s => `<span class="who">${img(s, '')}</span>`).join('');
  screen('Game', 'home', `
    <div class="panel t-ember stack tight">
      <div class="row">${faces}</div>
      <div class="title t-l">${vs}</div>
      <div class="chips"><span class="chip">${esc(m.long)}</span>${diff ? `<span class="chip ice">${diff}</span>` : ''}${G.dragon ? `<span class="chip">${tok('threat')} Threat ${G.dragon.baseThreat + G.dragon.tokens}</span>` : ''}</div>
    </div>
    ${goBtn('setup', 'Setup checklist', `${done} of ${steps.length} steps done`, done === steps.length ? 'dark' : '')}
    ${goBtn('play', 'Turn tracker', G.stage === 'setup' ? 'Round 1 starts with the prepare phase' : `Round ${G.round} · ${PHASES[G.phase]} phase`, done === steps.length || G.stage !== 'setup' ? 'flame' : 'dark')}
    ${big('endgame', 'End game', 'Record the result or abandon the game', 'dark')}`, 'Menu');
}

/* ---------- setup ---------- */
function setupSteps(g) {
  const m = MODES[g.mode];
  const per = fn => g.players.map(p => fn(p, pbData(p.pb))).join('');
  const who = p => g.players.length > 1 ? `<b>${esc(p.name)}</b> (${esc(p.pbName)})` : `<b>${esc(p.pbName)}</b>`;
  const A = g.players.length > 1 ? 'Each player' : 'You';
  const s = [];
  const P = (t, d, p) => s.push({ a: 'player', who: A, t, d, p });
  P('Choose a deck', 'Preconstructed, or 30 cards (max 3 copies of a card) and 10 dice.' + per((p, pb) => pb ? `<details><summary>${who(p)}: ${esc(pb.deck.name)}</summary><ul>${pb.deck.cards.map(c => `<li>${esc(c)}</li>`).join('')}</ul><div>Dice: 10 × ${esc(pb.dice)}</div></details>` : ''), 26);
  P('Place your Phoenixborn in your play area', per((p, pb) => `<div>${who(p)}: life ${p.life}${pb ? ` · battlefield ${pb.battlefield} · spellboard ${pb.spellboard}` : ''}</div>`), 8);
  P('Place your conjuration pile face down', 'Copies of each conjured card equal to its conjuration limit.' + per((p, pb) => pb ? `<div>${who(p)}: ${pb.deck.conjurations.map(esc).join(', ')}</div>` : ''), 8);
  P('Place dice power reference cards', 'One for each dice type you use, plus a phases of play card if needed.' + `<div class="vis">${per((p, pb) => pb ? `${img(`img/dice/${pb.dice}.webp`, pb.dice)}<span>${who(p)}: ${esc(pb.dice)}</span>` : '')}</div>`, 8);
  P('Put all ten dice in your exhausted pool', 'To the right of your dice power reference cards.', 8);
  P('Choose your First Five', 'Five different cards as your starting hand, at most one Phoenixborn unique card. Shuffle the rest into a face-down draw pile.', 8);
  s.push({ a: 'table', who: 'Table', t: 'Put the tokens within reach', d: `<div class="vis">${tok('wound')} Wound ${tok('exhaustion')} Exhaustion ${tok('status')} Status</div>`, p: 8 });
  if (m.pve) {
    const d = g.dragon, th = d.baseThreat + d.tokens, two = g.players.length === 2;
    const DB = (t, dd, p = 9) => s.push({ a: 'dragon', who: 'Dragonborn', t, d: dd, p });
    DB(`Collect all of ${esc(d.name)}’s cards`, 'Dragonborn, behaviour, ready spells, aspects and any conjured cards.');
    DB('Place the dragon board in the play area');
    DB(`Place ${esc(d.name)} on the dragon board`, two ? `Use the ${sym('two')} <b>2-player</b> side.` : 'Use the <b>1-player</b> side (no 2-player icon).');
    DB(d.tokens ? `Add ${plural(d.tokens, 'threat token')}` : 'No threat tokens', `<div class="vis">${tok('threat')}<span>Threat value is now <b>${th}</b>.</span></div>`);
    DB('Place the behaviour card on the dragon board', '', 7);
    DB('Stack the ready spells on the dragon board', 'In order, with Ready Spell I on top.');
    DB(`Place ${th} random face-down aspects ${two ? 'on each of two battlefields' : 'on its battlefield'}`, `Left to right, starting with a 1-blood aspect and alternating 1- and 2-blood.${two ? ' One full battlefield faces each player.' : ''}`);
    DB('Make the draw pile with the stamina card', `Shuffle the remaining aspects. Put the stamina card at the bottom with <b>Stamina ${two ? 3 : 2}</b> at the top, then place the pile on the dragon board.`);
    DB('Set all 5 dragon dice to basic', `<div class="vis">${img('img/dice/dragon-basic.webp', 'Basic')}<span>In the dragon board’s active pool.</span></div>`);
    const dd = dbData(d.id);
    DB('Make Dragonborn conjuration piles', dd && !dd.conjured ? `${esc(d.name)} has no conjured cards in the Starter Set: skip this.` : 'One pile for each of its battlefields, with copies equal to each card’s conjuration limit.');
  }
  return s;
}
function stepCard(st, k, done) {
  return `<div class="${st.a === 'dragon' ? 'parch' : 'panel'} step ${done ? 'done' : ''}" role="button" tabindex="0" data-act="tog" data-k="${k}" aria-pressed="${!!done}">
    <span class="chk">✓</span>
    <div class="body"><span class="actor ${st.a}">${esc(st.who)}</span><div class="stitle">${st.t}</div>${st.d ? `<div class="sdetail">${st.d}</div>` : ''}</div>
    ${st.p ? q(st.p) : ''}</div>`;
}
function renderSetup() {
  if (!G) return go('home');
  const pve = MODES[G.mode].pve, steps = setupSteps(G);
  const pages = pve ? [['players', 'Player setup'], ['dragon', 'Dragonborn setup']] : [['players', 'Player setup']];
  const pi = Math.min(G.setupPage || 0, pages.length - 1), [pk, pt] = pages[pi], last = pi === pages.length - 1;
  const mine = steps.map((st, i) => [st, i]).filter(([st]) => (st.a === 'dragon') === (pk === 'dragon'));
  const done = mine.filter(([, i]) => G.setup[i]).length;
  const dots = pages.length > 1 ? `<div class="wiz">${pages.map(([, t], i) => { const all = steps.map((st, j) => [st, j]).filter(([st]) => (st.a === 'dragon') === (i === 1)); const ok = all.every(([, j]) => G.setup[j]);
    return `<button class="wd ${i === pi ? 'cur' : ok ? 'ok' : ''}" data-act="spage" data-v="${i}" aria-current="${i === pi}"><b>${ok && i !== pi ? '✓' : i + 1}</b>${t}</button>`; }).join('')}</div>` : '';
  const nav = `<div class="wiznav">${pi > 0 ? `<button class="bigbtn dark center" data-act="spage" data-v="${pi - 1}"><span class="bt">‹ Back</span></button>` : ''}
    ${last ? `<button class="bigbtn ${done === mine.length ? 'flame' : 'dark'} center${pi === 0 ? ' span2' : ''}" data-act="startplay"><span class="bt">Start round 1</span></button>` : `<button class="bigbtn flame center" data-act="spage" data-v="${pi + 1}"><span class="bt">Next: ${pages[pi + 1][1]} ›</span></button>`}</div>`;
  screen('Setup', 'game', `${dots}
    <div class="toolsrow"><div class="grow"><div class="small muted">${pt}: ${done} of ${mine.length} checked · tap a step to tick it</div><div class="progress" style="margin-top:6px"><div style="width:${(done / mine.length) * 100}%"></div></div></div>
      <button class="smallbtn checkall" data-act="checkall" data-v="${pk}">${done === mine.length ? 'Uncheck all' : 'Check all'}</button></div>
    <div class="stack tight">${mine.map(([st, i]) => stepCard(st, `s${i}`, G.setup[i])).join('')}</div>
    ${nav}`, 'Game');
  if (pi > 0) { const bb = app.querySelector('.topbar .tb-btn'); bb.dataset.act = 'spage'; bb.dataset.v = pi - 1; bb.textContent = '‹ Back'; }
}

/* ---------- turn tracker ---------- */
const phaseList = g => MODES[g.mode].pve ? ['dragon', 'prepare', 'turns', 'recovery'] : ['prepare', 'turns', 'recovery'];
const sideName = (g, s) => s === 'dragon' ? g.dragon.name : s === 'players' ? (g.players.length > 1 ? 'Phoenixborn players' : g.players[0].name) : g.players[Number(s[1])].name;

function roundPanel() {
  const d = G.dragon;
  const rows = d ? `
    <div class="dmeta"><span class="chip ice">${tok('threat')} Threat ${d.baseThreat + d.tokens}</span>
      <button class="chip red" data-act="stamina" title="The Dragonborn’s draw pile became empty">${d.stamina > 0 ? `Stamina ${d.stamina} −` : 'Fatigued'}</button></div>` : '';
  const first = G.first ? sideName(G, G.first) : 'not chosen yet';
  return `<div class="panel t-ember stack tight">
    <div class="row"><div class="grow"><div class="title t-xl" style="color:var(--ember)">Round ${G.round}</div>
      <div class="small">${tok('first-player')} First player: <b>${esc(first)}</b></div></div><button class="smallbtn" data-act="endgame">End game</button>${q(10)}</div>
    ${rows}</div>`;
}
function phaseBar() {
  const ph = phaseList(G), cur = ph.indexOf(G.phase);
  return `<div class="phasebar">${ph.map((p, i) => {
    const skip = p === 'dragon' && G.round === 1;
    return `<button class="${p === G.phase ? 'cur' : i < cur ? 'ok' : ''} ${skip ? 'skip' : ''}" data-act="phase" data-v="${p}" ${skip ? 'disabled' : ''} aria-current="${p === G.phase}"><b>${i + 1}</b>${PHASES[p]}</button>`;
  }).join('')}</div>`;
}
function checkSteps(key, items) {
  return `<div class="stack tight">${items.map((it, i) => { const k = `${G.round}-${key}-${i}`; return stepCard(it, `c${k}`, G.checks[k]); }).join('')}</div>`;
}
function renderPlay() {
  if (!G) return go('home');
  if (G.stage === 'setup') { G.stage = 'play'; persist(); }
  screen('Turn tracker', 'game', `${roundPanel()}${phaseBar()}${phaseBody()}`, 'Game');
}

function phaseBody() {
  const pve = MODES[G.mode].pve, two = G.players.length === 2, A = two ? 'Each player' : 'You';
  if (G.phase === 'dragon') {
    const d = G.dragon, th = d.baseThreat + d.tokens;
    const D_ = (t, dd) => ({ a: 'dragon', who: d.name, t, d: dd, p: 10 });
    return `${sechead('1 · Dragon phase', 'The Dragonborn powers up. Skipped in round 1.', 10)}${checkSteps('dragon', [
      D_('Cleanse', 'Discard all cards it controls but does not own.'),
      D_('Gain status', `1 status token on ${esc(d.name)} for each face-up aspect. Refill each face-up aspect’s status ability up to its circles.`),
      D_('Replenish aspects', `Add face-down aspects until ${two ? 'each battlefield has' : 'its battlefield has'} <b>${th}</b> aspects (face up or down).${two ? ' One at a time, alternating battlefields.' : ''}`),
      D_('Progress the ready spell', 'Resolve the Progress box of its current ready spell.')
    ])}${big('nextphase', 'Next: prepare phase', '', 'flame')}`;
  }
  if (G.phase === 'prepare') {
    if (G.round === 1 && pve && !two && !G.first) { G.first = 'players'; persist(); }
    const pick = G.round === 1 && (two || !pve) ? `<div class="panel t-ice stack tight">${sechead('Who goes first?', pve ? 'Whoever rolled the most basic symbols chooses which Phoenixborn player takes the first player token. Ties re-roll.' : 'Whoever rolled the most basic symbols chooses who goes first. Ties re-roll.', 10)}
      <div class="seg full">${G.players.map((p, i) => pve ? `<button class="${G.first === 'players' && G.tokenPlayer === i ? 'on' : ''}" data-act="first" data-v="players" data-i="${i}">${esc(p.name)}</button>` : `<button class="${G.first === 'p' + i ? 'on' : ''}" data-act="first" data-v="p${i}">${esc(p.name)}</button>`).join('')}</div></div>` : '';
    const P_ = (t, d) => ({ a: 'player', who: A, t, d, p: 10 });
    return `${sechead(`${pve ? 2 : 1} · Prepare phase`, pve ? 'The Dragonborn skips these steps.' : 'Both players at the same time.', 10)}${checkSteps('prepare', [
      P_('Roll dice', 'Roll all dice in your exhausted pool: this is your active pool.'),
      P_('Discard cards', 'You may discard any number of cards from your hand.'),
      P_('Draw up to 5 cards', 'Fatigue: 1 wound on your Phoenixborn for each card you could not draw (players alternate, starting with the first player).')
    ])}${pick}${G.first ? big('nextphase', 'Next: player turns', '', 'flame') : '<button class="bigbtn dark center" disabled><span class="bt">Choose who goes first</span></button>'}`;
  }
  if (G.phase === 'recovery') {
    const passTxt = pve ? (G.first === 'dragon' ? `${esc(G.dragon.name)} passes the first player token to ${esc(G.players[G.tokenPlayer].name)}.` : `Pass the first player token to ${esc(G.dragon.name)}${two ? ', pointing it toward your teammate' : ''}.`) : 'Pass the first player token to the other player.';
    const P_ = (t, d, a = 'player', w = A) => ({ a, who: w, t, d, p: 11 });
    return `${sechead(`${pve ? 4 : 3} · Recovery phase`, 'Everyone at the same time.', 11)}${checkSteps('recovery', [
      P_('Recover', `Remove wounds from each unit you control equal to its recover value.${pve ? ' Aspects do not recover.' : ''}`),
      P_('Remove exhaustion', 'Remove 1 exhaustion token from each card you control. Rotate your Phoenixborn upright.'),
      P_('Exhaust dice', 'Dice on cards go to their owners’ exhausted pools. Move any number of active dice to your exhausted pool.'),
      P_('End of round', `Resolve “end of round” effects, starting with the first player. ${passTxt} Then end effects that last “until…”.`, 'table', 'Table')
    ])}${big('nextround', `Start round ${G.round + 1}`, pve ? (G.first === 'dragon' ? 'The players will go first' : `${esc(G.dragon.name)} will go first`) : '', 'flame')}`;
  }
  return turnsBody();
}

/* player turns */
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
function ensureTurns() { if (!G.t) G.t = { n: 0, streak: 0, log: [], cur: freshTurn(sides()[0]), prev: null }; }

const MAIN = [['pay', 'Pay a main action cost', 'Play or activate a card', 'main'], ['attack', 'Attack', 'A Phoenixborn or a unit'], ['pass', 'Pass', 'Do nothing']];
const SIDE = [['pay', 'Pay a side action cost', 'Play or activate a card', 'side'], ['dice', 'Dice power', 'Exhaust a power die'], ['meditate', 'Meditate', 'Discard to set a die'], ['none', 'None', 'Skip it']];
const actLabel = ([, l, , s]) => s ? `Pay a ${symIcon(s)} cost` : l;
function actGrid(act, k, kind) {
  const list = kind === 'main' ? MAIN : SIDE;
  return `<div class="actiongrid">${list.map(o => { const on = act[kind] === o[0];
    return `<button class="actbtn ${on ? 'sel' : ''}" aria-pressed="${on}" data-act="pickact" data-t="${kind}" data-k="${k}" data-v="${o[0]}"><span class="at">${actLabel(o)}${on ? ' <span class="okmark" aria-label="done">✓</span>' : ''}</span><span class="ac">${on ? 'Done · tap to undo' : o[2]}</span></button>`; }).join('')}</div>`;
}
function openAct(kind, k, v) {
  const act = G.t.cur.acts[k], o = (kind === 'main' ? MAIN : SIDE).find(x => x[0] === v);
  const hint = kind === 'main' ? mainHint(v) : sideHint(v, act.p);
  if (!hint) { act[kind] = v; persist(); render(); return; }
  openModal(o[1], `${hint}<div class="grid2" style="margin-top:14px"><button class="bigbtn dark center" data-act="closemodal"><span class="bt">Cancel</span></button>
    <button class="bigbtn flame center" data-act="actdone" data-t="${kind}" data-k="${k}" data-v="${v}"><span class="bt">Done</span></button></div>`, 'dialog', false);
}

// Blocking rules (rulebook p16). vsDragon: the Dragonborn defends; else a Phoenixborn player defends.
const blocking = vsDragon => `<details class="timing blk"><summary>Blocking</summary>${vsDragon ? `
  <p><b>Attack on the Dragonborn:</b> For each attacker, the Dragonborn will declare one unexhausted shield aspect ${sym('shield')} to block that attacker, as able, assigning blockers from left to right. The Dragonborn will not declare non-shield aspects as blockers unless forced to by a card’s effect.</p>
  ${G && G.players.length === 2 ? '<p class="small muted">Two players: only shield aspects opposing the attacking player will block.</p>' : ''}
  <p><b>Attack on an aspect:</b> The Dragonborn may declare a guard if the attacked aspect is not a shield aspect. It will declare the leftmost unexhausted shield aspect as a guard, if able. If it cannot, it rolls 1 basic dragon die: on ${sym('dbasic')} the Dragonborn declares itself as a guard; on any other symbol it declares no guard. Unlike a Phoenixborn, the Dragonborn can guard any number of times per round.</p>
  ${G && G.players.length === 2 ? '<p class="small muted">Two players: only shield aspects on the same battlefield as the attacked aspect will guard.</p>' : ''}
  <p><b>Attack on a non-aspect unit:</b> The Dragonborn will not declare a guard.</p>` : `
  <p><b>Attack on a Phoenixborn:</b> For each attacker, the defending player may declare one unexhausted unit they control to block that attacker.</p>
  <p><b>Attack on a unit:</b> The defending player may declare their Phoenixborn or one unexhausted unit they control with the Unit Guard ability to guard against that attacker. A Phoenixborn can only guard once per round, but may guard even if it is exhausted. Rotate it 90º to show it cannot guard again this round.</p>
  ${MODES[G.mode].pve && G.players.length === 2 ? '<p class="small muted">Two players: when the Dragonborn attacks, only the opposing player may declare blockers or a guard.</p>' : ''}`}
  <p class="small muted">A blocker or guard must counter, if unexhausted. ${q(16)}</p></details>`;
const attackTiming = () => `<details class="timing"><summary>Timing</summary>
  <p>Attackers are declared simultaneously, followed by any effects that trigger when and after units are declared as attackers. Then, blockers/guards are declared simultaneously, followed by any effects that trigger when and after units are declared as blockers/guards.</p>
  <p>If an attacker, blocker, or guard leaves play or becomes exhausted prior to its battle resolving, resolve as follows:</p>
  <ul><li><b>Attacker leaves play or becomes exhausted:</b> No battle occurs. The defender neither counters nor exhausts, and a guarding Phoenixborn is rotated upright again.</li>
  <li><b>Blocker/guard leaves play:</b> The attacker will resolve a battle with the original target of its attack.</li>
  <li><b>Blocker/guard becomes exhausted:</b> The attacker will resolve a battle with the blocker/guard, but that blocker/guard cannot counter.</li>
  <li><b>Units that deal damage to each other</b> (most commonly when attacking and countering) deal damage simultaneously. The Active Player then chooses which damage to resolve first.</li>
  <li><b>Attacker ends up with no valid target:</b> The battle resolves without dealing damage. An exhaustion token is placed on the attacker as normal.</li></ul>
  <p class="small muted">Rulebook page 24, Advanced Timing Considerations. ${q(24)}</p></details>`;
const TIMING_ALL = `<div class="stack tight timingall">
  <p class="small muted">Rulebook page 24. These rulings cover uncommon situations; you will rarely need them.</p>
  <details><summary>Discarding cards</summary><p>When a card in play is discarded or otherwise removed from play, set it aside along with any cards underneath it. After resolving any triggered effects, return any tokens on these cards to the supply, discard the cards that are underneath, and place that card in its final destination. When discarded, cards that began in a conjuration pile return to that conjuration pile. All other cards go to their owners’ discard piles.</p></details>
  <details><summary>Effects with the same trigger timing</summary><p>If players have 1 or more responses to the same triggering game event, each player (starting with the Active Player, the player whose turn it is) has one opportunity to play any cards and activate any effects they wish to in response to that trigger, resolving them one at a time and then passing the opportunity to another player of their choice that has not already had the opportunity.</p></details>
  <details><summary>“When” and “after” effects</summary><p>Some effects occur “when” a game event occurs. Complete the triggering game event and then resolve the triggered effect along with any other effects with the same trigger timing. After all “when” effects are fully resolved, “after” effects can trigger.</p><p class="small muted">Example: an Anchornaut that deals 1 damage when it comes into play resolves that damage first. Only then could an opponent play Ice Trap (“after a unit comes into play”) to destroy it.</p></details>
  <details><summary>Attack resolution</summary>${attackTiming().replace(/^<details class="timing"><summary>Timing<\/summary>/, '').replace(/<\/details>$/, '')}</details>
</div>`;
function mainHint(a) {
  const pve = MODES[G.mode].pve, two = G.players.length === 2;
  if (a === 'pay') return `<div class="hint row" style="align-items:flex-start"><span class="grow">Play a card from your hand, or activate one in play, whose cost has ${sym('main')}. Costs can also include ${sym('side')} ${sym('exhaust')} ${sym('discard')} and magic ${sym('basic')}. Tap a symbol to see what it means.</span>${q(12)}</div>`;
  if (a === 'pass') return `<div class="hint">Your main action is to do nothing. You may still take a side action.${pve ? ' If face-down aspects oppose you, <b>raise 1 basic dragon die one level</b>.' : ''}</div>`;
  if (a !== 'attack') return '';
  if (!pve) return `<div class="hint row" style="align-items:flex-start"><ol class="grow">
    <li><b>Declare attackers:</b> any number against a Phoenixborn, one against a unit.</li>
    <li><b>Opponent responds:</b> one blocker per attacker, or one guard (their Phoenixborn once per round, or a Unit Guard unit).</li>
    <li><b>Battle:</b> attackers deal their attack. Blockers and guards must counter; the target may choose to. Exhaust every unit that attacked or countered.</li></ol>${q(16)}</div>${blocking(false)}${attackTiming()}`;
  return `<div class="hint row" style="align-items:flex-start"><ol class="grow">
    <li><b>Target</b> ${esc(G.dragon.name)} or an aspect${two ? ' on either battlefield' : ''}: any number of attackers against the Dragonborn, one against an aspect.</li>
    <li><b>Vs the Dragonborn:</b> it blocks each attacker with an unexhausted shield aspect ${sym('shield')}, left to right${two ? ', only those opposing the attacker' : ''}.</li>
    <li><b>Vs a non-shield aspect:</b> the leftmost unexhausted shield aspect guards. If none can, roll 1 basic dragon die: on ${sym('dbasic')} the Dragonborn guards itself.</li>
    <li><b>Battle:</b> aspects always counter if unexhausted and never exhaust from countering.</li>
    <li>A destroyed or discarded aspect puts wounds equal to its <b>blood</b> on the Dragonborn.</li></ol>${q(16)}</div>${blocking(true)}${attackTiming()}`;
}
function sideHint(a, p) {
  if (a === 'pay') return `<div class="hint">Play or activate a card whose cost has ${sym('side')}. Tap the symbol to see what it means.</div>`;
  if (a === 'dice') {
    const pb = pbData(G.players[p].pb), die = pb && DICE.find(x => x.id === pb.dice);
    return `<div class="hint row" style="align-items:flex-start"><span class="grow">Exhaust a die from your active pool showing its power symbol. Then check the <b>dice power reference card</b> for that die type and resolve its effect.${die ? `<div class="vis">${img(`img/dice/${die.id}.webp`, die.name)}<span class="grow">Your Phoenixborn uses the <b>${die.name}</b> dice power reference card.</span></div>` : ''}</span>${q(29)}</div>`;
  }
  if (a === 'meditate') return `<div class="hint row" style="align-items:flex-start"><span class="grow">Discard cards from your hand, the top of your draw pile or ready spells from your spellboard, one at a time. For each, change a die in your active pool to any side.</span>${q(19)}</div>`;
  return '';
}
function playerPanel(act, k) {
  const p = G.players[act.p];
  return `<div class="panel stack tight">
    <div class="who">${img(p.art, '')}<div class="grow"><div class="nm">${esc(p.name)}</div><div class="sb">${esc(p.pbName)}</div></div>${q(11)}</div>
    ${grouphead(`${sym('main')} Main action · required`)}
    ${actGrid(act, k, 'main')}
    ${grouphead(`${sym('side')} Side action · optional`)}
    ${actGrid(act, k, 'side')}
  </div>`;
}
function dragonPanel(cur) {
  const d = G.dragon, two = G.players.length === 2, st = cur.subs[cur.sub], vs = G.players[st.vs];
  const bf = two ? `the battlefield opposing ${esc(vs.name)}` : 'the Dragonborn’s battlefield';
  const note = t => `<p class="small muted">${t}</p>`;
  const attackHow = `<details><summary>Attack</summary><p>When the Dragonborn is instructed to Attack, look at either the leftmost unit that can attack, or another unit if specified. Declare the target and attacker(s) by using this unit’s intent icon:</p>
        <ul><li>${sym('center')} <b>Center:</b> This unit and all other aspects with the center icon that can attack will target and attack the opposing player’s Phoenixborn.</li>
        <li>${sym('left')} ${sym('right')} <b>Left/Right:</b> Only this unit will target and attack the opposing player’s leftmost or rightmost unit that it can target, respectively. If no unit can be targeted, the attack targets the opposing player’s Phoenixborn.</li>
        <li><b>None:</b> If this unit is an aspect, it cannot be declared as an attacker. If it is not an aspect, only this unit will target and attack the opposing player’s Phoenixborn.</li></ul>
        ${blocking(false)}${attackTiming()}</details>`;
  const revealHow = `<details><summary>Reveal</summary><p>When the Dragonborn is instructed to Reveal, flip over its leftmost face down aspect. If the revealed aspect has a status ability, it comes into play with status tokens on it equal to the number of circles over the ability text.</p></details>`;
  let body;
  if (st.step === 'status') {
    body = `${grouphead('1 · Resolve Status Abilities', true)}
      <div class="hint"><p>At the start of the Dragonborn’s turn, it resolves all status (green box) abilities on cards it controls, starting with its own card, and then its aspects from left to right.</p>
        ${note(`Use ${bf}${two ? ' only' : ''}. Face down aspects are not in play, so they do nothing.`)}
        ${note('Status abilities usually work by removing a status token from their card. So only cards with status tokens on them (the Dragonborn or its aspects) will normally do anything: if there are none, skip this step.')}</div>
      <div class="hint"><p>If at any time the active pool contains no basic dice, place 1 status token on the Dragonborn, then set all dragon dice to their basic sides.</p></div>
      <button class="bigbtn parchbtn center" data-act="dstep" data-v="q"><span class="bt">Done</span></button>`;
  } else if (st.step === 'q') {
    body = `${grouphead('2 · Determine Behavior', true)}
      <div class="hint"><p>Following the instructions on its behavior card, the Dragonborn will either roll a dragon die, Attack with a face up aspect, or Pass.</p></div>
      <div style="font-weight:700">Are there one or more face down aspects on ${bf}?</div>
      <div class="grid2"><button class="bigbtn center" data-act="dstep" data-v="roll"><span class="bt">Yes</span></button><button class="bigbtn parchbtn center" data-act="dstep" data-v="none"><span class="bt">No</span></button></div>`;
  } else if (st.step === 'roll') {
    body = `${grouphead('2 · Determine Behavior: Roll', true)}
      <div class="hint"><p>If there are one or more face down aspects on the Dragonborn’s battlefield, the Dragonborn will roll 1 basic dragon die and take the corresponding main/side actions listed on the behavior card.</p>
        ${note('The rolled die remains in the active pool on the side that was rolled.')}</div>
      <div>Which symbol came up?</div>
      <div class="faces">${[['power', 'Power'], ['class', 'Class'], ['basic', 'Basic']].map(([f, l]) => `<button data-act="dface" data-v="${f}">${img(`img/dice/dragon-${f}.webp`, l)}${l}</button>`).join('')}</div>`;
  } else if (st.face) {
    body = `${grouphead('2 · Determine Behavior: Roll', true)}
      <div class="result"><div class="row">${sym('d' + st.face)}<span class="lbl">Rolled ${st.face}</span></div>
        <p>Find the ${st.face} symbol on the behavior card and take the ${sym('main')} main and ${sym('side')} side actions listed there.</p></div>
      ${attackHow}${revealHow}
      <button class="bigbtn center" data-act="dout" data-v="act"><span class="bt">Turn done</span></button>`;
  } else {
    body = `${grouphead('2 · Determine Behavior', true)}
      <div class="hint"><p><b>Attack:</b> If there are no face down aspects, the Dragonborn will take an Attack main action with its leftmost unit that can attack.</p>
        <p><b>Pass:</b> If there are no face down aspects and no units that can attack, the Dragonborn will take a Pass main action.</p></div>
      ${attackHow}
      <div class="grid2"><button class="bigbtn center" data-act="dout" data-v="act"><span class="bt">It attacked</span></button><button class="bigbtn parchbtn center" data-act="dout" data-v="pass"><span class="bt">It passed</span></button></div>`;
  }
  return `<div class="parch stack tight">
    <div class="who">${img(d.art, '')}<div class="grow"><div class="nm">Dragonborn turn</div><div class="sb">${two ? `Turn ${cur.sub + 1} of 2 · against ${esc(vs.name)}` : esc(d.name)}</div></div>${q(20)}</div>
    ${body}</div>`;
}
function turnsBody() {
  ensureTurns();
  const t = G.t, cur = t.cur, over = t.streak >= 2, pve = MODES[G.mode].pve;
  const trail = t.log.slice(-9).map(l => `<span class="tc ${l.db ? 'db' : 'you'} ${l.pass ? 'pass' : ''}">${esc(l.who)}</span>`).join('') + (over ? '' : `<span class="tc pend">${esc(sideName(G, cur.side))}</span>`);
  let panel;
  if (over) panel = '<div class="banner"><b>Everyone passed in a row.</b> The player turns phase is over.</div>';
  else if (cur.side === 'dragon') panel = dragonPanel(cur);
  else {
    const ready = cur.acts.every(a => a.main);
    const tab = Math.min(cur.tab || 0, cur.acts.length - 1);
    const seg = cur.acts.length > 1 ? `<div class="seg full" role="tablist">${cur.acts.map((a, k) => `<button role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" data-act="cotab" data-v="${k}">${esc(G.players[a.p].name)}${a.main ? ' ✓' : ''}</button>`).join('')}</div>` : '';
    panel = `${seg}${playerPanel(cur.acts[tab], tab)}
      ${cur.acts.length > 1 ? '<p class="small muted" style="margin:0">You share this turn: each player takes a main action and may take a side action, one action at a time, in any order.</p>' : ''}
      <p class="small muted" style="margin:0">Reactions: one per player per turn${pve && cur.acts.length > 1 ? ' (one in your shared turn and one in each Dragonborn turn)' : ''}.</p>
      <button class="bigbtn flame center" data-act="endturn" ${ready ? '' : 'disabled'}><span class="bt">End turn</span></button>`;
  }
  return `${sechead(`${pve ? 3 : 2} · Player turns`, `Alternate turns until everyone passes in a row. Turn ${t.n + 1}${t.streak ? ` · ${t.streak} pass in a row` : ''}.`, 11)}
    <div class="trail" aria-label="Turn order">${trail}</div>
    ${panel}
    <div class="row">${t.prev ? '<button class="smallbtn" data-act="undoturn">Undo last turn</button>' : ''}<span class="grow"></span>
      ${over ? '' : '<button class="smallbtn" data-act="nextphase">End phase early</button>'}</div>
    ${over ? big('nextphase', 'Next: recovery phase', '', 'flame') : ''}`;
}
function endTurn() {
  const t = G.t, cur = t.cur;
  t.prev = JSON.stringify({ ...t, prev: null });
  const passed = cur.side === 'dragon' ? cur.subs.every(s => s.out === 'pass') : cur.acts.every(a => a.main === 'pass');
  t.streak = passed ? t.streak + 1 : 0;
  t.log.push({ who: cur.side === 'dragon' ? G.dragon.name : cur.acts.map(a => G.players[a.p].name).join(' & '), db: cur.side === 'dragon', pass: passed });
  t.n++;
  t.cur = freshTurn(sides()[t.n % 2]);
  persist(); render(); focusTop();
}
function focusTop() { const el = app.querySelector('.trail'); if (el && el.getBoundingClientRect().top < 60) el.scrollIntoView({ block: 'start' }); }
function nextPhase() {
  const ph = phaseList(G), i = ph.indexOf(G.phase);
  if (i < ph.length - 1) G.phase = ph[i + 1];
  if (G.phase === 'turns') G.t = null;
  persist(); render(); scrollTo(0, 0);
}
function nextRound() {
  if (MODES[G.mode].pve) {
    if (G.first === 'dragon') G.first = 'players';
    else { G.first = 'dragon'; if (G.players.length === 2) G.tokenPlayer = 1 - G.tokenPlayer; }
  } else G.first = G.first === 'p0' ? 'p1' : 'p0';
  G.round++; G.phase = phaseList(G)[0]; G.t = null;
  persist(); render(); scrollTo(0, 0);
}

/* ---------- modals (bottom sheet on phones) ---------- */
let modalEl = null;
function openModal(title, body, cls = '', closeBtn = true) {
  closeModal();
  modalEl = document.createElement('div');
  modalEl.className = 'modal-back';
  modalEl.innerHTML = `<div class="modal ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="modal-head"><div class="side"></div><div class="mt">${esc(title)}</div><div class="side right">${closeBtn ? '<button class="tb-btn" data-act="closemodal">Done</button>' : ''}</div></div>
    <div class="modal-body">${body}</div></div>`;
  modalEl.addEventListener('click', e => { if (e.target === modalEl) closeModal(); });
  document.body.appendChild(modalEl);
  document.body.style.overflow = 'hidden';
  (modalEl.querySelector('.tb-btn') || modalEl.querySelector('.modal-body button')).focus();
}
function closeModal() { if (modalEl) { modalEl.remove(); modalEl = null; document.body.style.overflow = ''; } }

let endPick = null;
function showEnd(msg = '', keepNotes = '') {
  const pve = MODES[G.mode].pve;
  const opts = pve ? [['win', `The players won`, `${G.dragon.name} was defeated`], ['loss', `${G.dragon.name} won`, 'The players were defeated']] : G.players.map((p, i) => [`p${i}`, `${p.name} won`, p.pbName]);
  const pick = opts.find(o => o[0] === endPick);
  openModal('End game', `<div class="stack tight">${msg ? `<p style="margin:0">${esc(msg)}</p>` : ''}
    <div style="font-weight:700">Who won?</div>
    ${opts.map(([v, l, sub]) => `<button class="panel selcard ${endPick === v ? 'on' : 'off'}" data-act="endpick" data-v="${v}" aria-pressed="${endPick === v}"><span class="txt" style="padding-left:14px"><span class="tt" style="display:block">${esc(l)}</span><span class="ts">${esc(sub)}</span></span>${tog(endPick === v)}</button>`).join('')}
    <div class="field"><label for="notes">Notes (optional)</label><textarea id="notes" rows="2">${esc(keepNotes)}</textarea></div>
    ${pick ? `<div class="hint">Log this game as <b>${esc(pick[1])}</b> after ${plural(G.round, 'round')}?</div>` : '<div class="small muted">Pick the winner, then confirm.</div>'}
    <div class="grid2"><button class="bigbtn dark center" data-act="closemodal"><span class="bt">Keep playing</span></button>
      <button class="bigbtn flame center" data-act="record" data-v="${endPick || ''}" ${pick ? '' : 'disabled'}><span class="bt">Log game</span></button></div>
    <div class="center"><button class="smallbtn danger" data-act="abandon">Abandon without saving</button></div></div>`, 'dialog', false);
}
function record(res) {
  const notes = (document.getElementById('notes') || {}).value || '';
  H.unshift({ id: G.id, date: G.started, mins: Math.round((Date.now() - G.started) / 60000), mode: G.mode, difficulty: G.difficulty, campaignWins: G.campaignWins,
    players: G.players.map(p => ({ name: p.name, pb: p.pbName })), dragon: G.dragon ? G.dragon.name : null, result: res, rounds: G.round, notes });
  G = null; closeModal(); persist(); go('history');
}

/* ---------- rulebook ---------- */
function viewer() {
  const n = Math.min(32, Math.max(1, page)), sec = RULES_TOC.find(r => r[0] === n);
  return `<div class="stack tight" id="viewer">
    <div class="pager"><button class="smallbtn" data-act="page" data-v="${n - 1}" ${n <= 1 ? 'disabled' : ''} aria-label="Previous page">‹</button>
      <select data-in="page" aria-label="Go to page">${RULES_TOC.map(([p, t]) => `<option value="${p}" ${p === n ? 'selected' : ''}>${p} · ${esc(t)}</option>`).join('')}</select>
      <button class="smallbtn" data-act="page" data-v="${n + 1}" ${n >= 32 ? 'disabled' : ''} aria-label="Next page">›</button>
      <button class="smallbtn" data-act="zoom" aria-pressed="${zoom}">${zoom ? 'Fit' : 'Zoom'}</button></div>
    <div class="pagebox ${zoom ? 'zoom' : ''}">${img(`rules/pages/p-${String(n).padStart(2, '0')}.webp`, `Rulebook page ${n}: ${sec ? sec[1] : ''}`)}</div></div>`;
}
function refreshViewer() { const v = document.getElementById('viewer'); if (v) v.outerHTML = viewer(); }
function openRule(p) {
  if (p > 0) { page = p; save('aa.page', page); }
  zoom = false;
  openModal(`Rulebook · page ${Math.min(32, Math.max(1, page))}`, viewer(), 'full');
}
function renderRules() { screen('Rulebook', 'home', `<div class="small muted">Comprehensive Rulebook v1.0. Use Zoom or pinch to read the small print.</div>${viewer()}`, 'Menu'); }

/* ---------- glossary ---------- */
const termList = list => list.map(([t, d, p]) => `<div class="panel hrow"><div class="grow"><div class="ht">${esc(t)}</div><div class="hs">${esc(d)}</div></div>${q(p)}</div>`).join('') || '<div class="muted center">No matching terms.</div>';
const filterTerms = v => GLOSSARY.filter(([a, b]) => !v.trim() || (a + ' ' + b).toLowerCase().includes(v.trim().toLowerCase()));
function renderGlossary() {
  let body = '';
  if (gTab === 'terms') {
    body = `<input class="search" type="search" data-in="gq" placeholder="Search ${GLOSSARY.length} terms" value="${esc(gQuery)}" aria-label="Search the glossary">
      <div class="stack tight" id="terms">${termList(filterTerms(gQuery))}</div>`;
  } else {
    body = `<div class="panel stack tight">${sechead('Round', '', 9)}<ol style="margin:0;padding-left:1.2em"><li><b>Dragon</b> (PvE, not round 1): cleanse, gain status, replenish aspects, progress.</li><li><b>Prepare:</b> roll dice, discard, draw to 5.</li><li><b>Player turns:</b> alternate until everyone passes in a row.</li><li><b>Recovery:</b> recover, remove exhaustion, exhaust dice, end of round.</li></ol></div>
      <div class="panel stack tight">${sechead('Your turn', '', 11)}<div>${sym('main')} <b>One main action</b> (required): pay a cost, attack or pass.<br>${sym('side')} <b>One side action</b> (optional): pay a cost, dice power or meditate.<br>Either order. One reaction per player per turn.</div></div>
      <div class="parch stack tight">${sechead('<span style="color:var(--crimson)">Dragonborn turn</span>', '', 20)}<ol style="margin:0;padding-left:1.2em"><li>Resolve status abilities: its own card, then aspects left to right.</li><li>Face-down aspects? Roll 1 basic dragon die and follow the behaviour card. None? Attack with the leftmost unit that can, otherwise pass.</li></ol></div>
      <div class="panel stack tight">${sechead('End of game', '', 11)}<div>Wounds equal to or greater than its life value: that Phoenixborn or Dragonborn loses. In co-op, if either Phoenixborn falls, both players lose.</div></div>`;
  }
  screen('Glossary', 'home', `<div class="seg full" role="tablist">${[['terms', 'Terms'], ['turn', 'Turn summary']].map(([k, l]) => `<button role="tab" aria-selected="${gTab === k}" class="${gTab === k ? 'on' : ''}" data-act="gtab" data-v="${k}">${l}</button>`).join('')}</div>${body}`, 'Menu');
}

/* ---------- games played ---------- */
function renderHistory() {
  const pve = H.filter(g => g.mode !== 'pvp'), wins = pve.filter(g => g.result === 'win').length, tally = {};
  H.filter(g => g.mode === 'pvp').forEach(g => { const w = g.players[Number(g.result[1])]; if (w) tally[w.name] = (tally[w.name] || 0) + 1; });
  const fmt = ts => new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const row = g => {
    const res = g.mode === 'pvp' ? `<span class="res pvp">${esc((g.players[Number(g.result[1])] || {}).name || '')} won</span>` : `<span class="res ${g.result}">${g.result === 'win' ? 'Victory' : 'Defeat'}</span>`;
    const who = g.mode === 'pvp' ? g.players.map(p => `${p.name} (${p.pb})`).join(' vs ') : `${g.players.map(p => p.pb).join(' & ')} vs ${g.dragon}`;
    const diff = g.difficulty ? ` · ${DIFFICULTY.find(x => x.id === g.difficulty).name}${g.difficulty === 'campaign' ? ` game ${g.campaignWins + 1}` : ''}` : '';
    return `<div class="panel hrow">${res}<div class="grow"><div style="font-weight:700">${esc(who)}</div><div class="small muted">${esc(MODES[g.mode].name)}${esc(diff)} · ${fmt(g.date)} · ${plural(g.rounds, 'round')} · ${g.mins} min${g.notes ? ' · ' + esc(g.notes) : ''}</div></div>
      <button class="qbtn" data-act="delgame" data-v="${g.id}" aria-label="Delete this game">✕</button></div>`;
  };
  screen('Games played', 'home', H.length ? `
    <div class="grid2"><div class="panel stat"><b>${H.length}</b><span>games played</span></div>
      <div class="panel stat"><b>${pve.length ? Math.round((wins / pve.length) * 100) + '%' : '—'}</b><span>won vs the Dragonborn (${wins} of ${pve.length})</span></div>
      ${Object.entries(tally).map(([n, c]) => `<div class="panel stat"><b>${c}</b><span>PvP wins · ${esc(n)}</span></div>`).join('')}</div>
    <div class="stack tight">${H.map(row).join('')}</div>${backupRow(true)}` : `
    <div class="panel center stack tight"><img src="img/art/scatha-feathers.webp" alt="" style="width:120px;margin:0 auto"><div>No games recorded yet. Finish a game and record the result to see it here.</div></div>
    ${goBtn('new', 'New game', '', 'flame')}${backupRow(false)}`, 'Menu');
}
// Backup: save the list to a file on the device and load it back (merges, skips games already listed).
const backupRow = has => `<div class="panel stack tight"><div class="small muted">Backup: keep a copy of this list in a file on your device, in case the browser clears its storage.</div>
  <div class="grid2">${has ? '<button class="smallbtn" data-act="exporth">Save to file</button>' : ''}<button class="smallbtn${has ? '' : ' span2'}" data-act="importh">Load from file</button></div>
  <input type="file" id="hfile" accept=".json,application/json" hidden></div>`;
async function exportHistory() {
  const d = new Date(), name = `ashes-games-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`;
  const blob = new Blob([JSON.stringify({ app: 'ashes-ascendancy-companion', version: 1, games: H }, null, 1)], { type: 'application/json' });
  const file = new File([blob], name, { type: 'application/json' });
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function importHistory(f) {
  const r = new FileReader();
  r.onload = () => {
    let list;
    try { const j = JSON.parse(r.result); list = Array.isArray(j) ? j : j.games; } catch (e) { list = null; }
    if (!Array.isArray(list) || list.some(g => !g || !g.id || !g.mode || !MODES[g.mode] || !Array.isArray(g.players))) {
      openModal('Could not load the file', '<p style="margin:0">This file is not a games played backup from this app.</p>', 'dialog'); return;
    }
    const have = new Set(H.map(g => String(g.id))), add = list.filter(g => !have.has(String(g.id)));
    H = H.concat(add).sort((a, b) => b.date - a.date); persist(); render();
    openModal('Games loaded', `<p style="margin:0">${add.length ? `Added ${plural(add.length, 'game')}.` : 'No new games.'}${list.length - add.length ? ` ${plural(list.length - add.length, 'game')} already in the list.` : ''}</p>`, 'dialog');
  };
  r.readAsText(f);
}

/* ---------- routing & events ---------- */
const ROUTES = { home: renderHome, new: renderNew, game: renderGame, setup: renderSetup, play: renderPlay, rules: renderRules, glossary: renderGlossary, history: renderHistory };
function go(h) { if (location.hash === '#' + h) render(); else location.hash = h; }
function render() { (ROUTES[(location.hash || '#home').slice(1)] || renderHome)(); }
window.addEventListener('hashchange', () => { closeModal(); render(); scrollTo(0, 0); });

function onAct(el, e) {
  const a = el.dataset.act, v = el.dataset.v, i = Number(el.dataset.i);
  switch (a) {
    case 'go': if (v === 'new' && D) { D.step = 0; D.players.forEach(p => { p.pb = ''; }); persist(); } go(v); return;
    case 'rule': openRule(Number(v)); return;
    case 'closemodal': closeModal(); return;
    case 'mode': if (D.mode !== v) D = newDraft(v); D.step = 0; break;
    case 'wiz': D.step = Math.max(0, Number(v)); persist(); render(); scrollTo(0, 0); return;
    case 'pickpb': D.players[i].pb = D.players[i].pb === v ? '' : v; break; // tap again to deselect
    case 'pickdb': D.dragon = v; { const d = dbData(v); if (d) { D.dLife = d.life; D.dThreat = d.threat; } } break;
    case 'pickdiff': D.difficulty = v; break;
    case 'begin': beginGame(); return;
    case 'tog': {
      if (e && e.target.closest('summary,details,a')) return;
      const k = el.dataset.k;
      if (k[0] === 's') { const n = Number(k.slice(1)); G.setup[n] = !G.setup[n]; } else G.checks[k.slice(1)] = !G.checks[k.slice(1)];
      break;
    }
    case 'spage': G.setupPage = Math.max(0, Number(v)); persist(); render(); scrollTo(0, 0); return;
    case 'checkall': { const ids = setupSteps(G).map((st, j) => [st, j]).filter(([st]) => (st.a === 'dragon') === (v === 'dragon')).map(([, j]) => j), all = ids.every(j => G.setup[j]); ids.forEach(j => { G.setup[j] = !all; }); break; }
    case 'startplay': G.stage = 'play'; persist(); go('play'); return;
    case 'phase': G.phase = v; if (v === 'turns' && !G.first) G.first = MODES[G.mode].pve ? 'players' : 'p0'; break;
    case 'nextphase': nextPhase(); return;
    case 'nextround': nextRound(); return;
    case 'first': G.first = v; if (v === 'players') G.tokenPlayer = i; break;
    case 'pickact': { const a = G.t.cur.acts[Number(el.dataset.k)]; if (a[el.dataset.t] === v) { a[el.dataset.t] = null; break; } openAct(el.dataset.t, Number(el.dataset.k), v); return; }
    case 'actdone': G.t.cur.acts[Number(el.dataset.k)][el.dataset.t] = v; closeModal(); break;
    case 'cotab': G.t.cur.tab = Number(v); break;
    case 'endturn': endTurn(); return;
    case 'undoturn': G.t = JSON.parse(G.t.prev); break;
    case 'dstep': { const st = G.t.cur.subs[G.t.cur.sub]; if (v === 'none') { st.step = 'res'; st.face = null; } else st.step = v; break; }
    case 'dface': { const st = G.t.cur.subs[G.t.cur.sub]; st.face = v; st.step = 'res'; break; }
    case 'dout': { const c = G.t.cur; c.subs[c.sub].out = v; if (c.sub < c.subs.length - 1) { c.sub++; persist(); render(); focusTop(); return; } endTurn(); return; }
    case 'stamina':
      if (G.dragon.stamina > 0) G.dragon.stamina--;
      persist(); render();
      if (G.dragon.stamina === 0) openModal(`${G.dragon.name} is fatigued`, '<ul style="margin:0;padding-left:1.2em"><li>Effects cannot make it draw cards.</li><li>Each card discarded off the top of its draw pile puts 1 wound on it.</li><li>When its draw pile empties: 1 exhaustion token on it, then shuffle its discard pile into a new draw pile.</li><li>For all other effects, its draw pile counts as empty.</li></ul>', 'dialog');
      else openModal(`Stamina ${G.dragon.stamina}`, `<p style="margin:0">Turn the stamina card so Stamina ${G.dragon.stamina} is at the top. Shuffle ${esc(G.dragon.name)}’s discard pile into a new draw pile, keeping the stamina card beneath it.</p>`, 'dialog');
      return;
    case 'endgame': endPick = null; showEnd(); return;
    case 'endpick': { const n = (document.getElementById('notes') || {}).value || ''; endPick = v; showEnd('', n); return; }
    case 'record': if (v) record(v); return;
    case 'abandon': G = null; closeModal(); persist(); go('home'); return;
    case 'page': page = Math.min(32, Math.max(1, Number(v))); save('aa.page', page); refreshViewer(); if (modalEl) modalEl.querySelector('.mt').textContent = `Rulebook · page ${page}`; return;
    case 'zoom': zoom = !zoom; refreshViewer(); return;
    case 'gtab': gTab = v; break;
    case 'timing': openModal('Advanced timing', TIMING_ALL, 'dialog'); return;
    case 'sym': { const [t, src, d, p] = SYMBOLS[v]; openModal(t, `<div class="symexp"><div class="symbig${src.endsWith('.png') ? '' : ' full'}">${src.endsWith('.png') ? `<span style="-webkit-mask-image:url(${src});mask-image:url(${src})"></span>` : `<img src="${src}" alt="">`}</div><p>${esc(d)}</p></div><button class="bigbtn dark center" data-act="rule" data-v="${p}"><span class="bt">Rulebook page ${p}</span></button>`, 'dialog'); return; }
    case 'exporth': exportHistory(); return;
    case 'importh': { const fi = document.getElementById('hfile'); fi.value = ''; fi.click(); return; }
    case 'delgame': H = H.filter(g => String(g.id) !== v); break;
    default: return;
  }
  persist(); render();
}
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || el.disabled) return;
  onAct(el, e);
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-act][role=button]')) { e.preventDefault(); onAct(e.target, e); }
  if (e.key === 'Escape') closeModal();
});
document.addEventListener('change', e => { if (e.target.id === 'hfile' && e.target.files[0]) importHistory(e.target.files[0]); });
document.addEventListener('input', e => onInput(e.target, false));
document.addEventListener('change', e => onInput(e.target, true));
function onInput(el, changed) {
  const k = el.dataset && el.dataset.in; if (!k) return;
  const i = Number(el.dataset.i), v = el.value;
  if (k === 'gq') { if (changed) return; gQuery = v; const t = document.getElementById('terms'); if (t) t.innerHTML = termList(filterTerms(v)); return; }
  if (k === 'page') { if (changed) setTimeout(() => onAct({ dataset: { act: 'page', v } })); return; }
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

/* ember background, in place of the Core Worlds starfield */
function embers() {
  const c = document.getElementById('embers'), g = c.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w, h, pts;
  const size = () => {
    const r = devicePixelRatio || 1; w = innerWidth; h = innerHeight; c.width = w * r; c.height = h * r; g.setTransform(r, 0, 0, r, 0, 0);
    pts = Array.from({ length: Math.round((w * h) / 9000) }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.6 + .3, s: Math.random() * .35 + .08, a: Math.random() * .6 + .2, d: Math.random() * 6.28 }));
  };
  const draw = () => {
    const bg = g.createRadialGradient(w * .5, h * 1.05, 0, w * .5, h * 1.05, Math.max(w, h) * 1.1);
    bg.addColorStop(0, '#4a1a12'); bg.addColorStop(.45, '#220d0a'); bg.addColorStop(1, '#0d0605');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    for (const p of pts) {
      if (!still) { p.y -= p.s; p.d += .01; p.x += Math.sin(p.d) * .2; if (p.y < -4) { p.y = h + 4; p.x = Math.random() * w; } }
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.28);
      g.fillStyle = `rgba(${230 + p.r * 10 | 0},${130 + p.r * 40 | 0},60,${p.a * (0.5 + 0.5 * (p.y / h))})`; g.fill();
    }
    if (!still) requestAnimationFrame(draw);
  };
  size(); addEventListener('resize', () => { size(); if (still) draw(); }); draw();
}

embers();
render();
}

// Offline cache (sw.js): the app, fonts and rulebook pages keep working at the table with no signal.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
