'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Users, CheckCircle2, Check, X, Calendar as CalendarIcon, DollarSign, ChevronRight, Settings, CreditCard, Bell, Zap } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachMonthOfInterval, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { getSupabaseBrowser } from '@/lib/supabase-browser';
import { useTenant } from '@/contexts/TenantContext';
import type { AppointmentWithRelations } from '@/lib/supabase';
import styles from './dashboard.module.css';

const FALLBACK_BID = '00000000-0000-0000-0000-000000000001';

type StatusLabel = 'Pendiente' | 'Confirmado' | 'Cancelado' | 'Completado';

const STATUS_MAP: Record<string, StatusLabel> = {
  pending: 'Pendiente',
  confirmed: 'Confirmado',
  cancelled: 'Cancelado',
  completed: 'Completado',
  no_show: 'Cancelado',
};

type SetupStep = {
  id: string;
  label: string;
  description: string;
  href: string;
  icon: React.ReactNode;
  done: boolean;
};

function OnboardingBanner({ steps }: { steps: SetupStep[] }) {
  const pending = steps.filter(s => !s.done);
  if (pending.length === 0) return null;

  return (
    <div style={{
      background: 'linear-gradient(135deg, rgba(228,198,154,0.08) 0%, rgba(228,198,154,0.04) 100%)',
      border: '1px solid rgba(228,198,154,0.3)',
      borderRadius: '12px',
      padding: '1.5rem',
      marginBottom: '2rem',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
        <Zap size={20} color="var(--gold-primary)" />
        <h2 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--gold-primary)' }}>
          Configurá tu negocio — {pending.length} paso{pending.length > 1 ? 's' : ''} pendiente{pending.length > 1 ? 's' : ''}
        </h2>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
        {steps.map(step => (
          <Link
            key={step.id}
            href={step.href}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.75rem',
              padding: '0.75rem 1rem',
              borderRadius: '8px',
              background: step.done ? 'rgba(82,196,26,0.06)' : 'rgba(255,255,255,0.03)',
              border: `1px solid ${step.done ? 'rgba(82,196,26,0.2)' : 'var(--border-color)'}`,
              textDecoration: 'none',
              transition: 'background 0.15s',
            }}
          >
            <div style={{
              width: 24, height: 24, borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: step.done ? 'rgba(82,196,26,0.15)' : 'rgba(228,198,154,0.1)',
              flexShrink: 0,
            }}>
              {step.done
                ? <Check size={14} color="#52c41a" />
                : <span style={{ color: 'var(--gold-primary)' }}>{step.icon}</span>
              }
            </div>
            <div style={{ flex: 1 }}>
              <p style={{ fontSize: '0.875rem', fontWeight: 500, color: step.done ? 'var(--text-muted)' : 'var(--foreground)', textDecoration: step.done ? 'line-through' : 'none' }}>
                {step.label}
              </p>
              {!step.done && (
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{step.description}</p>
              )}
            </div>
            {!step.done && <ChevronRight size={16} color="var(--text-muted)" />}
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPrincipal() {
  const { businessId, features, business } = useTenant();
  const bid = businessId || FALLBACK_BID;
  const supabase = getSupabaseBrowser();

  const [todayAppts, setTodayAppts] = useState<AppointmentWithRelations[]>([]);
  const [monthRevenue, setMonthRevenue] = useState(0);
  const [weekCount, setWeekCount] = useState(0);
  const [attendanceRate, setAttendanceRate] = useState(0);
  const [chartData, setChartData] = useState<{ name: string; turnos: number }[]>([]);
  const [loading, setLoading] = useState(true);
  const [setupSteps, setSetupSteps] = useState<SetupStep[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const today = format(new Date(), 'yyyy-MM-dd');

        const [todayRes, paymentsRes, weekRes, servicesRes, settingsRes] = await Promise.all([
          supabase.from('appointments').select('*').eq('business_id', bid).eq('date', today).order('time'),
          supabase.from('payments').select('amount').eq('business_id', bid).eq('status', 'approved')
            .gte('created_at', format(startOfMonth(new Date()), 'yyyy-MM-dd'))
            .lte('created_at', format(endOfMonth(new Date()), 'yyyy-MM-dd')),
          supabase.from('appointments').select('id, status').eq('business_id', bid)
            .gte('date', format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd'))
            .lte('date', format(endOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')),
          supabase.from('services').select('id').eq('business_id', bid).eq('is_active', true),
          supabase.from('business_settings').select('mp_public_key, payment_gateway').eq('business_id', bid).single(),
        ]);

        if (todayRes.data) setTodayAppts(todayRes.data as AppointmentWithRelations[]);

        if (paymentsRes.data) {
          setMonthRevenue((paymentsRes.data as { amount: number }[]).reduce((s, p) => s + p.amount, 0));
        }

        if (weekRes.data) {
          setWeekCount(weekRes.data.length);
          const done = (weekRes.data as { status: string }[]).filter(a => a.status === 'completed' || a.status === 'confirmed').length;
          if (weekRes.data.length > 0) setAttendanceRate(Math.round((done / weekRes.data.length) * 100));
        }

        const months = eachMonthOfInterval({ start: subMonths(new Date(), 5), end: new Date() });
        const monthlyData = await Promise.all(months.map(async (m) => {
          const { count } = await supabase.from('appointments').select('*', { count: 'exact', head: true })
            .eq('business_id', bid)
            .gte('date', format(startOfMonth(m), 'yyyy-MM-dd'))
            .lte('date', format(endOfMonth(m), 'yyyy-MM-dd'));
          return { name: format(m, 'MMM', { locale: es }), turnos: count ?? 0 };
        }));
        setChartData(monthlyData);

        // Checklist de onboarding
        const hasServices = (servicesRes.data?.length ?? 0) > 0;
        const settings = settingsRes.data as { mp_public_key: string | null; payment_gateway: string } | null;
        const hasMp = !!(settings?.mp_public_key);

        const steps: SetupStep[] = [
          {
            id: 'servicios',
            label: 'Configurar servicios',
            description: 'Agregá los servicios que ofrecés con duración y precio',
            href: '/dashboard/configuracion',
            icon: <Settings size={14} />,
            done: hasServices,
          },
          {
            id: 'horarios',
            label: 'Definir horarios de atención',
            description: 'Establecé los días y horarios en que atendés',
            href: '/dashboard/configuracion',
            icon: <CalendarIcon size={14} />,
            done: hasServices, // si hay servicios asumimos que los horarios se configuraron
          },
        ];

        if (features.mercadopago) {
          steps.push({
            id: 'pagos',
            label: 'Conectar MercadoPago',
            description: 'Tu plan incluye cobros online — ingresá tus credenciales de MP',
            href: '/dashboard/configuracion',
            icon: <CreditCard size={14} />,
            done: hasMp,
          });
        }

        if (features.whatsapp) {
          steps.push({
            id: 'notificaciones',
            label: 'Activar notificaciones WhatsApp',
            description: 'Tu plan incluye recordatorios por WhatsApp para tus clientes',
            href: '/dashboard/notificaciones',
            icon: <Bell size={14} />,
            done: false,
          });
        }

        setSetupSteps(steps);
      } catch {
        // silencioso
      } finally {
        setLoading(false);
      }
    };
    load();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bid]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'confirmed': case 'completed': return styles.badgeConfirmado;
      case 'cancelled': case 'no_show': return styles.badgeCancelado;
      default: return styles.badgePendiente;
    }
  };

  const updateStatus = async (id: string, newStatus: 'confirmed' | 'cancelled') => {
    setTodayAppts(prev => prev.map(a => a.id === id ? { ...a, status: newStatus } : a));
    await supabase.from('appointments').update({ status: newStatus }).eq('id', id);
  };

  const isNewBusiness = setupSteps.some(s => !s.done);

  return (
    <div>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.pageTitle}>
            {business?.name ? `Hola, ${business.name}` : 'Dashboard'}
          </h1>
          <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>
            {format(new Date(), "EEEE d 'de' MMMM yyyy", { locale: es })}
          </span>
        </div>
      </div>

      {!loading && isNewBusiness && <OnboardingBanner steps={setupSteps} />}

      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.statIcon}><DollarSign size={28} /></div>
          <div className={styles.statInfo}>
            <p>Ingresos del mes</p>
            <h3>${monthRevenue.toLocaleString('es-AR')}</h3>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}><CalendarIcon size={28} /></div>
          <div className={styles.statInfo}>
            <p>Turnos esta semana</p>
            <h3>{weekCount}</h3>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}><CheckCircle2 size={28} /></div>
          <div className={styles.statInfo}>
            <p>Tasa de asistencia</p>
            <h3>{attendanceRate}%</h3>
          </div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statIcon}><Users size={28} /></div>
          <div className={styles.statInfo}>
            <p>Turnos hoy</p>
            <h3>{todayAppts.filter(a => a.status !== 'cancelled').length}</h3>
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Turnos de hoy</h2>
        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Cargando...</p>
        ) : todayAppts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '2.5rem', color: 'var(--text-muted)' }}>
            <CalendarIcon size={32} style={{ marginBottom: '0.75rem', opacity: 0.4 }} />
            <p>No hay turnos para hoy.</p>
            <Link href="/dashboard/agenda" style={{ color: 'var(--gold-primary)', fontSize: '0.875rem', marginTop: '0.5rem', display: 'inline-block' }}>
              Ver agenda completa →
            </Link>
          </div>
        ) : (
          <div className={styles.appointmentList}>
            {todayAppts.map(app => (
              <div key={app.id} className={styles.appointmentItem}>
                <div className={styles.appointmentInfo}>
                  <h4>{app.client_name}</h4>
                  <p>{app.time} hs</p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span className={`${styles.badge} ${getStatusBadge(app.status)}`}>
                    {STATUS_MAP[app.status] ?? app.status}
                  </span>
                  {app.status === 'pending' && (
                    <div className={styles.actionGroup}>
                      <button onClick={() => updateStatus(app.id, 'confirmed')} className={`${styles.actionBtn} ${styles.confirmBtn}`} title="Confirmar">
                        <Check size={18} />
                      </button>
                      <button onClick={() => updateStatus(app.id, 'cancelled')} className={`${styles.actionBtn} ${styles.cancelBtn}`} title="Cancelar">
                        <X size={18} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className={styles.chartContainer}>
        <h2 className={styles.cardTitle} style={{ marginBottom: '1.5rem' }}>Turnos por mes</h2>
        <ResponsiveContainer width="100%" height="80%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
            <XAxis dataKey="name" stroke="var(--text-muted)" tick={{ fontSize: 13 }} />
            <YAxis stroke="var(--text-muted)" tick={{ fontSize: 13 }} allowDecimals={false} />
            <Tooltip
              contentStyle={{ backgroundColor: 'var(--card-bg)', borderColor: 'var(--border-color)', borderRadius: '8px' }}
              itemStyle={{ color: 'var(--gold-primary)' }}
              cursor={{ fill: 'rgba(228,198,154,0.05)' }}
            />
            <Bar dataKey="turnos" fill="var(--gold-primary)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
