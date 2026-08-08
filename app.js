// app.js — контроллер приложения: навигация + вью

const DOW_NAMES = ['', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
const DOW_SHORT = ['', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const MONTH_NAMES = ['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const MONTH_NAMES_NOM = ['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];

let calendarCursor = new Date(); // текущий отображаемый месяц в календаре
let selectedCalDate = todayISO();

function toast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), 1800);
}

function exById(id) { return Store.state.exercises.find(e => e.id === id); }
function groupById(id) { return Store.state.muscleGroups.find(g => g.id === id); }

function init() {
  document.getElementById('header-date').textContent = formatHeaderDate(new Date());

  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchView(btn.dataset.view));
  });

  document.getElementById('cal-prev').addEventListener('click', () => { calendarCursor.setMonth(calendarCursor.getMonth() - 1); renderCalendar(); });
  document.getElementById('cal-next').addEventListener('click', () => { calendarCursor.setMonth(calendarCursor.getMonth() + 1); renderCalendar(); });

  if (!Store.state.onboarded) {
    switchView('settings');
    renderSettings();
  } else {
    switchView('today');
  }
  renderToday();
  renderCalendar();
  renderProgress();
  renderSettings();
}

function switchView(view) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.view === view));
  document.getElementById('view-' + view).classList.add('active');
  if (view === 'today') renderToday();
  if (view === 'calendar') renderCalendar();
  if (view === 'progress') renderProgress();
  if (view === 'settings') renderSettings();
}

function formatHeaderDate(d) {
  return DOW_NAMES[isoWeekday(d)] + ', ' + d.getDate() + ' ' + MONTH_NAMES[d.getMonth()];
}

/* =========================================================
   ВЬЮ: СЕГОДНЯ
   ========================================================= */

function renderToday() {
  const iso = todayISO();
  const wd = String(isoWeekday(iso));
  const plan = Store.state.adhocDays[iso] || Store.state.splitTemplate[wd];
  const content = document.getElementById('today-content');

  renderVolumeStrip('today-volume-strip', plan ? plan.exerciseIds : null);

  if (!Store.state.onboarded) {
    content.innerHTML = `<div class="empty-state">
      <div class="big">🏋️</div>
      <p>Сначала настрой свой план тренировок на неделю — это займёт минуту.</p>
      <button class="btn btn-accent" onclick="switchView('settings')">Настроить план</button>
    </div>`;
    return;
  }

  if (!plan || !plan.exerciseIds.length) {
    content.innerHTML = `<div class="empty-state">
      <div class="big">😴</div>
      <p>Сегодня по плану день отдыха.</p>
      <button class="btn btn-ghost" onclick="openAdHocPicker()">Всё равно потренироваться</button>
    </div>`;
    return;
  }

  const todaysLogs = Store.state.logs.filter(l => l.date === iso);
  let html = `<div class="card-sub" style="margin-bottom:10px;">${escapeHtml(plan.label)}</div>`;
  plan.exerciseIds.forEach(exId => {
    const ex = exById(exId);
    if (!ex) return;
    html += renderExerciseCard(ex, todaysLogs.find(l => l.exerciseId === exId));
  });
  content.innerHTML = html;
  attachExerciseCardHandlers();
}

function renderVolumeStrip(elId, exerciseIdsToday) {
  const { byGroup } = Progression.weeklyVolumeByGroup(todayISO());
  const relevantGroupIds = exerciseIdsToday
    ? [...new Set(exerciseIdsToday.map(id => exById(id) && exById(id).group).filter(Boolean))]
    : Store.state.muscleGroups.map(g => g.id);

  const groups = Store.state.muscleGroups.filter(g => relevantGroupIds.includes(g.id));
  const el = document.getElementById(elId);
  if (!groups.length) { el.innerHTML = ''; return; }

  el.innerHTML = groups.map(g => {
    const val = byGroup[g.id] || 0;
    const pct = Math.min(100, Math.round((val / g.targetSetsPerWeek) * 100));
    return `<div class="vol-pill">
      <div class="name">${escapeHtml(g.name)}</div>
      <div class="num">${val}<span style="color:#9195a1;font-weight:500;">/${g.targetSetsPerWeek}</span></div>
      <div class="vol-bar"><i style="width:${pct}%"></i></div>
    </div>`;
  }).join('');
}

