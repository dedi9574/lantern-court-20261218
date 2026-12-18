// Mira the Court Fox — a rival whose intent is shown, so you can counter it.
export function rivalIntent(state) {
  const hand = state.rival.hand;
  const strikes = hand.filter(c => c.kind === "strike").sort((a, b) => b.value - a.value);
  const guards = hand.filter(c => c.kind === "guard").sort((a, b) => b.value - a.value);
  const mends = hand.filter(c => c.kind === "mend").sort((a, b) => b.value - a.value);
  if (state.rival.hp <= 12 && mends.length) return { kind: "mend", card: mends[0], text: `Mira intends: MEND ${mends[0].value} — finish her or hex her` };
  if (state.player.shield >= 8 && strikes.length) return { kind: "strike", card: strikes[0], text: `Mira intends: STRIKE ${strikes[0].value} into your shield` };
  if (strikes.length && (state.round % 3 !== 0 || !guards.length))
    return { kind: "strike", card: strikes[0], text: `Mira intends: STRIKE ${strikes[0].value} — guard, mend, or hex her` };
  if (guards.length) return { kind: "guard", card: guards[0], text: `Mira intends: GUARD ${guards[0].value + 2} — strike hard now or surge` };
  return { kind: "surge", card: hand[0] || null, text: "Mira intends: regroup and draw" };
}
export function rivalPlay(state, helpers) {
  const { damage, log } = helpers;
  let energy = Math.min(3 + Math.floor(state.round / 2), 6);
  let guard = 0;
  while (energy > 0 && state.rival.hand.length && state.player.hp > 0) {
    const intent = rivalIntent(state);
    const card = intent.card && state.rival.hand.includes(intent.card) && intent.card.cost <= energy
      ? intent.card
      : state.rival.hand.filter(c => c.cost <= energy).sort((a, b) => b.value - a.value)[0];
    if (!card) break;
    state.rival.hand = state.rival.hand.filter(c => c !== card);
    energy -= card.cost;
    const fav = card.suit === state.favored ? 2 : 0;
    if (card.kind === "strike") {
      const hit = Math.max(0, card.value + fav - state.weakened);
      state.weakened = 0;
      damage(state.player, hit);
      log(`Mira plays ${card.name} — ${hit} damage to you.`);
    } else if (card.kind === "guard") {
      state.rival.shield += card.value + 2 + fav; guard++;
      log(`Mira plays ${card.name} — shield ${state.rival.shield}.`);
    } else if (card.kind === "mend") {
      state.rival.hp = Math.min(30, state.rival.hp + card.value + fav);
      log(`Mira plays ${card.name} — heals to ${state.rival.hp} HP.`);
    } else if (card.kind === "hex") {
      damage(state.player, 2);
      log(`Mira plays ${card.name} — 2 damage, your lamps dim.`);
    } else {
      helpers.draw(state.rival, 2); energy += 1;
      log(`Mira plays ${card.name} — draws and surges.`);
    }
    if (guard > 2) break;
  }
}
