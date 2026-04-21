'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import styles from '../dashboard.module.css';

const MOCK_AGENDA = [
  { id: 1, day: 1, time: '09:00', client: 'Juan P.', service: 'Consulta', color: 'rgba(82, 196, 26, 0.2)', border: 'var(--success)' },
  { id: 2, day: 2, time: '14:00', client: 'Ana G.', service: 'Premium', color: 'rgba(228, 198, 154, 0.2)', border: 'var(--gold-primary)' },
  { id: 3, day: 3, time: '11:00', client: 'Carlos D.', service: 'Express', color: 'rgba(9, 109, 217, 0.2)', border: '#096dd9' },
  { id: 4, day: 4, time: '16:00', client: 'María L.', service: 'Consulta', color: 'rgba(82, 196, 26, 0.2)', border: 'var(--success)' },
];

const HOURS = ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00'];
const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

export default function AgendaPage() {
  const [currentWeek, setCurrentWeek] = useState(new Date());

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Agenda Semanal</h1>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
          <button className="btn-outline" style={{ padding: '0.5rem' }}>
            <ChevronLeft size={20} />
          </button>
          <span style={{ fontWeight: 500 }}>Semana del 19 al 23 de Abril</span>
          <button className="btn-outline" style={{ padding: '0.5rem' }}>
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div className={styles.card} style={{ padding: 0, overflowX: 'auto' }}>
        <div style={{ minWidth: '800px' }}>
          {/* Header */}
          <div style={{ display: 'grid', gridTemplateColumns: '80px repeat(5, 1fr)', borderBottom: '1px solid var(--border-color)', background: 'rgba(255,255,255,0.02)' }}>
            <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)' }}>Hora</div>
            {DAYS.map((day, i) => (
              <div key={day} style={{ padding: '1rem', textAlign: 'center', borderLeft: '1px solid var(--border-color)', fontWeight: 600 }}>
                {day}
              </div>
            ))}
          </div>

          {/* Body */}
          {HOURS.map(hour => (
            <div key={hour} style={{ display: 'grid', gridTemplateColumns: '80px repeat(5, 1fr)', borderBottom: '1px solid var(--border-color)' }}>
              <div style={{ padding: '1rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
                {hour}
              </div>
              {DAYS.map((_, dayIndex) => {
                const turn = MOCK_AGENDA.find(t => t.day === dayIndex && t.time === hour);
                return (
                  <div key={dayIndex} style={{ borderLeft: '1px solid var(--border-color)', padding: '0.5rem', minHeight: '80px' }}>
                    {turn && (
                      <div style={{ 
                        background: turn.color, 
                        borderLeft: `3px solid ${turn.border}`, 
                        padding: '0.5rem', 
                        borderRadius: '4px',
                        fontSize: '0.875rem',
                        height: '100%'
                      }}>
                        <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>{turn.client}</div>
                        <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{turn.service}</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
