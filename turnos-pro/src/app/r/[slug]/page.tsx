'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { Clock, User, Mail, Phone, CheckCircle, ChevronRight, ArrowLeft, MapPin, ExternalLink } from 'lucide-react';
import { initMercadoPago, CardPayment } from '@mercadopago/sdk-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { supabase } from '@/lib/supabase';
import { TenantProvider, useTenant } from '@/contexts/TenantContext';
import Calendar from '@/components/Calendar';
import type { Service, Professional } from '@/lib/supabase';
import styles from './slug.module.css';

const FALLBACK_BID = '00000000-0000-0000-0000-000000000001';
const MP_PUBLIC_KEY = process.env.NEXT_PUBLIC_MP_PUBLIC_KEY || 'TEST-dummy-public-key';

const MOCK_SERVICES: Service[] = [
  { id: 's1', business_id: FALLBACK_BID, name: 'Consulta', duration: 30, price: 3000, description: 'Consulta inicial', is_active: true, created_at: '' },
  { id: 's2', business_id: FALLBACK_BID, name: 'Tratamiento', duration: 60, price: 6000, description: null, is_active: true, created_at: '' },
];

const MOCK_PROS: Professional[] = [
  { id: 'p1', business_id: FALLBACK_BID, name: 'Dra. Ana García', specialty: 'Medicina General', photo_url: null, bio: null, is_active: true, created_at: '' },
  { id: 'p2', business_id: FALLBACK_BID, name: 'Dr. Carlos López', specialty: 'Medicina Interna', photo_url: null, bio: null, is_active: true, created_at: '' },
];

const MOCK_SLOTS = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00'];

type Step = 'service' | 'professional' | 'datetime' | 'clientdata' | 'payment' | 'success';

function getInitials(name: string) {
  return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
}

