// storage.js — работа с состоянием приложения в localStorage

const STORAGE_KEY = 'gymapp_state_v1';

function uid(prefix) {
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function defaultState() {
  const muscleGroups = DEFAULT_MUSCLE_GROUPS.map(g => ({
    ...g,
    targetSetsPerWeek: VOLUME_BY_LEVEL.beginner
  }));
  return {
    version: 1,
    onboarded: false,
    settings: {
      experienceLevel: 'beginner',
      weightUnit: 'кг'
    },
    muscleGroups,
    exercises: DEFAULT_EXERCISES.map(e => ({ ...e, custom: false })),
    // splitTemplate: { '1'..'7' (1=понедельник) : { label, exerciseIds: [] } | null }
    splitTemplate: { '1': null, '2': null, '3': null, '4': null, '5': null, '6': null, '7': null },
    // adhocDays: { 'YYYY-MM-DD': { label, exerciseIds:[] } } — разовые тренировки поверх плана,
    // не изменяют регулярный недельный шаблон
    adhocDays: {},
    logs: [] // { id, date:'YYYY-MM-DD', exerciseId, sets:[{reps,weight}] }
  };
}

const Store = {
  _state: null,

  load() {
    if (this._state) return this._state;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      this._state = raw ? JSON.parse(raw) : defaultState();
    } catch (e) {
      console.error('Ошибка чтения хранилища, создаю новое состояние', e);
      this._state = defaultState();
    }
    return this._state;
  },

  save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this._state));
  },

  get state() {
    return this.load();
  },

  reset() {
    this._state = defaultState();
    this.save();
  },

  exportJSON() {
    return JSON.stringify(this.state, null, 2);
  },

  importJSON(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || !parsed.exercises || !parsed.muscleGroups) {
      throw new Error('Файл не похож на резервную копию этого приложения');
    }
    this._state = parsed;
    this.save();
  }
};

function todayISO() {
  const d = new Date();
  return isoFromDate(d);
}

function isoFromDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

// 1 (понедельник) .. 7 (воскресенье)
function isoWeekday(dateOrIso) {
  const d = typeof dateOrIso === 'string' ? new Date(dateOrIso + 'T00:00:00') : dateOrIso;
  const jsDay = d.getDay(); // 0=вс..6=сб
  return jsDay === 0 ? 7 : jsDay;
}

// Начало недели (понедельник) для даты
function startOfWeek(dateOrIso) {
  const d = typeof dateOrIso === 'string' ? new Date(dateOrIso + 'T00:00:00') : new Date(dateOrIso);
  const wd = isoWeekday(d);
  d.setDate(d.getDate() - (wd - 1));
  d.setHours(0, 0, 0, 0);
  return d;
}
