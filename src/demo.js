// ─── Demo mode ────────────────────────────────────────────────────────────────
// Open the app with ?demo=1 to see it filled with made-up workouts, runs and a
// sample game plan. No login, no API calls, none of my real data. Handy for
// screenshots.

export function isDemo() {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('demo') === '1';
}

const DAY = 24 * 60 * 60 * 1000;
const LBS_PER_KG = 2.20462;

function daysAgo(n, hour = 7) {
  const d = new Date(Date.now() - n * DAY);
  d.setHours(hour, 0, 0, 0);
  return d;
}

// Weights below are written in lbs for readability, then stored in kg the way
// the Hevy API sends them (the app converts back to lbs).
function sets(count, reps, lbs) {
  return Array.from({ length: count }, (_, i) => ({
    index: i,
    set_type: 'normal',
    weight_kg: lbs / LBS_PER_KG,
    reps,
  }));
}

function exercise(index, title, setList) {
  return { index, title, exercise_template_id: '', sets: setList };
}

// Three rotating workouts. `step` grows over the 90 days so the progress
// charts trend upward.
function pushDay(step) {
  return [
    exercise(0, 'Bench Press (Dumbbell)', sets(4, 8, 45 + step * 2.5)),
    exercise(1, 'Chest Fly (Dumbbell)', sets(3, 12, 20 + step)),
    exercise(2, 'Skullcrusher (Dumbbell)', sets(3, 10, 20 + step)),
    exercise(3, 'Push Up', sets(3, 15 + step, 0)),
    exercise(4, 'Plank', sets(3, 1, 0)),
  ];
}

function pullDay(step) {
  return [
    exercise(0, 'Chest Supported Incline Row (Dumbbell)', sets(4, 10, 35 + step * 2.5)),
    exercise(1, 'Pull Up', sets(3, 6 + Math.floor(step / 2), 0)),
    exercise(2, 'Bicep Curl (Dumbbell)', sets(3, 10, 25 + step)),
    exercise(3, 'Crunch', sets(3, 20, 0)),
  ];
}

function fullBodyDay(step) {
  return [
    exercise(0, 'Goblet Squat', sets(3, 10, 40 + step * 2.5)),
    exercise(1, 'Romanian Deadlift (Dumbbell)', sets(3, 10, 40 + step * 2.5)),
    exercise(2, 'Lateral Raise (Dumbbell)', sets(3, 12, 12 + step)),
    exercise(3, 'Shrug (Dumbbell)', sets(3, 12, 45 + step * 2.5)),
    exercise(4, 'Bench Press (Dumbbell)', sets(3, 10, 40 + step * 2.5)),
  ];
}

// Three lifts a week over the last 90 days, newest first like Hevy. The most
// recent full-body day was over a week ago, so shoulders, traps and legs show up
// as neglected.
function buildDemoWorkouts() {
  const plan = {
    'Push Day': pushDay,
    'Pull Day': pullDay,
    'Full Body': fullBodyDay,
  };
  const recent = ['Pull Day', 'Push Day', 'Pull Day', 'Push Day'];
  const cycle = ['Full Body', 'Pull Day', 'Push Day'];
  const workouts = [];
  let n = 0;
  for (let week = 0; week < 13; week++) {
    for (const offset of [2, 4, 7]) {
      const ago = week * 7 + offset;
      if (ago > 88) break;
      const title = n < recent.length ? recent[n] : cycle[(n - recent.length) % cycle.length];
      n++;
      const step = Math.floor((90 - ago) / 9);
      const start = daysAgo(ago);
      workouts.push({
        id: `demo-${ago}`,
        title,
        start_time: start.toISOString(),
        end_time: new Date(start.getTime() + 55 * 60 * 1000).toISOString(),
        exercises: plan[title](step),
      });
    }
  }
  return workouts;
}

// Mimics the Hevy API responses the app asks for.
export function demoHevyResponse(endpoint) {
  if (endpoint === 'workouts') {
    const workouts = buildDemoWorkouts();
    return { page: 1, page_count: 1, workouts };
  }
  if (endpoint === 'exercise_templates') {
    // Empty on purpose: the app falls back to matching exercise names.
    return { page: 1, page_count: 1, exercise_templates: [] };
  }
  return {};
}

// ─── Strava ───────────────────────────────────────────────────────────────────

const RUN_NAMES = ['Morning Run', 'Easy Miles', 'Lunch Run', 'Tempo Tuesday', 'Recovery Jog'];

