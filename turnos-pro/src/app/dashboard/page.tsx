'use client';

import React, { useState } from 'react';
import Calendar from '@/components/Calendar';
import { X } from 'lucide-react';
import styles from './dashboard.module.css';

// Mock data
const initialTimeSlots = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];
const mockAppointments = [
  { id: 1, time: '09:00', client: 'Juan Pérez', service: 'Consulta General', status: 'Confirmado' },
  { id: 2, time: '14:00', client: 'María López', service: 'Tratamiento Premium', status: 'Confirmado' },
];

export default function DashboardPage() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [timeSlots, setTimeSlots] = useState<string[]>(initialTimeSlots);
  const [newTime, setNewTime] = useState('');

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTime && !timeSlots.includes(newTime)) {
      const updated = [...timeSlots, newTime].sort();
      setTimeSlots(updated);
      setNewTime('');
    }
  };

  const handleRemoveSlot = (timeToRemove: string) => {
    setTimeSlots(timeSlots.filter(time => time !== timeToRemove));
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Panel de Control</h1>
      </div>

      <div className={styles.contentGrid}>
        <div className={styles.leftColumn}>
          <div className={styles.card} style={{ marginBottom: '2rem' }}>
            <h2 className={styles.cardTitle}>Calendario</h2>
            <Calendar 
              selectedDate={selectedDate} 
              onSelectDate={setSelectedDate} 
            />
          </div>

          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Gestión de Horarios</h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '1rem' }}>
              Horarios disponibles para {selectedDate.toLocaleDateString('es-AR')}
            </p>
            
            <div className={styles.timeSlotsList}>
              {timeSlots.map(time => (
                <div key={time} className={styles.timeSlot}>
                  {time}
                  <button onClick={() => handleRemoveSlot(time)} className={styles.removeSlot}>
                    <X size={14} />
                  </button>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddSlot} className={styles.addSlotForm}>
              <input
                type="time"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
                className={styles.timeInput}
                required
              />
              <button type="submit" className={`btn-outline ${styles.addBtn}`}>
                Agregar
              </button>
            </form>
          </div>
        </div>

        <div className={styles.rightColumn}>
          <div className={styles.card} style={{ height: '100%' }}>
            <h2 className={styles.cardTitle}>Turnos del Día</h2>
            
            <div className={styles.appointmentList}>
              {mockAppointments.map(app => (
                <div key={app.id} className={styles.appointmentItem}>
                  <div className={styles.appointmentInfo}>
                    <h4>{app.client}</h4>
                    <p>{app.time} - {app.service}</p>
                  </div>
                  <div className={styles.appointmentStatus}>
                    {app.status}
                  </div>
                </div>
              ))}
              
              {mockAppointments.length === 0 && (
                <p style={{ color: 'var(--text-muted)' }}>No hay turnos para este día.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
