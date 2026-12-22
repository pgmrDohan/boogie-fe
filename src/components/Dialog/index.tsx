import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import styles from "./index.module.scss";

type DialogOptions = {
  title?: string;
  message?: string;
  confirmText?: string;
  // Omit for a single-button alert.
  cancelText?: string;
  destructive?: boolean;
};

type DialogApi = {
  alert: (message: string, title?: string) => Promise<void>;
  confirm: (options: DialogOptions) => Promise<boolean>;
};

const DialogContext = createContext<DialogApi | null>(null);

type Pending = DialogOptions & {resolve: (ok: boolean) => void};

// Replaces RN Alert.alert with an awaitable, styled <dialog>.
export const DialogProvider = ({children}: {children: ReactNode}) => {
  const [pending, setPending] = useState<Pending | null>(null);
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (pending && !ref.current?.open) ref.current?.showModal();
  }, [pending]);

  const settle = (ok: boolean) => {
    pending?.resolve(ok);
    setPending(null);
    ref.current?.close();
  };

  const api: DialogApi = {
    confirm: (options) =>
      new Promise((resolve) => setPending({...options, resolve})),
    alert: (message, title) =>
      new Promise((resolve) =>
        setPending({
          title,
          message,
          confirmText: "확인",
          resolve: () => resolve(),
        }),
      ),
  };

  return (
    <DialogContext value={api}>
      {children}
      <dialog
        ref={ref}
        className={styles.dialog}
        onCancel={() => settle(false)}
      >
        {pending?.title && <h2 className={styles.title}>{pending.title}</h2>}
        {pending?.message && (
          <p className={styles.message}>{pending.message}</p>
        )}
        <div className={styles.actions}>
          {pending?.cancelText && (
            <button
              type="button"
              className={styles.cancel}
              onClick={() => settle(false)}
            >
              {pending.cancelText}
            </button>
          )}
          <button
            type="button"
            className={
              pending?.destructive ? styles.destructive : styles.confirm
            }
            onClick={() => settle(true)}
          >
            {pending?.confirmText ?? "확인"}
          </button>
        </div>
      </dialog>
    </DialogContext>
  );
};

export const useDialog = () => {
  const api = useContext(DialogContext);
  if (!api) throw new Error("useDialog must be used inside DialogProvider");
  return api;
};
