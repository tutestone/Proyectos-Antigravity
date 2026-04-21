'use client';

import React, { useState } from 'react';
import { Search, Filter } from 'lucide-react';
import styles from '../dashboard.module.css';

const MOCK_CLIENTS = [
  { id: 1, name: 'Juan Pérez', email: 'juan.perez@email.com', phone: '+54 11 1234-5678', totalAppointments: 5, lastAppointment: '15/04/2026' },
  { id: 2, name: 'Ana García', email: 'ana.g@email.com', phone: '+54 11 9876-5432', totalAppointments: 12, lastAppointment: '18/04/2026' },
  { id: 3, name: 'Carlos Díaz', email: 'carlos.d@email.com', phone: '+54 11 4444-5555', totalAppointments: 1, lastAppointment: '20/04/2026' },
  { id: 4, name: 'María López', email: 'm.lopez@email.com', phone: '+54 11 3333-2222', totalAppointments: 8, lastAppointment: '10/04/2026' },
];

export default function ClientesPage() {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredClients = MOCK_CLIENTS.filter(client => 
    client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    client.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Clientes</h1>
        <button className="btn-primary">Exportar CSV</button>
      </div>

      <div className={styles.card}>
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={20} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Buscar por nombre o email..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 3rem', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'white' }}
            />
          </div>
          <button className="btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={20} />
            Filtros
          </button>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '1rem' }}>Nombre</th>
                <th style={{ padding: '1rem' }}>Contacto</th>
                <th style={{ padding: '1rem' }}>Turnos Realizados</th>
                <th style={{ padding: '1rem' }}>Último Turno</th>
                <th style={{ padding: '1rem' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredClients.map(client => (
                <tr key={client.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '1rem', fontWeight: 500 }}>{client.name}</td>
                  <td style={{ padding: '1rem' }}>
                    <div>{client.email}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{client.phone}</div>
                  </td>
                  <td style={{ padding: '1rem' }}>
                    <span style={{ background: 'rgba(228, 198, 154, 0.1)', color: 'var(--gold-primary)', padding: '0.25rem 0.75rem', borderRadius: '100px', fontWeight: 600 }}>
                      {client.totalAppointments}
                    </span>
                  </td>
                  <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{client.lastAppointment}</td>
                  <td style={{ padding: '1rem' }}>
                    <button className="btn-outline" style={{ padding: '0.5rem' }}>Ver Perfil</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredClients.length === 0 && (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              No se encontraron clientes que coincidan con la búsqueda.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
