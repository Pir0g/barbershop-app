const express = require('express');
const pool    = require('../db');
const router  = express.Router();

router.get('/', async (req, res) => {
  try {
    const r = await pool.query(
      'SELECT service_id, name, duration_minutes, price FROM services WHERE is_active=true ORDER BY service_id'
    );
    return res.json(r.rows);
  } catch (err) {
    console.error('Ошибка при получении услуг:', err);
    return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

module.exports = router;
