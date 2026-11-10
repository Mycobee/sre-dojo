# SRE Dojo

A local practice tool for site reliability engineering.

- **Lessons:** Claude teaches a concept in short parts, answers questions, then runs a short quiz that marks it solid or shaky.
- **Katas:** new scenario questions on concepts you've practiced, shaky ones first.
- **Sparring:** text-based incident simulations. You describe what you'd check or do, Claude plays production from a hidden scenario spec, then debriefs your process. Misses mark concepts shaky so they show up in katas.

## Run it

```
cp .env.example .env   # add your ANTHROPIC_API_KEY
yarn install
yarn dev               # opens http://localhost:5173
```

The Vite dev server proxies `/api/messages` to Anthropic and adds the key server-side, so the key never reaches the browser. Progress is saved in `localStorage`.

`yarn test` checks the curriculum parser.

## Layout

- `curriculum.md`: domains and concepts. Edit this to change what's taught.
- `src/scenarios.js`: sparring scenarios. Each has a player-facing `alert` and a hidden `spec` with the root cause, the evidence, and what counts as a winning mitigation. `concepts` are curriculum ids (`domain-tier-index`).
- `src/prompts.js`: every system prompt (lessons, katas, sparring).
- `src/store.js`: saved state, the Claude call, and a tiny markdown renderer.
- `src/views/`: one Vue component per tab.

Concept ids depend on the order of domains and bullets in `curriculum.md`, so reordering the curriculum shifts ids in saved progress and in the scenarios.
