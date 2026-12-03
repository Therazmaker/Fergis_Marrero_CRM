# ✨ Fergis Marrero — Astrología & Tarot CRM

CRM personal y PWA instalable para gestionar las consultas, clientes, agenda, seguimiento y contabilidad de los servicios de **Astrología y Tarot de Fergis Marrero**.

## Stack
- **Next.js 14** (App Router) + React 18 + TypeScript
- **Tailwind CSS** con la paleta oficial de Fergis Marrero (`#8F263D`, `#79543B`, `#77764B`, `#E8D8C3`, `#FFF5B8`, `#F4D6DC`)
- **Supabase** (PostgreSQL + Auth)
- **PWA** con soporte offline y sincronización automática

## Configuración rápida

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Copiar `.env.example` a `.env.local` y completar las credenciales de Supabase:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Ejecutar `supabase/schema.sql` en el **SQL Editor** de tu proyecto de Supabase.
4. Correr en desarrollo:
   ```bash
   npm run dev
   ```
