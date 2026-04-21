import { NextResponse } from 'next/server';
import { MercadoPagoConfig, Payment } from 'mercadopago';

// Configuramos MercadoPago con el Access Token
// Si no hay token en el .env, usamos un placeholder para evitar que rompa
const client = new MercadoPagoConfig({
  accessToken: process.env.MP_ACCESS_TOKEN || 'TEST-dummy-access-token',
  options: { timeout: 5000 }
});

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const payment = new Payment(client);

    // Creamos el pago en MercadoPago
    const response = await payment.create({
      body: {
        transaction_amount: body.transaction_amount || body.transactionAmount,
        token: body.token,
        description: body.description,
        installments: body.installments,
        payment_method_id: body.payment_method_id || body.paymentMethodId,
        issuer_id: body.issuer_id || body.issuerId,
        payer: {
          ...body.payer,
          email: body.payer.email
        }
      }
    });

    return NextResponse.json(response);
  } catch (error: any) {
    console.error('MercadoPago Error:', error);
    return NextResponse.json(
      { error: error.message || 'Error procesando el pago en MercadoPago' },
      { status: 400 }
    );
  }
}
