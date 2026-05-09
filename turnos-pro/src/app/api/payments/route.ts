import { NextResponse } from 'next/server';
import { getPaymentGateway } from '@/lib/payments';
import { sendNotification } from '@/lib/notifications';
import type { NotificationData } from '@/lib/notifications';
import { supabaseServer as db } from '@/lib/supabase';
import type {
  BusinessSettings,
  Payment,
  Appointment,
  NotificationSettings,
} from '@/lib/supabase';

type AppointmentData = {
  service_id: string;
  professional_id: string;
  date: string;
  time: string;
  client_name: string;
  client_email: string;
  client_phone: string;
};

type PostBody = {
  businessId: string;
  appointmentData: AppointmentData;
  cardFormData: Record<string, unknown>;
  amount: number;
  description: string;
};

export async function POST(request: Request) {
  try {
    const body = await request.json() as PostBody;
    const { businessId, appointmentData, cardFormData, amount, description } = body;

    if (!businessId || !appointmentData || amount == null || !description) {
      return NextResponse.json(
        { error: 'Missing required fields: businessId, appointmentData, amount, description' },
        { status: 400 },
      );
    }

    const { data: settingsRaw, error: settingsError } = await db
      .from('business_settings')
      .select('*')
      .eq('business_id', businessId)
      .single();

    if (settingsError || !settingsRaw) {
      return NextResponse.json(
        { error: 'Business settings not found' },
        { status: 404 },
      );
    }

    const settings = settingsRaw as BusinessSettings;
    const gateway = settings.payment_gateway || 'manual';
    const accessToken = settings.mp_access_token || process.env.MP_ACCESS_TOKEN || '';
    const paymentGateway = getPaymentGateway(gateway, accessToken);

    const paymentResult = await paymentGateway.createPayment({
      amount,
      currency: 'ARS',
      description,
      payerEmail: appointmentData.client_email,
      cardFormData,
      businessId,
    });

    if (!paymentResult.success && paymentResult.status === 'rejected') {
      return NextResponse.json(
        { error: 'Payment rejected', statusDetail: paymentResult.statusDetail },
        { status: 402 },
      );
    }

    const { data: paymentRaw, error: paymentInsertError } = await db
      .from('payments')
      .insert({
        business_id: businessId,
        appointment_id: null,
        amount,
        currency: 'ARS',
        status: paymentResult.status === 'approved' ? 'approved' : 'pending',
        gateway,
        gateway_payment_id: paymentResult.gatewayPaymentId,
        gateway_response: paymentResult.rawResponse,
        refunded_at: null,
        refund_id: null,
      })
      .select()
      .single();

    if (paymentInsertError || !paymentRaw) {
      console.error('Failed to insert payment:', paymentInsertError);
      return NextResponse.json(
        { error: 'Failed to save payment record' },
        { status: 500 },
      );
    }

    const paymentRecord = paymentRaw as Payment;

    const { data: appointmentRaw, error: appointmentInsertError } = await db
      .from('appointments')
      .insert({
        business_id: businessId,
        service_id: appointmentData.service_id || null,
        professional_id: appointmentData.professional_id || null,
        date: appointmentData.date,
        time: appointmentData.time,
        client_name: appointmentData.client_name,
        client_email: appointmentData.client_email,
        client_phone: appointmentData.client_phone,
        client_user_id: null,
        status: paymentResult.status === 'approved' ? 'confirmed' : 'pending',
        notes: null,
        payment_id: paymentRecord.id,
      })
      .select()
      .single();

    if (appointmentInsertError || !appointmentRaw) {
      console.error('Failed to insert appointment:', appointmentInsertError);
      return NextResponse.json(
        { error: 'Payment processed but failed to save appointment' },
        { status: 500 },
      );
    }

    const appointmentRecord = appointmentRaw as Appointment;

    await db
      .from('payments')
      .update({ appointment_id: appointmentRecord.id })
      .eq('id', paymentRecord.id);

    if (paymentResult.status === 'approved') {
      const [businessRes, serviceRes, professionalRes, notifRes] = await Promise.all([
        db.from('businesses').select('name').eq('id', businessId).single(),
        appointmentData.service_id
          ? db.from('services').select('name').eq('id', appointmentData.service_id).single()
          : Promise.resolve({ data: null }),
        appointmentData.professional_id
          ? db.from('professionals').select('name').eq('id', appointmentData.professional_id).single()
          : Promise.resolve({ data: null }),
        db.from('notification_settings').select('*').eq('business_id', businessId).single(),
      ]);

      const business = businessRes.data as { name: string } | null;
      const service = serviceRes.data as { name: string } | null;
      const professional = professionalRes.data as { name: string } | null;
      const notifSettings = notifRes.data as NotificationSettings | null;

      if (notifSettings) {
        const dateParts = appointmentData.date.split('-');
        const formattedDate = dateParts.length === 3
          ? `${dateParts[2]}/${dateParts[1]}/${dateParts[0]}`
          : appointmentData.date;

        const notifData: NotificationData = {
          clientName: appointmentData.client_name,
          clientPhone: appointmentData.client_phone,
          clientEmail: appointmentData.client_email,
          professionalName: professional?.name || 'Profesional',
          serviceName: service?.name || description,
          date: formattedDate,
          time: appointmentData.time,
          businessName: business?.name || 'el negocio',
        };

        sendNotification(
          'confirmation',
          notifData,
          notifSettings,
          appointmentRecord.id,
          businessId,
        ).catch((err) => console.error('Notification error:', err));
      }
    }

    const confirmationNumber = `TP-${appointmentRecord.id.split('-')[0].toUpperCase()}`;

    return NextResponse.json({
      success: true,
      appointmentId: appointmentRecord.id,
      paymentId: paymentRecord.id,
      confirmationNumber,
      status: paymentResult.status,
    });
  } catch (error) {
    console.error('POST /api/payments error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
