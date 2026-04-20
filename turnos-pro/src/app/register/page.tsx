'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Calendar as CalendarIcon } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import styles from '../auth.module.css';

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
        setTimeout(() => {
          setSuccess(true);
          setLoading(false);
        }, 1000);
        return;
      }

      const { error: signUpError, data } = await supabase.auth.signUp({
        email,
        password,
      });

      if (signUpError) throw signUpError;
      
      // Additional logic to insert businessName into business_settings
      // using the user's ID could go here.

      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Error al registrarse');
    } finally {
      if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
        setLoading(false);
      }
    }
  };

  if (success) {
    return (
      <div className={styles.container}>
        <div className={styles.card} style={{ textAlign: 'center' }}>
          <div className={styles.logo}>
            <CalendarIcon size={40} />
          </div>
          <h1 className={styles.title}>¡Registro Exitoso!</h1>
          <p className={styles.subtitle} style={{ marginTop: '1rem', marginBottom: '2rem' }}>
            Tu cuenta ha sido creada. Por favor, revisa tu correo electrónico para verificar tu cuenta y luego inicia sesión.
          </p>
          <Link href="/login" className="btn-primary" style={{ width: '100%', display: 'block' }}>
            Ir al inicio de sesión
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.logo}>
            <CalendarIcon size={40} />
          </div>
          <h1 className={styles.title}>Crear Cuenta</h1>
          <p className={styles.subtitle}>Comienza a gestionar tus turnos con TurnosPro</p>
        </div>

        <form className={styles.form} onSubmit={handleRegister}>
          {error && <div style={{ color: 'var(--error)', fontSize: '0.875rem', textAlign: 'center' }}>{error}</div>}
          
          <div className={styles.inputGroup}>
            <label htmlFor="businessName">Nombre del Negocio</label>
            <input
              id="businessName"
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Mi Negocio"
              required
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="email">Correo Electrónico</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@email.com"
              required
            />
          </div>

          <div className={styles.inputGroup}>
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              required
              minLength={6}
            />
          </div>

          <button 
            type="submit" 
            className={`btn-primary ${styles.submitBtn}`}
            disabled={loading}
          >
            {loading ? 'Creando...' : 'Registrarse'}
          </button>
        </form>

        <div className={styles.footer}>
          ¿Ya tienes cuenta?
          <Link href="/login" className={styles.link}>Inicia sesión</Link>
        </div>
      </div>
    </div>
  );
}
