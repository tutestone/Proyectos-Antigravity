-- Run this in your Supabase SQL Editor to set up the TurnosPro database

-- 1. Services Table
CREATE TABLE public.services (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    duration INTEGER NOT NULL, -- in minutes
    price NUMERIC NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 2. Professionals Table
CREATE TABLE public.professionals (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    specialty TEXT NOT NULL,
    photo_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Appointments Table
CREATE TABLE public.appointments (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    date DATE NOT NULL,
    time TIME NOT NULL,
    service_id UUID REFERENCES public.services(id),
    professional_id UUID REFERENCES public.professionals(id),
    client_name TEXT NOT NULL,
    client_email TEXT NOT NULL,
    client_phone TEXT NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'cancelled')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Business Settings Table
CREATE TABLE public.business_settings (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name TEXT NOT NULL,
    logo_url TEXT,
    working_hours JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Set up Row Level Security (RLS)
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.professionals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Enable read access for all users" ON public.services FOR SELECT USING (true);
CREATE POLICY "Enable read access for all users" ON public.professionals FOR SELECT USING (true);
CREATE POLICY "Enable read access for all users" ON public.business_settings FOR SELECT USING (true);
CREATE POLICY "Enable insert for all users" ON public.appointments FOR INSERT WITH CHECK (true);
CREATE POLICY "Enable read access for appointments" ON public.appointments FOR SELECT USING (true);

-- Insert Seed Data

-- Services
INSERT INTO public.services (name, duration, price) VALUES
('Consulta General', 30, 3000),
('Tratamiento Premium', 60, 5000),
('Sesión Express', 15, 2000);

-- Professional
INSERT INTO public.professionals (name, specialty) VALUES
('Dr. Turnos', 'General');

-- Business Settings
INSERT INTO public.business_settings (name, working_hours) VALUES
('TurnosPro', '{
  "1": {"start": "09:00", "end": "18:00", "active": true},
  "2": {"start": "09:00", "end": "18:00", "active": true},
  "3": {"start": "09:00", "end": "18:00", "active": true},
  "4": {"start": "09:00", "end": "18:00", "active": true},
  "5": {"start": "09:00", "end": "18:00", "active": true},
  "6": {"start": "09:00", "end": "13:00", "active": true},
  "0": {"start": "09:00", "end": "18:00", "active": false}
}'::jsonb);
