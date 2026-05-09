'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import type { Business, Plan, PlanFeatures } from '@/lib/supabase';

const DEFAULT_FEATURES: PlanFeatures = {
  agenda: true,
  reservas: false,
  mercadopago: false,
  whatsapp: false,
  multi_sucursal: false,
  reportes_avanzados: false,
};

type TenantContextType = {
  businessId: string | null;
  business: Business | null;
  plan: Plan | null;
  features: PlanFeatures;
  loading: boolean;
};

const TenantContext = createContext<TenantContextType>({
  businessId: null,
  business: null,
  plan: null,
  features: DEFAULT_FEATURES,
  loading: true,
});

type TenantProviderProps = {
  children: React.ReactNode;
  slug?: string;
};

export function TenantProvider({ children, slug }: TenantProviderProps) {
  const { businessId: authBusinessId, business: authBusiness, isLoading: authLoading } = useAuth();

  const [business, setBusiness] = useState<Business | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (slug) {
      setLoading(true);
      supabase
        .from('businesses')
        .select('*, plan:plans(*)')
        .eq('slug', slug)
        .single()
        .then(({ data }) => {
          if (data) {
            const { plan: planData, ...businessData } = data as Business & { plan?: Plan | null };
            setBusiness(businessData);
            setPlan(planData ?? null);
          }
          setLoading(false);
        });
      return;
    }

    if (!authLoading) {
      if (authBusiness) {
        const { plan: planData, ...businessData } = authBusiness as Business & { plan?: Plan | null };
        setBusiness(businessData);
        setPlan(planData ?? null);
      }
      setLoading(false);
    }
  }, [slug, authBusiness, authLoading]);

  const resolvedBusinessId = slug ? (business?.id ?? null) : authBusinessId;

  const features: PlanFeatures = plan?.features ?? DEFAULT_FEATURES;

  return (
    <TenantContext.Provider value={{ businessId: resolvedBusinessId, business, plan, features, loading }}>
      {children}
    </TenantContext.Provider>
  );
}

export function useTenant() {
  return useContext(TenantContext);
}