function renderExerciseCard(ex, existingLog) {
  const target = Progression.getNextTarget(ex);
  const setsCount = existingLog ? existingLog.sets.length : target.targetSets;
  const sets = [];
  for (let i = 0; i < setsCount; i++) {
    const s = existingLog ? existingLog.sets[i] : null;
    sets.push({
      reps: s ? s.reps : (target.isFirstTime ? '' : target.targetReps),
      weight: s ? s.weight : (target.isFirstTime ? '' : target.targetWeight)
    });
  }

  const targetLine = target.isFirstTime
    ? `Первая тренировка — введи свой рабочий вес и повторы`
    : `Цель: ${target.targetWeight} кг × ${target.targetReps} повт. × ${target.targetSets} подх.`;

  return `<div class="card exercise-card" data-exid="${ex.id}">
    <div class="exercise-head">
      <div>
        <div class="exercise-name">${escapeHtml(ex.name)}</div>
        <span class="tag">${escapeHtml(groupById(ex.group)?.name || '')}</span>
      </div>
      ${existingLog ? '<span class="done-badge">Сохранено</span>' : ''}
    </div>
    <div class="exercise-target">${targetLine}</div>
    <div class="exercise-note">${escapeHtml(target.note || '')}</div>
    <div class="sets-table" data-sets>
      ${sets.map((s, i) => renderSetRow(i, s)).join('')}
    </div>
    <div class="set-actions">
      <button class="btn btn-sm" data-action="add-set">+ подход</button>
      <button class="btn btn-sm btn-accent" data-action="save-exercise">Сохранить</button>
    </div>
  </div>`;
}

function renderSetRow(idx, set) {
  return `<div class="set-row" data-set-row>
    <div class="set-idx">${idx + 1}</div>
    <div class="field" style="margin:0;"><input type="number" inputmode="decimal" placeholder="кг" step="0.5" min="0" value="${set.weight !== '' && set.weight != null ? set.weight : ''}" data-field="weight"></div>
    <div class="field" style="margin:0;"><input type="number" inputmode="numeric" placeholder="повт." min="0" value="${set.reps !== '' && set.reps != null ? set.reps : ''}" data-field="reps"></div>
    <button class="set-remove" data-action="remove-set" aria-label="Удалить подход">×</button>
  </div>`;
}

function attachExerciseCardHandlers() {
  document.querySelectorAll('.exercise-card').forEach(card => {
    card.querySelector('[data-action="add-set"]').addEventListener('click', () => {
      const table = card.querySelector('[data-sets]');
      const idx = table.children.length;
      table.insertAdjacentHTML('beforeend', renderSetRow(idx, { reps: '', weight: '' }));
      bindRemoveButtons(card);
    });
    card.querySelector('[data-action="save-exercise"]').addEventListener('click', () => saveExerciseLog(card));
    bindRemoveButtons(card);
  });
}

function bindRemoveButtons(card) {
  card.querySelectorAll('[data-action="remove-set"]').forEach(btn => {
    btn.onclick = () => {
      const rows = card.querySelectorAll('[data-set-row]');
      if (rows.length <= 1) { toast('Нужен хотя бы один подход'); return; }
      btn.closest('[data-set-row]').remove();
      card.querySelectorAll('[data-set-row]').forEach((r, i) => r.querySelector('.set-idx').textContent = i + 1);
    };
  });
}

function saveExerciseLog(card) {
  const exId = card.dataset.exid;
  const rows = [...card.querySelectorAll('[data-set-row]')];
  const sets = rows.map(r => ({
    weight: parseFloat(r.querySelector('[data-field="weight"]').value) || 0,
    reps: parseInt(r.querySelector('[data-field="reps"]').value) || 0
  })).filter(s => s.reps > 0);

  if (!sets.length) { toast('Заполни хотя бы один подход'); return; }

  const iso = todayISO();
  const state = Store.state;
  const existingIdx = state.logs.findIndex(l => l.date === iso && l.exerciseId === exId);
  const entry = { id: existingIdx >= 0 ? state.logs[existingIdx].id : uid('log'), date: iso, exerciseId: exId, sets };
  if (existingIdx >= 0) state.logs[existingIdx] = entry; else state.logs.push(entry);
  Store.save();
  toast('Упражнение сохранено ✓');
  renderToday();
}

