'use client';

import React, { useState, useEffect } from 'react';
import { CheckCircle, Plus, Trash2, Save } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useTenant } from '@/contexts/TenantContext';
import type { Service, BusinessSettings, WorkingHours } from '@/lib/supabase';
import dashboardStyles from '../dashboard.module.css';
import styles from './config.module.css';

const FALLBACK_BID = '00000000-0000-0000-0000-000000000001';

type Tab = 'servicios' | 'horarios' | 'negocio' | 'pasarela';

const DAY_NAMES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const DEFAULT_HOURS: WorkingHours = {
  '1': { start: '09:00', end: '18:00', active: true },
  '2': { start: '09:00', end: '18:00', active: true },
  '3': { start: '09:00', end: '18:00', active: true },
  '4': { start: '09:00', end: '18:00', active: true },
  '5': { start: '09:00', end: '18:00', active: true },
  '6': { start: '09:00', end: '13:00', active: false },
  '0': { start: '09:00', end: '13:00', active: false },
};

export default function ConfiguracionPage() {
  const { businessId, business } = useTenant();
  const bid = businessId || FALLBACK_BID;

  const [activeTab, setActiveTab] = useState<Tab>('servicios');
  const [saved, setSaved] = useState(false);

  const [services, setServices] = useState<Service[]>([]);
  const [newService, setNewService] = useState({ name: '', duration: 30, price: 0, description: '' });

  const [hours, setHours] = useState<WorkingHours>(DEFAULT_HOURS);

  const [bizForm, setBizForm] = useState({
    name: business?.name ?? '',
    phone: business?.phone ?? '',
    address: business?.address ?? '',
    description: business?.description ?? '',
    instagram_url: business?.instagram_url ?? '',
  });

  const [mpPublicKey, setMpPublicKey] = useState(process.env.NEXT_PUBLIC_MP_PUBLIC_KEY ?? '');
  const [mpAccessToken, setMpAccessToken] = useState('');
  const [gateway, setGateway] = useState<'mercadopago' | 'manual' | 'stripe'>('mercadopago');

  useEffect(() => {
    const load = async () => {
      const { data: svc } = await supabase.from('services').select('*').eq('business_id', bid).order('name');
      if (svc && svc.length > 0) setServices(svc as Service[]);

      const { data: settings } = await supabase.from('business_settings').select('*').eq('business_id', bid).single();
      if (settings) {
        const s = settings as BusinessSettings;
        if (s.working_hours) setHours(s.working_hours);
        setGateway(s.payment_gateway ?? 'mercadopago');
        setMpPublicKey(s.mp_public_key ?? '');
      }
    };
    load();
  }, [bid]);

  useEffect(() => {
    if (business) {
      setBizForm({
        name: business.name ?? '',
        phone: business.phone ?? '',
        address: business.address ?? '',
        description: business.description ?? '',
        instagram_url: business.instagram_url ?? '',
      });
    }
  }, [business]);

  const flash = () => { setSaved(true); setTimeout(() => setSaved(false), 3000); };

  const addService = async () => {
    if (!newService.name.trim()) return;
    const insert = { ...newService, business_id: bid, is_active: true, description: newService.description || null };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase.from('services') as any).insert(insert).select().single();
    if (data) setServices(prev => [...prev, data as Service]);
    else setServices(prev => [...prev, { ...insert, id: String(Date.now()), created_at: '' } as Service]);
    setNewService({ name: '', duration: 30, price: 0, description: '' });
    flash();
  };

  const deleteService = async (id: string) => {
    setServices(prev => prev.filter(s => s.id !== id));
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase.from('services') as any).update({ is_active: false }).eq('id', id);
  };

  const saveHours = async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase.from('business_settings') as any).upsert({ business_id: bid, working_hours: hours }, { onConflict: 'business_id' });
    flash();
  };

  const saveBusiness = async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase.from('businesses') as any).update(bizForm).eq('id', bid);
    flash();
  };

  const saveGateway = async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await (supabase.from('business_settings') as any).upsert({
      business_id: bid,
      payment_gateway: gateway,
      mp_public_key: mpPublicKey || null,
      mp_access_token: mpAccessToken || null,
    }, { onConflict: 'business_id' });
    flash();
  };

  const TABS: { key: Tab; label: string }[] = [
    { key: 'servicios', label: 'Servicios' },
    { key: 'horarios', label: 'Horarios' },
    { key: 'negocio', label: 'Mi Negocio' },
    { key: 'pasarela', label: 'Pasarela de Pago' },
  ];

  return (
    <div className={styles.container}>
      <div className={dashboardStyles.pageHeader}>
        <h1 className={dashboardStyles.pageTitle}>Configuración</h1>
      </div>

      <div className={styles.tabs}>
        {TABS.map(t => (
          <button key={t.key} className={`${styles.tab} ${activeTab === t.key ? styles.activeTab : ''}`} onClick={() => setActiveTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {saved && (
        <div className={styles.successMsg} style={{ marginBottom: '1rem' }}>
          <CheckCircle size={18} /> Guardado correctamente.
        </div>
      )}

      {activeTab === 'servicios' && (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Servicios</h2>
          <p className={styles.cardSubtitle}>Administrá los servicios que ofrecés a tus clientes.</p>

          <div className={styles.serviceList}>
            {services.map(s => (
              <div key={s.id} className={styles.serviceItem}>
                <div>
                  <div style={{ fontWeight: 600 }}>{s.name}</div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{s.duration} min · ${s.price.toLocaleString('es-AR')}</div>
                </div>
                <button onClick={() => deleteService(s.id)} className={styles.deleteBtn} title="Eliminar">
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
            {services.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No hay servicios. Agregá uno abajo.</p>}
          </div>

          <div className={styles.newServiceForm}>
            <h3 className={styles.subTitle}>Agregar servicio</h3>
            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>Nombre</label>
                <input placeholder="Ej. Consulta General" value={newService.name} onChange={e => setNewService(p => ({ ...p, name: e.target.value }))} />
              </div>
              <div className={styles.formGroup}>
                <label>Duración (min)</label>
                <input type="number" min={5} step={5} value={newService.duration} onChange={e => setNewService(p => ({ ...p, duration: Number(e.target.value) }))} />
              </div>
              <div className={styles.formGroup}>
                <label>Precio ($)</label>
                <input type="number" min={0} value={newService.price} onChange={e => setNewService(p => ({ ...p, price: Number(e.target.value) }))} />
              </div>
            </div>
            <div className={styles.formGroup}>
              <label>Descripción (opcional)</label>
              <input placeholder="Descripción breve..." value={newService.description} onChange={e => setNewService(p => ({ ...p, description: e.target.value }))} />
            </div>
            <button className="btn-primary" onClick={addService} disabled={!newService.name.trim()} style={{ marginTop: '0.5rem' }}>
              <Plus size={16} /> Agregar servicio
            </button>
          </div>
        </div>
      )}

      {activeTab === 'horarios' && (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Horarios de atención</h2>
          <p className={styles.cardSubtitle}>Configurá los días y horarios en que aceptás turnos.</p>

          <div className={styles.hoursGrid}>
            {[1, 2, 3, 4, 5, 6, 0].map(d => {
              const key = String(d);
              const h = hours[key] ?? { start: '09:00', end: '18:00', active: false };
              return (
                <div key={d} className={`${styles.dayRow} ${!h.active ? styles.dayRowDisabled : ''}`}>
                  <label className={styles.dayToggle}>
                    <input
                      type="checkbox"
                      checked={h.active}
                      onChange={e => setHours(prev => ({ ...prev, [key]: { ...h, active: e.target.checked } }))}
                      className={styles.checkbox}
                    />
                    <span className={styles.dayLabel}>{DAY_NAMES[d === 0 ? 6 : d - 1]}</span>
                  </label>
                  <div className={styles.timeRange}>
                    <input
                      type="time"
                      value={h.start}
                      disabled={!h.active}
                      onChange={e => setHours(prev => ({ ...prev, [key]: { ...h, start: e.target.value } }))}
                      className={styles.timeInput}
                    />
                    <span style={{ color: 'var(--text-muted)' }}>—</span>
                    <input
                      type="time"
                      value={h.end}
                      disabled={!h.active}
                      onChange={e => setHours(prev => ({ ...prev, [key]: { ...h, end: e.target.value } }))}
                      className={styles.timeInput}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <button className="btn-primary" onClick={saveHours} style={{ marginTop: '1.5rem' }}>
            <Save size={16} /> Guardar horarios
          </button>
        </div>
      )}

      {activeTab === 'negocio' && (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Datos del negocio</h2>
          <p className={styles.cardSubtitle}>Esta información aparece en tu página pública de reservas.</p>
          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label>Nombre del negocio</label>
              <input value={bizForm.name} onChange={e => setBizForm(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div className={styles.formGroup}>
              <label>Teléfono</label>
              <input value={bizForm.phone ?? ''} onChange={e => setBizForm(p => ({ ...p, phone: e.target.value }))} />
            </div>
          </div>
          <div className={styles.formGroup}>
            <label>Dirección</label>
            <input value={bizForm.address ?? ''} onChange={e => setBizForm(p => ({ ...p, address: e.target.value }))} />
          </div>
          <div className={styles.formGroup}>
            <label>Descripción</label>
            <textarea rows={3} value={bizForm.description ?? ''} onChange={e => setBizForm(p => ({ ...p, description: e.target.value }))} style={{ resize: 'vertical' }} />
          </div>
          <div className={styles.formGroup}>
            <label>Instagram</label>
            <input placeholder="https://instagram.com/..." value={bizForm.instagram_url ?? ''} onChange={e => setBizForm(p => ({ ...p, instagram_url: e.target.value }))} />
          </div>
          <button className="btn-primary" onClick={saveBusiness} style={{ marginTop: '0.5rem' }}>
            <Save size={16} /> Guardar datos
          </button>
        </div>
      )}

      {activeTab === 'pasarela' && (
        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Pasarela de pago</h2>
          <p className={styles.cardSubtitle}>Configurá cómo recibís los pagos de tus clientes.</p>

          <div className={styles.formGroup}>
            <label>Método de pago</label>
            <select value={gateway} onChange={e => setGateway(e.target.value as typeof gateway)}>
              <option value="mercadopago">MercadoPago</option>
              <option value="manual">Manual (efectivo/transferencia)</option>
              <option value="stripe">Stripe</option>
            </select>
          </div>

          {gateway === 'mercadopago' && (
            <>
              <div className={styles.formGroup}>
                <label>Public Key</label>
                <input
                  placeholder="TEST-... o APP_USR-..."
                  value={mpPublicKey}
                  onChange={e => setMpPublicKey(e.target.value)}
                  style={{ fontFamily: 'monospace' }}
                />
              </div>
              <div className={styles.formGroup}>
                <label>Access Token</label>
                <input
                  type="password"
                  placeholder="TEST-... o APP_USR-..."
                  value={mpAccessToken}
                  onChange={e => setMpAccessToken(e.target.value)}
                  style={{ fontFamily: 'monospace' }}
                />
              </div>
            </>
          )}

          {gateway === 'manual' && (
            <div className={styles.infoBox}>
              Los clientes podrán reservar sin pagar online. El pago se gestiona en el momento del turno.
            </div>
          )}

          <button className="btn-primary" onClick={saveGateway} style={{ marginTop: '0.5rem' }}>
            <Save size={16} /> Guardar configuración
          </button>
        </div>
      )}
    </div>
  );
}
