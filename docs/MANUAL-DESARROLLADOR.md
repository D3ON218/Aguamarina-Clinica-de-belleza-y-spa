# Manual del desarrollador · Agua Marina Spa Web

Este manual explica **cómo está construido el sitio, por qué se tomaron cada una de las decisiones y cómo
extenderlo**. Está escrito para alguien que va a revisar el código por primera vez.

Documentos de referencia (en tus carpetas): *Actividad 3 – V3* (idea del proyecto), *Documento Final Ud1*
(ERS, reglas de negocio) y *Documento de Diseño BridgeCode* (interfaces INT-xx, entradas ENT-xx, salidas SAL-xx,
algoritmos ALG-xx). En el código verás esos identificadores en los comentarios para poder rastrear cada pieza.

---

## 1. Visión general

```
┌────────────┐   llama funciones   ┌───────────────┐   lee/escribe   ┌────────────────┐
│ Pantallas  │ ──────────────────▶ │  lib/api.ts   │ ──────────────▶ │ API (Express)  │
│ (app/*)    │ ◀────────────────── │ cliente HTTP  │                 │ server/ + BD   │
└────────────┘   Promesas / Error  └───────────────┘                 └────────────────┘
```

* **Pantallas** (`app/`): solo presentación y validación "de comodidad".
* **`lib/api.ts`**: la "API". Aquí viven TODAS las reglas de negocio (RNB-xx) y el control de acceso por rol.
* **`lib/store.ts`**: sesión, configuración vigente y contador de revisión (no guarda datos de negocio).

El backend Node.js/MySQL del diseño **ya existe** en `server/`: con `EXPO_PUBLIC_API_URL` cada función de `lib/api.ts` delega a
`fetch` (`lib/http.ts`) y las pantallas no cambian. Ver §8 y §11.7.

## 2. Decisiones técnicas y su justificación

| Decisión | Justificación |
|---|---|
| **Expo + Expo Router + react-native-web** | Pedido explícito: mismo stack que la app. Comparten tokens de diseño, tipos, validaciones y (a futuro) la capa `api`. |
| **Mismas versiones que la app** (SDK 58, RN 0.88, React 19.3) | Evita diferencias de comportamiento entre móvil y web y permite copiar código entre proyectos. |
| **Salida web `single` (SPA)**, no `static` | El modo `static` de esta versión del SDK generó HTML **sin** inyectar los `<script>` ni los estilos (verificado también con el `+html.tsx` original de la plantilla), dejando la página sin hidratar. `single` genera un `index.html` funcional. Además, el sitio es en su mayoría privado (cuentas), por lo que el SEO de páginas internas no importa. **Requisito de hosting:** redirigir cualquier ruta a `index.html` (en `serve` se usa `-s`). Si en el futuro se quiere SEO para la portada, reintentar `static` con otra versión del SDK. |
| **Carpeta `app/` en la raíz** (no `src/app`) | La app móvil actual usa `app/`; se conserva para que ambos proyectos sean idénticos y se pueda copiar/pegar. (El `AGENTS.md` menciona `src/app`; el proyecto real no lo usa.) |
| **Navegación superior (`SiteHeader`) en lugar de `Tabs`** | Las pestañas inferiores son un patrón móvil. En escritorio se espera una barra superior; en pantallas angostas se vuelve una fila desplazable. Los menús por rol salen de los mapas de navegación del diseño (sección 6.1). |
| **Grupos de rutas `(cliente)` y `(admin)`** | Su `_layout.tsx` aplica `RutaProtegida` una sola vez para todas las pantallas del rol (ALG-02 del lado cliente). No alteran la URL (`/agendar`, `/agenda`…). |
| **Store propio con `useSyncExternalStore`** | Cero dependencias nuevas; API oficial de React; seguro con renderizado en servidor. Evita Redux/Zustand. |
| **`lib/api.ts` asíncrono con latencia simulada** | Las pantallas ya manejan *cargando/errores* como lo harán con red real. |
| **Operaciones sobre copia (`structuredClone`) y `setEstado` al final** | Simula una transacción SQL: si una validación falla a mitad, no se guarda nada (ALG-06 y ALG-10: "sin ventas parciales"). |
| **Códigos de estado HTTP en `ApiError.status`** | El diseño especifica 400/401/403/409; así el reemplazo por `fetch` es directo (`if (!res.ok) throw new ApiError(res.status, …)`). |
| **Tokens en `constants/theme.ts`** | Los colores de la app estaban repetidos en cada StyleSheet. Aquí se centralizan con los **mismos valores** (`#6b21a8`, `#121212`, radios 10/12/20). |
| **Paleta combinada: púrpura (app) + verde azulado (maquetas del diseño)** | Púrpura (`primario*`) para acciones principales y marca; verde azulado (`acento*`) para navegación activa, chips y botones secundarios. Ambos viven en `theme.ts`. Conviene confirmar el resultado con la clienta. |
| **Fuente Cormorant Garamond solo en títulos** | Imita la rotulación elegante de los carteles del spa. Se carga desde Google Fonts (plantilla generada por `scripts/gen-html.ts`, ver §11.1) junto con Jost para el texto; si falla, cae a Georgia. El texto corriente usa la fuente del sistema, como la app. |
| **Sin librería de componentes ni de formularios** | Los componentes `ui/` son pequeños y reproducen los estilos de la app. Menos peso y control total del look. |
| **Validación en pantalla + validación en `api.ts`** | El diseño pide que "la validación definitiva siempre la hace la API". La de pantalla solo da respuesta inmediata. |

