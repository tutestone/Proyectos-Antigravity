import { NextResponse } from 'next/server';
import { sendNotification } from '@/lib/notifications';
import type { NotificationData, NotificationType } from '@/lib/notifications';
import { supabaseServer as db } from '@/lib/supabase';
import type {
  Appointment,
  NotificationSettings,
} from '@/lib/supabase';

type PostBody = {
  appointmentId: string;
  type: NotificationType;
};

export async function POST(request: Request) {
  try {
    const body = await request.json() as PostBody;
    const { appointmentId, type } = body;

    if (!appointmentId || !type) {
      return NextResponse.json(
        { error: 'Missing required fields: appointmentId, type' },
        { status: 400 },
      );
    }

    const validTypes: NotificationType[] = ['confirmation', 'reminder_24h', 'reminder_1h'];
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { error: `Invalid type. Must be one of: ${validTypes.join(', ')}` },
        { status: 400 },
      );
    }

    const { data: appointmentRaw, error: appointmentError } = await db
      .from('appointments')
      .select('*')
      .eq('id', appointmentId)
      .single();

    if (appointmentError || !appointmentRaw) {
      return NextResponse.json(
        { error: 'Appointment not found' },
        { status: 404 },
      );
    }

    const appointment = appointmentRaw as Appointment;

    const [serviceRes, professionalRes, businessRes, notifRes] = await Promise.all([
      appointment.service_id
        ? db.from('services').select('name').eq('id', appointment.service_id).single()
        : Promise.resolve({ data: null }),
      appointment.professional_id
        ? db.from('professionals').select('name').eq('id', appointment.professional_id).single()
        : Promise.resolve({ data: null }),
      db.from('businesses').select('name').eq('id', appointment.business_id).single(),
      db.from('notification_settings').select('*').eq('business_id', appointment.business_id).single(),
    ]);

    const service = serviceRes.data as { name: string } | null;
    const professional = professionalRes.data as { name: string } | null;
    const business = businessRes.data as { name: string } | null;
    const notifSettings = notifRes.data as NotificationSettings | null;

    if (!notifSettings) {
      return NextResponse.json(
        { error: 'Notification settings not found for this business' },
        { status: 404 },
      );
    }

    const dateParts = appointment.date.split('-');
    const formattedDate = dateParts.length === 3
      ? `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`
      : appointment.date;

    const notifData: NotificationData = {
      clientName: appointment.client_name,
      clientPhone: appointment.client_phone,
      clientEmail: appointment.client_email,
      professionalName: professional?.name || 'Profesional',
      serviceName: service?.name || 'Servicio',
      date: formattedDate,
      time: appointment.time,
      businessName: business?.name || 'el negocio',
    };

    const result = await sendNotification(
      type,
      notifData,
      notifSettings,
      appointmentId,
      appointment.business_id,
    );

    return NextResponse.json({ success: true, result });
  } catch (error) {
    console.error('POST /api/notifications/send error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
