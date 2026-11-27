# HANDOFF — Kaizen: Het Land van Stilstand

Alles om zelf (met gratis of goedkope AI-tools) verder te bouwen.

## 1. Waar staat wat

| Plek | Wat |
|---|---|
| `main` (= live op https://halilekc6.github.io/kaizen-game/) | Werkende game: TypeScript + Vite engine, het dal met 7 quests, login via e-mail, 3 slots, cloud-save, goud/bank op de server, co-op (Supabase Realtime, MQTT als fallback). |
| branch `wip-gameplay` | **Half af**: winkels, bank-venster, nieuwe skills, spreuken, kerkerobjecten (blokken, platen, hendels, deuren), licht/donker, getij, tijdstop, baas-framework, dag/nacht-schema's. Bevat 2 typefouten in `src/sys/cond.ts`. |
| branch `wip-integrate` | **Half af**: de nieuwe 3D-modellen, muziek en sfeer in de game steken. |
| `libs/models` | 101 procedurele 3D-modellen (af). Zie `libs/models/README.md`. |
| `libs/audio` | Muziek per gebied + alle geluidseffecten (af). Zie `libs/audio/README.md`. |
| `libs/atmos` | Lucht, dag/nacht, weer, lichtsets per gebied (af). Zie `libs/atmos/README.md`. |
| `libs/backend` + `supabase/migrations` | Database, beveiliging (RLS), RPC's. Al toegepast op Supabase-project `kaizen-game`. |
| `docs/DESIGN.md` | Volledig ontwerp: verhaal, 4 gebieden, 36 quests met dialogen, vijanden, systemen. **De bijbel.** |
| `docs/DECISIONS.md` | Jouw keuzes (gaan boven DESIGN.md). |
| `docs/ARCHITECTURE.md` | Hoe de engine werkt en hoe je content toevoegt (`defQuest`, `defRegion`, …). |

## 2. Opstarten op je Mac (eenmalig)

```bash
git clone https://github.com/halilekc6/kaizen-game.git
cd kaizen-game
npm ci
npm run dev        # opent http://localhost:5173/kaizen-game/
npm test           # unit tests
npm run build      # productie-build in dist/
```
Online zetten = pushen naar `main`. GitHub Actions bouwt en publiceert automatisch (Settings → Pages → Source moet op "GitHub Actions" staan).

## 3. Wat er nog moet gebeuren (in deze volgorde)

1. **`wip-gameplay` afwerken**: typefouten fixen, tests groen, mergen naar main.
2. **`wip-integrate` afwerken**: modellen/muziek/sfeer erin, daarna graphics (bloom, ambient occlusion, kleurfilter per gebied, beter water, kwaliteitsinstelling).
3. **Gebied 1 uitbreiden** (Het Stille Dal: kerker, herbouw dorp, Koning Stilstand) — DESIGN.md hoofdstuk 1.
4. **Gebied 2** Het Schemerwoud — hoofdstuk 2.
5. **Gebied 3** De Zoutkust — hoofdstuk 3.
6. **Gebied 4** De Klokkenpiek + 3 eindes — hoofdstuk 4.
7. Supabase: winkels vullen (`shops`/`shop_items`), dan volledige playtest solo + co-op.

Werk telkens op een nieuwe branch, laat tests draaien (`tests/README.md`), dan pas mergen.

## 4. Welke tool voor wat

| Tool | Kost | Gebruik het voor |
|---|---|---|
| **Claude Code** (je Pro) | inbegrepen, met limiet per 5 uur + per week | Het moeilijke werk: stap 1 en 2, bugs, architectuur, nakijken van wat andere tools schreven. |
| **VS Code + Cline** (of Continue) gekoppeld aan **OpenRouter free models** | gratis (dagelijkse limiet op free models) | Bulkwerk: dialogen en quests als data, kleine features, tests schrijven. Kies een `:free` model, bv. `qwen/qwen3-coder:free`. |
| **Cursor Hobby** | gratis, beperkte agent-aanvragen en autocomplete, enkel "Auto"-model | Snel kleine aanpassingen met autocomplete; niet voor grote taken. |
| **Gemini CLI** met gratis API-sleutel (aistudio.google.com) | gratis, ±250 aanvragen/dag, enkel Flash-model | Teksten, uitleg, kleine scripts. (De gratis Google-login voor Gemini CLI is sinds juni 2026 weg.) |

**Werkwijze die tokens spaart:** laat een gratis model het eerste ontwerp schrijven → laat Claude Code het nakijken en testen. Geef altijd de juiste docs mee (DESIGN.md-hoofdstuk + ARCHITECTURE.md), nooit "doe het hele project".

**Veiligheid:** de OpenRouter-sleutel die in de chat stond: trek die in op openrouter.ai → Keys en maak een nieuwe. Zet sleutels nooit in de code of in git.

## 5. Kant-en-klare prompts

**Stap 1 (Claude Code):**
> Lees docs/ARCHITECTURE.md en docs/DECISIONS.md. Check branch wip-gameplay uit. Fix de typefouten in src/sys/cond.ts, maak alle systemen uit DESIGN.md §5 en §7 (MUST + SHOULD) af, voeg unit tests toe, laat `npm test` en de browsertests uit tests/README.md slagen, en update ARCHITECTURE.md met de nieuwe API's.

**Stap 2 (Claude Code):**
> Check branch wip-integrate uit (rebase op main). Integreer libs/models, libs/audio en libs/atmos volgens hun README's in de engine. Voeg daarna postprocessing toe (bloom, SAO, kleurfilter per regio, FXAA), beter water en een kwaliteitsinstelling laag/midden/hoog/auto. Alle tests moeten slagen.

**Stap 3–6, één gebied tegelijk (Cline met free model voor het ontwerp, Claude Code om na te kijken):**
> Lees docs/ARCHITECTURE.md (content-API's) en uit docs/DESIGN.md enkel het verhaal + hoofdstuk N. Bouw dat gebied als databestanden in src/content/<gebied>/: kaart, portalen, spawns, items, recepten, winkels, NPC's (modelnamen uit libs/models/README.md), alle hoofd- en zijquests met volledige dialogen in informeel Vlaams. Build en tests moeten groen blijven.

## 6. Accounts en diensten

- GitHub: `halilekc6/kaizen-game` (publiek, nodig voor gratis Pages).
- Supabase: organisatie FitAI → project `kaizen-game` (gratis plan; pauzeert na 1 week zonder gebruik → in dashboard "Restore").
  - Authentication → URL Configuration: Site URL `https://halilekc6.github.io/kaizen-game/`, redirect URLs ook `http://localhost:5173/kaizen-game/`.
  - Ingebouwde mail stuurt maar een paar login-mails per uur; voor meer: eigen SMTP instellen.
- OpenRouter: account met free-model sleutel (zie veiligheid hierboven).