## 3. Mapa de carpetas y archivos

### `app/` — rutas
| Archivo | Qué hace |
|---|---|
| `_layout.tsx` | Raíz: hidrata store y preferencias, quita la pantalla de carga y declara el Stack sin cabecera nativa. |
| `index.tsx` | Home pública: hero con carrusel en arco, carta de tratamientos, promoción, pasos, testimonios, CTA y contacto. |
| `login.tsx` | INT-01. Réplica de la pantalla de la app: mismos textos, orden y estilos; en escritorio, hero + tarjeta en dos columnas. |
| `registro.tsx` | INT-02. Dos pasos, una sola operación (ALG-03). "Regresar" conserva lo escrito. |
| `catalogo-publico.tsx` | Catálogo para visitantes (sin sesión). |
| `(cliente)/catalogo.tsx` | Catálogo con botón "Agendar" (preselecciona el servicio vía `?servicio=`). |
| `(cliente)/agendar.tsx` | INT-04. Servicio → fecha → hora → confirmar (≤ 4 pasos, RNF-05). Muestra 3 horarios alternativos si hay choque. |
| `(cliente)/mis-citas.tsx` | INT-05. Lista y cancelación con motivo y margen mínimo. |
| `(admin)/agenda.tsx` | INT-06. Agenda por día, cierre de cita, expediente médico bajo demanda y parámetros (margen, horario). |
| `(admin)/gestion-catalogo.tsx` | INT-07. Formulario único servicio/producto, baja lógica. |
| `(admin)/venta.tsx` | INT-08. Punto de venta con búsqueda por nombre o código. |
| `(admin)/inventario.tsx` | INT-09. Existencias, alertas y movimientos. |
| `(admin)/reportes.tsx` | INT-10. **Dashboard**: KPIs, gráficas y comparación vs periodo anterior / año pasado. |
| `+not-found.tsx` | Página 404. |

### `components/`
* `SiteHeader.tsx` — barra superior con menú según rol y botón salir.
* `PageShell.tsx` — marco de toda página interna (header + scroll + ancho máx.).
* `RutaProtegida.tsx` — guardia por rol; espera a que el store esté hidratado antes de redirigir (evita parpadeos).
* `CatalogoVista.tsx` — vista compartida del catálogo (público y cliente).
* `ui/` — `Button`, `Field` (etiqueta + error junto al campo), `Chip`, `Feedback` (`Notice`, `Badge`, `Cargando`, `Vacio`), `Layout` (`Container`, `Card`, `PageHeader`, `Columnas`).

### `lib/`
* `types.ts` — modelo de datos (equivale al diccionario de datos, sección 10.3 del diseño).
* `store.ts` — sesión + hook `useDb()`.
* `api.ts` — **reglas de negocio** (ver tabla §4).
* `validation.ts`, `dates.ts`, `format.ts`, `imagenes.ts` — utilidades.

### `hooks/`
`useLayout` (responsivo con `useWindowDimensions`), `useSession`, `useAsync` (cargando/error/datos + descarta respuestas obsoletas).

## 4. Reglas de negocio: dónde se implementan

| Regla | Dónde |
|---|---|
| RNB-01 Cuestionario obligatorio | `registrarCuenta` (se guarda con la cuenta) y `agendarCita` (403 si falta) |
| RNB-02 Validación de disponibilidad | `agendarCita` → `hayTraslape` (409 + 3 alternativos, ALG-07) |
| RNB-03 Descuento automático de stock | `registrarVenta` |
| RNB-04 Alerta de stock mínimo | `registrarVenta` / `registrarMovimiento` (devuelven alertas) + `inventario.tsx` |
| RNB-05 Expediente solo para la admin | `obtenerExpediente` → `exigirSesion(s,'admin')` |
| RNB-06 Citas canceladas no se borran | `cancelarCita` solo cambia `estado` |
| RNB-07 No vender sin existencias | `registrarVenta` (409, venta completa se revierte) |
| RNB-08 Margen de cancelación | `puedeCancelar` (UI) + `cancelarCita` (API) |
| RNF-01/05 | Una pantalla con 4 pasos; horarios se calculan localmente |

