'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { CalendarIcon, LogOut, Settings, Users, LayoutDashboard, CreditCard, CalendarDays, Bell } from 'lucide-react';
import styles from './dashboard.module.css';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
        setLoading(false);
        return;
      }

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push('/login');
      } else {
        setLoading(false);
      }
    };
    
    checkAuth();
  }, [router]);

  const handleLogout = async () => {
    if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
      await supabase.auth.signOut();
    }
    router.push('/login');
  };

  if (loading) {
    return <div className={styles.loadingContainer}>Cargando panel...</div>;
  }

  return (
    <div className={styles.layoutContainer}>
      <aside className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <CalendarIcon className={styles.sidebarIcon} size={28} />
          <h2>TurnosPro</h2>
        </div>
        
        <nav className={styles.nav}>
          <Link href="/dashboard" className={`${styles.navItem} ${pathname === '/dashboard' ? styles.active : ''}`}>
            <LayoutDashboard size={20} />
            <span>Dashboard</span>
          </Link>
          <Link href="/dashboard/agenda" className={`${styles.navItem} ${pathname?.includes('/agenda') ? styles.active : ''}`}>
            <CalendarDays size={20} />
            <span>Agenda</span>
          </Link>
          <Link href="/dashboard/clientes" className={`${styles.navItem} ${pathname?.includes('/clientes') ? styles.active : ''}`}>
            <Users size={20} />
            <span>Clientes</span>
          </Link>
          <Link href="/dashboard/pagos" className={`${styles.navItem} ${pathname?.includes('/pagos') ? styles.active : ''}`}>
            <CreditCard size={20} />
            <span>Pagos</span>
          </Link>
          <Link href="/dashboard/notificaciones" className={`${styles.navItem} ${pathname?.includes('/notificaciones') ? styles.active : ''}`}>
            <Bell size={20} />
            <span>Notificaciones</span>
          </Link>
          <Link href="/dashboard/configuracion" className={`${styles.navItem} ${pathname?.includes('/configuracion') ? styles.active : ''}`}>
            <Settings size={20} />
            <span>Configuración</span>
          </Link>
        </nav>

        <div className={styles.sidebarFooter}>
          <button onClick={handleLogout} className={styles.logoutBtn}>
            <LogOut size={20} />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      <main className={styles.mainContent}>
        {children}
      </main>
    </div>
  );
}
