import * as RD from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Dialog / bottom sheet. On mobile it rises from the bottom (the quick-capture sheet); on larger
 * screens it's a centred dialog. Uses shadow-pop, the only place besides menus that may.
 */
export function Dialog({ open, onOpenChange, title, description, children, className, trigger }) {
  return (
    <RD.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <RD.Trigger asChild>{trigger}</RD.Trigger>}
      <RD.Portal>
        <RD.Overlay className="fixed inset-0 z-40 bg-[rgba(14,19,16,0.45)]" />
        <RD.Content
          className={cn(
            "fixed z-50 flex max-h-[92dvh] w-full flex-col gap-s-4 overflow-y-auto border border-line bg-surface-raised p-s-5 shadow-pop outline-none",
            "inset-x-0 bottom-0 rounded-t-lg pb-[max(24px,env(safe-area-inset-bottom))]",
            "sm:inset-auto sm:left-1/2 sm:top-1/2 sm:max-w-lg sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg sm:pb-s-5",
            className
          )}
        >
          <div className="flex items-start justify-between gap-s-4">
            <div>
              <RD.Title className="text-h3">{title}</RD.Title>
              {description ? (
                <RD.Description className="mt-s-1 text-caption text-ink-muted">{description}</RD.Description>
              ) : (
                <RD.Description className="sr-only">{title}</RD.Description>
              )}
            </div>
            <RD.Close className="-mr-s-2 -mt-s-1 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-surface-sunken" aria-label="Close">
              <X size={20} />
            </RD.Close>
          </div>
          {children}
        </RD.Content>
      </RD.Portal>
    </RD.Root>
  );
}

export const DialogClose = RD.Close;
