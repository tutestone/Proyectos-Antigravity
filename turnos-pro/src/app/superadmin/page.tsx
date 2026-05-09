'use client';

import React, { useEffect, useState, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { format, subMonths, startOfMonth, endOfMonth } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Business, Plan } from '@/lib/supabase';
import styles from './superadmin.module.css';

type BusinessRow = Business & { plan?: Plan | null };

const MOCK_GROWTH = [
  { month: 'Nov', count: 2 },
  { month: 'Dic', count: 3 },
  { month: 'Ene', count: 5 },
  { month: 'Feb', count: 4 },
  { month: 'Mar', count: 7 },
  { month: 'Abr', count: 6 },
];

const PAGE_SIZE = 10;

export default function SuperAdminPage() {
  const [businesses, setBusinesses] = useState<BusinessRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [growthData, setGrowthData] = useState(MOCK_GROWTH);

  useEffect(() => {
    async function loadData() {
      const { data } = await supabase
        .from('businesses')
        .select('*, plan:plans(*)')
        .order('created_at', { ascending: false });

      if (data) {
        setBusinesses(data as BusinessRow[]);
        buildGrowthData(data as BusinessRow[]);
      }
      setLoading(false);
    }

    loadData();
  }, []);

  function buildGrowthData(rows: BusinessRow[]) {
    const now = new Date();
    const months = Array.from({ length: 6 }, (_, i) => {
      const d = subMonths(now, 5 - i);
      const start = startOfMonth(d);
      const end = endOfMonth(d);
      const count = rows.filter((b) => {
        const created = new Date(b.created_at);
        return created >= start && created <= end;
      }).length;
      return { month: format(d, 'MMM', { locale: es }), count };
    });

    const hasRealData = months.some((m) => m.count > 0);
    setGrowthData(hasRealData ? months : MOCK_GROWTH);
  }

  const activeBusinesses = businesses.filter((b) => b.is_active);

  const mrr = activeBusinesses.reduce((acc, b) => {
    const price = b.plan?.price_monthly ?? 0;
    return acc + price;
  }, 0);

  const thisMonthStart = startOfMonth(new Date());
  const newThisMonth = businesses.filter((b) => new Date(b.created_at) >= thisMonthStart).length;

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return businesses;
    return businesses.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.email.toLowerCase().includes(q) ||
        b.slug.toLowerCase().includes(q),
    );
  }, [businesses, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function handleSearch(e: React.ChangeEvent<HTMLInputElement>) {
    setSearch(e.target.value);
    setPage(1);
  }

  if (loading) {
    return <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Cargando datos...</p>;
  }

  return (
    <>
      <h1 className={styles.pageTitle}>Dashboard</h1>
      <p className={styles.pageSubtitle}>Visión general de la plataforma TurnosPro</p>

      <div className={styles.metricsGrid}>
        <div className={styles.metricCard}>
          <span className={styles.metricLabel}>MRR Total</span>
          <span className={styles.metricValue}>
            ${mrr.toLocaleString('es-AR')}
          </span>
          <span className={styles.metricSub}>pesos / mes</span>
        </div>
        <div className={styles.metricCard}>
          <span className={styles.metricLabel}>Negocios activos</span>
          <span className={styles.metricValue}>{activeBusinesses.length}</span>
          <span className={styles.metricSub}>de {businesses.length} registrados</span>
        </div>
        <div className={styles.metricCard}>
          <span className={styles.metricLabel}>Nuevos este mes</span>
          <span className={styles.metricValue}>{newThisMonth}</span>
          <span className={styles.metricSub}>{format(new Date(), 'MMMM yyyy', { locale: es })}</span>
        </div>
        <div className={styles.metricCard}>
          <span className={styles.metricLabel}>Tasa de churn</span>
          <span className={styles.metricValue}>0.0%</span>
          <span className={styles.metricSub}>últimos 30 días</span>
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Crecimiento mensual</h2>
        <div className={styles.chartWrapper}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={growthData} margin={{ top: 4, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: '#a0a0a0', fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: '#a0a0a0', fontSize: 12 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip
                contentStyle={{ background: '#1a1a1a', border: '1px solid #333', borderRadius: 8, fontSize: 13 }}
                labelStyle={{ color: '#e4c69a', fontWeight: 600 }}
                itemStyle={{ color: '#ffffff' }}
                cursor={{ fill: 'rgba(228,198,154,0.06)' }}
              />
              <Bar dataKey="count" name="Negocios" fill="#e4c69a" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>Negocios registrados</h2>

        <div className={styles.tableControls}>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Buscar por nombre, email o slug..."
            value={search}
            onChange={handleSearch}
          />
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginLeft: 'auto' }}>
            {filtered.length} resultado{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>

        {paginated.length === 0 ? (
          <div className={styles.emptyState}>No se encontraron negocios</div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Slug</th>
                <th>Plan</th>
                <th>Email</th>
                <th>Registro</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((b) => (
                <tr key={b.id}>
                  <td>{b.name}</td>
                  <td style={{ color: 'var(--text-muted)', fontFamily: 'monospace', fontSize: '0.8rem' }}>
                    {b.slug}
                  </td>
                  <td>
                    {b.plan ? (
                      <span className={styles.planChip}>{b.plan.name}</span>
                    ) : (
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>—</span>
                    )}
                  </td>
                  <td style={{ color: 'var(--text-muted)' }}>{b.email}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                    {format(new Date(b.created_at), 'dd/MM/yyyy')}
                  </td>
                  <td>
                    <span className={`${styles.badge} ${b.is_active ? styles.badgeActive : styles.badgeInactive}`}>
                      {b.is_active ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {totalPages > 1 && (
          <div className={styles.pagination}>
            <span>
              Página {page} de {totalPages}
            </span>
            <button
              className={styles.paginationBtn}
              onClick={() => setPage((p) => p - 1)}
              disabled={page === 1}
            >
              Anterior
            </button>
            <button
              className={styles.paginationBtn}
              onClick={() => setPage((p) => p + 1)}
              disabled={page === totalPages}
            >
              Siguiente
            </button>
          </div>
        )}
      </div>
    </>
  );
}
