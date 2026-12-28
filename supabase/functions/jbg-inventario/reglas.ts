// Reglas del conteo, sin base de datos, para poder probarlas (tests/inventario.test.mjs).
export type Entrada = { sku: string; cantidad: number | null; nota: string; detalle: unknown[] };

// Lo que no se contó, no tocaba contar o quedó con una explicación sin revisar sigue con lo que debía haber.
// Así JBG Análisis no lo toma ni como falta ni como sobrante.
export function arrastre(skus: string[], entradas: Map<string, Entrada>, debia: Record<string, number>, ultima: Record<string, number>) {
  const filas = [];
  for (const sku of skus) {
    const e = entradas.get(sku);
    const d = sku in debia ? Number(debia[sku]) : null;
    const nota = e?.nota || null, contado = e?.cantidad ?? null;
    const seguro = contado !== null && !nota;
    const previo = d !== null ? Math.max(0, d) : ultima[sku] ?? null;
    const cantidad = seguro ? contado : previo ?? contado ?? (nota ? 0 : null);
    if (cantidad === null) continue; // nunca se ha contado: no se inventa
    filas.push({ sku, cantidad, contado, debia: d, nota, revisar: !!nota, arrastrado: !seguro, detalle: e?.detalle ?? [] });
  }
  return filas;
}

// Números para volver a mirar: se alejan más de 40% de lo esperado y no son poca cosa.
export function raros(entradas: Entrada[], debia: Record<string, number>, unidad: Record<string, string>) {
  return entradas.filter((e) => {
    if (e.cantidad === null || !(e.sku in debia)) return false;
    const d = Math.max(0, Number(debia[e.sku])), dif = Math.abs(e.cantidad - d);
    return dif > (unidad[e.sku] === "kg" ? 1 : 8) && dif > 0.4 * Math.max(d, e.cantidad);
  }).map((e) => e.sku);
}