function BookingFlow({ slug }: { slug: string }) {
  const { businessId, business, features, loading: tenantLoading } = useTenant();
  const bid = businessId || FALLBACK_BID;

  const [step, setStep] = useState<Step>('service');
  const [services, setServices] = useState<Service[]>(MOCK_SERVICES);
  const [pros, setPros] = useState<Professional[]>(MOCK_PROS);
  const [slots, setSlots] = useState<string[]>(MOCK_SLOTS);

  const [service, setService] = useState('');
  const [professional, setProfessional] = useState('');
  const [date, setDate] = useState<Date | null>(null);
  const [time, setTime] = useState('');
  const [client, setClient] = useState({ name: '', email: '', phone: '' });

  const [paymentError, setPaymentError] = useState('');
  const [confirmId] = useState(() => Math.floor(Math.random() * 900000) + 100000);

  const svcDetails = services.find(s => s.id === service);
  const proDetails = pros.find(p => p.id === professional);
  const hasMp = features.mercadopago;

  useEffect(() => { initMercadoPago(MP_PUBLIC_KEY, { locale: 'es-AR' }); }, []);

  useEffect(() => {
    if (!bid) return;
    supabase.from('services').select('*').eq('business_id', bid).eq('is_active', true)
      .then(({ data }) => { if (data && data.length > 0) setServices(data as Service[]); });
    supabase.from('professionals').select('*').eq('business_id', bid).eq('is_active', true)
      .then(({ data }) => { if (data && data.length > 0) setPros(data as Professional[]); });
  }, [bid]);

  useEffect(() => {
    if (!date || !professional || !bid) return;
    const dateStr = format(date, 'yyyy-MM-dd');
    supabase.from('appointments').select('time').eq('business_id', bid).eq('date', dateStr).eq('professional_id', professional).neq('status', 'cancelled')
      .then(({ data }) => {
        const taken = (data as { time: string }[] | null)?.map(a => a.time) ?? [];
        setSlots(MOCK_SLOTS.filter(s => !taken.includes(s)));
      });
  }, [date, professional, bid]);

  const handlePay = async (formData: { token: string; issuer_id: string; payment_method_id: string; transaction_amount: number; installments: number; payer: { email?: string } }): Promise<void> => {
    setPaymentError('');
    try {
      const res = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          description: `${svcDetails?.name} — ${date ? format(date, 'dd/MM/yyyy') : ''} ${time}`,
          payer: { ...formData.payer, email: formData.payer?.email || client.email },
        }),
      });
      const data = await res.json() as { status: string; status_detail: string; id?: number; error?: string };
      if (!res.ok) throw new Error(data.error || 'Error de pago');
      if (data.status === 'approved') {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase.from('appointments') as any).insert({
          business_id: bid,
          service_id: service || null,
          professional_id: professional || null,
          date: date ? format(date, 'yyyy-MM-dd') : '',
          time,
          client_name: client.name,
          client_email: client.email,
          client_phone: client.phone,
          status: 'confirmed',
          payment_id: String(data.id ?? ''),
          client_user_id: null,
          notes: null,
        });
        setStep('success');
      } else {
        throw new Error(`Pago rechazado: ${data.status_detail}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error desconocido';
      setPaymentError(msg);
      throw new Error(msg);
    }
  };

  const handleFreeBooking = async () => {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase.from('appointments') as any).insert({
        business_id: bid,
        service_id: service || null,
        professional_id: professional || null,
        date: date ? format(date, 'yyyy-MM-dd') : '',
        time,
        client_name: client.name,
        client_email: client.email,
        client_phone: client.phone,
        status: 'pending',
        payment_id: null,
        client_user_id: null,
        notes: null,
      });
      setStep('success');
    } catch {
      setStep('success');
    }
  };

  if (tenantLoading) {
    return (
      <div className={styles.loadingPage}>
        <div className={styles.spinner} />
        <p>Cargando...</p>
      </div>
    );
  }

  const bizName = business?.name ?? 'TurnosPro';
  const bizDesc = business?.description ?? 'Reservá tu turno online';

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.bizInfo}>
          <div className={styles.bizAvatar}>{getInitials(bizName)}</div>
          <div>
            <h1 className={styles.bizName}>{bizName}</h1>
            <p className={styles.bizDesc}>{bizDesc}</p>
            {business?.address && (
              <p className={styles.bizMeta}><MapPin size={13} /> {business.address}</p>
            )}
          </div>
        </div>
        {business?.instagram_url && (
          <a href={business.instagram_url} target="_blank" rel="noreferrer" className={styles.igLink}>
            <ExternalLink size={18} />
          </a>
        )}
      </header>

      {step === 'success' ? (
        <div className={styles.successCard}>
          <CheckCircle size={56} className={styles.successIcon} />
          <h2 className={styles.successTitle}>¡Reserva confirmada!</h2>
          <p className={styles.successSub}>Te esperamos pronto.</p>
          <div className={styles.summaryBox}>
            <Row label="N° de reserva" value={`#${confirmId}`} />
            <Row label="Servicio" value={svcDetails?.name ?? '—'} />
            <Row label="Profesional" value={proDetails?.name ?? '—'} />
            <Row label="Fecha" value={date ? format(date, "d 'de' MMMM yyyy", { locale: es }) : '—'} />
            <Row label="Hora" value={`${time} hs`} />
            <Row label="Cliente" value={client.name} />
          </div>
          <button className="btn-primary" onClick={() => { setStep('service'); setService(''); setProfessional(''); setDate(null); setTime(''); setClient({ name: '', email: '', phone: '' }); }}>
            Nueva reserva
          </button>
        </div>
      ) : (
        <div className={styles.flowCard}>
          <StepDots current={step} />

          {step === 'service' && (
            <div>
              <h2 className={styles.stepTitle}>Elegí el servicio</h2>
              <div className={styles.serviceList}>
                {services.map(s => (
                  <button key={s.id} type="button" className={`${styles.serviceBtn} ${service === s.id ? styles.serviceBtnSelected : ''}`} onClick={() => setService(s.id)}>
                    <div>
                      <div className={styles.svcName}>{s.name}</div>
                      <div className={styles.svcMeta}>{s.duration} min · ${s.price.toLocaleString('es-AR')}</div>
                    </div>
                    {service === s.id && <CheckCircle size={18} className={styles.checkIcon} />}
                  </button>
                ))}
              </div>
              <div className={styles.stepActions}>
                <button className="btn-primary" disabled={!service} onClick={() => setStep('professional')}>
                  Siguiente <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}

          {step === 'professional' && (
            <div>
              <h2 className={styles.stepTitle}>Elegí tu profesional</h2>
              <div className={styles.proGrid}>
                {pros.map(p => (
                  <button key={p.id} type="button" className={`${styles.proCard} ${professional === p.id ? styles.proCardSelected : ''}`} onClick={() => setProfessional(p.id)}>
                    <div className={styles.proAvatar}>{p.photo_url ? <img src={p.photo_url} alt={p.name} /> : getInitials(p.name)}</div>
                    <span className={styles.proName}>{p.name}</span>
                    <span className={styles.proSpec}>{p.specialty}</span>
                    {professional === p.id && <CheckCircle size={16} className={styles.checkIcon} />}
                  </button>
                ))}
              </div>
              <div className={styles.stepActions}>
                <button className="btn-outline" onClick={() => setStep('service')}><ArrowLeft size={16} /> Atrás</button>
                <button className="btn-primary" disabled={!professional} onClick={() => setStep('datetime')}>Siguiente <ChevronRight size={16} /></button>
              </div>
            </div>
          )}

          {step === 'datetime' && (
            <div>
              <h2 className={styles.stepTitle}>Elegí fecha y hora</h2>
              <div className={styles.dtGrid}>
                <Calendar selectedDate={date} onSelectDate={d => { setDate(d); setTime(''); }} />
                <div className={styles.slotsCol}>
                  {date ? (
                    <>
                      <p className={styles.slotsLabel}>Horarios disponibles</p>
                      <div className={styles.slotsGrid}>
                        {slots.length > 0 ? slots.map(s => (
                          <button key={s} type="button" className={`${styles.slotBtn} ${time === s ? styles.slotSelected : ''}`} onClick={() => setTime(s)}>
                            <Clock size={13} /> {s}
                          </button>
                        )) : (
                          <p className={styles.noSlots}>No hay horarios disponibles.</p>
                        )}
                      </div>
                    </>
                  ) : (
                    <p className={styles.noSlots}>Seleccioná un día.</p>
                  )}
                </div>
              </div>
              <div className={styles.stepActions}>
                <button className="btn-outline" onClick={() => setStep('professional')}><ArrowLeft size={16} /> Atrás</button>
                <button className="btn-primary" disabled={!date || !time} onClick={() => setStep('clientdata')}>Siguiente <ChevronRight size={16} /></button>
              </div>
            </div>
          )}

          {step === 'clientdata' && (
            <div>
              <h2 className={styles.stepTitle}>Tus datos</h2>
              <div className={styles.clientForm}>
                <div className={styles.inputWrap}>
                  <User size={16} className={styles.inputIcon} />
                  <input placeholder="Nombre completo" value={client.name} onChange={e => setClient(p => ({ ...p, name: e.target.value }))} />
                </div>
                <div className={styles.inputWrap}>
                  <Mail size={16} className={styles.inputIcon} />
                  <input type="email" placeholder="Email" value={client.email} onChange={e => setClient(p => ({ ...p, email: e.target.value }))} />
                </div>
                <div className={styles.inputWrap}>
                  <Phone size={16} className={styles.inputIcon} />
                  <input type="tel" placeholder="Teléfono" value={client.phone} onChange={e => setClient(p => ({ ...p, phone: e.target.value.replace(/\D/g, '') }))} />
                </div>
              </div>

              <div className={styles.summaryMini}>
                <Row label="Servicio" value={svcDetails?.name ?? '—'} />
                <Row label="Profesional" value={proDetails?.name ?? '—'} />
                <Row label="Fecha" value={date ? format(date, 'dd/MM/yyyy') : '—'} />
                <Row label="Hora" value={`${time} hs`} />
                {svcDetails && <Row label="Total" value={`$${svcDetails.price.toLocaleString('es-AR')}`} gold />}
              </div>

              <div className={styles.stepActions}>
                <button className="btn-outline" onClick={() => setStep('datetime')}><ArrowLeft size={16} /> Atrás</button>
                {hasMp ? (
                  <button className="btn-primary" disabled={!client.name.trim() || !client.email.includes('@') || client.phone.length < 6} onClick={() => setStep('payment')}>
                    Ir al pago <ChevronRight size={16} />
                  </button>
                ) : (
                  <button className="btn-primary" disabled={!client.name.trim() || !client.email.includes('@') || client.phone.length < 6} onClick={handleFreeBooking}>
                    Confirmar turno <CheckCircle size={16} />
                  </button>
                )}
              </div>
            </div>
          )}

          {step === 'payment' && (
            <div>
              <h2 className={styles.stepTitle}>Pago seguro</h2>
              <div className={styles.summaryMini} style={{ marginBottom: '1.5rem' }}>
                <Row label="Servicio" value={svcDetails?.name ?? '—'} />
                <Row label="Total" value={`$${svcDetails?.price.toLocaleString('es-AR') ?? 0}`} gold />
              </div>
              {paymentError && <div className={styles.errorBox}>{paymentError}</div>}
              <CardPayment
                initialization={{ amount: svcDetails?.price || 100, payer: { email: client.email } }}
                customization={{ visual: { style: { theme: 'dark' } }, paymentMethods: { maxInstallments: 1 } }}
                onSubmit={handlePay}
              />
              <div className={styles.stepActions} style={{ marginTop: '1rem' }}>
                <button className="btn-outline" onClick={() => setStep('clientdata')}><ArrowLeft size={16} /> Atrás</button>
              </div>
            </div>
          )}
        </div>
      )}

      <footer className={styles.footer}>
        Powered by <strong>TurnosPro</strong>
      </footer>
    </div>
  );
}

function Row({ label, value, gold }: { label: string; value: string; gold?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.5rem 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
      <span style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>{label}</span>
      <span style={{ fontWeight: 600, color: gold ? 'var(--gold-primary)' : 'var(--foreground)', fontSize: '0.9375rem' }}>{value}</span>
    </div>
  );
}

function StepDots({ current }: { current: Step }) {
  const ORDER: Step[] = ['service', 'professional', 'datetime', 'clientdata', 'payment'];
  const idx = ORDER.indexOf(current);
  return (
    <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginBottom: '1.75rem' }}>
      {ORDER.map((s, i) => (
        <div key={s} style={{ width: i === idx ? 20 : 8, height: 8, borderRadius: 4, background: i <= idx ? 'var(--gold-primary)' : 'var(--border-color)', transition: 'all 0.3s' }} />
      ))}
    </div>
  );
}

export default function SlugPage() {
  const params = useParams();
  const slug = typeof params.slug === 'string' ? params.slug : '';
  return (
    <TenantProvider slug={slug}>
      <BookingFlow slug={slug} />
    </TenantProvider>
  );
}