function openAdHocPicker() {
  const groups = Store.state.muscleGroups;
  const exercises = Store.state.exercises;
  const body = groups.map(g => `
    <div class="grp">${escapeHtml(g.name)}</div>
    ${exercises.filter(e => e.group === g.id).map(e => `
      <div class="picker-row">
        <input type="checkbox" id="adhoc-${e.id}" value="${e.id}">
        <label for="adhoc-${e.id}">${escapeHtml(e.name)}</label>
      </div>
    `).join('')}
  `).join('');

  openModal('Выбери упражнения на сегодня', `
    <div class="exercise-picker">${body}</div>
    <button class="btn btn-accent btn-block" id="adhoc-confirm">Добавить в сегодняшнюю тренировку</button>
  `);

  document.getElementById('adhoc-confirm').addEventListener('click', () => {
    const chosen = [...document.querySelectorAll('.exercise-picker input:checked')].map(i => i.value);
    if (!chosen.length) { toast('Выбери хотя бы одно упражнение'); return; }
    const iso = todayISO();
    const prev = Store.state.adhocDays[iso];
    Store.state.adhocDays[iso] = { label: 'Внеплановая тренировка', exerciseIds: [...new Set([...(prev?.exerciseIds || []), ...chosen])] };
    Store.save();
    closeModal();
    renderToday();
  });
}

/* =========================================================
   МОДАЛЬНОЕ ОКНО (переиспользуемое)
   ========================================================= */

function openModal(title, bodyHtml) {
  closeModal();
  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'active-modal';
  overlay.innerHTML = `<div class="modal-sheet">
    <div class="modal-title">${escapeHtml(title)}</div>
    ${bodyHtml}
  </div>`;
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeModal(); });
  document.body.appendChild(overlay);
}
function closeModal() {
  const m = document.getElementById('active-modal');
  if (m) m.remove();
}

/* =========================================================
   ВЬЮ: КАЛЕНДАРЬ
   ========================================================= */

function renderCalendar() {
  document.getElementById('cal-month-label').textContent =
    MONTH_NAMES_NOM[calendarCursor.getMonth()] + ' ' + calendarCursor.getFullYear();

  const grid = document.getElementById('cal-grid');
  const year = calendarCursor.getFullYear(), month = calendarCursor.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = isoWeekday(firstOfMonth) - 1; // сколько дней предыдущего месяца показать
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const logsByDate = {};
  Store.state.logs.forEach(l => { logsByDate[l.date] = (logsByDate[l.date] || 0) + 1; });

  let cells = DOW_SHORT.slice(1).map(d => `<div class="cal-dow">${d}</div>`).join('');

  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
  const startDate = new Date(year, month, 1 - startOffset);

  for (let i = 0; i < totalCells; i++) {
    const d = new Date(startDate);
    d.setDate(startDate.getDate() + i);
    const iso = isoFromDate(d);
    const isOtherMonth = d.getMonth() !== month;
    const isToday = iso === todayISO();
    const isSelected = iso === selectedCalDate;
    const wd = String(isoWeekday(d));
    const hasPlan = !!(Store.state.adhocDays[iso] || Store.state.splitTemplate[wd]);
    const hasLog = !!logsByDate[iso];

    cells += `<button class="cal-day${isOtherMonth ? ' other-month' : ''}${isToday ? ' today' : ''}${isSelected ? ' selected' : ''}" data-date="${iso}">
      <span>${d.getDate()}</span>
      ${hasLog ? '<span class="cal-dot"></span>' : (hasPlan && !isOtherMonth ? '<span class="cal-dot" style="opacity:.25"></span>' : '')}
    </button>`;
  }
  grid.innerHTML = cells;

  grid.querySelectorAll('.cal-day').forEach(btn => {
    btn.addEventListener('click', () => { selectedCalDate = btn.dataset.date; renderCalendar(); renderCalDetails(); });
  });

  renderCalDetails();
}