Estas reglas se comprueban con `cd server && npm test`.

## 5. Responsividad

Tres anchos de referencia en `theme.breakpoints` (móvil < 640, escritorio ≥ 960). `useLayout()` devuelve
`esMovil` / `esEscritorio`; `Columnas` apila en móvil y reparte en escritorio. Se usa `useWindowDimensions`
(en vez de media queries CSS) porque funciona igual en React Native y en react-native-web.

## 6. Cómo agregar una pantalla

1. Crea el archivo en `app/(cliente)/` o `app/(admin)/` (hereda marco y protección) o en `app/` si es pública (envuélvela en `<PageShell>`).
2. Agrega el enlace en `MENUS` de `components/SiteHeader.tsx`.
3. Si necesita datos nuevos: tipo en `lib/types.ts`, función en `lib/api.ts` (llamada HTTP) y la ruta con su validación en `server/src/routes/`.
4. Carga con `useAsync(() => api.algo(), [dependencias, db.coleccion])`.
5. Usa los componentes de `components/ui` y colores de `theme.ts`. **No pongas colores literales.**
6. Corre `npm run lint && npm run typecheck`.

> ⚠️ Con `Link asChild` el hijo **no puede** recibir `style` como arreglo (`expo-router` lo rechaza). Usa `StyleSheet.flatten([...])` (ver `SiteHeader`).

## 7. Parámetros configurables

`Configuracion` (en `lib/estado.ts` y en la API, editable desde `/agenda`): `horaApertura`=10, `horaCierre`=19, `pasoMin`=30, `margenCancelacionHoras`=24, `diasVentana`=60. Son **propuestas**: el documento de diseño las deja "por confirmar con la titular". El stock mínimo se define por producto.

## 8. Conectar el backend real (guía de migración)

1. Define `API_URL` (`EXPO_PUBLIC_API_URL` en `.env`).
2. En `lib/api.ts`, reemplaza el cuerpo de cada función por `fetch` manteniendo **firma y valores de retorno**. Ejemplo:
   ```ts
   export async function iniciarSesion(correo: string, password: string, rol: Rol) {
     const res = await fetch(`${API_URL}/auth/login`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ correo, password, rol }) });
     const json = await res.json();
     if (!res.ok) throw new ApiError(res.status, json.mensaje, json.detalle);
     // guardar el JWT (ALG-01) y enviarlo como Authorization: Bearer en las demás llamadas
     return json.usuario;
   }
   ```
3. Cambia `useSession`/`usuarioActual` para leer la sesión del token (no del store). `RutaProtegida` no cambia.
5. Seguridad que hace el servidor: bcrypt para contraseñas, cifrado AES-256 del historial médico (RNF-03), HTTPS, JWT de 24 h (AD-003), RBAC en cada endpoint.

## 9. Pendiente / limitaciones (honestidad sobre el alcance)

* **Sin backend ni base de datos**: los datos viven en el navegador de cada persona. Dos personas distintas **no** ven las reservas de la otra; la "sincronización en tiempo real" (riesgo 1 del documento) requiere el servidor.
* **Escaneo con cámara (RF-M04 / RNF-02)**: es de la app móvil. En web se busca por nombre o se teclea el código (un lector USB que "teclea" también funciona).
* **Notificaciones push** (alerta de stock, recordatorio de cita): en web la alerta es visual. Las push web requieren service worker + backend.
* **Recuperar contraseña**: no hay RF; el enlace es solo visual, igual que en la app.
* **Pagos en línea, facturación SAT**: fuera de alcance según la ERS.
* **Duraciones y precios**: los precios son los de los carteles; las **duraciones** son propuestas (los carteles no las indican, salvo "Promoción Papá" = 2 h 30 min). Confirmar con la titular.
* **Hosting**: debe redirigir toda ruta a `index.html` (SPA).
* **Pruebas**: `server/` `npm test` (API real) y `npm run test:mysql` (repositorio SQL). No hay pruebas de interfaz automáticas.
* **Accesibilidad**: se usan `accessibilityRole`/etiquetas y contraste AA en lo principal, pero falta una auditoría completa (foco por teclado en chips y menú).

## 10. Comandos útiles

| Comando | Para qué |
|---|---|
| `npm run web` | Desarrollo con recarga en caliente |
| `npm run build` | Genera `dist/` |
| `npm run serve` | Sirve `dist/` (ajusta a `npx serve -s dist` si necesitas fallback SPA) |
| `npm run lint` / `npm run typecheck` | Calidad |
| `npx expo install <paquete>` | **Siempre** para instalar dependencias (resuelve versiones compatibles con el SDK) |

