# Plan — FIX-02

Se ejecuta por fases, en este orden, con un commit por fase.

## Fase 1 — Retención 2027 y kWh
- Retención según la fecha: 2026 15,25%, 2027 16%, 2028 en adelante 17%.
- Una configuración guardada con la tasa oficial anterior se actualiza sola; un valor propio se respeta.
- Texto del panel PDF con la tasa real (hoy dice "15,25%" fijo).
- `pricePerKwh` por defecto 243,3 y actualización de la configuración guardada que aún tenga 150.

## Fase 2 — PDF que cuadra y guardado igual a lo cotizado
- PDF: bandejas + diseño + servicio = subtotal líquido; líquido + retención = total.
- Retención mostrada = total redondeado − líquido.
- Diseño, servicio y retención se eligen en el Resumen (Step3) y los usan tanto Guardar como PDF.
- Se guarda el total redondeado, el mismo que ve el cliente.

## Fase 3 — Proyectos congelados y validación
- Columna nueva `quote_snapshot` (jsonb) en `projects`: precios, tasa, margen, opciones y filas.
- Detalle, PDF y "Ganancia Real" leen el snapshot.
- Proyectos antiguos sin snapshot: se recalculan como hoy y se marcan como "recalculado".
- Validación: peso y tiempo mayores que 0, minutos 0–59, sin negativos, retención entre 0 y 1
  (un 0 explícito se respeta).

## Fase 4 — Presentación
- Detalle: "Precio Bandeja" → "Costo Bandeja"; "Costo del Proyecto" → "Líquido cobrado";
  "Margen" → "Recargo".
- Inicio: formato CLP; "Proyectos" y "Total cotizado" sobre todos, no solo los últimos 5.
- PDF de varias páginas y texto escapado (nombre de proyecto y bandejas).
- Eliminar `src/components/utils/costCalculator.js` (copia obsoleta).

## Fase 5 — Cobros que faltan (configurables)
- % de fallas: sobre material + electricidad + máquina, antes del recargo, dentro de cada bandeja.
- Mano de obra: monto fijo por cotización, sin recargo, línea propia en el PDF.
- Cobro mínimo: sobre el líquido; la diferencia aparece como "Ajuste por pedido mínimo".

## Impacto
- Cambios en `pricingEngine.js`, `useConfig.js`, `config.js`, `Settings.jsx`, `Step3Summary.jsx`,
  `PdfGenerator.jsx`, `ProjectDetail.jsx`, `SavedProjects.jsx`, `Home.jsx`, `CLAUDE.md`.
- La fase 3 requiere un cambio en la base de Supabase (agregar una columna, sin tocar datos).
- Los precios nuevos suben por retención, kWh y, si se activan, los cobros de la fase 5.
- Pruebas: casos del motor de cálculo y E2E de cotizar → guardar → PDF.

## Preguntas (con propuesta)
1. Cobro mínimo: ¿$5.000 líquido?
2. % de fallas: ¿10%?
3. Mano de obra por cotización: ¿$0 por defecto, hasta que definas un valor?
4. ¿Apruebas el cambio en Supabase de la fase 3?
