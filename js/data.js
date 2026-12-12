/* Game data for the Ashes Ascendancy companion.
   Everything here comes from the Ashes Ascendancy Comprehensive Rulebook v1.0 (Starter Set). */

const PHOENIXBORN = [
  {
    id: 'issa', name: 'Issa Brightmore', title: 'Phoenixborn of Emeridia',
    life: 18, battlefield: 5, spellboard: 5, dice: 'artifice', art: 'img/art/issa-brightmore.webp', portrait: 'img/art/issa-portrait.webp',
    deck: {
      name: 'The Spark of Invention',
      cards: ['3 × Brilliant Display', '3 × Summon Spark Drone', '3 × Summon Thunder Hulk', '3 × Reconfigure', '3 × Supercharge',
        '3 × Core Supplier', '3 × Systems Drafter', '3 × Recharge', '3 × Barrier', '3 × Thunder Suit'],
      conjurations: ['3 × Spark Drone', '2 × Thunder Hulk']
    }
  },
  {
    id: 'arren', name: 'Arren Frostpeak', title: 'Phoenixborn of Frostwild Summit',
    life: 15, battlefield: 7, spellboard: 3, dice: 'astral', art: 'img/art/arren-frostpeak.webp', portrait: 'img/art/arren-portrait.webp',
    deck: {
      name: 'The Sentinels of Skies',
      cards: ['3 × Aerial Strike', '3 × Summon Frost Talon', '3 × Summon Stellar Oracle', '3 × Whirlwind', '3 × Skybreak Captain',
        '3 × Cirrus Ranger', '3 × Javelineer', '3 × Retreat', '3 × Dodge', '3 × Gust Spear'],
      conjurations: ['3 × Frost Talon', '2 × Stellar Oracle']
    }
  }
];

const DRAGONBORN = [
  {
    id: 'scatha', name: 'Scatha Kalani', title: 'Dragonborn, Adorned in Feathers',
    life: 30, threat: 4, art: 'img/art/scatha-kalani.webp', portrait: 'img/art/scatha-portrait.webp',
    ability: 'Poach (status): At the start of the Dragonborn’s turn, remove 1 status token from this card. If you do, deal 1 damage to the opposing player’s target leftmost unit, or their target Phoenixborn if they control no units.',
    conjured: false,
    readySpells: [
      { n: 'I', activated: 'The target opposing player must lower 1 non-basic die in their active pool one level.',
        progress: 'Deal 1 damage to all opposing players’ units. Remove this ready spell from the game, progressing to ready spell II.' },
      { n: 'II', activated: 'Resolve the Activated box on Ready Spell II.', progress: 'Resolve the Progress box on Ready Spell II.' },
      { n: 'III', activated: 'Resolve the Activated box on Ready Spell III.', progress: 'Resolve the Progress box on Ready Spell III.' }
    ]
  }
];

/* Behaviour card (Starter Set). Results of one basic dragon die roll. */
const BEHAVIOUR = {
  basic: { main: 'Attack, if able. If not, Reveal.' },
  class: { main: 'Activate the Dragonborn’s ready spell.', side: 'Reveal.' },
  power: { main: 'Reveal. Attack with the revealed aspect, if able.' },
  none: { main: 'Attack, if able. If not, Pass.' }
};

const DIFFICULTY = [
  { id: 'standard', name: 'Standard', tokens: 0, note: '+0 threat tokens' },
  { id: 'heroic', name: 'Heroic', tokens: 1, note: '+1 threat token' },
  { id: 'campaign', name: 'Campaign', tokens: 0, note: '+1 threat token per game won (+1 more on a heroic campaign)' }
];

const DICE = [
  { id: 'astral', name: 'Astral', power: 'Place this die on a unit or Phoenixborn you control. After a card you control with an astral die on it is dealt damage, exhaust that die to prevent 1 damage from being received. A card cannot have more than 1 astral die on it.' },
  { id: 'artifice', name: 'Artifice', power: 'Place this die on a card you control. A card with an artifice die on it is considered to be charged (once for each artifice die on it).' },
  { id: 'natural', name: 'Natural', power: 'Deal 1 damage to a target unit.' },
  { id: 'ceremonial', name: 'Ceremonial', power: 'Search your discard pile for an ally and place it into your hand. Deal 1 damage to your Phoenixborn.' },
  { id: 'charm', name: 'Charm', power: 'Place this die on a target unit an opponent controls. The attack value of a unit with a charm die on it is reduced by 1. A unit cannot have more than 1 charm die on it.' },
  { id: 'illusion', name: 'Illusion', power: 'Lower 2 dice in a target opponent’s active pool one level (power to class, class to basic).' },
  { id: 'divine', name: 'Divine', power: 'Place this die on a unit you control. The attack value of a unit with a divine die on it is increased by 1. A unit cannot have more than 1 divine die on it.' },
  { id: 'sympathy', name: 'Sympathy', power: 'Draw 1 card. You may choose 1 card in your hand and place it on the top or bottom of your draw pile.' },
  { id: 'time', name: 'Time', power: 'Place 1 status token on a target unit you control. Then, you may remove 1 status token from a target unit or spell.' }
];

