import { NextRequest, NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase';

// Supabase auth callback — maneja:
// - Confirmación de email tras registro
// - Links de reset de contraseña
// - Magic links
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);

  const code = searchParams.get('code');
  const next = searchParams.get('next') ?? '/dashboard';
  const type = searchParams.get('type');

  if (code) {
    const { error } = await supabaseServer.auth.exchangeCodeForSession(code);

    if (!error) {
      if (type === 'recovery') {
        return NextResponse.redirect(`${origin}/update-password`);
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Si falla: redirigir al login con error
  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
