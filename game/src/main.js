// Tidal Trump — open-hand duel where the trump suit flips every trick.
// You SEE the Captain's whole hand and their led card; your edge is timing
// the tide: hold trump cards for their flip, chain a suit for +2, and
// remember the Minnow (1) eats the Anchor (9).
import { SUITS, CAPTAINS, buildDeck, seededRng, nextTrump, resolveTrick, suitById } from "./cards.js";
import { captainLead, captainMood, forecastText } from "./ai.js";
import { cardElement, cardBackElement, lifeBar, tideDial } from "./render.js";

const params = new URLSearchParams(location.search);
const shot = params.get("shot") || "";
const seed = Number(params.get("seed") || (Date.now() % 100000));
const rng = seededRng(seed * 7919 + 13);

const state = {
  screen: "title",
  captainIndex: 0,
  playerLife: 24,
  playerMax: 24,
  captainLife: 18,
  captainMax: 18,
  playerHand: [],
  captainHand: [],
  deck: [],
  ledCard: null,
  trump: "wave",
  chainSuit: null,
  streak: 0,
  trick: 1,
  score: 0,
  log: "The tide is about to flip…",
  busy: false,
  soundOn: true,
};

const $ = (id) => document.getElementById(id);

function beep(freq, ms) {
  if (!state.soundOn) return;
  try {
    const ctx = beep.ctx || (beep.ctx = new AudioContext());
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = "triangle";
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + ms / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + ms / 1000);
  } catch (err) { /* audio is decoration */ }
}

function startMatch(captainIndex, keepLife) {
  const captain = CAPTAINS[captainIndex];
  state.captainIndex = captainIndex;
  state.captainMax = captain.life;
  state.captainLife = captain.life;
  if (!keepLife) state.playerLife = state.playerMax;
  state.deck = buildDeck(rng);
  state.playerHand = state.deck.splice(0, 7);
  state.captainHand = state.deck.splice(0, 7);
  state.trump = SUITS[Math.floor(rng() * 4)].id;
  state.chainSuit = null;
  state.streak = 0;
  state.trick = 1;
  state.screen = "play";
  state.log = captain.name + ": “" + captain.taunt + "”";
  captainLeads();
  render();
}

function captainLeads() {
  const captain = CAPTAINS[state.captainIndex];
  const idx = captainLead(state.captainHand, state.trump, captain.skill, rng, state.playerHand);
  state.ledCard = idx === null ? null : state.captainHand.splice(idx, 1)[0];
}

function drawUp() {
  while (state.playerHand.length < 7 && state.deck.length) state.playerHand.push(state.deck.pop());
  while (state.captainHand.length < 6 && state.deck.length) state.captainHand.push(state.deck.pop());
}

function playCard(index) {
  if (state.screen !== "play" || state.busy || !state.ledCard) return;
  const card = state.playerHand.splice(index, 1)[0];
  const result = resolveTrick(card, state.ledCard, state.trump, state.chainSuit);
  state.lastPlayed = card;
  state.lastLed = state.ledCard;
  state.log = result.reason;
  if (result.winner === "player") {
    state.captainLife -= result.damage;
    state.score += result.damage * 10 + state.streak * 5;
    state.streak += 1;
    state.chainSuit = card.suit;
    if (card.rank === 5) state.playerLife = Math.min(state.playerMax, state.playerLife + 2);
    beep(660, 140);
  } else if (result.winner === "captain") {
    state.playerLife -= result.damage;
    state.streak = 0;
    state.chainSuit = null;
    beep(180, 200);
  } else {
    beep(330, 120);
  }
  state.ledCard = null;
  state.busy = true;
  render();
  setTimeout(() => {
    state.busy = false;
    if (state.captainLife <= 0) return matchWon();
    if (state.playerLife <= 0) return matchLost();
    state.trump = nextTrump(state.trump); // THE TIDE FLIPS every trick
    state.trick += 1;
    drawUp();
    if (!state.captainHand.length || !state.playerHand.length) {
      return state.playerLife >= state.captainLife ? matchWon() : matchLost();
    }
    captainLeads();
    state.log += "  🌊 Tide flips: " + suitById(state.trump).name + " is trump now!";
    render();
  }, shot ? 10 : 950);
}

