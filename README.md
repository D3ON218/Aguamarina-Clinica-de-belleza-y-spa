# Agua Marina Spa · Web

Sitio web de **Agua Marina · Clínica de Belleza & Spa** (BridgeCode Solutions), hecho con
**Expo SDK 58 + Expo Router + React Native Web**.

Es solo el **cliente**: habla con una API propia (Node + MariaDB/MySQL) y no guarda datos en el navegador.
La API y la base de datos viven fuera de este repo:

| Pieza | Dónde |
|---|---|
| Web (este repo) | `AguaMarinaSpaWeb` |
| App móvil de la administradora | repo `Agua-Marina-Spa` (carpeta `AguaMarinaSpaMovil`) |
| API (Express) | carpeta `AguaMarinaServer` |
| Base de datos (scripts y migraciones) | carpeta `AguaMarinaDB` |

La web y la app móvil usan **la misma API y la misma base**: lo que se hace en una se ve en la otra.

## Inicio rápido

```bash
npm install
cp .env.example .env.local   # pon EXPO_PUBLIC_API_URL (en desarrollo: http://localhost:4000)
npm run web                  # genera public/index.html y levanta el sitio → http://localhost:8081
npm run build                # dist/ listo para publicar (con CSP)
npm run serve                # sirve dist/ localmente (con fallback SPA)
npm run lint && npm run typecheck
```

Necesitas la API corriendo (puerto 4000 por defecto). Variables de la web (`.env.local`, públicas, nunca secretos):

| Variable | Para qué |
|---|---|
| `EXPO_PUBLIC_API_URL` | Dirección de la API (producción: `https://tu-dominio/api`) |
| `EXPO_PUBLIC_GOOGLE_CLIENT_ID` | ID de cliente de Google (vacío = sin botón de Google) |

## Qué incluye

**Visitantes y clientes**
- Inicio con carrusel, tratamientos, promociones, opiniones y contacto; modo oscuro y español/inglés.
- Registro con cuestionario de salud, verificación de correo, recuperación de contraseña y acceso con Google.
- Catálogo de servicios y productos con fotos.
- **Agendar cita** y **Mis citas** (con cancelación).
- **Apartados (click & collect):** se aparta un producto, se paga al recogerlo en la clínica y se guarda 3 días; si no se recoge, se pierde. Al entregarse se puede ver el ticket.
- Reseñas de citas finalizadas y perfil con foto.

**Administradora**
- Agenda con expediente médico, catálogo (servicios y productos con fotos), inventario con alertas.
- Punto de venta con tickets; un apartado entregado se registra como venta y descuenta inventario.
- **Apartados**, **promociones** (con varios servicios y productos relacionados), **reseñas** destacables y campanita de avisos.
- Reportes con gráficas y comparación contra periodos anteriores.

## Estructura

```
app/          Rutas (Expo Router). (cliente) y (admin) son grupos protegidos por rol.
components/   Cabecera, carrusel, gráficas, popups, ticket… y ui/ (Button, Field, Dialogo…)
constants/    theme.ts: colores, radios y tipografía (los mismos de la app móvil)
hooks/        useLayout, useSession, useAsync
lib/          api (cliente HTTP), types, store, validation, dates, format, ticket
deploy/       nginx.conf de ejemplo (web estática + proxy /api)
docs/         Guías y manuales
```

## Documentación

- [docs/GUIA-FINAL.md](docs/GUIA-FINAL.md): GitHub, producción, app móvil y pruebas de datos compartidos.
- [docs/MANUAL-DESARROLLADOR.md](docs/MANUAL-DESARROLLADOR.md): estado del proyecto y trampas conocidas.
- [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md), [docs/SEGURIDAD.md](docs/SEGURIDAD.md), [docs/BASE-DE-DATOS.md](docs/BASE-DE-DATOS.md), [docs/MANUAL-USUARIO.md](docs/MANUAL-USUARIO.md).

> Algunos documentos de `docs/` describen la API y la base; esa parte vive ahora en `AguaMarinaServer` y `AguaMarinaDB`.
