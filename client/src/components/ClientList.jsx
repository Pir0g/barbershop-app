export default function ClientList({ clients, onBookClient }) {
  const fmt = (iso) => iso ? new Date(iso).toLocaleDateString('ru-RU') : '—';

  return (
    <div className="bs-card">
      <div className="bs-card-header">Список клиентов ({clients.length})</div>
      <div className="bs-card-body p0">
        <table className="bs-table">
          <thead>
            <tr><th>ID</th><th>ФИО</th><th>Телефон</th><th>Email</th><th>Д/Р</th><th>Регистрация</th><th></th></tr>
          </thead>
          <tbody>
            {clients.length === 0 && <tr><td colSpan="7" className="empty">Клиентов пока нет</td></tr>}
            {clients.map(c => (
              <tr key={c.client_id}>
                <td>{c.client_id}</td>
                <td><strong>{c.full_name}</strong></td>
                <td>{c.phone}</td>
                <td>{c.email || '—'}</td>
                <td>{fmt(c.birth_date)}</td>
                <td>{new Date(c.registered_at).toLocaleString('ru-RU', {day:'2-digit',month:'2-digit',year:'numeric'})}</td>
                <td><button className="btn-accent-sm" onClick={() => onBookClient(c)}>Записать</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
