// Shared constants: one home for the numbers every module needs, so no
// module has to import them back out of main.js (no import cycles).
export const W = 960;
export const H = 540;
export const GROUND_Y = 462;
export const GOAL_M = 2000;       // metres to the forest gate
export const PX_PER_M = 12;       // world px per metre of distance
export const BASE_SPEED = 250;    // px/s at the start
export const MAX_SPEED = 520;     // px/s near the gate
export const START_LIVES = 3;