function renderCalDetails() {
  const iso = selectedCalDate;
  const d = new Date(iso + 'T00:00:00');
  const wd = String(isoWeekday(d));
  const plan = Store.state.adhocDays[iso] || Store.state.splitTemplate[wd];
  const logs = Store.state.logs.filter(l => l.date === iso);
  const el = document.getElementById('cal-details');

  let html = `<div class="card-sub" style="margin-bottom:8px;">${DOW_NAMES[isoWeekday(d)]}, ${d.getDate()} ${MONTH_NAMES[d.getMonth()]}</div>`;

  if (!logs.length) {
    html += `<div class="card"><div class="card-sub">${plan ? 'План: ' + escapeHtml(plan.label) + ' — тренировка ещё не записана.' : 'Тренировок и планов на этот день нет.'}</div></div>`;
  } else {
    logs.forEach(log => {
      const ex = exById(log.exerciseId);
      if (!ex) return;
      html += `<div class="card" style="margin-bottom:8px;">
        <div class="exercise-head">
          <div>
            <div class="exercise-name">${escapeHtml(ex.name)}</div>
            <span class="tag">${escapeHtml(groupById(ex.group)?.name || '')}</span>
          </div>
          <button class="icon-btn" style="font-size:14px;" data-del-log="${log.id}" aria-label="Удалить запись">🗑</button>
        </div>
        <div class="exercise-note" style="margin-top:8px;">
          ${log.sets.map((s, i) => `Подход ${i+1}: ${s.weight} кг × ${s.reps} повт.`).join('<br>')}
        </div>
      </div>`;
    });
  }
  el.innerHTML = html;

  el.querySelectorAll('[data-del-log]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.delLog;
      Store.state.logs = Store.state.logs.filter(l => l.id !== id);
      Store.save();
      renderCalendar();
      toast('Запись удалена');
    });
  });
}

/* =========================================================
   ВЬЮ: ПРОГРЕСС
   ========================================================= */

function renderProgress() {
  const el = document.getElementById('progress-content');
  const state = Store.state;

  // Статистика
  const totalWorkoutDays = new Set(state.logs.map(l => l.date)).size;
  const last7 = new Set(state.logs.filter(l => l.date >= isoFromDate(daysAgo(6))).map(l => l.date)).size;

  // Недельный объём по группам
  const { byGroup } = Progression.weeklyVolumeByGroup(todayISO());
  const volData = state.muscleGroups.map(g => ({ label: g.name, value: byGroup[g.id] || 0, target: g.targetSetsPerWeek }));

  const exercisesWithLogs = state.exercises.filter(e => Progression.logsForExercise(e.id).length > 0);

  let html = `
    <div class="stat-grid">
      <div class="stat-box"><div class="stat-num">${totalWorkoutDays}</div><div class="stat-label">Всего тренировок</div></div>
      <div class="stat-box"><div class="stat-num">${last7}</div><div class="stat-label">За последние 7 дней</div></div>
    </div>

    <div class="card">
      <div class="card-title">Объём за эту неделю</div>
      <div class="card-sub">Подходов на группу мышц · пунктир — недельная цель</div>
      <div class="chart-wrap" style="margin-top:10px;">${Charts.barChart(volData, { width: 340, height: 170 })}</div>
    </div>

    <div class="card">
      <div class="card-title">Прогресс по упражнению</div>
      ${exercisesWithLogs.length ? `
        <select id="progress-ex-select" style="margin-top:8px;">
          ${exercisesWithLogs.map(e => `<option value="${e.id}">${escapeHtml(e.name)}</option>`).join('')}
        </select>
        <div class="chart-wrap" id="progress-ex-chart" style="margin-top:12px;"></div>
      ` : `<div class="hint" style="margin-top:8px;">Как только запишешь первую тренировку — здесь появится график роста рабочего веса.</div>`}
    </div>
  `;
  el.innerHTML = html;

  if (exercisesWithLogs.length) {
    const select = document.getElementById('progress-ex-select');
    const draw = () => {
      const logs = Progression.logsForExercise(select.value);
      const points = logs.map(l => ({
        x: l.date, y: Math.max(...l.sets.map(s => s.weight)),
        label: l.date.slice(5).replace('-', '.')
      }));
      document.getElementById('progress-ex-chart').innerHTML = Charts.lineChart(points, { width: 340, height: 160 });
    };
    select.addEventListener('change', draw);
    draw();
  }
}

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