function matchWon() {
  state.score += 200 + state.playerLife * 5;
  if (state.captainIndex >= CAPTAINS.length - 1) {
    state.screen = "win";
  } else {
    state.playerLife = Math.min(state.playerMax, state.playerLife + 6);
    startMatch(state.captainIndex + 1, true);
    state.log = "Captain down! A stronger sail appears… (+6 ♥)";
    render();
    return;
  }
  beep(880, 300);
  render();
}

function matchLost() {
  state.screen = "lose";
  beep(110, 400);
  render();
}

function render() {
  const captain = CAPTAINS[state.captainIndex];
  $("screen-title").hidden = state.screen !== "title";
  $("screen-play").hidden = state.screen !== "play";
  $("screen-end").hidden = !(state.screen === "win" || state.screen === "lose");
  if (state.screen === "win" || state.screen === "lose") renderEnd();
  if (state.screen !== "play") return;

  $("captain-name").textContent = captain.name + " — " + captain.title;
  $("captain-mood").textContent = captainMood(state.captainLife, state.captainMax, state.streak);
  $("hud").innerHTML =
    lifeBar("YOU", state.playerLife, state.playerMax, "#22c55e") +
    lifeBar(captain.name.split(" ").pop().toUpperCase(), state.captainLife, state.captainMax, captain.hue) +
    '<div class="hud-stats">⭐ Score <b>' + state.score + "</b> · Trick <b>" + state.trick +
    "</b> · Captain " + (state.captainIndex + 1) + "/3 · 🔥 Streak <b>" + state.streak +
    "</b> · Deck " + state.deck.length + "</div>";
  $("tide").innerHTML =
    '<div class="tide-title">🌊 THE TIDE FLIPS TRUMP EVERY TRICK</div>' +
    '<div class="tide-row">' + tideDial(state.trump, nextTrump(state.trump), SUITS) + "</div>" +
    '<div class="tide-note">' + forecastText(state.trump, nextTrump(state.trump), (id) => suitById(id).name) +
    (state.chainSuit ? " · Chain: " + suitById(state.chainSuit).glyph + " " + suitById(state.chainSuit).name + " +2" : "") + "</div>";

  const opp = $("opponent-hand");
  opp.innerHTML = "";
  const oppLabel = document.createElement("div");
  oppLabel.className = "hand-label";
  oppLabel.textContent = "👁 CAPTAIN'S HAND — face up, read it and counter:";
  opp.appendChild(oppLabel);
  const oppRow = document.createElement("div");
  oppRow.className = "hand-row";
  state.captainHand.forEach((card) => {
    oppRow.appendChild(cardElement(card, { trumpId: state.trump, small: true }));
  });
  if (!state.captainHand.length) oppRow.appendChild(cardBackElement(true));
  opp.appendChild(oppRow);

  const table = $("table-zone");
  table.innerHTML = "";
  const ledWrap = document.createElement("div");
  ledWrap.className = "table-card";
  ledWrap.innerHTML = '<div class="table-label">CAPTAIN LEADS</div>';
  if (state.ledCard) ledWrap.appendChild(cardElement(state.ledCard, { trumpId: state.trump }));
  else if (state.lastLed) ledWrap.appendChild(cardElement(state.lastLed, { trumpId: state.trump, dim: true }));
  table.appendChild(ledWrap);
  const vs = document.createElement("div");
  vs.className = "vs-badge";
  vs.textContent = "VS";
  table.appendChild(vs);
  const youWrap = document.createElement("div");
  youWrap.className = "table-card";
  youWrap.innerHTML = '<div class="table-label">YOUR ANSWER ↓ pick a card</div>';
  if (!state.ledCard && state.lastPlayed) {
    youWrap.appendChild(cardElement(state.lastPlayed, { trumpId: state.trump }));
  } else {
    const hint = document.createElement("div");
    hint.className = "answer-slot";
    hint.textContent = "?";
    youWrap.appendChild(hint);
  }
  table.appendChild(youWrap);
  const log = document.createElement("div");
  log.className = "battle-log";
  log.textContent = state.log;
  table.appendChild(log);

  const hand = $("player-hand");
  hand.innerHTML = "";
  const label = document.createElement("div");
  label.className = "hand-label";
  label.textContent = "YOUR HAND — click a card (or keys 1–7). ⚔ = power now. Hold trump for its flip!";
  hand.appendChild(label);
  const row = document.createElement("div");
  row.className = "hand-row player-row";
  state.playerHand.forEach((card, i) => {
    const el = cardElement(card, {
      trumpId: state.trump,
      chainSuit: state.chainSuit,
      clickable: true,
      onClick: () => playCard(i),
    });
    const key = document.createElement("span");
    key.className = "key-hint";
    key.textContent = String(i + 1);
    el.appendChild(key);
    row.appendChild(el);
  });
  hand.appendChild(row);
}

