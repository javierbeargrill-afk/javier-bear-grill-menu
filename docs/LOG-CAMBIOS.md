# Log de cambios — menú y Google

Este registro conserva cambios comprobados. Documentar un resultado operativo no implica que todas las herramientas utilizadas estén incorporadas al repositorio.

## 2026-12-30 — Inventario: existencia teórica actual y conteo histórico (v2.6.5)

Panel Admin → Inventario muestra primero el cálculo vigente de JBG Análisis: conteo base + compras/entradas − consumo de ventas y movimientos cargados. Distingue la hora del cálculo de la sincronización del menú, conserva los cortes de ventas por canal, avisa si la base de conteo está atrasada, y actualiza la lectura cada minuto sólo con el panel visible y sesión admin. La comparación física queda separada; las líneas arrastradas dicen «No contado» sin presentar una diferencia confirmada. Sigue disponible actualización manual.

No se modifica el menú público, precios, horarios, pedidos ni cantidades originales. La lectura automática no importa facturas o ventas faltantes: la actualización de la fuente depende del Cargador y del cierre por canal. El aceite de freír se gestiona en L desde el conteo del 30/12, con galones/fracciones y consumo compartido; la configuración se guarda en el catálogo de inventario, no en los precios del menú. Pruebas: sintaxis del script y casos saldo actual, arrastres, base atrasada y ausencia de cálculo.

## 2026-12-27 — Foto de la orden de 3 tortitas (v2.6.4)

`assets/tortitas-papa-3.jpg` muestra 3 tortitas pequeñas. Es un montaje hecho a partir de `assets/tortita-papa.jpg`, no una foto real del plato; reemplazarla cuando haya una. Sin cambios de precios ni pedidos.

## 2026-12-27 — Descripciones de Loyverse y tortita x3 (v2.6.3)

Se quitan de `menuDisplayOverrides` los textos fijos de Clásica, Doble, Triple, Rompe Yema y Yaj, que todavía prometían tocino y pepinillo y tapaban la descripción de Loyverse. La foto de la tortita pasa al nombre nuevo "Tortita de papa rallada (3 uds.)". Las descripciones de Loyverse se muestran con tildes y eñes en vez de códigos HTML. Sin cambios de precios, pedidos ni funciones.

## 2026-12-26 — Control de apertura y cierre (v2.6.2)

En Panel Admin → General se puede elegir Abrir ahora, Cerrar ahora o Volver al horario automático. Sin selección manual se conserva el horario habitual; la selección permanece hasta volver a automático. Usa la misma configuración autenticada `jbg_config.horarios` con el campo opcional `modo_atencion` (auto/abierto/cerrado), sin alterar los horarios semanales ni desplegar funciones nuevas. El menú visible comprueba el horario al cargar, al recuperar el foco y cada 15 segundos mientras está visible. El cierre bloquea el botón de pedido y la validación de envío en el navegador; se conserva el flujo existente de WhatsApp y order-api.

Pruebas: `node --test tests/horarios.test.cjs` (7 casos aprobados localmente); sintaxis JavaScript comprobada. El modo automático es compatible con configuraciones anteriores sin el campo. No se cambia la apertura excepcional de hoy ni la tarea de restauración de las 23:00.

## 2026-12-23 — Extras dentro de la hamburguesa (v2.6.1)

