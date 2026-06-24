-- ============================================================================
-- Физическая модель базы данных
-- Автоматизированная система учёта клиентов и управления расписанием
-- в барбершопе
-- СУБД: PostgreSQL 14+
-- ============================================================================

-- Расширение для constraint EXCLUDE (нужно для проверки пересечения
-- временных интервалов записей на уровне БД)
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ============================================================================
-- Таблица: clients (Клиенты)
-- ============================================================================
CREATE TABLE clients (
    client_id       SERIAL PRIMARY KEY,
    full_name       VARCHAR(150)  NOT NULL,
    phone           VARCHAR(20)   NOT NULL UNIQUE,
    email           VARCHAR(150),
    birth_date      DATE,
    registered_at   TIMESTAMP     NOT NULL DEFAULT now(),
    notes           TEXT
);

COMMENT ON TABLE clients IS 'Клиенты барбершопа';
COMMENT ON COLUMN clients.phone IS 'Телефон клиента, уникален, используется как идентификатор при поиске';

-- ============================================================================
-- Таблица: masters (Мастера)
-- ============================================================================
CREATE TABLE masters (
    master_id       SERIAL PRIMARY KEY,
    full_name       VARCHAR(150)  NOT NULL,
    phone           VARCHAR(20)   NOT NULL UNIQUE,
    specialization  VARCHAR(150),
    photo_url       VARCHAR(255),
    is_active       BOOLEAN       NOT NULL DEFAULT TRUE,
    hired_at        DATE          NOT NULL DEFAULT CURRENT_DATE
);

COMMENT ON TABLE masters IS 'Мастера (барберы)';
COMMENT ON COLUMN masters.photo_url IS 'Относительный путь к загруженной фотографии мастера (/uploads/...)';

-- ============================================================================
-- Таблица: master_schedules (График работы мастера по дням недели)
-- ============================================================================
CREATE TABLE master_schedules (
    schedule_id     SERIAL PRIMARY KEY,
    master_id       INTEGER   NOT NULL REFERENCES masters(master_id) ON DELETE CASCADE,
    day_of_week     SMALLINT  NOT NULL CHECK (day_of_week BETWEEN 0 AND 6), -- 0 = понедельник, 6 = воскресенье
    start_time      TIME      NOT NULL,
    end_time        TIME      NOT NULL,
    CONSTRAINT chk_schedule_time CHECK (end_time > start_time),
    CONSTRAINT uq_master_day UNIQUE (master_id, day_of_week)
);

COMMENT ON TABLE master_schedules IS 'Рабочие часы мастера по дням недели — используется при расчёте свободных слотов';
COMMENT ON COLUMN master_schedules.day_of_week IS '0 - понедельник, 1 - вторник, ..., 6 - воскресенье';

-- ============================================================================
-- Таблица: services (Услуги)
-- ============================================================================
CREATE TABLE services (
    service_id        SERIAL PRIMARY KEY,
    name               VARCHAR(150)  NOT NULL,
    duration_minutes   SMALLINT      NOT NULL CHECK (duration_minutes > 0),
    price              NUMERIC(10,2) NOT NULL CHECK (price >= 0),
    is_active          BOOLEAN       NOT NULL DEFAULT TRUE
);

COMMENT ON TABLE services IS 'Услуги барбершопа (стрижка, борода, окрашивание и т.д.)';

-- ============================================================================
-- Таблица: users (Учётные записи для входа в систему)
-- ============================================================================
CREATE TYPE user_role AS ENUM ('admin', 'master');

CREATE TABLE users (
    user_id         SERIAL PRIMARY KEY,
    login           VARCHAR(50)   NOT NULL UNIQUE,
    password_hash   VARCHAR(255)  NOT NULL,
    role            user_role     NOT NULL DEFAULT 'master',
    master_id       INTEGER UNIQUE REFERENCES masters(master_id) ON DELETE SET NULL,
    created_at      TIMESTAMP     NOT NULL DEFAULT now()
);

