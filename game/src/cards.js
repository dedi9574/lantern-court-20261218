// Lantern Court — the deck: four suits, five kinds of card, readable costs.
export const SUITS = {
  lantern: { name: "Lantern", glyph: "✦", color: "#ffb340", deep: "#7a3b00" },
  leaf:    { name: "Leaf",    glyph: "❧", color: "#5fd97a", deep: "#14532d" },
  wave:    { name: "Wave",    glyph: "≈", color: "#4cc3ff", deep: "#0b3b5c" },
  stone:   { name: "Stone",   glyph: "⬢", color: "#c792ff", deep: "#3b1d5e" },
};
export const KINDS = {
  strike: { label: "STRIKE", icon: "⚔", verb: "deal" },
  guard:  { label: "GUARD",  icon: "🛡", verb: "shield" },
  mend:   { label: "MEND",   icon: "✚", verb: "heal" },
  surge:  { label: "SURGE",  icon: "↯", verb: "draw + energy" },
  hex:    { label: "HEX",    icon: "☾", verb: "weaken rival" },
};
const NAMES = {
  strike: ["Ember Jab", "Court Slash", "Lantern Lunge", "Thorn Riposte", "Tide Breaker", "Granite Chop", "Spark Duel", "Verdict Cut"],
  guard:  ["Paper Screen", "Moss Bulwark", "Mist Veil", "Basalt Aegis", "Festival Wall", "Root Ward"],
  mend:   ["Warm Tea", "Herb Poultice", "Rain Blessing", "Second Wind", "Moon Salve"],
  surge:  ["Quick Hands", "Bright Idea", "Tailwind", "Spark of Court"],
  hex:    ["Dim the Lamps", "Fox's Whisper", "Soggy Boots", "Stone in Shoe"],
};
let uid = 0;
export function makeDeck(rng) {
  const deck = [];
  const suits = Object.keys(SUITS);
  for (const suit of suits) {
    const plan = [["strike", 2], ["strike", 4], ["strike", 6], ["strike", 8],
                  ["guard", 3], ["guard", 6], ["mend", 3], ["mend", 5],
                  ["surge", 2], ["hex", 3]];
    plan.forEach(([kind, value], i) => {
      deck.push({ id: ++uid, suit, kind, value,
        cost: value >= 7 ? 3 : value >= 4 ? 2 : value >= 3 ? 1 : 0,
        name: NAMES[kind][(i + suits.indexOf(suit)) % NAMES[kind].length] });
    });
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}
export function cardText(card, favored) {
  const bonus = card.suit === favored ? " (+2 favored)" : "";
  if (card.kind === "strike") return `Deal ${card.value}${bonus} damage`;
  if (card.kind === "guard") return `Gain ${card.value + 2} shield${bonus}`;
  if (card.kind === "mend") return `Heal ${card.value}${bonus} HP`;
  if (card.kind === "surge") return `Draw 2, gain 1 energy`;
  return `Rival's next strike −${card.value}, deal 2`;
}
