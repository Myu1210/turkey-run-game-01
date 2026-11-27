# Gobble Run: The Great Thanksgiving Escape

[![Gobble Run](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![Rank](https://make.fun/badge/turkey-run-game-01/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/reward.svg)](https://make.fun/c/turkey-run-game-01)

Gobbles the turkey escapes the farm at dusk, hours before Thanksgiving dinner. The farmer is right behind you with a pitchfork, the oven glows ahead, and carving knives are flying. Run, jump the fences and hay bales, duck the clotheslines and knives, grab the corn — and reach the forest gate 2000 m away before the farmer catches you.

## How to play

Open `game/index.html` in a browser, or serve the folder (`node serve.ts`) and play at http://localhost:8080.

- **Jump** — Space / ArrowUp / W / click / tap (hold for a slightly higher jump)
- **Duck / slide** — ArrowDown / S
- **Pause** — P
- **Mute** — M
- **Restart** — R (or Enter on the end screens)

## The run

- **Corn** +50, **golden feather** +200, **pumpkin pie** restores one lost life.
- Every stumble costs one of 3 lives and lets the farmer gain ground. Three stumbles and you're **CAUGHT**.
- Reach the forest gate at **2000 m** and Gobbles is **ESCAPED**.
- Speed rises with distance; mud puddles slow you down. The farmer throws carving knives at head height — duck!

Built with plain Canvas 2D and WebAudio — no libraries, no network, no image or audio files. All art is drawn in code, all sound is synthesised.

Play more: https://make.fun/r/69rynwpc
