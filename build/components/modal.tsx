"use client";

import { useRef, type ReactNode } from "react";

/** Confirmation dans une fenêtre native : focus piégé, Échap et retour du focus gérés par le navigateur. */
export function ConfirmModal({ trigger, triggerClass = "btn btn-danger btn-sm", triggerLabel, title, confirmLabel, onConfirm, children }: {
  trigger: ReactNode; triggerClass?: string; triggerLabel?: string; title: string; confirmLabel: string; onConfirm: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();
  return (
    <>
      <button type="button" className={triggerClass} aria-label={triggerLabel} onClick={() => ref.current?.showModal()}>{trigger}</button>
      <dialog ref={ref} aria-label={title} onClick={(e) => e.target === ref.current && close()} className="card w-[min(460px,calc(100%-32px))] p-0">
        <div className="p-7">
          <h2 className="title-sm">{title}</h2>
          <p className="mt-3 text-ink-2">{children}</p>
          <div className="mt-6 flex justify-end gap-2">
            <button type="button" onClick={close} className="btn btn-ghost">Annuler</button>
            <button type="button" onClick={() => { close(); onConfirm(); }} className="btn btn-danger">{confirmLabel}</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
