import { useState, useEffect } from 'react';
import { api, SERVER_ORIGIN } from '../api/api';

const today = () => new Date().toISOString().slice(0, 10);

const initials = (name) =>
  name.trim().split(/\s+/).slice(0, 2).map(p => p[0]?.toUpperCase() || '').join('');

const fmtPrice = (p) =>
  p != null ? Number(p).toLocaleString('ru-RU') + ' ₽' : null;

export default function BookingWizard({ client, onClose, onBooked }) {
  const [step, setStep]             = useState(1);
  const [services, setServices]     = useState([]);
  const [masters, setMasters]       = useState([]);
  const [selectedService, setSelectedService] = useState(null);
  const [selectedMaster,  setSelectedMaster]  = useState(null);
  const [date, setDate]             = useState(today());
  const [slots, setSlots]           = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError]           = useState(null);
  // Финальное подтверждение
  const [booked, setBooked]         = useState(null); // { time, price }

  useEffect(() => {
    api.getServices().then(setServices).catch(console.error);
  }, []);

  useEffect(() => {
    if (selectedService) {
      setMasters([]);
      api.getMastersByService(selectedService.service_id)
        .then(setMasters)
        .catch(console.error);
    }
  }, [selectedService]);

  useEffect(() => {
    if (step === 4 && selectedService && selectedMaster) {
      setLoadingSlots(true);
      setError(null);
      api.getAvailableTimes(selectedMaster.master_id, selectedService.service_id, date)
        .then(res => setSlots(res.slots))
        .catch(err => setError(err.message))
        .finally(() => setLoadingSlots(false));
    }
  }, [step, date, selectedService, selectedMaster]);

  const handleBook = async (time) => {
    setError(null);
    try {
      await api.addAppointment({
        client_id:  client.client_id,
        master_id:  selectedMaster.master_id,
        service_id: selectedService.service_id,
        date, time,
      });
      // Переходим на шаг 5 — подтверждение
      setBooked({ time, price: selectedMaster?.service_price ?? null});
      setStep(5);
    } catch (err) {
      setError(err.message);
      api.getAvailableTimes(selectedMaster.master_id, selectedService.service_id, date)
        .then(res => setSlots(res.slots));
    }
  };

  // Минимальная цена среди мастеров (для шага 1)
  const minPrice = (serviceId) => {
    const prices = masters
      .filter(m => m.service_price != null)
      .map(m => Number(m.service_price));
    return prices.length ? Math.min(...prices) : null;
  };

  return (
    <div className="wizard-overlay" onClick={onClose}>
      <div className="wizard-box" onClick={e => e.stopPropagation()}>

        <div className="wizard-header">
          <span>Запись — <strong>{client.full_name}</strong></span>
          <button className="wizard-close" onClick={onClose}>✕</button>
        </div>

        {/* Индикатор шагов */}
        <div className="wizard-steps">
          {[1,2,3,4,5].map(n => (
            <div key={n} className={`wizard-step-dot ${step >= n ? 'done' : ''}`}>{n}</div>
          ))}
          <div className="wizard-step-label">
            {step === 1 && 'Услуга'}
            {step === 2 && 'Мастер'}
            {step === 3 && 'Дата'}
            {step === 4 && 'Время'}
            {step === 5 && '✓ Готово'}
          </div>
        </div>

        <div className="wizard-body">
          {error && <div className="bs-alert-danger">{error}</div>}

          {/* ── Шаг 1: Услуга ── */}
          {step === 1 && (
            <div>
              <h3 className="wizard-title">Выберите услугу</h3>
              <div className="option-list">
                {services.map(s => (
                  <div
                    key={s.service_id}
                    className={`option-item ${selectedService?.service_id === s.service_id ? 'selected' : ''}`}
                    onClick={() => setSelectedService(s)}
                  >
                    <div className="option-name">{s.name}</div>
                    <div className="option-row">
                      <span className="option-meta">{s.duration_minutes} мин</span>
                      <span className="option-price-from">от {fmtPrice(s.price)}</span>
                    </div>
                  </div>
                ))}
              </div>
              <button className="btn-accent mt-4" disabled={!selectedService} onClick={() => setStep(2)}>
                Далее →
              </button>
            </div>
          )}

          {/* ── Шаг 2: Мастер ── */}
          {step === 2 && (
            <div>
              <h3 className="wizard-title">Выберите мастера</h3>
              {masters.length === 0
                ? <p className="empty">Нет мастеров для этой услуги</p>
                : (
                  <div className="option-list">
                    {masters.map(m => (
                      <div
                        key={m.master_id}
                        className={`option-item ${selectedMaster?.master_id === m.master_id ? 'selected' : ''}`}
                        onClick={() => setSelectedMaster(m)}
                      >
                        <div className="master-option-row">
                          <div className="master-option-avatar">
                            {m.photo_url
                              ? <img src={`${SERVER_ORIGIN}${m.photo_url}`} alt="" />
                              : <span>{initials(m.full_name)}</span>}
                          </div>
                          <div className="master-option-info">
                            <div className="option-name">{m.full_name}</div>
                            <div className="option-meta">{m.level || 'Мастер'}</div>
                          </div>
                          {m.service_price != null && (
                            <div className="master-option-price">{fmtPrice(m.service_price)}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )
              }
              <div className="wizard-nav">
                <button className="btn-ghost" onClick={() => setStep(1)}>← Назад</button>
                <button className="btn-accent" disabled={!selectedMaster} onClick={() => setStep(3)}>
                  Далее →
                </button>
              </div>
            </div>
          )}

          {/* ── Шаг 3: Дата ── */}
          {step === 3 && (
            <div>
              <h3 className="wizard-title">Выберите дату</h3>
              <input
                type="date" className="date-input"
                min={today()} value={date}
                onChange={e => setDate(e.target.value)}
              />
              <div className="wizard-nav">
                <button className="btn-ghost" onClick={() => setStep(2)}>← Назад</button>
                <button className="btn-accent" onClick={() => setStep(4)}>Далее →</button>
              </div>
            </div>
          )}

          {/* ── Шаг 4: Время ── */}
          {step === 4 && (
            <div>
              <h3 className="wizard-title">Выберите время</h3>
              <div className="booking-summary">
                <span>{selectedService?.name}</span>
                <span>·</span>
                <span>{selectedMaster?.full_name}</span>
                <span>·</span>
                <span>{new Date(date + 'T00:00:00').toLocaleDateString('ru-RU', {day:'2-digit', month:'long'})}</span>
                {selectedMaster?.service_price != null && (
                  <><span>·</span><strong>{fmtPrice(selectedMaster.service_price)}</strong></>
                )}
              </div>
              {loadingSlots && <p className="empty">Загружаем слоты...</p>}
              {!loadingSlots && slots.length === 0 && (
                <p className="empty">На эту дату нет свободного времени — вернитесь и выберите другую дату.</p>
              )}
              <div className="slots-grid">
                {slots.map(t => (
                  <button key={t} className="slot-btn" onClick={() => handleBook(t)}>{t}</button>
                ))}
              </div>
              <div className="wizard-nav">
                <button className="btn-ghost" onClick={() => setStep(3)}>← Назад</button>
              </div>
            </div>
          )}

          {/* ── Шаг 5: Подтверждение ── */}
          {step === 5 && booked && (
            <div className="booking-confirm">
              <div className="confirm-icon">✓</div>

              <h3 className="wizard-title" style={{ textAlign: 'center' }}>Запись создана!</h3>

              <div className="confirm-details">
                <div className="confirm-row">
                  <span className="confirm-row-label">Клиент</span>
                  <span className="confirm-row-value">{client.full_name}</span>
                </div>
                <div className="confirm-row">
                  <span className="confirm-row-label">Услуга</span>
                  <span className="confirm-row-value">{selectedService?.name}</span>
                </div>
                <div className="confirm-row">
                  <span className="confirm-row-label">Мастер</span>
                  <span className="confirm-row-value">
                    {selectedMaster?.full_name} ({selectedMaster?.level || 'Мастер'})
                  </span>
                </div>
                <div className="confirm-row">
                  <span className="confirm-row-label">Дата и время</span>
                  <span className="confirm-row-value">
                    {new Date(date + 'T00:00:00').toLocaleDateString('ru-RU')} в {booked.time}
                  </span>
                </div>
                {booked.price != null && (
                  <div className="confirm-row">
                    <span className="confirm-row-label">Стоимость</span>
                    <span className="confirm-row-value price">
                      {Number(booked.price).toLocaleString('ru-RU')} ₽
                    </span>
                  </div>
                )}
              </div>

              <button className="btn-accent confirm-close-btn" onClick={onClose}>
                Закрыть
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
