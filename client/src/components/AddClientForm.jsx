import { useState } from 'react';
import { api } from '../api/api';

export default function AddClientForm({ onClientAdded }) {
  const [form, setForm]       = useState({ full_name:'', phone:'', email:'', birth_date:'' });
  const [error, setError]     = useState(null);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const c = await api.addClient(form);
      onClientAdded(c);
      setForm({ full_name:'', phone:'', email:'', birth_date:'' });
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="bs-card mb-4">
      <div className="bs-card-header">Добавление клиента</div>
      <div className="bs-card-body">
        {error && <div className="bs-alert-danger">{error}</div>}
        <form onSubmit={handleSubmit}>

          <div className="section-divider">Основная информация</div>
          <div className="bs-field">
            <label>ФИО *</label>
            <input type="text" name="full_name" value={form.full_name}
              onChange={handleChange} placeholder="Иванов Иван Иванович" required />
          </div>
          <div className="bs-field" style={{ marginTop: 12 }}>
            <label>Телефон *</label>
            <input type="text" name="phone" value={form.phone}
              onChange={handleChange} placeholder="+79161234567" required />
          </div>

          <div className="section-divider">Дополнительно</div>
          <div className="bs-field">
            <label>Email</label>
            <input type="email" name="email" value={form.email}
              onChange={handleChange} placeholder="client@example.com" />
          </div>
          <div className="bs-field" style={{ marginTop: 12 }}>
            <label>Дата рождения</label>
            <input type="date" name="birth_date" value={form.birth_date}
              onChange={handleChange} />
          </div>

          <button type="submit" className="btn-accent mt-4" disabled={loading}>
            {loading ? 'Сохранение...' : '+ Добавить клиента'}
          </button>
        </form>
      </div>
    </div>
  );
}
