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
| `SITE_URL`                 | `http://localhost:3000` en tu computadora (en Vercel no hace falta: ver sección 5)        |

## 3. Autenticación (Authentication → …)

**Sign In / Providers → Email**

- _Enable email provider_: activado. _Confirm email_: **activado**.
- _Minimum password length_: **8** (igual que la app).
- _Allow new users to sign up_: **activado** (Mark II es para cualquiera).

**URL Configuration**

- _Site URL_: `http://localhost:3000` (cambiará a la dirección de Vercel al publicar; sección 5).
- _Redirect URLs_ — agrega estas dos:
  - `http://localhost:3000/**`
  - `http://192.168.1.15:3000/**` (para probar desde el celular)

**Emails → Templates: no hace falta cambiar nada.** La app funciona con las plantillas por
defecto de Supabase (`{{ .ConfirmationURL }}`). En proyectos gratuitos, Supabase no permite
editarlas sin SMTP propio.

Cómo funciona con las plantillas por defecto:

1. El enlace del correo abre `https://<proyecto>.supabase.co/auth/v1/verify?...`. Supabase
   verifica el token **ahí mismo** (en el registro, el correo queda confirmado en este paso).
2. Supabase redirige a la app con `?code=…`: a `/auth/confirm` (registro) o a
   `/auth/recover` (recuperar contraseña). Ambas rutas están cubiertas por `http://localhost:3000/**`.
3. La app cambia el `code` por una sesión con **PKCE**: solo funciona si trae el secreto que
   quedó en una cookie del navegador donde pediste el correo. Un enlace interceptado no sirve
   en otro navegador.

| Abres el enlace…                | Registro                                                  | Recuperar contraseña                         |
| ------------------------------- | --------------------------------------------------------- | -------------------------------------------- |
| En el mismo navegador           | Sesión abierta → bienvenida                               | Sesión abierta → elegir nueva contraseña     |
| En otro navegador o dispositivo | El correo ya quedó confirmado → aviso para iniciar sesión | Aviso: pedir el enlace desde ese dispositivo |
| Vencido o ya usado              | Aviso de enlace vencido                                   | Aviso de enlace vencido                      |

**Con SMTP propio (más adelante)** se pueden personalizar las plantillas para que los enlaces
funcionen en cualquier dispositivo; las rutas ya aceptan ese formato (`token_hash`):

- _Confirm signup_: `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email`
- _Reset Password_: `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery`

**Correo: SMTP propio o el de Supabase.** El servicio de correo incluido en Supabase es solo
para pruebas: **entrega únicamente a direcciones que son miembros de tu organización en
Supabase** y tiene un límite muy bajo de correos por hora (el valor actual está en
Authentication → Rate Limits). Para la Fase 1 basta: regístrate con el mismo correo con el que
entras a Supabase. Para que otras personas se registren hace falta SMTP propio. El login con
Google no envía correos.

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

## 5. Publicar en Vercel

1. vercel.com → **Add New → Project** → importa `mark-ii` desde GitHub. Si no aparece:
   _Configure GitHub App_ → dale acceso a ese repositorio.
2. Framework: **Next.js** (lo detecta solo). No cambies los comandos de build.
3. **Environment Variables**: copia estas tres desde tu `.env.local`:
   - `DATABASE_URL` (transaction pooler, 6543)
   - `SUPABASE_URL`
   - `SUPABASE_PUBLISHABLE_KEY`

   **No** agregues `DIRECT_URL`, que solo usan las migraciones desde tu computadora. Tampoco
   hace falta `SITE_URL`: en Vercel la app toma sola su dirección de producción. Agrégala solo
   si algún día usas un dominio propio.

4. **Deploy.** La región de las funciones ya está fijada en `vercel.json`: `cle1`
   (Cleveland), junto a la base en Ohio (`us-east-2`).
5. En **Supabase → Authentication → URL Configuration**:
   - _Site URL_: `https://<tu-app>.vercel.app`
   - _Redirect URLs_: agrega `https://<tu-app>.vercel.app/**` y conserva las de `localhost`,
     para que tu computadora siga funcionando.

## 6. Antes de abrirla al público (Fase 5)

- **SMTP propio** (por ejemplo, Resend): el correo de Supabase gratuito envía muy pocos
  mensajes por hora; sirve para probar, no para usuarios reales.
- Publicar la pantalla de consentimiento de Google (salir del modo _Testing_).
- Plantillas de correo con la marca definitiva.
