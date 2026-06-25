const request = require('supertest');
const express = require('express');
const cors    = require('cors');

jest.mock('../db', () => ({
  query: jest.fn(),
}));

const pool = require('../db');
const app  = express();
app.use(cors());
app.use(express.json());
app.use('/api/clients', require('../routes/clients'));

// Успешное добавление клиента
test('ТК-1: POST /api/clients — успешное добавление клиента', async () => {
  pool.query
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({
      rows: [{
        client_id: 1, full_name: 'Иванов Иван', phone: '+79161234567',
        email: null, birth_date: null, registered_at: new Date().toISOString(),
      }],
    });

  const res = await request(app)
    .post('/api/clients')
    .send({ full_name: 'Иванов Иван', phone: '+79161234567' });

  expect(res.statusCode).toBe(201);
  expect(res.body.full_name).toBe('Иванов Иван');
  expect(res.body.client_id).toBe(1);
});

// Пустое поле ФИО
test('ТК-2: POST /api/clients — ошибка при пустом ФИО', async () => {
  const res = await request(app)
    .post('/api/clients')
    .send({ full_name: '', phone: '+79161234567' });

  expect(res.statusCode).toBe(400);
  expect(res.body.error).toMatch(/ФИО/);
});

// Некорректный телефон
test('ТК-3: POST /api/clients — ошибка при некорректном телефоне', async () => {
  const res = await request(app)
    .post('/api/clients')
    .send({ full_name: 'Иванов Иван', phone: '123' });

  expect(res.statusCode).toBe(400);
  expect(res.body.error).toMatch(/телефон/i);
});

// Дубликат телефона
test('ТК-4: POST /api/clients — ошибка при дублировании телефона', async () => {
  // Мок: клиент с таким телефоном уже существует
  pool.query.mockResolvedValueOnce({ rows: [{ client_id: 5 }] });

  const res = await request(app)
    .post('/api/clients')
    .send({ full_name: 'Петров Пётр', phone: '+79161234567' });

  expect(res.statusCode).toBe(409);
  expect(res.body.error).toMatch(/уже/);
});

// Получение списка клиентов
test('ТК-5: GET /api/clients — возвращает список клиентов', async () => {
  pool.query.mockResolvedValueOnce({
    rows: [
      { client_id: 1, full_name: 'Иванов Иван', phone: '+79161234567' },
      { client_id: 2, full_name: 'Петров Пётр', phone: '+79169999999' },
    ],
  });

  const res = await request(app).get('/api/clients');

  expect(res.statusCode).toBe(200);
  expect(Array.isArray(res.body)).toBe(true);
  expect(res.body.length).toBe(2);
});