> Nota: `scripts/` se excluye de `tsc` (es código de pruebas para Node, con `tsx`); el resto del proyecto sí se tipa en modo estricto.


---

## 11. Versión 2 · Home, tema, idioma, dashboards y servidor

### 11.1 Cómo funciona el HTML base (importante)
En salida web `single`, Expo **no usa `app/+html.tsx`**: usa `public/index.html`. Ese archivo se **genera** con
`scripts/gen-html.ts` a partir de `constants/globalCss.ts` y `constants/theme.ts` (única fuente de verdad del CSS).
`npm run web` lo genera en modo desarrollo; `npm run build` lo genera con **CSP** para producción y luego lo
restablece a modo desarrollo. **No edites `public/index.html` a mano.** Ahí viven: metadatos SEO/OG, favicon
(`public/favicon.svg`), fuentes (Cormorant Garamond + Jost), pantalla de carga `#am-splash` y `theme-init.js`.

### 11.2 Tema claro/oscuro
Los colores de `constants/theme.ts` son **variables CSS** (`var(--c-texto)`…). Los valores reales están en
`paletaClara` y `paletaOscura`; `cssVariables()` genera el CSS. Así **todos** los StyleSheet cambian de tema sin
reescribirse. `lib/prefs.ts` guarda la elección (sistema → claro → oscuro) y `public/theme-init.js` la aplica antes de
pintar (sin destello). Regla: **no uses colores hexadecimales en pantallas**; usa `colors.*`. Las únicas excepciones
son superficies que son oscuras en ambos temas (carrusel, pie).

### 11.3 Idioma (ES / EN)
`lib/i18n.ts` (diccionario) + `useT()`. Cubre cabecera, home, pie y contacto. Pantallas internas siguen en español
(para ampliarlas: añade claves en `es` y `en` y usa `t('clave')`). Falta traducción → se muestra el español.

### 11.4 Home: qué es cada cosa
| Pieza | Archivo | Nota de diseño |
|---|---|---|
| Carrusel en arco | `components/Carrusel.tsx` | Fundido cruzado, pausa (WCAG 2.2.2), flechas/puntos/teclado, `aria-hidden` en inactivas. Datos en `lib/home-data.ts` |
| Ola de agua | `components/Ola.tsx` | Dos capas SVG con deriva lenta (único movimiento continuo) |
| Carta de tratamientos | `app/index.tsx` | Nombre ···· precio (lee el catálogo real) en vez de tarjetas iguales |
| Testimonios | `components/Testimonios.tsx` | **Textos de ejemplo**; reemplazar por reales (aviso visible en desarrollo) |
| Contacto | `components/FormularioContacto.tsx` | Validación, honeypot, límite de envíos, mensajes accesibles |
| Redes | `components/Redes.tsx` | Instagram, WhatsApp, teléfono (confirmar lada/WhatsApp en `home-data.ts`) |
| Menú móvil | `components/SiteHeader.tsx` | Hamburguesa con `aria-expanded` |
| Volver arriba | `components/PageShell.tsx` | Aparece tras 500 px |
| Skeletons | `components/ui/Skeleton.tsx` | `Cargando` ahora muestra esqueletos con brillo |

### 11.5 Inventario de animaciones (todas en `constants/globalCss.ts`)
Entrada escalonada del titular y carrusel (`data-anim=rise`) · ola (`drift`) · revelado al scroll, una vez (`data-reveal`) ·
transición entre páginas (`data-page`, 450 ms) · hover/active de botones · elevación de ítems de la carta (`data-lift`) ·
skeleton (`data-skeleton`) · gráficas: línea que se dibuja, barras que crecen (`data-draw/grow/barra`).
Todo se desactiva con `prefers-reduced-motion`. Criterio: solo se mueve algo por sí solo en el hero; lo demás responde a una acción.

### 11.6 Dashboard (Reportes)
`generarDashboard(desde, hasta, comparar)` en `lib/api.ts` devuelve KPIs de dos periodos, serie (día/semana/mes según
duración), 12 meses, mezcla por categoría, rankings, citas por día y motivos. `components/Graficas.tsx` dibuja con
`<svg>` nativo (sin librerías). Para cancelaciones, **bajar es bueno** (`masEsMejor={false}`). Los datos que se ven
vienen de la API.
> Las gráficas y la ola usan `<svg>`/`data-*` de navegador: el sitio es **solo web**.

