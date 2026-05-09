# Plan de Trabajo — TurnosPro SaaS
**Fecha:** 2026-04-26  
**Arquitectura:** 4 agentes especializados con comunicación multi-agente  
**Modo:** CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1

---

## Estado del proyecto actual

### Ya implementado
| Área | Estado | Notas |
|------|--------|-------|
| Auth (login/register/recovery) | Completo | Demo mode + Supabase |
| Página pública `/reservar` | Funcional | Falta pantalla resumen pre-pago |
| Dashboard admin (stats, agenda, clientes, pagos, config) | Estructura base | Datos mock, sin multi-tenancy |
| Calendar component | Completo | Reutilizable |
| Schema SQL (4 tablas base) | Parcial | Falta multi-tenancy, pagos, notificaciones |
| MercadoPago integración base | Parcial | Falta flujo completo con resumen |
| Estilos dark/gold | Completo | Coherente en toda la app |

### Problemas a corregir antes de continuar
1. **Schema no soporta multi-tenancy**: Las tablas no tienen `tenant_id`. Hay que agregar FK a una tabla `businesses`.
2. **RLS policies incompletas**: Las políticas actuales no aíslan datos por tenant.
3. **`business_settings` es singleton**: No puede manejar múltiples negocios.
4. **Tabla `professionals` tiene solo 1 entrada seed**: Necesita más datos.
5. **Falta tabla `payments`**: El dashboard de pagos usa datos mock.
6. **`/reservar` no asigna profesional automáticamente**: El flujo no selecciona profesional.
7. **El middleware de auth no existe**: Las rutas `/dashboard/*` no tienen protección real a nivel de middleware Next.js.
8. **`lucide-react` versión 1.8.0** — verificar compatibilidad con iconos usados.

---

## Arquitectura de 4 Agentes

### Agente 1 — Foundation & Database Architect
**Responsabilidad:** Todo lo relacionado con base de datos, esquema SQL, Supabase, políticas RLS y seed data.

**Tareas:**
- [ ] Rediseñar schema completo para multi-tenancy
  - Nueva tabla `businesses` (id, name, slug, plan, logo_url, primary_color, secondary_color, description, phone, address, niche, email, created_at)
  - Nueva tabla `plans` (id, name, price_monthly, max_professionals, features JSONB)
  - Nueva tabla `business_users` (business_id, user_id, role: admin|staff)
  - Nueva tabla `payments` (id, business_id, appointment_id, amount, status, mp_payment_id, created_at)
  - Nueva tabla `notification_settings` (business_id, confirm_whatsapp, remind_24h_whatsapp, remind_1h_whatsapp, confirm_email, created_at)
  - Nueva tabla `notification_logs` (id, business_id, appointment_id, type, channel, status, sent_at, error)
  - Agregar `tenant_id` (= `business_id`) a: `services`, `professionals`, `appointments`, `business_settings`
  - Agregar `payment_id` FK a `appointments`
  - Agregar `user_id` a `appointments` (cliente autenticado o null para reservas públicas)
- [ ] Actualizar políticas RLS para aislamiento total por tenant
- [ ] Actualizar seed data:
  - 3 planes (Básico $15.000, Pro $25.000, Premium $45.000)
  - 2 negocios demo
  - 3 profesionales por negocio
  - Horarios completos
- [ ] Crear función SQL `get_available_slots(date, professional_id, business_id)` para slots libres
- [ ] Crear función SQL para calcular MRR del super admin
- [ ] Documentar en CLAUDE.md las variables de entorno finales requeridas

**Archivos principales:** `supabase_seed.sql`, `src/lib/supabase.ts`

---

### Agente 2 — UI/UX & Frontend Developer
**Responsabilidad:** Todos los componentes React, páginas, CSS, experiencia de usuario, responsividad y branding multi-tenant.

**Tareas:**
- [ ] Corregir `/reservar`:
  - Agregar paso 0: selector de profesional (con foto, nombre, especialidad)
  - Pantalla de RESUMEN antes del pago (servicio, fecha, hora, profesional, precio en grande)
  - Integrar layout responsivo para celular (media queries completos)
  - Mostrar logo del negocio dinámicamente (branding por tenant)
- [ ] Mejorar dashboard — Sección DASHBOARD PRINCIPAL:
  - Cards: Ingresos del mes, Turnos esta semana, Tasa de asistencia
  - Lista "Turnos de hoy" con badges de color (verde/amarillo/rojo) y botones confirmar/cancelar
  - Gráfico de barras/heatmap con tendencia últimos 6 meses (recharts ya instalado)
