import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { FaBan, FaCheck, FaInfoCircle, FaTimes } from "react-icons/fa";

const ToastContext = createContext(null);

const MAX_TOASTS = 3;
const EXIT_MS = 220;

const TYPES = {
  success: {
    accent: "bg-amber-500",
    iconColor: "text-amber-500",
    badge: "bg-amber-500 text-black",
    Icon: FaCheck,
  },
  error: {
    accent: "bg-red-500",
    iconColor: "text-red-400",
    badge: "bg-red-500 text-white",
    Icon: FaBan,
  },
  info: {
    accent: "bg-white/60",
    iconColor: "text-white/70",
    badge: "bg-white/80 text-black",
    Icon: FaInfoCircle,
  },
};

function ToastItem({ toast, onClose }) {
  const [paused, setPaused] = useState(false);
  const remaining = useRef(toast.duration);
  const startedAt = useRef(0);
  const { accent, iconColor, badge, Icon } = TYPES[toast.type] || TYPES.success;

  useEffect(() => {
    remaining.current = toast.duration;
  }, [toast.version, toast.duration]);

  useEffect(() => {
    if (paused || toast.leaving) return;
    startedAt.current = Date.now();
    const timer = setTimeout(() => onClose(toast.id), remaining.current);
    return () => {
      clearTimeout(timer);
      remaining.current -= Date.now() - startedAt.current;
    };
  }, [paused, toast.leaving, toast.version, toast.id, onClose]);

  return (
    <div
      data-toast
      role={toast.type === "error" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={`pointer-events-auto relative w-full sm:w-90 overflow-hidden rounded-md border border-white/10 bg-neutral-950/95 backdrop-blur-md shadow-2xl shadow-black/60 ${
        toast.leaving ? "animate-toast-out" : "animate-toast-in"
      }`}
    >
      <span
        className={`absolute left-0 top-0 h-full w-1 ${accent}`}
        aria-hidden="true"
      />

      <div className="flex items-start gap-3 py-3.5 pl-5 pr-3">
        {toast.image ? (
          <div className="relative shrink-0">
            <div className="w-12 h-12 rounded-sm bg-neutral-900 border border-white/10 flex items-center justify-center overflow-hidden">
              <img
                src={toast.image}
                alt=""
                className="w-full h-full object-contain p-1"
              />
            </div>
            <span
              className={`absolute -bottom-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-[9px] border-2 border-neutral-950 ${badge}`}
              aria-hidden="true"
            >
              <Icon />
            </span>
          </div>
        ) : (
          <div
            className={`shrink-0 w-10 h-10 rounded-full bg-white/5 border border-white/10 flex items-center justify-center ${iconColor}`}
            aria-hidden="true"
          >
            <Icon />
          </div>
        )}

        <div className="min-w-0 flex-1">
          {toast.title && (
            <p className="text-white text-[11px] font-bold tracking-[0.2em] uppercase">
              {toast.title}
            </p>
          )}
          {toast.message && (
            <p className="text-neutral-200 text-sm font-serif truncate mt-0.5">
              {toast.message}
            </p>
          )}
          {toast.detail && (
            <p className="text-neutral-500 text-xs mt-0.5">{toast.detail}</p>
          )}
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action.onClick();
                onClose(toast.id);
              }}
              className="mt-2 text-amber-500 hover:text-amber-400 text-[10px] font-bold tracking-[0.25em] uppercase underline underline-offset-4 cursor-pointer transition-colors"
            >
              {toast.action.label}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => onClose(toast.id)}
          aria-label="Cerrar notificación"
          className="shrink-0 p-1.5 -mr-1 -mt-1 text-white/30 hover:text-white cursor-pointer transition-colors"
        >
          <FaTimes size={12} />
        </button>
      </div>

      <div className="h-0.5 w-full bg-white/5">
        <div
          key={toast.version}
          className={`toast-progress-bar h-full ${accent}`}
          style={{
            animationDuration: `${toast.duration}ms`,
            animationPlayState: paused ? "paused" : "running",
          }}
        />
      </div>
    </div>
  );
}

function ToastViewport({ toasts, onClose }) {
  return createPortal(
    <div
      aria-live="polite"
      className="fixed z-120 inset-x-0 bottom-32 sm:bottom-auto sm:top-24 sm:left-auto sm:right-6 flex flex-col gap-3 px-4 sm:px-0 items-center sm:items-end pointer-events-none"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onClose={onClose} />
      ))}
    </div>,
    document.body,
  );
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const dismissToast = useCallback((id) => {
    setToasts((prev) =>
      prev.map((t) =>
        t.id === id && !t.leaving ? { ...t, leaving: true } : t,
      ),
    );
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, EXIT_MS);
  }, []);

  const showToast = useCallback(
    ({
      type = "success",
      title,
      message,
      detail,
      image,
      action,
      duration = 3500,
      groupKey,
    } = {}) => {
      const id = ++idRef.current;

      setToasts((prev) => {
        const existente = groupKey
          ? prev.find((t) => t.groupKey === groupKey && !t.leaving)
          : null;

        if (existente) {
          return prev.map((t) =>
            t.id === existente.id
              ? {
                  ...t,
                  type,
                  title,
                  message,
                  detail,
                  image,
                  action,
                  duration,
                  version: t.version + 1,
                }
              : t,
          );
        }

        const nuevo = {
          id,
          version: 0,
          type,
          title,
          message,
          detail,
          image,
          action,
          duration,
          groupKey,
          leaving: false,
        };
        return [...prev, nuevo].slice(-MAX_TOASTS);
      });
    },
    [],
  );

  const value = useMemo(
    () => ({ showToast, dismissToast }),
    [showToast, dismissToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport toasts={toasts} onClose={dismissToast} />
    </ToastContext.Provider>
  );
}

const SIN_PROVIDER = { showToast: () => {}, dismissToast: () => {} };

export function useToast() {
  return useContext(ToastContext) || SIN_PROVIDER;
}
