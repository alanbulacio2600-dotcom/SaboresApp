/** Valores compartidos para filtros y selects de grupos de recetas */
export const GRUPO_TODOS = "Todos";
export const GRUPO_SIN_GRUPO = "Sin grupo";

export function normalizarGrupo(grupo) {
  const t = typeof grupo === "string" ? grupo.trim() : "";
  return t || GRUPO_SIN_GRUPO;
}

/** Lista para filtros en App (incluye "Todos") */
export function buildGruposList(recetas) {
  return [
    GRUPO_TODOS,
    ...[
      ...new Set(
        (recetas || []).map((r) => normalizarGrupo(r.grupo)).filter(Boolean)
      ),
    ],
  ];
}

/** Opciones del <select> (sin "Todos") */
export function gruposParaSelect(gruposList) {
  return (gruposList || []).filter((g) => g !== GRUPO_TODOS);
}

/** Incluye el grupo en edición aunque aún no esté guardado en ninguna receta */
export function gruposParaSelectConActual(gruposList, grupoActual) {
  const base = gruposParaSelect(gruposList);
  const g = normalizarGrupo(grupoActual);
  if (g !== GRUPO_SIN_GRUPO && !base.includes(g)) {
    return [...base, g].sort((a, b) => a.localeCompare(b, "es"));
  }
  return base;
}
