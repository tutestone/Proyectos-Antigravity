import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder.supabase.co';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-key';

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);

// Untyped client for server-side API routes (avoids Database generic constraints)
export const supabaseServer = createClient(supabaseUrl, supabaseAnonKey);

// =============================================
// DATABASE TYPES
// =============================================

export type Database = {
  public: {
    Tables: {
      plans: { Row: Plan; Insert: PlanInsert; Update: Partial<PlanInsert> };
      businesses: { Row: Business; Insert: BusinessInsert; Update: Partial<BusinessInsert> };
      profiles: { Row: Profile; Insert: ProfileInsert; Update: Partial<ProfileInsert> };
      business_users: { Row: BusinessUser; Insert: BusinessUserInsert; Update: Partial<BusinessUserInsert> };
      business_settings: { Row: BusinessSettings; Insert: BusinessSettingsInsert; Update: Partial<BusinessSettingsInsert> };
      services: { Row: Service; Insert: ServiceInsert; Update: Partial<ServiceInsert> };
      professionals: { Row: Professional; Insert: ProfessionalInsert; Update: Partial<ProfessionalInsert> };
      appointments: { Row: Appointment; Insert: AppointmentInsert; Update: Partial<AppointmentInsert> };
      payments: { Row: Payment; Insert: PaymentInsert; Update: Partial<PaymentInsert> };
      notification_settings: { Row: NotificationSettings; Insert: NotificationSettingsInsert; Update: Partial<NotificationSettingsInsert> };
      notification_logs: { Row: NotificationLog; Insert: NotificationLogInsert; Update: Partial<NotificationLogInsert> };
    };
  };
};

export type Plan = {
  id: string;
  name: string;
  price_monthly: number;
  max_professionals: number;
  features: PlanFeatures;
  is_active: boolean;
  created_at: string;
};
export type PlanInsert = Omit<Plan, 'id' | 'created_at'>;

export type PlanFeatures = {
  agenda: boolean;
  reservas: boolean;
  mercadopago: boolean;
  whatsapp: boolean;
  multi_sucursal: boolean;
  reportes_avanzados: boolean;
};

export type Business = {
  id: string;
  slug: string;
  name: string;
  niche: string | null;
  email: string;
  phone: string | null;
  address: string | null;
  logo_url: string | null;
  primary_color: string;
  secondary_color: string;
  description: string | null;
  instagram_url: string | null;
  facebook_url: string | null;
  website_url: string | null;
  plan_id: string | null;
  plan_expires_at: string | null;
  is_active: boolean;
  created_at: string;
};
export type BusinessInsert = Omit<Business, 'id' | 'created_at'>;

export type Profile = {
  id: string;
  full_name: string | null;
  email: string | null;
  is_super_admin: boolean;
  created_at: string;
};
export type ProfileInsert = Omit<Profile, 'created_at'>;

export type BusinessUser = {
  id: string;
  business_id: string;
  user_id: string;
  role: 'admin' | 'staff';
  created_at: string;
};
export type BusinessUserInsert = Omit<BusinessUser, 'id' | 'created_at'>;

export type WorkingHours = {
  [dayNum: string]: { start: string; end: string; active: boolean };
};

export type BusinessSettings = {
  id: string;
  business_id: string;
  working_hours: WorkingHours;
  payment_gateway: 'mercadopago' | 'manual' | 'stripe';
  mp_public_key: string | null;
  mp_access_token: string | null;
  created_at: string;
};
export type BusinessSettingsInsert = Omit<BusinessSettings, 'id' | 'created_at'>;

export type Service = {
  id: string;
  business_id: string;
  name: string;
  duration: number;
  price: number;
  description: string | null;
  is_active: boolean;
  created_at: string;
};
export type ServiceInsert = Omit<Service, 'id' | 'created_at'>;

export type Professional = {
  id: string;
  business_id: string;
  name: string;
  specialty: string;
  photo_url: string | null;
  bio: string | null;
  is_active: boolean;
  created_at: string;
};
export type ProfessionalInsert = Omit<Professional, 'id' | 'created_at'>;

export type AppointmentStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'no_show';

export type Appointment = {
  id: string;
  business_id: string;
  service_id: string | null;
  professional_id: string | null;
  date: string;
  time: string;
  client_name: string;
  client_email: string;
  client_phone: string;
  client_user_id: string | null;
  status: AppointmentStatus;
  notes: string | null;
  payment_id: string | null;
  created_at: string;
};
export type AppointmentInsert = Omit<Appointment, 'id' | 'created_at'>;

export type PaymentStatus = 'pending' | 'approved' | 'rejected' | 'refunded' | 'cancelled';

export type Payment = {
  id: string;
  business_id: string;
  appointment_id: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  gateway: string;
  gateway_payment_id: string | null;
  gateway_response: Record<string, unknown> | null;
  refunded_at: string | null;
  refund_id: string | null;
  created_at: string;
};
export type PaymentInsert = Omit<Payment, 'id' | 'created_at'>;

export type NotificationSettings = {
  id: string;
  business_id: string;
  confirm_whatsapp: boolean;
  remind_24h_whatsapp: boolean;
  remind_1h_whatsapp: boolean;
  confirm_email: boolean;
  remind_24h_email: boolean;
  whatsapp_provider: string | null;
  whatsapp_api_key: string | null;
  email_from: string | null;
  custom_confirm_msg: string | null;
  custom_24h_msg: string | null;
  custom_1h_msg: string | null;
  created_at: string;
};
export type NotificationSettingsInsert = Omit<NotificationSettings, 'id' | 'created_at'>;

export type NotificationLog = {
  id: string;
  business_id: string;
  appointment_id: string | null;
  type: 'confirmation' | 'reminder_24h' | 'reminder_1h';
  channel: 'whatsapp' | 'email';
  recipient: string;
  status: 'pending' | 'sent' | 'failed' | 'read';
  error_message: string | null;
  sent_at: string | null;
  created_at: string;
};
export type NotificationLogInsert = Omit<NotificationLog, 'id' | 'created_at'>;

// Helpers con joins comunes
export type AppointmentWithRelations = Appointment & {
  service?: Service | null;
  professional?: Professional | null;
  payment?: Payment | null;
};

export type BusinessWithPlan = Business & {
  plan?: Plan | null;
};
