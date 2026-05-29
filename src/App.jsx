import { useState, useEffect, useCallback, useRef } from "react";
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Download,
  FolderOpen,
  Tag,
  ChevronRight,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
  RefreshCw,
  Sun,
  Moon,
  Copy,
  ClipboardCheck,
  Upload,
  ChefHat,
  Package,
  List,
  DollarSign,
  Percent,
  ArrowUpDown,
  Share2,
  ShoppingBag,
  Filter,
} from "lucide-react";
import RecetaDetalle from "./components/RecetaDetalle.jsx";
import PreciosGrupos from "./components/PreciosGrupos.jsx";
import {
  buildGruposList,
  GRUPO_SIN_GRUPO,
  GRUPO_TODOS,
  gruposParaSelect,
  normalizarGrupo,
} from "./constants/recetasGrupos.js";
import {
  calcPrecioSugerido,
  estilosValidacionVenta,
  ordenarRecetasPorIds,
  sincronizarOrdenPrecios,
} from "./utils/precioSugerido.js";

// ── storage keys ──────────────────────────────────────────────────────────────
const SK = "rotiseria_productos_v3",
  LK = "rotiseria_lista_v3",
  CK = "rotiseria_categorias_v3",
  TK = "rotiseria_theme_v1",
  RK = "rotiseria_recetas_v1",
  OK = "rotiseria_precios_orden_v1";

const CATS_DEFAULT = [
  "Bebidas",
  "Lácteos",
  "Carnes",
  "Verduras",
  "Limpieza",
  "Otros",
];
const UNIDADES = ["kg", "g", "L", "ml", "unidad", "pack"];
// ── Paleta Sabores de Normy ───────────────────────────────────────────────────
const T = {
  bg: "#0d0d0d",
  surface: "#1a1a1a",
  surfaceAlt: "#262626",
  border: "#333333",
  text: "#ffffff",
  sub: "#a0a0a0",
  muted: "#666666",
  primary: "#ff6b8a",
  primaryDark: "#d65a73",
  green: "#34D399",
  greenBg: "#064E3B",
  greenBd: "#065F46",
  red: "#ff6b8a",
  redBg: "#451a24",
  redBd: "#7f1d2d",
  blue: "#ff9eb2",
  blueBg: "#2d1b20",
  blueBd: "#4a2a32",
  amber: "#FCD34D",
  amberBg: "#451A03",
  amberBd: "#92400E",
  shadow: "0 4px 12px rgba(0,0,0,.5)",
  shadowSm: "0 2px 4px rgba(0,0,0,.3)",
};

const TABS = [
  { label: "Comparar", icon: Search },
  { label: "Inventario", icon: Package },
  { label: "Recetas", icon: ChefHat },
  { label: "Precios", icon: ShoppingBag },
  { label: "Lista", icon: List },
  { label: "Datos", icon: Upload },
];

// ── helpers ───────────────────────────────────────────────────────────────────
function normalizar(precio, cantidad, unidad) {
  const p = parseFloat(precio),
    c = parseFloat(cantidad);
  if (!p || !c || p <= 0 || c <= 0) return null;
  if (unidad === "g") return { valor: (p / c) * 1000, label: "$/kg" };
  if (unidad === "ml") return { valor: (p / c) * 1000, label: "$/L" };
  if (unidad === "kg") return { valor: p / c, label: "$/kg" };
  if (unidad === "L") return { valor: p / c, label: "$/L" };
  return { valor: p / c, label: "$/u" };
}
const fmt = (n) =>
  n?.toLocaleString("es-AR", { maximumFractionDigits: 2 }) ?? "—";
const fmtPeso = (n) => (n != null ? `$${fmt(n)}` : "—");
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);