### 11.7 Servidor (`server/`)
Node 20+ · Express 5 · repositorio en memoria (desarrollo) o MySQL (`DB_HOST`). Esquema: `server/src/db/schema.sql`.
```bash
cd server && npm install && cp .env.example .env   # rellena JWT_SECRET y DATA_KEY
npm run dev                                         # http://localhost:4000 (admin demo en desarrollo: admin@aguamarina.mx / Admin1234)
# En el front:  EXPO_PUBLIC_API_URL=http://localhost:4000  (archivo .env)  y  npm run web
```
**Todos los módulos están en el servidor**: login/registro/logout, catálogo (público y de gestión), horarios, agendar
(transacción con bloqueo), mis citas, cancelar, agenda, cerrar cita, expediente cifrado, contacto, **ventas** (atómicas, el
precio y el total los calcula el servidor), **inventario** (movimientos, alertas), **dashboard de reportes** y
**configuración**. La lógica de ventas/inventario vive en `server/src/ventas.js` (compartida por ambos repositorios) y la del
dashboard en `server/src/dashboard.js`, que es espejo de `generarDashboard` en `lib/api.ts`: **si cambias una, cambia la otra**.
El front siempre usa la API (`EXPO_PUBLIC_API_URL`).

Probar contra el servidor:
```bash
cd server && CORS_ORIGINS=http://localhost:4173 npm run dev      # API en :4000
cd .. && EXPO_PUBLIC_API_URL=http://localhost:4000 npm run build && npx serve -s dist -l 4173
```
Con el repositorio en memoria el servidor arranca con 2 servicios y 2 productos de ejemplo y **sin historial**, así que el
dashboard sale en ceros hasta que haya citas y ventas reales.

### 11.7-b Las pantallas esperan al servidor
Regla: **nunca se muestra información vieja ni un "Sin resultados" falso mientras la red va lenta.**
* `hooks/useAsync.ts`: cuando cambian las dependencias (otra fecha, otro filtro, `db.revision` por una mutación) los datos
  se **descartan** y la pantalla muestra el esqueleto hasta que llega la respuesta. `recargar()` (reintento) conserva lo visible.
* `<Cargando>` (`components/ui/Feedback.tsx`): esqueleto + badge **solo como indicador** de que viene la información.
  "Cargando…" al inicio; a los 4 s cambia a "Conexión lenta: sigue cargando…" para que nadie piense que se colgó.
* `<ErrorCarga>`: si falla o se agota el tiempo (10 s en `lib/http.ts`), mensaje + botón **Reintentar**.
* Las acciones (guardar, vender, cancelar…) **no son optimistas**: el botón muestra su estado de carga y la pantalla solo cambia
  cuando el servidor confirma; después `mutar()` sube `db.revision` y las listas se vuelven a pedir.
* Sesión caducada (401) en cualquier llamada: se limpia la sesión local y `RutaProtegida` lleva al login.
* Para **probar una red lenta**: servidor con `API_LATENCIA_MS=7000 npm run dev` (solo desarrollo).

### 11.8 Rendimiento
Bundle principal ≈ 1.1 MB minificado (≈ 300 kB con gzip/brotli: **activa la compresión en el hosting**). Imágenes 110–210 kB.
`_headers` marca caché inmutable para `/_expo/static` y `/assets`. Mejoras pendientes: convertir imágenes a WebP/AVIF,
dividir la carga de `Reportes` (ya es un chunk aparte) y precargar la fuente de títulos.

### 11.9 Páginas y estados de error
| Situación | Dónde | Qué ve la persona |
|---|---|---|
| Ruta inexistente (404) | `app/+not-found.tsx` | Página 404 dentro del marco normal |
| Rol equivocado (403) | `components/RutaProtegida.tsx` | Página 403 (antes se redirigía en silencio) |
| Sin sesión | `RutaProtegida` | Redirige a `/login`; si la sesión caduca en una llamada (401) se limpia y se redirige |
| Fallo inesperado al dibujar (500) | `ErrorBoundary` en `app/_layout.tsx` | Pantalla autónoma (no depende del router ni del store) con **Intentar de nuevo**; en desarrollo muestra el mensaje técnico |
| Cualquier código | `/error?codigo=503` (`app/error.tsx`) | 401, 403, 404, 429, 500, 503 y 0 (sin conexión) |
| Falla al cargar datos | `<ErrorCarga>` | Mensaje + **Reintentar** (la pantalla sigue funcionando) |
| Sin internet | `PageShell` | Franja de aviso mientras `navigator.onLine` sea falso |
| API (servidor) | `server/src/index.js` | JSON `{error}` con 400/401/403/404/409/413/429/500, sin trazas |

Todos los textos están en `components/PaginaError.tsx` (`TEXTOS`). Regla de redacción: decir qué pasó y qué puede hacer la persona.
Para agregar un código nuevo: añádelo a `CodigoError` y a `TEXTOS`.
> Si el hosting devuelve su propio 404/500 (antes de cargar la app), configúralo para servir `index.html` en cualquier ruta (ver `public/_redirects`).


---

