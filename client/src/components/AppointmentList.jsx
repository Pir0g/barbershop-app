const STATUS = { planned:'Запланирована', completed:'Выполнена', cancelled:'Отменена' };
const STATUS_CLASS = { planned:'badge-planned', completed:'badge-done', cancelled:'badge-cancelled' };

export default function AppointmentList({ appointments }) {
  const fmt = (iso) => new Date(iso).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  return (
    <div className="bs-card">
      <div className="bs-card-header">Расписание ({appointments.length})</div>
      <div className="bs-card-body p0">
        <table className="bs-table">
          <thead>
            <tr><th>Клиент</th><th>Мастер</th><th>Услуга</th><th>Начало</th><th>Окончание</th><th>Статус</th></tr>
          </thead>
          <tbody>
            {appointments.length === 0 && <tr><td colSpan="6" className="empty">Записей пока нет</td></tr>}
            {appointments.map(a => (
              <tr key={a.appointment_id}>
                <td><strong>{a.client_name}</strong></td>
                <td>{a.master_name}</td>
                <td>{a.service_name}</td>
                <td>{fmt(a.start_time)}</td>
                <td>{fmt(a.end_time)}</td>
                <td><span className={`status-badge ${STATUS_CLASS[a.status] || ''}`}>{STATUS[a.status] || a.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
