/** Precio sugerido: Costo / (1 - (MargenGanancia / 100)) */
export function calcPrecioSugerido(costo, margenGanancia) {
  const c = parseFloat(costo);
  const m = parseFloat(margenGanancia);
  if (!c || c <= 0 || Number.isNaN(m)) return null;
  if (m >= 100) return null;
  const divisor = 1 - m / 100;
  if (divisor <= 0) return null;
  return c / divisor;
}

/** Verde si venta >= sugerido; rojo si venta < sugerido (o sin venta con sugerido válido) */
export function estilosValidacionVenta(venta, precioSugerido, T) {
  const sugerido =
    precioSugerido != null && !Number.isNaN(precioSugerido) && precioSugerido > 0;
  if (!sugerido) {
    return { color: T.text, bg: T.surfaceAlt };
  }
  const v = parseFloat(venta) || 0;
  if (v >= precioSugerido) {
    return { color: T.green, bg: T.greenBg };
  }
  return { color: T.red, bg: T.redBg };
}

/** Orden persistente de ítems en pestaña Precios */
export function sincronizarOrdenPrecios(ordenActual, recetasConPrecio) {
  const idsActivos = new Set(recetasConPrecio.map((r) => r.id));
  const limpio = (ordenActual || []).filter((id) => idsActivos.has(id));
  const enOrden = new Set(limpio);
  recetasConPrecio.forEach((r) => {
    if (!enOrden.has(r.id)) limpio.push(r.id);
  });
  return limpio;
}

export function ordenarRecetasPorIds(recetas, idsOrden) {
  const map = new Map((idsOrden || []).map((id, i) => [id, i]));
  return [...recetas].sort((a, b) => {
    const ia = map.has(a.id) ? map.get(a.id) : Number.MAX_SAFE_INTEGER;
    const ib = map.has(b.id) ? map.get(b.id) : Number.MAX_SAFE_INTEGER;
    if (ia !== ib) return ia - ib;
    return a.nombre.localeCompare(b.nombre, "es");
  });
}
