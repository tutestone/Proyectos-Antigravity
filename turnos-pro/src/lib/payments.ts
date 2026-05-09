import { MercadoPagoConfig, Payment as MPPayment } from 'mercadopago';

export type CreatePaymentParams = {
  amount: number;
  currency: string;
  description: string;
  payerEmail: string;
  cardFormData: Record<string, unknown>;
  businessId: string;
};

export type PaymentResult = {
  success: boolean;
  gatewayPaymentId: string | null;
  status: 'approved' | 'rejected' | 'pending';
  statusDetail: string;
  rawResponse: Record<string, unknown>;
};

export type RefundResult = {
  success: boolean;
  refundId: string | null;
  error?: string;
};

export type PaymentStatusResult = {
  status: 'approved' | 'rejected' | 'pending' | 'refunded' | 'cancelled';
  statusDetail: string;
  rawResponse: Record<string, unknown>;
};

export interface PaymentGateway {
  createPayment(params: CreatePaymentParams): Promise<PaymentResult>;
  refundPayment(gatewayPaymentId: string, amount: number): Promise<RefundResult>;
  getPaymentStatus(gatewayPaymentId: string): Promise<PaymentStatusResult>;
}

class MercadoPagoGateway implements PaymentGateway {
  private client: MercadoPagoConfig;
  private accessToken: string;

  constructor(accessToken: string) {
    this.accessToken = accessToken;
    this.client = new MercadoPagoConfig({
      accessToken,
      options: { timeout: 10000 },
    });
  }

  async createPayment(params: CreatePaymentParams): Promise<PaymentResult> {
    try {
      const payment = new MPPayment(this.client);
      const { cardFormData, amount, description, payerEmail } = params;

      const response = await payment.create({
        body: {
          transaction_amount: amount,
          token: cardFormData.token as string,
          description,
          installments: (cardFormData.installments as number) || 1,
          payment_method_id: cardFormData.payment_method_id as string,
          issuer_id: cardFormData.issuer_id as number | undefined,
          payer: {
            email: payerEmail,
            identification: cardFormData.payer
              ? (cardFormData.payer as Record<string, unknown>).identification as { type: string; number: string } | undefined
              : undefined,
          },
        },
      });

      const raw = response as unknown as Record<string, unknown>;
      const mpStatus = raw.status as string;

      let normalizedStatus: 'approved' | 'rejected' | 'pending' = 'pending';
      if (mpStatus === 'approved') normalizedStatus = 'approved';
      else if (mpStatus === 'rejected') normalizedStatus = 'rejected';

      return {
        success: normalizedStatus === 'approved',
        gatewayPaymentId: raw.id ? String(raw.id) : null,
        status: normalizedStatus,
        statusDetail: (raw.status_detail as string) || '',
        rawResponse: raw,
      };
    } catch (error) {
      console.error('MercadoPago createPayment error:', error);
      const errMsg = error instanceof Error ? error.message : 'Unknown error';
      return {
        success: false,
        gatewayPaymentId: null,
        status: 'rejected',
        statusDetail: errMsg,
        rawResponse: { error: errMsg },
      };
    }
  }

  async refundPayment(gatewayPaymentId: string, amount: number): Promise<RefundResult> {
    try {
      const response = await fetch(
        `https://api.mercadopago.com/v1/payments/${gatewayPaymentId}/refunds`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ amount }),
        }
      );

      if (!response.ok) {
        const errBody = await response.json() as Record<string, unknown>;
        return {
          success: false,
          refundId: null,
          error: (errBody.message as string) || `HTTP ${response.status}`,
        };
      }

      const data = await response.json() as Record<string, unknown>;
      return {
        success: true,
        refundId: data.id ? String(data.id) : null,
      };
    } catch (error) {
      console.error('MercadoPago refundPayment error:', error);
      const errMsg = error instanceof Error ? error.message : 'Unknown error';
      return { success: false, refundId: null, error: errMsg };
    }
  }

  async getPaymentStatus(gatewayPaymentId: string): Promise<PaymentStatusResult> {
    try {
      const payment = new MPPayment(this.client);
      const response = await payment.get({ id: gatewayPaymentId });
      const raw = response as unknown as Record<string, unknown>;
      const mpStatus = raw.status as string;

      let normalizedStatus: PaymentStatusResult['status'] = 'pending';
      if (mpStatus === 'approved') normalizedStatus = 'approved';
      else if (mpStatus === 'rejected') normalizedStatus = 'rejected';
      else if (mpStatus === 'refunded') normalizedStatus = 'refunded';
      else if (mpStatus === 'cancelled') normalizedStatus = 'cancelled';

      return {
        status: normalizedStatus,
        statusDetail: (raw.status_detail as string) || '',
        rawResponse: raw,
      };
    } catch (error) {
      console.error('MercadoPago getPaymentStatus error:', error);
      return {
        status: 'pending',
        statusDetail: 'error fetching status',
        rawResponse: {},
      };
    }
  }
}

class ManualGateway implements PaymentGateway {
  async createPayment(_params: CreatePaymentParams): Promise<PaymentResult> {
    const id = `MANUAL-${Date.now()}`;
    return {
      success: true,
      gatewayPaymentId: id,
      status: 'approved',
      statusDetail: 'manual_payment',
      rawResponse: { id, method: 'manual' },
    };
  }

  async refundPayment(_gatewayPaymentId: string, _amount: number): Promise<RefundResult> {
    return {
      success: true,
      refundId: `REFUND-MANUAL-${Date.now()}`,
    };
  }

  async getPaymentStatus(_gatewayPaymentId: string): Promise<PaymentStatusResult> {
    return {
      status: 'approved',
      statusDetail: 'manual_payment',
      rawResponse: {},
    };
  }
}

export function getPaymentGateway(gateway: string, accessToken: string): PaymentGateway {
  switch (gateway) {
    case 'mercadopago':
      return new MercadoPagoGateway(accessToken);
    case 'manual':
      return new ManualGateway();
    default:
      return new ManualGateway();
  }
}
