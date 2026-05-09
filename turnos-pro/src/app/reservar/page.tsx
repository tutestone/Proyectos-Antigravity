'use client';

import { useState, useEffect } from 'react';
import Calendar from '@/components/Calendar';
import { Calendar as CalendarIcon, Clock, User, Mail, Phone, CheckCircle, CreditCard, ArrowLeft, ChevronRight } from 'lucide-react';
import { initMercadoPago, CardPayment } from '@mercadopago/sdk-react';
import { format } from 'date-fns';
import { supabase } from '@/lib/supabase';
import type { Service, Professional } from '@/lib/supabase';
import styles from './reservar.module.css';

const MP_PUBLIC_KEY = process.env.NEXT_PUBLIC_MP_PUBLIC_KEY || 'TEST-dummy-public-key';
const BUSINESS_ID = '00000000-0000-0000-0000-000000000001';

const mockServices: Service[] = [
  { id: '1', business_id: BUSINESS_ID, name: 'Consulta General', duration: 30, price: 3000, description: null, is_active: true, created_at: '' },
  { id: '2', business_id: BUSINESS_ID, name: 'Tratamiento Premium', duration: 60, price: 5000, description: null, is_active: true, created_at: '' },
  { id: '3', business_id: BUSINESS_ID, name: 'Sesión Express', duration: 15, price: 2000, description: null, is_active: true, created_at: '' },
];

const mockProfessionals: Professional[] = [
  { id: 'p1', business_id: BUSINESS_ID, name: 'Dra. Ana García', specialty: 'Medicina General', photo_url: null, bio: null, is_active: true, created_at: '' },
  { id: 'p2', business_id: BUSINESS_ID, name: 'Dr. Carlos López', specialty: 'Medicina Interna', photo_url: null, bio: null, is_active: true, created_at: '' },
  { id: 'p3', business_id: BUSINESS_ID, name: 'Lic. María Torres', specialty: 'Nutrición', photo_url: null, bio: null, is_active: true, created_at: '' },
];

const mockTimeSlots = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];

type FlowStep = 'service' | 'professional' | 'datetime' | 'clientdata' | 'summary' | 'payment' | 'success';

const STEPS: { key: FlowStep; label: string }[] = [
  { key: 'service', label: 'Servicio' },
  { key: 'professional', label: 'Profesional' },
  { key: 'datetime', label: 'Fecha y Hora' },
  { key: 'clientdata', label: 'Tus Datos' },
  { key: 'summary', label: 'Resumen' },
  { key: 'payment', label: 'Pago' },
];

const getInitials = (name: string) =>
  name
    .split(' ')
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase();

