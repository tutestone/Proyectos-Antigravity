'use client';

import React, { useState, useEffect } from 'react';
import Calendar from '@/components/Calendar';
import { Calendar as CalendarIcon, Clock, User, Mail, Phone, CheckCircle } from 'lucide-react';
import styles from './reservar.module.css';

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

  const [isSuccess, setIsSuccess] = useState(false);

  // Validate form
  const isFormValid = () => {
    return (
      selectedService !== '' &&
      selectedDate !== null &&
      selectedTime !== '' &&
      clientData.name.trim() !== '' &&
      clientData.email.includes('@') &&
      /^[0-9]+$/.test(clientData.phone) // basic phone validation
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isFormValid()) return;
    
    // Simulate API call to save booking
    setTimeout(() => {
      setIsSuccess(true);
    }, 1000);
  };

  if (isSuccess) {
    const serviceDetails = services.find(s => s.id === selectedService);
    return (
      <div className={styles.container}>
        <div className={styles.successCard}>
          <CheckCircle className={styles.successIcon} size={64} />
          <h1 className={styles.title}>¡Turno Confirmado!</h1>
          <p className={styles.subtitle}>Tu reserva ha sido registrada exitosamente.</p>
          
          <div className={styles.summaryBox}>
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
            <div className={styles.summaryRow}>
              <span className={styles.summaryLabel}>A nombre de:</span>
              <span className={styles.summaryValue}>{clientData.name}</span>
            </div>
          </div>

          <button 
            className="btn-primary" 
            onClick={() => {
              setIsSuccess(false);
              setSelectedDate(null);
              setSelectedTime('');
              setClientData({ name: '', email: '', phone: '' });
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

      <main className={styles.main}>
        <form onSubmit={handleSubmit} className={styles.formContainer}>
          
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
              Confirmar Turno
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