/* =========================================================
   ВЬЮ: НАСТРОЙКИ
   ========================================================= */

const LEVEL_LABELS = { beginner: 'Новичок', intermediate: 'Средний уровень', advanced: 'Продвинутый' };

function renderSettings() {
  const state = Store.state;
  const el = document.getElementById('settings-content');

  let html = '';

  if (!state.onboarded) {
    html += `<div class="card" style="border-color:var(--accent);">
      <div class="card-title">Настроим твой план 👋</div>
      <div class="card-sub" style="margin-top:4px;">Выбери уровень и распредели упражнения по дням недели. Это займёт минуту, дальше приложение будет само считать вес и повторы на основе твоих реальных тренировок.</div>
    </div>`;
  }

  // --- Уровень ---
  html += `<div class="settings-section">
    <h3>Мой уровень</h3>
    <div class="card">
      <div class="row">
        ${Object.keys(LEVEL_LABELS).map(key => `
          <button class="btn ${state.settings.experienceLevel === key ? 'btn-accent' : ''}" data-level="${key}">${LEVEL_LABELS[key]}</button>
        `).join('')}
      </div>
      <div class="hint" style="margin-top:10px;">По видео BIOMACHINE: новичку достаточно ~4 подходов на группу мышц в неделю для старта, дальше объём стоит наращивать. Уровень задаёт ориентир для целей ниже — их всегда можно поменять вручную.</div>
    </div>
  </div>`;

  // --- План на неделю ---
  html += `<div class="settings-section">
    <h3>План на неделю</h3>
    ${[1,2,3,4,5,6,7].map(dow => {
      const plan = state.splitTemplate[String(dow)];
      return `<div class="day-plan-row" data-dow="${dow}">
        <div>
          <div class="dname">${DOW_NAMES[dow]}</div>
          <div class="dinfo">${plan ? escapeHtml(plan.label) + ' · ' + plan.exerciseIds.length + ' упр.' : 'День отдыха'}</div>
        </div>
        <button class="btn btn-sm" data-edit-day="${dow}">Изменить</button>
      </div>`;
    }).join('')}
  </div>`;

  // --- Цели по объёму ---
  html += `<div class="settings-section">
    <h3>Цели по объёму (подходов в неделю)</h3>
    <div class="card">
      ${state.muscleGroups.map(g => `
        <div class="row" style="align-items:center; margin-bottom:8px;">
          <div style="flex:2;">${escapeHtml(g.name)}</div>
          <input style="flex:1;" type="number" min="0" value="${g.targetSetsPerWeek}" data-vol-group="${g.id}">
        </div>
      `).join('')}
    </div>
  </div>`;

  // --- Мои упражнения ---
  html += `<div class="settings-section">
    <h3>Мои упражнения</h3>
    <div class="card">
      ${state.muscleGroups.map(g => {
        const list = state.exercises.filter(e => e.group === g.id);
        if (!list.length) return '';
        return `<div class="card-sub" style="margin:10px 0 4px;">${escapeHtml(g.name)}</div>
          <div class="chip-list">${list.map(e => `
            <span class="chip">${escapeHtml(e.name)}${e.custom ? `<button data-del-ex="${e.id}">×</button>` : ''}</span>
          `).join('')}</div>`;
      }).join('')}
      <button class="btn btn-block" style="margin-top:14px;" id="add-exercise-btn">+ Добавить своё упражнение</button>
    </div>
  </div>`;

  // --- Данные ---
  html += `<div class="settings-section">
    <h3>Данные</h3>
    <div class="card">
      <button class="btn btn-block" id="export-btn" style="margin-bottom:8px;">Экспортировать резервную копию</button>
      <label class="btn btn-block" for="import-file" style="margin-bottom:8px; display:flex;">Импортировать резервную копию</label>
      <input type="file" id="import-file" accept="application/json" style="display:none;">
      <button class="btn btn-block btn-danger" id="reset-btn">Сбросить всё</button>
    </div>
  </div>`;

  if (!state.onboarded) {
    html += `<button class="btn btn-accent btn-block" id="finish-onboarding" style="margin-bottom:20px;">Готово, перейти к тренировкам</button>`;
  }

  el.innerHTML = html;
  bindSettingsHandlers();
}

