-- TurnosPro — Schema Multi-Tenant
-- Idempotente: se puede correr múltiples veces sin errores
-- Ejecutar en Supabase SQL Editor

-- =============================================
-- EXTENSIONES
-- =============================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- DROP TABLAS VIEJAS (si existen de versión anterior)
-- =============================================
DROP TABLE IF EXISTS public.notification_logs CASCADE;
DROP TABLE IF EXISTS public.notification_settings CASCADE;
DROP TABLE IF EXISTS public.payments CASCADE;
DROP TABLE IF EXISTS public.appointments CASCADE;
DROP TABLE IF EXISTS public.professionals CASCADE;
DROP TABLE IF EXISTS public.services CASCADE;
DROP TABLE IF EXISTS public.business_settings CASCADE;
DROP TABLE IF EXISTS public.business_users CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;
DROP TABLE IF EXISTS public.businesses CASCADE;
DROP TABLE IF EXISTS public.plans CASCADE;

-- Drop trigger y funciones si existen
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS public.get_available_slots(DATE, UUID, UUID);
DROP FUNCTION IF EXISTS public.get_mrr();
DROP FUNCTION IF EXISTS public.get_business_stats(UUID);
DROP FUNCTION IF EXISTS public.get_my_business_ids();
DROP FUNCTION IF EXISTS public.get_my_admin_business_ids();

