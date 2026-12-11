import { cn } from "@/lib/utils";

const SIZES = {
  sm: "h-[60px] w-10 text-[9px] leading-[11px]",
  md: "h-[84px] w-14 text-[11px] leading-[13px]",
  lg: "h-[150px] w-[100px] text-[14px] leading-[17px]",
  xl: "h-[216px] w-36 text-[18px] leading-[22px]",
};

/**
 * A book cover at radius-sm with a hairline (light covers need it). With no cover image, a
 * spine tile with the title and a coral bookmark, so every book still looks like a book.
 */
export function BookCover({ book, size = "md", className, bookmark = false }) {
  const base = cn("relative shrink-0 overflow-hidden rounded-sm border border-line", SIZES[size], className);
  if (book?.cover) {
    return (
      <div className={base}>
        <img src={book.cover} alt="" loading="lazy" className="h-full w-full object-cover" />
        {bookmark && <span className="ribbon-shape absolute right-2 top-0 h-[38%] w-2.5 bg-ribbon" aria-hidden="true" />}
      </div>
    );
  }
  return (
    <div className={cn(base, "flex items-end bg-spine p-1.5 font-display font-semibold text-on-spine")} aria-hidden="true">
      <span className="line-clamp-4 break-words pr-2">{book?.title}</span>
      <span className="ribbon-shape absolute right-2 top-0 h-[38%] w-2.5 bg-ribbon" />
    </div>
  );
}
