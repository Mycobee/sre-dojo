# SRE Dojo

A practice tool for site reliability engineering. Four parts:

- **Lessons:** a concept taught in short parts, with room for questions, then a short quiz. Marks each concept solid or shaky.
- **Katas:** fresh scenario questions drawn from shaky concepts, then solid ones for review.
- **Sparring:** text-based incident simulations. You describe what you'd check or do, and Claude plays the production environment from a hidden scenario spec, then debriefs your process.
- **Belts:** rank computed from solid tiers and sparring wins. Nothing is ever locked.

## Layout

- `curriculum.md`: the domains and concepts. Edit this to change what's taught.
- `src/template.html`: the whole app (HTML, CSS, JS). Prompts and sparring scenarios live in here.
- `build.py`: injects the curriculum into the template and writes `dist/index.html`.
- `mockups/mockup.html`: the static design mockup.
- `tests/e2e_mock.py`: a smoke test that mocks Claude's responses.

## Build

```
python build.py
```

## Running it

Open `dist/index.html` in a browser. The first call to Claude asks for an Anthropic API key and saves it in `localStorage`, along with your progress. A 401 clears the saved key so you're asked again.

The browser calls the API directly. That's fine for personal use, but anyone with access to this browser profile can read the key.

## Where to tune

- **Lesson behavior:** `lessonSystem()`
- **Kata questions and evaluation:** the prompts in `kataQuestion()` and `kataCheck()`
- **Sparring simulator rules:** `sparSystem()`
- **Sparring scenarios:** the `SCENARIOS` array. Each one has a player-facing `alert` and a hidden `spec` with the root cause, the evidence, and what counts as a winning mitigation. `concepts` lists curriculum ids as `domain-tier-index`, which tie misses back to katas.
- **Belt rules:** `beltProgress()`
- **Map layout:** `POS`, which holds axial hex coordinates keyed by domain index. Linux is at `[0,0]`.

Concept ids depend on the order of domains and bullets in `curriculum.md`, so reordering the curriculum shifts ids in saved progress and in `SCENARIOS`.
