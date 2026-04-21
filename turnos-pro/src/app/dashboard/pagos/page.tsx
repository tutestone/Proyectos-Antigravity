'use client';

import React, { useState } from 'react';
import { Search, Filter, RotateCcw } from 'lucide-react';
import styles from '../dashboard.module.css';

const MOCK_PAYMENTS = [
  { id: '123456789', date: '20/04/2026', client: 'Juan Pérez', service: 'Consulta General', amount: 15000, status: 'Aprobado', method: 'MercadoPago (Tarjeta)' },
  { id: '987654321', date: '19/04/2026', client: 'Ana García', service: 'Tratamiento Premium', amount: 45000, status: 'Aprobado', method: 'MercadoPago (Saldo)' },
  { id: '456789123', date: '18/04/2026', client: 'Carlos Díaz', service: 'Sesión Express', amount: 8000, status: 'Reembolsado', method: 'MercadoPago (Tarjeta)' },
];

export default function PagosPage() {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredPayments = MOCK_PAYMENTS.filter(payment => 
    payment.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
    payment.id.includes(searchTerm)
  );

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Historial de Pagos</h1>
        <div style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--gold-primary)' }}>
          Total mes: $60.000
        </div>
      </div>

      <div className={styles.card}>
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            <Search size={20} style={{ position: 'absolute', left: '1rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Buscar por ID de transacción o cliente..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: '100%', padding: '0.75rem 1rem 0.75rem 3rem', background: 'rgba(255,255,255,0.02)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'white' }}
            />
          </div>
          <button className="btn-outline" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Filter size={20} />
            Filtrar por fecha
          </button>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid var(--border-color)', color: 'var(--text-muted)' }}>
                <th style={{ padding: '1rem' }}>ID Transacción</th>
                <th style={{ padding: '1rem' }}>Fecha</th>
                <th style={{ padding: '1rem' }}>Cliente y Servicio</th>
                <th style={{ padding: '1rem' }}>Método</th>
                <th style={{ padding: '1rem' }}>Monto</th>
                <th style={{ padding: '1rem' }}>Estado</th>
                <th style={{ padding: '1rem' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {filteredPayments.map(payment => (
                <tr key={payment.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <td style={{ padding: '1rem', fontFamily: 'monospace' }}>#{payment.id}</td>
                  <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{payment.date}</td>
                  <td style={{ padding: '1rem' }}>
                    <div style={{ fontWeight: 500 }}>{payment.client}</div>
                    <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{payment.service}</div>
                  </td>
                  <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{payment.method}</td>
                  <td style={{ padding: '1rem', fontWeight: 600 }}>${payment.amount.toLocaleString('es-AR')}</td>
                  <td style={{ padding: '1rem' }}>
                    <span className={`${styles.badge} ${payment.status === 'Aprobado' ? styles.badgeConfirmado : styles.badgeCancelado}`}>
                      {payment.status}
                    </span>
                  </td>
                  <td style={{ padding: '1rem' }}>
                    {payment.status === 'Aprobado' && (
                      <button className="btn-outline" style={{ padding: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderColor: 'var(--error)', color: 'var(--error)' }}>
                        <RotateCcw size={16} />
                        Reembolsar
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredPayments.length === 0 && (
            <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
              No se encontraron pagos.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
