'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Shield, LogOut, LayoutDashboard } from 'lucide-react';
import styles from './superadmin.module.css';

export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { isSuperAdmin, isLoading, signOut } = useAuth();

  useEffect(() => {
    if (!isLoading && !isSuperAdmin) {
      router.replace('/dashboard');
    }
  }, [isSuperAdmin, isLoading, router]);

  if (isLoading) {
    return <div className={styles.loading}>Verificando acceso...</div>;
  }

  if (!isSuperAdmin) {
    return null;
  }

  async function handleSignOut() {
    await signOut();
    router.push('/login');
  }

  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <Shield size={24} className={styles.headerIcon} />
          <span className={styles.headerTitle}>Super Admin — TurnosPro</span>
        </div>
        <nav className={styles.nav}>
          <Link
            href="/superadmin"
            className={`${styles.navLink} ${pathname === '/superadmin' ? styles.navLinkActive : ''}`}
          >
            <LayoutDashboard size={16} />
            Dashboard
          </Link>
        </nav>
        <button onClick={handleSignOut} className={styles.signOutBtn}>
          <LogOut size={16} />
          Cerrar sesión
        </button>
      </header>
      <main className={styles.main}>{children}</main>
    </div>
  );
}
