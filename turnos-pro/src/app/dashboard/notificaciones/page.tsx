'use client';

import React, { useState, useEffect } from 'react';
import { Bell, Mail, MessageCircle, Save, RefreshCw, CheckCircle, XCircle, Clock } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useTenant } from '@/contexts/TenantContext';
import { format } from 'date-fns';
import type { NotificationSettings, NotificationLog } from '@/lib/supabase';
import dashboardStyles from '../dashboard.module.css';
import styles from './notificaciones.module.css';

const FALLBACK_BID = '00000000-0000-0000-0000-000000000001';

const DEFAULT_SETTINGS: Omit<NotificationSettings, 'id' | 'business_id' | 'created_at'> = {
  confirm_whatsapp: true,
  remind_24h_whatsapp: true,
  remind_1h_whatsapp: false,
  confirm_email: true,
  remind_24h_email: false,
  whatsapp_provider: null,
  whatsapp_api_key: null,
  email_from: null,
  custom_confirm_msg: null,
  custom_24h_msg: null,
  custom_1h_msg: null,
};

const MOCK_LOGS: NotificationLog[] = [
  { id: 'l1', business_id: FALLBACK_BID, appointment_id: 'a1', type: 'confirmation', channel: 'whatsapp', recipient: '+54 11 1234-5678', status: 'sent', error_message: null, sent_at: '2026-04-26T09:05:00', created_at: '2026-04-26T09:05:00' },
  { id: 'l2', business_id: FALLBACK_BID, appointment_id: 'a2', type: 'reminder_24h', channel: 'email', recipient: 'ana@email.com', status: 'sent', error_message: null, sent_at: '2026-04-25T14:00:00', created_at: '2026-04-25T14:00:00' },
  { id: 'l3', business_id: FALLBACK_BID, appointment_id: 'a3', type: 'reminder_1h', channel: 'whatsapp', recipient: '+54 11 9999-0000', status: 'failed', error_message: 'Número inválido', sent_at: null, created_at: '2026-04-25T10:00:00' },
  { id: 'l4', business_id: FALLBACK_BID, appointment_id: 'a4', type: 'confirmation', channel: 'email', recipient: 'carlos@email.com', status: 'read', error_message: null, sent_at: '2026-04-24T11:30:00', created_at: '2026-04-24T11:30:00' },
];

const TYPE_LABEL: Record<string, string> = {
  confirmation: 'Confirmación',
  reminder_24h: 'Recordatorio 24h',
  reminder_1h: 'Recordatorio 1h',
};

const STATUS_CONFIG: Record<string, { icon: React.ReactNode; label: string; className: string }> = {
  sent: { icon: <CheckCircle size={14} />, label: 'Enviado', className: styles.statusSent },
  read: { icon: <CheckCircle size={14} />, label: 'Leído', className: styles.statusRead },
  failed: { icon: <XCircle size={14} />, label: 'Fallido', className: styles.statusFailed },
  pending: { icon: <Clock size={14} />, label: 'Pendiente', className: styles.statusPending },
};

