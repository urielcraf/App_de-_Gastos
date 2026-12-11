# Mis gastos

App para registrar gastos al instante y entender en qué se va el dinero.

- **Voz (acción principal):** «gasté 250 en el Walmart de despensa con tarjeta». Entiende montos dichos con palabras, «ayer», «el sábado», «el 5 de diciembre», la forma de pago y varios gastos en una frase («150 de tacos y 30 de refresco»).
- **Texto:** lo mismo, escrito.
- **Foto del ticket:** lee el total, la fecha y la tienda en el propio teléfono (Tesseract, sin APIs de pago) y guarda la foto.
- **Lugares:** súper, tianguis, mercado, tienda, farmacia, gasolinera… se crean solos al mencionarlos.
- **Aprende:** cuando corriges una categoría, liga las palabras del concepto a esa categoría para la próxima vez.
- **Resumen:** total del mes contra el mes pasado, en qué gastas, qué días gastas más, dónde compras más y cómo pagas.

## Acceso

Sin correo ni contraseña: la app entra sola con el acceso anónimo de Supabase. Cada dispositivo tiene su cuenta privada; si se borran los datos del navegador, se pierde el acceso a esos gastos. Requiere activar **Authentication → Sign In / Providers → Allow anonymous sign-ins**.

## Stack

Next.js 16 · React 19 · Tailwind 4 · Supabase (Auth, Postgres con RLS, Storage) · Vercel.

## Correr en local

```bash
cp .env.example .env.local   # pon la URL y la llave publicable de Supabase
npm install
npm run dev
```

## Base de datos

El esquema está en `supabase/migrations/`. Tablas: `categorias`, `lugares`, `gastos`, `reglas` (lo aprendido) y el bucket privado `tickets`. Cada persona solo ve sus filas (RLS con `auth.uid()`).

## Cr�ditos

�conos 3D: [Microsoft Fluent Emoji](https://github.com/microsoft/fluentui-emoji) (licencia MIT).
