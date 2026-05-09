import { supabaseServer as supabase } from '@/lib/supabase';
import type { NotificationSettings } from '@/lib/supabase';

export type NotificationData = {
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  professionalName: string;
  serviceName: string;
  date: string;
  time: string;
  businessName: string;
};

export type NotificationType = 'confirmation' | 'reminder_24h' | 'reminder_1h';

export type NotificationResult = {
  whatsapp: { sent: boolean; error?: string };
  email: { sent: boolean; error?: string };
};

function buildMessage(type: NotificationType, data: NotificationData, custom?: string | null): string {
  if (custom) {
    return custom
      .replace('{clientName}', data.clientName)
      .replace('{date}', data.date)
      .replace('{time}', data.time)
      .replace('{professionalName}', data.professionalName)
      .replace('{serviceName}', data.serviceName)
      .replace('{businessName}', data.businessName);
  }

  switch (type) {
    case 'confirmation':
      return `¡Hola ${data.clientName}! Tu turno fue confirmado ✅\n📅 ${data.date} a las ${data.time} hs\n👨‍⚕️ ${data.professionalName}\n💊 ${data.serviceName}\n¡Te esperamos en ${data.businessName}!`;
    case 'reminder_24h':
      return `Recordatorio 🔔: Tu turno es MAÑANA ${data.date} a las ${data.time} hs con ${data.professionalName} en ${data.businessName}. Respondé CANCELAR si no podés asistir.`;
    case 'reminder_1h':
      return `Tu turno es en 1 HORA ⏰: ${data.time} hs con ${data.professionalName}. ¡Te esperamos en ${data.businessName}!`;
  }
}

function getEmailSubject(type: NotificationType, businessName: string): string {
  switch (type) {
    case 'confirmation':
      return `✅ Turno confirmado en ${businessName}`;
    case 'reminder_24h':
      return `🔔 Recordatorio: tu turno es mañana en ${businessName}`;
    case 'reminder_1h':
      return `⏰ Tu turno es en 1 hora — ${businessName}`;
  }
}

function buildEmailHtml(type: NotificationType, data: NotificationData): string {
  const title = type === 'confirmation'
    ? '¡Turno Confirmado!'
    : type === 'reminder_24h'
    ? 'Recordatorio: Tu Turno es Mañana'
    : 'Tu Turno es en 1 Hora';

  const icon = type === 'confirmation' ? '✅' : type === 'reminder_24h' ? '🔔' : '⏰';

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#0D0D0D;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#0D0D0D;padding:40px 20px;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color:#1a1a1a;border-radius:12px;overflow:hidden;max-width:600px;width:100%;">
          <tr>
            <td style="background-color:#1a1a1a;padding:32px 40px;border-bottom:2px solid #e4c69a;text-align:center;">
              <span style="font-size:48px;">${icon}</span>
              <h1 style="color:#e4c69a;margin:16px 0 0;font-size:24px;font-weight:700;">${title}</h1>
              <p style="color:#888;margin:8px 0 0;font-size:14px;">${data.businessName}</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;">
              <p style="color:#ccc;font-size:16px;margin:0 0 24px;">Hola <strong style="color:#e4c69a;">${data.clientName}</strong>,</p>
              <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#111;border-radius:8px;overflow:hidden;">
                <tr>
                  <td style="padding:20px 24px;border-bottom:1px solid #222;">
                    <span style="color:#888;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Fecha</span>
                    <p style="color:#fff;font-size:18px;font-weight:600;margin:4px 0 0;">📅 ${data.date}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:20px 24px;border-bottom:1px solid #222;">
                    <span style="color:#888;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Hora</span>
                    <p style="color:#fff;font-size:18px;font-weight:600;margin:4px 0 0;">🕐 ${data.time} hs</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:20px 24px;border-bottom:1px solid #222;">
                    <span style="color:#888;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Profesional</span>
                    <p style="color:#fff;font-size:16px;font-weight:600;margin:4px 0 0;">👨‍⚕️ ${data.professionalName}</p>
                  </td>
                </tr>
                <tr>
                  <td style="padding:20px 24px;">
                    <span style="color:#888;font-size:12px;text-transform:uppercase;letter-spacing:1px;">Servicio</span>
                    <p style="color:#fff;font-size:16px;font-weight:600;margin:4px 0 0;">💊 ${data.serviceName}</p>
                  </td>
                </tr>
              </table>
              <p style="color:#888;font-size:13px;margin:24px 0 0;text-align:center;">
                Si necesitás cancelar o reprogramar, contactanos con anticipación.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 40px;background-color:#111;text-align:center;border-top:1px solid #222;">
              <p style="color:#555;font-size:12px;margin:0;">
                Este email fue enviado por <strong style="color:#e4c69a;">TurnosPro</strong>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendWhatsApp(
  phone: string,
  message: string,
  apiKey: string,
): Promise<{ sent: boolean; error?: string }> {
  try {
    const encodedMessage = encodeURIComponent(message);
    const cleanPhone = phone.replace(/\D/g, '');
    const url = `https://api.callmebot.com/whatsapp.php?phone=${cleanPhone}&text=${encodedMessage}&apikey=${apiKey}`;

    const response = await fetch(url, { method: 'GET' });

    if (!response.ok) {
      return { sent: false, error: `CallMeBot HTTP ${response.status}` };
    }

    const text = await response.text();
    if (text.toLowerCase().includes('error') || text.toLowerCase().includes('wrong')) {
      return { sent: false, error: text.substring(0, 200) };
    }

    return { sent: true };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'Unknown error';
    return { sent: false, error: errMsg };
  }
}

async function sendEmail(
  to: string,
  subject: string,
  html: string,
  from: string,
): Promise<{ sent: boolean; error?: string }> {
  try {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return { sent: false, error: 'RESEND_API_KEY not configured' };
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        html,
      }),
    });

    if (!response.ok) {
      const errBody = await response.json() as Record<string, unknown>;
      return {
        sent: false,
        error: (errBody.message as string) || `Resend HTTP ${response.status}`,
      };
    }

    return { sent: true };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : 'Unknown error';
    return { sent: false, error: errMsg };
  }
}

