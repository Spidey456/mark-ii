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

**Emails → Templates.** Solo se modifican **dos** plantillas: _Confirm signup_ y _Reset
Password_. Las demás (_Magic Link_, _Change Email Address_, _Invite user_, _Reauthentication_)
la app no las usa y se dejan como están.

Los enlaces llevan a `/auth/confirm` con `token_hash`: así funcionan aunque abras el correo
en otro dispositivo. `{{ .RedirectTo }}` vale `SITE_URL/auth/confirm` (lo envía la app), así
que la misma plantilla sirve en tu computadora y en producción. Requisito: esa dirección
debe estar permitida en _Redirect URLs_; si no, Supabase usa el _Site URL_ sin la ruta y el
enlace no llega a `/auth/confirm`.

_Confirm signup_ — Subject: `Confirm your email for Mark II` — Body:

```html
<h2>Confirm your email</h2>
<p>
  Tap the button below to confirm your email and start setting up your Mark II
  space.
</p>
<p>
  <a
    href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email"
    style="display:inline-block;padding:12px 24px;border-radius:999px;background:#5B4CF0;color:#ffffff;font-weight:600;text-decoration:none"
  >
    Confirm my email
  </a>
</p>
<p>If you didn't sign up for Mark II, you can ignore this email.</p>
```

_Reset Password_ — Subject: `Reset your Mark II password` — Body:

```html
<h2>Reset your password</h2>
<p>
  Someone asked to reset the password for your Mark II account. If it was you,
  tap the button below to choose a new one.
</p>
<p>
  <a
    href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery"
    style="display:inline-block;padding:12px 24px;border-radius:999px;background:#5B4CF0;color:#ffffff;font-weight:600;text-decoration:none"
  >
    Choose a new password
  </a>
</p>
<p>
  If you didn't ask for this, ignore this email — your password won't change.
</p>
```

Cada enlace sirve **una sola vez**. Su duración la define _Email OTP Expiration_ en
Authentication → Sign In / Providers → Email.

**Correo: SMTP propio o el de Supabase.** El servicio de correo incluido en Supabase es solo
para pruebas: **entrega únicamente a direcciones que son miembros de tu organización en
Supabase** y tiene un límite muy bajo de correos por hora (el valor actual está en
Authentication → Rate Limits). Para la Fase 1 basta: regístrate con el mismo correo con el que
entras a Supabase. Para que otras personas se registren hace falta SMTP propio (Fase 5, o
antes si quieres invitar a alguien a probar). El login con Google no envía correos.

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
