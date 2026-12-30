// jbg-inventario-csv: puente entre los conteos de inventario y JBG Analisis (IMPORTDATA). Misma clave que jbg-recetario-sync.
// Sin 'guardar': entrega los conteos en CSV (no incluye DESCARTADOS).
// guardar=teorico: la hoja manda lo que deberia haber hoy. v=peya~directo~conteo_base, d=codigo:cantidad,...
// guardar=dif: la hoja manda lo que debia haber en un conteo ya hecho. c=id del conteo, v=peya~directo, d=codigo:cantidad,...
// Las lineas arrastradas (no contadas o por revisar) siguen siempre a lo que debia haber: ni falta ni sobrante.
const equal = (a: string, b: string) => { if (!a || a.length !== b.length) return false; let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0; };
const err = (e: string, s: number) => new Response(JSON.stringify({ error: e }), { status: s, headers: { 'Content-Type': 'application/json' } });
const csvOk = (t: string) => new Response(t, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'no-store' } });
const esFecha = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

Deno.serve(async (req: Request) => {
  if (req.method !== 'GET') return err('method_not_allowed', 405);
  const base = Deno.env.get('SUPABASE_URL'), key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!base || !key) return err('server_configuration_missing', 503);
  const h = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
  const q = new URL(req.url).searchParams;
  const a = await fetch(`${base}/rest/v1/rpc/jbg_get_recetario_sync_key`, { method: 'POST', headers: h, body: '{}' });
  if (!a.ok) return err('authorization_unavailable', 503);
  const esperada = await a.json();
  if (typeof esperada !== 'string' || !equal(q.get('k') || '', esperada)) return err('unauthorized', 401);

  const guardar = q.get('guardar');
  if (guardar) {
    const datos: Record<string, number> = {};
    for (const p of (q.get('d') || '').split(',')) {
      const i = p.lastIndexOf(':'); if (i < 1) continue;
      const sku = p.slice(0, i), n = Number(p.slice(i + 1));
      if (!/^[A-Za-z0-9-]{1,40}$/.test(sku) || !isFinite(n) || Math.abs(n) > 100000) return err('dato_no_valido', 400);
      datos[sku] = n;
    }
    if (!Object.keys(datos).length) return err('sin_datos', 400);
    const [peya, directo, cb] = (q.get('v') || '').split('~');
    if (!esFecha(peya || '') || !esFecha(directo || '')) return err('fecha_no_valida', 400);
    if (guardar === 'teorico') {
      const r = await fetch(`${base}/rest/v1/jbg_inv_teorico?on_conflict=id`, { method: 'POST', headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify([{ id: 1, conteo_base: Number(cb) || null, datos, ventas_peya: peya, ventas_directo: directo, actualizado: new Date().toISOString() }]) });
      return r.ok ? csvOk(`enviado,${Object.keys(datos).length}`) : err('store_failed', 502);
    }
    if (guardar === 'dif') {
      const c = Number(q.get('c')); if (!Number.isInteger(c) || c < 1) return err('conteo_no_valido', 400);
      const l = await fetch(`${base}/rest/v1/jbg_inv_conteo_lineas?conteo_id=eq.${c}&select=conteo_id,sku,cantidad,arrastrado`, { headers: h });
      if (!l.ok) return err('source_failed', 502);
      const filas: any[] = (await l.json()).map((x: any) => {
        const debia = x.sku in datos ? datos[x.sku] : null;
        return { ...x, debia, cantidad: x.arrastrado && debia !== null ? Math.max(0, debia) : x.cantidad };
      });
      if (!filas.length) return err('conteo_no_existe', 404);
      const r = await fetch(`${base}/rest/v1/jbg_inv_conteo_lineas?on_conflict=conteo_id,sku`, { method: 'POST', headers: { ...h, Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(filas) });
      const r2 = await fetch(`${base}/rest/v1/jbg_inv_conteos?id=eq.${c}`, { method: 'PATCH', headers: { ...h, Prefer: 'return=minimal' }, body: JSON.stringify({ ventas_hasta: `${peya}~${directo}` }) });
      return r.ok && r2.ok ? csvOk(`enviado,${Object.keys(datos).length}`) : err('store_failed', 502);
    }
    return err('accion_no_valida', 400);
  }

  const rc = await fetch(`${base}/rest/v1/jbg_inv_conteos?estado=neq.DESCARTADO&select=id,creado,contado_por,estado,momento&order=creado.desc&limit=12`, { headers: h });
  if (!rc.ok) return err('source_failed', 502);
  const conteos: any[] = await rc.json();
  const filas: any[][] = [['conteo', 'fecha', 'hora', 'contado_por', 'estado', 'codigo', 'cantidad']];
  if (conteos.length) {
    const rl = await fetch(`${base}/rest/v1/jbg_inv_conteo_lineas?conteo_id=in.(${conteos.map((c) => c.id).join(',')})&select=conteo_id,sku,cantidad&order=conteo_id,sku&limit=1000`, { headers: h });
    if (!rl.ok) return err('source_failed', 502);
    const lineas: any[] = await rl.json();
    const por: Record<string, any> = {};
    conteos.forEach((c) => {
      const p = new Date(Date.parse(c.creado) - 5 * 3600 * 1000).toISOString(); // hora de Panama (UTC-5)
      // La hoja decide por la hora (antes del mediodia = antes de abrir). Si quien cuenta marco 'antes de abrir', manda eso.
      const hora = c.momento === 'antes' && p.slice(11, 13) >= '12' ? '11:59' : p.slice(11, 16);
      por[c.id] = [c.id, p.slice(0, 10), hora, c.contado_por, c.estado];
    });
    lineas.forEach((l) => filas.push([...por[l.conteo_id], l.sku, Number(l.cantidad)]));
  }
  const celda = (v: any) => { const x = v === null || v === undefined ? '' : String(v); return /[",\n]/.test(x) ? '"' + x.replace(/"/g, '""') + '"' : x; };
  return csvOk(filas.map((f) => f.map(celda).join(',')).join('\n'));
});
