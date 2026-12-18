// Lantern Court — a trick-duel card game. Play a hand, read Mira's intent,
// counter it, and chain same-suit cards for Court Favor combos.
import { SUITS, KINDS, makeDeck, cardText } from "./cards.js";
import { rivalIntent, rivalPlay } from "./ai.js";

const app = document.getElementById("app");
const params = new URLSearchParams(location.search);
let seed = Number(params.get("seed") || Date.now() % 100000);
const rng = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
let audio = null, muted = false;
function beep(freq, dur = 0.12, type = "sine") {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
    o.connect(g).connect(audio.destination); o.start(); o.stop(audio.currentTime + dur);
  } catch { /* sound is optional */ }
}
const state = {};
function newGame() {
  Object.assign(state, {
    screen: "title", round: 1, favored: "lantern", energy: 3, weakened: 0,
    suitsPlayed: [], log: [], dealt: 0, taken: 0,
    player: { hp: 30, shield: 0, hand: [], deck: makeDeck(rng) },
    rival: { hp: 30, shield: 0, hand: [], deck: makeDeck(rng) },
  });
  draw(state.player, 5); draw(state.rival, 5);
}
function draw(who, n) {
  for (let i = 0; i < n; i++) {
    if (!who.deck.length) who.deck = makeDeck(rng);
    if (who.hand.length < 7) who.hand.push(who.deck.pop());
  }
}
function damage(who, amount) {
  const blocked = Math.min(who.shield, amount);
  who.shield -= blocked;
  who.hp = Math.max(0, who.hp - (amount - blocked));
  return amount - blocked;
}
function log(msg) { state.log.push(msg); state.log = state.log.slice(-4); }
function playCard(card) {
  if (state.screen !== "battle" || card.cost > state.energy) return;
  state.energy -= card.cost;
  state.player.hand = state.player.hand.filter(c => c !== card);
  const fav = card.suit === state.favored ? 2 : 0;
  state.suitsPlayed.push(card.suit);
  const sameSuit = state.suitsPlayed.filter(s => s === card.suit).length;
  if (card.kind === "strike") {
    const hit = damage(state.rival, card.value + fav);
    state.dealt += hit; log(`You play ${card.name} — ${hit} damage to Mira.`);
    beep(220, 0.15, "sawtooth");
  } else if (card.kind === "guard") {
    state.player.shield += card.value + 2 + fav;
    log(`You play ${card.name} — shield ${state.player.shield}.`); beep(330);
  } else if (card.kind === "mend") {
    state.player.hp = Math.min(30, state.player.hp + card.value + fav);
    log(`You play ${card.name} — heal to ${state.player.hp} HP.`); beep(523);
  } else if (card.kind === "surge") {
    draw(state.player, 2); state.energy += 1;
    log(`You play ${card.name} — draw 2, +1 energy.`); beep(659);
  } else {
    state.weakened += card.value; damage(state.rival, 2); state.dealt += 2;
    log(`You play ${card.name} — Mira's next strike −${card.value}.`); beep(196, 0.2, "triangle");
  }
  if (sameSuit === 2) {
    const hit = damage(state.rival, 3); state.dealt += hit;
    log(`COURT FAVOR! Two ${SUITS[card.suit].name} cards — +3 combo damage.`);
    beep(784, 0.25);
  }
  if (sameSuit === 3) {
    state.player.hp = Math.min(30, state.player.hp + 4);
    log(`GRAND FAVOR! Three ${SUITS[card.suit].name} cards — heal 4.`);
    beep(988, 0.3);
  }
  checkEnd(); render();
}
function endTurn() {
  if (state.screen !== "battle") return;
  const before = state.player.hp;
  rivalPlay(state, { damage, log, draw });
  state.taken += before - state.player.hp;
  if (checkEnd()) { render(); return; }
  state.round++;
  state.favored = Object.keys(SUITS)[(state.round - 1) % 4];
  state.energy = Math.min(3 + Math.floor(state.round / 2), 6);
  state.suitsPlayed = [];
  state.player.shield = Math.floor(state.player.shield / 2);
  draw(state.player, 2); draw(state.rival, 2);
  log(`Round ${state.round}. Favored suit: ${SUITS[state.favored].name} (+2).`);
  beep(440);
  render();
}
function checkEnd() {
  if (state.rival.hp <= 0) { state.screen = "win"; beep(1047, 0.5); return true; }
  if (state.player.hp <= 0) { state.screen = "loss"; beep(147, 0.6, "sawtooth"); return true; }
  return false;
}
function lanterns() {
  let html = '<div class="lanterns">';
  for (let i = 0; i < 26; i++)
    html += `<i style="left:${(i * 37) % 100}%;top:${(i * 53) % 55}%;animation-delay:${(i % 7) * 0.4}s"></i>`;
  return html + "</div>";
}
function cardHtml(card, i) {
  const suit = SUITS[card.suit];
  return `<button class="card" style="--deep:${suit.deep}" data-i="${i}" ${card.cost > state.energy ? "disabled" : ""}>
    <span class="cost">${card.cost}</span><span class="value">${card.value}</span>
    <div class="suit">${suit.glyph}</div><div class="name">${card.name}</div>
    <span class="kind">${KINDS[card.kind].icon} ${KINDS[card.kind].label}</span>
    <div class="text">${cardText(card, state.favored)}</div>
    <span class="key">${suit.name} · key ${i + 1}</span></button>`;
}
function fighterHtml(who, name, avatar, mine) {
  return `<div class="fighter"><div class="avatar">${avatar}</div>
    <div class="hpwrap"><div class="hpname"><span>${name}</span>
    <span>❤ ${who.hp} / 30</span>${who.shield ? `<span>🛡 shield ${who.shield}</span>` : ""}</div>
    <div class="hpbar"><div class="hpfill ${mine ? "me" : ""}" style="width:${who.hp / 30 * 100}%"></div></div></div></div>`;
}
function render() {
  if (state.screen === "title") {
    app.innerHTML = `${lanterns()}<div class="screen">
      <div style="font-size:64px">🏮 🦊 🏮</div>
      <h1 class="title">LANTERN COURT</h1>
      <p class="subtitle">A trick-duel card game. Outplay <b>Mira the Court Fox</b>:
      her intent is always shown — read it, counter it, and chain same-suit
      cards for Court Favor combos. First to 0 HP loses.</p>
      <div class="rules">
        <div class="rule"><b>⚔ Play cards</b>Click a card or press 1–7. Costs are the amber orbs; energy refills each round.</div>
        <div class="rule"><b>👁 Read Mira</b>Her next move is announced. Guard her strikes, hex her, or race her heal.</div>
        <div class="rule"><b>✦ Court Favor</b>Two same-suit cards in a turn: +3 damage. Three: heal 4. Favored suit: +2.</div>
      </div>
      <button class="big" id="start">▶ &nbsp;Enter the Court</button>
      <p>Keyboard: 1–7 play · Enter end turn · R restart · M mute</p></div>`;
    document.getElementById("start").onclick = () => { state.screen = "battle"; log("Round 1. Favored suit: Lantern (+2). Mira is watching…"); render(); };
    return;
  }
  if (state.screen === "win" || state.screen === "loss") {
    const win = state.screen === "win";
    app.innerHTML = `${lanterns()}<div class="screen">
      <div style="font-size:80px" class="pop">${win ? "🏆🏮✨" : "🦊💨🏮"}</div>
      <h1 class="endtitle ${win ? "win" : "lose"}">${win ? "YOU WIN!" : "YOU LOSE"}</h1>
      <p class="subtitle">${win ? "Mira bows, tail low. The lanterns flare gold — the Court is yours tonight."
                                 : "Mira grins and dims your last lantern. The Court keeps its secret… this time."}</p>
      <div class="score">Rounds: <b>${state.round}</b> &nbsp;·&nbsp; Damage dealt: <b>${state.dealt}</b>
        &nbsp;·&nbsp; Damage taken: <b>${state.taken}</b><br>
        Your HP: <b>${state.player.hp}</b> &nbsp;·&nbsp; Mira's HP: <b>${state.rival.hp}</b></div>
      <button class="big" id="again">↻ &nbsp;Play again (R)</button></div>`;
    document.getElementById("again").onclick = () => { newGame(); state.screen = "battle"; render(); };
    return;
  }
  const intent = rivalIntent(state);
  const pips = Array.from({ length: 6 }, (_, i) =>
    `<span class="${i < state.energy ? "pip" : "off"}">●</span>`).join(" ");
  app.innerHTML = `${lanterns()}<div class="table">
    <div class="topbar"><span class="badge">🏮 <b>Lantern Court</b></span>
      <span class="badge">Round <b>${state.round}</b></span>
      <span class="badge">Favored suit: <b>${SUITS[state.favored].glyph} ${SUITS[state.favored].name} +2</b></span>
      <span class="badge">Score — dealt <b>${state.dealt}</b> · taken <b>${state.taken}</b></span></div>
    ${fighterHtml(state.rival, "Mira the Court Fox 🦊", "🦊", false)}
    <div class="hand rival">${state.rival.hand.map(() => `<div class="card back">🏮</div>`).join("")}
      <div class="intent">👁 ${intent.text}</div></div>
    <div class="center"><div class="log">${state.log.map(l => `<div>${l}</div>`).join("") || "<div>Your move.</div>"}</div>
      <div><div class="energy">Energy ${pips} <b>${state.energy}</b></div>
      <button class="end" id="end">End turn ⏎</button></div></div>
    <div class="combo">${state.suitsPlayed.length ? "Played this turn: " + state.suitsPlayed.map(s => SUITS[s].glyph + " " + SUITS[s].name).join(" · ") : ""}</div>
    ${fighterHtml(state.player, "You, the Lantern Keeper", "🧑", true)}
    <div class="hand">${state.player.hand.map(cardHtml).join("")}</div></div>`;
  app.querySelectorAll(".card[data-i]").forEach(el =>
    el.onclick = () => playCard(state.player.hand[Number(el.dataset.i)]));
  document.getElementById("end").onclick = endTurn;
}
document.addEventListener("keydown", e => {
  if (e.key >= "1" && e.key <= "7") { const c = state.player.hand[Number(e.key) - 1]; if (c) playCard(c); }
  else if (e.key === "Enter" || e.key === " ") { if (state.screen === "title") document.getElementById("start")?.click(); else endTurn(); }
  else if (e.key.toLowerCase() === "r") { newGame(); state.screen = "battle"; render(); }
  else if (e.key.toLowerCase() === "m") muted = !muted;
});
newGame();
// Deterministic screenshot states: ?shot=title|battle|win|loss
const shot = params.get("shot");
if (shot === "battle" || shot === "win" || shot === "loss") {
  state.screen = shot === "battle" ? "battle" : shot;
  state.round = 4; state.favored = "wave"; state.energy = 4; state.dealt = 23; state.taken = 11;
  state.player.hp = shot === "loss" ? 0 : 21; state.player.shield = 6;
  state.rival.hp = shot === "win" ? 0 : 17; state.rival.shield = 4;
  state.suitsPlayed = ["wave"];
  log("You play Tide Breaker — 8 damage to Mira.");
  log("COURT FAVOR! Two Wave cards — +3 combo damage.");
  log("Round 4. Favored suit: Wave (+2).");
}
render();