function renderEnd() {
  const won = state.screen === "win";
  $("end-title").textContent = won ? "🏆 CHAMPION OF THE REEF!" : "💀 SUNK BY THE TIDE";
  $("end-title").className = won ? "end-win" : "end-lose";
  $("end-text").textContent = won
    ? "All 3 Captains beaten. You read every open hand and rode every tide flip."
    : CAPTAINS[state.captainIndex].name + " keeps the reef… this time. Watch the NEXT trump and save your Minnow for their Anchor.";
  $("end-stats").innerHTML =
    "⭐ Final score <b>" + state.score + "</b> · ♥ Life left <b>" + Math.max(0, state.playerLife) +
    "</b> · Captains beaten <b>" + (won ? 3 : state.captainIndex) + "/3</b> · Tricks <b>" + state.trick + "</b>";
}

// Deterministic screenshot states: real game states, seeded.
function setupShot() {
  if (shot === "title") { state.screen = "title"; render(); return; }
  if (shot === "play") {
    startMatch(1, false);
    state.playerLife = 19;
    state.captainLife = 14;
    state.score = 340;
    state.trick = 6;
    state.streak = 2;
    state.chainSuit = state.playerHand[0].suit;
    state.log = "You win 11 vs 7 — Captain Cinder reels, streak x2! 🌊 Tide flips next…";
    render();
    return;
  }
  if (shot === "win") {
    state.screen = "win"; state.score = 1240; state.playerLife = 11; state.trick = 21; render(); return;
  }
  if (shot === "lose") {
    state.screen = "lose"; state.captainIndex = 2; state.score = 610;
    state.playerLife = 0; state.trick = 17; render(); return;
  }
  state.screen = "title";
  render();
}

$("btn-start").addEventListener("click", () => { state.score = 0; startMatch(0, false); });
$("btn-again").addEventListener("click", () => { state.score = 0; startMatch(0, false); });
$("btn-sound").addEventListener("click", (e) => {
  state.soundOn = !state.soundOn;
  e.target.textContent = state.soundOn ? "🔊 Sound on" : "🔇 Sound off";
});
document.addEventListener("keydown", (e) => {
  if (state.screen === "title" && (e.key === "Enter" || e.key === " ")) {
    state.score = 0; startMatch(0, false); return;
  }
  const n = Number(e.key);
  if (n >= 1 && n <= 7) playCard(n - 1);
  if ((state.screen === "win" || state.screen === "lose") && e.key === "Enter") {
    state.score = 0; startMatch(0, false);
  }
});

setupShot();
