# Fitness Dashboard

A personal fitness analytics dashboard that pulls your workout history from the [Hevy](https://www.hevyapp.com/) app and Strava that surfaces trends, muscle imbalances, and an AI-generated weekly training plan powered by Claude.

---

## Features

| Section | Description |
|---|---|
| **Workout Frequency** | Bar chart showing how many workouts you logged each week over the last 90 days |
| **Volume by Muscle Group** | Total weight lifted per muscle group so you can spot imbalances at a glance |
| **Neglected Muscle Alerts** | Flags any muscle groups you haven't trained in 7+ days |
| **Exercise Progress** | Per-exercise charts tracking volume, max weight, and rep counts over time |
| **Core Tracker** | Dedicated view of your core training frequency and last session date |
| **AI Game Plan** | Claude-powered weekly workout plan generated from your real Hevy data — progressive overload built in |

---

## Tech Stack

- **React 18** — UI framework
- **Vite 5** — dev server and build tool
- **Recharts** — charts and data visualization
- **date-fns** — date math and formatting
- **Hevy REST API** — workout data source
- **Strava OAuth** - running data source
- **Anthropic Claude API** — AI game plan generation
- **Vercel serverless functions** (`api/`) — call Hevy, Strava and Claude server-side so no API key ever reaches the browser

---

## Project Structure

```
fitness-dashboard/
├── api/                      # Vercel serverless functions (all API keys live here)
│   ├── auth.js               # Password login, returns a session token
│   ├── _auth.js              # Token helpers shared by the other functions
│   ├── hevy.js               # Hevy proxy (adds HEVY_API_KEY server-side)
│   ├── strava.js             # Strava token refresh + running data
│   └── game-plan.js          # Claude game plan (SSE stream)
├── src/
│   ├── main.jsx              # React entry point
│   ├── App.jsx               # Root component, data fetching, layout
│   ├── api.js                # Hevy client via /api/hevy (pagination, normalisation kg→lbs)
│   ├── dataUtils.js          # Data transforms (volume, frequency, neglected muscles)
│   ├── App.css               # Global styles
│   └── components/
│       ├── WorkoutFrequency.jsx   # Weekly frequency bar chart
│       ├── VolumeChart.jsx        # Muscle group volume chart
│       ├── NeglectedAlert.jsx     # Neglected muscle group alerts
│       ├── ExerciseChart.jsx      # Per-exercise progress chart
│       ├── CoreTracker.jsx        # Core training tracker
│       └── GamePlan.jsx           # AI weekly game plan
├── vite.config.js            # Vite config
├── package.json
└── index.html
```

---

## Prerequisites

- [Node.js](https://nodejs.org/) v18 or higher
- A [Hevy](https://www.hevyapp.com/) account with an API key
- An [Anthropic](https://console.anthropic.com/) API key (for the AI game plan feature)
- A Strava account with API credentials (Client ID and Client Secret)

---

## Setup

1. **Clone the repo**

   ```bash
   git clone <your-repo-url>
   cd fitness-dashboard
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Create a `.env.local` file** in the project root with your keys (it's gitignored):

   ```env
   HEVY_API_KEY=your_hevy_api_key_here
   ANTHROPIC_API_KEY=your_anthropic_api_key_here
   STRAVA_CLIENT_ID=your_strava_client_id
   STRAVA_CLIENT_SECRET=your_strava_client_secret
   STRAVA_REFRESH_TOKEN=your_strava_refresh_token
   APP_PASSWORD=pick_a_password_for_the_dashboard
   ```

   > **Note:** Every key is server-side only. The browser talks to the functions in `api/`, which add the keys before calling Hevy, Strava or Claude, so no key is ever sent to the client. When you deploy to Vercel, add the same variables in the project's Environment Variables settings.

4. **Get your Hevy API key**
   - Open the Hevy app → Profile → Settings → API
   - Copy your key and paste it into `.env`

5. **Get your Strava credentials**

---

## Running the App

**Development (with hot reload):**

```bash
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173) in your browser.

`npm run dev` serves the front end only. To run the `api/` functions locally too, use the Vercel CLI instead:

```bash
npx vercel dev
```

**Production build:**

```bash
npm run build
```

**Preview the production build locally:**

```bash
npm run preview
```

---

## How the AI Game Plan Works

When you click **Generate Game Plan**, the app sends a summary of your last 90 days of workout data to `/api/game-plan` — a serverless function that calls the Anthropic API server-side with your key. The response streams back as Server-Sent Events (SSE) and renders in real time. The prompt instructs Claude to account for muscle group volume, recency, and your last three workouts when building a progressive 7-day plan.

---

## Notes

- Workout weights are stored in **kg** by the Hevy API and converted to **lbs** for display.
- This app is intended for **local personal use**.
