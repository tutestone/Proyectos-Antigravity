import { NextResponse } from 'next/server';
import { getPaymentGateway } from '@/lib/payments';
import { supabaseServer as db } from '@/lib/supabase';
import type { Payment, BusinessSettings } from '@/lib/supabase';

type PostBody = {
  paymentId: string;
  businessId: string;
};

export async function POST(request: Request) {
  try {
    const body = await request.json() as PostBody;
    const { paymentId, businessId } = body;

    if (!paymentId || !businessId) {
      return NextResponse.json(
        { error: 'Missing required fields: paymentId, businessId' },
        { status: 400 },
      );
    }

    const { data: paymentRaw, error: paymentError } = await db
      .from('payments')
      .select('*')
      .eq('id', paymentId)
      .eq('business_id', businessId)
      .single();

    if (paymentError || !paymentRaw) {
      return NextResponse.json(
        { error: 'Payment not found' },
        { status: 404 },
      );
    }

    const payment = paymentRaw as Payment;

    if (payment.status !== 'approved') {
      return NextResponse.json(
        { error: `Cannot refund payment with status '${payment.status}'` },
        { status: 422 },
      );
    }

    const { data: settingsRaw } = await db
      .from('business_settings')
      .select('payment_gateway, mp_access_token')
      .eq('business_id', businessId)
      .single();

    const settings = settingsRaw as Pick<BusinessSettings, 'payment_gateway' | 'mp_access_token'> | null;
    const gateway = settings?.payment_gateway || 'manual';
    const accessToken = settings?.mp_access_token || process.env.MP_ACCESS_TOKEN || '';

    const paymentGateway = getPaymentGateway(gateway, accessToken);
    const refundResult = await paymentGateway.refundPayment(
      payment.gateway_payment_id || '',
      payment.amount,
    );

    if (!refundResult.success) {
      return NextResponse.json(
        { error: refundResult.error || 'Refund failed' },
        { status: 502 },
      );
    }

    await db
      .from('payments')
      .update({
        status: 'refunded',
        refunded_at: new Date().toISOString(),
        refund_id: refundResult.refundId,
      })
      .eq('id', payment.id);

    return NextResponse.json({
      success: true,
      refundId: refundResult.refundId,
      paymentId: payment.id,
    });
  } catch (error) {
    console.error('POST /api/payments/refund error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 },
    );
  }
}
