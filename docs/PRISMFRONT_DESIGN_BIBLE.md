# PRISMFRONT: The Fracture — Design Bible

## Identity

**PRISMFRONT: The Fracture** is a mobile-first, science-fantasy match-3 roguelite. The player commands a crystal frontier under pressure from a spreading void. Crystals are tactical units; their colour, shape, military insignia, and rank remain readable during fast cascades.

**Guide character:** NOVA, a holographic tactical intelligence. NOVA introduces systems, gives contextual tips, and can replay the field manual at any time.

## Design pillars

1. **Readable spectacle:** every match, special interaction, cascade, rank promotion, and boss response must be visually distinct.
2. **Build expression:** runs should develop different identities through upgrades, synergies, consumables, and trade-off modifiers.
3. **Meaningful decisions:** the player should understand the objective, risk, cost, and likely benefit before committing.
4. **A world around the board:** command hub, field briefings, supply caches, sector transitions, enemy personalities, unlockable lore, and run reports make the puzzle feel like a larger campaign.
5. **Mobile performance:** use scalable effects, capped pixel ratios, reduced-motion support, and a graceful fallback when WebGL is unavailable.

## Reference research: systems to adapt, not copy

Public materials for *The Incentive Program* describe a match-3 roguelite built around:
- rule-bending trinkets, chance-changing disks, and consumables;
- stable, unstable, and experimental overclocks with different risk/reward profiles;
- bosses, hard levels, distinct starting builds, and unlockable upgrades;
- an item database with discovered, undiscovered, and locked states;
- mid-run saves, run summaries, a tutorial character, and an evolving first-person environment.

These are design patterns, not assets, code, names, narrative, or UI to reproduce. PRISMFRONT should have original mechanics, terminology, story, art, and sound.

## Current implementation

- Rebranded the command hub and metadata as PRISMFRONT.
- Added NOVA with a seven-step interactive field manual and contextual field tips.
- Added a Three.js WebGL crystal-core scene to the command hub and live gameplay.
- Added perspective, bevel, highlight, and shadow treatment to the existing board and crystal pieces.
- Replaced the simple single-note music loop with an original procedural layered cinematic score.
- Added a Quartermaster Supply Cache between sectors. Players can buy run upgrades with earned credits and refresh the offers once per intermission.
- Added Stable, Unstable, and Experimental reactor overclocks with stackable score, cascade, credit, move-budget, and objective-difficulty modifiers.
- Preserved the existing match engine, special pieces, cascade resolver, power-ups, synergies, bosses, profile progression, and multiplayer systems.

## Next development phases

### Phase II — Run identity and strategic depth
- Add three overclock tiers: Stable (small benefit), Unstable (large benefit plus drawback), Experimental (powerful benefit plus serious drawback).
- Add chance-modifier data cards that influence crystal distribution and special-piece frequency.
- Add single-use field consumables with clear charges and activation feedback.
- Expand starting doctrines with distinct initial loadouts and passive rules.
- Add explicit item discovery, unlock conditions, and a codex with locked/discovered states.

### Phase III — Campaign and characters
- Add named frontier sectors with unique board modifiers, environmental identity, and boss mechanics.
- Give each boss a readable telegraph and a counter-strategy.
- Add NOVA's contextual dialogue for first special creation, first cascade, first boss, low moves, and build synergies.
- Add a narrative log, recovered data fragments, and optional secret objectives.

### Phase IV — 3D presentation
- Replace the CSS-depth board with a true 3D board scene while preserving accessible pointer/touch controls.
- Give special pieces unique 3D silhouettes, materials, trails, and detonation choreography.
- Add a fully navigable command-room scene only if performance remains acceptable on mid-range Android devices.
- Provide Low / Balanced / High visual quality presets.

### Phase V — polish and release quality
- Add run summaries, best-run comparisons, and detailed statistics.
- Add soundscape layers for menu, normal play, boss encounters, and victory.
- Add automated tests for match resolution, power-up stacking, purchases, saves, and round transitions.
- Verify mobile touch behaviour, keyboard/controller access, reduced motion, and WebGL fallback.

## Audio direction

Use an original score with broad cinematic qualities: evolving low strings, restrained brass-like synth layers, deep percussion, suspended harmonies, and rising arpeggios. Do not use or imitate a specific copyrighted soundtrack or composer recording. All in-game audio should be original or properly licensed.

## Public reference links

- Outplay official game page: https://outplay.com/games/the-incentive-program/
- Steam store page: https://store.steampowered.com/app/4429290/The_Incentive_Program/
- Steam demo updates and patch notes: https://steamcommunity.com/app/4429290/allnews/
- Three.js documentation: https://threejs.org/docs/
