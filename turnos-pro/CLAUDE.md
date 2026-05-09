# TurnosPro — CLAUDE.md

## Proyecto
SaaS multi-tenant de reserva de turnos online. Stack: Next.js 16 (App Router), React 19, TypeScript, Supabase (PostgreSQL + Auth), MercadoPago Checkout Bricks, WhatsApp API.

## Estructura
- `src/app/` — páginas con App Router
- `src/components/` — componentes reutilizables
- `src/lib/supabase.ts` — cliente Supabase
- `supabase_seed.sql` — esquema y seed de base de datos
- `.env.local` — credenciales (no commitear)

## Convenciones
- CSS Modules para estilos scoped (*.module.css)
- Tema: fondo `#0D0D0D`, acento dorado `#e4c69a`, cards `#1a1a1a`
- Alias de path: `@/*` → `./src/*`
- Fallback a mock data cuando Supabase no está configurado

## Comandos
```bash
npm run dev    # dev server en localhost:3000
npm run build  # build de producción
npm run lint   # eslint
```

## Estado actual (2026-04-26)
Lo que ya existe: auth (login/register/recovery), página pública /reservar con MercadoPago, dashboard con stats/agenda/clientes/pagos/config, Calendar component, schema SQL con 4 tablas base.

Lo que falta: multi-tenancy, WhatsApp notifications, SaaS plans, super admin, tenant branding, payment summary screen, notification logs.

## Variables de entorno requeridas
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_MP_PUBLIC_KEY=
MP_ACCESS_TOKEN=
WHATSAPP_API_KEY=
WHATSAPP_API_URL=
```