function bindSettingsHandlers() {
  const state = Store.state;

  document.querySelectorAll('[data-level]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.settings.experienceLevel = btn.dataset.level;
      const target = VOLUME_BY_LEVEL[btn.dataset.level];
      state.muscleGroups.forEach(g => g.targetSetsPerWeek = target);
      Store.save();
      renderSettings();
      toast('Цели по объёму обновлены под уровень «' + LEVEL_LABELS[btn.dataset.level] + '»');
    });
  });

  document.querySelectorAll('[data-edit-day]').forEach(btn => {
    btn.addEventListener('click', () => openDayEditor(parseInt(btn.dataset.editDay)));
  });

  document.querySelectorAll('[data-vol-group]').forEach(input => {
    input.addEventListener('change', () => {
      const g = groupById(input.dataset.volGroup);
      g.targetSetsPerWeek = Math.max(0, parseInt(input.value) || 0);
      Store.save();
      toast('Цель сохранена');
    });
  });

  document.querySelectorAll('[data-del-ex]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.dataset.delEx;
      if (Progression.logsForExercise(id).length) {
        toast('Нельзя удалить — по нему уже есть записи тренировок');
        return;
      }
      state.exercises = state.exercises.filter(x => x.id !== id);
      Object.values(state.splitTemplate).forEach(p => { if (p) p.exerciseIds = p.exerciseIds.filter(x => x !== id); });
      Store.save();
      renderSettings();
    });
  });

  const addBtn = document.getElementById('add-exercise-btn');
  if (addBtn) addBtn.addEventListener('click', openAddExerciseModal);

  const exportBtn = document.getElementById('export-btn');
  if (exportBtn) exportBtn.addEventListener('click', doExport);

  const importInput = document.getElementById('import-file');
  if (importInput) importInput.addEventListener('change', doImport);

  const resetBtn = document.getElementById('reset-btn');
  if (resetBtn) resetBtn.addEventListener('click', () => {
    openModal('Точно сбросить всё?', `
      <p class="hint">Все тренировки, план и настройки будут удалены без возможности восстановления. Лучше сначала сделай экспорт резервной копии.</p>
      <div class="row" style="margin-top:14px;">
        <button class="btn btn-block" id="cancel-reset">Отмена</button>
        <button class="btn btn-block btn-danger" id="confirm-reset">Сбросить</button>
      </div>
    `);
    document.getElementById('cancel-reset').addEventListener('click', closeModal);
    document.getElementById('confirm-reset').addEventListener('click', () => {
      Store.reset();
      closeModal();
      switchView('settings');
      toast('Всё сброшено');
    });
  });

  const finishBtn = document.getElementById('finish-onboarding');
  if (finishBtn) finishBtn.addEventListener('click', () => {
    const hasAnyDay = Object.values(state.splitTemplate).some(p => p && p.exerciseIds.length);
    if (!hasAnyDay) { toast('Добавь хотя бы один тренировочный день'); return; }
    state.onboarded = true;
    Store.save();
    switchView('today');
    toast('План сохранён — удачной тренировки!');
  });
}

