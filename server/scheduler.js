const cron = require('node-cron');
const { getSchedules, getHistory, appendHistory } = require('./store');
const { sendWarmup } = require('./claude');

const WINDOW_MS = 5 * 60 * 60 * 1000;
const MISSED_GRACE_MS = 30 * 60 * 1000;

const cronJobs = new Map(); // scheduleId -> [cron task]
const repeatTimers = new Map(); // scheduleId -> Timeout

const DAY_TO_CRON = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

function parseHM(hm) {
  const [h, m] = hm.split(':').map(Number);
  return { h, m };
}

function todayAt(hm, base = new Date()) {
  const { h, m } = parseHM(hm);
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d;
}

function formatWarmupMessage(date) {
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  let h = date.getHours();
  const m = date.getMinutes();
  const ampm = h >= 12 ? 'pm' : 'am';
  h = h % 12 || 12;
  const mm = String(m).padStart(2, '0');
  return `${days[date.getDay()]} ${h}:${mm}${ampm}`;
}

function clearJob(scheduleId) {
  const tasks = cronJobs.get(scheduleId) || [];
  for (const t of tasks) {
    try { t.stop(); } catch {}
  }
  cronJobs.delete(scheduleId);
  const timer = repeatTimers.get(scheduleId);
  if (timer) {
    clearTimeout(timer);
    repeatTimers.delete(scheduleId);
  }
}

async function fireOnce(schedule, scheduledFor, kind = 'scheduled') {
  const now = new Date();
  const message = formatWarmupMessage(scheduledFor || now);
  const id = `${schedule.id}-${(scheduledFor || now).getTime()}`;
  console.log(`[fire] ${schedule.label || schedule.id} @ ${(scheduledFor || now).toISOString()} (${kind})`);
  const result = await sendWarmup({ sessionId: schedule.sessionId, cwd: schedule.cwd, message });
  appendHistory({
    id,
    scheduleId: schedule.id,
    scheduledFor: (scheduledFor || now).toISOString(),
    firedAt: new Date().toISOString(),
    kind,
    ok: result.ok,
    exitCode: result.exitCode,
    durationMs: result.durationMs,
    message,
    error: result.ok ? null : (result.stderr || '').slice(0, 500),
  });
  return result;
}

function scheduleNextRepeat(schedule, justFiredAt) {
  if (!schedule.repeatUntil) return;
  const next = new Date(justFiredAt.getTime() + WINDOW_MS);
  const cutoff = todayAt(schedule.repeatUntil, justFiredAt);
  // If cutoff is "00:00", treat as end of day
  let effectiveCutoff = cutoff;
  if (schedule.repeatUntil === '00:00') {
    effectiveCutoff = new Date(justFiredAt);
    effectiveCutoff.setHours(23, 59, 59, 999);
  }
  if (next > effectiveCutoff) return;
  const delay = next.getTime() - Date.now();
  const timer = setTimeout(async () => {
    repeatTimers.delete(schedule.id);
    await fireOnce(schedule, next, 'repeat');
    // re-read schedule in case it was disabled
    const fresh = getSchedules().find((s) => s.id === schedule.id);
    if (fresh && fresh.enabled) scheduleNextRepeat(fresh, next);
  }, Math.max(0, delay));
  repeatTimers.set(schedule.id, timer);
}

function registerSchedule(schedule) {
  clearJob(schedule.id);
  if (!schedule.enabled) return;
  const { h, m } = parseHM(schedule.startTime);
  const days = (schedule.daysOfWeek || ['mon','tue','wed','thu','fri'])
    .map((d) => DAY_TO_CRON[d])
    .filter((d) => d !== undefined);
  const dow = days.length ? days.join(',') : '*';
  const expr = `${m} ${h} * * ${dow}`;
  const task = cron.schedule(expr, async () => {
    const now = new Date();
    const scheduledFor = todayAt(schedule.startTime, now);
    await fireOnce(schedule, scheduledFor, 'scheduled');
    const fresh = getSchedules().find((s) => s.id === schedule.id);
    if (fresh && fresh.enabled && fresh.repeatUntil) {
      scheduleNextRepeat(fresh, scheduledFor);
    }
  });
  cronJobs.set(schedule.id, [task]);
  console.log(`[register] ${schedule.label || schedule.id} cron="${expr}"`);
}

function recoverMissed() {
  const schedules = getSchedules().filter((s) => s.enabled);
  const history = getHistory();
  const now = new Date();
  for (const schedule of schedules) {
    const expected = todayAt(schedule.startTime, now);
    if (expected > now) continue;
    const fired = history.find((h) =>
      h.scheduleId === schedule.id &&
      Math.abs(new Date(h.scheduledFor).getTime() - expected.getTime()) < 60_000
    );
    if (fired) continue;
    const lateBy = now.getTime() - expected.getTime();
    if (lateBy <= MISSED_GRACE_MS) {
      console.log(`[recover] firing missed ping for ${schedule.id} (${Math.round(lateBy/1000)}s late)`);
      fireOnce(schedule, expected, 'recovered').then(() => {
        if (schedule.repeatUntil) scheduleNextRepeat(schedule, expected);
      });
    } else {
      const id = `missed-${schedule.id}-${expected.getTime()}`;
      const already = history.find((h) => h.id === id);
      if (!already) {
        appendHistory({
          id,
          scheduleId: schedule.id,
          scheduledFor: expected.toISOString(),
          firedAt: null,
          kind: 'missed',
          ok: false,
          exitCode: null,
          durationMs: 0,
          message: '(missed — grace exceeded)',
          error: null,
        });
      }
    }
  }
}

function recoverInFlightRepeats() {
  const schedules = getSchedules().filter((s) => s.enabled && s.repeatUntil);
  const history = getHistory();
  const now = new Date();
  for (const schedule of schedules) {
    const last = [...history]
      .filter((h) => h.scheduleId === schedule.id && h.firedAt)
      .sort((a, b) => new Date(b.firedAt).getTime() - new Date(a.firedAt).getTime())[0];
    if (!last) continue;
    const lastTime = new Date(last.scheduledFor);
    const next = new Date(lastTime.getTime() + WINDOW_MS);
    if (next > now) {
      scheduleNextRepeat(schedule, lastTime);
    }
  }
}

function rebuildAll() {
  for (const id of [...cronJobs.keys(), ...repeatTimers.keys()]) clearJob(id);
  const list = getSchedules();
  for (const s of list) registerSchedule(s);
  recoverMissed();
  recoverInFlightRepeats();
}

module.exports = {
  rebuildAll,
  registerSchedule,
  clearJob,
  fireOnce,
  formatWarmupMessage,
  WINDOW_MS,
};
