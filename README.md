# SRE Dojo

A local practice tool for site reliability engineering.

- **Lessons:** Claude teaches a concept in short parts, answers questions, then runs a short quiz that marks it solid or shaky.
- **Katas:** new scenario questions on concepts you've practiced, shaky ones first.
- **Sparring:** text-based incident simulations. You describe what you'd check or do, Claude plays production from a hidden scenario spec, then debriefs your process. Misses mark concepts shaky so they show up in katas.

## Run it

```
cp .env.example .env   # the shared ANTHROPIC_API_KEY
yarn install
yarn build && yarn start   # http://localhost:8080
```

For live reload, keep `yarn start` running and run `yarn dev` alongside it; Vite proxies `/api` to the server.

`server.js` serves `dist/` and forwards `/api/messages` to Anthropic with the shared key, which never reaches the browser. It fixes the model and `max_tokens` and rate-limits each IP to 40 requests per 10 minutes. Anyone can still spend up to that rate, so put the key in its own Anthropic Console workspace with a monthly spend limit.

Users can paste their own key in the header instead. It's kept in their `localStorage` and sent straight to `api.anthropic.com`, skipping the server. Progress is also saved in `localStorage`.

## Deploy

`.do/app.yaml` is a DigitalOcean App Platform spec that builds and deploys on every push to `main`. Connect GitHub to DigitalOcean, create the app from the spec (`doctl apps create --spec .do/app.yaml`, or upload it in the console), then set `ANTHROPIC_API_KEY` as an encrypted env var in the app's settings.

`yarn test` checks the curriculum parser.

## Layout

- `curriculum.md`: domains and concepts. Edit this to change what's taught.
- `src/scenarios.js`: sparring scenarios. Each has a player-facing `alert` and a hidden `spec` with the root cause, the evidence, and what counts as a winning mitigation. `concepts` are curriculum ids (`domain-tier-index`).
- `src/prompts.js`: every system prompt (lessons, katas, sparring).
- `src/store.js`: saved state, the Claude call, and a tiny markdown renderer.
- `src/views/`: one Vue component per tab.

Concept ids depend on the order of domains and bullets in `curriculum.md`, so reordering the curriculum shifts ids in saved progress and in the scenarios.
