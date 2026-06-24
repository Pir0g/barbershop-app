const express = require('express');
const pool    = require('../db');
const router  = express.Router();

const PHONE_REGEX = /^\+?\d{10,15}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* Алгоритм добавления клиента:
   1. Валидация полей
   2. Проверка дубликата по телефону
   3. Сохранение в БД (birth_date — опциональное поле)
   4. Возврат созданного клиента */
router.post('/', async (req, res) => {
  const { full_name, phone, email, birth_date } = req.body;

  if (!full_name || full_name.trim().length < 2)
    return res.status(400).json({ error: 'ФИО обязательно (минимум 2 символа)' });
  if (!phone || !PHONE_REGEX.test(phone.trim()))
    return res.status(400).json({ error: 'Некорректный телефон. Пример: +79161234567' });
  if (email && !EMAIL_REGEX.test(email.trim()))
    return res.status(400).json({ error: 'Некорректный email' });

  try {
    const dup = await pool.query('SELECT client_id FROM clients WHERE phone=$1', [phone.trim()]);
    if (dup.rows.length > 0)
      return res.status(409).json({ error: 'Клиент с таким телефоном уже существует' });

    const r = await pool.query(
      `INSERT INTO clients (full_name, phone, email, birth_date)
       VALUES ($1,$2,$3,$4)
       RETURNING client_id, full_name, phone, email, birth_date, registered_at`,
      [full_name.trim(), phone.trim(), email?.trim() || null, birth_date || null]
    );
    return res.status(201).json(r.rows[0]);
  } catch (err) {
    console.error('Ошибка при добавлении клиента:', err);
    return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

router.get('/', async (req, res) => {
  try {
    const r = await pool.query(
      `SELECT client_id, full_name, phone, email, birth_date, registered_at
       FROM clients ORDER BY client_id DESC`
    );
    return res.json(r.rows);
  } catch (err) {
    console.error('Ошибка при получении клиентов:', err);
    return res.status(500).json({ error: 'Внутренняя ошибка сервера' });
  }
});

module.exports = router;
