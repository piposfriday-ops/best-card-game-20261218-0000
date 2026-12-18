// Captain AI: readable intent. The captain leads a card face-up, so the
// player can always counter — skill decides how clever that lead is.
import { effectivePower, nextTrump } from "./cards.js";

export function captainLead(hand, trumpId, skill, rng, playerHand) {
  if (!hand.length) return null;
  const scored = hand.map((card, index) => {
    let score = effectivePower(card, trumpId, null);
    // Save Anchors and Minnows when skilled: they are answers, not leads.
    if (card.rank === 9) score -= 3 * skill;
    if (card.rank === 1) score -= 2 * skill;
    // Prefer leading a suit that becomes trump next trick (bait the flip).
    if (card.suit === nextTrump(trumpId)) score += 1.5 * skill;
    // If the player holds a Minnow, a smart captain hides the Anchor.
    const playerHasMinnow = playerHand.some((c) => c.rank === 1);
    if (playerHasMinnow && card.rank === 9) score -= 6 * skill;
    // A weak captain sometimes just throws a random card.
    score += rng() * (1 - skill) * 7;
    return { card, index, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return scored[0].index;
}

export function captainMood(captainLife, maxLife, streak) {
  const frac = captainLife / maxLife;
  if (streak >= 3) return "REELING — finish them!";
  if (frac < 0.3) return "Hull cracking…";
  if (frac < 0.6) return "Watching the tide flip";
  return "Confident — hand wide open";
}

export function forecastText(trumpId, nextId, suitName) {
  return "TIDE NOW: " + suitName(trumpId) + " trump (+4)  →  flips to " + suitName(nextId) + " next trick";
}
