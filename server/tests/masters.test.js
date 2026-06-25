const request = require('supertest');
const express = require('express');
const cors    = require('cors');


jest.mock('multer', () => {
  const realMulter = jest.requireActual('multer');
  const mockMulter = (opts) => realMulter({ storage: realMulter.memoryStorage() });
  mockMulter.diskStorage  = () => ({});
  mockMulter.memoryStorage = realMulter.memoryStorage;
  return mockMulter;
});

jest.mock('../db', () => ({ query: jest.fn() }));

const pool = require('../db');
const app  = express();
app.use(cors());
app.use(express.json());
app.use('/api/masters', require('../routes/masters'));

beforeEach(() => { pool.query.mockReset(); });

//Успешное добавление мастера
test('ТК-6: POST /api/masters — успешное добавление мастера', async () => {
  pool.query
    .mockResolvedValueOnce({ rows: [] })
    .mockResolvedValueOnce({
      rows: [{
        master_id: 1, full_name: 'Кузнецов Дмитрий',
        phone: '+79261112233', level: 'Топ-мастер',
        is_active: true, hired_at: '2026-01-01', photo_url: null,
      }],
    });

  const res = await request(app)
    .post('/api/masters')
    .field('full_name', 'Кузнецов Дмитрий')
    .field('phone', '+79261112233')
    .field('level', 'Топ-мастер')
    .field('service_ids', '');

  expect(res.statusCode).toBe(201);
  expect(res.body.full_name).toBe('Кузнецов Дмитрий');
  expect(res.body.level).toBe('Топ-мастер');
});

//Пустое ФИО мастера
test('ТК-7: POST /api/masters — ошибка при пустом ФИО', async () => {
  const res = await request(app)
    .post('/api/masters')
    .field('full_name', '')
    .field('phone', '+79261112233');

  expect(res.statusCode).toBe(400);
  expect(res.body.error).toMatch(/ФИО/);
});

//Дубль телефона мастера
test('ТК-8: POST /api/masters — ошибка при дублировании телефона', async () => {
  pool.query.mockResolvedValueOnce({ rows: [{ master_id: 3 }] });

  const res = await request(app)
    .post('/api/masters')
    .field('full_name', 'Другой Мастер')
    .field('phone', '+79261112233');

  expect(res.statusCode).toBe(409);
  expect(res.body.error).toMatch(/уже/);
});

//Некорректный телефон мастера
test('ТК-9: POST /api/masters — ошибка при некорректном телефоне', async () => {
  const res = await request(app)
    .post('/api/masters')
    .field('full_name', 'Иванов Иван')
    .field('phone', 'abc');

  expect(res.statusCode).toBe(400);
  expect(res.body.error).toMatch(/телефон/i);
});

//Получение списка мастеров
test('ТК-10: GET /api/masters — возвращает список мастеров', async () => {
  pool.query.mockResolvedValueOnce({
    rows: [
      { master_id: 1, full_name: 'Иванов Иван',  level: 'Мастер',     service_ids: [1, 2] },
      { master_id: 2, full_name: 'Петров Пётр',  level: 'Топ-мастер', service_ids: [2]    },
    ],
  });

  const res = await request(app).get('/api/masters');

  expect(res.statusCode).toBe(200);
  expect(Array.isArray(res.body)).toBe(true);
  expect(res.body.length).toBe(2);
  expect(res.body[0].level).toBe('Мастер');
});