## 12. Estado del proyecto, pendientes y relevo
*Última actualización: 2 dic 2026. Cambios recientes: ver 12.8. Si retomas el trabajo, empieza aquí.*

### 12.1 Qué es y dónde está
Versión web de la app móvil de **Agua Marina · Clínica de belleza y spa** (Zamora, Mich.), hecha por BridgeCode Solutions.
* Ruta: `~/Documents/Projects/AguaMarinaSpaWeb` (la app móvil está en `~/Documents/Projects/PrograMovil/AguaMarinaSpa`, **no se modificó**).
* Front: Expo SDK 58 + Expo Router + react-native-web, TypeScript estricto. Salida web `single` (SPA).
* Back: `server/` (Node 20+, Express 5, MySQL o memoria).
* Documentos de diseño de referencia (fuera del repo): *Actividad 3 – V3*, *Documento Final Ud1* (ERS: 18 RF, 8 RNB, 5 RNF), *Documento de Diseño BridgeCode* (INT-01…10, ENT, SAL, ALG, esquema de datos).

### 12.2 Qué está HECHO

### Funcionalidad (las 10 interfaces del diseño)
| Interfaz | Ruta | Rol |
|---|---|---|
| Home pública | `/` | Todos |
| INT-01 Login | `/login` | Todos |
| INT-02 Registro + cuestionario de salud | `/registro` | Visitante |
| INT-03 Catálogo | `/catalogo-publico`, `/catalogo` | Todos |
| INT-04 Agendar | `/agendar` | Cliente |
| INT-05 Mis citas / cancelar | `/mis-citas` | Cliente |
| INT-06 Agenda + expediente médico | `/agenda` | Admin |
| INT-07 Gestión de catálogo | `/gestion-catalogo` | Admin |
| INT-08 Punto de venta | `/venta` | Admin |
| INT-09 Inventario y alertas | `/inventario` | Admin |
| INT-10 Reportes (**dashboard**) | `/reportes` | Admin |
| Errores | `/error?codigo=…`, 404, 403, 500 (ErrorBoundary) | Todos |

Reglas de negocio RNB-01…08 implementadas en el servidor.

### Diseño y experiencia
* Home con carrusel en arco (servicios y promociones), carta de tratamientos, promoción Papá, pasos, testimonios, CTA repetido, contacto con validación, redes, pie.
* Tema **claro/oscuro/sistema** (colores = variables CSS), **ES/EN** (cabecera, home, pie, contacto), menú móvil, volver arriba, skeletons, pantalla de carga, favicon propio, transiciones y animaciones sutiles (respetan `prefers-reduced-motion`).
* Dashboard con KPIs, línea de ingresos, tendencia de 12 meses, dona, barras, rankings, y **comparación** contra periodo anterior o mismo periodo del año pasado.
* **Las pantallas esperan al servidor**: esqueleto + badge solo indican carga; a los 4 s el badge dice "Conexión lenta"; errores con **Reintentar**; acciones no optimistas.

### Servidor (`server/`)
Auth (bcrypt coste 12, JWT en cookie HttpOnly/Secure/SameSite=Strict), RBAC, rate limit, CORS por lista blanca, helmet/CSP, CSRF por cabecera, validación de entradas, cifrado AES-256-GCM del historial médico, transacciones para reservas y ventas, catálogo, citas, agenda, expediente, contacto, ventas, inventario, dashboard, configuración. Esquema MySQL en `server/src/db/schema.sql`.

### Calidad (todo verde al cierre)
`npx tsc --noEmit` · `npx expo lint` · `cd server && npm test` · `npm audit` servidor 0 vulnerabilidades.

### 12.3 Qué FALTA (ordenado por importancia)

**Antes de publicar (bloqueantes)**
1. **Probar `server/src/db/mysql.js` contra una base real.** Solo se probó el repositorio en memoria. Cargar `schema.sql`, sembrar servicios/productos/admin y correr un recorrido completo. (Idea: `docker-compose` con MySQL 8 + script de prueba.)
2. **Hosting y HTTPS**: elegir dónde va el front (Netlify/Cloudflare Pages/Nginx) y el API (VPS/Render/Railway); configurar `CORS_ORIGINS`, `TRUST_PROXY`, `JWT_SECRET`, `DATA_KEY`, `ADMIN_EMAIL/PASSWORD` (ver `server/.env.example`). Sin HTTPS las cookies `Secure` no funcionan.
3. **Reemplazar contenido de ejemplo**: testimonios (`lib/home-data.ts`, son ficticios), confirmar WhatsApp/lada (+52 asumida), duraciones de servicios y horario 10–19 h (propuestas), imágenes definitivas.
4. **Aviso de privacidad y términos** (LFPDPPP): redactar texto legal definitivo y procedimiento ARCO; el checkbox del registro hoy solo enlaza a nada.

