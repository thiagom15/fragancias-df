import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { IoClose } from "react-icons/io5";
import { FaShoppingCart, FaShareAlt } from "react-icons/fa";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import { WHATSAPP_URL } from "../config";
import { lockScroll, unlockScroll } from "../scrollLock";
import { SinStockBadge } from "./SinStockBadge";
import { sinStock, stockDisponible } from "../stock";

const SWIPE_DISTANCE_THRESHOLD = 80;
const SWIPE_VELOCITY_THRESHOLD = 0.5;

async function copiarAlPortapapeles(texto) {
  try {
    await navigator.clipboard.writeText(texto);
    return true;
  } catch {
    try {
      const area = document.createElement("textarea");
      area.value = texto;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(area);
      return ok;
    } catch {
      return false;
    }
  }
}

export function ProductDrawer({ isOpen, onClose, perfume: perfumeProp }) {
  const { addToCart } = useCart();
  const { showToast } = useToast();

  const [isMounted, setIsMounted] = useState(isOpen);
  const [shownPerfume, setShownPerfume] = useState(perfumeProp);

  const swipeState = useRef({
    startX: 0,
    startY: 0,
    startTime: 0,
    lockedAxis: null,
  });

  useEffect(() => {
    if (perfumeProp) {
      setShownPerfume(perfumeProp);
    }
  }, [perfumeProp]);

  useEffect(() => {
    if (!isOpen) return;
    lockScroll();
    return () => {
      setTimeout(unlockScroll, 100);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => setIsMounted(true), 10);
      return () => clearTimeout(timer);
    } else {
      setIsMounted(false);
      const perfumeTimer = setTimeout(() => setShownPerfume(null), 700);
      return () => clearTimeout(perfumeTimer);
    }
  }, [isOpen]);

  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onCloseRef.current();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    window.history.pushState({ productOpen: true }, "");

    const handlePopState = () => {
      onCloseRef.current();
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
      if (window.history.state?.productOpen) {
        window.history.back();
      }
    };
  }, [isOpen]);

  const agotado = !!shownPerfume && sinStock(shownPerfume);

  const handleShare = async () => {
    if (!shownPerfume?.id) return;

    const url = `${window.location.origin}/catalogue?perfume=${encodeURIComponent(
      shownPerfume.id,
    )}`;
    const esTactil = window.matchMedia?.("(pointer: coarse)").matches;

    if (esTactil && navigator.share) {
      try {
        await navigator.share({
          title: `${shownPerfume.name} - Fragancias DF`,
          text: `Mirá este perfume: ${shownPerfume.name} de ${shownPerfume.brand}`,
          url,
        });
        return;
      } catch (error) {
        if (error?.name === "AbortError") return;
      }
    }

    const copiado = await copiarAlPortapapeles(url);
    showToast({
      type: copiado ? "success" : "error",
      title: copiado ? "Enlace copiado" : "No se pudo copiar el enlace",
      message: copiado ? shownPerfume.name : url,
      detail: copiado ? "Ya podés pegarlo y compartirlo." : undefined,
      groupKey: "compartir-perfume",
    });
  };

  const handleWhatsApp = () => {
    const message = `Hola! Me gustaría consultar por el perfume: ${shownPerfume?.name} de ${shownPerfume?.brand}`;
    window.open(
      `${WHATSAPP_URL}?text=${encodeURIComponent(message)}`,
      "_blank",
    );
  };

  const handleAddAndClose = () => {
    if (agotado) return;
    if (window.history.state?.productOpen) {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        window.removeEventListener("popstate", finish);
        addToCart(shownPerfume);
      };
      window.addEventListener("popstate", finish);
      setTimeout(finish, 400);
    } else {
      addToCart(shownPerfume);
    }
    onClose();
  };

  const onTouchStart = (e) => {
    if (e.target.closest("button")) return;
    const t = e.touches[0];
    swipeState.current = {
      startX: t.clientX,
      startY: t.clientY,
      startTime: Date.now(),
      lockedAxis: null,
    };
  };

  const onTouchMove = (e) => {
    if (swipeState.current.lockedAxis) return;
    const t = e.touches[0];
    const deltaX = t.clientX - swipeState.current.startX;
    const deltaY = t.clientY - swipeState.current.startY;

    if (Math.abs(deltaX) > Math.abs(deltaY) + 4) {
      swipeState.current.lockedAxis = "x";
    } else if (Math.abs(deltaY) > 12) {
      swipeState.current.lockedAxis = "y";
    }
  };

  const onTouchEnd = (e) => {
    if (!swipeState.current.startTime) return;
    if (swipeState.current.lockedAxis !== "x") {
      swipeState.current.startTime = 0;
      return;
    }

    const t = e.changedTouches[0];
    const deltaX = t.clientX - swipeState.current.startX;
    const elapsed = Date.now() - swipeState.current.startTime;
    const velocity = deltaX / Math.max(elapsed, 1);

    swipeState.current.startTime = 0;

    const shouldClose =
      deltaX > SWIPE_DISTANCE_THRESHOLD || velocity > SWIPE_VELOCITY_THRESHOLD;

    if (shouldClose) {
      onCloseRef.current();
    }
  };

  const isVisible = isOpen && isMounted;

  return createPortal(
    <>
      <div
        style={{ zIndex: 100 }}
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity duration-700 ease-in-out ${
          isVisible ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={onClose}
      />

      <div
        id="product-drawer-panel"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        inert={!isOpen}
        role="dialog"
        aria-modal="true"
        aria-label="Detalle del producto"
        style={{ zIndex: 100 }}
        className={`fixed top-0 right-0 h-full w-full sm:w-112.5 bg-neutral-950 border-l border-white/10 shadow-2xl transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] transform will-change-transform flex flex-col ${
          isVisible ? "translate-x-0 opacity-100" : "translate-x-full opacity-0"
        }`}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-white/40 text-[10px] tracking-[0.3em] uppercase">
              Detalles
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-white/40 hover:text-amber-500 transition-colors cursor-pointer p-1"
            aria-label="Cerrar detalle"
          >
            <IoClose size={26} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-8 sm:p-10 flex flex-col justify-between">
          <div>
            <div className="relative w-full aspect-square bg-white/5 rounded-sm overflow-hidden mb-6 sm:mb-10 flex items-center justify-center border border-white/5">
              <img
                src={shownPerfume?.image_url}
                alt={shownPerfume?.name}
                className={`w-full h-full object-contain scale-110 transition-transform duration-500 hover:scale-125 ${
                  agotado ? "grayscale" : ""
                }`}
              />
              {agotado && <SinStockBadge size="lg" />}
              <button
                type="button"
                onClick={handleShare}
                aria-label="Compartir este perfume"
                title="Compartir"
                className="absolute top-3 right-3 z-20 w-10 h-10 flex items-center justify-center rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white/80 hover:text-amber-500 hover:border-amber-500/50 active:scale-90 cursor-pointer transition-all duration-300"
              >
                <FaShareAlt size={14} />
              </button>
            </div>

            <div className="space-y-6">
              <div>
                <p className="text-amber-500 text-[10px] tracking-[0.4em] uppercase mb-2 font-medium">
                  {shownPerfume?.brand}
                </p>
                <h2 className="text-3xl sm:text-4xl text-white font-serif italic leading-tight">
                  {shownPerfume?.name}
                </h2>
              </div>

              <div className="text-amber-500 font-bold text-lg sm:text-xl tracking-wide">
                ${Number(shownPerfume?.price || 18000).toLocaleString("es-AR")}
              </div>

              {!agotado && Number.isFinite(stockDisponible(shownPerfume)) && (
                <p className="text-neutral-500 text-[11px] tracking-wider -mt-3">
                  {stockDisponible(shownPerfume) === 1
                    ? "Última unidad disponible"
                    : `${stockDisponible(shownPerfume)} disponibles`}
                </p>
              )}

              {shownPerfume?.notes && (
                <div className="pt-6 sm:pt-8 border-t border-white/10">
                  <h3 className="text-[9px] tracking-[0.4em] text-white/40 mb-3 uppercase">
                    Notas Principales
                  </h3>
                  <p className="text-gray-300 leading-relaxed font-light text-base sm:text-lg">
                    {shownPerfume?.notes}
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-3 mt-8 sm:mt-12">
            <button
              onClick={handleAddAndClose}
              disabled={agotado}
              className={`w-full py-4 bg-neutral-900 border text-[11px] tracking-[0.3em] font-bold transition-all duration-300 uppercase rounded-sm flex items-center justify-center gap-2 shadow-lg ${
                agotado
                  ? "border-white/10 text-white/30 cursor-not-allowed"
                  : "cursor-pointer border-amber-500/50 text-amber-400 hover:bg-amber-500 hover:text-black"
              }`}
            >
              <FaShoppingCart size={14} />
              {agotado ? "Sin stock" : "Añadir al Carrito"}
            </button>

            <button
              onClick={handleWhatsApp}
              className="cursor-pointer w-full py-4 bg-amber-500 text-black text-[11px] tracking-[0.3em] font-bold hover:bg-amber-600 transition-all duration-300 uppercase rounded-sm shadow-lg"
            >
              {agotado ? "Consultar disponibilidad" : "Compra por WhatsApp"}
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body,
  );
}

export default ProductDrawer;
