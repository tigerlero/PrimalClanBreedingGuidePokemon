# Project Empire MMO — Current Rules and Data Sources

- Game name: Project Empire. The official site itself is branded "Project Empire" (page titles, logo, `dl/ProjectEmpire.zip`); the older "Empire Trainers" naming survives only in the domain name and older references. Both refer to the same game.
- Retrieved: 2026-12-16 (updates re-checked against `https://empiretrainers.com/api/updates`: 367 versions; the 351 previously archived versions are identical except three releases — 0.30.84, 0.30.93, 0.30.95 — where the official text was later reworded, e.g. the Hidden Ability inheritance 60% figure and Shiny Charm percentages were removed upstream; the current API wording is authoritative)
- Current game version: 0.37.50
- Official sources: https://empiretrainers.com/guide and https://empiretrainers.com/updates
- Offline update history: `empire-trainers-updates.json` and `assets/js/empire-updates-data.js` (371 releases, v0.27.0–v0.37.50)
- The current official guide and latest applicable update take precedence over older release notes.

## Battle rules and learnsets

- The official guide says battles follow the original games unless an MMO addition is documented.
- Update 0.30.50 says all 467 moves were checked to follow Generation IV battle mechanics. The offline reference now includes details and Greek/English descriptions for all 467 standard Gen I–IV moves. The update publishes these examples: Outrage 120 power, Hi Jump Kick 100, Fly 90, Dig 80, Leaf Blade 90, Zap Cannon 120; Waterfall has a 20% flinch chance; Volt Tackle has a 10% paralysis chance; Disable lasts 4–7 turns, Encore 4–8, Taunt 3–5; Struggle costs 1/4 of max HP; Recover, Soft-Boiled, and Milk Drink have 10 PP.
- The same update lists Gen IV spread-move behavior: multi-target moves deal 75% damage in double battles and Surf also hits the ally.
- The official guide says TMs are unlimited and can be used across regions on any compatible species. The Egg Move Tutor teaches species Egg Moves for ₽250,000 per move; the Pokémon must be in the party. Current guide locations: Four Island (Kanto), Route 34 (Johto), and Route 117 (third region).
- EV training uses vanilla Gen III/IV mechanics (no custom MMO EV rule is documented in the guide). Confirmed item sources: Macho Brace 32 BP at the Battle Tower; vitamins 10 BP at the Battle Tower and ₽7,500 each at the Clan Mart (one vitamin type per city, up to 5 per week, bound items). Pokérus and the Gen IV Power item +4 EV bonus are unconfirmed for the MMO.
- The MMO's in-game Dex move tabs are the authoritative learnset for an individual creature. The offline learnset bundled here is a vanilla HeartGold/SoulSilver reference, with documented MMO move-mechanic overrides applied where official updates provide exact values. It is not presented as a complete MMO custom learnset.
- The game runs Generation IV ability mechanics (update 0.30.50). The offline Pokédex bundles current canonical ability slots for National Dex 001–493, including Hidden Ability references added after Gen IV, with Greek and English descriptions. Later-generation slots do not prove MMO availability for that species; the in-game Dex is authoritative.
- Alternate forms available by Gen IV are bundled as separate Pokédex views for Deoxys, Unown, Castform, Burmy, Wormadam, Cherrim, Shellos, Gastrodon, Rotom, Giratina, Shaymin, and Arceus. Form types/stats are reference data; MMO availability and form-change requirements must be checked in-game.

## Hidden Abilities

- Update 0.30.95 introduced Hidden Abilities, shown with a gold Hidden tag. They can be found rarely in hordes or through breeding; an eligible parent passes the Hidden Ability with 60% probability. Ditto never passes it.
- Update 0.30.96 says the Hidden Ability can pass even when the baby only gains that ability after evolving; the Summary and Breeder show the future Hidden Ability. The update also added incense breeding and Sinnoh second abilities for many early species on new catches and Eggs.
- Species-specific exclusions apply to Ranked and tournaments: Politoed with Drizzle, Vulpix/Ninetales with Drought, and Torchic/Combusken/Blaziken with Speed Boost are excluded there, but allowed elsewhere (update 0.30.95).

## Breeding and items

