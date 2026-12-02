import { cn } from "@/lib/utils";

export function Marca({ className, clara }: { className?: string; clara?: boolean }) {
  return (
    <span className={cn("flex items-center gap-2.5 font-heading text-[15px] font-semibold", clara && "text-white", className)}>
      <span className="grid size-8 place-items-center rounded-lg bg-marca text-xs font-bold text-white" aria-hidden>JT</span>
      Jovens Talentos
    </span>
  );
}
