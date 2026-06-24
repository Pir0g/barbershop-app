const express = require('express');
const pool    = require('../db');
const router  = express.Router();

router.post('/', async (req, res) => {
  const { client_id, master_id, service_id, date, time } = req.body;
  if (!client_id || !master_id || !service_id || !date || !time)
    return res.status(400).json({ error: 'Не все поля заполнены' });

  try {
    const svc = await pool.query(
      'SELECT duration_minutes FROM services WHERE service_id=$1', [service_id]
    );
    if (!svc.rows.length)
      return res.status(404).json({ error: 'Услуга не найдена' });

    const duration  = svc.rows[0].duration_minutes;
    const startTime = `${date} ${time}:00`;

    const r = await pool.query(
      `INSERT INTO appointments (client_id, master_id, service_id, start_time, end_time, status)
       VALUES ($1,$2,$3,$4::timestamp, $4::timestamp + ($5||' minutes')::interval, 'planned')
       RETURNING appointment_id, client_id, master_id, service_id, start_time, end_time, status`,
      [client_id, master_id, service_id, startTime, duration]
    );
    return res.status(201).json(r.rows[0]);
  } catch (err) {
    if (err.code === '23P01')
      return res.status(409).json({ error: 'Это время уже занято, выберите другой слот' });
    console.error('Ошибка при создании записи:', err);
    return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

router.get('/', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT a.appointment_id, a.start_time, a.end_time, a.status,
              c.full_name AS client_name, m.full_name AS master_name, s.name AS service_name
       FROM appointments a
       JOIN clients c ON c.client_id = a.client_id
       JOIN masters m ON m.master_id = a.master_id
       JOIN services s ON s.service_id = a.service_id
       ORDER BY a.start_time DESC`
    );
    return res.json(r.rows);
  } catch (err) {
    console.error('Ошибка при получении записей:', err);
    return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

module.exports = router;
