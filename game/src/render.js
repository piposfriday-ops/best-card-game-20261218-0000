// Rendering: DOM cards with suit colour + shape, trump glow, power badges.
import { suitById, rankName, rankRule, effectivePower } from "./cards.js";

export function cardElement(card, options) {
  const opts = options || {};
  const suit = suitById(card.suit);
  const el = document.createElement(opts.clickable ? "button" : "div");
  el.className = "card suit-" + card.suit;
  if (opts.trumpId === card.suit) el.classList.add("is-trump");
  if (opts.selected) el.classList.add("selected");
  if (opts.dim) el.classList.add("dim");
  if (opts.small) el.classList.add("small");
  el.style.setProperty("--suit", suit.color);
  el.style.setProperty("--suit-dark", suit.dark);
  const power = effectivePower(card, opts.trumpId, opts.chainSuit || null);
  const bonus = power - card.rank;
  el.innerHTML =
    '<span class="corner tl">' + card.rank + "<i>" + suit.glyph + "</i></span>" +
    '<span class="big-glyph">' + suit.glyph + "</span>" +
    '<span class="rank-name">' + rankName(card.rank) + "</span>" +
    '<span class="suit-name">' + suit.name.toUpperCase() + "</span>" +
    '<span class="power-badge" title="' + rankRule(card.rank) + '">⚔ ' + power +
    (bonus > 0 ? " <small>(+" + bonus + ")</small>" : "") + "</span>" +
    '<span class="corner br">' + card.rank + "<i>" + suit.glyph + "</i></span>";
  if (opts.trumpId === card.suit) {
    const tag = document.createElement("span");
    tag.className = "trump-tag";
    tag.textContent = "TRUMP +4";
    el.appendChild(tag);
  }
  if (opts.onClick) el.addEventListener("click", opts.onClick);
  el.setAttribute("aria-label", suit.name + " " + card.rank + " " + rankName(card.rank));
  return el;
}

export function cardBackElement(small) {
  const el = document.createElement("div");
  el.className = "card back" + (small ? " small" : "");
  el.innerHTML = '<span class="back-wave">≈≈≈</span><span class="back-name">TIDAL<br>TRUMP</span>';
  return el;
}

export function lifeBar(label, life, maxLife, hue) {
  const pct = Math.max(0, Math.min(100, (life / maxLife) * 100));
  return (
    '<div class="life-row"><span class="life-label">' + label + "</span>" +
    '<span class="life-track"><span class="life-fill" style="width:' + pct +
    "%;background:" + hue + '"></span></span>' +
    '<span class="life-num">♥ ' + life + " / " + maxLife + "</span></div>"
  );
}

export function tideDial(trumpId, nextId, suits) {
  const parts = suits.map((suit) => {
    const cls = suit.id === trumpId ? "tide-chip active" : suit.id === nextId ? "tide-chip next" : "tide-chip";
    const mark = suit.id === trumpId ? " NOW" : suit.id === nextId ? " NEXT" : "";
    return '<span class="' + cls + '" style="--suit:' + suit.color + '">' +
      suit.glyph + " " + suit.name + mark + "</span>";
  });
  return parts.join('<span class="tide-arrow">→</span>');
}