export default function ReservarPage() {
  const [step, setStep] = useState<FlowStep>('service');
  const [services, setServices] = useState<Service[]>(mockServices);
  const [professionals, setProfessionals] = useState<Professional[]>(mockProfessionals);
  const [timeSlots, setTimeSlots] = useState<string[]>(mockTimeSlots);

  const [selectedService, setSelectedService] = useState<string>('');
  const [selectedProfessional, setSelectedProfessional] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [clientData, setClientData] = useState({ name: '', email: '', phone: '' });

  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [confirmationId] = useState(() => Math.floor(Math.random() * 900000) + 100000);

  useEffect(() => {
    initMercadoPago(MP_PUBLIC_KEY, { locale: 'es-AR' });
  }, []);

  useEffect(() => {
    const loadServices = async () => {
      try {
        const { data, error } = await supabase
          .from('services')
          .select('*')
          .eq('business_id', BUSINESS_ID)
          .eq('is_active', true);
        if (!error && data && data.length > 0) setServices(data);
      } catch {}
    };
    loadServices();
  }, []);

  useEffect(() => {
    const loadProfessionals = async () => {
      try {
        const { data, error } = await supabase
          .from('professionals')
          .select('*')
          .eq('business_id', BUSINESS_ID)
          .eq('is_active', true);
        if (!error && data && data.length > 0) setProfessionals(data);
      } catch {}
    };
    loadProfessionals();
  }, []);

  useEffect(() => {
    if (!selectedDate || !selectedProfessional) return;
    const loadSlots = async () => {
      try {
        const dateStr = format(selectedDate, 'yyyy-MM-dd');
        const { data, error } = await supabase
          .from('appointments')
          .select('time')
          .eq('business_id', BUSINESS_ID)
          .eq('date', dateStr)
          .eq('professional_id', selectedProfessional)
          .neq('status', 'cancelled');
        if (!error && data) {
          const takenTimes = (data as { time: string }[]).map((a) => a.time);
          setTimeSlots(mockTimeSlots.filter((t) => !takenTimes.includes(t)));
        } else {
          setTimeSlots(mockTimeSlots);
        }
      } catch {
        setTimeSlots(mockTimeSlots);
      }
    };
    loadSlots();
  }, [selectedDate, selectedProfessional]);

  const serviceDetails = services.find((s) => s.id === selectedService);
  const professionalDetails = professionals.find((p) => p.id === selectedProfessional);

  const currentStepIndex = STEPS.findIndex((s) => s.key === step);

  const handlePaymentSubmit = async (formData: {
    token: string;
    issuer_id: string;
    payment_method_id: string;
    transaction_amount: number;
    installments: number;
    payer: { email?: string };
  }): Promise<void> => {
    setPaymentError(null);
    try {
      const response = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          description: `Turno: ${serviceDetails?.name} - ${selectedDate ? format(selectedDate, 'dd/MM/yyyy') : ''} ${selectedTime}`,
          payer: {
            ...formData.payer,
            email: formData.payer?.email || clientData.email,
          },
        }),
      });
      const data = await response.json() as { status: string; status_detail: string; id?: number; error?: string };
      if (!response.ok) throw new Error(data.error || 'Error procesando el pago');
      if (data.status === 'approved') {
        setPaymentId(data.id?.toString() || null);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase.from('appointments') as any).insert({
          business_id: BUSINESS_ID,
          service_id: selectedService || null,
          professional_id: selectedProfessional || null,
          date: selectedDate ? format(selectedDate, 'yyyy-MM-dd') : '',
          time: selectedTime,
          client_name: clientData.name,
          client_email: clientData.email,
          client_phone: clientData.phone,
          status: 'confirmed',
          payment_id: data.id?.toString() || null,
          client_user_id: null,
          notes: null,
        });
        setStep('success');
      } else {
        throw new Error(`El pago fue rechazado. Motivo: ${data.status_detail}`);
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Error desconocido';
      setPaymentError(msg);
      throw new Error(msg);
    }
  };

  if (step === 'success') {
    return (
      <div className={styles.container}>
        <div className={styles.successCard}>
          <CheckCircle className={styles.successIcon} size={64} />
          <h1 className={styles.successTitle}>¡Turno Confirmado!</h1>
          <p className={styles.successSubtitle}>Tu reserva ha sido registrada exitosamente.</p>
          <div className={styles.summaryBox}>
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>N° de Confirmación:</span>
              <span className={styles.summaryValue}>#{paymentId || confirmationId}</span>
            </div>
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>Servicio:</span>
              <span className={styles.summaryValue}>{serviceDetails?.name}</span>
            </div>
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>Profesional:</span>
              <span className={styles.summaryValue}>{professionalDetails?.name}</span>
            </div>
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>Fecha:</span>
              <span className={styles.summaryValue}>{selectedDate ? format(selectedDate, 'dd/MM/yyyy') : ''}</span>
            </div>
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>Hora:</span>
              <span className={styles.summaryValue}>{selectedTime} hs</span>
            </div>
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>Cliente:</span>
              <span className={styles.summaryValue}>{clientData.name}</span>
            </div>
          </div>
          <button
            className="btn-primary"
            onClick={() => {
              setStep('service');
              setSelectedService('');
              setSelectedProfessional('');
              setSelectedDate(null);
              setSelectedTime('');
              setClientData({ name: '', email: '', phone: '' });
              setPaymentId(null);
            }}
          >
            Hacer otra reserva
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.logo}>
          <CalendarIcon className={styles.logoIcon} size={32} />
          <h1>TurnosPro</h1>
        </div>
        <p className={styles.subtitle}>Reserva tu turno en línea</p>
      </header>

      <div className={styles.progressBar}>
        {STEPS.map((s, i) => (
          <div key={s.key} className={styles.progressStep}>
            <div
              className={`${styles.progressDot} ${
                i < currentStepIndex
                  ? styles.progressDotDone
                  : i === currentStepIndex
                  ? styles.progressDotActive
                  : styles.progressDotPending
              }`}
            >
              {i < currentStepIndex ? '✓' : i + 1}
            </div>
            <span
              className={`${styles.progressLabel} ${
                i === currentStepIndex ? styles.progressLabelActive : ''
              }`}
            >
              {s.label}
            </span>
            {i < STEPS.length - 1 && <div className={`${styles.progressLine} ${i < currentStepIndex ? styles.progressLineDone : ''}`} />}
          </div>
        ))}
      </div>

      <main className={styles.main}>
        {step === 'service' && (
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>1. Seleccioná el servicio</h2>
            <div className={styles.serviceList}>
              {services.map((service) => (
                <button
                  key={service.id}
                  type="button"
                  className={`${styles.serviceCard} ${selectedService === service.id ? styles.serviceCardSelected : ''}`}
                  onClick={() => setSelectedService(service.id)}
                >
                  <div className={styles.serviceInfo}>
                    <span className={styles.serviceName}>{service.name}</span>
                    <span className={styles.serviceMeta}>{service.duration} min · ${service.price.toLocaleString('es-AR')}</span>
                  </div>
                  {selectedService === service.id && <CheckCircle size={20} className={styles.serviceCheck} />}
                </button>
              ))}
            </div>
            <div className={styles.stepActions}>
              <button
                className="btn-primary"
                disabled={!selectedService}
                onClick={() => setStep('professional')}
              >
                Continuar <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}

        {step === 'professional' && (
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>2. Elegí tu profesional</h2>
            <div className={styles.professionalGrid}>
              {professionals.map((pro) => (
                <button
                  key={pro.id}
                  type="button"
                  className={`${styles.professionalCard} ${selectedProfessional === pro.id ? styles.professionalCardSelected : ''}`}
                  onClick={() => setSelectedProfessional(pro.id)}
                >
                  <div className={styles.proAvatar}>
                    {pro.photo_url ? (
                      <img src={pro.photo_url} alt={pro.name} className={styles.proPhoto} />
                    ) : (
                      <span className={styles.proInitials}>{getInitials(pro.name)}</span>
                    )}
                  </div>
                  <div className={styles.proInfo}>
                    <span className={styles.proName}>{pro.name}</span>
                    <span className={styles.proSpecialty}>{pro.specialty}</span>
                  </div>
                  {selectedProfessional === pro.id && (
                    <CheckCircle size={18} className={styles.proCheck} />
                  )}
                </button>
              ))}
            </div>
            <div className={styles.stepActions}>
              <button className="btn-outline" onClick={() => setStep('service')}>
                <ArrowLeft size={18} /> Atrás
              </button>
              <button
                className="btn-primary"
                disabled={!selectedProfessional}
                onClick={() => setStep('datetime')}
              >
                Continuar <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}

        {step === 'datetime' && (
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>3. Elegí fecha y hora</h2>
            <div className={styles.datetimeGrid}>
              <div className={styles.calendarWrapper}>
                <Calendar
                  selectedDate={selectedDate}
                  onSelectDate={(date) => {
                    setSelectedDate(date);
                    setSelectedTime('');
                  }}
                />
              </div>
              <div className={styles.timeWrapper}>
                {selectedDate ? (
                  <>
                    <p className={styles.timeTitle}>Horarios disponibles</p>
                    <div className={styles.timeGrid}>
                      {timeSlots.length > 0 ? (
                        timeSlots.map((time) => (
                          <button
                            key={time}
                            type="button"
                            onClick={() => setSelectedTime(time)}
                            className={`${styles.timeButton} ${selectedTime === time ? styles.timeSelected : ''}`}
                          >
                            <Clock size={14} />
                            {time}
                          </button>
                        ))
                      ) : (
                        <p className={styles.emptyTimeMsg}>No hay horarios disponibles para este día.</p>
                      )}
                    </div>
                  </>
                ) : (
                  <div className={styles.emptyTimeMsg}>
                    Seleccioná un día en el calendario para ver los horarios disponibles.
                  </div>
                )}
              </div>
            </div>
            <div className={styles.stepActions}>
              <button className="btn-outline" onClick={() => setStep('professional')}>
                <ArrowLeft size={18} /> Atrás
              </button>
              <button
                className="btn-primary"
                disabled={!selectedDate || !selectedTime}
                onClick={() => setStep('clientdata')}
              >
                Continuar <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}

        {step === 'clientdata' && (
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>4. Tus datos</h2>
            <div className={styles.clientFormGrid}>
              <div className={styles.inputWrapper}>
                <User className={styles.inputIcon} size={18} />
                <input
                  type="text"
                  placeholder="Nombre completo"
                  value={clientData.name}
                  onChange={(e) => setClientData({ ...clientData, name: e.target.value })}
                />
              </div>
              <div className={styles.inputWrapper}>
                <Mail className={styles.inputIcon} size={18} />
                <input
                  type="email"
                  placeholder="Correo electrónico"
                  value={clientData.email}
                  onChange={(e) => setClientData({ ...clientData, email: e.target.value })}
                />
              </div>
              <div className={styles.inputWrapper}>
                <Phone className={styles.inputIcon} size={18} />
                <input
                  type="tel"
                  placeholder="Teléfono (sólo números)"
                  value={clientData.phone}
                  onChange={(e) =>
                    setClientData({ ...clientData, phone: e.target.value.replace(/[^0-9]/g, '') })
                  }
                />
              </div>
            </div>
            <div className={styles.stepActions}>
              <button className="btn-outline" onClick={() => setStep('datetime')}>
                <ArrowLeft size={18} /> Atrás
              </button>
              <button
                className="btn-primary"
                disabled={
                  !clientData.name.trim() ||
                  !clientData.email.includes('@') ||
                  clientData.phone.length < 6
                }
                onClick={() => setStep('summary')}
              >
                Continuar <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}

        {step === 'summary' && (
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>5. Resumen de tu reserva</h2>
            <div className={styles.summaryCard}>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Servicio:</span>
                <span className={styles.summaryValue}>{serviceDetails?.name}</span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Profesional:</span>
                <span className={styles.summaryValue}>{professionalDetails?.name}</span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Fecha:</span>
                <span className={styles.summaryValue}>{selectedDate ? format(selectedDate, 'dd/MM/yyyy') : ''}</span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Hora:</span>
                <span className={styles.summaryValue}>{selectedTime} hs</span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Duración:</span>
                <span className={styles.summaryValue}>{serviceDetails?.duration} min</span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Cliente:</span>
                <span className={styles.summaryValue}>{clientData.name}</span>
              </div>
              <div className={styles.totalRow}>
                <span className={styles.totalLabel}>Total a pagar</span>
                <span className={styles.totalPrice}>${serviceDetails?.price.toLocaleString('es-AR')}</span>
              </div>
            </div>
            <div className={styles.stepActions}>
              <button className="btn-outline" onClick={() => setStep('clientdata')}>
                <ArrowLeft size={18} /> Atrás
              </button>
              <button className="btn-primary" onClick={() => setStep('payment')}>
                <CreditCard size={18} /> Continuar al Pago
              </button>
            </div>
          </div>
        )}

        {step === 'payment' && (
          <div className={styles.paymentContainer}>
            <div className={styles.summarySection}>
              <button onClick={() => setStep('summary')} className={styles.backButton}>
                <ArrowLeft size={20} /> Volver al resumen
              </button>
              <h2 className={styles.sectionTitle}>Resumen</h2>
              <div className={styles.summaryCard}>
                <div className={styles.summaryRow}>
                  <span className={styles.summaryLabel}>Profesional:</span>
                  <span className={styles.summaryValue}>{professionalDetails?.name}</span>
                </div>
                <div className={styles.summaryRow}>
                  <span className={styles.summaryLabel}>Servicio:</span>
                  <span className={styles.summaryValue}>{serviceDetails?.name}</span>
                </div>
                <div className={styles.summaryRow}>
                  <span className={styles.summaryLabel}>Fecha:</span>
                  <span className={styles.summaryValue}>{selectedDate ? format(selectedDate, 'dd/MM/yyyy') : ''}</span>
                </div>
                <div className={styles.summaryRow}>
                  <span className={styles.summaryLabel}>Hora:</span>
                  <span className={styles.summaryValue}>{selectedTime} hs</span>
                </div>
                <div className={styles.summaryRow}>
                  <span className={styles.summaryLabel}>Cliente:</span>
                  <span className={styles.summaryValue}>{clientData.name}</span>
                </div>
                <div className={styles.totalRow}>
                  <span className={styles.totalLabel}>Total</span>
                  <span className={styles.totalPrice}>${serviceDetails?.price.toLocaleString('es-AR')}</span>
                </div>
              </div>
            </div>
            <div className={styles.checkoutSection}>
              <div className={styles.mpHeader}>
                <h2 className={styles.sectionTitle}>Pago Seguro</h2>
                <img
                  src="https://logospng.org/download/mercado-pago/logo-mercado-pago-icono-1024.png"
                  alt="Mercado Pago"
                  className={styles.mpLogo}
                />
              </div>
              {paymentError && <div className={styles.errorMessage}>{paymentError}</div>}
              <div className={styles.brickContainer}>
                <CardPayment
                  initialization={{
                    amount: serviceDetails?.price || 100,
                    payer: { email: clientData.email },
                  }}
                  customization={{
                    visual: { style: { theme: 'dark' } },
                    paymentMethods: { maxInstallments: 1 },
                  }}
                  onSubmit={handlePaymentSubmit}
                />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