COMMENT ON TABLE users IS 'Учётные записи для входа в систему (администратор/мастер)';
COMMENT ON COLUMN users.password_hash IS 'Хеш пароля (например, bcrypt), пароль в открытом виде не хранится';
COMMENT ON COLUMN users.master_id IS 'Связь с профилем мастера; NULL для учётной записи администратора';

-- ============================================================================
-- Таблица: appointments (Записи на услугу)
-- ============================================================================
CREATE TYPE appointment_status AS ENUM ('planned', 'completed', 'cancelled');

CREATE TABLE appointments (
    appointment_id   SERIAL PRIMARY KEY,
    client_id        INTEGER   NOT NULL REFERENCES clients(client_id)  ON DELETE RESTRICT,
    master_id        INTEGER   NOT NULL REFERENCES masters(master_id)  ON DELETE RESTRICT,
    service_id       INTEGER   NOT NULL REFERENCES services(service_id) ON DELETE RESTRICT,
    start_time        TIMESTAMP NOT NULL,
    end_time          TIMESTAMP NOT NULL,
    status            appointment_status NOT NULL DEFAULT 'planned',
    created_at         TIMESTAMP NOT NULL DEFAULT now(),

    CONSTRAINT chk_appointment_time CHECK (end_time > start_time),

    -- Запрещает пересечение по времени двух активных записей одного мастера
    -- прямо на уровне БД (доп. защита поверх проверки в коде сервера)
    CONSTRAINT no_overlapping_appointments EXCLUDE USING gist (
        master_id WITH =,
        tsrange(start_time, end_time) WITH &&
    ) WHERE (status <> 'cancelled')
);

COMMENT ON TABLE appointments IS 'Записи клиентов на услуги к мастерам';
COMMENT ON CONSTRAINT no_overlapping_appointments ON appointments IS
    'Гарантирует, что у одного мастера не может быть двух пересекающихся активных записей';

-- ============================================================================
-- Индексы для ускорения типовых запросов
-- ============================================================================
CREATE INDEX idx_appointments_master_time ON appointments (master_id, start_time);
CREATE INDEX idx_appointments_client       ON appointments (client_id);
CREATE INDEX idx_appointments_status       ON appointments (status);
CREATE INDEX idx_clients_phone             ON clients (phone);
CREATE INDEX idx_masters_phone             ON masters (phone);

-- ============================================================================
-- Тестовые данные (для проверки модели и демонстрации на защите практики)
-- ============================================================================
INSERT INTO masters (full_name, phone, specialization) VALUES
('Иванов Иван Иванович', '+79261234567', 'Классическая стрижка, борода'),
('Петров Пётр Петрович', '+79261234568', 'Окрашивание, дизайн бороды');

INSERT INTO master_schedules (master_id, day_of_week, start_time, end_time) VALUES
(1, 0, '10:00', '19:00'),
(1, 1, '10:00', '19:00'),
(1, 2, '10:00', '19:00'),
(2, 0, '12:00', '21:00'),
(2, 1, '12:00', '21:00');

INSERT INTO services (name, duration_minutes, price) VALUES
('Стрижка машинкой', 30, 800.00),
('Стрижка + борода', 60, 1500.00),
('Окрашивание', 90, 2500.00);

INSERT INTO clients (full_name, phone, email) VALUES
('Сидоров Алексей Викторович', '+79161112233', 'sidorov@example.com');

INSERT INTO users (login, password_hash, role, master_id) VALUES
('admin', '$2b$12$examplehashvalue000000000000000000000000000000000000', 'admin', NULL),
('ivanov', '$2b$12$examplehashvalue111111111111111111111111111111111111', 'master', 1);

-- Пример записи клиента к мастеру на услугу
INSERT INTO appointments (client_id, master_id, service_id, start_time, end_time, status) VALUES
(1, 1, 2, '2026-06-22 11:00', '2026-06-22 12:00', 'planned');
