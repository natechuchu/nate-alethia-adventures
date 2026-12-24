# The Adventures of Alethia and Nate

A pixel-art love story played in the browser. The design is in [docs/game-plan.md](docs/game-plan.md).

- `npm install`, then `npm run dev`: play the game locally
- `npm test`: check the rules and the difficulty
- `npm run assets`: redraw the images (needs Python with Pillow)

All dialogue and the black screens between levels are in [docs/dialogue.md](docs/dialogue.md). The game reads that file directly.

Every push to `main` tests the game and publishes it on GitHub Pages ([deploy.yml](.github/workflows/deploy.yml)).
