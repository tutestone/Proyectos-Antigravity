'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, User, Mail, Phone, Lock, MapPin, Check, ChevronRight, ChevronLeft, Star, Zap, Shield } from 'lucide-react';
import styles from './registro.module.css';

type Plan = {
  id: string;
  name: string;
  price: number;
  description: string;
  features: string[];
  icon: React.ReactNode;
  recommended?: boolean;
};

const PLANS: Plan[] = [
  {
    id: 'Básico',
    name: 'Básico',
    price: 15000,
    description: 'Para empezar tu negocio',
    icon: <Zap size={24} />,
    features: ['1 profesional', 'Agenda completa', 'Reservas online', 'Panel de clientes'],
  },
  {
    id: 'Pro',
    name: 'Pro',
    price: 25000,
    description: 'Para negocios en crecimiento',
    icon: <Star size={24} />,
    recommended: true,
    features: ['Hasta 5 profesionales', 'Cobro con MercadoPago', 'Recordatorios WhatsApp', 'Reportes de pagos'],
  },
  {
    id: 'Premium',
    name: 'Premium',
    price: 45000,
    description: 'Escala sin límites',
    icon: <Shield size={24} />,
    features: ['Profesionales ilimitados', 'Multi-sucursal', 'Reportes avanzados', 'Soporte prioritario'],
  },
];

type Step1Data = {
  businessName: string;
  niche: string;
  phone: string;
  address: string;
};

type Step2Data = {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  selectedPlan: string;
};

