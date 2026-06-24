import { useState, useEffect } from 'react';
import { api } from '../api/api';

const LEVELS = ['Мастер', 'Топ-мастер', 'Шеф-мастер'];

// Коэффициенты цены по уровню мастера
const LEVEL_MULT = {
  'Мастер':     1.0,
  'Топ-мастер': 1.5,
  'Шеф-мастер': 2.2,
};

// Округление до ближайших 50 ₽
const calcPrice = (base, level) => {
  const mult = LEVEL_MULT[level] || 1.0;
  return Math.round(Number(base) * mult / 50) * 50;
};

const DAYS = [
  { label: 'Пн', value: 0 }, { label: 'Вт', value: 1 },
  { label: 'Ср', value: 2 }, { label: 'Чт', value: 3 },
  { label: 'Пт', value: 4 }, { label: 'Сб', value: 5 },
  { label: 'Вс', value: 6 },
];

const DEFAULT_SCHEDULE = DAYS.reduce((acc, d) => {
  acc[d.value] = { enabled: false, start: '10:00', end: '19:00' };
  return acc;
}, {});

export default function AddMasterForm({ onMasterAdded }) {
  const [form, setForm]           = useState({ full_name: '', phone: '', level: 'Мастер' });
  const [services, setServices]   = useState([]);
  const [svcError, setSvcError]   = useState(null);
  const [selectedSvc, setSelectedSvc] = useState([]);
  const [schedule, setSchedule]   = useState(DEFAULT_SCHEDULE);
  const [photoFile, setPhotoFile] = useState(null);
  const [preview, setPreview]     = useState(null);
  const [error, setError]         = useState(null);
  const [loading, setLoading]     = useState(false);

  useEffect(() => {
    setSvcError(null);
    api.getServices()
      .then(data => {
        setServices(data);
        if (data.length === 0) setSvcError('В базе нет услуг. Выполни INSERT в pgAdmin.');
      })
      .catch(err => setSvcError('Не удалось загрузить услуги: ' + err.message));
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handlePhoto = (e) => {
    const f = e.target.files[0] || null;
    setPhotoFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  };

  const toggleSvc = (rawId) => {
    const id = Number(rawId);
    setSelectedSvc(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const toggleDay = (val) =>
    setSchedule(prev => ({ ...prev, [val]: { ...prev[val], enabled: !prev[val].enabled } }));

  const handleTimeChange = (val, field, value) =>
    setSchedule(prev => ({ ...prev, [val]: { ...prev[val], [field]: value } }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('full_name', form.full_name);
      fd.append('phone', form.phone);
      fd.append('level', form.level);
      fd.append('service_ids', selectedSvc.join(','));
      // Цены с учётом уровня мастера
      const pricesStr = selectedSvc.map(id => {
        const svc = services.find(s => Number(s.service_id) === id);
        return svc ? calcPrice(svc.price, form.level) : 0;
      }).join(',');
      fd.append('service_prices', pricesStr);
      if (photoFile) fd.append('photo', photoFile);

      const master = await api.addMaster(fd);

      const schedulePayload = Object.entries(schedule)
        .filter(([, v]) => v.enabled)
        .map(([day, v]) => ({ day_of_week: Number(day), start_time: v.start, end_time: v.end }));
      if (schedulePayload.length > 0) {
        await api.addMasterSchedule(master.master_id, schedulePayload);
      }

      onMasterAdded(master);
      setForm({ full_name: '', phone: '', level: 'Мастер' });
      setSelectedSvc([]);
      setSchedule(DEFAULT_SCHEDULE);
      setPhotoFile(null);
      setPreview(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const initials = form.full_name.trim()[0]?.toUpperCase() || '?';

  return (
    <div className="bs-card mb-4">
      <div className="bs-card-header">Добавление мастера</div>
      <div className="bs-card-body">
        {error && <div className="bs-alert-danger">{error}</div>}
        <form onSubmit={handleSubmit}>

          {/* ── Фото + основные поля ── */}
          <div className="master-add-layout">
            <div className="master-add-photo">
              <div className="master-avatar-lg">
                {preview ? <img src={preview} alt="preview" /> : <span>{initials}</span>}
              </div>
              <label className="photo-btn">
                📷 Выбрать фото
                <input type="file" accept="image/*" onChange={handlePhoto} style={{ display:'none' }} />
              </label>
              {photoFile && <div className="photo-name">{photoFile.name}</div>}
            </div>

            <div className="master-add-fields">
              <div className="bs-field">
                <label>ФИО *</label>
                <input type="text" name="full_name" value={form.full_name}
                  onChange={handleChange} placeholder="Иванов Иван Иванович" required />
              </div>
              <div className="bs-field">
                <label>Телефон *</label>
                <input type="text" name="phone" value={form.phone}
                  onChange={handleChange} placeholder="+79161234567" required />
              </div>
              <div className="bs-field">
                <label>Уровень</label>
                <select name="level" value={form.level} onChange={handleChange}>
                  {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* ── Услуги с ценой по уровню ── */}
          <div className="section-divider">Услуги мастера</div>
          {svcError && <div className="bs-alert-danger">{svcError}</div>}
          {!svcError && services.length === 0 && (
            <p className="loading-hint">Загрузка услуг...</p>
          )}
          <div className="checkbox-group">
            {services.map(s => {
              const id      = Number(s.service_id);
              const checked = selectedSvc.includes(id);
              const price   = calcPrice(s.price, form.level);
              return (
                <div
                  key={id}
                  className={`checkbox-item ${checked ? 'checked' : ''}`}
                  onClick={() => toggleSvc(id)}
                >
                  <div className={`custom-checkbox ${checked ? 'checked' : ''}`}>
                    {checked && '✓'}
                  </div>
                  <span className="svc-name">{s.name}</span>
                  <span className="svc-meta">{s.duration_minutes} мин</span>
                  <span className="svc-price">{price.toLocaleString('ru-RU')} ₽</span>
                </div>
              );
            })}
          </div>

          {/* ── График ── */}
          <div className="section-divider">График работы</div>
          <div className="schedule-grid">
            {DAYS.map(d => {
              const s = schedule[d.value];
              return (
                <div key={d.value} className={`schedule-row ${s.enabled ? 'active' : ''}`}>
                  <div className="schedule-day-toggle" onClick={() => toggleDay(d.value)}>
                    <div className={`custom-checkbox ${s.enabled ? 'checked' : ''}`}>
                      {s.enabled && '✓'}
                    </div>
                    <span className="day-label">{d.label}</span>
                  </div>
                  {s.enabled && (
                    <div className="schedule-times">
                      <input type="time" value={s.start}
                        onChange={e => handleTimeChange(d.value, 'start', e.target.value)} />
                      <span className="time-sep">—</span>
                      <input type="time" value={s.end}
                        onChange={e => handleTimeChange(d.value, 'end', e.target.value)} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <button type="submit" className="btn-accent mt-4" disabled={loading}>
            {loading ? 'Сохранение...' : '+ Добавить мастера'}
          </button>
        </form>
      </div>
    </div>
  );
}
