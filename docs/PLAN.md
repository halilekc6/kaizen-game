# Plan: van vriendengame naar rendement

Doel: testen of vreemden de game spelen, terugkomen en doorsturen. Alles gratis.

1. **Graphics afwerken** — prompts 1–3 (atmosfeer, 3D-modellen, audio) in Cline met een gratis model. Elke stap: build + tests groen, dan mergen naar main.
2. **Engelse versie** — alle teksten (UI, dialogen, quests) vertalen; taalkeuze NL/EN in het menu.
3. **Publiceren** — gratis op itch.io (link naar GitHub Pages of HTML-upload) + een Discord-server.
4. **Spelers zoeken** — posten op r/WebGames, r/IndieGaming, r/playmygame met een korte clip van de co-op.
5. **Meten** (via Supabase: logins, saves, speeltijd):
   - Spelers: doel ~100 vreemden.
   - Speeltijd per sessie.
   - Komen ze de dag erna terug?
6. **Beslissen**:
   - Ze blijven en komen terug → verder bouwen, dan cosmetics / supporter-pakket, later eventueel Steam.
   - Ze haken snel af → je weet het, het kostte niets.

Werkwijze: gratis modellen doen het typwerk, Claude Code reviewt en lost vastgelopen fouten op. Zie HANDOFF.md.
