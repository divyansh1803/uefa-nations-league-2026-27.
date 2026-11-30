# Getting Started

Welcome to the **UEFA Nations League 2026/27 – Tournament Intelligence & AI Predictor**.

## Open the application

- Live application: https://uefa-nations-league-2026-27.ai.studio/
- Source repository: https://github.com/divyansh1803/uefa-nations-league-2026-27.

This is an independent football analytics and tournament-simulation project, not an official UEFA product. Check [UEFA.com](https://www.uefa.com/uefanationsleague/) for authoritative competition information.

## First-time navigation

| Navigation | What to explore |
|---|---|
| Home | Tournament overview, matchday calendar and Fan Arcade |
| Groups | League and group tables |
| Matches | Fixtures, match centre, score editing and simulations |
| Nations | National-team profiles and nation-specific tools |
| Players | Player, captain and coach information |
| Stats | Tournament statistics and rankings |
| Stadiums | Stadium information and venue views |
| 20 Modules | Advanced interactive modules; source currently defines 27 module entries |

Open **More** for the Fixture Atlas, Hall of Champions, Referee Analytics, Road to Finals, Relegation Zone, Europe Map, nation-logo and identity-colour galleries, Knockouts & Odds, 2028–29 Transition, Draw & AI Lab, and History & Trophy.

## Find a feature quickly

1. Select **Guide** in the application header.
2. Choose a category such as Matches & Calendar, Nations & Squads, or Maps, Stats & Labs.
3. Search by feature name, location, description or keyword.
4. Read the card's **Where** instruction.
5. Select its action to navigate to the relevant section.
6. Press **Escape** to close the guide.

The in-app guide contains 19 feature cards in five categories.

## Run locally

### Prerequisites
- Node.js with npm, or Bun.
- Git.
- A code editor such as Visual Studio Code.

### Clone and install

```bash
git clone "https://github.com/divyansh1803/uefa-nations-league-2026-27."
cd uefa-nations-league-2026-27.
npm install
```

Or use `bun install` if Bun is installed.

### Environment variables

The repository's `.env.example` documents:
- `GEMINI_API_KEY` — used for Gemini API calls.
- `APP_URL` — hosted applet URL used by the runtime.

For local development, create `.env.local` if the feature or runtime you are testing requires these values. Never commit real secrets. AI Studio injects configured secrets and the hosted URL at runtime.

### Start the development server

```bash
npm run dev
```

The Vite server is configured for port **3000** and binds to `0.0.0.0`. Open `http://localhost:3000`.

### Available scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run TypeScript checking with `tsc --noEmit` |

## Display preferences

The header provides Light/Dark theme and crest-visibility controls. The current implementation stores these preferences in browser `localStorage`.

Match, group and tournament simulation state is managed in the running application. Do not assume edited scores or simulated results are permanently saved.

## Continue reading

- [User Manual](USER_MANUAL.md)
- [Feature Index](FEATURE_INDEX.md)
- [FAQ](FAQ.md)