- [ ] Dashboard — AGENDA SEMANAL:
  - Vista tipo calendario semanal (Lu-Sa, 09:00-18:00)
  - Bloques de color por tipo de servicio
  - Navegación semana anterior/siguiente
- [ ] Dashboard — CLIENTES:
  - Tabla con nombre, email, teléfono, cantidad de turnos, último turno
  - Buscador en tiempo real
  - Filtros por fecha/cantidad de turnos
- [ ] Dashboard — PAGOS:
  - Historial con filtros por fecha
  - Total ingresos del mes destacado
  - Botón de reembolso por fila
  - Badge de estado (pagado/reembolsado/fallido)
- [ ] Dashboard — CONFIGURACIÓN:
  - Tab: Servicios (agregar/editar/eliminar con modal)
  - Tab: Horarios (toggles por día, time pickers)
  - Tab: Negocio (nombre, logo upload, colores, redes sociales)
  - Tab: Pasarela de pago (MercadoPago credentials + selector de gateway alternativo)
- [ ] Dashboard — NOTIFICACIONES (nueva sección):
  - Toggles ON/OFF para cada tipo de notificación
  - Preview del mensaje de WhatsApp
  - Log de últimas notificaciones enviadas
- [ ] Registro de negocios (`/registro-negocio`):
  - Form: nombre negocio, email admin, contraseña, rubro/nicho, teléfono, dirección
  - Selección de plan (cards comparativas)
- [ ] Página de personalización de branding por tenant
- [ ] Super Admin panel (`/superadmin`):
  - Lista de negocios con plan, estado, MRR
  - Métricas: MRR total, negocios activos, churn rate mensual
  - Gráfico de crecimiento de negocios
- [ ] Página pública dinámica por tenant (`/[slug]` o subdominio)
- [ ] Middleware Next.js para protección de rutas y resolución de tenant

**Archivos principales:** `src/app/**`, `src/components/**`, `*.module.css`

---

### Agente 3 — Payments & Integrations Engineer
**Responsabilidad:** MercadoPago Checkout Bricks, flujo de pago completo, reembolsos, abstracción de gateways, y sistema de notificaciones WhatsApp/email.

**Tareas:**
- [ ] Flujo de pago completo en `/reservar`:
  - Paso: Selección → Resumen → Pago → Confirmación
  - Pantalla resumen: nombre servicio, fecha/hora, profesional, precio destacado
  - Formulario MercadoPago CardPayment Brick (tarjeta, vencimiento, CVC, nombre)
  - Logo MercadoPago visible para generar confianza
  - Manejo de éxito: confirmar turno en DB + mostrar número de confirmación
  - Manejo de error: mensaje claro + botón reintentar
- [ ] API route `/api/payments/create` — crear preferencia de pago MP
- [ ] API route `/api/payments/webhook` — webhook de MP para confirmar pago
- [ ] API route `/api/payments/refund` — procesar reembolso
- [ ] Abstracción de gateway:
  - Interface `PaymentGateway` con métodos: `createPayment`, `refund`, `getStatus`
  - Implementación `MercadoPagoGateway`
  - Implementación `ManualGateway` (para pagos en efectivo/transferencia)
  - Config por negocio para seleccionar gateway activo
- [ ] Sistema WhatsApp:
  - Evaluar y elegir API gratuita/económica (CallMeBot, UltraMsg free tier, o Twilio sandbox)
  - API route `/api/notifications/whatsapp` — envío de mensaje
  - Plantillas de mensajes: confirmación, recordatorio 24h, recordatorio 1h
  - Variables dinámicas: {nombre}, {fecha}, {hora}, {profesional}, {servicio}
- [ ] Sistema Email (backup):
  - Usar Resend (free tier 3000 emails/mes) o Nodemailer con SMTP
  - Plantillas HTML: confirmación, recordatorio
  - API route `/api/notifications/email`
- [ ] Cron jobs para recordatorios automáticos:
  - Job 24h antes: query appointments donde date = mañana AND status = confirmed
  - Job 1h antes: query appointments donde datetime entre ahora+55min y ahora+65min
  - Opciones: Vercel Cron (en vercel.json) o Supabase Edge Functions
- [ ] Guardar logs en tabla `notification_logs`
- [ ] Fallback automático: si WhatsApp falla → enviar email

**Archivos principales:** `src/app/api/payments/`, nuevo `src/app/api/notifications/`, nuevo `src/lib/payments.ts`, nuevo `src/lib/notifications.ts`