-- =============================================
-- 1. PLANS
-- =============================================
CREATE TABLE public.plans (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    price_monthly NUMERIC NOT NULL DEFAULT 0,
    max_professionals INTEGER NOT NULL DEFAULT 1,
    features JSONB NOT NULL DEFAULT '{}',
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- =============================================
-- 2. BUSINESSES (tenant raíz)
-- =============================================
CREATE TABLE public.businesses (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    niche TEXT,
    email TEXT NOT NULL,
    phone TEXT,
    address TEXT,
    logo_url TEXT,
    primary_color TEXT DEFAULT '#e4c69a',
    secondary_color TEXT DEFAULT '#1a1a1a',
    description TEXT,
    instagram_url TEXT,
    facebook_url TEXT,
    website_url TEXT,
    plan_id UUID REFERENCES public.plans(id),
    plan_expires_at TIMESTAMPTZ,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- =============================================
-- 3. PROFILES (extiende auth.users)
-- =============================================
CREATE TABLE public.profiles (
    id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
    full_name TEXT,
    email TEXT,
    is_super_admin BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- =============================================
-- 4. BUSINESS_USERS (relación user ↔ tenant)
-- =============================================
CREATE TABLE public.business_users (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('admin', 'staff')),
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
    UNIQUE(business_id, user_id)
);

-- =============================================
-- 5. BUSINESS_SETTINGS
-- =============================================
CREATE TABLE public.business_settings (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE UNIQUE,
    working_hours JSONB NOT NULL DEFAULT '{}',
    payment_gateway TEXT NOT NULL DEFAULT 'mercadopago' CHECK (payment_gateway IN ('mercadopago', 'manual', 'stripe')),
    mp_public_key TEXT,
    mp_access_token TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- =============================================
-- 6. SERVICES
-- =============================================
CREATE TABLE public.services (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    duration INTEGER NOT NULL DEFAULT 30,
    price NUMERIC NOT NULL DEFAULT 0,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- =============================================
-- 7. PROFESSIONALS
-- =============================================
CREATE TABLE public.professionals (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    photo_url TEXT,
    bio TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- =============================================
-- 8. APPOINTMENTS
-- =============================================
CREATE TABLE public.appointments (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    service_id UUID REFERENCES public.services(id) ON DELETE SET NULL,
    professional_id UUID REFERENCES public.professionals(id) ON DELETE SET NULL,
    date DATE NOT NULL,
    time TIME NOT NULL,
    client_name TEXT NOT NULL,
    client_email TEXT NOT NULL,
    client_phone TEXT NOT NULL,
    client_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled', 'completed', 'no_show')),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- =============================================
-- 9. PAYMENTS
-- =============================================
CREATE TABLE public.payments (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
    amount NUMERIC NOT NULL,
    currency TEXT NOT NULL DEFAULT 'ARS',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'refunded', 'cancelled')),
    gateway TEXT NOT NULL DEFAULT 'mercadopago',
    gateway_payment_id TEXT,
    gateway_response JSONB,
    refunded_at TIMESTAMPTZ,
    refund_id TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- FK de appointment → payment (circular, se agrega después)
ALTER TABLE public.appointments ADD COLUMN payment_id UUID REFERENCES public.payments(id) ON DELETE SET NULL;

-- =============================================
-- 10. NOTIFICATION_SETTINGS
-- =============================================
CREATE TABLE public.notification_settings (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE UNIQUE,
    confirm_whatsapp BOOLEAN NOT NULL DEFAULT true,
    remind_24h_whatsapp BOOLEAN NOT NULL DEFAULT true,
    remind_1h_whatsapp BOOLEAN NOT NULL DEFAULT true,
    confirm_email BOOLEAN NOT NULL DEFAULT true,
    remind_24h_email BOOLEAN NOT NULL DEFAULT false,
    whatsapp_provider TEXT DEFAULT 'callmebot',
    whatsapp_api_key TEXT,
    email_from TEXT DEFAULT 'noreply@turnospro.app',
    custom_confirm_msg TEXT,
    custom_24h_msg TEXT,
    custom_1h_msg TEXT,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- =============================================
-- 11. NOTIFICATION_LOGS
-- =============================================
CREATE TABLE public.notification_logs (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    appointment_id UUID REFERENCES public.appointments(id) ON DELETE SET NULL,
    type TEXT NOT NULL CHECK (type IN ('confirmation', 'reminder_24h', 'reminder_1h')),
    channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'email')),
    recipient TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'read')),
    error_message TEXT,
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- =============================================
-- HELPER FUNCTION (evita recursión infinita en RLS)
-- =============================================
-- SECURITY DEFINER omite RLS al consultar business_users desde políticas
CREATE OR REPLACE FUNCTION public.get_my_business_ids()
RETURNS SETOF UUID
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public AS $$
    SELECT business_id FROM public.business_users WHERE user_id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.get_my_admin_business_ids()
RETURNS SETOF UUID
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public AS $$
    SELECT business_id FROM public.business_users WHERE user_id = auth.uid() AND role = 'admin';
$$;

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professionals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

-- Plans: lectura pública
CREATE POLICY "plans_public_read" ON public.plans FOR SELECT USING (true);

-- Businesses: lectura pública para página de reservas
CREATE POLICY "businesses_public_read" ON public.businesses FOR SELECT USING (is_active = true);
CREATE POLICY "businesses_owner_all" ON public.businesses FOR ALL
    USING (id IN (SELECT get_my_business_ids()));

-- Profiles: cada usuario ve su propio perfil
CREATE POLICY "profiles_own" ON public.profiles FOR ALL USING (id = auth.uid());

-- Business Users: usa función SECURITY DEFINER para evitar recursión
CREATE POLICY "business_users_own_read" ON public.business_users FOR SELECT
    USING (user_id = auth.uid());
CREATE POLICY "business_users_member_read" ON public.business_users FOR SELECT
    USING (business_id IN (SELECT get_my_business_ids()));
CREATE POLICY "business_users_admin_manage" ON public.business_users FOR ALL
    USING (business_id IN (SELECT get_my_admin_business_ids()));

-- Business Settings
CREATE POLICY "settings_member_read" ON public.business_settings FOR SELECT
    USING (business_id IN (SELECT get_my_business_ids()));
CREATE POLICY "settings_admin_write" ON public.business_settings FOR ALL
    USING (business_id IN (SELECT get_my_admin_business_ids()));

-- Services: lectura pública, write solo admins
CREATE POLICY "services_public_read" ON public.services FOR SELECT USING (is_active = true);
CREATE POLICY "services_admin_write" ON public.services FOR ALL
    USING (business_id IN (SELECT get_my_admin_business_ids()));

-- Professionals: lectura pública, write solo admins
CREATE POLICY "professionals_public_read" ON public.professionals FOR SELECT USING (is_active = true);
CREATE POLICY "professionals_admin_write" ON public.professionals FOR ALL
    USING (business_id IN (SELECT get_my_admin_business_ids()));

-- Appointments: insert público, read/update solo miembros
CREATE POLICY "appointments_public_insert" ON public.appointments FOR INSERT WITH CHECK (true);
CREATE POLICY "appointments_member_read" ON public.appointments FOR SELECT
    USING (business_id IN (SELECT get_my_business_ids()));
CREATE POLICY "appointments_member_update" ON public.appointments FOR UPDATE
    USING (business_id IN (SELECT get_my_business_ids()));

-- Payments: solo miembros, insert público
CREATE POLICY "payments_member_read" ON public.payments FOR SELECT
    USING (business_id IN (SELECT get_my_business_ids()));
CREATE POLICY "payments_insert_public" ON public.payments FOR INSERT WITH CHECK (true);
CREATE POLICY "payments_admin_update" ON public.payments FOR UPDATE
    USING (business_id IN (SELECT get_my_admin_business_ids()));

-- Notifications
CREATE POLICY "notif_settings_member" ON public.notification_settings FOR ALL
    USING (business_id IN (SELECT get_my_business_ids()));
CREATE POLICY "notif_logs_member" ON public.notification_logs FOR SELECT
    USING (business_id IN (SELECT get_my_business_ids()));
CREATE POLICY "notif_logs_insert" ON public.notification_logs FOR INSERT WITH CHECK (true);

-- =============================================
-- FUNCIONES SQL
-- =============================================

CREATE OR REPLACE FUNCTION public.get_available_slots(
    p_date DATE,
    p_professional_id UUID,
    p_business_id UUID
)
RETURNS TABLE(slot TIME, is_available BOOLEAN)
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    v_settings JSONB;
    v_day_num TEXT;
    v_start TIME;
    v_end TIME;
    v_slot TIME;
BEGIN
    SELECT working_hours INTO v_settings
    FROM public.business_settings
    WHERE business_id = p_business_id;

    v_day_num := EXTRACT(DOW FROM p_date)::TEXT;

    IF v_settings IS NULL OR NOT (v_settings->v_day_num->>'active')::BOOLEAN THEN
        RETURN;
    END IF;

    v_start := (v_settings->v_day_num->>'start')::TIME;
    v_end   := (v_settings->v_day_num->>'end')::TIME;
    v_slot  := v_start;

    WHILE v_slot < v_end LOOP
        RETURN QUERY SELECT
            v_slot,
            NOT EXISTS (
                SELECT 1 FROM public.appointments
                WHERE date = p_date
                  AND time = v_slot
                  AND professional_id = p_professional_id
                  AND business_id = p_business_id
                  AND status NOT IN ('cancelled')
            );
        v_slot := v_slot + INTERVAL '1 hour';
    END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_mrr()
RETURNS NUMERIC
LANGUAGE sql SECURITY DEFINER AS $$
    SELECT COALESCE(SUM(p.price_monthly), 0)
    FROM public.businesses b
    JOIN public.plans p ON b.plan_id = p.id
    WHERE b.is_active = true
    AND (b.plan_expires_at IS NULL OR b.plan_expires_at > now());
$$;

CREATE OR REPLACE FUNCTION public.get_business_stats(p_business_id UUID)
RETURNS JSON
LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
    v_monthly_revenue NUMERIC;
    v_weekly_appointments INTEGER;
    v_attendance_rate NUMERIC;
    v_today_appointments INTEGER;
BEGIN
    SELECT COALESCE(SUM(amount), 0) INTO v_monthly_revenue
    FROM public.payments
    WHERE business_id = p_business_id
      AND status = 'approved'
      AND DATE_TRUNC('month', created_at) = DATE_TRUNC('month', now());

    SELECT COUNT(*) INTO v_weekly_appointments
    FROM public.appointments
    WHERE business_id = p_business_id
      AND date >= DATE_TRUNC('week', CURRENT_DATE)
      AND date < DATE_TRUNC('week', CURRENT_DATE) + INTERVAL '7 days'
      AND status NOT IN ('cancelled');

    SELECT CASE
        WHEN COUNT(*) = 0 THEN 0
        ELSE ROUND(100.0 * COUNT(*) FILTER (WHERE status = 'completed') / COUNT(*), 1)
    END INTO v_attendance_rate
    FROM public.appointments
    WHERE business_id = p_business_id
      AND date >= CURRENT_DATE - INTERVAL '30 days'
      AND status IN ('completed', 'no_show', 'confirmed');

    SELECT COUNT(*) INTO v_today_appointments
    FROM public.appointments
    WHERE business_id = p_business_id
      AND date = CURRENT_DATE
      AND status NOT IN ('cancelled');

    RETURN json_build_object(
        'monthly_revenue',    v_monthly_revenue,
        'weekly_appointments', v_weekly_appointments,
        'attendance_rate',    v_attendance_rate,
        'today_appointments', v_today_appointments
    );
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name')
    ON CONFLICT (id) DO NOTHING;
    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =============================================
-- SEED DATA
-- =============================================

INSERT INTO public.plans (name, price_monthly, max_professionals, features) VALUES
('Básico',  15000, 1,    '{"agenda":true,"reservas":true,"mercadopago":false,"whatsapp":false,"multi_sucursal":false,"reportes_avanzados":false}'),
('Pro',     25000, 5,    '{"agenda":true,"reservas":true,"mercadopago":true,"whatsapp":true,"multi_sucursal":false,"reportes_avanzados":false}'),
('Premium', 45000, 9999, '{"agenda":true,"reservas":true,"mercadopago":true,"whatsapp":true,"multi_sucursal":true,"reportes_avanzados":true}');

INSERT INTO public.businesses (id, slug, name, niche, email, phone, primary_color, description)
VALUES ('00000000-0000-0000-0000-000000000001'::UUID,
        'demo-clinic', 'Demo Clínica', 'Salud',
        'admin@demo-clinic.com', '+5491100000001',
        '#e4c69a', 'Clínica demo de TurnosPro');

INSERT INTO public.business_settings (business_id, working_hours) VALUES
('00000000-0000-0000-0000-000000000001'::UUID,
 '{"0":{"start":"09:00","end":"18:00","active":false},
   "1":{"start":"09:00","end":"18:00","active":true},
   "2":{"start":"09:00","end":"18:00","active":true},
   "3":{"start":"09:00","end":"18:00","active":true},
   "4":{"start":"09:00","end":"18:00","active":true},
   "5":{"start":"09:00","end":"18:00","active":true},
   "6":{"start":"09:00","end":"13:00","active":true}}'::jsonb);

INSERT INTO public.services (business_id, name, duration, price, description) VALUES
('00000000-0000-0000-0000-000000000001'::UUID, 'Consulta General',   30, 3000, 'Consulta médica general de 30 minutos'),
('00000000-0000-0000-0000-000000000001'::UUID, 'Tratamiento Premium', 60, 5000, 'Sesión de tratamiento completo de 1 hora'),
('00000000-0000-0000-0000-000000000001'::UUID, 'Sesión Express',      15, 2000, 'Consulta rápida de 15 minutos');

INSERT INTO public.professionals (business_id, name, specialty, bio) VALUES
('00000000-0000-0000-0000-000000000001'::UUID, 'Dra. Ana García',   'Medicina General',  'Especialista en atención primaria con 10 años de experiencia'),
('00000000-0000-0000-0000-000000000001'::UUID, 'Dr. Carlos López',  'Medicina Interna',  'Internista certificado, especialidad en enfermedades crónicas'),
('00000000-0000-0000-0000-000000000001'::UUID, 'Lic. María Torres', 'Nutrición',         'Nutricionista clínica y deportiva');

INSERT INTO public.notification_settings (business_id)
VALUES ('00000000-0000-0000-0000-000000000001'::UUID);
