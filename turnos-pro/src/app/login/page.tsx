'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Calendar as CalendarIcon } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import styles from '../auth.module.css';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      // Simulate login for local testing if Supabase is not configured yet
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
        setTimeout(() => {
          if (email === 'admin@turnospro.com' && password === 'admin') {
            router.push('/dashboard');
          } else {
            setError('Credenciales incorrectas (tip: admin@turnospro.com / admin)');
            setLoading(false);
          }
        }, 1000);
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Error al iniciar sesión');
    } finally {
      if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
        setLoading(false);
      }
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.header}>
          <div className={styles.logo}>
            <CalendarIcon size={40} />
          </div>
          <h1 className={styles.title}>Iniciar Sesión</h1>
          <p className={styles.subtitle}>Accede al panel de administración de TurnosPro</p>
        </div>

        <form className={styles.form} onSubmit={handleLogin}>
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

          <div className={styles.inputGroup}>
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <Link href="/recuperar-password" className={styles.forgotPassword}>
            ¿Olvidaste tu contraseña?
          </Link>

          <button 
            type="submit" 
            className={`btn-primary ${styles.submitBtn}`}
            disabled={loading}
          >
            {loading ? 'Iniciando...' : 'Ingresar'}
          </button>
        </form>

        <div className={styles.footer}>
          ¿No tienes cuenta?
          <Link href="/register" className={styles.link}>Regístrate aquí</Link>
        </div>
      </div>
    </div>
  );
}
