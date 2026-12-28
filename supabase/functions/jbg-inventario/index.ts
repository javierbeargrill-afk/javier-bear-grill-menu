// jbg-inventario: conteo semanal de inventario de Javier Bear Grill.
// GET  ?k=<clave_personal>                 -> lista de insumos activos + último conteo
// GET  ?k=<clave_personal>&ver=1           -> lo que debería haber hoy y la comparación del último conteo
// GET  ?admin=<clave_admin>                -> últimos conteos con sus líneas (para Javier)
// POST {k, contado_por, nota, momento, modo, lineas:[{sku,cantidad|null,nota,detalle}]} -> guarda conteo PENDIENTE
// POST {k, accion:"revisar", lineas}       -> códigos que conviene volver a mirar (sin decir cuánto debería haber)
// POST {accion:"resolver", admin, conteo_id, sku, cantidad} -> Javier cierra una línea "Por revisar"
import { createClient } from "npm:@supabase/supabase-js@2";
import { arrastre, raros, type Entrada } from "./reglas.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};
const json = (b: unknown, status = 200) =>
  new Response(JSON.stringify(b), { status, headers: { ...CORS, "Content-Type": "application/json; charset=utf-8" } });

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

async function claves() {
  const { data } = await sb.from("jbg_inv_config").select("clave,valor");
  const m: Record<string, string> = {};
  for (const r of data ?? []) m[r.clave] = r.valor;
  return m;
}

// Lo que debería haber hoy, enviado por JBG Análisis.
async function teorico() {
  const { data } = await sb.from("jbg_inv_teorico").select("*").eq("id", 1).maybeSingle();
  if (!data) return null;
  return { datos: data.datos ?? {}, ventas_peya: data.ventas_peya, ventas_directo: data.ventas_directo, actualizado: data.actualizado, conteo_base: data.conteo_base };
}

async function comparacion(id: number) {
  const { data: c } = await sb.from("jbg_inv_conteos").select("id,creado,contado_por,ventas_hasta").eq("id", id).maybeSingle();
  if (!c) return null;
  const { data: lineas } = await sb.from("jbg_inv_conteo_lineas").select("sku,cantidad,debia,arrastrado").eq("conteo_id", id);
  const [peya, directo] = String(c.ventas_hasta ?? "").split("~");
  return {
    id: c.id, creado: c.creado, contado_por: c.contado_por, ventas_peya: peya || null, ventas_directo: directo || null,
    lineas: (lineas ?? []).map((l) => ({ sku: l.sku, hay: Number(l.cantidad), debia: l.debia === null ? null : Number(l.debia), arrastrado: l.arrastrado })),
  };
}

