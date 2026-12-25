/**
 * Time played in the current match, in ms. It advances only with the simulation, so cooldowns,
 * waves and debuffs stand still while the match is paused or a level-up is being chosen.
 * Phaser's own clock keeps running then; use that one only for pure decoration.
 */
export const matchClock = { now: 0 };
