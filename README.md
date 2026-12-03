# Agua Marina Spa · Versión Web

Sitio web de **Agua Marina · Clínica de Belleza & Spa** (BridgeCode Solutions).
Es el equivalente web de la app móvil (`../Projects/PrograMovil/AguaMarinaSpa`), construido con
**Expo SDK 58 + Expo Router + React Native Web** para compartir identidad visual, estructura de pantallas
y lógica con la app.

> 🚀 **Para dejar todo listo (GitHub, producción, app móvil, pruebas de datos):** [docs/GUIA-FINAL.md](docs/GUIA-FINAL.md).

> 🧭 **Retomando el proyecto:** empieza por [docs/MANUAL-DESARROLLADOR.md §12](docs/MANUAL-DESARROLLADOR.md) (qué está hecho, qué falta, trampas conocidas; también en PDF).
>
> 📘 ¿Vas a tocar el código? Lee **[docs/MANUAL-DESARROLLADOR.md](docs/MANUAL-DESARROLLADOR.md)**.

## Inicio rápido

```bash
npm install
npm run web          # genera public/index.html y levanta el sitio → http://localhost:8081
npm run build        # dist/ listo para publicar (con CSP)
npm run serve        # sirve dist/ localmente (con fallback SPA)
npm run lint && npm run typecheck
```

### Cuentas de demostración (no hay backend todavía)

| Rol | Correo | Contraseña |
|---|---|---|
| Cliente | `cliente@ejemplo.com` | `Cliente123` |
| Administradora | `admin@aguamarina.mx` | `Admin1234` |

En la pantalla de login hay un botón **"Rellenar cuenta demo"**. Los datos se guardan en el `localStorage`
del navegador; para volver al estado inicial borra los datos del sitio.

## Novedades de la versión 2
* **Home** con carrusel en arco, carta de tratamientos, promoción, testimonios, CTA y contacto.
* **Modo oscuro**, **español/inglés**, menú móvil, volver arriba, skeletons, animaciones sutiles (respetan *reduced motion*).
* **Dashboard de Reportes** con gráficas y comparación contra el periodo anterior o el año pasado.
* **Servidor Node + esquema MySQL** (`server/`) y capa de seguridad (ver [docs/SEGURIDAD.md](docs/SEGURIDAD.md)).

## Qué incluye (según el documento de diseño)

| Interfaz | Ruta | Rol | Requisitos |
|---|---|---|---|
| Inicio público (promociones, contacto) | `/` | Todos | — (solo web) |
| INT-01 Inicio de sesión | `/login` | Todos | RNF-04, RNB-05 |
| INT-02 Registro + cuestionario de salud | `/registro` | Visitante | RF-M01-01/02/04, RNB-01 |
| INT-03 Catálogo interactivo | `/catalogo`, `/catalogo-publico` | Todos | RF-M02-01/03 |
| INT-04 Agendar cita | `/agendar` | Cliente | RF-M03-01/02/03, RNF-05 |
| INT-05 Mis citas y cancelación | `/mis-citas` | Cliente | RF-M03-04/05, RNB-06/08 |
| INT-06 Agenda + expediente médico | `/agenda` | Admin | RF-M01-03, RNB-05 |
| INT-07 Gestión de catálogo | `/gestion-catalogo` | Admin | RF-M02-02 |
| INT-08 Punto de venta | `/venta` | Admin | RF-M04-01/02/04, RNB-03/07 |
| INT-09 Inventario y alertas | `/inventario` | Admin | RF-M04-02/03, RNB-04 |
| INT-10 Reportes | `/reportes` | Admin | RF-M05-01/02 |

Los 18 RF, las reglas RNB-01…08 y los RNF aplicables a web están cubiertos. Lo que **no** está (y por qué)
está en la sección *"Pendiente / limitaciones"* del manual.

## Estructura

```
app/            Rutas (Expo Router). (cliente) y (admin) son grupos protegidos por rol.
components/     SiteHeader, PageShell, Carrusel, Graficas, FormularioContacto… y ui/ (Button, Field, Reveal, Skeleton…)
server/         API Node.js + esquema MySQL (ver docs)
constants/      theme.ts → colores, radios, tipografía (mismos valores que la app)
hooks/          useLayout (responsivo), useSession, useAsync
lib/            types, store (sesión y configuración), api (cliente HTTP), validation, dates, format
scripts/        smoke-test.ts (pruebas de reglas de negocio)
docs/           MANUAL-DESARROLLADOR.md
```

## Estado del proyecto

- ✅ Front-end web completo con **API simulada en el navegador** (misma lógica que el diseño asigna al servidor).
- ✅ Backend completo en `server/`: auth, catálogo, citas, expediente cifrado, contacto, ventas, inventario, dashboard y configuración.
- ✅ Las pantallas **esperan al servidor**: esqueleto + badge solo indican que la información viene en camino (§11.7-b del manual).
- ℹ️ Define `EXPO_PUBLIC_API_URL` (ver `.env.example`) para apuntar a la API; el sitio no guarda datos en el navegador.
