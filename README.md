# Primal Order Clan — Gen I–IV Breeding & PvP Compendium

A static multi-page Pokémon Generation III/IV breeding and PvP reference designed for GitHub Pages.

## Pages
- `index.html` — Breeding HQ dashboard
- `pokedex.html` — National Dex 001–493, Gen I–IV alternate forms, bilingual ability descriptions, and compatible parent references
- `breeding-lab.html` — IV Breeding Lab and Pairing Optimizer for breedable National Dex 001–493 entries
- `egg-moves.html` — offline Egg Move candidates from the HeartGold/SoulSilver reference learnsets for breedable Pokémon 001–493
- `ev-training.html` — EV training guide: Gen III/IV mechanics, FireRed and HeartGold training spots, offline EV yield database for Dex 001–493 and an EV tracker
- `guide.html` — Basics, Egg Groups, IVs, items and Egg Moves
- `mmo-tools.html` — MMO strategy and cost calculator
- `empire-trainers.html` — current Project Empire rules and complete offline update archive
- `data/pokemon-reference-gen1-4.js` — offline National Dex 001–493, Gen IV stats, abilities, evolution chains, learnsets and all 467 Gen I–IV moves
- `data/gen4-forms.js` — offline form reference for 12 species and 75 Gen I–IV form entries; later forms are excluded
- `data/pvp-reference.js` — offline Gen IV PvP roster and type chart

## Editing the six twin pages (single-source build)
`index.html`, `breeding-lab.html`, `guide.html`, `pokedex.html`, `mmo-tools.html` and `404.html` share one `<body>`; CSS `data-page` shows only the sections each page needs. They are generated from **`templates/page.template.html`** (the single source of truth) via `templates/pages.json` (per-page title, description, body[data-page], extra scripts).

To change shared content: edit `templates/page.template.html`, then run `node scripts/build.js` — it regenerates all six pages and fails loudly if a referenced script is missing or a placeholder is left unresolved. Never edit the six HTML files directly; your changes would be overwritten by the next build.

## Run locally
Open `index.html` in a browser. Pokémon, ability, evolution, move and update references are bundled locally for offline use, including Greek and English ability/move descriptions. Greek text is machine translated. Artwork still loads from remote sprite URLs.

## Deploy to GitHub Pages
The repository includes a GitHub Actions workflow that publishes this folder whenever changes are pushed to `main` (or when manually started from the Actions tab).

1. Push the repository to GitHub.
2. In **Settings → Pages**, set **Build and deployment → Source** to **GitHub Actions**.
3. Open the **Actions** tab and wait for **Deploy static site to GitHub Pages** to finish. The published URL appears in the workflow run and in **Settings → Pages**.

The site is static; no backend or build step is required. The bundled Pokémon learnsets use vanilla HeartGold/SoulSilver as a Gen IV reference. Species abilities include canonical current slots (including later Hidden Ability references); abilities introduced after Gen IV and their MMO availability are explicitly unconfirmed. Project Empire' guide and update feed are the authority for MMO-specific rules; exact per-species MMO abilities, learnsets, form availability and form-change requirements should be checked in the game's Dex.
