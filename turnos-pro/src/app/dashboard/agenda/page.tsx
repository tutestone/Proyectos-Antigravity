'use client';

import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { format, addWeeks, subWeeks, startOfWeek, addDays, isSameDay } from 'date-fns';
import { es } from 'date-fns/locale';
import { supabase } from '@/lib/supabase';
import { useTenant } from '@/contexts/TenantContext';
import type { AppointmentWithRelations } from '@/lib/supabase';
import styles from '../dashboard.module.css';
import agendaStyles from './agenda.module.css';

const FALLBACK_BID = '00000000-0000-0000-0000-000000000001';

const STATUS_COLORS: Record<string, { bg: string; border: string }> = {
  confirmed:  { bg: 'rgba(82, 196, 26, 0.15)',   border: '#52c41a' },
  pending:    { bg: 'rgba(250, 173, 20, 0.15)',   border: '#faad14' },
  cancelled:  { bg: 'rgba(255, 77, 79, 0.12)',    border: '#ff4d4f' },
  completed:  { bg: 'rgba(22, 119, 255, 0.15)',   border: '#1677ff' },
  no_show:    { bg: 'rgba(255, 77, 79, 0.12)',    border: '#ff4d4f' },
};

const HOURS = ['08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00','18:00'];

const mockAppts: AppointmentWithRelations[] = [
  { id: 'm1', business_id: FALLBACK_BID, service_id: '1', professional_id: 'p1', date: format(addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), 0), 'yyyy-MM-dd'), time: '09:00', client_name: 'Juan P.', client_email: '', client_phone: '', status: 'confirmed', notes: null, payment_id: null, client_user_id: null, created_at: '', service: { id: '1', business_id: FALLBACK_BID, name: 'Consulta', duration: 30, price: 3000, description: null, is_active: true, created_at: '' } },
  { id: 'm2', business_id: FALLBACK_BID, service_id: '2', professional_id: 'p2', date: format(addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), 1), 'yyyy-MM-dd'), time: '14:00', client_name: 'Ana G.', client_email: '', client_phone: '', status: 'pending', notes: null, payment_id: null, client_user_id: null, created_at: '', service: { id: '2', business_id: FALLBACK_BID, name: 'Premium', duration: 60, price: 5000, description: null, is_active: true, created_at: '' } },
  { id: 'm3', business_id: FALLBACK_BID, service_id: '3', professional_id: 'p1', date: format(addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), 2), 'yyyy-MM-dd'), time: '11:00', client_name: 'Carlos D.', client_email: '', client_phone: '', status: 'completed', notes: null, payment_id: null, client_user_id: null, created_at: '', service: { id: '3', business_id: FALLBACK_BID, name: 'Express', duration: 15, price: 2000, description: null, is_active: true, created_at: '' } },
  { id: 'm4', business_id: FALLBACK_BID, service_id: '1', professional_id: 'p3', date: format(addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), 3), 'yyyy-MM-dd'), time: '16:00', client_name: 'María L.', client_email: '', client_phone: '', status: 'confirmed', notes: null, payment_id: null, client_user_id: null, created_at: '', service: { id: '1', business_id: FALLBACK_BID, name: 'Consulta', duration: 30, price: 3000, description: null, is_active: true, created_at: '' } },
];

export default function AgendaPage() {
  const { businessId } = useTenant();
  const bid = businessId || FALLBACK_BID;

  const [weekStart, setWeekStart] = useState<Date>(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [appointments, setAppointments] = useState<AppointmentWithRelations[]>(mockAppts);
  const [loading, setLoading] = useState(false);

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const weekLabel = `${format(weekStart, "d MMM", { locale: es })} — ${format(days[6], "d MMM yyyy", { locale: es })}`;

  const loadWeek = async (ws: Date) => {
    setLoading(true);
    try {
      const from = format(ws, 'yyyy-MM-dd');
      const to = format(addDays(ws, 6), 'yyyy-MM-dd');
      const { data } = await supabase
        .from('appointments')
        .select('*, service:services(*), professional:professionals(*)')
        .eq('business_id', bid)
        .gte('date', from)
        .lte('date', to)
        .order('time');
      if (data && data.length > 0) setAppointments(data as AppointmentWithRelations[]);
      else setAppointments(mockAppts);
    } catch {
      setAppointments(mockAppts);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadWeek(weekStart); }, [bid, weekStart]);

  const prevWeek = () => setWeekStart(ws => subWeeks(ws, 1));
  const nextWeek = () => setWeekStart(ws => addWeeks(ws, 1));

  const getApptForSlot = (day: Date, hour: string) =>
    appointments.filter(a => a.date === format(day, 'yyyy-MM-dd') && a.time === hour);

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Agenda Semanal</h1>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {loading && <RefreshCw size={16} style={{ color: 'var(--gold-primary)', animation: 'spin 1s linear infinite' }} />}
          <button className="btn-outline" style={{ padding: '0.5rem 0.75rem' }} onClick={prevWeek}>
            <ChevronLeft size={18} />
          </button>
          <span style={{ fontWeight: 500, minWidth: '200px', textAlign: 'center' }}>{weekLabel}</span>
          <button className="btn-outline" style={{ padding: '0.5rem 0.75rem' }} onClick={nextWeek}>
            <ChevronRight size={18} />
          </button>
        </div>
      </div>

      <div className={agendaStyles.calendarWrapper}>
        <div className={agendaStyles.grid} style={{ gridTemplateColumns: `72px repeat(7, 1fr)` }}>
          <div className={agendaStyles.cornerCell} />
          {days.map((day) => (
            <div key={day.toISOString()} className={`${agendaStyles.dayHeader} ${isSameDay(day, new Date()) ? agendaStyles.today : ''}`}>
              <span className={agendaStyles.dayName}>{format(day, 'EEE', { locale: es })}</span>
              <span className={agendaStyles.dayNum}>{format(day, 'd')}</span>
            </div>
          ))}

          {HOURS.map(hour => (
            <React.Fragment key={hour}>
              <div className={agendaStyles.hourCell}>{hour}</div>
              {days.map((day) => {
                const slots = getApptForSlot(day, hour);
                return (
                  <div key={`${day.toISOString()}-${hour}`} className={agendaStyles.cell}>
                    {slots.map(appt => {
                      const colors = STATUS_COLORS[appt.status] ?? STATUS_COLORS.pending;
                      return (
                        <div
                          key={appt.id}
                          className={agendaStyles.apptBlock}
                          style={{ background: colors.bg, borderLeft: `3px solid ${colors.border}` }}
                          title={`${appt.client_name} — ${appt.service?.name ?? ''}`}
                        >
                          <span className={agendaStyles.apptClient}>{appt.client_name}</span>
                          <span className={agendaStyles.apptService}>{appt.service?.name ?? ''}</span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>

      <div className={agendaStyles.legend}>
        {Object.entries({ confirmed: 'Confirmado', pending: 'Pendiente', completed: 'Completado', cancelled: 'Cancelado' }).map(([key, label]) => (
          <span key={key} className={agendaStyles.legendItem}>
            <span className={agendaStyles.legendDot} style={{ background: STATUS_COLORS[key].border }} />
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