- Parent consumption (official guide, Breeder section): the Breeder stands outside the Day Care, takes both creatures and the Egg is given right away. Both parents stay with the Breeder for good, together with the breeding items they hold. Each breeding therefore also consumes any held Power item or Everstone on the parents.
- Gender selection costs (official guide): ₽12,000 for 50/50 species; ₽20,000 common / ₽35,000 rare at 75/25; ₽25,000 common / ₽60,000 rare at 87.5/12.5.
- An Egg receives three IVs from its parents; the remaining three are the average of both parents' values. Power items lock their matching IV.
- Current rule: Power items always pass that IV (update 0.37.17). This supersedes update 0.37.15's temporary 95% chance.
- Everstone passes the parent's Nature. Parents belonging to different trainers make a shiny six times more likely (official guide).
- Gender fee (choosing the child's sex): live price 0.37.50 is ₽35,000 per player report — the old official-guide tiers (₽12,000 for 50/50 up to ₽60,000 for rare 87.5/12.5) no longer match live pricing. Verify at the Day Care before budgeting.
- Breeding costs ₽15,000 regardless of the parents' natural perfect IVs (update 0.36.64, superseding 0.36.62's temporary scaling price). Power items cost ₽40,000 and Everstone costs ₽15,000 at the Breeder (official guide). Other confirmed sources: Clan Mart — Power item 60 Clan Tokens, Everstone 30; Battle Tower — Power item 176 BP, Everstone 11 BP.
- Because both parents stay with the Breeder along with their held items, the calculator charges held-item prices on every attempt, not once.
- A Bottle Cap costs 40 Hunter Seals and ₽75,000 to apply. It makes one selected stat count as IV 31 for that creature only; capped IVs do not pass to Eggs. Use requires level 50+, at most two Caps per creature, and no more than four perfect stats total. A capped creature is trade-locked for seven days; capped IVs show the ⛭ mark (official guide).

## Evolution and PvP scope

- Evolution conditions use the relevant original game's rules, including time-of-day friendship evolutions; MMO updates can add or correct locations and methods. Check the in-game condition when the MMO differs.
- PvP is level 50. Ranked Standard and Ubers have separate queues; Ubers has no rank (official guide).
- The breeding calculator supports compatible, breedable species across National Dex 001–493 using the offline Gen I–IV reference. This is a compatibility/calculation scope, not a guarantee that every species is obtainable in the MMO; verify availability and rules in the in-game Dex. The active map guide remains FireRed/Kanto; HeartGold map content is still a later project expansion.

## Event schedule (Greek time, from the official guide)

- Route Boss: 7× daily with day-specific hours since 0.37.50 («Route Bosses are back during the day»): Mon/Tue/Thu/Fri 00:15, 04:15, 05:20, 07:15, 12:00, 14:30, 19:15 · Wed 00:15, 04:15, 05:20, 07:15, 11:30, 13:00, 14:30 · Sat 00:15, 04:15, 05:20, 07:15, 08:30, 11:15, 14:30 · Sun 01:05, 04:15, 05:20, 06:20, 07:15, 08:30, 11:15. Stays up to 20 minutes; 15-minute warning via game/Discord/phone. Since 0.37.34 Kanto runs 18 different bosses on a weekly program — every time slot has its own boss with its own name, location and drops (official wiki /wiki/daily).
- Tournaments (sign-ups open 24h before, need 2+ hours played, starts with 4+ online, cap 64): Wednesday 21:00 Standard, Saturday 21:00 Ubers, Sunday 21:00 Standard.
- Catch the Starters!: Wednesday/Saturday/Sunday at 19:40 for 60 minutes; rewards go to the top 3 catches scored by IV, HP and level.
- Clan war sieges: Saturday 23:00–01:00 Greek time (0.37.46 wiki); clan war ends Sunday 23:00 and neutral cities are decided then.
- Other dailies (0.37.50 wiki): King of the Plateau (Indigo Plateau, 10.000₽ challenge, Lv50 Ranked rules) Mon/Tue/Thu/Fri 21:00, Wed 23:00, Sat 12:10–14:10, Sun 12:10–16:10; Last Man Standing and new 2v2 Tournament (`duo` in daily.json, 0.37.48) ALTERNATE weekly Mon/Tue/Thu/Fri 20:00–20:40; NEW Capture the Flag (`ctf`, 0.37.49): Red vs Blue random teams, Flag Points + Flag Shop, daily 10:00–10:45, 16:15–17:00, 22:05–22:50 (Wed/Sat/Sun evening slot 19:12–19:37); leaving early = no rewards. Double EXP daily 02:00–03:00 and 17:00–18:00; Bug Catching Contest Mon/Wed/Fri 03:05 and Tue/Thu/Sat/Sun 18:10; Fishing Contest opposite days; Starters Wed/Sat/Sun 19:40; PvP Tournaments Wed/Sat/Sun 21:00.
- Treasure Hunt: removed from the daily schedule in 0.37.45 — still absent in 0.37.50, don't schedule reminders for it.
- Seasonal events recur yearly: Valentine's 10–16 February (Cerulean/Cianwood), Carnival until Clean Monday. Legendary island events (Southern Island, Birth Island, Navel Rock, Faraway Island, birds, Mewtwo, Johto beasts) open ad-hoc for a few days; ticket/Legend Pass costs 1,000 💎 + 300,000₽; legends are never shiny and can be met once per event.

## Data provenance

- MMO-specific facts above come from the Project Empire guide and update feed.
- Pokémon, evolution, move, stat, and ability reference entries come from PokéAPI and are bundled for offline use. The project normalizes historical types/stats and move values to Gen IV where PokéAPI provides history.
- Greek ability and move descriptions are machine translations of the English reference effects. The English effect remains alongside them; MMO-specific ability behavior may differ and should be confirmed in-game.