export default function RegistroNegocioPage() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [registeredEmail, setRegisteredEmail] = useState('');

  const [step1, setStep1] = useState<Step1Data>({
    businessName: '',
    niche: '',
    phone: '',
    address: '',
  });

  const [step2, setStep2] = useState<Step2Data>({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    selectedPlan: 'Pro',
  });

  const step1Valid =
    step1.businessName.trim().length >= 2 &&
    step1.niche.trim().length >= 1;

  const step2Valid =
    step2.fullName.trim().length >= 2 &&
    step2.email.includes('@') &&
    step2.password.length >= 8 &&
    step2.password === step2.confirmPassword;

  const handleSubmit = async () => {
    if (!step2Valid) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/auth/register-business', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: step1.businessName,
          niche: step1.niche,
          phone: step1.phone,
          address: step1.address,
          fullName: step2.fullName,
          email: step2.email,
          password: step2.password,
          planName: step2.selectedPlan,
        }),
      });
      const data = await res.json() as { error?: string; businessSlug?: string };
      if (!res.ok) throw new Error(data.error ?? 'Error al registrar');
      const isDevMode = !process.env.NEXT_PUBLIC_SUPABASE_URL ||
        process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');
      if (isDevMode) {
        router.push('/dashboard');
      } else {
        setRegisteredEmail(step2.email);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error inesperado');
    } finally {
      setLoading(false);
    }
  };

  if (registeredEmail) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={styles.card} style={{ textAlign: 'center', padding: '3rem 2rem' }}>
            <div style={{ fontSize: '4rem', marginBottom: '1rem' }}>📧</div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.75rem' }}>
              ¡Revisá tu email!
            </h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
              Te enviamos un link de confirmación a:
            </p>
            <p style={{ color: 'var(--gold-primary)', fontWeight: 600, marginBottom: '1.5rem', fontSize: '1.1rem' }}>
              {registeredEmail}
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '2rem' }}>
              Hacé clic en el link del email para activar tu cuenta y acceder al panel.
            </p>
            <button className="btn-outline" onClick={() => router.push('/login')} style={{ width: '100%' }}>
              Ir al login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.header}>
          <h1 className={styles.logo}>TurnosPro</h1>
          <p className={styles.tagline}>Creá tu negocio de turnos en minutos</p>
        </div>

        <div className={styles.steps}>
          {[1, 2].map(n => (
            <div key={n} className={`${styles.stepIndicator} ${step === n ? styles.stepActive : step > n ? styles.stepDone : ''}`}>
              <div className={styles.stepDot}>
                {step > n ? <Check size={14} /> : n}
              </div>
              <span>{n === 1 ? 'Tu negocio' : 'Tu cuenta'}</span>
            </div>
          ))}
          <div className={styles.stepLine} />
        </div>

        {step === 1 && (
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Datos de tu negocio</h2>

            <div className={styles.formGroup}>
              <label>
                <Building2 size={15} />
                Nombre del negocio *
              </label>
              <input
                placeholder="Ej. Centro Estético Bella"
                value={step1.businessName}
                onChange={e => setStep1(p => ({ ...p, businessName: e.target.value }))}
              />
            </div>

            <div className={styles.formGroup}>
              <label>Rubro *</label>
              <select value={step1.niche} onChange={e => setStep1(p => ({ ...p, niche: e.target.value }))}>
                <option value="">Seleccioná tu rubro...</option>
                <option value="salud">Salud y medicina</option>
                <option value="belleza">Belleza y estética</option>
                <option value="fitness">Fitness y deporte</option>
                <option value="educacion">Educación y tutorías</option>
                <option value="legal">Legal y consultoría</option>
                <option value="otro">Otro</option>
              </select>
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>
                  <Phone size={15} />
                  Teléfono
                </label>
                <input
                  type="tel"
                  placeholder="+54 11 ..."
                  value={step1.phone}
                  onChange={e => setStep1(p => ({ ...p, phone: e.target.value }))}
                />
              </div>
              <div className={styles.formGroup}>
                <label>
                  <MapPin size={15} />
                  Dirección
                </label>
                <input
                  placeholder="Av. Corrientes 123"
                  value={step1.address}
                  onChange={e => setStep1(p => ({ ...p, address: e.target.value }))}
                />
              </div>
            </div>

            <div className={styles.actions}>
              <button className="btn-outline" onClick={() => router.push('/login')}>
                Ya tengo cuenta
              </button>
              <button className="btn-primary" disabled={!step1Valid} onClick={() => setStep(2)}>
                Continuar <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Creá tu cuenta y elegí tu plan</h2>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>
                  <User size={15} />
                  Nombre completo *
                </label>
                <input
                  placeholder="Juan García"
                  value={step2.fullName}
                  onChange={e => setStep2(p => ({ ...p, fullName: e.target.value }))}
                />
              </div>
              <div className={styles.formGroup}>
                <label>
                  <Mail size={15} />
                  Email *
                </label>
                <input
                  type="email"
                  placeholder="juan@email.com"
                  value={step2.email}
                  onChange={e => setStep2(p => ({ ...p, email: e.target.value }))}
                />
              </div>
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>
                  <Lock size={15} />
                  Contraseña * (mín. 8 caracteres)
                </label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={step2.password}
                  onChange={e => setStep2(p => ({ ...p, password: e.target.value }))}
                />
              </div>
              <div className={styles.formGroup}>
                <label>Confirmar contraseña *</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={step2.confirmPassword}
                  onChange={e => setStep2(p => ({ ...p, confirmPassword: e.target.value }))}
                  className={step2.confirmPassword && step2.password !== step2.confirmPassword ? styles.inputError : ''}
                />
              </div>
            </div>

            {step2.confirmPassword && step2.password !== step2.confirmPassword && (
              <p className={styles.errorText}>Las contraseñas no coinciden.</p>
            )}

            <div className={styles.plansSection}>
              <h3 className={styles.plansTitle}>Elegí tu plan</h3>
              <div className={styles.plansGrid}>
                {PLANS.map(plan => (
                  <button
                    key={plan.id}
                    type="button"
                    className={`${styles.planCard} ${step2.selectedPlan === plan.id ? styles.planSelected : ''} ${plan.recommended ? styles.planRecommended : ''}`}
                    onClick={() => setStep2(p => ({ ...p, selectedPlan: plan.id }))}
                  >
                    {plan.recommended && <span className={styles.planBadge}>Recomendado</span>}
                    <div className={styles.planIcon}>{plan.icon}</div>
                    <div className={styles.planName}>{plan.name}</div>
                    <div className={styles.planPrice}>
                      {plan.price === 0 ? (
                        <span className={styles.planFree}>Gratis</span>
                      ) : (
                        <>
                          <span className={styles.planCurrency}>$</span>
                          <span className={styles.planAmount}>{plan.price.toLocaleString('es-AR')}</span>
                          <span className={styles.planPeriod}>/mes</span>
                        </>
                      )}
                    </div>
                    <ul className={styles.planFeatures}>
                      {plan.features.map(f => (
                        <li key={f}><Check size={12} /> {f}</li>
                      ))}
                    </ul>
                    {step2.selectedPlan === plan.id && (
                      <div className={styles.planCheckmark}><Check size={16} /></div>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {error && <div className={styles.errorBox}>{error}</div>}

            <div className={styles.actions}>
              <button className="btn-outline" onClick={() => setStep(1)}>
                <ChevronLeft size={18} /> Atrás
              </button>
              <button className="btn-primary" disabled={!step2Valid || loading} onClick={handleSubmit}>
                {loading ? 'Creando cuenta...' : 'Crear negocio'}
              </button>
            </div>

            <p className={styles.terms}>
              Al registrarte aceptás nuestros{' '}
              <a href="#" style={{ color: 'var(--gold-primary)' }}>Términos de servicio</a>
              {' '}y{' '}
              <a href="#" style={{ color: 'var(--gold-primary)' }}>Política de privacidad</a>.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