function buildDemoRuns() {
  const runs = [];
  for (let ago = 88; ago >= 2; ago -= 2) {
    // One long run every two weeks; the last one was 12 days ago, so the
    // "days since a 10+ mile run" banner shows up.
    const isLong = ago % 14 === 12;
    const miles = isLong ? 10.4 : 3 + ((ago * 7) % 30) / 10;
    runs.push({
      id: `9${String(1000000000 + ago * 7919)}`,
      name: isLong ? 'Long Run' : RUN_NAMES[ago % RUN_NAMES.length],
      date: daysAgo(ago, 6),
      miles: Math.round(miles * 10) / 10,
      movingTime: Math.round(miles * 9.5),
    });
  }
  return runs.sort((a, b) => b.date - a.date);
}

// Same shape /api/strava returns.
export function demoStravaData() {
  const runs = buildDemoRuns();
  const now = new Date();

  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

  let weeklyMiles = 0;
  let monthlyMiles = 0;
  const weeklyMilesMap = new Map();
  runs.forEach((run) => {
    if (run.date >= startOfWeek) weeklyMiles += run.miles;
    if (run.date >= startOfMonth) monthlyMiles += run.miles;
    const ws = new Date(run.date);
    ws.setDate(ws.getDate() - ((ws.getDay() + 6) % 7));
    ws.setHours(0, 0, 0, 0);
    const key = ws.toISOString().split('T')[0];
    weeklyMilesMap.set(key, (weeklyMilesMap.get(key) || 0) + run.miles);
  });

  const firstWeek = new Date(Date.now() - 90 * DAY);
  firstWeek.setDate(firstWeek.getDate() - ((firstWeek.getDay() + 6) % 7));
  firstWeek.setHours(0, 0, 0, 0);
  const weeklyMilesData = [];
  for (let d = new Date(firstWeek); d <= now; d.setDate(d.getDate() + 7)) {
    const key = d.toISOString().split('T')[0];
    weeklyMilesData.push({
      week: `${d.getMonth() + 1}/${d.getDate()}`,
      miles: Math.round((weeklyMilesMap.get(key) || 0) * 10) / 10,
    });
  }

  const lastLongRun = runs.find((r) => r.miles >= 10);
  const round = (x) => Math.round(x * 10) / 10;

  return {
    weeklyMiles: round(weeklyMiles),
    monthlyMiles: round(monthlyMiles),
    totalRuns: runs.length,
    totalMiles: round(runs.reduce((s, r) => s + r.miles, 0)),
    weeklyMilesData,
    daysSinceLastLongRun: lastLongRun
      ? Math.floor((Date.now() - lastLongRun.date.getTime()) / DAY)
      : null,
    recentRuns: runs.slice(0, 5).map((r) => ({
      id: r.id,
      name: r.name,
      date: r.date.toISOString().split('T')[0],
      miles: r.miles,
      movingTime: r.movingTime,
    })),
  };
}

// ─── Game plan ────────────────────────────────────────────────────────────────

export const DEMO_GAME_PLAN = `**Monday — Push Day**
- Bench Press (Dumbbell): 4 × 8 @ 72.5 lbs
- Chest Fly (Dumbbell): 3 × 12 @ 32.5 lbs
- Skullcrusher (Dumbbell): 3 × 10 @ 32.5 lbs
- Plank: 3 × 45 sec
Notes: Small bump on the bench press since you hit all 8 reps last week.

**Tuesday — Easy Run**
- Easy run: 4 miles, conversational pace
Notes: Keep it relaxed; this is recovery from Monday.

**Wednesday — Pull Day**
- Chest Supported Incline Row (Dumbbell): 4 × 10 @ 62.5 lbs
- Pull Up: 3 × 12
- Bicep Curl (Dumbbell): 3 × 10 @ 37.5 lbs
- Crunch: 3 × 20
Notes: Try one extra pull-up per set.

**Thursday — Tempo Run**
- Tempo run: 5 miles with 3 at tempo pace
Notes: Warm up for a mile first.

**Friday — Full Body**
- Goblet Squat: 3 × 10 @ 67.5 lbs
- Lateral Raise (Dumbbell): 3 × 12 @ 25 lbs
- Shrug (Dumbbell): 3 × 12 @ 72.5 lbs
- Romanian Deadlift (Dumbbell): 3 × 10 @ 67.5 lbs
Notes: Shoulders, traps and legs haven't been trained in over a week, so they lead today.

**Saturday — Long Run**
- Long run: 10 miles, easy pace
Notes: It's been a while since your last 10-miler.

**Sunday — Rest**
Full rest. A walk or some stretching is plenty.`;