/* Rulebook contents: printed page = PDF page. */
const RULES_TOC = [
  [1, 'Cover'], [2, 'Story'], [3, 'Object of the game · Using this rulebook'], [4, 'Player components'],
  [5, 'Spell cards · Dice · Tokens'], [6, 'Dragonborn components'], [7, 'Behaviour · Ready spells · Dragon dice · Stamina'],
  [8, 'Player setup'], [9, 'Dragonborn setup'], [10, 'Round overview · Dragon phase · Prepare phase'],
  [11, 'Player turns · Recovery · End of game'], [12, 'Taking a turn · Paying costs'], [13, 'Units · Ready spells'],
  [14, 'Reaction & alteration spells · Text boxes'], [15, 'Resolving card text · Tokens · Damage'], [16, 'Attack'],
  [17, 'Example of an attack (PvP)'], [18, 'Example of an attack (PvE)'], [19, 'Pass · Side actions · Meditate'],
  [20, 'Dragonborn turn'], [21, 'Reveal · Aspects · Dragonborn card types'], [22, 'Special Dragonborn considerations'],
  [23, 'Hand & drawing · Two-player range'], [24, 'Advanced timing'], [25, 'Complex effect resolution'],
  [26, 'Deck building · Preconstructed decks'], [27, 'Dragonborn campaign'], [28, 'Glossary A–C'],
  [29, 'Glossary C–G'], [30, 'Glossary I–T'], [31, 'Glossary T–X · Credits'], [32, 'Dice reference']
];

