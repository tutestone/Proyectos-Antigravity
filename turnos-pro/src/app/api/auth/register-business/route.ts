import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import type { WorkingHours } from '@/lib/supabase';

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 50);
}

export async function POST(request: NextRequest) {
  const body = (await request.json()) as {
    businessName: string;
    niche: string;
    email: string;
    password: string;
    fullName?: string;
    phone?: string;
    address?: string;
    planName?: string;
    planId?: string;
  };

  const { businessName, niche, email, password, phone, address } = body;
  const fullName = body.fullName || businessName;
  const planName = body.planName || body.planId || 'Pro';

  if (!businessName || !email || !password) {
    return NextResponse.json({ error: 'Faltan campos requeridos' }, { status: 400 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

  // Dev mode: no Supabase configurado
  if (!supabaseUrl || supabaseUrl.includes('placeholder') || !serviceKey) {
    return NextResponse.json({ success: true, businessId: 'dev', slug: 'dev' });
  }

  // Cliente admin con persistSession=false para que signUp/createUser
  // no sobreescriba las credenciales del service role en llamadas posteriores
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // auth.admin.createUser no toca la sesión del cliente → los siguientes
  // INSERT siguen usando el service role key y bypassean RLS
  const { data: userData, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    user_metadata: { full_name: fullName },
    email_confirm: false, // Supabase envía email de confirmación
  });

  if (authError) {
    return NextResponse.json({ error: authError.message }, { status: 400 });
  }

  const userId = userData.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'No se pudo crear el usuario' }, { status: 500 });
  }

  // Generar slug único
  const baseSlug = generateSlug(businessName);
  const { data: existingSlugs } = await supabase
    .from('businesses')
    .select('slug')
    .like('slug', `${baseSlug}%`);

  let slug = baseSlug;
  if (existingSlugs && (existingSlugs as { slug: string }[]).length > 0) {
    slug = `${baseSlug}-${(existingSlugs as { slug: string }[]).length + 1}`;
  }

  // Buscar plan por nombre
  const { data: planData } = await supabase
    .from('plans')
    .select('id')
    .eq('name', planName)
    .single();
  const resolvedPlanId = (planData as { id: string } | null)?.id ?? null;

  // Crear negocio
  const { data: businessData, error: businessError } = await supabase
    .from('businesses')
    .insert({
      slug,
      name: businessName,
      niche: niche || null,
      email,
      phone: phone || null,
      address: address || null,
      logo_url: null,
      plan_id: resolvedPlanId,
      plan_expires_at: null,
      primary_color: '#e4c69a',
      secondary_color: '#c9a66d',
      description: null,
      instagram_url: null,
      facebook_url: null,
      website_url: null,
      is_active: true,
    })
    .select('id, slug')
    .single();

  if (businessError || !businessData) {
    // Limpiar usuario creado si falla el negocio
    await supabase.auth.admin.deleteUser(userId);
    return NextResponse.json(
      { error: businessError?.message ?? 'Error al crear el negocio' },
      { status: 500 },
    );
  }

  const businessId = (businessData as { id: string; slug: string }).id;
  const finalSlug = (businessData as { id: string; slug: string }).slug;

  const workingHours: WorkingHours = {
    '1': { start: '09:00', end: '18:00', active: true },
    '2': { start: '09:00', end: '18:00', active: true },
    '3': { start: '09:00', end: '18:00', active: true },
    '4': { start: '09:00', end: '18:00', active: true },
    '5': { start: '09:00', end: '18:00', active: true },
    '6': { start: '09:00', end: '13:00', active: true },
    '0': { start: '09:00', end: '13:00', active: false },
  };

  await Promise.all([
    supabase.from('business_users').insert({
      business_id: businessId,
      user_id: userId,
      role: 'admin' as const,
    }),
    supabase.from('business_settings').insert({
      business_id: businessId,
      working_hours: workingHours,
      payment_gateway: 'manual' as const,
      mp_public_key: null,
      mp_access_token: null,
    }),
    supabase.from('notification_settings').insert({
      business_id: businessId,
      confirm_whatsapp: false,
      remind_24h_whatsapp: false,
      remind_1h_whatsapp: false,
      confirm_email: true,
      remind_24h_email: true,
      whatsapp_provider: null,
      whatsapp_api_key: null,
      email_from: email,
      custom_confirm_msg: null,
      custom_24h_msg: null,
      custom_1h_msg: null,
    }),
    supabase.from('services').insert([
      { business_id: businessId, name: 'Consulta inicial', duration: 30, price: 0, description: 'Primera consulta de evaluación', is_active: true },
      { business_id: businessId, name: 'Servicio estándar', duration: 60, price: 0, description: 'Servicio principal del negocio', is_active: true },
      { business_id: businessId, name: 'Servicio express', duration: 15, price: 0, description: 'Atención rápida', is_active: true },
    ]),
  ]);

  return NextResponse.json({ success: true, businessId, slug: finalSlug });
}
