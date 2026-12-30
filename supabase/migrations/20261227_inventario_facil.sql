-- Conteo de inventario fácil: solo agrega columnas; la página anterior sigue funcionando.
-- Pesos de tomate, cebolla y lechuga: promedio USDA, provisional hasta pesar los del local.
alter table public.jbg_inv_insumos
  add column if not exists formas jsonb,
  add column if not exists lugar text,
  add column if not exists frecuencia text not null default 'semanal' check (frecuencia in ('semanal','mensual')),
  add column if not exists ayuda text;
alter table public.jbg_inv_conteos
  add column if not exists momento text check (momento in ('antes','servicio','cierre')),
  add column if not exists modo text;
alter table public.jbg_inv_conteo_lineas
  add column if not exists nota text,
  add column if not exists contado numeric,
  add column if not exists arrastrado boolean not null default false,
  add column if not exists revisar boolean not null default false;

update public.jbg_inv_insumos i set lugar=v.lugar, frecuencia=v.frecuencia, formas=v.formas, ayuda=v.ayuda, updated_at=now()
from (values
('10068','Congelador','semanal','[{"t": "Bolsas cerradas de 10 libras", "c": 4.536}, {"t": "Bolsa abierta", "c": 4.536, "f": true}, {"t": "Carnes ya porcionadas", "c": 0.09}]'::jsonb,null),
('10036','Congelador','semanal','[{"t": "Paquetes cerrados de 2.70 kg", "c": 2.7}, {"t": "Paquete de 2.70 kg abierto", "c": 2.7, "f": true}]'::jsonb,'Verifica el peso del paquete. Si es otra presentación, pesa o explica; no supongas 2.70 kg.'),
('10163','Congelador','semanal','[{"t": "Bolsas cerradas", "c": 80}, {"t": "Órdenes de 10", "c": 10}, {"t": "Sueltos", "c": 1}]'::jsonb,null),
('JBG-INGR-TENDERS-KG','Congelador','semanal','[{"t": "Bolsas cerradas", "c": 1.25}, {"t": "Bolsa abierta", "c": 1.25, "f": true}]'::jsonb,null),
('10166','Congelador','semanal','[{"t": "Paquetes cerrados", "c": 4.536}, {"t": "Alitas sueltas", "c": 0.1008}]'::jsonb,null),
('10041','Congelador','semanal','[{"t": "Bolsas cerradas de 2.5 kg", "c": 2.5}, {"t": "Bolsa de 2.5 kg abierta", "c": 2.5, "f": true}, {"t": "Bolsas McCain cerradas de 5.5 lb", "c": 2.495}, {"t": "McCain 5.5 lb abierta", "c": 2.495, "f": true}]'::jsonb,'Lee el peso en la etiqueta. Si hay caja cerrada, cuenta las bolsas que trae; nunca cuentes caja y bolsas dos veces.'),
('10234','Congelador','mensual','[{"t": "Bolsas cerradas de las pequeñas", "c": 21}, {"t": "Pequeñas sueltas", "c": 0.3333}, {"t": "Cuadradas grandes", "c": 1}]'::jsonb,null),
('10211','Congelador','mensual','[{"t": "Piezas", "c": 1}]'::jsonb,null),
('10247','Congelador','mensual','[{"t": "Bolsas cerradas", "c": 1.13}, {"t": "Bolsa abierta", "c": 1.13, "f": true}]'::jsonb,null),
('10212','Congelador','mensual','[{"t": "Gramos, si lo pesaste", "c": 0.001}]'::jsonb,'Si no hay pesa, toca Explicar y di cuánto ves.'),
('10035','Nevera','semanal','[{"t": "Paquetes cerrados", "c": 21}, {"t": "Sueltas", "c": 1}]'::jsonb,null),
('10069','Nevera','semanal','[{"t": "Paquetes grandes de Sysco cerrados", "c": 160}, {"t": "Paquetes pequeños cerrados", "c": 40}, {"t": "Lonjas sueltas", "c": 1}]'::jsonb,null),
('10073','Nevera','semanal','[{"t": "Envases grandes de 3 kg cerrados", "c": 3}, {"t": "Grande abierto", "c": 3, "f": true}, {"t": "Envases de 1 litro", "c": 1}]'::jsonb,null),
('10091','Nevera','semanal','[{"t": "Galones llenos de Miracle Whip", "c": 4}, {"t": "Galones llenos de otra marca", "c": 3.55}, {"t": "El que está abierto", "c": 4, "f": true}]'::jsonb,null),
('10048','Nevera','semanal','[{"t": "Galones llenos", "c": 4.28}, {"t": "El que está abierto", "c": 4.28, "f": true}]'::jsonb,null),
('10213','Nevera','mensual','[{"t": "Envase French’s de 105 oz cerrado (2.98 kg)", "c": 2.98}, {"t": "French’s 105 oz abierto", "c": 2.98, "f": true}]'::jsonb,'Si el envase es distinto, pesa su contenido o usa Explicar; no se supone el peso de un galón.'),
('10021','Nevera','semanal','[{"t": "Galones Kraft llenos (peso aproximado)", "c": 3.92}, {"t": "Galón Kraft abierto (estimación)", "c": 3.92, "f": true}]'::jsonb,'Si es una botella de 200 ml u otra presentación, pesa el contenido o explica lo que ves; no conviertas ml a kg sin peso.'),
('10210','Nevera','mensual','[{"t": "Envases de 1 kg llenos", "c": 1}, {"t": "El que está abierto", "c": 1, "f": true}]'::jsonb,null),
('10216','Nevera','semanal','[{"t": "Tomates (peso promedio provisional)", "c": 0.123}]'::jsonb,'Si tienes pesa, usa los gramos reales en vez de contar unidades.'),
('10071','Nevera','semanal','[{"t": "Lechugas (peso promedio provisional)", "c": 0.539}, {"t": "Lechuga empezada (estimación)", "c": 0.539, "f": true}]'::jsonb,'Si tienes pesa, usa los gramos reales en vez de contar unidades.'),
('10129','Nevera','semanal','[{"t": "Cebollas (peso promedio provisional)", "c": 0.11}]'::jsonb,'Si tienes pesa, usa los gramos reales en vez de contar unidades.'),
('10135','Nevera','mensual','[{"t": "Cartones de 30", "c": 30}, {"t": "Huevos sueltos", "c": 1}]'::jsonb,null),
('JBG-INGR-QUESO-DURO','Nevera','mensual','[{"t": "Paquetes cerrados", "c": 0.4}, {"t": "El que está abierto", "c": 0.4, "f": true}]'::jsonb,null),
('10074','Nevera','mensual','[{"t": "Galones llenos", "c": 1}, {"t": "El que está abierto", "c": 1, "f": true}]'::jsonb,null),
('10217','Nevera','mensual','[{"t": "Galones llenos", "c": 600}, {"t": "El que está abierto", "c": 600, "f": true}]'::jsonb,null),
('10066','Estante','semanal','[{"t": "Cajas cerradas de Sysco", "c": 96}, {"t": "Paquetes de 8", "c": 8}, {"t": "Panes sueltos", "c": 1}]'::jsonb,null),
('10208','Estante','semanal','[{"t": "Paquetes de 6", "c": 6}, {"t": "Panes sueltos", "c": 1}]'::jsonb,null),
('10017','Estante','semanal','[{"t": "Paquetes de 12", "c": 12}, {"t": "Panes sueltos", "c": 1}]'::jsonb,null),
('10033','Estante','semanal','[{"t": "Cajas de 35 libras", "c": 15.88}, {"t": "Botellas llenas de 1.5 litros", "c": 1.38}, {"t": "Botella abierta", "c": 1.38, "f": true}]'::jsonb,'No cuentes el aceite que está en la freidora.'),
('10054','Estante','mensual','[{"t": "Frascos o bolsas de 150 g", "c": 0.15}, {"t": "El que está abierto", "c": 0.15, "f": true}]'::jsonb,null),
('10042','Estante','mensual','[{"t": "Envases grandes de 1 kg", "c": 1}, {"t": "Grande abierto", "c": 1, "f": true}, {"t": "Envases pequeños de 200 g", "c": 0.2}]'::jsonb,null),
('10222','Estante','mensual','[{"t": "Gramos, si lo pesaste", "c": 0.001}]'::jsonb,'Si no hay pesa, toca Explicar y di cuánto ves.'),
('10051','Nevera','mensual','[{"t": "Gramos, si lo pesaste", "c": 0.001}]'::jsonb,'Si no hay pesa, toca Explicar y di cuánto ves.'),
('10027','Bebidas','semanal','[{"t": "Cajas de 35", "c": 35}, {"t": "Paquetes de 12", "c": 12}, {"t": "Latas sueltas", "c": 1}]'::jsonb,null),
('JBG-INGR-COCAZERO355','Bebidas','semanal','[{"t": "Paquetes de 12", "c": 12}, {"t": "Latas sueltas", "c": 1}]'::jsonb,null),
('10010','Bebidas','semanal','[{"t": "Paquetes de 12", "c": 12}, {"t": "Latas sueltas", "c": 1}]'::jsonb,null),
('10038','Bebidas','semanal','[{"t": "Paquetes de 12", "c": 12}, {"t": "Latas sueltas", "c": 1}]'::jsonb,null),
('10028','Bebidas','mensual','[{"t": "Paquetes de 12", "c": 12}, {"t": "Sueltas", "c": 1}]'::jsonb,null),
('10241','Bebidas','semanal','[{"t": "Cajas de 12", "c": 12}, {"t": "Sueltos", "c": 1}]'::jsonb,null),
('10043','Bebidas','semanal','[{"t": "Paquetes de 24", "c": 24}, {"t": "Sueltas", "c": 1}]'::jsonb,null),
('10242','Bebidas','mensual','[{"t": "Cajas de 15", "c": 15}, {"t": "Sueltas", "c": 1}]'::jsonb,null),
('10251','Bebidas','mensual','[{"t": "Cajas de 15", "c": 15}, {"t": "Sueltas", "c": 1}]'::jsonb,null),
('10252','Bebidas','semanal','[{"t": "Cajas de 15", "c": 15}, {"t": "Sueltas", "c": 1}]'::jsonb,null),
('10072','Empaques','semanal','[{"t": "Paquetes cerrados de 100", "c": 100}, {"t": "Paquete abierto", "c": 100, "f": true}]'::jsonb,null),
('10219','Empaques','semanal','[{"t": "Paquetes cerrados de 50", "c": 50}, {"t": "Paquete abierto", "c": 50, "f": true}]'::jsonb,null),
('10214','Empaques','mensual','[{"t": "Rollos nuevos de 200 pies", "c": 200}, {"t": "Rollo en uso", "c": 200, "f": true}]'::jsonb,null),
('10220','Empaques','mensual','[{"t": "Paquetes de 100", "c": 100}, {"t": "Paquetes de 50", "c": 50}, {"t": "Sueltos", "c": 1}]'::jsonb,null),
('10225','Empaques','mensual','[{"t": "Paquetes cerrados de 100", "c": 100}, {"t": "Paquete abierto", "c": 100, "f": true}]'::jsonb,null),
('10215','Empaques','mensual','[{"t": "Paquetes cerrados de 50", "c": 50}, {"t": "Paquete abierto", "c": 50, "f": true}]'::jsonb,null),
('10128','Empaques','mensual','[{"t": "Paquetes cerrados de 50", "c": 50}, {"t": "Paquete abierto", "c": 50, "f": true}]'::jsonb,null),
('145','Empaques','mensual','[{"t": "Paquetes cerrados de 50", "c": 50}, {"t": "Paquete abierto", "c": 50, "f": true}]'::jsonb,null),
('82','Empaques','mensual','[{"t": "Paquetes cerrados de 50", "c": 50}, {"t": "Paquete abierto", "c": 50, "f": true}]'::jsonb,null),
('83','Empaques','mensual','[{"t": "Paquetes cerrados de 50", "c": 50}, {"t": "Paquete abierto", "c": 50, "f": true}]'::jsonb,null),
('10218','Empaques','mensual','[{"t": "Envases", "c": 1}]'::jsonb,null),
('10223','Congelador','mensual','[{"t": "Piezas", "c": 1}]'::jsonb,null),
('10224','Congelador','mensual','[{"t": "Piezas", "c": 1}]'::jsonb,null),
('10237','Congelador','mensual','[{"t": "Piezas", "c": 1}]'::jsonb,null),
('10246','Estante','mensual','[{"t": "Piezas", "c": 1}]'::jsonb,null),
('10078','Congelador','mensual','[{"t": "Piezas", "c": 1}]'::jsonb,null),
('10209','Nevera','mensual','[{"t": "Galones llenos", "c": 4.05}, {"t": "El que está abierto", "c": 4.05, "f": true}]'::jsonb,null)
) as v(sku,lugar,frecuencia,formas,ayuda) where i.sku=v.sku;

-- Alternativa medida: evitar conversiones estimadas cuando se dispone de pesa.
update public.jbg_inv_insumos
set formas = formas || '[{"t":"Gramos pesados (solo lo que no contaste arriba)","c":0.001}]'::jsonb
where activo and unidad='kg' and formas is not null
  and not exists (select 1 from jsonb_array_elements(formas) f where (f->>'c')::numeric=0.001);