**Importantes**
6. 2FA para la administradora. (Recuperación de contraseña y verificación de correo ya están hechas, ver 12.8; falta probar el envío SMTP real.)
7. Notificaciones: alerta de stock y recordatorio de cita son solo visuales en web (push requiere service worker + backend; correo/WhatsApp es una alternativa).
8. ~~Bandeja de contacto~~: resuelto con la campanita (12.8); no hay bandeja con historial completo.
9. Traducir al inglés las pantallas internas (hoy solo home/cabecera/pie/contacto/errores sí; errores solo ES).
10. Escaneo de códigos con cámara (RNF-02) es de la app móvil; en web se teclea o se usa lector USB.
11. Pruebas de interfaz automáticas (Playwright) y accesibilidad completa (auditoría de foco por teclado, lectores de pantalla).
12. Rendimiento: bundle ≈ 1.1 MB (≈300 kB comprimido), imágenes JPG 110–210 kB → convertir a WebP/AVIF, precargar fuente de títulos. Activar gzip/brotli en el hosting.
13. Monitoreo (Sentry), copias de seguridad cifradas de MySQL, pruebas de penetración.

**Decisiones por confirmar con la clienta (Dulce Sofía Pedroza)**
* Paleta definitiva (hoy: púrpura de la app + verde azulado del diseño + loto/agua/marino de su logo).
* Margen mínimo de cancelación (24 h), horario de atención, paso entre horas (30 min), si hay una sola cabina (el sistema asume **una cita a la vez**).
* Si el personal de apoyo (pasantes) tendrá rol propio (la ERS dice que no).

### 12.8 Cambios de diciembre 2026
* **Google**: `POST /auth/google` (`server/src/google.js`, `components/BotonGoogle.tsx`, `AccesoGoogle.tsx`). Cuenta nueva en dos pasos; `googleVinculado` en el usuario público. CSP de producción ya permite GIS.
* **Verificación de correo**: `/auth/verificar`, `/auth/reenviar`; página `app/verificar.tsx`; `AvisoCorreo` en `PageShell`.
* **Recuperación de contraseña**: `POST /auth/olvide` y `/auth/restablecer`; páginas `app/recuperar.tsx`, `app/restablecer.tsx`; token sha256, 1 h, un uso.
* **Correo**: `server/src/correo.js` (nodemailer/Brevo). Sin `SMTP_HOST` en desarrollo imprime el enlace en consola.
* **Campanita**: tabla `Notificacion`, `routes/notificaciones.js`, `server/src/avisos.js`, `components/Campanita.tsx`; alcance por rol de la sesión.
* **Apartados (click & collect)**: tabla `Apartado`, `server/src/apartados.js` (reglas puras: disponible = stock − lo apartado vigente; máx. 3 pendientes; 3 días de plazo), `routes/apartados.js` (`POST /apartados`, `GET /apartados/mios`, `GET /apartados` admin, `POST /apartados/:id/cancelar`, `POST /apartados/:id/entregar`), web `components/ApartarProducto.tsx`, `app/(cliente)/mis-apartados.tsx`, `app/(admin)/apartados.tsx`; móvil `app/(admin)/apartados.tsx`. Apartar reserva sin descontar; **entregar** = venta + descuento + cierre en una sola transacción (si falta stock real, todo se revierte). Lo vencido se libera solo (se evalúa al consultar). Al entregar se cobra el **precio del apartado** (el prometido a la clienta), aunque el catálogo haya cambiado después. Lo que no se recoge en 3 días vence: se toma como compra cancelada y las piezas quedan libres.
* **Reseñas, eliminar catálogo, eliminar cuenta, fines de semana cerrados**, hero de login/registro (`AuthLayout.tsx`, `Loto.tsx`).
* **Migraciones** nuevas en `AguaMarinaDB/migraciones/` (`2026-12_*`).
* **Pruebas**: `cd server && npm test` (40 pruebas API) y `npm run test:mysql` (21, MariaDB temporal; la base debe terminar en `_test`).
* **Sin verificar**: MySQL 8, SMTP real, Google real en dominio público, la app móvil con estas funciones (la móvil solo es de administradora y no tiene reseñas, campanita ni eliminar catálogo).

