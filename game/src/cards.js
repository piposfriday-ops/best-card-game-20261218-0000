// Tidal Trump card definitions: 36 cards, 4 suits, ranks 1-9.
export const SUITS = [
  { id: "wave", name: "Wave", glyph: "≈", color: "#1fb6ff", dark: "#075985", verb: "surges" },
  { id: "ember", name: "Ember", glyph: "▲", color: "#ff5a3c", dark: "#7f1d1d", verb: "burns" },
  { id: "leaf", name: "Leaf", glyph: "●", color: "#35d46a", dark: "#14532d", verb: "roots" },
  { id: "star", name: "Star", glyph: "★", color: "#ffc21f", dark: "#713f12", verb: "shines" },
];

export const CAPTAINS = [
  { name: "Captain Brine", title: "Keeper of the Shallows", life: 18, skill: 0.35, hue: "#0ea5e9", taunt: "The shallows bite back." },
  { name: "Captain Cinder", title: "Ashes on the Water", life: 22, skill: 0.62, hue: "#f97316", taunt: "Every tide carries sparks." },
  { name: "Admiral Moonfall", title: "Last Light of the Reef", life: 26, skill: 0.88, hue: "#a78bfa", taunt: "I have read your hand. All of it." },
];

export function suitById(id) {
  return SUITS.find((s) => s.id === id) || SUITS[0];
}

export function rankName(rank) {
  if (rank === 1) return "Minnow";
  if (rank === 9) return "Anchor";
  if (rank === 7) return "Lantern";
  if (rank === 5) return "Compass";
  return ["", "", "Pair", "Trio", "Sail", "", "Reef", "", "Storm"][rank] || "Card";
}

export function rankRule(rank) {
  if (rank === 1) return "Minnow eats Anchor: 1 beats 9";
  if (rank === 9) return "Anchor wins every tie";
  if (rank === 7) return "Lantern: +2 if trump flips next";
  if (rank === 5) return "Compass: heal 1 when it wins";
  return "Plain strength, trump adds +4";
}

export function buildDeck(rng) {
  const deck = [];
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 9; rank++) {
      deck.push({ id: suit.id + "-" + rank, suit: suit.id, rank });
    }
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }
  return deck;
}

export function seededRng(seed) {
  let state = (seed >>> 0) || 123456789;
  return function nextRandom() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return ((state >>> 0) % 100000) / 100000;
  };
}

// Effective power under the current tide. Trump suit glows and gains +4.
// A winning streak suit (chain) adds +2, so suits combine across tricks.
export function effectivePower(card, trumpId, chainSuit) {
  let power = card.rank;
  if (card.suit === trumpId) power += 4;
  if (chainSuit && card.suit === chainSuit) power += 2;
  if (card.rank === 7) power += 1;
  return power;
}

export function nextTrump(trumpId) {
  const index = SUITS.findIndex((s) => s.id === trumpId);
  return SUITS[(index + 1) % SUITS.length].id;
}

// Resolve one trick. Returns winner: "player" | "captain" | "tie".
export function resolveTrick(playerCard, captainCard, trumpId, chainSuit) {
  if (playerCard.rank === 1 && captainCard.rank === 9) {
    return { winner: "player", reason: "MINNOW EATS ANCHOR! 1 devours 9", damage: 5 };
  }
  if (captainCard.rank === 1 && playerCard.rank === 9) {
    return { winner: "captain", reason: "Their Minnow eats your Anchor!", damage: 5 };
  }
  const pp = effectivePower(playerCard, trumpId, chainSuit);
  const cp = effectivePower(captainCard, trumpId, null);
  if (pp > cp) {
    return { winner: "player", reason: "You win " + pp + " vs " + cp, damage: 2 + Math.min(4, pp - cp) };
  }
  if (cp > pp) {
    return { winner: "captain", reason: "Captain wins " + cp + " vs " + pp, damage: 2 + Math.min(4, cp - pp) };
  }
  if (playerCard.rank === 9 && captainCard.rank !== 9) {
    return { winner: "player", reason: "ANCHOR holds the tie!", damage: 3 };
  }
  if (captainCard.rank === 9 && playerCard.rank !== 9) {
    return { winner: "captain", reason: "Their Anchor holds the tie.", damage: 3 };
  }
  return { winner: "tie", reason: "Dead calm — nobody bleeds.", damage: 0 };
}
