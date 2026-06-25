import { useState, useEffect } from 'react';
import './theme.css';
import AddClientForm   from './components/AddClientForm';
import ClientList      from './components/ClientList';
import AddMasterForm   from './components/AddMasterForm';
import MasterList      from './components/MasterList';
import BookingWizard   from './components/BookingWizard';
import AppointmentList from './components/AppointmentList';
import { api } from './api/api';

export default function App() {
  const [tab, setTab]             = useState('clients');
  const [clients, setClients]     = useState([]);
  const [masters, setMasters]     = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [bookingClient, setBookingClient] = useState(null);

  const reload = () => {
    api.getClients().then(setClients).catch(console.error);
    api.getMasters().then(setMasters).catch(console.error);
    api.getAppointments().then(setAppointments).catch(console.error);
  };

  useEffect(reload, []);

  const TABS = [
    { key: 'clients',  label: 'Клиенты' },
    { key: 'masters',  label: 'Мастера' },
    { key: 'schedule', label: 'Расписание' },
  ];

  return (
    <div className="app-shell">
      {/* ── Шапка ── */}
      <header className="app-header">
        <div className="header-inner">
          <div className="logo-block">
            <div className="logo-icon"><img src="/favicon.png"/></div>
            <div>
              <div className="logo-title">БАРБЕРШОП</div>
              <div className="logo-sub">Учёт клиентов и расписание</div>
            </div>
          </div>
        </div>
      </header>

      <div className="app-content">
        {/* ── Вкладки ── */}
        <nav className="app-tabs">
          {TABS.map(t => (
            <button
              key={t.key}
              className={`app-tab ${tab === t.key ? 'active' : ''}`}
              onClick={() => setTab(t.key)}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {/* ── Контент ── */}
        <div className="tab-content">
          {tab === 'clients' && (
            <>
              <AddClientForm onClientAdded={c => setClients([c, ...clients])} />
              {bookingClient && (
                <BookingWizard
                  client={bookingClient}
                  onClose={() => setBookingClient(null)}
                  onBooked={() => {
                    api.getAppointments().then(setAppointments);
                    setBookingClient(null);
                  }}
                />
              )}
              <ClientList clients={clients} onBookClient={setBookingClient} />
            </>
          )}

          {tab === 'masters' && (
            <>
              <AddMasterForm onMasterAdded={m => setMasters([m, ...masters])} />
              <MasterList masters={masters} />
            </>
          )}

          {tab === 'schedule' && (
            <AppointmentList appointments={appointments} />
          )}
        </div>
      </div>
    </div>
  );
}
