'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Search, Filter, Download, UserCircle } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useTenant } from '@/contexts/TenantContext';
import { format } from 'date-fns';
import styles from '../dashboard.module.css';
import clientStyles from './clientes.module.css';

const FALLBACK_BID = '00000000-0000-0000-0000-000000000001';

type Client = {
  client_name: string;
  client_email: string;
  client_phone: string;
  totalAppointments: number;
  lastAppointment: string;
};

const MOCK_CLIENTS: Client[] = [
  { client_name: 'Juan Pérez', client_email: 'juan.perez@email.com', client_phone: '+54 11 1234-5678', totalAppointments: 5, lastAppointment: '2026-04-15' },
  { client_name: 'Ana García', client_email: 'ana.g@email.com', client_phone: '+54 11 9876-5432', totalAppointments: 12, lastAppointment: '2026-04-18' },
  { client_name: 'Carlos Díaz', client_email: 'carlos.d@email.com', client_phone: '+54 11 4444-5555', totalAppointments: 1, lastAppointment: '2026-04-20' },
  { client_name: 'María López', client_email: 'm.lopez@email.com', client_phone: '+54 11 3333-2222', totalAppointments: 8, lastAppointment: '2026-04-10' },
  { client_name: 'Roberto Sánchez', client_email: 'r.sanchez@email.com', client_phone: '+54 11 7777-8888', totalAppointments: 3, lastAppointment: '2026-04-22' },
];

type SortKey = 'client_name' | 'totalAppointments' | 'lastAppointment';

export default function ClientesPage() {
  const { businessId } = useTenant();
  const bid = businessId || FALLBACK_BID;

  const [clients, setClients] = useState<Client[]>(MOCK_CLIENTS);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('lastAppointment');
  const [sortAsc, setSortAsc] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await supabase
          .from('appointments')
          .select('client_name, client_email, client_phone, date')
          .eq('business_id', bid)
          .neq('status', 'cancelled')
          .order('date', { ascending: false });

        if (data && data.length > 0) {
          const map = new Map<string, Client>();
          for (const row of data as { client_name: string; client_email: string; client_phone: string; date: string }[]) {
            const key = row.client_email || row.client_name;
            if (!map.has(key)) {
              map.set(key, { client_name: row.client_name, client_email: row.client_email, client_phone: row.client_phone, totalAppointments: 1, lastAppointment: row.date });
            } else {
              const existing = map.get(key)!;
              existing.totalAppointments += 1;
              if (row.date > existing.lastAppointment) existing.lastAppointment = row.date;
            }
          }
          setClients(Array.from(map.values()));
        }
      } catch {
        // keep mock
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [bid]);

  const sorted = useMemo(() => {
    const filtered = clients.filter(c =>
      c.client_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.client_email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.client_phone.includes(searchTerm)
    );
    return [...filtered].sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      if (typeof va === 'number' && typeof vb === 'number') return sortAsc ? va - vb : vb - va;
      return sortAsc ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
    });
  }, [clients, searchTerm, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(a => !a);
    else { setSortKey(key); setSortAsc(true); }
  };

  const exportCSV = () => {
    const header = 'Nombre,Email,Teléfono,Turnos,Último turno';
    const rows = sorted.map(c => `${c.client_name},${c.client_email},${c.client_phone},${c.totalAppointments},${c.lastAppointment}`);
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'clientes.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const SortIndicator = ({ k }: { k: SortKey }) =>
    sortKey === k ? <span style={{ marginLeft: '4px' }}>{sortAsc ? '↑' : '↓'}</span> : null;

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Clientes</h1>
        <button className="btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }} onClick={exportCSV}>
          <Download size={16} />
          Exportar CSV
        </button>
      </div>

      <div className={styles.card}>
        <div className={clientStyles.toolbar}>
          <div className={clientStyles.searchWrap}>
            <Search size={18} className={clientStyles.searchIcon} />
            <input
              type="text"
              placeholder="Buscar por nombre, email o teléfono..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className={clientStyles.searchInput}
            />
          </div>
          <button className="btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={16} />
            Filtros
          </button>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)', padding: '2rem' }}>Cargando clientes...</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className={clientStyles.table}>
              <thead>
                <tr>
                  <th onClick={() => handleSort('client_name')} className={clientStyles.sortable}>
                    Nombre <SortIndicator k="client_name" />
                  </th>
                  <th>Contacto</th>
                  <th onClick={() => handleSort('totalAppointments')} className={clientStyles.sortable}>
                    Turnos <SortIndicator k="totalAppointments" />
                  </th>
                  <th onClick={() => handleSort('lastAppointment')} className={clientStyles.sortable}>
                    Último turno <SortIndicator k="lastAppointment" />
                  </th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((c, i) => (
                  <tr key={i}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <UserCircle size={32} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
                        <span style={{ fontWeight: 500 }}>{c.client_name}</span>
                      </div>
                    </td>
                    <td>
                      <div>{c.client_email}</div>
                      <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{c.client_phone}</div>
                    </td>
                    <td>
                      <span className={clientStyles.countBadge}>{c.totalAppointments}</span>
                    </td>
                    <td style={{ color: 'var(--text-muted)' }}>
                      {c.lastAppointment ? format(new Date(c.lastAppointment + 'T00:00:00'), 'dd/MM/yyyy') : '-'}
                    </td>
                    <td>
                      <button className="btn-outline" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8125rem' }}>
                        Ver perfil
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {sorted.length === 0 && (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                No se encontraron clientes.
              </div>
            )}
          </div>
        )}

        <div style={{ marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
          {sorted.length} cliente{sorted.length !== 1 ? 's' : ''}
        </div>
      </div>
    </div>
  );
}
