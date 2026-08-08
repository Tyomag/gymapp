// progression.js — расчёт цели на следующую тренировку (метод двойной прогрессии)
// и расчёт недельного тренировочного объёма по группам мышц.

const Progression = {

  // Все логи по конкретному упражнению, отсортированные по дате (старые -> новые)
  logsForExercise(exerciseId) {
    return Store.state.logs
      .filter(l => l.exerciseId === exerciseId)
      .sort((a, b) => a.date.localeCompare(b.date));
  },

  lastLogForExercise(exerciseId) {
    const logs = this.logsForExercise(exerciseId);
    return logs.length ? logs[logs.length - 1] : null;
  },

  // Основная точка входа: цель на следующий подход этого упражнения
  // Возвращает { isFirstTime, targetWeight, targetReps, targetSets, note }
  getNextTarget(exercise) {
    const last = this.lastLogForExercise(exercise.id);

    if (!last || !last.sets || !last.sets.length) {
      return {
        isFirstTime: true,
        targetWeight: null,
        targetReps: exercise.repMin,
        targetSets: 3,
        note: 'Первая тренировка — впиши свой рабочий вес и фактические повторения.'
      };
    }

    const sets = last.sets;
    const minRepsDone = Math.min(...sets.map(s => s.reps));
    const weights = sets.map(s => s.weight);
    // "рабочий вес" прошлой тренировки — самый частый вес среди подходов
    const lastWeight = mode(weights);

    const allAtMax = sets.every(s => s.reps >= exercise.repMax);

    if (allAtMax) {
      const inc = exercise.increment || 0;
      const nextWeight = inc > 0 ? round05(lastWeight + inc) : lastWeight;
      return {
        isFirstTime: false,
        targetWeight: nextWeight,
        targetReps: exercise.repMin,
        targetSets: sets.length,
        note: inc > 0
          ? `В прошлый раз все подходы дошли до ${exercise.repMax} повторов — прибавляем вес и возвращаемся к ${exercise.repMin} повторам.`
          : `В прошлый раз все подходы дошли до ${exercise.repMax} повторов — добавь ещё повторений или усложни упражнение.`
      };
    }

    const nextReps = Math.min(exercise.repMax, minRepsDone + 1);
    return {
      isFirstTime: false,
      targetWeight: lastWeight,
      targetReps: nextReps,
      targetSets: sets.length,
      note: `Вес тот же, что и в прошлый раз — постарайся сделать на 1 повтор больше в самом слабом подходе (цель: ${nextReps}).`
    };
  },

  // Сумма выполненных подходов на группу мышц за неделю, содержащую dateIso
  weeklyVolumeByGroup(dateIso) {
    const weekStart = startOfWeek(dateIso || todayISO());
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekEnd.getDate() + 6);
    const startIso = isoFromDate(weekStart);
    const endIso = isoFromDate(weekEnd);

    const exById = {};
    Store.state.exercises.forEach(e => exById[e.id] = e);

    const result = {};
    Store.state.muscleGroups.forEach(g => result[g.id] = 0);

    Store.state.logs.forEach(log => {
      if (log.date < startIso || log.date > endIso) return;
      const ex = exById[log.exerciseId];
      if (!ex) return;
      result[ex.group] = (result[ex.group] || 0) + (log.sets ? log.sets.length : 0);
    });

    return { startIso, endIso, byGroup: result };
  }
};

function mode(arr) {
  const counts = {};
  let best = arr[0], bestCount = 0;
  arr.forEach(v => {
    counts[v] = (counts[v] || 0) + 1;
    if (counts[v] > bestCount) { bestCount = counts[v]; best = v; }
  });
  return best;
}

// Округление до 0.5 для аккуратных весов
function round05(v) {
  return Math.round(v * 2) / 2;
}
