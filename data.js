// data.js — базовые справочники приложения
// Группы мышц + рекомендуемый недельный объём (подходы/неделю) по уровню.
// Ориентир взят из видео BIOMACHINE «Мышечный манифест»:
// новичок стартует с ~4 подходов/группу/неделю, дальше объём наращивается
// дозозависимо (эффект растёт примерно до 10–20 подходов/неделю).

const VOLUME_BY_LEVEL = {
  beginner: 4,
  intermediate: 10,
  advanced: 16
};

const DEFAULT_MUSCLE_GROUPS = [
  { id: 'chest',      name: 'Грудь' },
  { id: 'back',       name: 'Спина' },
  { id: 'legs',       name: 'Ноги' },
  { id: 'shoulders',  name: 'Плечи' },
  { id: 'biceps',     name: 'Бицепс' },
  { id: 'triceps',    name: 'Трицепс' },
  { id: 'abs',        name: 'Пресс' },
  { id: 'calves',     name: 'Икры' }
];

// increment — шаг прибавки веса при двойной прогрессии, кг
// repMin/repMax — рабочий диапазон повторений
const DEFAULT_EXERCISES = [
  // Грудь
  { id: 'ex_bench_press',      name: 'Жим штанги лёжа',            group: 'chest',     increment: 2.5, repMin: 8,  repMax: 12 },
  { id: 'ex_incline_db_press', name: 'Жим гантелей на наклонной',   group: 'chest',     increment: 2,   repMin: 8,  repMax: 12 },
  { id: 'ex_dips',             name: 'Отжимания на брусьях',       group: 'chest',     increment: 2.5, repMin: 6,  repMax: 10 },
  { id: 'ex_cable_fly',        name: 'Сведение рук в кроссовере',  group: 'chest',     increment: 1,   repMin: 10, repMax: 15 },

  // Спина
  { id: 'ex_barbell_row',      name: 'Тяга штанги в наклоне',      group: 'back',      increment: 2.5, repMin: 8,  repMax: 12 },
  { id: 'ex_pullups',          name: 'Подтягивания',               group: 'back',      increment: 1.25,repMin: 5,  repMax: 10 },
  { id: 'ex_lat_pulldown',     name: 'Тяга верхнего блока',        group: 'back',      increment: 2.5, repMin: 8,  repMax: 12 },
  { id: 'ex_seated_row',       name: 'Тяга нижнего блока (гребля)',group: 'back',      increment: 2.5, repMin: 8,  repMax: 12 },

  // Ноги
  { id: 'ex_squat',            name: 'Приседания со штангой',      group: 'legs',      increment: 5,   repMin: 6,  repMax: 10 },
  { id: 'ex_leg_press',        name: 'Жим ногами',                 group: 'legs',      increment: 10,  repMin: 8,  repMax: 12 },
  { id: 'ex_rdl',              name: 'Румынская тяга',             group: 'legs',      increment: 5,   repMin: 8,  repMax: 12 },
  { id: 'ex_lunges',           name: 'Выпады с гантелями',         group: 'legs',      increment: 2,   repMin: 8,  repMax: 12 },
  { id: 'ex_leg_extension',    name: 'Разгибание ног в тренажёре', group: 'legs',      increment: 2.5, repMin: 10, repMax: 15 },
  { id: 'ex_leg_curl',         name: 'Сгибание ног в тренажёре',   group: 'legs',      increment: 2.5, repMin: 10, repMax: 15 },

  // Плечи
  { id: 'ex_shoulder_press',   name: 'Жим гантелей сидя',          group: 'shoulders', increment: 2,   repMin: 8,  repMax: 12 },
  { id: 'ex_lateral_raise',    name: 'Махи гантелями в стороны',   group: 'shoulders', increment: 1,   repMin: 12, repMax: 15 },
  { id: 'ex_rear_delt',        name: 'Махи в наклоне (задняя дельта)', group: 'shoulders', increment: 1, repMin: 12, repMax: 15 },

  // Бицепс
  { id: 'ex_barbell_curl',     name: 'Подъём штанги на бицепс',    group: 'biceps',    increment: 1.25,repMin: 8,  repMax: 12 },
  { id: 'ex_hammer_curl',      name: 'Подъём гантелей молот',      group: 'biceps',    increment: 1,   repMin: 8,  repMax: 12 },

  // Трицепс
  { id: 'ex_french_press',     name: 'Французский жим',            group: 'triceps',   increment: 1.25,repMin: 8,  repMax: 12 },
  { id: 'ex_pushdown',         name: 'Разгибание рук на блоке',    group: 'triceps',   increment: 1.25,repMin: 10, repMax: 15 },

  // Пресс
  { id: 'ex_crunches',         name: 'Скручивания',                group: 'abs',       increment: 0,   repMin: 12, repMax: 20 },
  { id: 'ex_leg_raises',       name: 'Подъём ног в висе',          group: 'abs',       increment: 0,   repMin: 8,  repMax: 15 },

  // Икры
  { id: 'ex_calf_raise',       name: 'Подъём на носки стоя',       group: 'calves',    increment: 2.5, repMin: 10, repMax: 15 }
];
