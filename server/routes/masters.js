const express = require('express');
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const pool    = require('../db');

const router     = express.Router();
const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename:    (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `master-${Date.now()}${ext}`);
  },
});
const upload = multer({
  storage,
  limits:     { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/'))
      return cb(new Error('Только изображения'));
    cb(null, true);
  },
});

const PHONE_REGEX = /^\+?\d{10,15}$/;

/* Алгоритм добавления мастера:
   1. Валидация (ФИО, телефон)
   2. Проверка дубликата по телефону
   3. Сохранение фото (если есть)
   4. INSERT в masters
   5. INSERT в master_services (выбранные услуги) */
router.post('/', upload.single('photo'), async (req, res) => {
  const { full_name, phone, level, service_ids, service_prices } = req.body;

  if (!full_name || full_name.trim().length < 2)
    return res.status(400).json({ error: 'ФИО обязательно (минимум 2 символа)' });
  if (!phone || !PHONE_REGEX.test(phone.trim()))
    return res.status(400).json({ error: 'Некорректный телефон. Пример: +79161234567' });

  const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

  try {
    const dup = await pool.query('SELECT master_id FROM masters WHERE phone=$1', [phone.trim()]);
    if (dup.rows.length > 0)
      return res.status(409).json({ error: 'Мастер с таким телефоном уже существует' });

    const r = await pool.query(
      `INSERT INTO masters (full_name, phone, level, photo_url)
       VALUES ($1,$2,$3,$4)
       RETURNING master_id, full_name, phone, level, is_active, hired_at, photo_url`,
      [full_name.trim(), phone.trim(), level || 'Мастер', photoUrl]
    );
    const master = r.rows[0];

    // Сохранить связи мастер <-> услуги с ценой
    const ids    = service_ids    ? service_ids.split(',').map(Number).filter(Boolean) : [];
    const prices = service_prices ? service_prices.split(',').map(Number) : [];
    if (ids.length > 0) {
      const vals = ids.map((sid, i) => {
        const p = prices[i] ?? null;
        return `(${master.master_id}, ${sid}, ${p !== null ? p : 'NULL'})`;
      }).join(',');
      await pool.query(
        `INSERT INTO master_services (master_id, service_id, price) VALUES ${vals} ON CONFLICT DO NOTHING`
      );
    }
    master.service_ids = ids;

    return res.status(201).json(master);
  } catch (err) {
    console.error('Ошибка при добавлении мастера:', err);
    return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

// Список всех мастеров с их услугами
router.get('/', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT m.master_id, m.full_name, m.phone, m.level, m.is_active, m.hired_at, m.photo_url,
              COALESCE(array_agg(ms.service_id) FILTER (WHERE ms.service_id IS NOT NULL), '{}') AS service_ids
       FROM masters m
       LEFT JOIN master_services ms ON ms.master_id = m.master_id
       GROUP BY m.master_id
       ORDER BY m.master_id DESC`
    );
    return res.json(r.rows);
  } catch (err) {
    console.error('Ошибка при получении мастеров:', err);
    return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

// Мастера, которые умеют делать конкретную услугу (для шага 2 визарда)
router.get('/by-service/:serviceId', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT m.master_id, m.full_name, m.phone, m.level, m.photo_url,
              ms.price AS service_price,
              COALESCE(ms_all.service_ids, '{}') AS service_ids
       FROM masters m
       JOIN master_services ms ON ms.master_id = m.master_id AND ms.service_id = $1
       LEFT JOIN (
         SELECT master_id, array_agg(service_id) AS service_ids
         FROM master_services GROUP BY master_id
       ) ms_all ON ms_all.master_id = m.master_id
       WHERE m.is_active = true
       ORDER BY ms.price ASC NULLS LAST`,
      [req.params.serviceId]
    );
    return res.json(r.rows);
  } catch (err) {
    console.error('Ошибка при получении мастеров по услуге:', err);
    return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

// Свободные слоты мастера на дату (шаг 4 визарда)
function toMin(hm) {
  const [h, m] = hm.split(':').map(Number);
  return h * 60 + m;
}
function toHM(mins) {
  return `${String(Math.floor(mins / 60)).padStart(2,'0')}:${String(mins % 60).padStart(2,'0')}`;
}

router.get('/:masterId/available-times', async (req, res) => {
  const { masterId } = req.params;
  const { service_id, date } = req.query;
  if (!service_id || !date)
    return res.status(400).json({ error: 'Нужно указать service_id и date' });

  try {
    const svc = await pool.query(
      'SELECT duration_minutes FROM services WHERE service_id=$1', [service_id]
    );
    if (!svc.rows.length)
      return res.status(404).json({ error: 'Услуга не найдена' });
    const duration = svc.rows[0].duration_minutes;

    const jsDay    = new Date(date + 'T00:00:00').getDay();
    const dayOfWeek = (jsDay + 6) % 7; // 0=пн

    const sched = await pool.query(
      `SELECT to_char(start_time,'HH24:MI') AS s, to_char(end_time,'HH24:MI') AS e
       FROM master_schedules WHERE master_id=$1 AND day_of_week=$2`,
      [masterId, dayOfWeek]
    );
    if (!sched.rows.length) return res.json({ slots: [] });
    const { s: startHM, e: endHM } = sched.rows[0];

    const busy = await pool.query(
      `SELECT to_char(start_time,'HH24:MI') AS s, to_char(end_time,'HH24:MI') AS e
       FROM appointments
       WHERE master_id=$1 AND start_time::date=$2::date AND status<>'cancelled'`,
      [masterId, date]
    );
    const busyRanges = busy.rows.map(r => [toMin(r.s), toMin(r.e)]);

    const now = new Date();
    const isToday  = date === now.toISOString().slice(0, 10);
    const nowMins  = now.getHours() * 60 + now.getMinutes();
    const slots = [];
    let cur = toMin(startHM);
    while (cur + duration <= toMin(endHM)) {
      const end = cur + duration;
      const overlap = busyRanges.some(([a, b]) => cur < b && a < end);
      if (!overlap && !(isToday && cur <= nowMins)) slots.push(toHM(cur));
      cur += 30;
    }
    return res.json({ slots });
  } catch (err) {
    console.error('Ошибка при расчёте слотов:', err);
    return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

// Сохранение графика работы мастера
router.post('/:masterId/schedule', async (req, res) => {
  const { masterId } = req.params;
  const { schedule } = req.body; // [{day_of_week, start_time, end_time}, ...]

  if (!Array.isArray(schedule)) {
    return res.status(400).json({ error: 'schedule должен быть массивом' });
  }

  try {
    // Удаляем старый график и вставляем новый
    await pool.query('DELETE FROM master_schedules WHERE master_id=$1', [masterId]);

    for (const s of schedule) {
      if (s.start_time && s.end_time) {
        await pool.query(
          `INSERT INTO master_schedules (master_id, day_of_week, start_time, end_time)
           VALUES ($1,$2,$3,$4) ON CONFLICT (master_id, day_of_week) DO UPDATE
           SET start_time=$3, end_time=$4`,
          [masterId, s.day_of_week, s.start_time, s.end_time]
        );
      }
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('Ошибка при сохранении графика:', err);
    return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

module.exports = router;
