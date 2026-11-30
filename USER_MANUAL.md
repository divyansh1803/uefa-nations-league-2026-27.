# User Manual

This manual explains the principal areas of the UEFA Nations League 2026/27 application.

> **Important:** This is an independent football analytics and simulation project. Simulated outcomes and model-derived metrics are not official UEFA results, live match feeds or guaranteed predictions.

## 1. Start with the in-app Feature Guide

The application already includes a searchable **Feature Guide & Directory**.

1. Select **Guide** in the top header.
2. Choose **All Features** or one of the five categories.
3. Search by feature name, location, description or keyword.
4. Read the card's **Where** field.
5. Select the card action to open the associated section.
6. Use **Escape** or the close control to dismiss the guide.

Many tools are nested inside major sections, so this guide is the quickest way to locate them.

## 2. Home

Select **Home**. Use the overview to orient yourself around the competition. The page includes the matchday calendar and Fan Arcade.

Suggested route:
1. Review the tournament overview.
2. Scroll to the matchday calendar.
3. Explore matchday windows and result cards.
4. Continue to Fan Arcade to find soundboard and stadium-song controls.

## 3. Groups

Select **Groups** to inspect league and group tables. Competition data is organised into Leagues A, B, C and D. Use league/group controls to review each nation's position and points.

The standings engine calculates table positions from the current fixture state. Simulation actions let you explore how remaining group matches can affect the tables. Treat simulated tables as scenario outputs, not official future results.

## 4. Matches and Live Match Centre

Select **Matches**.

### Find a fixture
Use the available filters and search field. The match centre supports:
- League filter.
- Matchday filter.
- Draws-only filter.
- Referee filter.
- Text search across team, group, referee and venue details.

Select a fixture to load its match-centre details.

### Explore match information
The match centre has views for:
- Match overview.
- Statistics.
- Lineups.
- Officials.
- Penalty shootout information.

Where the selected fixture has relevant data, review its score, goal events, lineups, referee and match details. The interface also includes a goal timeline and match visualisation tools.

### Edit or simulate results
1. Select a fixture.
2. Use score-editing controls to enter a score manually.
3. Use the individual match simulation action to generate a simulated result.
4. Use matchday simulation to simulate a complete matchday.
5. Use the remaining-group-stage action, where available, to simulate outstanding group fixtures.

These actions change the current application state and can affect calculated standings and downstream scenarios. Use the relevant reset control to return to the baseline state.

### Weather and visual analysis
The match centre includes matchday-condition controls and a pitch heatmap overlay. Use a weather preset or open the overlay to explore the presentation of venue conditions and match analysis.

## 5. Nations

Select **Nations** and choose a national team. The Nations Hub brings together nation-specific information and tools, including:
- National-team profile and identity.
- Starting XI and squad presentation.
- Draggable tactical board.
- Head-to-head comparison.
- Shootout history.
- Trophy cabinet.
- Anthem and Fan Pulse area.
- Nation theme controls.

Use the nation selector to switch teams. Other sections, including maps and fixture views, can also link to a selected nation.

## 6. Players

Select **Players** to explore player-focused information. The player area includes profiles and competition-related information such as scoring, playmaking, Player of the Match leaders, captain records and head-coach nationality information.

Use available player or nation selection controls to narrow the information. Player and squad datasets are maintained in repository data modules.

## 7. Stats

Select **Stats** to open statistics and rankings. Use available charts, rankings and filters to compare teams and players. The project includes tournament-performance, historical-performance, discipline and related analytical views.

Check each chart's title, selected scope and metric before comparing nations. Some values are derived by application engines and are not necessarily official match-centre statistics.

## 8. Stadiums

Select **Stadiums** to explore venue information and visual tools. The repository also contains stadium timeline and weather data modules, plus map and globe components.

Select a venue or team where the interface provides a control, then review the displayed information.

## 9. Advanced Modules

Select **20 Modules** in the main navigation. The source currently defines 27 module entries, organised into four categories:
- Simulators & Labs
- D3 & Telemetry
- Tactics & Squads
- History & Games

Choose a module card or tab to open its workspace. The full source catalogue appears in [Feature Index](FEATURE_INDEX.md).

## 10. More menu

Open **More** to access additional sections.

- **The Nations League Fixture Atlas:** explore a nation's 2026/27 route, fixtures and relevant play-off pathway.
- **Hall of Champions:** explore historical winners and tournament legacy.
- **Referee Analytics:** inspect referee-related metrics; related match selection can open the match centre.
- **Road to Finals (QFs):** view the quarter-final bracket and two-legged tie pathway, run knockout simulation and open the winner celebration.
- **Relegation Zone:** review promotion, relegation and play-off positions.
- **Europe Map (54):** explore the geographic view; an interactive globe component is also included.
- **Nation Logos (54):** inspect federation crests.
- **Identity Colours (54):** review national identity and colour palettes.
- **Knockouts & Odds:** explore the finals-stage bracket, title-probability presentation and tournament scenarios.
- **2028–29 Transition:** explore the competition transition and allocation logic represented by the application.
- **Draw & AI Lab:** explore custom group-draw and simulation tools.
- **History & Trophy:** explore previous editions, historical finals and trophy material.

## 11. Header controls

The header includes:
- **Anthem:** play or stop the Nations League anthem.
- **Theme:** switch between Light and Dark.
- **Logos:** show or hide team crests.
- **Broadcast:** open broadcast-style display mode.
- **Guide:** open the searchable Feature Guide.
- **Reset:** return simulated matchday and knockout data to the configured baseline.
- **Search:** find a nation and navigate to its related view.

Some controls may be hidden at smaller screen widths. Use the responsive navigation menu on mobile.

## 12. Simulations and saved preferences

The project contains separate match, group-stage and knockout simulation logic. Simulations are for exploring possible scenarios.

The application stores Light/Dark theme and crest-visibility preference in browser `localStorage`. Other match and tournament state is managed in the running React application. Do not treat an edited score or simulated tournament as permanently saved unless a dedicated save/export function is explicitly shown.

## 13. Data verification

The repository contains structured local datasets for teams, players, captains, coaches, fixtures, lineups, match events, venues, historical editions, awards and analytics.

For facts that can change—official fixtures, kick-off times, venues, referees, lineups and match events—cross-check [UEFA.com](https://www.uefa.com/uefanationsleague/). Simulations and derived analytics are separate from UEFA's official match records.