async function logNotification(params: {
  businessId: string;
  appointmentId: string;
  type: NotificationType;
  channel: 'whatsapp' | 'email';
  recipient: string;
  status: 'sent' | 'failed';
  errorMessage?: string;
}): Promise<void> {
  const { error } = await supabase.from('notification_logs').insert({
    business_id: params.businessId,
    appointment_id: params.appointmentId,
    type: params.type,
    channel: params.channel,
    recipient: params.recipient,
    status: params.status,
    error_message: params.errorMessage || null,
    sent_at: params.status === 'sent' ? new Date().toISOString() : null,
  });

  if (error) {
    console.error('Failed to log notification:', error);
  }
}

function isTypeEnabled(
  type: NotificationType,
  channel: 'whatsapp' | 'email',
  settings: NotificationSettings,
): boolean {
  if (channel === 'whatsapp') {
    switch (type) {
      case 'confirmation': return settings.confirm_whatsapp;
      case 'reminder_24h': return settings.remind_24h_whatsapp;
      case 'reminder_1h': return settings.remind_1h_whatsapp;
    }
  }
  if (channel === 'email') {
    switch (type) {
      case 'confirmation': return settings.confirm_email;
      case 'reminder_24h': return settings.remind_24h_email;
      case 'reminder_1h': return false;
    }
  }
  return false;
}

function getCustomMessage(type: NotificationType, settings: NotificationSettings): string | null {
  switch (type) {
    case 'confirmation': return settings.custom_confirm_msg;
    case 'reminder_24h': return settings.custom_24h_msg;
    case 'reminder_1h': return settings.custom_1h_msg;
  }
}

export async function sendNotification(
  type: NotificationType,
  data: NotificationData,
  settings: NotificationSettings,
  appointmentId: string,
  businessId: string,
): Promise<NotificationResult> {
  const result: NotificationResult = {
    whatsapp: { sent: false, error: 'disabled' },
    email: { sent: false, error: 'disabled' },
  };

  const whatsappEnabled = isTypeEnabled(type, 'whatsapp', settings);
  const emailEnabled = isTypeEnabled(type, 'email', settings);

  const customMsg = getCustomMessage(type, settings);
  const message = buildMessage(type, data, customMsg);

  if (whatsappEnabled && settings.whatsapp_api_key) {
    const whatsappResult = await sendWhatsApp(data.clientPhone, message, settings.whatsapp_api_key);
    result.whatsapp = whatsappResult;

    await logNotification({
      businessId,
      appointmentId,
      type,
      channel: 'whatsapp',
      recipient: data.clientPhone,
      status: whatsappResult.sent ? 'sent' : 'failed',
      errorMessage: whatsappResult.error,
    });

    if (!whatsappResult.sent && emailEnabled) {
      const subject = getEmailSubject(type, data.businessName);
      const html = buildEmailHtml(type, data);
      const from = settings.email_from || 'TurnosPro <noreply@turnospro.app>';
      const emailResult = await sendEmail(data.clientEmail, subject, html, from);
      result.email = emailResult;

      await logNotification({
        businessId,
        appointmentId,
        type,
        channel: 'email',
        recipient: data.clientEmail,
        status: emailResult.sent ? 'sent' : 'failed',
        errorMessage: emailResult.error,
      });

      return result;
    }
  }

  if (emailEnabled) {
    const subject = getEmailSubject(type, data.businessName);
    const html = buildEmailHtml(type, data);
    const from = settings.email_from || 'TurnosPro <noreply@turnospro.app>';
    const emailResult = await sendEmail(data.clientEmail, subject, html, from);
    result.email = emailResult;

    await logNotification({
      businessId,
      appointmentId,
      type,
      channel: 'email',
      recipient: data.clientEmail,
      status: emailResult.sent ? 'sent' : 'failed',
      errorMessage: emailResult.error,
    });
  }

  return result;
}