async function ultimasCantidades() {
  const { data: c } = await sb.from("jbg_inv_conteos").select("id").neq("estado", "DESCARTADO").order("creado", { ascending: false }).limit(1);
  const m: Record<string, number> = {};
  if (!c?.[0]) return m;
  const { data } = await sb.from("jbg_inv_conteo_lineas").select("sku,cantidad").eq("conteo_id", c[0].id);
  for (const l of data ?? []) m[l.sku] = Number(l.cantidad);
  return m;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  const url = new URL(req.url);
  try {
    const k = await claves();
    if (!k.clave_personal || !k.clave_admin) return json({ error: "Falta configurar las claves." }, 503);
    if (req.method === "GET") {
      const admin = url.searchParams.get("admin");
      const campos = "sku,nombre,grupo,orden,unidad,unidad_label,presentaciones,max_razonable,nota,formas,lugar,frecuencia,ayuda";
      if (admin) {
        if (admin !== k.clave_admin) return json({ error: "Clave incorrecta" }, 401);
        const { data: conteos } = await sb.from("jbg_inv_conteos").select("*").neq("estado", "DESCARTADO").order("creado", { ascending: false }).limit(10);
        const ids = (conteos ?? []).map((c) => c.id);
        const { data: lineas } = ids.length ? await sb.from("jbg_inv_conteo_lineas").select("*").in("conteo_id", ids) : { data: [] };
        const { data: insumos } = await sb.from("jbg_inv_insumos").select(campos);
        return json({ conteos, lineas, insumos });
      }
      if (url.searchParams.get("k") !== k.clave_personal) return json({ error: "Enlace no válido. Pide el enlace a Javier." }, 401);
      const { data: insumos, error } = await sb.from("jbg_inv_insumos").select(campos).eq("activo", true).order("orden");
      if (error) throw error;
      const { data: ult } = await sb.from("jbg_inv_conteos").select("id,creado,contado_por,estado").neq("estado", "DESCARTADO").order("creado", { ascending: false }).limit(1);
      if (url.searchParams.get("ver") === "1") {
        return json({ insumos, teorico: await teorico(), comparacion: ult?.[0] ? await comparacion(ult[0].id) : null });
      }
      return json({ insumos, ultimo: ult?.[0] ? { creado: ult[0].creado, contado_por: ult[0].contado_por, estado: ult[0].estado } : null });
    }

    if (req.method === "POST") {
      const b = await req.json().catch(() => null);
      if (b?.accion === "resolver") {
        if (b.admin !== k.clave_admin) return json({ error: "Clave incorrecta" }, 401);
        const cant = b.cantidad, id = Number(b.conteo_id);
        if (typeof cant !== "number" || !isFinite(cant) || cant < 0 || cant > 100000 || !Number.isInteger(id)) return json({ error: "Cantidad no válida." }, 400);
        const { data, error } = await sb.from("jbg_inv_conteo_lineas").update({ cantidad: cant, arrastrado: false, revisar: false })
          .eq("conteo_id", id).eq("sku", String(b.sku ?? "")).eq("revisar", true).select("sku");
        if (error) throw error;
        return data?.length ? json({ ok: true }) : json({ error: "Esa línea ya no está por revisar." }, 404);
      }
      if (!b || b.k !== k.clave_personal) return json({ error: "Enlace no válido. Pide el enlace a Javier." }, 401);
      const { data: ins } = await sb.from("jbg_inv_insumos").select("sku,unidad").eq("activo", true);
      const unidad: Record<string, string> = Object.fromEntries((ins ?? []).map((r) => [r.sku, r.unidad]));
      const entradas = new Map<string, Entrada>();
      for (const l of Array.isArray(b.lineas) ? b.lineas : []) {
        const sku = String(l?.sku ?? "");
        const cant = l?.cantidad === null ? null : Number(l?.cantidad);
        if (!(sku in unidad) || entradas.has(sku) || (cant !== null && (!isFinite(cant) || cant < 0 || cant > 100000))) {
          return json({ error: `Dato no válido en ${sku || "un ingrediente"}.` }, 400);
        }
        const detalle = Array.isArray(l.detalle) ? l.detalle.slice(0, 10).map((d: any) => ({
          presentacion: String(d?.presentacion ?? "").slice(0, 80), cantidad: Number(d?.cantidad) || 0, contenido: Number(d?.contenido) || 0,
        })) : [];
        entradas.set(sku, { sku, cantidad: cant === null ? null : Math.round(cant * 1000) / 1000, nota: String(l?.nota ?? "").trim().slice(0, 300), detalle });
      }
      // La comparación es un extra: si falla, el conteo se guarda igual.
      const t = await teorico().catch(() => null);
      const datos: Record<string, number> = t?.datos ?? {};
      if (b.accion === "revisar") return json({ ok: true, raros: raros([...entradas.values()], datos, unidad) });

      const por = String(b.contado_por ?? "").trim().slice(0, 60);
      if (!por) return json({ error: "Escribe tu nombre." }, 400);
      if (!entradas.size) return json({ error: "El conteo está vacío." }, 400);
      const faltan = Object.keys(unidad).filter((s) => !entradas.has(s));
      if (!b.modo && faltan.length) return json({ error: `Faltan ${faltan.length} ingredientes por contar.` }, 400); // página anterior
      const filas = arrastre(Object.keys(unidad), entradas, datos, await ultimasCantidades());
      const { data: c, error: e1 } = await sb.from("jbg_inv_conteos").insert({
        contado_por: por, nota: String(b.nota ?? "").slice(0, 500) || null, lineas: filas.length,
        momento: ["antes", "servicio", "cierre"].includes(b.momento) ? b.momento : null,
        modo: b.modo === "completo" ? "completo" : b.modo ? "semanal" : null,
        ventas_hasta: t ? `${t.ventas_peya}~${t.ventas_directo}` : null,
      }).select("id,creado").single();
      if (e1) throw e1;
      const { error: e2 } = await sb.from("jbg_inv_conteo_lineas").insert(filas.map((f) => ({ ...f, conteo_id: c.id })));
      if (e2) {
        await sb.from("jbg_inv_conteos").delete().eq("id", c.id);
        throw e2;
      }
      return json({ ok: true, id: c.id, creado: c.creado, comparacion: await comparacion(c.id).catch(() => null) });
    }
    return json({ error: "Método no permitido" }, 405);
  } catch (e) {
    console.error(e);
    return json({ error: "Error del servidor. Intenta de nuevo en un momento." }, 500);
  }
});
