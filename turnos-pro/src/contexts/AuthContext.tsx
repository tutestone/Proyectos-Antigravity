'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { getSupabaseBrowser } from '@/lib/supabase-browser';
import type { Profile, BusinessWithPlan } from '@/lib/supabase';

const supabase = getSupabaseBrowser();

type AuthContextType = {
  user: User | null;
  profile: Profile | null;
  businessId: string | null;
  business: BusinessWithPlan | null;
  role: 'admin' | 'staff' | null;
  isLoading: boolean;
  isSuperAdmin: boolean;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  businessId: null,
  business: null,
  role: null,
  isLoading: true,
  isSuperAdmin: false,
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [businessId, setBusinessId] = useState<string | null>(null);
  const [business, setBusiness] = useState<BusinessWithPlan | null>(null);
  const [role, setRole] = useState<'admin' | 'staff' | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  async function loadUserData(currentUser: User) {
    const [profileResult, businessUserResult] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', currentUser.id).single(),
      supabase.from('business_users').select('*').eq('user_id', currentUser.id).single(),
    ]);

    setProfile((profileResult.data as Profile | null) ?? null);

    const businessUser = businessUserResult.data as { business_id: string; role: 'admin' | 'staff' } | null;
    if (businessUser) {
      setBusinessId(businessUser.business_id);
      setRole(businessUser.role);

      const { data: businessData } = await supabase
        .from('businesses')
        .select('*, plan:plans(*)')
        .eq('id', businessUser.business_id)
        .single();

      setBusiness((businessData as BusinessWithPlan | null) ?? null);
    }
  }

  function clearUserData() {
    setUser(null);
    setProfile(null);
    setBusinessId(null);
    setBusiness(null);
    setRole(null);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        setUser(session.user);
        loadUserData(session.user).finally(() => setIsLoading(false));
      } else {
        setIsLoading(false);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user);
        loadUserData(session.user);
      } else {
        clearUserData();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function signOut() {
    await supabase.auth.signOut();
    clearUserData();
  }

  const isSuperAdmin = profile?.is_super_admin ?? false;

  return (
    <AuthContext.Provider
      value={{ user, profile, businessId, business, role, isLoading, isSuperAdmin, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