/* Glossary: [term, definition, rulebook page]. */
const GLOSSARY = [
  ['Ability', 'A named block of text that can be activated for a cost, triggered by a game event, or resolved passively. An ability with a numeral after its name stacks: add the numerals together if a card gets multiple copies.', 28],
  ['Activated ability / effect', 'Card text that only resolves when you pay its activation cost, which always includes a main and/or side action.', 28],
  ['Active player', 'The player whose turn it is or, outside the player turns phase, the First Player.', 28],
  ['Active pool', 'Your rolled dice, to the left of your dice power reference cards. You pay magic costs by moving dice from here to your exhausted pool.', 8],
  ['Adjacent', 'Units on the same battlefield immediately to the left or right of each other.', 28],
  ['Aspect', 'The Dragonborn’s units. They count as every unit type, have blood values instead of recover values, always counter if unexhausted and never exhaust from countering. Face-down aspects are not in play.', 21],
  ['Attach', 'Target the card, then place the alteration spell underneath it, applying its effects and value bonuses.', 28],
  ['Attack', 'A main action: target a Phoenixborn/Dragonborn (any number of attackers) or a unit/aspect (one attacker), the opponent declares blockers or a guard, then resolve battles.', 16],
  ['Battlefield', 'Where your units are. It holds as many units as your Phoenixborn’s battlefield value. In PvE, new units always go to the right of all others.', 13],
  ['Behaviour card', 'Tells the Dragonborn how to take its turn: roll a basic dragon die if there are face-down aspects, otherwise attack or pass.', 7],
  ['Blocker', 'When a Phoenixborn is attacked, the defender may declare one unexhausted unit per attacker to block it. Blockers must counter. Blocking is not guarding.', 28],
  ['Blood value', 'When an aspect is destroyed or discarded, place this many wound tokens on the Dragonborn.', 28],
  ['Cancel', 'Immediately stop resolving that effect and any remaining effects on that card.', 28],
  ['Chained List', 'Cards that cannot be in a First Five or played in the first round. Mainly for competitive PvP.', 28],
  ['Charged', 'A card with an artifice die on it (once for each artifice die).', 32],
  ['Conjuration', 'A unit that starts in your conjuration pile and is put into play by other cards. It returns there when it leaves play. Its conjuration limit sets how many copies you have.', 13],
  ['Conjured cards', 'Cards that begin in a conjuration pile: conjurations, conjured aspects and conjured alteration spells.', 28],
  ['Control', 'Your Phoenixborn, face-up cards on your battlefield and spellboard, and the spells, dice powers, attacks and counters you are resolving.', 28],
  ['Counter', 'A defender deals damage equal to its attack value back to the attacker. Blockers and guards must counter.', 29],
  ['Current value', 'Attack, life, recover and blood values after modifiers.', 29],
  ['Dice power', 'Side action: exhaust a die showing its power side to use that die type’s effect.', 29],
  ['Dice levels', 'Power > class > basic. A higher level can pay for a lower-level cost. Raise/lower moves a die one level.', 5],
  ['Dragon dice', 'The Dragonborn’s 5 dice. They are never exhausted. If its active pool has no basic dice, put 1 status token on the Dragonborn and set all dragon dice to basic.', 20],
  ['Dragon phase', 'PvE only, skipped on round 1: Cleanse, Gain status, Replenish aspects, Progress.', 10],
  ['Dragonborn', 'The shared PvE enemy. It counts as a Phoenixborn and a player. Players win when it has wounds equal to or greater than its life value.', 6],
  ['Exhausted', 'A card with 1+ exhaustion tokens (its ability text is off and it cannot attack, block, guard or counter), or a die in the exhausted pool.', 29],
  ['Face down', 'A card face down under a card in play is not attached and not in play. Face-down aspects are not in play and not public.', 29],
  ['Fatigue', 'If you cannot draw up to 5 cards, take 1 wound on your Phoenixborn per card you could not draw. A Dragonborn at Stamina 0 is fatigued.', 10],
  ['First Five', 'Your starting hand: five different cards from your deck, at most one Phoenixborn unique card.', 29],
  ['First Player', 'Holds the first player token and takes the first turn of each round. In PvE it alternates between the players and the Dragonborn.', 29],
  ['Focus', 'Ready spells stacked in the same spellboard slot are focused. Focus 1 is active with at least 2 copies.', 13],
  ['Guard', 'When a unit is attacked, its controller may declare their Phoenixborn (once per round) or an unexhausted Unit Guard unit to take the attack. Guards must counter.', 29],
  ['Inexhaustible', 'Text in a yellow (or green status) box still works while the card is exhausted.', 14],
  ['Intent icon', 'On aspects: Center (attacks the Phoenixborn with all other center aspects), Left/Right (attacks the leftmost/rightmost unit), None (never attacks).', 20],
  ['Level', 'Dice have 3 levels: basic, class, power.', 30],
  ['Life value', 'Wound tokens a card can hold before it is destroyed. Wounds do not reduce it.', 30],
  ['Magic play cost', 'The number of dice you must exhaust to play a card from hand.', 30],
  ['Main action', 'Required each turn: Pay a cost, Attack, or Pass.', 11],
  ['Meditate', 'Side action: discard cards from hand, the top of your draw pile or ready spells from your spellboard, one at a time; for each, change a die in your active pool to any side.', 19],
  ['Opposing', 'Your battlefield and the Dragonborn battlefield facing it. For the Dragonborn itself, the opposing player is the one it is taking a turn against.', 30],
  ['Pass', 'Main action of doing nothing. When all players pass consecutively, the player turns phase ends. In PvE, passing while face-down aspects oppose you raises 1 basic dragon die one level.', 19],
  ['Phoenixborn', 'Your hero card. Not a unit. You lose when it has wounds equal to or greater than its life value.', 30],
  ['Ready spell', 'Stays on your spellboard and is activated later. The Dragonborn has a stack of three (I, II, III).', 13],
  ['Reaction', 'Can be played on any turn when its condition is met. One reaction per player per turn.', 14],
  ['Recover value', 'Wound tokens removed from the unit in the recovery phase. Aspects do not recover.', 13],
  ['Reveal', 'The Dragonborn flips its leftmost face-down aspect. Status abilities come in with tokens equal to their circles.', 21],
  ['Shield aspect', 'An aspect with the shield icon. Only shield aspects block or guard for the Dragonborn.', 16],
  ['Side action', 'Optional each turn: Pay a cost, Activate a dice power, or Meditate.', 11],
  ['Spellboard', 'Where ready spells go. Slots equal your Phoenixborn’s spellboard value.', 30],
  ['Stamina card', 'Under the Dragonborn’s draw pile. Each time the pile empties, step it down (3 → 2 → 1 → 0). At 0 the Dragonborn is fatigued.', 22],
  ['Status ability', 'Inexhaustible ability in a green box that uses status tokens.', 30],
  ['Target', 'An effect targets only if it says “target”, or when attaching an alteration spell.', 30],
  ['Threat value', 'How many aspects the Dragonborn keeps on each battlefield. Threat tokens raise it to set difficulty.', 6],
  ['Triggered ability', 'Used when or after a game event. “When” effects resolve right after the event; “After” effects resolve after all related “When” effects.', 31],
  ['Unit', 'An ally, conjuration or aspect. A Phoenixborn is not a unit.', 31],
  ['Value', 'Life, attack, recover, blood and threat. A modified negative value counts as 0.', 31],
  ['Wounded', 'A unit or Phoenixborn with 1 or more wound tokens.', 31],
  ['X', 'Once X is set for a card it applies to every X on that card. With no definition in a cost, choose X when paying.', 31]
];
