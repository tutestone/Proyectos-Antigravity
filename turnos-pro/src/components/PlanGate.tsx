'use client';

import React from 'react';
import Link from 'next/link';
import { useTenant } from '@/contexts/TenantContext';
import type { PlanFeatures } from '@/lib/supabase';

type PlanGateProps = {
  feature: keyof PlanFeatures;
  fallback?: React.ReactNode;
  children: React.ReactNode;
};

export function PlanGate({ feature, fallback, children }: PlanGateProps) {
  const { features, loading } = useTenant();

  if (loading) return null;
  if (!features[feature]) return <>{fallback ?? <UpgradePrompt feature={feature} />}</>;
  return <>{children}</>;
}

const FEATURE_LABELS: Record<keyof PlanFeatures, string> = {
  agenda: 'Agenda',
  reservas: 'Sistema de reservas',
  mercadopago: 'Pagos con MercadoPago',
  whatsapp: 'Notificaciones por WhatsApp',
  multi_sucursal: 'Múltiples sucursales',
  reportes_avanzados: 'Reportes avanzados',
};

function UpgradePrompt({ feature }: { feature: keyof PlanFeatures }) {
  const label = FEATURE_LABELS[feature] ?? feature;
  return (
    <div
      style={{
        background: 'var(--card-bg)',
        border: '1px solid var(--border-color)',
        borderRadius: 12,
        padding: '1.5rem',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '0.75rem',
      }}
    >
      <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        <strong style={{ color: 'var(--foreground)' }}>{label}</strong> requiere un plan superior.
      </p>
      <Link href="/dashboard/configuracion" className="btn-primary" style={{ fontSize: '0.875rem', padding: '0.5rem 1.25rem' }}>
        Actualizá tu plan
      </Link>
    </div>
  );
}
