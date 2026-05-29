import { useState, useEffect } from "react";
import { ChevronRight, Plus, Trash2, Check } from "lucide-react";
import {
  GRUPO_SIN_GRUPO,
  gruposParaSelectConActual,
  normalizarGrupo,
} from "../constants/recetasGrupos.js";
import {
  calcPrecioSugerido,
  estilosValidacionVenta,
} from "../utils/precioSugerido.js";

export default function RecetaDetalle({
  receta,
  productos,
  onVolver,
  updateReceta,
  onGuardarGrupo,
  grupos,
  removeIngrediente,
  addIngrediente,
  ingSearch,
  setIngSearch,
  ingCant,
  setIngCant,
  ingUnidad,
  setIngUnidad,
  ingSel,
  setIngSel,
  ingResults,
  calcCosto,
  costoIngrediente,
  fmtPeso,
  UNIDADES,
  T,
  card,
  btn,
  inp,
  selS,
}) {
  const [grupoEdit, setGrupoEdit] = useState(GRUPO_SIN_GRUPO);
  const [nuevoGrupoNombre, setNuevoGrupoNombre] = useState("");
  const [margenEdit, setMargenEdit] = useState(0);

  useEffect(() => {
    if (receta) {
      setGrupoEdit(normalizarGrupo(receta.grupo));
      setNuevoGrupoNombre("");
      setMargenEdit(parseFloat(receta.margenDeseado) || 0);
    }
  }, [receta?.id, receta?.grupo, receta?.margenDeseado]);

  if (!receta) {
    return (
      <div style={{ padding: 16, textAlign: "center", color: T.muted }}>
        Receta no encontrada.
      </div>
    );
  }

  const grupoGuardado = normalizarGrupo(receta.grupo);
  const grupoDirty = grupoEdit !== grupoGuardado;
  const opcionesGrupo = gruposParaSelectConActual(grupos, grupoEdit);

  const handleGrupoChange = (e) => {
    setGrupoEdit(e.target.value);
  };

  const aplicarNuevoGrupo = () => {
    if (!nuevoGrupoNombre.trim()) return;
    setGrupoEdit(normalizarGrupo(nuevoGrupoNombre));
    setNuevoGrupoNombre("");
  };

  const handleConfirmarGrupo = () => {
    if (!grupoDirty || typeof onGuardarGrupo !== "function") return;
    onGuardarGrupo(receta.id, grupoEdit);
  };

  const costoTotal = calcCosto(receta);
  const venta = parseFloat(receta.precioVenta) || 0;
  const precioSugerido = calcPrecioSugerido(costoTotal, margenEdit);
  const valVenta = estilosValidacionVenta(venta, precioSugerido, T);
  const ganancia = venta > 0 ? venta - costoTotal : 0;
  const margenPct = venta > 0 ? (ganancia / venta) * 100 : 0;

  const selectGrupoStyle = {
    ...selS,
    padding: "2px 8px",
    fontSize: 11,
    fontWeight: 600,
    flex: 1,
    minWidth: 0,
    cursor: "pointer",
    background: T.blueBg,
    color: T.blue,
    border: `1px solid ${T.blueBd || "transparent"}`,
    borderRadius: 6,
  };

  return (
    <>
      <button
        onClick={onVolver}
        style={{
          ...btn(T.surfaceAlt, T.sub, T.border),
          width: "100%",
          marginBottom: 12,
        }}
      >
        <ChevronRight size={15} style={{ transform: "rotate(180deg)" }} />{" "}
        Volver a recetas
      </button>

      <div style={{ ...card(), padding: 16, marginBottom: 12 }}>
        <p
          style={{
            margin: "0 0 8px",
            fontSize: 16,
            fontWeight: 700,
            color: T.text,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {receta.nombre}
        </p>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginBottom: 10,
          }}
        >
          <select
            value={grupoEdit}
            onChange={handleGrupoChange}
            style={selectGrupoStyle}
          >
            <option value={GRUPO_SIN_GRUPO}>{GRUPO_SIN_GRUPO}</option>
            {opcionesGrupo.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleConfirmarGrupo}
            disabled={!grupoDirty}
            style={{
              ...btn(
                grupoDirty ? T.greenBg : T.surfaceAlt,
                grupoDirty ? T.green : T.muted,
                grupoDirty ? T.greenBd : T.border
              ),
              padding: "6px 10px",
              fontSize: 12,
              flexShrink: 0,
              opacity: grupoDirty ? 1 : 0.55,
              cursor: grupoDirty ? "pointer" : "not-allowed",
            }}
          >
            <Check size={14} /> Guardar
          </button>
        </div>
        <div
          style={{
            display: "flex",
            gap: 8,
            marginBottom: 10,
          }}
        >
          <input
            placeholder="Grupo (ej: Pizzas, Empanadas...)"
            value={nuevoGrupoNombre}
            onChange={(e) => setNuevoGrupoNombre(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && aplicarNuevoGrupo()}
            style={{ ...inp(), flex: 1, fontSize: 13 }}
          />
          <button
            type="button"
            onClick={aplicarNuevoGrupo}
            disabled={!nuevoGrupoNombre.trim()}
            style={{
              ...btn(T.surfaceAlt, T.sub, T.border),
              padding: "11px 14px",
              flexShrink: 0,
              opacity: nuevoGrupoNombre.trim() ? 1 : 0.55,
              cursor: nuevoGrupoNombre.trim() ? "pointer" : "not-allowed",
            }}
          >
            <Plus size={16} />
          </button>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 8,
            marginBottom: 8,
          }}
        >
          <div
            style={{
              background: T.surfaceAlt,
              borderRadius: 10,
              padding: "10px 12px",
            }}
          >
            <p style={{ margin: 0, fontSize: 11, color: T.muted }}>Costo</p>
            <p
              style={{
                margin: "2px 0 0",
                fontSize: 18,
                fontWeight: 700,
                color: T.text,
              }}
            >
              {fmtPeso(costoTotal)}
            </p>
          </div>
          <div
            style={{
              background: T.blueBg,
              borderRadius: 10,
              padding: "10px 12px",
              border: `1px solid ${T.blueBd}`,
            }}
          >
            <p style={{ margin: 0, fontSize: 11, color: T.muted }}>
              Precio sugerido
            </p>
            <p
              style={{
                margin: "2px 0 0",
                fontSize: 18,
                fontWeight: 700,
                color: T.blue,
              }}
            >
              {precioSugerido != null ? fmtPeso(precioSugerido) : "—"}
            </p>
          </div>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 8,
            marginBottom: 8,
          }}
        >
          <input
            type="number"
            value={receta.packaging || 0}
            onChange={(e) =>
              updateReceta(receta.id, {
                packaging: parseFloat(e.target.value) || 0,
              })
            }
            placeholder="Packaging"
            style={inp()}
          />
          <div>
            <label
              style={{
                display: "block",
                fontSize: 11,
                color: T.muted,
                marginBottom: 4,
                fontWeight: 600,
              }}
            >
              % de ganancia
            </label>
            <input
              type="number"
              value={margenEdit}
              onChange={(e) => {
                const v = parseFloat(e.target.value) || 0;
                setMargenEdit(v);
                updateReceta(receta.id, { margenDeseado: v });
              }}
              min={0}
              max={99}
              style={inp()}
            />
          </div>
        </div>
        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}
        >
          <div>
            <label
              style={{
                display: "block",
                fontSize: 11,
                color: T.muted,
                marginBottom: 4,
                fontWeight: 600,
              }}
            >
              Precio venta
            </label>
            <input
              type="number"
              value={receta.precioVenta || 0}
              onChange={(e) =>
                updateReceta(receta.id, {
                  precioVenta: parseFloat(e.target.value) || 0,
                })
              }
              style={{
                ...inp(),
                color: valVenta.color,
                borderColor: valVenta.color,
              }}
            />
          </div>
          <div
            style={{
              ...inp(),
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: T.surfaceAlt,
              border: `1px solid ${T.border}`,
            }}
          >
            <span
              style={{
                fontSize: 13,
                color: margenPct >= margenEdit ? T.green : T.amber,
              }}
            >
              Margen actual: {venta > 0 ? `${margenPct.toFixed(1)}%` : "—"}
            </span>
          </div>
        </div>
      </div>

      <div style={{ ...card(), padding: 16, marginBottom: 12 }}>
        <p
          style={{
            margin: "0 0 10px",
            fontSize: 14,
            fontWeight: 600,
            color: T.text,
          }}
        >
          Agregar ingrediente
        </p>
        <input
          value={ingSearch}
          onChange={(e) => {
            setIngSearch(e.target.value);
            setIngSel(null);
          }}
          placeholder="Buscar producto..."
          style={{ ...inp(), marginBottom: 8 }}
        />
        {ingResults.length > 0 && (
          <div
            style={{
              background: T.surfaceAlt,
              borderRadius: 10,
              padding: 6,
              marginBottom: 8,
            }}
          >
            {ingResults.map((p) => (
              <button
                key={p.id}
                onClick={() => {
                  setIngSel(p);
                  setIngSearch(p.nombre);
                }}
                style={{
                  display: "block",
                  width: "100%",
                  textAlign: "left",
                  background: "none",
                  border: "none",
                  padding: "8px 10px",
                  cursor: "pointer",
                  color: T.text,
                  borderRadius: 8,
                }}
              >
                {p.nombre}
              </button>
            ))}
          </div>
        )}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 90px 90px",
            gap: 8,
          }}
        >
          <input
            type="number"
            value={ingCant}
            onChange={(e) => setIngCant(e.target.value)}
            placeholder="Cantidad"
            style={inp()}
          />
          <select
            value={ingUnidad}
            onChange={(e) => setIngUnidad(e.target.value)}
            style={selS}
          >
            {UNIDADES.map((u) => (
              <option key={u}>{u}</option>
            ))}
          </select>
          <button
            onClick={() => addIngrediente(receta)}
            style={btn(T.green, "#fff", T.green)}
          >
            <Plus size={15} />
          </button>
        </div>
      </div>

      <div style={{ ...card(), padding: 16 }}>
        <p
          style={{
            margin: "0 0 10px",
            fontSize: 14,
            fontWeight: 600,
            color: T.text,
          }}
        >
          Ingredientes ({receta.ingredientes.length})
        </p>
        {receta.ingredientes.length === 0 && (
          <p style={{ margin: 0, color: T.muted, fontSize: 13 }}>
            Todavía no agregaste ingredientes.
          </p>
        )}
        {receta.ingredientes.map((ing) => {
          const costo = costoIngrediente(ing, productos);
          return (
            <div
              key={ing.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "8px 0",
                borderBottom: `1px solid ${T.border}`,
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <p
                  style={{
                    margin: 0,
                    fontSize: 14,
                    color: T.text,
                    fontWeight: 500,
                  }}
                >
                  {ing.nombre}
                </p>
                <p style={{ margin: 0, fontSize: 12, color: T.sub }}>
                  {ing.cantidad} {ing.unidad} · {fmtPeso(costo)}
                </p>
              </div>
              <button
                onClick={() => removeIngrediente(receta, ing.id)}
                style={{ ...btn(T.redBg, T.red, T.redBd), padding: "6px 8px" }}
              >
                <Trash2 size={13} />
              </button>
            </div>
          );
        })}
      </div>
    </>
  );
}