El modal de cada hamburguesa añade el grupo "Extras" con los artículos de la categoría Extras de Loyverse (Tocino extra, Queso americano extra, Cambio a pan 5"). Cada extra entra al pedido como línea propia con el mismo nombre que en Loyverse; uno de cada extra por hamburguesa desde el modal (más cantidad, desde la categoría Extras). `loyverse-menu` v45 incluye esos artículos en `cx` con tipo `e`. Sin cambios en `order-api`.

## 2026-12-23 — "Arma tu combo" con artículos de combo de Loyverse (v2.6.0)

El modal de cada hamburguesa (categoría Hamburguesas) ofrece una bebida y un acompañante a precio de combo, tomados de las categorías de Loyverse "Bebidas para combos" y "Acompañantes combos y picadas". Cada artículo de combo entra al pedido como línea propia, para que Loyverse descuente su inventario, y no se puede pedir solo: como máximo una bebida y un acompañante de combo por hamburguesa (navegador y `order-api`). `loyverse-menu` deja de tratar REF 10229 como "cambio de papas" y publica la lista en el campo `cx` de cada hamburguesa. `order-api` acepta también productos con opcionales de Loyverse, como "Hamburguesa Clásica (Con pepinillos)". Funciones desplegadas en Supabase el 23-dic-2026 (loyverse-menu v44, order-api v4).

## 2026-10-24 — Primer bloque de SEO local

Preparadas mejoras de título/descripción local, delivery y retiro coordinado, texto visible de servicio y menú JSON-LD completo desde el HTML inicial. La generación diaria actualiza también el schema y la fecha real de cambio del sitemap. Productos, precios, recetas y pedidos conservados. Seguridad, sintaxis JavaScript y 18 pruebas locales aprobadas. Search Console requiere acceso del propietario; no se han leído métricas ni enviado sitemaps. Estado de publicación y verificaciones posteriores: consultar PR y Bitácora. Detalle en [auditoría SEO](SEO-2026-10-24.md).

## 2026-10-15 — Información del negocio actualizada por API

**Estado: aplicado y verificado por dos lecturas posteriores a las 08:47:15 de Panamá (13:47:15 UTC).**

- Descripción actualizada al catálogo actual y a la operación con delivery local y retiro coordinado.
- Horario regular: lunes a viernes 15:30–23:30; sábado y domingo 13:00–23:30, hora de Panamá. Se corrigieron cierres y tramos nocturnos antiguos.
- Categoría principal conservada: Hamburguesería. Categorías adicionales: Comida a domicilio y Restaurante de comida rápida. Se retiraron Tienda de aves de corral, Comida hindú para llevar y Restaurante especializado en chuletas.
- El propietario confirmó que no hay consumo en el local. Se desactivaron Comer allí y Servicio en mesa, conservando delivery y comida para llevar.
- WhatsApp quedó configurado como chat principal y se añadió el enlace de pedidos anticipados a https://menujaviergrill.store/.
- Teléfono, web, enlace de menú, WhatsApp e Instagram ya coincidían con las fuentes vigentes y se verificaron sin reemplazarlos.
- **Confirmación posterior del propietario:** El propietario confirmó el 15-oct-2026 que son correctos el estacionamiento propio gratuito y el acceso de perros al interior y exterior. Esos atributos ya estaban activos en la lectura verificada y se conservaron; no se realizó una nueva escritura en Google ni se renovó OAuth por esta confirmación.

La propuesta de descripción, horarios y categorías pasó primero por `validateOnly=true`. Se conservaron respaldos privados y se comprobaron los campos no seleccionados. `getGoogleUpdated` devolvió `pendingMask` y `diffMask` vacíos al verificar; esto no sustituye una comprobación visual de Search/Maps.

La consulta separada de Place Actions devolvió 403; no se alteraron enlaces de proveedores desde esa API. El atributo disponible `url_order_ahead` sí permitió guardar y verificar el enlace propio. No se inventaron horarios festivos ni otros servicios sin confirmación. La sesión OAuth fue temporal, con credenciales solo en memoria; no se instaló sincronización automática.

Las herramientas locales de la sesión pasaron 8 pruebas de límites de solicitudes. Esta entrada registra una operación real; no incorpora esas herramientas al código versionado.

## 2026-10-14 — Menú nativo publicado, depurado y con fotos

**Estado: aplicado y verificado por API.**

| Comprobación final | Resultado |
| --- | --- |
| Menús gestionados en la colección leída | 1 |
| Categorías | 10 |
| Artículos | 37 |
| Artículos con fotos asociadas | 35 |
| Imágenes únicas creadas por esta integración | 34 |
| Moneda | PAB, precios locales de Loyverse |
| Verificación final de fotos | 17:01:06 Panamá / 22:01:06 UTC |
| Lecturas posteriores de la verificación final | 2 |

Se publicó el catálogo vigente desde el mismo caché de Loyverse que alimenta la web. La primera carga conservó el menú manual anterior y añadió el nuevo; tras autorización expresa se retiró solo el anterior y se verificó un único menú de 37 artículos. El propietario confirmó que el menú cargó bien.

Las imágenes se cargaron como bytes de formato real PNG/JPEG y se vincularon por categoría y nombre. Dos artículos comparten una imagen idéntica, por lo que 34 imágenes únicas cubren 35 productos. La recodificación de Agua en botella conservó los píxeles originales. Se recuperó un bloqueo temporal de escritura del registro privado y se reutilizaron las referencias ya creadas.

### Pendientes concretos

- **Coca-Cola 355 ml:** sustituir el original de 197×197 por una foto de al menos 250×250.
- **Pernil por encargo (Kg):** añadir una foto de origen.
- Comprobar la visibilidad de las fotos en Search/Maps después del procesamiento de Google; las asociaciones por API ya están verificadas.
- Incorporar y revisar las herramientas operativas locales antes de programar sincronización automática. No se instaló publicación periódica en Google.

### Evidencia y límites

- Respaldos privados antes/propuesta/después y registro de medios por URL/SHA-256; no se publican identificadores de cuenta, ficha o medios.
- 36 pruebas automatizadas locales aprobadas, piloto real de foto y dos GET posteriores a la carga final; textos y precios preservados.
- La actualización de este log, del README y de la guía de Google es documental. El adaptador original sigue en el repositorio; el publicador, limpiador y cargador de fotos usados hoy y sus correcciones siguen locales.
- Los estados del 13-oct «404» y «menú no publicado» son antecedentes históricos superados por las lecturas y escrituras reales del 14-oct. No se confirmó la causa del 404.
- No se modificaron precios comerciales, recetas ni inventario de Loyverse; no se borraron fotos existentes del perfil.
- No se guardaron tokens en código, documentación, respaldos o logs. La autorización temporal usada para esta ejecución no instala renovación automática.

Detalles: [Google Business Profile](GOOGLE-BUSINESS-PROFILE.md).

## 2026-10-13 — Adaptador inicial y comprobaciones de acceso

El [PR #9](https://github.com/javierbeargrill-afk/javier-bear-grill-menu/pull/9) incorporó el adaptador y un workflow de previsualización. Se registraron OAuth manual, elegibilidad del perfil y URL de menú correcta. Al cierre de esas pruebas FoodMenus devolvía 404 y no había publicación nativa. Ese corte histórico no describe el estado operativo posterior del 14-oct.


### 2026-10-24 — SEO-003: páginas locales y reseñas
- Páginas de hamburguesas y delivery/retiro con datos del catálogo y configuración existentes.
- Enlaces internos, sitemap de tres URLs y actualización diaria idempotente.
- Enlace oficial de reseñas con invitación neutral. Sin cambios a precios, stock, DB, horarios ni datos privados.
- 20 pruebas locales y controles de seguridad/JS aprobados; despliegue por PR.

### 2026-12-27 — Inventario: debería / hay / diferencia
- `inventario.html`: al enviar el conteo muestra lo que debería haber, lo contado y la diferencia. Mientras se cuenta no se muestra el valor esperado.
- Vista de consulta con `ver=1` en el mismo enlace del personal. Los valores esperados vienen de JBG Análisis por la función `jbg-inventario-csv`; la página no calcula ni guarda claves.
- Sin cambios al menú, precios, pedidos ni horarios. Controles de seguridad, sintaxis y 20 pruebas aprobados.

### 2026-12-27 — Admin: pestaña Inventario y enlaces
- El Panel Admin muestra lo que debería haber, lo contado y la diferencia, y enlaces a los libros de trabajo.
- Los enlaces y la clave del inventario los entrega la función `jbg-admin-enlaces` solo con sesión de admin válida; no están en el repositorio.
- Sin cambios al menú público, precios, pedidos ni horarios.

### 2026-12-27 — Inventario: conteo con unidades fáciles
- `inventario.html`: se cuenta en bolsas, paquetes, piezas o fracción del envase abierto; el sistema convierte a la unidad de JBG Análisis. Botones "No hay", "No lo conté" y "Explicar", momento del conteo y listas semanal (28) y completa (60).
- Lo no contado o por revisar conserva lo que debía haber, para que no salga como falta ni sobrante. Las explicaciones se cierran en `?admin=`.
- Al enviar se avisa qué insumos volver a mirar, sin mostrar lo esperado.
- Para publicar: aplicar `supabase/migrations/20261227_inventario_facil.sql`, desplegar `jbg-inventario` y `jbg-inventario-csv`, y después fusionar. En ese orden la página anterior sigue funcionando.