### 12.4 Consideraciones y trampas (aprendidas por las malas)
* **`public/index.html` se GENERA** (`npm run gen:html`; `web` y `build` lo hacen solos). En salida `single` Expo **no usa** `app/+html.tsx`. Para cambiar fuentes, meta, CSP o CSS global edita `scripts/gen-html.ts`, `constants/globalCss.ts` o `constants/theme.ts`, **nunca** el HTML.
* **Modo `static` no sirvió**: en este SDK exportaba HTML sin los `<script>` (comprobado también con el `+html` por defecto). Si se quiere SEO real, probarlo de nuevo con otra versión del SDK.
* **Colores = variables CSS** (`colors.texto` → `var(--c-texto)`). No pongas hexadecimales en pantallas (rompen el modo oscuro). Un color `paletaClara/Oscura` nuevo se agrega en `theme.ts`.
* **Solo web**: hay `<svg>` y `data-*` de navegador (gráficas, ola, animaciones). No es multiplataforma tal cual.
* **react-native-web `Image`**: si usas `absoluteFill` agrega `width/height: '100%'` o se ve a tamaño natural y recortado.
* **`Link asChild` + `style` como arreglo** hace fallar a Expo Router; usa `StyleSheet.flatten`.
* **React 19**: atributos booleanos del DOM (`inert`, `aria-hidden`) deben ser booleanos, no `''` (era el error de la consola).
* **Lint**: la regla `react-hooks/set-state-in-effect` prohíbe `setState` directo dentro de `useEffect`; usa estado derivado o `useSyncExternalStore`.
* **Modo servidor vs demo**: `EXPO_PUBLIC_API_URL` vacío = demo (datos en `localStorage`, **no seguro**); con valor = API real. Todo `EXPO_PUBLIC_*` es visible en el navegador: **nunca secretos**. Los endpoints también son visibles; los protege auth + CORS + rate limit.
* **`db.revision`** (store) es la dependencia que hace que las pantallas vuelvan a pedir datos tras una mutación; en modo servidor se sube con `mutar()` en `lib/api.ts`.
* **Pruebas del servidor**: el rate limit de login (10/15 min por IP) puede romper pruebas que inician sesión varias veces; las sesiones de prueba se crean en `before()`.
* El servidor en memoria arranca **sin historial** (dashboard en ceros hasta tener datos).
* **Dependencias**: `npm audit` del front marca 3 moderadas en `minimatch` dentro de `@expo/fingerprint` (herramienta de compilación, no llega al navegador); arreglarlas forzaría bajar Expo a SDK 52. Instalar paquetes siempre con `npx expo install`.
* **Git**: el repo `AguaMarinaSpaWeb` tiene `git init` pero **no hay commits**; `.gitignore` ya excluye `.env*`, `node_modules`, `dist`, `.expo`.

### 12.5 Comandos
```bash
# Front
npm install && npm run web                  # http://localhost:8081
npm run lint && npm run typecheck
npm run build                               # dist/ con CSP; luego: npm run serve

# Servidor
cd server && npm install && cp .env.example .env   # rellena JWT_SECRET y DATA_KEY
CORS_ORIGINS=http://localhost:4173 npm run dev     # :4000 (admin dev: admin@aguamarina.mx / Admin1234, SOLO desarrollo)
npm test                                           # 14 pruebas

# Front contra el servidor
EXPO_PUBLIC_API_URL=http://localhost:4000 npm run build && npx serve -s dist -l 4173

# Probar red lenta
API_LATENCIA_MS=7000 npm run dev            # en server/
```

### 12.6 Mapa rápido del código
```
app/          rutas (cliente)/ y (admin)/ protegidas por rol; index (home), login, registro, error, +not-found
components/   SiteHeader, PageShell, Carrusel, Graficas, PaginaError, FormularioContacto, ui/ (Button, Field, Reveal, Skeleton…)
constants/    theme.ts (paletas/tokens), globalCss.ts (animaciones)
hooks/        useAsync (espera al servidor), useLayout, useSession
lib/          api.ts (cliente HTTP), http.ts, config.ts, store.ts, estado.ts, i18n.ts, prefs.ts, validation.ts
scripts/      gen-html.ts, smoke-test.ts
server/       src/{index,config,security,auth,crypto,validate,ventas,dashboard}.js, routes/, db/{memoria,mysql,schema.sql}, test/
public/       favicon.svg, theme-init.js, _headers, _redirects, robots.txt (index.html es generado)
docs/         MANUAL-DESARROLLADOR.md, SEGURIDAD.md, ESTADO-DEL-PROYECTO.md
```

### 12.7 Cómo retomar con Claude Code
Abre el proyecto y dile, por ejemplo:
* *"Lee docs/ESTADO-DEL-PROYECTO.md y prepara un docker-compose con MySQL 8, carga server/src/db/schema.sql y escribe un script para probar server/src/db/mysql.js."* (pendiente #1)
* *"Agrega una pantalla de administración para los mensajes de contacto."* (#8)
* *"Convierte las imágenes a WebP y optimiza el bundle."* (#12)
* *"Traduce las pantallas internas al inglés usando lib/i18n.ts."* (#9)
Antes de dar por terminado cualquier cambio: `npm run lint && npm run typecheck && (cd server && npm test)`.
