import { AnimatePresence, motion } from "motion/react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { cn } from "../../lib/cn.ts";
import { Icon, type IconName } from "./Icon.tsx";

type Kind = "info" | "success" | "error";
interface ToastItem {
  id: number;
  kind: Kind;
  title: string;
  body?: string;
}
type Push = (t: {
  kind?: Kind;
  title: string;
  body?: string;
  durationMs?: number;
}) => void;

const ToastContext = createContext<Push>(() => {});
export const useToast = () => useContext(ToastContext);

const TONE: Record<Kind, { icon: IconName; chip: string }> = {
  info: { icon: "clock", chip: "bg-accent-soft text-accent" },
  success: { icon: "check", chip: "bg-ok-soft text-ok-ink" },
  error: { icon: "alert", chip: "bg-bad-soft text-bad-ink" },
};

let nextId = 1;

/** Frosted-glass notifications that slide in from the top right. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const push = useCallback<Push>(
    ({ kind = "info", title, body, durationMs = 4500 }) => {
      const id = nextId++;
      setItems((cur) => [...cur.slice(-3), { id, kind, title, body }]);
      setTimeout(
        () => setItems((cur) => cur.filter((t) => t.id !== id)),
        durationMs,
      );
    },
    [],
  );

  const value = useMemo(() => push, [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 top-16 z-[60] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-4 sm:items-end"
        role="status"
        aria-live="polite"
      >
        <AnimatePresence initial={false}>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.18 } }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl bg-white/80 p-4 shadow-lift ring-1 ring-black/5 backdrop-blur-xl"
            >
              <span
                className={cn(
                  "mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-full",
                  TONE[t.kind].chip,
                )}
              >
                <Icon name={TONE[t.kind].icon} />
              </span>
              <div className="min-w-0">
                <p className="text-[15px] font-semibold">{t.title}</p>
                {t.body && (
                  <p className="mt-0.5 text-sm text-ink-2">{t.body}</p>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