---

### Agente 4 — SaaS & Auth Platform Engineer
**Responsabilidad:** Arquitectura multi-tenant, registro de negocios, sistema de planes, middleware de tenant resolution, URLs únicas, super admin, y mejoras de autenticación.

**Tareas:**
- [ ] Middleware Next.js (`src/middleware.ts`):
  - Detectar tenant por subdominio (`negocio.dominio.com`) o path (`/negocio/slug`)
  - Inyectar `business_id` en headers para cada request
  - Proteger rutas `/dashboard/*` (redirect a `/login` si no auth)
  - Proteger `/superadmin` (solo rol super_admin)
- [ ] Flujo de registro de negocio:
  - Crear usuario Supabase Auth
  - Crear registro en `businesses`
  - Asignar plan seleccionado
  - Crear `business_users` con rol admin
  - Crear seed inicial de servicios y horarios para el negocio
  - Redirect al dashboard con tour de bienvenida
- [ ] Sistema de planes con feature flags:
  - Básico: solo agenda + reservas + 1 profesional, sin MP, sin WhatsApp
  - Pro: + MercadoPago + WhatsApp + 5 profesionales
  - Premium: + reportes avanzados + multi-sucursal + ilimitados
  - Middleware que bloquea features según plan activo
  - Componente `<PlanGate feature="whatsapp">` para UI condicional
- [ ] URLs únicas por negocio:
  - Opción A (path): `/r/[slug]` para página pública de reservas
  - Opción B (subdominio): header `X-Tenant-Slug` desde middleware
  - Resolver tenant en cada página usando el contexto
- [ ] Super Admin auth:
  - Tabla `super_admins` o campo `is_super_admin` en profiles
  - Ruta `/superadmin` completamente separada del dashboard regular
- [ ] Mejoras de autenticación:
  - Eliminar demo mode hardcoded (admin@turnospro.com / admin)
  - Supabase Auth real en todas las rutas
  - Manejo de sesión con refresh tokens
  - Página de onboarding post-registro
- [ ] Context providers:
  - `TenantContext` — business_id, slug, plan, branding actual
  - `AuthContext` — user, role, business_id
- [ ] Variables de entorno y documentación de deploy

**Archivos principales:** nuevo `src/middleware.ts`, nuevo `src/contexts/`, nuevas rutas de auth, `src/app/superadmin/`, `src/app/r/[slug]/`

---

## Orden de ejecución recomendado

```
Fase 1 (Fundación — Agente 1):
  └─ Nuevo schema SQL multi-tenant
  └─ RLS policies
  └─ Seed data completo

Fase 2 (Plataforma — Agente 4 + Agente 1 en paralelo):
  └─ Agente 4: Middleware, TenantContext, AuthContext, registro negocio
  └─ Agente 1: Funciones SQL auxiliares (slots disponibles, MRR)

Fase 3 (UI + Pagos — Agente 2 + Agente 3 en paralelo):
  └─ Agente 2: Dashboard completo, /reservar mejorado, branding
  └─ Agente 3: Flujo de pago, WhatsApp/email, cron jobs

Fase 4 (Integración — todos):
  └─ Conectar todas las partes
  └─ Testing de flujo completo (reserva → pago → notificación)
  └─ Build de producción + deploy config
```

---

## Dependencias a agregar

```bash
# Notificaciones email
npm install resend

# Validación de formularios
npm install zod react-hook-form @hookform/resolvers

# Upload de imágenes (logo negocio)
# Usar Supabase Storage (ya incluido en @supabase/supabase-js)

# Cron (solo si no se usa Vercel Cron)
# No agregar dependencia extra — usar Vercel Cron via vercel.json
```

---

## Notas técnicas importantes

- **WhatsApp API gratis**: CallMeBot (límite bajo) o UltraMsg (free tier 500 msg/mes). Para producción real usar Twilio o Meta Business API.
- **Cron jobs**: Vercel Cron permite 1 job en el free tier. Para recordatorios 24h y 1h usar 2 jobs o combinarlos en uno que chequee ambas condiciones.
- **Subdominio en local dev**: Usar `/r/[slug]` como path para evitar configuración compleja de DNS local.
- **MercadoPago Checkout Bricks**: Requiere `@mercadopago/sdk-react` (ya instalado). El brick CardPayment ya está integrado parcialmente en `/reservar`.
- **Multi-tenant con Supabase RLS**: Cada query debe incluir el `business_id` del tenant actual. Las políticas RLS verifican `auth.uid()` contra `business_users`.