function costoIngrediente(ing, productos) {
  const prod = productos.find((p) => p.id === ing.prodId);
  if (!prod?.normRef) return null;
  const { valor, label } = prod.normRef;
  let factor = 1;
  if (label === "$/kg")
    factor = ing.unidad === "g" ? ing.cantidad / 1000 : ing.cantidad;
  else if (label === "$/L")
    factor = ing.unidad === "ml" ? ing.cantidad / 1000 : ing.cantidad;
  else factor = ing.cantidad;
  return valor * factor;
}
// ══════════════════════════════════════════════════════════════════════════════
export default function App() {
  // ── core state ──────────────────────────────────────────────────────────
  const [dark, setDark] = useState(true);
  const [tab, setTab] = useState(0);
  const [productos, setProductos] = useState([]);
  const [lista, setLista] = useState([]);
  const [cats, setCats] = useState([]);
  const [recetas, setRecetas] = useState([]);
  const [toast, setToast] = useState(null);

  // ── comparar ─────────────────────────────────────────────────────────────
  const [cmpId, setCmpId] = useState("");
  const [cmpP, setCmpP] = useState("");
  const [cmpC, setCmpC] = useState("1");
  const [cmpU, setCmpU] = useState("kg");
  const [cmpRes, setCmpRes] = useState(null);

  // ── inventario ───────────────────────────────────────────────────────────
  const [npN, setNpN] = useState("");
  const [npP, setNpP] = useState("");
  const [npC, setNpC] = useState("1");
  const [npU, setNpU] = useState("kg");
  const [npCat, setNpCat] = useState("");
  const [npNC, setNpNC] = useState("");
  const [invSearch, setInvSearch] = useState("");
  const [invSort, setInvSort] = useState("nombre"); // nombre|precio|categoria
  const [invSortDir, setInvSortDir] = useState(1);
  const [editProd, setEditProd] = useState(null);
  const [epN, setEpN] = useState("");
  const [epP, setEpP] = useState("");
  const [epC, setEpC] = useState("1");
  const [epU, setEpU] = useState("kg");
  const [epCat, setEpCat] = useState("");

  // ── categorías ────────────────────────────────────────────────────────────
  const [showCatMgr, setShowCatMgr] = useState(false);
  const [editCatI, setEditCatI] = useState(null);
  const [editCatN, setEditCatN] = useState("");
  const [newCatN, setNewCatN] = useState("");

  // ── recetas ───────────────────────────────────────────────────────────────
  const [recetaActiva, setRecetaActiva] = useState(null);
  const [showNuevaReceta, setShowNuevaReceta] = useState(false);
  const [nrNombre, setNrNombre] = useState("");
  const [nrGrupo, setNrGrupo] = useState("");
  const [ingSearch, setIngSearch] = useState("");
  const [ingCant, setIngCant] = useState("100");
  const [ingUnidad, setIngUnidad] = useState("g");
  const [ingSel, setIngSel] = useState(null);
  const [recetaFilter, setRecetaFilter] = useState("Todos");
  const [showRecetaBusqueda, setShowRecetaBusqueda] = useState(false);
  const [recetaBusqueda, setRecetaBusqueda] = useState("");
  // editar nombre receta inline
  const [editRecetaNombre, setEditRecetaNombre] = useState(null);
  const [editRecetaNombreVal, setEditRecetaNombreVal] = useState("");

  // ── precios al público ────────────────────────────────────────────────────
  const [preciosFilter, setPreciosFilter] = useState("Todos");
  const [preciosOrden, setPreciosOrden] = useState([]);
  const [copiedPrecios, setCopiedPrecios] = useState(false);

  // ── lista ─────────────────────────────────────────────────────────────────
  const [listaItem, setListaItem] = useState("");
  const [modalCompra, setModalCompra] = useState(null);
  const [mcP, setMcP] = useState("");
  const [mcC, setMcC] = useState("1");

  // ── misc ──────────────────────────────────────────────────────────────────
  const [confirmRestore, setConfirmRestore] = useState(null);
  const [delConfirm, setDelConfirm] = useState(null);
  const [csvText, setCsvText] = useState("");
  const [csvMsg, setCsvMsg] = useState(null);
  const [exportModal, setExportModal] = useState(null);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef();

  // ── persistence ───────────────────────────────────────────────────────────
  useEffect(() => {
    try {
      setProductos(JSON.parse(localStorage.getItem(SK)) || []);
    } catch {}
    try {
      setLista(JSON.parse(localStorage.getItem(LK)) || []);
    } catch {}
    try {
      const c = JSON.parse(localStorage.getItem(CK));
      setCats(c?.length ? c : [...CATS_DEFAULT]);
    } catch {
      setCats([...CATS_DEFAULT]);
    }
    try {
      const d = localStorage.getItem(TK);
      if (d != null) setDark(d === "dark");
    } catch {}
    try {
      setRecetas(JSON.parse(localStorage.getItem(RK)) || []);
    } catch {}
    try {
      const o = JSON.parse(localStorage.getItem(OK));
      if (Array.isArray(o)) setPreciosOrden(o);
    } catch {}
  }, []);
  useEffect(() => {
    if (cats.length && !npCat) setNpCat(cats[0]);
  }, [cats]);

  const saveProd = useCallback((p) => {
    setProductos(p);
    localStorage.setItem(SK, JSON.stringify(p));
  }, []);
  const saveList = useCallback((l) => {
    setLista(l);
    localStorage.setItem(LK, JSON.stringify(l));
  }, []);
  const saveCats = useCallback((c) => {
    setCats(c);
    localStorage.setItem(CK, JSON.stringify(c));
  }, []);
  const saveRecetas = useCallback((updaterOrArray) => {
    setRecetas((prev) => {
      const next =
        typeof updaterOrArray === "function"
          ? updaterOrArray(prev)
          : updaterOrArray;
      localStorage.setItem(RK, JSON.stringify(next));
      return next;
    });
  }, []);
  const savePreciosOrden = useCallback((updaterOrArray) => {
    setPreciosOrden((prev) => {
      const next =
        typeof updaterOrArray === "function"
          ? updaterOrArray(prev)
          : updaterOrArray;
      localStorage.setItem(OK, JSON.stringify(next));
      return next;
    });
  }, []);
  useEffect(() => {
    const conPrecio = recetas.filter(
      (r) => (parseFloat(r.precioVenta) || 0) > 0
    );
    savePreciosOrden((prev) => {
      const next = sincronizarOrdenPrecios(prev, conPrecio);
      if (
        next.length === prev.length &&
        next.every((id, i) => id === prev[i])
      ) {
        return prev;
      }
      return next;
    });
  }, [recetas, savePreciosOrden]);
  const toggleDark = () =>
    setDark((d) => {
      const nv = !d;
      localStorage.setItem(TK, nv ? "dark" : "light");
      return nv;
    });
  const showToast = (msg, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };
  const colorCat = (cat) => {
    // Usamos 'cats' (tu lista de categorías actual) en lugar de 'CATS_DEFAULT'
    const i = cats.indexOf(cat);
    const colors = [T.primary, T.green, T.blue, T.amber, T.text, T.sub];

    // Si i es -1 (no encontrada), devolvemos el color muted
    return i >= 0 ? colors[i % colors.length] : T.muted;
  };
  // ── style helpers ─────────────────────────────────────────────────────────
  const card = (ex = {}) => ({
    background: T.surface,
    border: `1px solid ${T.border}`,
    borderRadius: 14,
    boxShadow: T.shadow,
    ...ex,
  });
  const inp = (ex = {}) => ({
    width: "100%",
    padding: "11px 14px",
    fontSize: 15,
    fontFamily: "inherit",
    background: T.surfaceAlt, // Usamos el fondo gris oscuro correcto
    border: `1px solid ${T.border}`, // Usamos el borde oscuro
    borderRadius: 10,
    color: T.text, // Texto blanco
    outline: "none",
    boxSizing: "border-box",
    ...ex,
  });

  const selS = {
    ...inp(),
    appearance: "none",
    cursor: "pointer",
  };
  const btn = (bg, color, bd, ex = {}) => ({
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    padding: "12px 18px",
    fontSize: 15,
    fontWeight: 600,
    fontFamily: "inherit",
    background: bg,
    color,
    border: `1.5px solid ${bd}`,
    borderRadius: 10,
    cursor: "pointer",
    ...ex,
  });

  // ── categorías ────────────────────────────────────────────────────────────
  const addCat = (n) => {
    const t = n.trim();
    if (!t || cats.includes(t)) return;
    saveCats([...cats, t]);
    setNpCat(t);
    setNpNC("");
    setNewCatN("");
  };
  const renameCat = (i, nv) => {
    const v = cats[i],
      n = nv.trim();
    if (!n || n === v) {
      setEditCatI(null);
      return;
    }
    saveCats(cats.map((c, j) => (j === i ? n : c)));
    saveProd(
      productos.map((p) => (p.categoria === v ? { ...p, categoria: n } : p))
    );
    setEditCatI(null);
    showToast("Categoría renombrada");
  };
  const deleteCat = (i) => {
    const v = cats[i];
    if (v === "Otros") {
      showToast("No se puede eliminar 'Otros'", false);
      return;
    }
    const nc = cats.filter((_, j) => j !== i);
    if (!nc.includes("Otros")) nc.push("Otros");
    saveCats(nc);
    saveProd(
      productos.map((p) =>
        p.categoria === v ? { ...p, categoria: "Otros" } : p
      )
    );
    showToast(`'${v}' eliminada`);
  };

  // ── comparar ──────────────────────────────────────────────────────────────
  const doCompare = () => {
    const norm = normalizar(cmpP, cmpC, cmpU);
    if (!norm) return;
    const prod = productos.find((p) => p.id === cmpId);
    if (!prod?.normRef) {
      setCmpRes({ norm, prod: null });
      return;
    }
    setCmpRes({
      norm,
      prod,
      diff: ((norm.valor - prod.normRef.valor) / prod.normRef.valor) * 100,
    });
  };
  const doUpdateRef = () => {
    if (!cmpRes || !cmpId) return;
    saveProd(
      productos.map((p) =>
        p.id === cmpId
          ? {
              ...p,
              normRef: cmpRes.norm,
              precioBase: parseFloat(cmpP),
              cantBase: parseFloat(cmpC),
              unidadBase: cmpU,
            }
          : p
      )
    );
    showToast("Referencia actualizada ✓");
    setCmpRes(null);
  };

  // ── inventario ────────────────────────────────────────────────────────────
  const addProd = () => {
    if (!npN || !npP) return;
    saveProd([
      ...productos,
      {
        id: uid(),
        nombre: npN,
        categoria: npCat || cats[0],
        precioBase: parseFloat(npP),
        cantBase: parseFloat(npC),
        unidadBase: npU,
        normRef: normalizar(npP, npC, npU),
        creadoEn: new Date().toLocaleDateString("es-AR"),
      },
    ]);
    setNpN("");
    setNpP("");
    setNpC("1");
    showToast("Producto agregado");
  };
  const openEdit = (p) => {
    setEditProd(p);
    setEpN(p.nombre);
    setEpP(p.precioBase?.toString() || "");
    setEpC(p.cantBase?.toString() || "1");
    setEpU(p.unidadBase || "kg");
    setEpCat(p.categoria || cats[0]);
  };
  const saveEdit = () => {
    if (!epN || !epP) return;
    saveProd(
      productos.map((p) =>
        p.id === editProd.id
          ? {
              ...p,
              nombre: epN,
              categoria: epCat,
              precioBase: parseFloat(epP),
              cantBase: parseFloat(epC),
              unidadBase: epU,
              normRef: normalizar(epP, epC, epU),
            }
          : p
      )
    );
    setEditProd(null);
    showToast("Producto actualizado");
  };

  const sortCycle = (campo) => {
    if (invSort === campo) {
      setInvSortDir((d) => -d);
    } else {
      setInvSort(campo);
      setInvSortDir(1);
    }
  };
  const prodsFiltrados = () => {
    let arr = [...productos];
    const q = invSearch.toLowerCase();
    if (q)
      arr = arr.filter(
        (p) =>
          p.nombre.toLowerCase().includes(q) ||
          p.categoria.toLowerCase().includes(q)
      );
    arr.sort((a, b) => {
      if (invSort === "nombre")
        return invSortDir * a.nombre.localeCompare(b.nombre);
      if (invSort === "precio")
        return invSortDir * ((a.normRef?.valor || 0) - (b.normRef?.valor || 0));
      if (invSort === "categoria")
        return invSortDir * a.categoria.localeCompare(b.categoria);
      return 0;
    });
    return arr;
  };
  const SortBtn = ({ campo, label }) => {
    const active = invSort === campo;
    return (
      <button
        onClick={() => sortCycle(campo)}
        style={{
          ...btn(
            active ? T.blueBg : T.surfaceAlt,
            active ? T.blue : T.sub,
            active ? T.blueBd : T.border
          ),
          padding: "7px 10px",
          fontSize: 12,
          gap: 4,
        }}
      >
        {label}
        {active && <ArrowUpDown size={11} />}
      </button>
    );
  };

  // ── recetas ───────────────────────────────────────────────────────────────
  const grupos = buildGruposList(recetas);
  const updateReceta = (id, changes) =>
    saveRecetas((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...changes } : r))
    );
  const updateRecetaGrupo = (recetaId, nuevoGrupo) => {
    saveRecetas((prev) =>
      prev.map((r) =>
        r.id === recetaId ? { ...r, grupo: normalizarGrupo(nuevoGrupo) } : r
      )
    );
  };
  const handleGuardarGrupo = (recetaId, nuevoGrupo) => {
    updateRecetaGrupo(recetaId, nuevoGrupo);
    showToast("Grupo guardado ✓");
  };
  const deleteReceta = (id) => {
    saveRecetas(recetas.filter((r) => r.id !== id));
    if (recetaActiva === id) setRecetaActiva(null);
  };
  const crearReceta = () => {
    if (!nrNombre.trim()) return;
    const g = normalizarGrupo(nrGrupo);
    const nueva = {
      id: uid(),
      nombre: nrNombre.trim(),
      grupo: g,
      ingredientes: [],
      packaging: 0,
      precioVenta: 0,
      margenDeseado: 30,
    };
    saveRecetas([...recetas, nueva]);
    setRecetaActiva(nueva.id);
    setNrNombre("");
    setNrGrupo("");
    setShowNuevaReceta(false);
    showToast("Receta creada");
  };
  const addIngrediente = (receta) => {
    if (!ingSel || !ingCant) return;
    const ing = {
      id: uid(),
      prodId: ingSel.id,
      nombre: ingSel.nombre,
      cantidad: parseFloat(ingCant),
      unidad: ingUnidad,
    };
    updateReceta(receta.id, { ingredientes: [...receta.ingredientes, ing] });
    setIngSel(null);
    setIngSearch("");
    setIngCant("100");
  };
  const removeIngrediente = (receta, ingId) =>
    updateReceta(receta.id, {
      ingredientes: receta.ingredientes.filter((i) => i.id !== ingId),
    });
  const calcCosto = (r) =>
    r.ingredientes.reduce(
      (s, ing) => s + (costoIngrediente(ing, productos) || 0),
      0
    ) + (parseFloat(r.packaging) || 0);

  const ingResults =
    ingSearch.length > 0
      ? productos
          .filter((p) =>
            p.nombre.toLowerCase().includes(ingSearch.toLowerCase())
          )
          .slice(0, 6)
      : [];
  const recetasFiltradas = recetas
    .filter(
      (r) =>
        recetaFilter === GRUPO_TODOS ||
        normalizarGrupo(r.grupo) === recetaFilter
    )
    .filter((r) => {
      const q = recetaBusqueda.trim().toLowerCase();
      return !q || r.nombre.toLowerCase().includes(q);
    });

  // ── lista ─────────────────────────────────────────────────────────────────
  const addItem = () => {
    if (!listaItem.trim()) return;
    const rel = productos.find((p) =>
      p.nombre.toLowerCase().includes(listaItem.toLowerCase())
    );
    saveList([
      ...lista,
      {
        id: uid(),
        texto: listaItem,
        estado: "pendiente",
        prodId: rel?.id || null,
      },
    ]);
    setListaItem("");
  };
  const toggleItem = (item) => {
    if (item.estado === "pendiente") {
      setModalCompra(item);
      setMcP("");
      setMcC("1");
    } else
      saveList(
        lista.map((i) =>
          i.id === item.id
            ? { ...i, estado: "pendiente", precioPagado: null }
            : i
        )
      );
  };
  const confirmCompra = () => {
    if (!mcP) {
      setModalCompra(null);
      return;
    }
    saveList(
      lista.map((i) =>
        i.id === modalCompra.id
          ? {
              ...i,
              estado: "comprado",
              precioPagado: parseFloat(mcP),
              cantPagada: parseFloat(mcC),
            }
          : i
      )
    );
    if (modalCompra.prodId) {
      const prod = productos.find((p) => p.id === modalCompra.prodId);
      if (prod) {
        const nv = normalizar(mcP, mcC, prod.unidadBase);
        if (nv && prod.normRef && nv.valor < prod.normRef.valor) {
          saveProd(
            productos.map((p) =>
              p.id === modalCompra.prodId
                ? {
                    ...p,
                    normRef: nv,
                    precioBase: parseFloat(mcP),
                    cantBase: parseFloat(mcC),
                  }
                : p
            )
          );
          showToast("¡Mejor precio guardado! ✓");
        } else showToast("Compra registrada");
      }
    } else showToast("Compra registrada");
    setModalCompra(null);
  };
  const comprados = lista.filter(
    (i) => i.estado === "comprado" && i.prodId && i.precioPagado
  );
  const ahorro = comprados.reduce((acc, item) => {
    const p = productos.find((x) => x.id === item.prodId);
    if (!p?.normRef) return acc;
    const nv = normalizar(
      item.precioPagado,
      item.cantPagada || 1,
      p.unidadBase
    );
    return nv
      ? acc + (nv.valor - p.normRef.valor) * (item.cantPagada || 1)
      : acc;
  }, 0);

  // ── backup ────────────────────────────────────────────────────────────────
  const buildBackupJson = () =>
    JSON.stringify(
      {
        productos,
        lista,
        cats,
        recetas,
        preciosOrden,
        exportedAt: new Date().toISOString(),
        version: 7,
      },
      null,
      2
    );
  const exportBackup = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const j = buildBackupJson();
    try {
      const b = new Blob([j], { type: "application/json" });
      const u = URL.createObjectURL(b);
      const a = document.createElement("a");
      a.href = u;
      a.download = `backup-rotiseria-${new Date()
        .toISOString()
        .slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        URL.revokeObjectURL(u);
        document.body.removeChild(a);
      }, 200);
      showToast("Backup exportado ✓");
    } catch {
      setExportModal(j);
    }
  };
  const copyBackup = async () => {
    try {
      await navigator.clipboard.writeText(exportModal);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
      showToast("Copiado ✓");
    } catch {
      showToast("Copiá el texto manualmente", false);
    }
  };
  const handleFileRestore = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = (ev) => {
      try {
        const d = JSON.parse(ev.target.result);
        if (!d.productos || !d.cats) throw new Error();
        setConfirmRestore(d);
      } catch {
        showToast("Archivo inválido", false);
      }
    };
    r.readAsText(f);
    e.target.value = "";
  };
  const doRestore = () => {
    if (!confirmRestore) return;
    saveProd(confirmRestore.productos || []);
    saveList(confirmRestore.lista || []);
    saveCats(confirmRestore.cats || [...CATS_DEFAULT]);
    saveRecetas(confirmRestore.recetas || []);
    if (Array.isArray(confirmRestore.preciosOrden)) {
      savePreciosOrden(confirmRestore.preciosOrden);
    }
    setConfirmRestore(null);
    showToast("Backup restaurado ✓");
  };
  const importCSV = () => {
    const lines = csvText
      .trim()
      .split("\n")
      .filter((l) => l.trim());
    let ok = 0,
      err = 0;
    const np = [...productos];
    const nc = [...cats];
    lines.forEach((line) => {
      const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
      const [nombre, precio, unidad, categoria] = cols;
      if (!nombre || isNaN(parseFloat(precio))) {
        err++;
        return;
      }
      const u = UNIDADES.includes(unidad) ? unidad : "unidad";
      const cat = categoria || "Otros";
      if (!nc.includes(cat)) nc.push(cat);
      np.push({
        id: uid(),
        nombre,
        categoria: cat,
        precioBase: parseFloat(precio),
        cantBase: 1,
        unidadBase: u,
        normRef: normalizar(precio, 1, u),
        creadoEn: new Date().toLocaleDateString("es-AR"),
      });
      ok++;
    });
    saveProd(np);
    saveCats(nc);
    setCsvMsg({ ok, err });
    if (ok > 0) setCsvText("");
    showToast(`${ok} producto(s) importado(s)`);
  };

  // ── precios al público ────────────────────────────────────────────────────
  const precioGrupos = buildGruposList(recetas);
  const recetasConPrecioVenta = recetas.filter(
    (r) => (parseFloat(r.precioVenta) || 0) > 0
  );
  const preciosOrdenEfectivo = sincronizarOrdenPrecios(
    preciosOrden,
    recetasConPrecioVenta
  );
  const recetasPreciosBase = recetasConPrecioVenta.filter(
    (r) =>
      preciosFilter === GRUPO_TODOS ||
      normalizarGrupo(r.grupo) === preciosFilter
  );
  const recetasPrecios = ordenarRecetasPorIds(
    recetasPreciosBase,
    preciosOrdenEfectivo
  );
  const moverPrecioEnOrden = (id, direccion) => {
    const lista = ordenarRecetasPorIds(
      recetasConPrecioVenta,
      preciosOrdenEfectivo
    );
    const i = lista.findIndex((r) => r.id === id);
    if (i < 0) return;
    const j = i + direccion;
    if (j < 0 || j >= lista.length) return;
    const ids = lista.map((r) => r.id);
    [ids[i], ids[j]] = [ids[j], ids[i]];
    savePreciosOrden(ids);
    showToast("Orden actualizado ✓");
  };
  const copiarMenuCompleto = async () => {
    const texto = recetasPrecios
      .map((r) => `${r.nombre}: ${fmtPeso(parseFloat(r.precioVenta))}`)
      .join("\n");
    try {
      await navigator.clipboard.writeText(texto);
      setCopiedPrecios(true);
      setTimeout(() => setCopiedPrecios(false), 2500);
      showToast("Menú copiado al portapapeles ✓");
    } catch {
      showToast("No se pudo copiar", false);
    }
  };
  const compartirPlato = async (r) => {
    const texto = `${r.nombre}: ${fmtPeso(parseFloat(r.precioVenta))}`;
    try {
      await navigator.clipboard.writeText(texto);
      showToast(`"${r.nombre}" copiado ✓`);
    } catch {
      showToast("No se pudo copiar", false);
    }
  };

  const normPrev = (p, c, u) => normalizar(p, c, u);
  const prodComp = cmpId ? productos.find((p) => p.id === cmpId) : null;

  // ── Modal (theme-aware) ───────────────────────────────────────────────────
  const Modal = ({ onClose, title, children, scroll = false }) => (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,.65)",
        display: "flex",
        alignItems: "flex-end",
        zIndex: 200,
        backdropFilter: "blur(3px)",
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "100%",
          maxWidth: 480,
          margin: "0 auto",
          background: T.surface,
          borderRadius: "20px 20px 0 0",
          padding: "22px 18px 36px",
          boxSizing: "border-box",
          maxHeight: scroll ? "82vh" : "auto",
          overflowY: scroll ? "auto" : "visible",
          border: `1px solid ${T.border}`,
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 18,
          }}
        >
          <h2
            style={{ margin: 0, fontSize: 17, fontWeight: 700, color: T.text }}
          >
            {title}
          </h2>
          <button
            onClick={onClose}
            style={{
              background: T.surfaceAlt,
              border: "none",
              borderRadius: "50%",
              width: 30,
              height: 30,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <X size={15} color={T.sub} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );

  // ── RecetaCard ────────────────────────────────────────────────────────────
  const RecetaCard = ({ r, updateRecetaGrupo, grupos, selS, T }) => {
    const costo = calcCosto(r);
    const venta = parseFloat(r.precioVenta) || 0;
    const margenDeseado = parseFloat(r.margenDeseado) || 0;
    const precioSugerido = calcPrecioSugerido(costo, margenDeseado);
    const valVenta = estilosValidacionVenta(venta, precioSugerido, T);

    return (
      <div style={{ ...card(), padding: 16, marginBottom: 12 }}>
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            marginBottom: 10,
          }}
        >
          <div style={{ flex: 1, minWidth: 0, marginRight: 10 }}>
            {editRecetaNombre === r.id ? (
              <div style={{ display: "flex", gap: 6 }}>
                <input
                  value={editRecetaNombreVal}
                  onChange={(e) => setEditRecetaNombreVal(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      updateReceta(r.id, {
                        nombre: editRecetaNombreVal.trim() || r.nombre,
                      });
                      setEditRecetaNombre(null);
                    }
                  }}
                  autoFocus
                  style={{
                    ...inp(),
                    flex: 1,
                    padding: "6px 10px",
                    fontSize: 14,
                  }}
                />
                <button
                  onClick={() => {
                    updateReceta(r.id, {
                      nombre: editRecetaNombreVal.trim() || r.nombre,
                    });
                    setEditRecetaNombre(null);
                  }}
                  style={{
                    ...btn(T.greenBg, T.green, T.greenBd),
                    padding: "6px 10px",
                  }}
                >
                  <Check size={13} />
                </button>
              </div>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <p
                  style={{
                    margin: 0,
                    fontWeight: 700,
                    fontSize: 15,
                    color: T.text,
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {r.nombre}
                </p>
                <button
                  onClick={() => {
                    setEditRecetaNombre(r.id);
                    setEditRecetaNombreVal(r.nombre);
                  }}
                  style={{
                    background: "none",
                    border: "none",
                    cursor: "pointer",
                    padding: 2,
                    flexShrink: 0,
                    color: T.muted,
                  }}
                >
                  <Pencil size={13} />
                </button>
              </div>
            )}
            <select
              value={normalizarGrupo(r.grupo)}
              onChange={(e) => updateRecetaGrupo(r.id, e.target.value)}
              style={{
                ...selS,
                padding: "2px 8px",
                fontSize: 11,
                fontWeight: 600,
                width: "auto",
                cursor: "pointer",
                background: T.blueBg,
                color: T.blue,
                border: `1px solid ${T.blueBd || "transparent"}`,
                borderRadius: 6,
              }}
            >
              <option value={GRUPO_SIN_GRUPO}>{GRUPO_SIN_GRUPO}</option>
              {gruposParaSelect(grupos).map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
            <button
              onClick={() => setRecetaActiva(r.id)}
              style={{
                ...btn(T.blueBg, T.blue, T.blueBd),
                padding: "7px 10px",
              }}
            >
              <Pencil size={14} />
            </button>
            <button
              onClick={() => deleteReceta(r.id)}
              style={{ ...btn(T.redBg, T.red, T.redBd), padding: "7px 10px" }}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: 8,
          }}
        >
          <div
            style={{
              background: T.surfaceAlt,
              borderRadius: 10,
              padding: "8px 10px",
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: 10,
                color: T.muted,
                textTransform: "uppercase",
                letterSpacing: 0.4,
                fontWeight: 600,
              }}
            >
              Costo
            </p>
            <p
              style={{
                margin: "2px 0 0",
                fontSize: 16,
                fontWeight: 700,
                color: T.text,
              }}
            >
              {fmtPeso(costo)}
            </p>
          </div>
          <div
            style={{
              background: T.surfaceAlt,
              borderRadius: 10,
              padding: "8px 10px",
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: 10,
                color: T.muted,
                textTransform: "uppercase",
                letterSpacing: 0.4,
                fontWeight: 600,
              }}
            >
              Venta
            </p>
            <p
              style={{
                margin: "2px 0 0",
                fontSize: 16,
                fontWeight: 700,
                color: valVenta.color,
              }}
            >
              {venta > 0 ? fmtPeso(venta) : "—"}
            </p>
          </div>
          <div
            style={{
              background: T.surfaceAlt,
              borderRadius: 10,
              padding: "8px 10px",
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: 10,
                color: T.muted,
                textTransform: "uppercase",
                letterSpacing: 0.4,
                fontWeight: 600,
              }}
            >
              Precio sugerido
            </p>
            <p
              style={{
                margin: "2px 0 0",
                fontSize: 16,
                fontWeight: 700,
                color: T.text,
              }}
            >
              {precioSugerido != null ? fmtPeso(precioSugerido) : "—"}
            </p>
          </div>
        </div>
      </div>
    );
  };

  // ──────────────────────────────────────────────────────────────────────────
  return (
    <div
      style={{
        fontFamily: "'Inter',system-ui,sans-serif",
        background: T.bg,
        minHeight: "100vh",
        maxWidth: 480,
        margin: "0 auto",
        paddingBottom: 100,
      }}
    >
      {/* HEADER */}
      <div
        style={{
          background: T.surface,
          borderBottom: `1px solid ${T.border}`,
          padding: "16px 20px 0",
          position: "sticky",
          top: 0,
          zIndex: 20,
          boxShadow: T.shadowSm,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 12,
          }}
        >
          <div>
            <h1
              style={{
                margin: 0,
                fontSize: 20,
                fontWeight: 700,
                color: T.text,
                letterSpacing: "-0.3px",
              }}
            >
              🛒 Benchmarking
            </h1>
            <p style={{ margin: 0, fontSize: 12, color: T.sub }}>
              {productos.length} productos · {recetas.length} recetas
            </p>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {ahorro !== 0 && (
              <div
                style={{
                  textAlign: "right",
                  padding: "6px 12px",
                  borderRadius: 10,
                  background: ahorro < 0 ? T.greenBg : T.redBg,
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: 11,
                    color: ahorro < 0 ? T.green : T.red,
                    fontWeight: 500,
                  }}
                >
                  Sesión
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: 17,
                    fontWeight: 700,
                    color: ahorro < 0 ? T.green : T.red,
                  }}
                >
                  {ahorro < 0
                    ? `−${fmtPeso(Math.abs(ahorro))}`
                    : `+${fmtPeso(ahorro)}`}
                </p>
              </div>
            )}
            <button
              onClick={toggleDark}
              style={{
                background: T.surfaceAlt,
                border: `1px solid ${T.border}`,
                borderRadius: 20,
                width: 44,
                height: 26,
                display: "flex",
                alignItems: "center",
                justifyContent: dark ? "flex-end" : "flex-start",
                padding: 3,
                cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: "50%",
                  background: dark ? "#818CF8" : "#F59E0B",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 1px 4px rgba(0,0,0,.3)",
                }}
              >
                {dark ? (
                  <Moon size={11} color="#fff" />
                ) : (
                  <Sun size={11} color="#fff" />
                )}
              </div>
            </button>
          </div>
        </div>
        <div style={{ display: "flex", borderBottom: `1px solid ${T.border}` }}>
          {TABS.map(({ label, icon: Icon }, i) => (
            <button
              key={i}
              onClick={() => setTab(i)}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 3,
                padding: "8px 2px 10px",
                background: "none",
                border: "none",
                cursor: "pointer",
                borderBottom: `2.5px solid ${
                  tab === i ? T.blue : "transparent"
                }`,
              }}
            >
              <Icon
                size={14}
                color={tab === i ? T.blue : T.muted}
                strokeWidth={tab === i ? 2.5 : 2}
              />
              <span
                style={{
                  fontSize: 10,
                  fontWeight: tab === i ? 600 : 400,
                  color: tab === i ? T.blue : T.muted,
                }}
              >
                {label}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: "20px 16px" }}>
        {/* ══ TAB 0: COMPARAR ══ */}
        {tab === 0 && (
          <>
            <div style={{ ...card(), padding: 20, marginBottom: 16 }}>
              <p
                style={{
                  margin: "0 0 14px",
                  fontWeight: 600,
                  fontSize: 16,
                  color: T.text,
                }}
              >
                Comprobar precio en góndola
              </p>
              <select
                value={cmpId}
                onChange={(e) => {
                  setCmpId(e.target.value);
                  setCmpRes(null);
                }}
                style={{ ...selS, marginBottom: 10 }}
              >
                <option value="">— Elegir producto —</option>
                {productos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 78px 90px",
                  gap: 8,
                  marginBottom: 10,
                }}
              >
                <input
                  type="number"
                  placeholder="Precio $"
                  value={cmpP}
                  onChange={(e) => {
                    setCmpP(e.target.value);
                    setCmpRes(null);
                  }}
                  style={inp()}
                />
                <input
                  type="number"
                  placeholder="Cant."
                  value={cmpC}
                  onChange={(e) => {
                    setCmpC(e.target.value);
                    setCmpRes(null);
                  }}
                  style={inp()}
                />
                <select
                  value={cmpU}
                  onChange={(e) => {
                    setCmpU(e.target.value);
                    setCmpRes(null);
                  }}
                  style={selS}
                >
                  {UNIDADES.map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </div>
              {prodComp && (
                <div
                  style={{
                    padding: "8px 12px",
                    borderRadius: 8,
                    background: T.surfaceAlt,
                    marginBottom: 10,
                    fontSize: 13,
                    color: T.sub,
                  }}
                >
                  Ref:{" "}
                  <strong style={{ color: T.text }}>
                    {fmtPeso(prodComp.normRef?.valor)} {prodComp.normRef?.label}
                  </strong>
                </div>
              )}
              <button
                onClick={doCompare}
                style={{ ...btn(T.blue, "#fff", T.blue), width: "100%" }}
              >
                <Search size={16} /> Comparar ahora
              </button>
            </div>
            {cmpRes && (
              <div
                style={{
                  ...card(),
                  padding: 20,
                  marginBottom: 16,
                  borderLeft: `4px solid ${
                    cmpRes.diff == null
                      ? T.border
                      : cmpRes.diff <= 0
                      ? T.green
                      : T.red
                  }`,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: 12,
                  }}
                >
                  <div>
                    <p
                      style={{
                        margin: 0,
                        fontSize: 26,
                        fontWeight: 700,
                        color: T.text,
                      }}
                    >
                      {fmtPeso(cmpRes.norm.valor)}
                      <span
                        style={{
                          fontSize: 14,
                          fontWeight: 400,
                          color: T.sub,
                          marginLeft: 4,
                        }}
                      >
                        {cmpRes.norm.label}
                      </span>
                    </p>
                    {cmpRes.prod && (
                      <p
                        style={{
                          margin: "2px 0 0",
                          fontSize: 13,
                          color: T.sub,
                        }}
                      >
                        Ref: {fmtPeso(cmpRes.prod.normRef?.valor)}{" "}
                        {cmpRes.prod.normRef?.label}
                      </p>
                    )}
                  </div>
                  {cmpRes.diff != null && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        padding: "6px 12px",
                        borderRadius: 10,
                        background: cmpRes.diff <= 0 ? T.greenBg : T.redBg,
                      }}
                    >
                      {cmpRes.diff <= 0 ? (
                        <TrendingDown size={16} color={T.green} />
                      ) : (
                        <TrendingUp size={16} color={T.red} />
                      )}
                      <span
                        style={{
                          fontSize: 16,
                          fontWeight: 700,
                          color: cmpRes.diff <= 0 ? T.green : T.red,
                        }}
                      >
                        {Math.abs(cmpRes.diff).toFixed(1)}%
                      </span>
                    </div>
                  )}
                </div>
                {cmpRes.diff != null && (
                  <div
                    style={{
                      padding: "12px 14px",
                      borderRadius: 10,
                      background: cmpRes.diff <= 0 ? T.greenBg : T.redBg,
                      marginBottom: cmpRes.diff < 0 ? 12 : 0,
                    }}
                  >
                    <p
                      style={{
                        margin: 0,
                        fontSize: 15,
                        fontWeight: 600,
                        color: cmpRes.diff <= 0 ? T.green : T.red,
                      }}
                    >
                      {cmpRes.diff <= 0
                        ? `¡Comprá! Es un ${Math.abs(cmpRes.diff).toFixed(
                            1
                          )}% más barato`
                        : `Evitá: Está un ${cmpRes.diff.toFixed(1)}% más caro`}
                    </p>
                  </div>
                )}
                {cmpRes.diff != null && cmpRes.diff < 0 && (
                  <button
                    onClick={doUpdateRef}
                    style={{
                      ...btn(T.greenBg, T.green, T.greenBd),
                      width: "100%",
                    }}
                  >
                    <RefreshCw size={15} /> Actualizar referencia
                  </button>
                )}
              </div>
            )}
            {productos.length > 0 && (
              <div style={{ ...card(), overflow: "hidden" }}>
                <p
                  style={{
                    margin: 0,
                    padding: "12px 16px",
                    fontSize: 12,
                    fontWeight: 700,
                    color: T.muted,
                    borderBottom: `1px solid ${T.border}`,
                    textTransform: "uppercase",
                    letterSpacing: 0.6,
                  }}
                >
                  Referencias guardadas
                </p>
                {productos.map((p, i) => (
                  <div
                    key={p.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      padding: "12px 16px",
                      borderBottom:
                        i < productos.length - 1
                          ? `1px solid ${T.border}`
                          : "none",
                    }}
                  >
                    <span
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: "50%",
                        background: colorCat(p.categoria),
                        marginRight: 10,
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        flex: 1,
                        fontSize: 14,
                        color: T.text,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {p.nombre}
                    </span>
                    <span
                      style={{
                        fontSize: 14,
                        fontWeight: 600,
                        color: T.text,
                        marginLeft: 8,
                      }}
                    >
                      {fmtPeso(p.normRef?.valor)}
                    </span>
                    <span
                      style={{
                        fontSize: 12,
                        color: T.muted,
                        marginLeft: 4,
                        minWidth: 32,
                      }}
                    >
                      {p.normRef?.label}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {/* ══ TAB 1: INVENTARIO ══ */}
        {tab === 1 && (
          <>
            <div style={{ ...card(), padding: 20, marginBottom: 16 }}>
              <p
                style={{
                  margin: "0 0 14px",
                  fontWeight: 600,
                  fontSize: 16,
                  color: T.text,
                }}
              >
                Agregar producto
              </p>
              <input
                placeholder="Nombre"
                value={npN}
                onChange={(e) => setNpN(e.target.value)}
                style={{ ...inp(), marginBottom: 8 }}
              />
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 78px 90px",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <input
                  type="number"
                  placeholder="Precio $"
                  value={npP}
                  onChange={(e) => setNpP(e.target.value)}
                  style={inp()}
                />
                <input
                  type="number"
                  placeholder="Cant."
                  value={npC}
                  onChange={(e) => setNpC(e.target.value)}
                  style={inp()}
                />
                <select
                  value={npU}
                  onChange={(e) => setNpU(e.target.value)}
                  style={selS}
                >
                  {UNIDADES.map((u) => (
                    <option key={u}>{u}</option>
                  ))}
                </select>
              </div>
              <select
                value={npCat}
                onChange={(e) => setNpCat(e.target.value)}
                style={{ ...selS, marginBottom: 8 }}
              >
                {cats.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
                <input
                  placeholder="Nueva categoría..."
                  value={npNC}
                  onChange={(e) => setNpNC(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addCat(npNC)}
                  style={{ ...inp(), flex: 1, fontSize: 13 }}
                />
                <button
                  onClick={() => addCat(npNC)}
                  style={{
                    ...btn(T.surfaceAlt, T.sub, T.border),
                    padding: "11px 14px",
                    flexShrink: 0,
                  }}
                >
                  <Plus size={16} />
                </button>
              </div>
              {npP && npC && (
                <p style={{ margin: "0 0 10px", fontSize: 12, color: T.sub }}>
                  →{" "}
                  <strong style={{ color: T.text }}>
                    {fmtPeso(normPrev(npP, npC, npU)?.valor)}{" "}
                    {normPrev(npP, npC, npU)?.label}
                  </strong>
                </p>
              )}
              <button
                onClick={addProd}
                style={{ ...btn(T.green, "#fff", T.green), width: "100%" }}
              >
                <Plus size={16} /> Agregar
              </button>
            </div>

            {/* Search + sort */}
            <div style={{ ...card(), padding: 12, marginBottom: 12 }}>
              <div style={{ position: "relative", marginBottom: 10 }}>
                <Search
                  size={15}
                  color={T.muted}
                  style={{
                    position: "absolute",
                    left: 12,
                    top: "50%",
                    transform: "translateY(-50%)",
                  }}
                />
                <input
                  placeholder="Buscar por nombre o categoría..."
                  value={invSearch}
                  onChange={(e) => setInvSearch(e.target.value)}
                  style={{ ...inp(), paddingLeft: 36, fontSize: 14 }}
                />
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <SortBtn campo="nombre" label="A-Z" />
                <SortBtn campo="precio" label="Precio" />
                <SortBtn campo="categoria" label="Categoría" />
                <button
                  onClick={() => setShowCatMgr(true)}
                  style={{
                    ...btn(T.surfaceAlt, T.sub, T.border),
                    padding: "7px 10px",
                    fontSize: 12,
                    marginLeft: "auto",
                  }}
                >
                  <Tag size={12} /> Categorías
                </button>
              </div>
            </div>

            {prodsFiltrados().length === 0 && (
              <p style={{ textAlign: "center", color: T.muted, padding: 24 }}>
                Sin resultados.
              </p>
            )}
            {prodsFiltrados().map((p) => (
              <div
                key={p.id}
                style={{ ...card(), padding: 14, marginBottom: 10 }}
              >
                <div
                  style={{ display: "flex", alignItems: "flex-start", gap: 10 }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 6,
                        marginBottom: 4,
                      }}
                    >
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          padding: "2px 8px",
                          borderRadius: 6,
                          background: colorCat(p.categoria) + "28",
                          color: colorCat(p.categoria),
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      >
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: "50%",
                            background: colorCat(p.categoria),
                          }}
                        />
                        {p.categoria}
                      </span>
                    </div>
                    <p
                      style={{
                        margin: 0,
                        fontWeight: 600,
                        fontSize: 15,
                        color: T.text,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {p.nombre}
                    </p>
                    <p
                      style={{ margin: "3px 0 0", fontSize: 12, color: T.sub }}
                    >
                      {fmtPeso(p.precioBase)} × {p.cantBase}
                      {p.unidadBase} →{" "}
                      <strong style={{ color: T.text }}>
                        {fmtPeso(p.normRef?.valor)} {p.normRef?.label}
                      </strong>
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: 6, flexShrink: 0 }}>
                    <button
                      onClick={() => openEdit(p)}
                      style={{
                        ...btn(T.blueBg, T.blue, T.blueBd),
                        padding: "8px 10px",
                      }}
                    >
                      <Pencil size={14} />
                    </button>
                    <button
                      onClick={() => setDelConfirm(p.id)}
                      style={{
                        ...btn(T.redBg, T.red, T.redBd),
                        padding: "8px 10px",
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </>
        )}

        {/* ══ TAB 2: RECETAS ══ */}
        {tab === 2 && (
          <>
            {!recetaActiva && (
              <>
                <div
                  style={{
                    display: "flex",
                    gap: 8,
                    marginBottom: 14,
                    alignItems: "stretch",
                  }}
                >
                  <button
                    onClick={() => setShowNuevaReceta(true)}
                    style={{
                      ...btn(T.blue, "#fff", T.blue),
                      flex: 1,
                    }}
                  >
                    <Plus size={16} /> Nueva receta
                  </button>
                  <button
                    onClick={() => {
                      setShowRecetaBusqueda((v) => !v);
                      if (showRecetaBusqueda) setRecetaBusqueda("");
                    }}
                    style={{
                      ...btn(
                        showRecetaBusqueda ? T.blueBg : T.surfaceAlt,
                        showRecetaBusqueda ? T.blue : T.sub,
                        showRecetaBusqueda ? T.blueBd : T.border
                      ),
                      padding: "12px 14px",
                      flexShrink: 0,
                    }}
                    aria-label="Buscar recetas"
                  >
                    <Search size={18} />
                  </button>
                </div>
                {showRecetaBusqueda && (
                  <div style={{ position: "relative", marginBottom: 14 }}>
                    <Search
                      size={15}
                      color={T.muted}
                      style={{
                        position: "absolute",
                        left: 12,
                        top: "50%",
                        transform: "translateY(-50%)",
                      }}
                    />
                    <input
                      placeholder="Buscar receta por nombre..."
                      value={recetaBusqueda}
                      onChange={(e) => setRecetaBusqueda(e.target.value)}
                      autoFocus
                      style={{ ...inp(), paddingLeft: 36, fontSize: 14 }}
                    />
                  </div>
                )}

                {/* Filtro grupos */}
                {grupos.length > 1 && (
                  <div
                    style={{
                      display: "flex",
                      gap: 6,
                      overflowX: "auto",
                      marginBottom: 14,
                      paddingBottom: 2,
                    }}
                  >
                    {grupos.map((g) => (
                      <button
                        key={g}
                        onClick={() => setRecetaFilter(g)}
                        style={{
                          ...btn(
                            recetaFilter === g ? T.blueBg : T.surfaceAlt,
                            recetaFilter === g ? T.blue : T.sub,
                            recetaFilter === g ? T.blueBd : T.border
                          ),
                          padding: "7px 14px",
                          fontSize: 12,
                          flexShrink: 0,
                        }}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                )}

                {recetasFiltradas.length === 0 && (
                  <div
                    style={{ textAlign: "center", padding: 40, color: T.muted }}
                  >
                    <ChefHat
                      size={40}
                      color={T.muted}
                      style={{ marginBottom: 12 }}
                    />
                    <p style={{ margin: 0 }}>
                      {recetaBusqueda.trim()
                        ? "Sin recetas con ese nombre."
                        : "Sin recetas en este grupo."}
                    </p>
                  </div>
                )}
                {recetasFiltradas.map((r) => (
                  <RecetaCard
                    key={r.id}
                    r={r}
                    updateRecetaGrupo={updateRecetaGrupo} // Pasamos la función
                    grupos={grupos} // Pasamos la lista de grupos
                    selS={selS} // Pasamos los estilos
                    T={T} // Pasamos el tema de colores
                  />
                ))}
              </>
            )}

            {/* ── Detalle receta ── */}
            {recetaActiva && (
              <RecetaDetalle
                receta={recetas.find((x) => x.id === recetaActiva)}
                productos={productos}
                onVolver={() => setRecetaActiva(null)}
                updateReceta={updateReceta}
                onGuardarGrupo={handleGuardarGrupo}
                grupos={grupos}
                removeIngrediente={removeIngrediente}
                addIngrediente={addIngrediente}
                ingSearch={ingSearch}
                setIngSearch={setIngSearch}
                ingCant={ingCant}
                setIngCant={setIngCant}
                ingUnidad={ingUnidad}
                setIngUnidad={setIngUnidad}
                ingSel={ingSel}
                setIngSel={setIngSel}
                ingResults={ingResults}
                calcCosto={calcCosto}
                costoIngrediente={costoIngrediente}
                fmtPeso={fmtPeso}
                UNIDADES={UNIDADES}
                T={T}
                card={card}
                btn={btn}
                inp={inp}
                selS={selS}
              />
            )}
          </>
        )}

        {/* ══ TAB 3: PRECIOS AL PÚBLICO ══ */}
        {tab === 3 && (
          <>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 14,
              }}
            >
              <h2
                style={{
                  margin: 0,
                  fontSize: 18,
                  fontWeight: 700,
                  color: T.text,
                }}
              >
                Precios al público
              </h2>
              <button
                onClick={copiarMenuCompleto}
                style={{
                  ...btn(
                    copiedPrecios ? T.greenBg : T.blueBg,
                    copiedPrecios ? T.green : T.blue,
                    copiedPrecios ? T.greenBd : T.blueBd
                  ),
                  padding: "8px 14px",
                  fontSize: 13,
                }}
              >
                {copiedPrecios ? (
                  <>
                    <ClipboardCheck size={14} /> Copiado
                  </>
                ) : (
                  <>
                    <Copy size={14} /> Copiar menú
                  </>
                )}
              </button>
            </div>

            {/* Filtro grupos */}
            {precioGrupos.length > 1 && (
              <div
                style={{
                  display: "flex",
                  gap: 6,
                  overflowX: "auto",
                  marginBottom: 14,
                  paddingBottom: 2,
                }}
              >
                {precioGrupos.map((g) => (
                  <button
                    key={g}
                    onClick={() => setPreciosFilter(g)}
                    style={{
                      ...btn(
                        preciosFilter === g ? T.blueBg : T.surfaceAlt,
                        preciosFilter === g ? T.blue : T.sub,
                        preciosFilter === g ? T.blueBd : T.border
                      ),
                      padding: "7px 14px",
                      fontSize: 12,
                      flexShrink: 0,
                    }}
                  >
                    {g}
                  </button>
                ))}
              </div>
            )}

            {recetasPrecios.length === 0 && (
              <div style={{ textAlign: "center", padding: 40, color: T.muted }}>
                <ShoppingBag
                  size={40}
                  color={T.muted}
                  style={{ marginBottom: 12 }}
                />
                <p style={{ margin: 0 }}>
                  Sin platos con precio de venta definido.
                </p>
                <p style={{ margin: "4px 0 0", fontSize: 13 }}>
                  Asignales un precio en la pestaña Recetas.
                </p>
              </div>
            )}

            {/* Agrupar por grupo */}
            <PreciosGrupos
              recetasPrecios={recetasPrecios}
              preciosOrden={preciosOrdenEfectivo}
              calcCosto={calcCosto}
              fmtPeso={fmtPeso}
              T={T}
              card={card}
              btn={btn}
              compartirPlato={compartirPlato}
              onMoverArriba={(id) => moverPrecioEnOrden(id, -1)}
              onMoverAbajo={(id) => moverPrecioEnOrden(id, 1)}
            />
          </>
        )}

        {/* ══ TAB 4: LISTA ══ */}
        {tab === 4 && (
          <>
            <div style={{ ...card(), padding: 16, marginBottom: 16 }}>
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  placeholder="Agregar ítem..."
                  value={listaItem}
                  onChange={(e) => setListaItem(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && addItem()}
                  style={{ ...inp(), flex: 1 }}
                />
                <button
                  onClick={addItem}
                  style={{
                    ...btn(T.blue, "#fff", T.blue),
                    padding: "11px 16px",
                    flexShrink: 0,
                  }}
                >
                  <Plus size={18} />
                </button>
              </div>
            </div>
            {comprados.length > 0 && (
              <div
                style={{
                  ...card(),
                  padding: 16,
                  marginBottom: 16,
                  borderLeft: `4px solid ${ahorro < 0 ? T.green : T.red}`,
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontSize: 13,
                    color: T.sub,
                    fontWeight: 500,
                  }}
                >
                  Sesión · {comprados.length} con referencia
                </p>
                <p
                  style={{
                    margin: "4px 0 0",
                    fontSize: 22,
                    fontWeight: 700,
                    color: ahorro < 0 ? T.green : T.red,
                  }}
                >
                  {ahorro < 0
                    ? `Ahorraste ${fmtPeso(Math.abs(ahorro))}`
                    : `Gastaste ${fmtPeso(ahorro)} de más`}
                </p>
              </div>
            )}
            {lista.length === 0 && (
              <p style={{ textAlign: "center", color: T.muted, padding: 32 }}>
                Tu lista está vacía.
              </p>
            )}
            {["pendiente", "comprado"].map((estado) => {
              const items = lista.filter((i) => i.estado === estado);
              if (!items.length) return null;
              return (
                <div key={estado} style={{ marginBottom: 20 }}>
                  <p
                    style={{
                      margin: "0 0 10px",
                      fontSize: 11,
                      fontWeight: 700,
                      color: T.muted,
                      textTransform: "uppercase",
                      letterSpacing: 1,
                    }}
                  >
                    {estado === "pendiente"
                      ? `Pendientes (${items.length})`
                      : `Comprados (${items.length})`}
                  </p>
                  {items.map((item) => {
                    const prod = item.prodId
                      ? productos.find((p) => p.id === item.prodId)
                      : null;
                    return (
                      <div
                        key={item.id}
                        style={{
                          ...card(),
                          padding: "12px 14px",
                          marginBottom: 8,
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                        }}
                      >
                        <button
                          onClick={() => toggleItem(item)}
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: "50%",
                            border: `2px solid ${
                              estado === "comprado" ? T.green : T.border
                            }`,
                            background:
                              estado === "comprado" ? T.green : "transparent",
                            cursor: "pointer",
                            flexShrink: 0,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {estado === "comprado" && (
                            <Check size={14} color="#fff" strokeWidth={3} />
                          )}
                        </button>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p
                            style={{
                              margin: 0,
                              fontSize: 14,
                              color: estado === "comprado" ? T.muted : T.text,
                              textDecoration:
                                estado === "comprado" ? "line-through" : "none",
                              fontWeight: 500,
                            }}
                          >
                            {item.texto}
                          </p>
                          {prod && (
                            <p
                              style={{
                                margin: 0,
                                fontSize: 11,
                                color: T.muted,
                              }}
                            >
                              Ref: {fmtPeso(prod.normRef?.valor)}{" "}
                              {prod.normRef?.label}
                            </p>
                          )}
                          {item.precioPagado && (
                            <p
                              style={{
                                margin: 0,
                                fontSize: 11,
                                color: T.green,
                                fontWeight: 500,
                              }}
                            >
                              Pagado: ${item.precioPagado}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() =>
                            saveList(lista.filter((i) => i.id !== item.id))
                          }
                          style={{
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            color: T.muted,
                            padding: 4,
                          }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </>
        )}

        {/* ══ TAB 5: DATOS ══ */}
        {tab === 5 && (
          <>
            <div style={{ ...card(), padding: 20, marginBottom: 16 }}>
              <p
                style={{
                  margin: "0 0 4px",
                  fontWeight: 600,
                  fontSize: 16,
                  color: T.text,
                }}
              >
                Backup de datos
              </p>
              <p style={{ margin: "0 0 16px", fontSize: 13, color: T.sub }}>
                Incluye productos, categorías, lista y recetas.
              </p>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: 10,
                  marginBottom: 10,
                }}
              >
                <button
                  onClick={exportBackup}
                  style={{
                    ...btn(T.greenBg, T.green, T.greenBd),
                    flexDirection: "column",
                    padding: "16px 12px",
                    gap: 8,
                  }}
                >
                  <Download size={20} />
                  <span style={{ fontSize: 13, textAlign: "center" }}>
                    Exportar
                    <br />
                    Backup .json
                  </span>
                </button>
                <button
                  onClick={() => fileRef.current.click()}
                  style={{
                    ...btn(T.blueBg, T.blue, T.blueBd),
                    flexDirection: "column",
                    padding: "16px 12px",
                    gap: 8,
                  }}
                >
                  <FolderOpen size={20} />
                  <span style={{ fontSize: 13, textAlign: "center" }}>
                    Cargar
                    <br />
                    Backup .json
                  </span>
                </button>
              </div>
              <button
                onClick={() => setExportModal(buildBackupJson())}
                style={{
                  ...btn(T.surfaceAlt, T.sub, T.border),
                  width: "100%",
                  fontSize: 13,
                }}
              >
                <Copy size={14} /> Copiar Backup (alternativa)
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".json"
                onChange={handleFileRestore}
                style={{ display: "none" }}
              />
            </div>
            <div style={{ ...card(), padding: 20, marginBottom: 16 }}>
              <p
                style={{
                  margin: "0 0 6px",
                  fontWeight: 600,
                  fontSize: 15,
                  color: T.text,
                }}
              >
                Importar CSV
              </p>
              <p style={{ margin: "0 0 10px", fontSize: 12, color: T.sub }}>
                Formato:{" "}
                <code
                  style={{
                    background: T.surfaceAlt,
                    padding: "2px 6px",
                    borderRadius: 4,
                    color: T.text,
                  }}
                >
                  Producto, Precio, Unidad, Categoría
                </code>
              </p>
              <textarea
                value={csvText}
                onChange={(e) => {
                  setCsvText(e.target.value);
                  setCsvMsg(null);
                }}
                placeholder={
                  "Harina 000, 1200, kg, Panadería\nMuzzarella, 4500, kg, Lácteos"
                }
                rows={4}
                style={{
                  ...inp(),
                  resize: "vertical",
                  fontFamily: "monospace",
                  fontSize: 13,
                }}
              />
              <button
                onClick={importCSV}
                style={{
                  ...btn(T.blue, "#fff", T.blue),
                  width: "100%",
                  marginTop: 10,
                }}
              >
                <Upload size={15} /> Importar
              </button>
              {csvMsg && (
                <div
                  style={{
                    marginTop: 10,
                    padding: "10px 14px",
                    borderRadius: 10,
                    background: csvMsg.ok > 0 ? T.greenBg : T.redBg,
                    color: csvMsg.ok > 0 ? T.green : T.red,
                    fontSize: 13,
                    fontWeight: 500,
                  }}
                >
                  {csvMsg.ok > 0 && `✓ ${csvMsg.ok} importado(s). `}
                  {csvMsg.err > 0 && `⚠ ${csvMsg.err} con error.`}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* ══ MODALS ══ */}
      {showNuevaReceta && (
        <Modal onClose={() => setShowNuevaReceta(false)} title="Nueva receta">
          <input
            placeholder="Nombre de la receta"
            value={nrNombre}
            onChange={(e) => setNrNombre(e.target.value)}
            autoFocus
            style={{ ...inp(), marginBottom: 8 }}
          />
          <input
            placeholder="Grupo (ej: Pizzas, Empanadas...)"
            value={nrGrupo}
            onChange={(e) => setNrGrupo(e.target.value)}
            style={{ ...inp(), marginBottom: 14 }}
          />
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}
          >
            <button
              onClick={() => setShowNuevaReceta(false)}
              style={btn(T.surfaceAlt, T.sub, T.border)}
            >
              Cancelar
            </button>
            <button onClick={crearReceta} style={btn(T.blue, "#fff", T.blue)}>
              <Check size={15} /> Crear
            </button>
          </div>
        </Modal>
      )}

      {editProd && (
        <Modal onClose={() => setEditProd(null)} title="Editar producto">
          <input
            value={epN}
            onChange={(e) => setEpN(e.target.value)}
            style={{ ...inp(), marginBottom: 8 }}
          />
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 78px 90px",
              gap: 8,
              marginBottom: 8,
            }}
          >
            <input
              type="number"
              placeholder="Precio $"
              value={epP}
              onChange={(e) => setEpP(e.target.value)}
              style={inp()}
            />
            <input
              type="number"
              placeholder="Cant."
              value={epC}
              onChange={(e) => setEpC(e.target.value)}
              style={inp()}
            />
            <select
              value={epU}
              onChange={(e) => setEpU(e.target.value)}
              style={selS}
            >
              {UNIDADES.map((u) => (
                <option key={u}>{u}</option>
              ))}
            </select>
          </div>
          <select
            value={epCat}
            onChange={(e) => setEpCat(e.target.value)}
            style={{ ...selS, marginBottom: 10 }}
          >
            {cats.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          {epP && epC && (
            <p style={{ margin: "0 0 10px", fontSize: 12, color: T.sub }}>
              →{" "}
              <strong style={{ color: T.text }}>
                {fmtPeso(normPrev(epP, epC, epU)?.valor)}{" "}
                {normPrev(epP, epC, epU)?.label}
              </strong>
            </p>
          )}
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}
          >
            <button
              onClick={() => setEditProd(null)}
              style={btn(T.surfaceAlt, T.sub, T.border)}
            >
              Cancelar
            </button>
            <button onClick={saveEdit} style={btn(T.blue, "#fff", T.blue)}>
              <Check size={15} /> Guardar
            </button>
          </div>
        </Modal>
      )}

      {showCatMgr && (
        <Modal
          onClose={() => {
            setShowCatMgr(false);
            setEditCatI(null);
          }}
          title="Gestionar categorías"
          scroll
        >
          {cats.map((cat, i) => (
            <div
              key={cat}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "10px 12px",
                background: T.surfaceAlt,
                borderRadius: 10,
                marginBottom: 6,
              }}
            >
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  background:
                    [T.primary, T.green, T.blue, T.amber, T.text][i % 5] ||
                    T.muted,
                  flexShrink: 0,
                }}
              />
              {editCatI === i ? (
                <>
                  <input
                    value={editCatN}
                    onChange={(e) => setEditCatN(e.target.value)}
                    onKeyDown={(e) =>
                      e.key === "Enter" && renameCat(i, editCatN)
                    }
                    autoFocus
                    style={{
                      ...inp(),
                      flex: 1,
                      padding: "6px 10px",
                      fontSize: 13,
                    }}
                  />
                  <button
                    onClick={() => renameCat(i, editCatN)}
                    style={{
                      ...btn(T.greenBg, T.green, T.greenBd),
                      padding: "6px 10px",
                    }}
                  >
                    <Check size={14} />
                  </button>
                  <button
                    onClick={() => setEditCatI(null)}
                    style={{
                      ...btn(T.surfaceAlt, T.sub, T.border),
                      padding: "6px 10px",
                    }}
                  >
                    <X size={14} />
                  </button>
                </>
              ) : (
                <>
                  <span
                    style={{
                      flex: 1,
                      fontSize: 14,
                      color: T.text,
                      fontWeight: 500,
                    }}
                  >
                    {cat}
                  </span>
                  <span style={{ fontSize: 11, color: T.muted }}>
                    {productos.filter((p) => p.categoria === cat).length}
                  </span>
                  <button
                    onClick={() => {
                      setEditCatI(i);
                      setEditCatN(cat);
                    }}
                    style={{
                      ...btn(T.blueBg, T.blue, T.blueBd),
                      padding: "6px 10px",
                    }}
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    onClick={() => deleteCat(i)}
                    style={{
                      ...btn(T.redBg, T.red, T.redBd),
                      padding: "6px 10px",
                      opacity: cat === "Otros" ? 0.3 : 1,
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </>
              )}
            </div>
          ))}
          <div
            style={{
              borderTop: `1px solid ${T.border}`,
              paddingTop: 14,
              marginTop: 8,
            }}
          >
            <div style={{ display: "flex", gap: 8 }}>
              <input
                placeholder="Nueva categoría..."
                value={newCatN}
                onChange={(e) => setNewCatN(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addCat(newCatN)}
                style={{ ...inp(), flex: 1, fontSize: 13 }}
              />
              <button
                onClick={() => addCat(newCatN)}
                style={{ ...btn(T.blue, "#fff", T.blue), padding: "11px 14px" }}
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
        </Modal>
      )}

      {modalCompra && (
        <Modal onClose={() => setModalCompra(null)} title="¿Cuánto pagaste?">
          <p style={{ margin: "0 0 14px", fontSize: 14, color: T.sub }}>
            {modalCompra.texto}
          </p>
          {modalCompra.prodId &&
            (() => {
              const p = productos.find((x) => x.id === modalCompra.prodId);
              return p ? (
                <div
                  style={{
                    padding: "8px 12px",
                    background: T.surfaceAlt,
                    borderRadius: 8,
                    marginBottom: 12,
                    fontSize: 13,
                    color: T.sub,
                  }}
                >
                  Ref:{" "}
                  <strong style={{ color: T.text }}>
                    {fmtPeso(p.normRef?.valor)} {p.normRef?.label}
                  </strong>
                </div>
              ) : null;
            })()}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 80px",
              gap: 8,
              marginBottom: 14,
            }}
          >
            <input
              type="number"
              placeholder="Precio $"
              value={mcP}
              onChange={(e) => setMcP(e.target.value)}
              autoFocus
              style={inp()}
            />
            <input
              type="number"
              placeholder="Cant."
              value={mcC}
              onChange={(e) => setMcC(e.target.value)}
              style={inp()}
            />
          </div>
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}
          >
            <button
              onClick={() => setModalCompra(null)}
              style={btn(T.surfaceAlt, T.sub, T.border)}
            >
              Cancelar
            </button>
            <button
              onClick={confirmCompra}
              style={btn(T.green, "#fff", T.green)}
            >
              <Check size={15} /> Confirmar
            </button>
          </div>
        </Modal>
      )}

      {confirmRestore && (
        <Modal onClose={() => setConfirmRestore(null)} title="Restaurar backup">
          <div
            style={{
              padding: 14,
              background: T.redBg,
              borderRadius: 10,
              marginBottom: 16,
              display: "flex",
              gap: 10,
              alignItems: "flex-start",
            }}
          >
            <AlertTriangle
              size={20}
              color={T.red}
              style={{ flexShrink: 0, marginTop: 1 }}
            />
            <div>
              <p
                style={{
                  margin: 0,
                  fontWeight: 600,
                  fontSize: 14,
                  color: T.red,
                }}
              >
                Esto reemplazará todos tus datos actuales
              </p>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: T.sub }}>
                {confirmRestore.productos?.length || 0} productos ·{" "}
                {confirmRestore.cats?.length || 0} categorías ·{" "}
                {confirmRestore.recetas?.length || 0} recetas
              </p>
            </div>
          </div>
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}
          >
            <button
              onClick={() => setConfirmRestore(null)}
              style={btn(T.surfaceAlt, T.sub, T.border)}
            >
              Cancelar
            </button>
            <button onClick={doRestore} style={btn(T.red, "#fff", T.red)}>
              <Check size={15} /> Restaurar
            </button>
          </div>
        </Modal>
      )}

      {delConfirm && (
        <Modal onClose={() => setDelConfirm(null)} title="Eliminar producto">
          <p style={{ margin: "0 0 16px", fontSize: 14, color: T.sub }}>
            ¿Estás seguro? No se puede deshacer.
          </p>
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}
          >
            <button
              onClick={() => setDelConfirm(null)}
              style={btn(T.surfaceAlt, T.sub, T.border)}
            >
              Cancelar
            </button>
            <button
              onClick={() => {
                saveProd(productos.filter((p) => p.id !== delConfirm));
                setDelConfirm(null);
                showToast("Eliminado");
              }}
              style={btn(T.red, "#fff", T.red)}
            >
              <Trash2 size={14} /> Eliminar
            </button>
          </div>
        </Modal>
      )}

      {exportModal && (
        <Modal
          onClose={() => {
            setExportModal(null);
            setCopied(false);
          }}
          title="Copiar Backup"
        >
          <textarea
            readOnly
            value={exportModal}
            rows={7}
            onFocus={(e) => e.target.select()}
            style={{
              ...inp(),
              fontFamily: "monospace",
              fontSize: 11,
              resize: "vertical",
              marginBottom: 12,
              cursor: "text",
            }}
          />
          <button
            onClick={copyBackup}
            style={{
              ...btn(
                copied ? T.greenBg : T.blueBg,
                copied ? T.green : T.blue,
                copied ? T.greenBd : T.blueBd
              ),
              width: "100%",
            }}
          >
            {copied ? (
              <>
                <ClipboardCheck size={16} /> Copiado!
              </>
            ) : (
              <>
                <Copy size={16} /> Copiar al portapapeles
              </>
            )}
          </button>
        </Modal>
      )}

      {toast && (
        <div
          style={{
            position: "fixed",
            bottom: 28,
            left: "50%",
            transform: "translateX(-50%)",
            background: toast.ok ? T.green : T.red,
            color: "#fff",
            borderRadius: 12,
            padding: "10px 20px",
            fontSize: 14,
            fontWeight: 600,
            zIndex: 300,
            whiteSpace: "nowrap",
            boxShadow: "0 4px 20px rgba(0,0,0,.3)",
          }}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}
