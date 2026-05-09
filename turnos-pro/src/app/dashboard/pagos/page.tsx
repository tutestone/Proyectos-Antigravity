'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Search, Filter, RotateCcw, TrendingUp } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useTenant } from '@/contexts/TenantContext';
import { format } from 'date-fns';
import type { Payment } from '@/lib/supabase';
import styles from '../dashboard.module.css';
import pagosStyles from './pagos.module.css';

const FALLBACK_BID = '00000000-0000-0000-0000-000000000001';

const MOCK_PAYMENTS: Payment[] = [
  { id: 'p1', business_id: FALLBACK_BID, appointment_id: '1', amount: 15000, currency: 'ARS', status: 'approved', gateway: 'mercadopago', gateway_payment_id: '123456789', gateway_response: null, refunded_at: null, refund_id: null, created_at: '2026-04-20T10:00:00' },
  { id: 'p2', business_id: FALLBACK_BID, appointment_id: '2', amount: 45000, currency: 'ARS', status: 'approved', gateway: 'mercadopago', gateway_payment_id: '987654321', gateway_response: null, refunded_at: null, refund_id: null, created_at: '2026-04-19T14:30:00' },
  { id: 'p3', business_id: FALLBACK_BID, appointment_id: '3', amount: 8000, currency: 'ARS', status: 'refunded', gateway: 'mercadopago', gateway_payment_id: '456789123', gateway_response: null, refunded_at: '2026-04-18T09:00:00', refund_id: 'ref_001', created_at: '2026-04-18T08:00:00' },
  { id: 'p4', business_id: FALLBACK_BID, appointment_id: '4', amount: 22000, currency: 'ARS', status: 'approved', gateway: 'manual', gateway_payment_id: null, gateway_response: null, refunded_at: null, refund_id: null, created_at: '2026-04-17T11:00:00' },
  { id: 'p5', business_id: FALLBACK_BID, appointment_id: '5', amount: 5000, currency: 'ARS', status: 'rejected', gateway: 'mercadopago', gateway_payment_id: '111222333', gateway_response: null, refunded_at: null, refund_id: null, created_at: '2026-04-16T16:00:00' },
];

const STATUS_LABEL: Record<string, string> = {
  approved: 'Aprobado',
  pending: 'Pendiente',
  rejected: 'Rechazado',
  refunded: 'Reembolsado',
  cancelled: 'Cancelado',
};

type StatusFilter = 'all' | 'approved' | 'refunded' | 'rejected' | 'pending';

export default function PagosPage() {
  const { businessId } = useTenant();
  const bid = businessId || FALLBACK_BID;

  const [payments, setPayments] = useState<Payment[]>(MOCK_PAYMENTS);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [refunding, setRefunding] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await supabase
          .from('payments')
          .select('*')
          .eq('business_id', bid)
          .order('created_at', { ascending: false });
        if (data && data.length > 0) setPayments(data as Payment[]);
      } catch {
        // keep mock
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [bid]);

  const filtered = useMemo(() => {
    return payments.filter(p => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        if (!(p.gateway_payment_id?.includes(term) || p.id.includes(term))) return false;
      }
      if (dateFrom && p.created_at < dateFrom) return false;
      if (dateTo && p.created_at.slice(0, 10) > dateTo) return false;
      return true;
    });
  }, [payments, searchTerm, statusFilter, dateFrom, dateTo]);

  const totalApproved = useMemo(
    () => filtered.filter(p => p.status === 'approved').reduce((s, p) => s + p.amount, 0),
    [filtered]
  );

  const handleRefund = async (payment: Payment) => {
    if (!confirm(`¿Reembolsar $${payment.amount.toLocaleString('es-AR')}?`)) return;
    setRefunding(payment.id);
    try {
      const res = await fetch('/api/payments/refund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paymentId: payment.id, gatewayPaymentId: payment.gateway_payment_id }),
      });
      const data = await res.json() as { success?: boolean; error?: string };
      if (!res.ok || !data.success) throw new Error(data.error || 'Error al reembolsar');
      setPayments(prev => prev.map(p => p.id === payment.id ? { ...p, status: 'refunded', refunded_at: new Date().toISOString() } : p));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Error al reembolsar');
    } finally {
      setRefunding(null);
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case 'approved': return styles.badgeConfirmado;
      case 'pending': return styles.badgePendiente;
      default: return styles.badgeCancelado;
    }
  };

  return (
    <div>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Historial de Pagos</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--gold-primary)', fontWeight: 600 }}>
          <TrendingUp size={18} />
          Total aprobado: ${totalApproved.toLocaleString('es-AR')}
        </div>
      </div>

      <div className={styles.card}>
        <div className={pagosStyles.toolbar}>
          <div className={pagosStyles.searchWrap}>
            <Search size={18} className={pagosStyles.searchIcon} />
            <input
              type="text"
              placeholder="Buscar por ID de transacción..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className={pagosStyles.searchInput}
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value as StatusFilter)}
            className={pagosStyles.statusSelect}
          >
            <option value="all">Todos los estados</option>
            <option value="approved">Aprobados</option>
            <option value="pending">Pendientes</option>
            <option value="refunded">Reembolsados</option>
            <option value="rejected">Rechazados</option>
          </select>
          <button
            className="btn-outline"
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
            onClick={() => setShowFilters(f => !f)}
          >
            <Filter size={16} />
            Fechas
          </button>
        </div>

        {showFilters && (
          <div className={pagosStyles.dateFilters}>
            <label>
              Desde
              <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
            </label>
            <label>
              Hasta
              <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
            </label>
            <button className="btn-outline" style={{ padding: '0.5rem 1rem' }} onClick={() => { setDateFrom(''); setDateTo(''); }}>
              Limpiar
            </button>
          </div>
        )}

        {loading ? (
          <p style={{ color: 'var(--text-muted)', padding: '2rem' }}>Cargando pagos...</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className={pagosStyles.table}>
              <thead>
                <tr>
                  <th>ID Transacción</th>
                  <th>Fecha</th>
                  <th>Pasarela</th>
                  <th>Monto</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id}>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>
                      #{p.gateway_payment_id || p.id.slice(0, 8)}
                    </td>
                    <td style={{ color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {format(new Date(p.created_at), 'dd/MM/yyyy HH:mm')}
                    </td>
                    <td style={{ color: 'var(--text-muted)', textTransform: 'capitalize' }}>{p.gateway}</td>
                    <td style={{ fontWeight: 600 }}>${p.amount.toLocaleString('es-AR')}</td>
                    <td>
                      <span className={`${styles.badge} ${getStatusClass(p.status)}`}>
                        {STATUS_LABEL[p.status] ?? p.status}
                      </span>
                    </td>
                    <td>
                      {p.status === 'approved' && (
                        <button
                          className={pagosStyles.refundBtn}
                          onClick={() => handleRefund(p)}
                          disabled={refunding === p.id}
                        >
                          <RotateCcw size={14} />
                          {refunding === p.id ? 'Procesando...' : 'Reembolsar'}
                        </button>
                      )}
                      {p.status === 'refunded' && p.refunded_at && (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {format(new Date(p.refunded_at), 'dd/MM/yy')}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
                No se encontraron pagos con los filtros aplicados.
              </div>
            )}
          </div>
        )}

        <div style={{ marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.875rem' }}>
          {filtered.length} registro{filtered.length !== 1 ? 's' : ''}
        </div>
      </div>
    </div>
  );
}