export default function NotificacionesPage() {
  const { businessId } = useTenant();
  const bid = businessId || FALLBACK_BID;

  const [settings, setSettings] = useState<Omit<NotificationSettings, 'id' | 'business_id' | 'created_at'>>(DEFAULT_SETTINGS);
  const [logs, setLogs] = useState<NotificationLog[]>(MOCK_LOGS);
  const [saved, setSaved] = useState(false);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [activeTab, setActiveTab] = useState<'config' | 'logs'>('config');

  useEffect(() => {
    const load = async () => {
      const { data: cfg } = await supabase
        .from('notification_settings')
        .select('*')
        .eq('business_id', bid)
        .single();
      if (cfg) {
        const { id: _id, business_id: _bid, created_at: _ca, ...rest } = cfg as NotificationSettings;
        setSettings(rest);
      }
      loadLogs();
    };
    load();
  }, [bid]);

  const loadLogs = async () => {
    setLoadingLogs(true);
    try {
      const { data } = await supabase
        .from('notification_logs')
        .select('*')
        .eq('business_id', bid)
        .order('created_at', { ascending: false })
        .limit(50);
      if (data && data.length > 0) setLogs(data as NotificationLog[]);
    } catch {
      // keep mock
    } finally {
      setLoadingLogs(false);
    }
  };

  const saveSettings = async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase.from('notification_settings') as any)
      .upsert({ ...settings, business_id: bid }, { onConflict: 'business_id' });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const toggle = (key: keyof typeof settings) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const set = (key: keyof typeof settings, value: string) => {
    setSettings(prev => ({ ...prev, [key]: value || null }));
  };

  return (
    <div>
      <div className={dashboardStyles.pageHeader}>
        <h1 className={dashboardStyles.pageTitle}>Notificaciones</h1>
      </div>

      <div className={styles.tabBar}>
        <button className={`${styles.tab} ${activeTab === 'config' ? styles.activeTab : ''}`} onClick={() => setActiveTab('config')}>
          <Bell size={16} /> Configuración
        </button>
        <button className={`${styles.tab} ${activeTab === 'logs' ? styles.activeTab : ''}`} onClick={() => setActiveTab('logs')}>
          <Clock size={16} /> Historial de envíos
        </button>
      </div>

      {activeTab === 'config' && (
        <div className={styles.configGrid}>
          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <MessageCircle size={20} style={{ color: '#25D366' }} />
              <h2 className={styles.cardTitle}>WhatsApp</h2>
            </div>

            <div className={styles.toggleGroup}>
              <ToggleRow
                label="Confirmación de turno"
                description="Enviar mensaje al confirmar una reserva"
                checked={settings.confirm_whatsapp}
                onChange={() => toggle('confirm_whatsapp')}
              />
              <ToggleRow
                label="Recordatorio 24 horas"
                description="Recordar al cliente el día anterior"
                checked={settings.remind_24h_whatsapp}
                onChange={() => toggle('remind_24h_whatsapp')}
              />
              <ToggleRow
                label="Recordatorio 1 hora"
                description="Recordar al cliente 1 hora antes"
                checked={settings.remind_1h_whatsapp}
                onChange={() => toggle('remind_1h_whatsapp')}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.label}>API Key de WhatsApp</label>
              <input
                type="password"
                placeholder="Tu API key..."
                value={settings.whatsapp_api_key ?? ''}
                onChange={e => set('whatsapp_api_key', e.target.value)}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.label}>Mensaje de confirmación personalizado</label>
              <textarea
                rows={3}
                placeholder="Hola {nombre}, tu turno está confirmado para el {fecha} a las {hora}."
                value={settings.custom_confirm_msg ?? ''}
                onChange={e => set('custom_confirm_msg', e.target.value)}
                style={{ resize: 'vertical' }}
              />
              <span className={styles.hint}>Variables: {'{nombre}'}, {'{fecha}'}, {'{hora}'}, {'{servicio}'}</span>
            </div>
          </div>

          <div className={styles.card}>
            <div className={styles.cardHeader}>
              <Mail size={20} style={{ color: '#4F8EF7' }} />
              <h2 className={styles.cardTitle}>Email</h2>
            </div>

            <div className={styles.toggleGroup}>
              <ToggleRow
                label="Confirmación de turno"
                description="Enviar email al confirmar una reserva"
                checked={settings.confirm_email}
                onChange={() => toggle('confirm_email')}
              />
              <ToggleRow
                label="Recordatorio 24 horas"
                description="Email recordatorio el día anterior"
                checked={settings.remind_24h_email}
                onChange={() => toggle('remind_24h_email')}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.label}>Email remitente</label>
              <input
                type="email"
                placeholder="noreply@tunegocio.com"
                value={settings.email_from ?? ''}
                onChange={e => set('email_from', e.target.value)}
              />
            </div>

            <div className={styles.fieldGroup}>
              <label className={styles.label}>Mensaje recordatorio 24h personalizado</label>
              <textarea
                rows={3}
                placeholder="Recordatorio: tu turno de {servicio} es mañana {fecha} a las {hora}."
                value={settings.custom_24h_msg ?? ''}
                onChange={e => set('custom_24h_msg', e.target.value)}
                style={{ resize: 'vertical' }}
              />
            </div>
          </div>

          <div className={styles.saveRow}>
            {saved && (
              <span className={styles.savedMsg}>
                <CheckCircle size={16} /> Configuración guardada
              </span>
            )}
            <button className="btn-primary" onClick={saveSettings}>
              <Save size={16} /> Guardar configuración
            </button>
          </div>
        </div>
      )}

      {activeTab === 'logs' && (
        <div className={dashboardStyles.card}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
            <h2 className={dashboardStyles.cardTitle}>Historial de envíos</h2>
            <button
              className="btn-outline"
              style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.5rem 1rem', fontSize: '0.875rem' }}
              onClick={loadLogs}
              disabled={loadingLogs}
            >
              <RefreshCw size={14} style={{ animation: loadingLogs ? 'spin 1s linear infinite' : 'none' }} />
              Actualizar
            </button>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table className={styles.logsTable}>
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Canal</th>
                  <th>Destinatario</th>
                  <th>Estado</th>
                  <th>Fecha de envío</th>
                </tr>
              </thead>
              <tbody>
                {logs.map(log => {
                  const sc = STATUS_CONFIG[log.status] ?? STATUS_CONFIG.pending;
                  return (
                    <tr key={log.id}>
                      <td>{TYPE_LABEL[log.type] ?? log.type}</td>
                      <td>
                        <span className={styles.channelBadge}>
                          {log.channel === 'whatsapp' ? <MessageCircle size={13} /> : <Mail size={13} />}
                          {log.channel === 'whatsapp' ? 'WhatsApp' : 'Email'}
                        </span>
                      </td>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.875rem' }}>{log.recipient}</td>
                      <td>
                        <span className={`${styles.statusBadge} ${sc.className}`}>
                          {sc.icon} {sc.label}
                        </span>
                        {log.error_message && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--error)', marginTop: '2px' }}>
                            {log.error_message}
                          </div>
                        )}
                      </td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.875rem', whiteSpace: 'nowrap' }}>
                        {log.sent_at ? format(new Date(log.sent_at), 'dd/MM/yy HH:mm') : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {logs.length === 0 && (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                Sin registros de envíos.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ToggleRow({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: () => void }) {
  return (
    <label className={styles.toggleRow}>
      <div className={styles.toggleInfo}>
        <span className={styles.toggleLabel}>{label}</span>
        <span className={styles.toggleDesc}>{description}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        className={`${styles.toggle} ${checked ? styles.toggleOn : ''}`}
      >
        <span className={styles.toggleThumb} />
      </button>
    </label>
  );
}
