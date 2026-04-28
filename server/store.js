const fs = require('fs');
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const SCHEDULES_PATH = path.join(DATA_DIR, 'schedules.json');
const HISTORY_PATH = path.join(DATA_DIR, 'history.json');

function ensureFile(p, fallback) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(p)) fs.writeFileSync(p, JSON.stringify(fallback, null, 2));
}

ensureFile(SCHEDULES_PATH, []);
ensureFile(HISTORY_PATH, []);

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function writeJson(p, data) {
  fs.writeFileSync(p, JSON.stringify(data, null, 2));
}

function getSchedules() {
  return readJson(SCHEDULES_PATH);
}

function saveSchedules(list) {
  writeJson(SCHEDULES_PATH, list);
}

function upsertSchedule(schedule) {
  const list = getSchedules();
  const idx = list.findIndex((s) => s.id === schedule.id);
  if (idx >= 0) list[idx] = schedule;
  else list.push(schedule);
  saveSchedules(list);
  return schedule;
}

function deleteSchedule(id) {
  const list = getSchedules().filter((s) => s.id !== id);
  saveSchedules(list);
}

function getHistory() {
  return readJson(HISTORY_PATH);
}

function appendHistory(entry) {
  const list = getHistory();
  list.push(entry);
  // keep last 500 entries
  if (list.length > 500) list.splice(0, list.length - 500);
  writeJson(HISTORY_PATH, list);
  return entry;
}

module.exports = {
  getSchedules,
  saveSchedules,
  upsertSchedule,
  deleteSchedule,
  getHistory,
  appendHistory,
};
