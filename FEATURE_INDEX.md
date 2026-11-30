# Feature Index

A map of the major areas and interactive features in the UEFA Nations League 2026/27 application. For step-by-step usage, see the [User Manual](USER_MANUAL.md). The application also includes its own searchable **Guide** in the header.

## 1. Main navigation

| Navigation label | Purpose |
|---|---|
| Home | Tournament overview, matchday calendar and Fan Arcade |
| Groups | League and group standings |
| Matches | Fixtures and Live Match Centre |
| Nations | National-team profiles and tools |
| Players | Player, captain and coach information |
| Stats | Statistics and rankings |
| Stadiums | Stadium and venue exploration |
| 20 Modules | Advanced interactive modules |

**Module count note:** the navigation label is currently **20 Modules**, while the source file defines 27 module entries. This index lists all 27 entries currently present in `AdvancedModulesView.tsx`.

## 2. More menu

| Destination | What it covers |
|---|---|
| The Nations League Fixture Atlas | Nation-by-nation fixture route and play-off journey |
| Hall of Champions | Historical winners and competition legacy |
| Referee Analytics | Referee-related metrics and match navigation |
| Road to Finals (QFs) | Quarter-final bracket and knockout simulation |
| Relegation Zone | Promotion, relegation and play-off positions |
| Europe Map (54) | Geographic view of participating nations |
| Nation Logos (54) | Federation crest gallery |
| Identity Colours (54) | National identity and colour gallery |
| Knockouts & Odds | Finals bracket and tournament scenario probabilities |
| 2028–29 Transition | Competition transition and allocation view |
| Draw & AI Lab | Custom draw and simulation tools |
| History & Trophy | Historical editions, finals and trophy archive |

## 3. In-app Feature Guide

The searchable guide contains 19 cards across five categories.

### Celebrations & Audio
1. **Trophy Celebration & Nation Color Fireworks** — winner celebration and nation-colour fireworks.
2. **Anthem & Fan Pulse Library** — nation anthem and fan-pulse playback area.
3. **FIFA 26 Bowl Sounds & 1–2 Min Stadium Songs** — Fan Arcade soundboard and stadium-song player.
4. **UEFA Nations League Official Anthem Bar** — persistent header anthem controls.

### Matches & Calendar
5. **Matchday Calendar & Finished Result Cards** — matchday windows and result cards on Home.
6. **Matches & Live Match Centre** — fixture filtering, match simulation and match details.
7. **League Tables & 14 Groups Standings** — league tables and qualification-zone indicators.
8. **Fixture Atlas (All 54 Roadmaps + Play-offs)** — nation fixture routes and play-off paths.

### Nations & Squads
9. **Nations Hub (54 Squads, Tactical Board & Themes)** — national profiles, lineups, tactical board and comparison tools.
10. **Players, Captains & Coach Nationality Registry** — player, captain and coach information.
11. **54 Nation Logos & Identity Colours Galleries** — crest and national-colour galleries.

### Knockouts & Play-offs
12. **Road to the Finals (Quarter-Finals & March 2027)** — quarter-final bracket and knockout actions.
13. **Knockouts, Final Four & Monte Carlo Odds** — finals bracket and scenario probabilities.
14. **2028–29 Transition & Relegation Zone** — promotion, relegation and transition information.
15. **Hall of Champions & History Archive** — historical winners, finals and awards.

### Maps, Stats & Labs
16. **20+ Advanced Pro Modules (Penalty Arena, Quiz & More)** — advanced interactive module collection.
17. **Stats Lab, Referee Analytics & Draw / AI Lab** — statistical, referee and draw tools.
18. **European Stadiums & Interactive 54-Nation Map** — venues and geographic views.
19. **Live Broadcast Mode, Light/Dark & Logo Controls** — display and header controls.

## 4. Advanced module catalogue

The source defines 27 module entries in four categories.

### Simulators & Labs

| No. | Module |
|---:|---|
| 01 | Draw Simulator |
| 02 | What-If Calculator |
| 04 | Penalty Arena |
| 23 | Giant-Killer Lab |
| 24 | Golden Boot Race |
| 25 | Stadium Fortress |

### D3 & Telemetry

| No. | Module |
|---:|---|
| 07 | Goal Timing Lab |
| 11 | Tactical Efficiency |
| 13 | 54-Nation Form |
| 14 | xG Performance Gap |
| 15 | 6-Zone Defense Grid |
| 18 | FIFA vs UNL Delta |
| 21 | Set-Piece Intelligence |
| 22 | League Dynamics (D3) |

### Tactics & Squads

| No. | Module |
|---:|---|
| 03 | Travel & Fatigue |
| 05 | Squad Valuation |
| 06 | Away Supporters |
| 09 | XI Studio |
| 12 | Defense Resilience |
| 19 | Home vs Away Split |
| 20 | Goal Chain & Window |
| 26 | Tactical Radar |

### History & Games

| No. | Module |
|---:|---|
| 08 | Rivalry Radar |
| 10 | Trophy Vault |
| 16 | Match Officials |
| 17 | Matchday MVPs |
| 27 | Blind Stat Detective |

## 5. Match Centre tools

- League filter.
- Matchday filter.
- Draws-only filter.
- Referee filter.
- Text search across fixture-related details.
- Match overview, statistics, lineups, officials and shootout tabs.
- Manual score update.
- Individual match simulation.
- Matchday simulation.
- Remaining group-stage simulation.
- Matchday weather-condition controls.
- Pitch heatmap overlay.
- Match timeline and fullscreen timeline.
- Live match modal.
- Broadcast-mode navigation.

## 6. Nations Hub tools

- National-team profile and identity presentation.
- Starting XI graphics.
- Squad presentation.
- Draggable tactical board.
- Head-to-head comparison.
- Shootout history.
- Trophy cabinet.
- Anthem and Fan Pulse library.
- Nation theme selection.

## 7. Data and engine catalogue

The repository contains dedicated data and logic modules for:
- National teams, captains and head coaches.
- Players, portraits and team photos.
- Fixtures, lineups, goal events and venues.
- Historical editions, awards and rivalries.
- National flags, federation crests and colour palettes.
- Stadium timelines and weather datasets.
- League standings and 2028–29 transition allocation.
- Match and tournament simulation.
- Injury-status simulation.
- Referee analytics.
- Squad analytics and geographic projection.

## 8. Header and display controls

- Anthem playback controls.
- Light/Dark theme switch.
- Crest visibility switch.
- Broadcast Mode.
- Search.
- Feature Guide.
- Reset simulation state.

## Related documentation
- [Getting Started](GETTING_STARTED.md)
- [User Manual](USER_MANUAL.md)
- [FAQ](FAQ.md)
