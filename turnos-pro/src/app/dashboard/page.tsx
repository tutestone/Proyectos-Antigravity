'use client';

import React, { useState } from 'react';
import { TrendingUp, Users, CheckCircle2, Check, X, Calendar as CalendarIcon } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import styles from './dashboard.module.css';

// Mock data
const mockAppointments = [
  { id: 1, time: '09:00', client: 'Juan Pérez', service: 'Consulta General', status: 'Pendiente' },
  { id: 2, time: '11:00', client: 'Ana García', service: 'Sesión Express', status: 'Confirmado' },
  { id: 3, time: '14:00', client: 'María López', service: 'Tratamiento Premium', status: 'Confirmado' },
  { id: 4, time: '16:00', client: 'Carlos Díaz', service: 'Consulta General', status: 'Cancelado' },
];

const chartData = [
  { name: 'Ene', turnos: 40 },
  { name: 'Feb', turnos: 30 },
  { name: 'Mar', turnos: 45 },
  { name: 'Abr', turnos: 60 },
  { name: 'May', turnos: 55 },
  { name: 'Jun', turnos: 70 },
];

export default function DashboardPrincipal() {
  const [appointments, setAppointments] = useState(mockAppointments);

  const getStatusBadge = (status: string) => {
    switch(status) {
      case 'Confirmado': return styles.badgeConfirmado;
      case 'Cancelado': return styles.badgeCancelado;
      default: return styles.badgePendiente;
    }
  };

  const updateStatus = (id: number, newStatus: string) => {
    setAppointments(appointments.map(app => 
      app.id === id ? { ...app, status: newStatus } : app
    ));
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Dashboard Principal</h1>
      </div>

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <TrendingUp size={32} />
          </div>
          <div className={styles.statInfo}>
            <p>Ingresos del mes</p>
            <h3>$145.000</h3>
          </div>
        </div>
        
        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <CalendarIcon size={32} />
          </div>
          <div className={styles.statInfo}>
            <p>Turnos esta semana</p>
            <h3>24</h3>
          </div>
        </div>

        <div className={styles.statCard}>
          <div className={styles.statIcon}>
            <CheckCircle2 size={32} />
          </div>
          <div className={styles.statInfo}>
            <p>Tasa de asistencia</p>
            <h3>92%</h3>
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Turnos de hoy</h2>
        <div className={styles.appointmentList}>
          {appointments.map(app => (
            <div key={app.id} className={styles.appointmentItem}>
              <div className={styles.appointmentInfo}>
                <h4>{app.client}</h4>
                <p>{app.time} - {app.service}</p>
              </div>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <span className={`${styles.badge} ${getStatusBadge(app.status)}`}>
                  {app.status}
                </span>
                
                {app.status === 'Pendiente' && (
                  <div className={styles.actionGroup}>
                    <button 
                      onClick={() => updateStatus(app.id, 'Confirmado')}
                      className={`${styles.actionBtn} ${styles.confirmBtn}`}
                      title="Confirmar"
                    >
                      <Check size={18} />
                    </button>
                    <button 
                      onClick={() => updateStatus(app.id, 'Cancelado')}
                      className={`${styles.actionBtn} ${styles.cancelBtn}`}
                      title="Cancelar"
                    >
                      <X size={18} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.chartContainer}>
        <h2 className={styles.cardTitle} style={{ marginBottom: '1.5rem' }}>Tendencia de Turnos</h2>
        <ResponsiveContainer width="100%" height="80%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
            <XAxis dataKey="name" stroke="var(--text-muted)" />
            <YAxis stroke="var(--text-muted)" />
            <Tooltip 
              contentStyle={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)', borderRadius: '8px' }}
              itemStyle={{ color: 'var(--gold-primary)' }}
            />
            <Bar dataKey="turnos" fill="var(--gold-primary)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
