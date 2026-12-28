import test from "node:test";
import assert from "node:assert/strict";
import { arrastre, raros } from "../supabase/functions/jbg-inventario/reglas.ts";
const e = (sku, cantidad, nota = "") => [sku, { sku, cantidad, nota, detalle: [] }];
test("contado, sin contar, explicado y fuera de la lista", () => {
  const f = arrastre(["a", "b", "c", "d", "x"], new Map([e("a", 5), e("b", null), e("c", 9, "no entiendo")]), { a: 7, b: 3, c: 4 }, { d: 2 });
  const m = Object.fromEntries(f.map((r) => [r.sku, r]));
  assert.equal(m.a.cantidad, 5); assert.equal(m.a.arrastrado, false);
  assert.equal(m.b.cantidad, 3); assert.equal(m.b.arrastrado, true);
  assert.equal(m.c.cantidad, 4); assert.equal(m.c.contado, 9); assert.equal(m.c.revisar, true);
  assert.equal(m.d.cantidad, 2); assert.ok(!("x" in m));
});
test("un cero contado es cero, no arrastre", () => {
  const [r] = arrastre(["a"], new Map([e("a", 0)]), { a: 7 }, {});
  assert.equal(r.cantidad, 0); assert.equal(r.arrastrado, false);
});
test("los errores del 27-dic se marcan y lo correcto no", () => {
  const u = { zero: "unidad", papas: "kg", papel: "unidad", carne: "kg", canada: "unidad" };
  const l = [e("zero", 7), e("papas", 12.475), e("papel", 11), e("carne", 27.216), e("canada", 17)].map((x) => x[1]);
  assert.deepEqual(raros(l, { zero: 87, papas: 23.09, papel: 182, carne: 28.9, canada: 22 }, u), ["zero", "papas", "papel"]);
});
