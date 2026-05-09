'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Calendar as CalendarIcon } from 'lucide-react';
import { getSupabaseBrowser } from '@/lib/supabase-browser';
import styles from '../auth.module.css';

export default function RecuperarPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleReset = async (e: React.FormEvent<HTMLFormElement>) => {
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

      const supabase = getSupabaseBrowser();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/api/auth/callback?type=recovery`,
      });

      if (resetError) throw resetError;
      
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Error al enviar el correo');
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
          <h1 className={styles.title}>Correo Enviado</h1>
          <p className={styles.subtitle} style={{ marginTop: '1rem', marginBottom: '2rem' }}>
            Si el correo electrónico está registrado, recibirás instrucciones para restablecer tu contraseña.
          </p>
          <Link href="/login" className="btn-primary" style={{ width: '100%', display: 'block' }}>
            Volver al inicio de sesión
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
          <h1 className={styles.title}>Recuperar Contraseña</h1>
          <p className={styles.subtitle}>Ingresa tu correo para recibir un enlace de recuperación</p>
        </div>

        <form className={styles.form} onSubmit={handleReset}>
          {error && <div style={{ color: 'var(--error)', fontSize: '0.875rem', textAlign: 'center' }}>{error}</div>}
          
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

          <button 
            type="submit" 
            className={`btn-primary ${styles.submitBtn}`}
            disabled={loading}
          >
            {loading ? 'Enviando...' : 'Enviar Enlace'}
          </button>
        </form>

        <div className={styles.footer}>
          <Link href="/login" className={styles.link} style={{ marginLeft: 0 }}>Volver a Iniciar Sesión</Link>
        </div>
      </div>
    </div>
  );
}
