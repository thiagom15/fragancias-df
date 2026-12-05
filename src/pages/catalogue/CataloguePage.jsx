import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "../../supabaseClient";
import { ProductDrawer } from "../../components/ProductDrawer";
import { WhatsAppButton } from "../../components/WhatsAppButton";
import { ScrollToTop } from "../../components/ScrollToTopButton";
import { SkeletonCard } from "../../components/SkeletonCard";
import { GenderGlobe } from "../../components/GenderGlobe";
import { SinStockBadge } from "../../components/SinStockBadge";
import { sinStock, collator, ordenarPerfumes } from "../../stock";
import { AddToCartButton } from "../../components/AddToCartButton";
import { useProgressiveList } from "../../hooks/useProgressiveList";
import { useToast } from "../../context/ToastContext";

const GENERO_A_URL = { male: "masculino", female: "femenino" };
const TIPO_A_URL = { arab: "arabes", "no-arab": "no-arabes" };

function desdeUrl(mapa, valorUrl) {
  const valor = (valorUrl || "").toLowerCase();
  return Object.keys(mapa).find((clave) => mapa[clave] === valor) || "";
}

export default function CataloguePage() {
  const [perfumes, setPerfumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedPerfume, setSelectedPerfume] = useState(null);
  const { showToast } = useToast();

  const [searchParams, setSearchParams] = useSearchParams();

  const marcaParam = searchParams.get("marca") || "";
  const generoFiltro = desdeUrl(GENERO_A_URL, searchParams.get("genero"));
  const tipoFiltro = desdeUrl(TIPO_A_URL, searchParams.get("tipo"));

  const setFiltro = (clave, valor) => {
    setSearchParams(
      (prev) => {
        const siguiente = new URLSearchParams(prev);
        if (valor) siguiente.set(clave, valor);
        else siguiente.delete(clave);
        return siguiente;
      },
      { replace: true },
    );
  };

  const limpiarFiltros = () => {
    setSearchParams(
      (prev) => {
        const siguiente = new URLSearchParams(prev);
        ["marca", "genero", "tipo"].forEach((clave) => siguiente.delete(clave));
        return siguiente;
      },
      { replace: true },
    );
  };

  useEffect(() => {
    async function fetchPerfumes() {
      try {
        setLoading(true);
        const { data, error } = await supabase.from("perfumes").select("*");

        if (error) throw error;
        setPerfumes(ordenarPerfumes(data || []));
      } catch (error) {
        console.error("Error cargando perfumes:", error.message);
      } finally {
        setLoading(false);
      }
    }
    fetchPerfumes();
  }, []);

  const marcas = useMemo(
    () =>
      [...new Set(perfumes.map((p) => p.brand).filter(Boolean))].sort(
        collator.compare,
      ),
    [perfumes],
  );

  const marcaFiltro = useMemo(
    () =>
      marcaParam
        ? marcas.find((m) => collator.compare(m, marcaParam) === 0) || ""
        : "",
    [marcas, marcaParam],
  );

  const perfumesFiltrados = useMemo(() => {
    return perfumes.filter((p) => {
      const coincideMarca = !marcaFiltro || p.brand === marcaFiltro;
      const coincideGenero =
        generoFiltro === "" ||
        (generoFiltro === "male" &&
          (p.is_male === true || p.is_male === null)) ||
        (generoFiltro === "female" &&
          (p.is_male === false || p.is_male === null));
      const coincideTipo =
        tipoFiltro === "" ||
        (tipoFiltro === "arab" && p.is_arab === true) ||
        (tipoFiltro === "no-arab" && p.is_arab === false);

      return coincideMarca && coincideGenero && coincideTipo;
    });
  }, [perfumes, marcaFiltro, generoFiltro, tipoFiltro]);

  const perfumeParam = searchParams.get("perfume");

  useEffect(() => {
    if (!perfumeParam || loading) return;

    const encontrado = perfumes.find((p) => String(p.id) === perfumeParam);

    if (encontrado) {
      setSelectedPerfume(encontrado);
    } else {
      showToast({
        type: "info",
        title: "Perfume no disponible",
        message: "Ese perfume ya no está en el catálogo.",
        groupKey: "perfume-no-encontrado",
      });
    }

    setSearchParams(
      (prev) => {
        const siguiente = new URLSearchParams(prev);
        siguiente.delete("perfume");
        return siguiente;
      },
      { replace: true },
    );
  }, [perfumeParam, loading, perfumes, setSearchParams, showToast]);

  const hayFiltrosActivos =
    marcaFiltro !== "" || generoFiltro !== "" || tipoFiltro !== "";

  const { visibleItems, hasMore, sentinelRef } = useProgressiveList(
    perfumesFiltrados,
    { initial: 16, step: 12, rootMargin: "900px 0px" },
  );

  return (
    <>
      <section id="catalogue" className="bg-black py-22 px-4 sm:px-10 pt-32">
        <WhatsAppButton />
        <div className="max-w-7xl mx-auto">
          <div className="mb-8 sm:mb-10">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 bg-neutral-900/50 border border-white/5 rounded-sm p-4 sm:p-6">
              <label className="flex flex-col gap-1.5">
                <span className="text-amber-500 text-[9px] tracking-[0.25em] uppercase">
                  Marca
                </span>
                <select
                  value={marcaFiltro}
                  onChange={(e) => setFiltro("marca", e.target.value)}
                  className="bg-black border border-white/10 focus:border-amber-500/60 outline-none text-white text-sm px-3 py-2 rounded-sm transition-colors"
                >
                  <option value="">Todas</option>
                  {marcas.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-amber-500 text-[9px] tracking-[0.25em] uppercase">
                  Género
                </span>
                <select
                  value={generoFiltro}
                  onChange={(e) =>
                    setFiltro("genero", GENERO_A_URL[e.target.value] || "")
                  }
                  className="bg-black border border-white/10 focus:border-amber-500/60 outline-none text-white text-sm px-3 py-2 rounded-sm transition-colors"
                >
                  <option value="">Todos</option>
                  <option value="male">Masculino</option>
                  <option value="female">Femenino</option>
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-amber-500 text-[9px] tracking-[0.25em] uppercase">
                  Tipo
                </span>
                <select
                  value={tipoFiltro}
                  onChange={(e) =>
                    setFiltro("tipo", TIPO_A_URL[e.target.value] || "")
                  }
                  className="bg-black border border-white/10 focus:border-amber-500/60 outline-none text-white text-sm px-3 py-2 rounded-sm transition-colors"
                >
                  <option value="">Todos</option>
                  <option value="arab">Árabes</option>
                  <option value="no-arab">No árabes</option>
                </select>
              </label>
            </div>

            {hayFiltrosActivos && (
              <button
                onClick={limpiarFiltros}
                className="mt-3 text-neutral-400 hover:text-amber-500 text-[10px] tracking-[0.25em] uppercase underline underline-offset-4 transition-colors"
              >
                Limpiar filtros
              </button>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8">
              {[...Array(8)].map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-8">
              {visibleItems.map((perfume) => (
                <div
                  key={perfume.id}
                  onClick={() => {
                    window.dispatchEvent(new Event("catalogue-card-click"));
                    setSelectedPerfume(perfume);
                  }}
                  className="group cursor-pointer flex flex-col justify-between relative overflow-hidden bg-neutral-900/50 border border-white/5 rounded-sm transition-all duration-500 hover:border-amber-500/50 hover:bg-neutral-900/80"
                >
                  <div className="relative aspect-3/4 flex items-center justify-center overflow-hidden bg-neutral-900">
                    <img
                      src={perfume.image_url}
                      alt={perfume.name}
                      loading="lazy"
                      decoding="async"
                      className={`w-full h-full object-contain p-4 sm:p-6 scale-150 sm:scale-125 sm:group-hover:scale-135 transition-transform duration-700 ${
                        sinStock(perfume) ? "grayscale" : ""
                      }`}
                    />
                    {sinStock(perfume) && <SinStockBadge size="md" />}
                    <AddToCartButton
                      perfume={perfume}
                      size="md"
                      className="bottom-2 right-2"
                    />

                    <GenderGlobe
                      isMale={perfume.is_male}
                      className="absolute bottom-2 left-2"
                    />
                  </div>
                  <div className="bg-black/40 py-1.5 px-2 sm:px-3 text-center text-neutral-500 text-[9px] sm:text-[11px] tracking-wider uppercase border-t border-b border-white/5">
                    Imagen ilustrativa
                  </div>
                  <div className="p-3 sm:p-6 text-center flex flex-col grow justify-between">
                    <div>
                      <p className="text-amber-500 text-[9px] sm:text-xs tracking-[0.25em] uppercase mb-1 sm:mb-1.5 font-medium">
                        {perfume.brand}
                      </p>
                      <h3 className="text-white text-sm sm:text-xl font-serif mb-2 tracking-wide line-clamp-1 transition-colors duration-300">
                        {perfume.name}
                      </h3>
                    </div>
                    <div>
                      <div className="text-amber-500 font-bold text-sm sm:text-lg tracking-wide">
                        $
                        {perfume.price
                          ? Number(perfume.price).toLocaleString("es-AR")
                          : "18.000"}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && hasMore && (
            <div
              ref={sentinelRef}
              className="flex items-center justify-center gap-2 py-12 text-neutral-500 text-[10px] tracking-[0.3em] uppercase"
              aria-hidden="true"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500/70 animate-pulse" />
              Cargando más fragancias
            </div>
          )}

          {!loading && perfumes.length === 0 && (
            <p className="text-center text-neutral-500 text-sm tracking-widest py-12">
              Próximamente nuevas fragancias...
            </p>
          )}

          {!loading &&
            perfumes.length > 0 &&
            perfumesFiltrados.length === 0 && (
              <p className="text-center text-neutral-500 text-sm tracking-widest py-12">
                No hay fragancias con esos filtros.
              </p>
            )}
        </div>

        <ProductDrawer
          isOpen={!!selectedPerfume}
          onClose={() => setSelectedPerfume(null)}
          perfume={selectedPerfume}
        />
      </section>

      <ScrollToTop />
    </>
  );
}
