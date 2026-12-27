import { useEffect, useRef, type ReactNode } from 'react';

type BottomSheetProps = {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
};

export function BottomSheet({ open, title, description, onClose, children }: BottomSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);

  // <dialog> bawaan: Escape, fokus terkunci, dan latar tidak bisa diklik sudah otomatis
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="mx-auto mb-0 mt-auto max-h-dvh w-full max-w-none overflow-y-auto rounded-t-3xl bg-white p-0 shadow-soft backdrop:bg-slate-950/40 sm:max-w-[430px]"
    >
      {open && (
        <div className="p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-slate-200" />
          <div className="mb-4">
            <h3 className="text-base font-semibold text-slate-900">{title}</h3>
            {description ? <p className="mt-1 text-sm text-slate-500">{description}</p> : null}
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
