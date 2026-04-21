'use client';

import React, { useState, useEffect } from 'react';
import Calendar from '@/components/Calendar';
import { Calendar as CalendarIcon, Clock, User, Mail, Phone, CheckCircle, CreditCard, ArrowLeft } from 'lucide-react';
import { initMercadoPago, CardPayment } from '@mercadopago/sdk-react';
import styles from './reservar.module.css';

// Inicializar MercadoPago con la Public Key
// En desarrollo, usamos una dummy key si no existe
const MP_PUBLIC_KEY = process.env.NEXT_PUBLIC_MP_PUBLIC_KEY || 'TEST-dummy-public-key';

// Mock data (fallback if Supabase isn't connected)
const mockServices = [
  { id: '1', name: 'Consulta General', duration: 30, price: 3000 },
  { id: '2', name: 'Tratamiento Premium', duration: 60, price: 5000 },
  { id: '3', name: 'Sesión Express', duration: 15, price: 2000 },
];

const mockTimeSlots = [
  '09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'
];

export default function ReservarPage() {
  const [services, setServices] = useState(mockServices);
  const [selectedService, setSelectedService] = useState<string>('');
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string>('');
  
  const [clientData, setClientData] = useState({
    name: '',
    email: '',
    phone: ''
  });

  const [step, setStep] = useState<'form' | 'payment' | 'success'>('form');
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [paymentId, setPaymentId] = useState<string | null>(null);

  // Inicializar MercadoPago
  useEffect(() => {
    initMercadoPago(MP_PUBLIC_KEY, { locale: 'es-AR' });
  }, []);

  const serviceDetails = services.find(s => s.id === selectedService);

  // Validate form
  const isFormValid = () => {
    return (
      selectedService !== '' &&
      selectedDate !== null &&
      selectedTime !== '' &&
      clientData.name.trim() !== '' &&
      clientData.email.includes('@') &&
      /^[0-9]+$/.test(clientData.phone)
    );
  };

  const handleContinueToPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid()) return;
    setStep('payment');
  };

  const handlePaymentSubmit = async (formData: any) => {
    setPaymentError(null);
    try {
      const response = await fetch('/api/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...formData,
          description: `Turno: ${serviceDetails?.name} - ${selectedDate?.toLocaleDateString('es-AR')} ${selectedTime}`,
          payer: {
            ...formData.payer,
            email: formData.payer?.email || clientData.email,
          }
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error procesando el pago');
      }

      if (data.status === 'approved') {
        setPaymentId(data.id.toString());
        setStep('success');
      } else {
        throw new Error(`El pago fue rechazado. Motivo: ${data.status_detail}`);
      }
    } catch (error: any) {
      setPaymentError(error.message);
      // Fallback manual error promise rejection to tell MP brick that it failed
      return Promise.reject(new Error(error.message));
    }
  };

  if (step === 'success') {
    return (
      <div className={styles.container}>
        <div className={styles.successCard}>
          <CheckCircle className={styles.successIcon} size={64} />
          <h1 className={styles.title}>¡Turno Confirmado!</h1>
          <p className={styles.subtitle}>Tu reserva ha sido registrada y pagada exitosamente.</p>
          
          <div className={styles.summaryBox}>
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>ID de Confirmación:</span>
              <span className={styles.summaryValue}>#{paymentId || Math.floor(Math.random() * 100000)}</span>
            </div>
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>Servicio:</span>
              <span className={styles.summaryValue}>{serviceDetails?.name}</span>
            </div>
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>Fecha:</span>
              <span className={styles.summaryValue}>
                {selectedDate?.toLocaleDateString('es-AR')}
              </span>
            </div>
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>Hora:</span>
              <span className={styles.summaryValue}>{selectedTime} hs</span>
            </div>
          </div>

          <button 
            className="btn-primary" 
            onClick={() => {
              setStep('form');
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

  if (step === 'payment') {
    return (
      <div className={styles.container}>
        <button onClick={() => setStep('form')} className={styles.backButton}>
          <ArrowLeft size={20} /> Volver a editar los datos
        </button>

        <div className={styles.paymentContainer}>
          {/* Resumen */}
          <div className={styles.summarySection}>
            <h2 className={styles.sectionTitle}>Resumen de la Reserva</h2>
            <div className={styles.summaryCard}>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Profesional:</span>
                <span className={styles.summaryValue}>Dr. Turnos</span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Servicio:</span>
                <span className={styles.summaryValue}>{serviceDetails?.name}</span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Fecha:</span>
                <span className={styles.summaryValue}>{selectedDate?.toLocaleDateString('es-AR')}</span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>Hora:</span>
                <span className={styles.summaryValue}>{selectedTime} hs</span>
              </div>
              <div className={styles.summaryRow}>
                <span className={styles.summaryLabel}>A nombre de:</span>
                <span className={styles.summaryValue}>{clientData.name}</span>
              </div>
              
              <div className={styles.totalRow}>
                <span>Total a pagar</span>
                <span className={styles.totalPrice}>${serviceDetails?.price}</span>
              </div>
            </div>
          </div>

          {/* Checkout MercadoPago */}
          <div className={styles.checkoutSection}>
            <div className={styles.mpHeader}>
              <h2 className={styles.sectionTitle}>Pago Seguro</h2>
              <img src="https://logospng.org/download/mercado-pago/logo-mercado-pago-icono-1024.png" alt="Mercado Pago" className={styles.mpLogo} />
            </div>
            
            {paymentError && (
              <div className={styles.errorMessage}>
                {paymentError}
              </div>
            )}

            <div className={styles.brickContainer}>
              <CardPayment
                initialization={{
                  amount: serviceDetails?.price || 100,
                  payer: {
                    email: clientData.email,
                  },
                }}
                customization={{
                  visual: {
                    style: {
                      theme: 'dark',
                    }
                  },
                  paymentMethods: {
                    maxInstallments: 1,
                  }
                }}
                onSubmit={handlePaymentSubmit}
              />
            </div>
          </div>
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

      <main className={styles.main}>
        <form onSubmit={handleContinueToPayment} className={styles.formContainer}>
          
          {/* Step 1: Service Selection */}
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>1. Seleccioná el servicio</h2>
            <div className={styles.inputGroup}>
              <select 
                value={selectedService}
                onChange={(e) => setSelectedService(e.target.value)}
                required
              >
                <option value="" disabled>Elegí un servicio...</option>
                {services.map(service => (
                  <option key={service.id} value={service.id}>
                    {service.name} ({service.duration} min) - ${service.price}
                  </option>
                ))}
              </select>
            </div>
          </section>

          {/* Step 2: Date and Time Selection */}
          <section className={`${styles.section} ${!selectedService ? styles.disabledSection : ''}`}>
            <h2 className={styles.sectionTitle}>2. Elegí fecha y hora</h2>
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
                  <div className={styles.timeGrid}>
                    {mockTimeSlots.map(time => (
                      <button
                        key={time}
                        type="button"
                        onClick={() => setSelectedTime(time)}
                        className={`
                          ${styles.timeButton} 
                          ${selectedTime === time ? styles.timeSelected : ''}
                        `}
                      >
                        <Clock size={16} />
                        {time}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className={styles.emptyTimeMsg}>
                    Seleccioná un día en el calendario para ver los horarios disponibles.
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Step 3: Client Info */}
          <section className={`${styles.section} ${!selectedTime ? styles.disabledSection : ''}`}>
            <h2 className={styles.sectionTitle}>3. Tus datos</h2>
            <div className={styles.clientFormGrid}>
              <div className={styles.inputWrapper}>
                <User className={styles.inputIcon} size={18} />
                <input
                  type="text"
                  placeholder="Nombre completo"
                  value={clientData.name}
                  onChange={(e) => setClientData({...clientData, name: e.target.value})}
                  required
                />
              </div>
              <div className={styles.inputWrapper}>
                <Mail className={styles.inputIcon} size={18} />
                <input
                  type="email"
                  placeholder="Correo electrónico"
                  value={clientData.email}
                  onChange={(e) => setClientData({...clientData, email: e.target.value})}
                  required
                />
              </div>
              <div className={styles.inputWrapper}>
                <Phone className={styles.inputIcon} size={18} />
                <input
                  type="tel"
                  placeholder="Teléfono (sólo números)"
                  value={clientData.phone}
                  onChange={(e) => setClientData({...clientData, phone: e.target.value.replace(/[^0-9]/g, '')})}
                  required
                />
              </div>
            </div>
          </section>

          <div className={styles.submitWrapper}>
            <button 
              type="submit" 
              className={`btn-primary ${styles.submitBtn}`}
              disabled={!isFormValid()}
            >
              Continuar al Pago <CreditCard size={20} />
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
