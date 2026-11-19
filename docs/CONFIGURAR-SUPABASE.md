# Configurar Supabase para Mark II

Mark II usa un proyecto de Supabase **nuevo** (no el de Mis finanzas). Las claves nunca pasan
por el chat: las copias tú a `.env.local`.

## 1. Crear el proyecto

1. supabase.com → **New project** → nombre `mark-ii`, región **East US (North Virginia)**.
2. Contraseña de la base: usa **Generate a password** (solo letras y números) y guárdala.

## 2. Variables en `.env.local`

En la carpeta `mark-ii`: `Copy-Item .env.example .env.local` y `notepad .env.local`.

| Variable                   | Dónde está                                                                                |
| -------------------------- | ----------------------------------------------------------------------------------------- |
| `DATABASE_URL`             | Botón **Connect** → _Transaction pooler_ (puerto 6543), con tu contraseña                 |
| `DIRECT_URL`               | Botón **Connect** → _Session pooler_ (puerto 5432), con tu contraseña                     |
| `SUPABASE_URL`             | Project Settings → Data API → _Project URL_                                               |
| `SUPABASE_PUBLISHABLE_KEY` | Project Settings → API Keys → _Publishable key_ (`sb_publishable_…`). **Nunca la secret** |
| `SITE_URL`                 | Déjala en `http://localhost:3000` por ahora                                               |

## 3. Autenticación (Authentication → …)

**Sign In / Providers → Email**

- _Enable email provider_: activado. _Confirm email_: **activado**.
- _Minimum password length_: **8** (igual que la app).
- _Allow new users to sign up_: **activado** (Mark II es para cualquiera).

**URL Configuration**

- _Site URL_: `http://localhost:3000` (cambiará a la dirección de Vercel al publicar).
- _Redirect URLs_ — agrega estas dos:
  - `http://localhost:3000/**`
  - `http://192.168.1.15:3000/**` (para probar desde el celular)

**Emails → Templates.** Los enlaces deben llevar a `/auth/confirm` con `token_hash`: así
funcionan aunque abras el correo en otro dispositivo. Reemplaza el enlace de dos plantillas:

_Confirm signup_ — el `href` del enlace:

```
{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email
```

_Reset password_ — el `href` del enlace:

```
{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery
```

(La app envía `RedirectTo` = `SITE_URL/auth/confirm`, así que sirve igual en tu computadora
y en producción.)

## 4. Google (Continuar con Google)

**En Google Cloud** (console.cloud.google.com):

1. Crea un proyecto (`mark-ii`).
2. **APIs & Services → OAuth consent screen**: tipo _External_; nombre de la app, tu correo de
   soporte. En _Audience_, mientras pruebas, agrégate como _test user_.
3. **Credentials → Create credentials → OAuth client ID** → tipo _Web application_.
   - _Authorized redirect URIs_: `https://<tu-proyecto>.supabase.co/auth/v1/callback`
     (el valor exacto aparece en Supabase, en el paso siguiente).
4. Copia el _Client ID_ y el _Client secret_.

**En Supabase**: Authentication → Sign In / Providers → **Google** → activar, pegar el
_Client ID_ y el _Client secret_ → Save.

## 5. Antes de abrirla al público (Fase 5)

- **SMTP propio** (por ejemplo, Resend): el correo de Supabase gratuito envía muy pocos
  mensajes por hora; sirve para probar, no para usuarios reales.
- Publicar la pantalla de consentimiento de Google (salir del modo _Testing_).
- Plantillas de correo con la marca definitiva.
