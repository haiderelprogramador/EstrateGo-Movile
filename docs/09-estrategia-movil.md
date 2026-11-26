# 09 — Estrategia móvil (EstrateGo-Movile)

> Etiquetas, igual que en el resto de `docs/` del proyecto web: ✅ REQUISITO OFICIAL · 📚 REFERENCIA · 🔎 INFERENCIA · 🎨 PROPUESTA DEL EQUIPO · ⚠️ SUPOSICIÓN · ❓ POR CONFIRMAR.

## Contexto

🎨 **PROPUESTA DEL EQUIPO.** Ningún requisito confirmado por el cliente pide una versión móvil. Este repo (`EstrateGo-Movile`) es la app Android/iOS del simulador: el mismo código Angular del repo web (`Frontend-juego-gerencial`, rama `docenteEquipos` — commit `bfc90b1` "Proyecto completo con despliegue", la versión conectada al backend; re-migrado el 20-oct-2026, antes venía de `develop`, que era la versión con datos simulados) envuelto con **Capacitor** y con **@ionic/angular** instalado. Decisión tomada: **Opción A** — repo aparte con el código real migrado (el equipo asumió mantener dos proyectos). ❓ Validar con el profesor.

## Principio de diseño

Una pantalla de 5–6" no es un escritorio comprimido. En móvil **no se replican todas las tareas**: se priorizan las de sesión corta y frecuente, y las tareas pesadas se señalan como "disponible en la versión web". Todo se diseña a **360 px de ancho** (el Android más común): si funciona ahí, funciona en todos. Breakpoint único: `max-width: 720px` (utilidades `.solo-movil` / `.solo-escritorio` en `styles.scss`).

## Qué usa cada rol en el celular (🎨 §1)

| Rol | En móvil | Solo en web (aviso `app-solo-web`) |
|---|---|---|
| Estudiante | Caso actual, tomar y confirmar la decisión, Reportes financieros, Clasificación | — |
| Docente | Panel (estado del período), ver equipos/estudiantes (con buscador), ver casos y **activar** uno, Clasificación | Carga masiva por Excel, crear/editar casos, Parámetros |

## Lo aplicado en el código

| # | Punto | Dónde |
|---|---|---|
| 1 | Aviso "Disponible en la versión web" para tareas pesadas del docente | `shared/components/solo-web`; usado en Gestión de estudiantes (Excel), Casos (formulario) y Panel (Parámetros) |
| 2 | **Barra de navegación inferior** en vez del sidebar (3 pantallas del rol, al alcance del pulgar). "Cerrar sesión" pasa al topbar. Topbar fijo arriba. | `layout/app-shell` (`.bottom-nav`), íconos centralizados en `shared/components/icono` |
| 3 | **Tablas → tarjetas**: ranking como lista de posiciones (podio compacto), estudiantes como tarjetas con **buscador** (nombre/correo/ID), casos como tarjetas con acción rápida "Activar". Tablas que quedan (previsualización de Excel) con scroll horizontal y primera columna fija (`.tabla-scroll`). | `clasificacion`, `gestion-estudiantes`, `casos`, `styles.scss` |
| 4 | **Caso actual en 2 pasos** ("1 · El caso" → "2 · Tu decisión"), botón **Confirmar decisión** pegado sobre la barra inferior, resumen "Vas a confirmar: …", y la opción **"no hacer nada"** explícita con la nota "no decidir no es neutro" (✅ docs/08 §2). Stepper compacto sin fechas. | `estudiante/caso-actual` |
| 5 | **Reportes compactos**: KPIs 2×2, gráfico más bajo, secciones plegables (acordeón) en móvil. | `estudiante/reportes-financieros` |
| 6 | **Deslizar para actualizar**: directiva `appDeslizarActualizar` + `RefrescoService.tick` (hoy solo retroalimentación visual; con backend, las pantallas se suscriben a `tick`). Modo oscuro: ya existía el botón en el topbar. | `shared/directives/deslizar-actualizar.ts`, `core/services/refresco.service.ts` |
| — | Login/Registro: hero reducido a encabezado compacto, pestañas como control segmentado, botón de Google eliminado (era 🎨 prototipo, nunca requisito). | `layout/auth-layout`, `features/auth` |
| — | Presupuesto de CSS por componente subido a 8 kB (warning) / 16 kB (error) en `angular.json` por los estilos móviles añadidos. | `angular.json` |

