-- Миграция: применить если база уже существовала до текущей версии
-- Выполнить в pgAdmin: правой кнопкой на базе barbershop → Query Tool → Execute

ALTER TABLE clients ADD COLUMN IF NOT EXISTS birth_date DATE;
ALTER TABLE masters ADD COLUMN IF NOT EXISTS photo_url VARCHAR(255);
ALTER TABLE masters ADD COLUMN IF NOT EXISTS level VARCHAR(50) DEFAULT 'Мастер';

CREATE TABLE IF NOT EXISTS master_services (
  master_id  INTEGER NOT NULL REFERENCES masters(master_id) ON DELETE CASCADE,
  service_id INTEGER NOT NULL REFERENCES services(service_id) ON DELETE CASCADE,
  PRIMARY KEY (master_id, service_id)
);
