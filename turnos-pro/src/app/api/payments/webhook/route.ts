import { NextResponse } from 'next/server';
import { getPaymentGateway } from '@/lib/payments';
import { supabaseServer as db } from '@/lib/supabase';
import type { Payment } from '@/lib/supabase';

type MPWebhookBody = {
  action: string;
  data: { id: string };
};

export async function POST(request: Request) {
  try {
    const body = await request.json() as MPWebhookBody;

    if (!body?.data?.id) {
      return NextResponse.json({ received: true });
    }

    const mpPaymentId = String(body.data.id);
    const accessToken = process.env.MP_ACCESS_TOKEN || '';
    const gateway = getPaymentGateway('mercadopago', accessToken);

    const statusResult = await gateway.getPaymentStatus(mpPaymentId);

    const { data: paymentRaw } = await db
      .from('payments')
      .select('*')
      .eq('gateway_payment_id', mpPaymentId)
      .single();

    if (!paymentRaw) {
      return NextResponse.json({ received: true });
    }

    const payment = paymentRaw as Payment;

    let dbStatus: Payment['status'] = 'pending';
    if (statusResult.status === 'approved') dbStatus = 'approved';
    else if (statusResult.status === 'rejected') dbStatus = 'rejected';
    else if (statusResult.status === 'refunded') dbStatus = 'refunded';
    else if (statusResult.status === 'cancelled') dbStatus = 'cancelled';

    await db
      .from('payments')
      .update({
        status: dbStatus,
        gateway_response: statusResult.rawResponse,
      })
      .eq('id', payment.id);

    if (payment.appointment_id) {
      if (dbStatus === 'approved') {
        await db
          .from('appointments')
          .update({ status: 'confirmed' })
          .eq('id', payment.appointment_id);
      } else if (dbStatus === 'refunded') {
        await db
          .from('appointments')
          .update({ status: 'cancelled' })
          .eq('id', payment.appointment_id);
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('POST /api/payments/webhook error:', error);
    return NextResponse.json({ received: true });
  }
}
