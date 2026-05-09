'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Calendar as CalendarIcon } from 'lucide-react';
import { getSupabaseBrowser } from '@/lib/supabase-browser';
import styles from '../auth.module.css';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (searchParams.get('error') === 'auth_callback_failed') {
      setError('El link expiró o es inválido. Solicitá uno nuevo.');
    }
  }, [searchParams]);

  const isDevMode = !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder');

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    if (isDevMode) {
      router.push('/dashboard');
      return;
    }

    try {
      const supabase = getSupabaseBrowser();
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password });

      if (authError) {
        setError(authError.message || 'Credenciales incorrectas');
        return;
      }

      router.push('/dashboard');
    } catch {
      setError('Error inesperado al iniciar sesión');
    } finally {
      setLoading(false);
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
          {isDevMode && (
            <div style={{ background: '#1a2a1a', border: '1px solid #52c41a', borderRadius: '8px', padding: '10px 14px', fontSize: '0.8rem', color: '#52c41a', textAlign: 'center' }}>
              Modo desarrollo — cualquier credencial ingresa al dashboard
            </div>
          )}
          {error && (
            <div style={{ color: 'var(--error)', fontSize: '0.875rem', textAlign: 'center' }}>
              {error}
            </div>
          )}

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
          <Link href="/registro-negocio" className={styles.link}>Registrar negocio</Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
