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

import fs from "node:fs";
const index = fs.readFileSync(new URL("../index.html", import.meta.url), "utf8");
const start = index.indexOf("const invNum =");
const end = index.indexOf("\nasync function abrirAdmin(){", start);
assert.ok(start >= 0 && end > start);
const escapeHtml = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
const renderAdmin = new Function("escapeHtml", "setInterval", index.slice(start,end)+"\nreturn renderInventarioAdmin;")(escapeHtml,()=>{});
const fixture = () => ({
  insumos:[{sku:"10033",nombre:"Aceite",grupo:"Salsas",unidad:"litro",unidad_label:"L"}],
  teorico:{conteo_base:4,datos:{"10033":5},actualizado:"2026-12-31T03:31:00Z",ventas_peya:"2026-12-29",ventas_directo:"2026-12-28"},
  comparacion:{id:4,creado:"2026-12-30T21:39:45Z",ventas_peya:"2026-12-29",ventas_directo:"2026-12-28",lineas:[{sku:"10033",debia:0,hay:0,arrastrado:false}]}
});
test("admin: saldo posterior a compras es la primera vista y conserva el conteo",()=>{
  const html=renderAdmin(fixture());
  assert.ok(html.indexOf("Existencias teóricas actuales")<html.indexOf("Comparación del conteo"));
  assert.ok(html.includes(">5</td>"));
  assert.ok(html.includes("29/12")&&html.includes("28/12"));
  assert.ok(html.includes("Contado"));
});
test("admin: los arrastres no se presentan como conteo real ni diferencia confirmada",()=>{
  const j=fixture();j.comparacion.lineas[0].arrastrado=true;
  const html=renderAdmin(j);
  assert.ok(html.includes("No contado"));assert.ok(!html.includes("cuadra"));
});
test("admin: avisa base anterior y falta de cálculo, no inventa valores",()=>{
  const j=fixture();j.teorico.conteo_base=3;
  assert.ok(renderAdmin(j).includes("conteo más reciente"));
  assert.ok(renderAdmin({insumos:j.insumos,teorico:null,comparacion:null}).includes("Todavía no hay inventario teórico"));
});
