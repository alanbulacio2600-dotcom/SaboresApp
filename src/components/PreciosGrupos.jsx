import { Share2, ChevronUp, ChevronDown } from "lucide-react";
import { normalizarGrupo } from "../constants/recetasGrupos.js";

export default function PreciosGrupos({
  recetasPrecios,
  preciosOrden,
  calcCosto,
  fmtPeso,
  T,
  card,
  btn,
  compartirPlato,
  onMoverArriba,
  onMoverAbajo,
}) {
  const ordenGlobal = preciosOrden?.length
    ? preciosOrden
    : recetasPrecios.map((r) => r.id);
  const indiceGlobal = (id) => {
    const i = ordenGlobal.indexOf(id);
    return i >= 0 ? i : Number.MAX_SAFE_INTEGER;
  };

  const groups = recetasPrecios.reduce((acc, r) => {
    const key = normalizarGrupo(r.grupo);
    if (!acc[key]) acc[key] = [];
    acc[key].push(r);
    return acc;
  }, {});

  Object.keys(groups).forEach((key) => {
    groups[key].sort((a, b) => indiceGlobal(a.id) - indiceGlobal(b.id));
  });

  const gruposOrdenados = Object.entries(groups).sort(
    ([, itemsA], [, itemsB]) => {
      const minA = Math.min(...itemsA.map((r) => indiceGlobal(r.id)));
      const minB = Math.min(...itemsB.map((r) => indiceGlobal(r.id)));
      return minA - minB;
    }
  );

  return (
    <>
      {gruposOrdenados.map(([grupo, items]) => (
        <div key={grupo} style={{ marginBottom: 14 }}>
          <p
            style={{
              margin: "0 0 8px",
              fontSize: 12,
              fontWeight: 700,
              color: T.muted,
              textTransform: "uppercase",
              letterSpacing: 0.7,
            }}
          >
            {grupo}
          </p>
          {items.map((r) => {
            const costo = calcCosto(r);
            const venta = parseFloat(r.precioVenta) || 0;
            const margen = venta > 0 ? ((venta - costo) / venta) * 100 : 0;
            const idx = indiceGlobal(r.id);
            const puedeSubir = idx > 0 && idx < Number.MAX_SAFE_INTEGER;
            const puedeBajar =
              idx < ordenGlobal.length - 1 && idx < Number.MAX_SAFE_INTEGER;

            return (
              <div
                key={r.id}
                style={{ ...card(), padding: 14, marginBottom: 8 }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 4,
                      flexShrink: 0,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onMoverArriba?.(r.id)}
                      disabled={!puedeSubir}
                      style={{
                        ...btn(T.surfaceAlt, T.sub, T.border),
                        padding: "4px 8px",
                        opacity: puedeSubir ? 1 : 0.35,
                        cursor: puedeSubir ? "pointer" : "not-allowed",
                      }}
                      aria-label="Subir en el menú"
                    >
                      <ChevronUp size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onMoverAbajo?.(r.id)}
                      disabled={!puedeBajar}
                      style={{
                        ...btn(T.surfaceAlt, T.sub, T.border),
                        padding: "4px 8px",
                        opacity: puedeBajar ? 1 : 0.35,
                        cursor: puedeBajar ? "pointer" : "not-allowed",
                      }}
                      aria-label="Bajar en el menú"
                    >
                      <ChevronDown size={16} />
                    </button>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 15,
                        fontWeight: 700,
                        color: T.text,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {r.nombre}
                    </p>
                    <p
                      style={{ margin: "2px 0 0", fontSize: 12, color: T.sub }}
                    >
                      Costo {fmtPeso(costo)} · Margen {margen.toFixed(0)}%
                    </p>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 6,
                      flexShrink: 0,
                    }}
                  >
                    <p
                      style={{
                        margin: 0,
                        fontSize: 18,
                        fontWeight: 800,
                        color: T.text,
                      }}
                    >
                      {fmtPeso(venta)}
                    </p>
                    <button
                      onClick={() => compartirPlato(r)}
                      style={{
                        ...btn(T.blueBg, T.blue, T.blueBd),
                        padding: "8px 10px",
                      }}
                    >
                      <Share2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </>
  );
}