function doExport() {
  const blob = new Blob([Store.exportJSON()], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `gymapp-backup-${todayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  toast('Файл резервной копии сохранён');
}

function doImport(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      Store.importJSON(reader.result);
      renderSettings(); renderToday(); renderCalendar(); renderProgress();
      toast('Резервная копия загружена');
    } catch (err) {
      toast('Не получилось прочитать файл: ' + err.message);
    }
  };
  reader.readAsText(file);
  e.target.value = '';
}

/* =========================================================
   Модалка: редактор дня плана
   ========================================================= */

function openDayEditor(dow) {
  const state = Store.state;
  const current = state.splitTemplate[String(dow)];
  const groups = state.muscleGroups;

  const body = groups.map(g => `
    <div class="grp">${escapeHtml(g.name)}</div>
    ${state.exercises.filter(e => e.group === g.id).map(e => `
      <div class="picker-row">
        <input type="checkbox" id="day-ex-${e.id}" value="${e.id}" ${current && current.exerciseIds.includes(e.id) ? 'checked' : ''}>
        <label for="day-ex-${e.id}">${escapeHtml(e.name)}</label>
      </div>
    `).join('')}
  `).join('');

  openModal(DOW_NAMES[dow], `
    <div class="field">
      <label>Название дня (например «Грудь и трицепс»)</label>
      <input type="text" id="day-label" value="${escapeHtml(current ? current.label : '')}" placeholder="Оставь пустым, если день отдыха">
    </div>
    <div class="exercise-picker">${body}</div>
    <div class="row" style="margin-top:12px;">
      <button class="btn btn-block" id="day-rest-btn">Сделать днём отдыха</button>
      <button class="btn btn-accent btn-block" id="day-save-btn">Сохранить</button>
    </div>
  `);

  document.getElementById('day-rest-btn').addEventListener('click', () => {
    state.splitTemplate[String(dow)] = null;
    Store.save();
    closeModal();
    renderSettings();
    if (String(dow) === String(isoWeekday(todayISO()))) renderToday();
  });

  document.getElementById('day-save-btn').addEventListener('click', () => {
    const chosen = [...document.querySelectorAll('.exercise-picker input:checked')].map(i => i.value);
    if (!chosen.length) { toast('Выбери хотя бы одно упражнение или сделай день отдыха'); return; }
    let label = document.getElementById('day-label').value.trim();
    if (!label) {
      const groupNames = [...new Set(chosen.map(id => groupById(exById(id).group).name))];
      label = groupNames.join(' + ');
    }
    state.splitTemplate[String(dow)] = { label, exerciseIds: chosen };
    Store.save();
    closeModal();
    renderSettings();
    if (String(dow) === String(isoWeekday(todayISO()))) renderToday();
    renderCalendar();
  });
}

/* =========================================================
   Модалка: добавить своё упражнение
   ========================================================= */

function openAddExerciseModal() {
  const groups = Store.state.muscleGroups;
  openModal('Новое упражнение', `
    <div class="field">
      <label>Название</label>
      <input type="text" id="new-ex-name" placeholder="Например, Жим в тренажёре Смита">
    </div>
    <div class="field">
      <label>Группа мышц</label>
      <select id="new-ex-group">${groups.map(g => `<option value="${g.id}">${escapeHtml(g.name)}</option>`).join('')}</select>
    </div>
    <div class="row">
      <div class="field"><label>Мин. повторов</label><input type="number" id="new-ex-repmin" value="8" min="1"></div>
      <div class="field"><label>Макс. повторов</label><input type="number" id="new-ex-repmax" value="12" min="1"></div>
    </div>
    <div class="field">
      <label>Шаг прибавки веса, кг (0 — для упражнений без веса)</label>
      <input type="number" id="new-ex-inc" value="2.5" min="0" step="0.5">
    </div>
    <button class="btn btn-accent btn-block" id="new-ex-save">Добавить</button>
  `);

  document.getElementById('new-ex-save').addEventListener('click', () => {
    const name = document.getElementById('new-ex-name').value.trim();
    if (!name) { toast('Введи название упражнения'); return; }
    const repMin = parseInt(document.getElementById('new-ex-repmin').value) || 8;
    const repMax = Math.max(repMin, parseInt(document.getElementById('new-ex-repmax').value) || 12);
    const ex = {
      id: uid('ex'),
      name,
      group: document.getElementById('new-ex-group').value,
      repMin, repMax,
      increment: parseFloat(document.getElementById('new-ex-inc').value) || 0,
      custom: true
    };
    Store.state.exercises.push(ex);
    Store.save();
    closeModal();
    renderSettings();
    toast('Упражнение добавлено');
  });
}

/* =========================================================
   Утилиты
   ========================================================= */

function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

document.addEventListener('DOMContentLoaded', init);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(err => console.warn('SW registration failed', err));
  });
}
