import * as RT from "@radix-ui/react-tabs";
import { cn } from "@/lib/utils";

export const Tabs = RT.Root;
export const TabsContent = RT.Content;

export function TabsList({ className, ...props }) {
  return <RT.List className={cn("flex w-fit max-w-full gap-s-1 overflow-x-auto rounded-lg bg-surface-sunken p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden", className)} {...props} />;
}

export function TabsTrigger({ className, ...props }) {
  return (
    <RT.Trigger
      className={cn(
        // Missoi HMS segmented tabs: the active tab is filled
        "h-9 whitespace-nowrap rounded-md px-s-3 text-label font-medium text-ink-muted transition-colors hover:text-ink md:h-7",
        "data-[state=active]:bg-spine data-[state=active]:text-on-spine data-[state=active]:shadow-sm",
        className
      )}
      {...props}
    />
  );
}