## Conexión con el backend (Render)

- **URL:** `https://estratego-backend.onrender.com/api` (Swagger: `https://estratego-backend.onrender.com/swagger-ui.html`). Es la misma base de datos que se usaba con ngrok. ngrok ya no se usa: se borró el interceptor `ngrok-skip-browser-warning`.
- **Entornos** (igual que el commit `b79c0f2` del repo web):
  - `src/environments/environment.ts` → Render. Es el que usan `ng serve`, `ng build`, `ng test` y, por lo tanto, la app Android.
  - `src/environments/environment.local.ts` → `http://localhost:8080/api` (backend Spring Boot en la máquina). Se activa con `ng serve --configuration local` (o `ng build --configuration local`), que hace el `fileReplacements` definido en `angular.json`.
  - `api.config.ts` lee `baseUrl: environment.apiBaseUrl` y deja `demoMode: false`.
- **Por qué se mantiene `CapacitorHttp`** (`capacitor.config.ts`): la app corre en el WebView con origen `https://localhost`, que **no** está en el CORS del backend (solo acepta `http://localhost:4200` y `http://127.0.0.1:4200`). Con CapacitorHttp las peticiones salen por la capa nativa de Android y el CORS no aplica.
- **Probar en el navegador:** usar `ng serve` (puerto 4200, el que acepta el CORS). `ionic serve` corre en el 8100 y el backend lo bloquea por CORS.
- **Arranque lento:** Render (plan gratis) duerme el servicio cuando nadie lo usa; la primera petición puede tardar cerca de 1 minuto. El login muestra "Conectando con el servidor, puede tardar hasta un minuto…" si la respuesta tarda más de 5 s (`ESPERA_AVISO_MS` en `login.ts`).
- **Correos:** en Render no se envían correos (el plan gratis bloquea SMTP). Ningún texto de la app promete que al estudiante le llegará un correo; las contraseñas generadas hay que entregarlas por otro medio mientras tanto.
- **Errores:** el backend responde `{ message, status, timestamp, errores? }` (400, 404, 405, 413, 415, …, ya no 500 para errores del framework). Todas las pantallas usan `mensajeDeError()` de `src/app/core/api/api-error.ts`: muestra `message` + el detalle `errores[]` como "campo: mensaje"; si no hay `message`, un texto por status (p. ej. 413 "El archivo es demasiado grande"); sin conexión, "No se pudo conectar con el servidor". Nunca el texto técnico de Angular.
- **Después de cambiar la URL o el código:**

```bash
npm run build && npx cap sync android
```

  y luego ▶️ Run en Android Studio (o `cd android && gradlew.bat assembleDebug` para generar el APK).

## Pendiente / no aplicado

- ❓ **Notificaciones push** ("el docente cerró el período, ya están tus resultados"): requiere backend (FCM + endpoint). No se puede hacer con mocks. Capacitor tiene el plugin `@capacitor/push-notifications` para cuando exista.
- 🔎 **Nombre de la categoría "producción"**: el cliente confirmó las categorías *operacionales / administrativas / comerciales* (✅ docs/08 §3), pero el design system (`--bs-produccion`, `color="produccion"`) y textos usan "producción". Alinear el nombre con el cliente antes de renombrar tokens.
- 🎨 El wizard de decisión está pensado para **una** lista de opciones por caso (modelo `Caso.opciones` actual). Cuando el catálogo tenga las 3 categorías, el paso "Tu decisión" se divide en 3 sub-pasos + resumen.
- ⚠️ Los cambios de UI de este repo **no** están en el repo web. Si se quiere la misma experiencia en navegador móvil, replicar `auth-layout`, `app-shell` y las utilidades `.solo-movil/.solo-escritorio` allá.
- iOS: no se ha agregado la plataforma (requiere macOS + Xcode). `npx cap add ios` cuando haya un Mac.

## Cómo probar

```bash
npm run build && npx cap sync android && npx cap open android   # Run en un emulador
```
Se inicia sesión con las cuentas reales del backend en Render (docente o estudiante). Los estudiantes los crea el docente (manual o Excel en la web). La primera vez del día el login puede tardar hasta un minuto.
