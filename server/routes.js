const express = require('express');
const crypto = require('crypto');
const store = require('./store');
const { listSessions } = require('./sessions');
const scheduler = require('./scheduler');

const router = express.Router();

const ALL_DAYS = ['mon','tue','wed','thu','fri','sat','sun'];

function validateSchedule(input) {
  const errors = [];
  if (!input || typeof input !== 'object') return ['body must be an object'];
  if (!input.sessionId || typeof input.sessionId !== 'string') errors.push('sessionId required');
  if (!input.startTime || !/^\d{1,2}:\d{2}$/.test(input.startTime)) errors.push('startTime must be HH:MM');
  if (input.repeatUntil && !/^\d{1,2}:\d{2}$/.test(input.repeatUntil)) errors.push('repeatUntil must be HH:MM');
  if (input.daysOfWeek && !Array.isArray(input.daysOfWeek)) errors.push('daysOfWeek must be array');
  if (input.daysOfWeek) {
    for (const d of input.daysOfWeek) if (!ALL_DAYS.includes(d)) errors.push(`bad day: ${d}`);
  }
  return errors;
}

router.get('/state', (req, res) => {
  res.json({
    schedules: store.getSchedules(),
    history: store.getHistory(),
    now: new Date().toISOString(),
  });
});

router.get('/schedules', (req, res) => {
  res.json(store.getSchedules());
});

router.post('/schedules', (req, res) => {
  const errors = validateSchedule(req.body);
  if (errors.length) return res.status(400).json({ errors });
  const schedule = {
    id: crypto.randomUUID(),
    label: req.body.label || '',
    sessionId: req.body.sessionId,
    cwd: req.body.cwd || null,
    startTime: req.body.startTime,
    repeatUntil: req.body.repeatUntil || null,
    daysOfWeek: req.body.daysOfWeek || ['mon','tue','wed','thu','fri'],
    enabled: req.body.enabled !== false,
    createdAt: new Date().toISOString(),
  };
  store.upsertSchedule(schedule);
  scheduler.registerSchedule(schedule);
  res.status(201).json(schedule);
});

router.put('/schedules/:id', (req, res) => {
  const existing = store.getSchedules().find((s) => s.id === req.params.id);
  if (!existing) return res.status(404).json({ error: 'not found' });
  const errors = validateSchedule({ ...existing, ...req.body });
  if (errors.length) return res.status(400).json({ errors });
  const merged = { ...existing, ...req.body, id: existing.id };
  store.upsertSchedule(merged);
  scheduler.registerSchedule(merged);
  res.json(merged);
});

router.delete('/schedules/:id', (req, res) => {
  scheduler.clearJob(req.params.id);
  store.deleteSchedule(req.params.id);
  res.status(204).end();
});

router.post('/schedules/:id/fire', async (req, res) => {
  const schedule = store.getSchedules().find((s) => s.id === req.params.id);
  if (!schedule) return res.status(404).json({ error: 'not found' });
  const result = await scheduler.fireOnce(schedule, new Date(), 'manual');
  res.json(result);
});

router.get('/sessions', (req, res) => {
  res.json(listSessions());
});

router.get('/history', (req, res) => {
  res.json(store.getHistory());
});

module.exports = router;
