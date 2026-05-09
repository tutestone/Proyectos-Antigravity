import { NextResponse } from 'next/server';
import { sendNotification } from '@/lib/notifications';
import type { NotificationData } from '@/lib/notifications';
import { supabaseServer as db } from '@/lib/supabase';
import type { Appointment, NotificationSettings } from '@/lib/supabase';

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateDisplay(isoDate: string): string {
  const parts = isoDate.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : isoDate;
}

function formatTime(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');
  const isVercelCron = request.headers.get('x-vercel-cron') === '1';

  const isAuthorized =
    isVercelCron ||
    (cronSecret && authHeader === `Bearer ${cronSecret}`);

  if (!isAuthorized) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const errors: string[] = [];
  let processed = 0;

  try {
    const now = new Date();
    const today = formatDate(now);
    const tomorrow = formatDate(new Date(now.getTime() + 24 * 60 * 60 * 1000));

    const { data: appointments24hRaw } = await db
      .from('appointments')
      .select('*')
      .eq('date', tomorrow)
      .in('status', ['confirmed', 'pending']);

    const appointments24h = (appointments24hRaw || []) as Appointment[];

    for (const appointment of appointments24h) {
      try {
        const { data: notifRaw } = await db
          .from('notification_settings')
          .select('*')
          .eq('business_id', appointment.business_id)
          .single();

        const notifSettings = notifRaw as NotificationSettings | null;
        if (!notifSettings?.remind_24h_whatsapp && !notifSettings?.remind_24h_email) continue;

        const [serviceRes, professionalRes, businessRes] = await Promise.all([
          appointment.service_id
            ? db.from('services').select('name').eq('id', appointment.service_id).single()
            : Promise.resolve({ data: null }),
          appointment.professional_id
            ? db.from('professionals').select('name').eq('id', appointment.professional_id).single()
            : Promise.resolve({ data: null }),
          db.from('businesses').select('name').eq('id', appointment.business_id).single(),
        ]);

        const notifData: NotificationData = {
          clientName: appointment.client_name,
          clientPhone: appointment.client_phone,
          clientEmail: appointment.client_email,
          professionalName: (professionalRes.data as { name: string } | null)?.name || 'Profesional',
          serviceName: (serviceRes.data as { name: string } | null)?.name || 'Servicio',
          date: formatDateDisplay(appointment.date),
          time: appointment.time,
          businessName: (businessRes.data as { name: string } | null)?.name || 'el negocio',
        };

        if (notifSettings) {
          await sendNotification(
            'reminder_24h',
            notifData,
            notifSettings,
            appointment.id,
            appointment.business_id,
          );
          processed++;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`24h reminder for appointment ${appointment.id}: ${msg}`);
        console.error('24h reminder error:', err);
      }
    }

    const windowStart = new Date(now.getTime() + 55 * 60 * 1000);
    const windowEnd = new Date(now.getTime() + 65 * 60 * 1000);
    const timeStart = formatTime(windowStart);
    const timeEnd = formatTime(windowEnd);

    const { data: appointments1hRaw } = await db
      .from('appointments')
      .select('*')
      .eq('date', today)
      .gte('time', timeStart)
      .lte('time', timeEnd)
      .in('status', ['confirmed', 'pending']);

    const appointments1h = (appointments1hRaw || []) as Appointment[];

    for (const appointment of appointments1h) {
      try {
        const { data: notifRaw } = await db
          .from('notification_settings')
          .select('*')
          .eq('business_id', appointment.business_id)
          .single();

        const notifSettings = notifRaw as NotificationSettings | null;
        if (!notifSettings?.remind_1h_whatsapp) continue;

        const [serviceRes, professionalRes, businessRes] = await Promise.all([
          appointment.service_id
            ? db.from('services').select('name').eq('id', appointment.service_id).single()
            : Promise.resolve({ data: null }),
          appointment.professional_id
            ? db.from('professionals').select('name').eq('id', appointment.professional_id).single()
            : Promise.resolve({ data: null }),
          db.from('businesses').select('name').eq('id', appointment.business_id).single(),
        ]);

        const notifData: NotificationData = {
          clientName: appointment.client_name,
          clientPhone: appointment.client_phone,
          clientEmail: appointment.client_email,
          professionalName: (professionalRes.data as { name: string } | null)?.name || 'Profesional',
          serviceName: (serviceRes.data as { name: string } | null)?.name || 'Servicio',
          date: formatDateDisplay(appointment.date),
          time: appointment.time,
          businessName: (businessRes.data as { name: string } | null)?.name || 'el negocio',
        };

        if (notifSettings) {
          await sendNotification(
            'reminder_1h',
            notifData,
            notifSettings,
            appointment.id,
            appointment.business_id,
          );
          processed++;
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        errors.push(`1h reminder for appointment ${appointment.id}: ${msg}`);
        console.error('1h reminder error:', err);
      }
    }

    return NextResponse.json({ processed, errors });
  } catch (error) {
    console.error('GET /api/cron/reminders error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
