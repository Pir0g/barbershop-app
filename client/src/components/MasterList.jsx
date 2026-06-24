import { SERVER_ORIGIN } from '../api/api';

const initials = (name) =>
  name.trim().split(/\s+/).slice(0,2).map(p => p[0]?.toUpperCase() || '').join('');

export default function MasterList({ masters }) {
  return (
    <div className="bs-card">
      <div className="bs-card-header">Список мастеров ({masters.length})</div>
      {masters.length === 0
        ? <div className="bs-card-body empty">Мастеров пока нет</div>
        : (
          <div className="master-grid">
            {masters.map(m => (
              <div key={m.master_id} className="master-card">
                <div className="master-avatar">
                  {m.photo_url
                    ? <img src={`${SERVER_ORIGIN}${m.photo_url}`} alt={m.full_name} />
                    : <span>{initials(m.full_name)}</span>}
                </div>
                <div className="master-name">{m.full_name}</div>
                <div className="master-level">{m.level || 'Мастер'}</div>
                <div className="master-phone">{m.phone}</div>
                <div className={`master-status ${m.is_active ? 'active' : ''}`}>
                  {m.is_active ? 'Активен' : 'Неактивен'}
                </div>
              </div>
            ))}
          </div>
        )
      }
    </div>
  );
}
