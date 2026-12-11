import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { BookCover } from "@/components/book-cover";
import { BookOpenIcon } from "@/components/brand/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState, ErrorNote, PageHeader, ProgressRibbon, Skeleton } from "@/components/ui/misc";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { STATUS_LABEL, authors, percent } from "@/lib/format";
import { useBooks } from "@/lib/queries";

const VIEWS = [
  { value: "reading", label: "Reading" },
  { value: "want_to_read", label: "Want to read" },
  { value: "paused", label: "Paused" },
  { value: "completed", label: "Finished" },
  { value: "all", label: "All" },
];

export function LibraryPage() {
  const [view, setView] = useState("reading");
  const { data: all, isPending, isError, refetch } = useBooks();
  const books = (all ?? []).filter((b) => view === "all" || b.status === view);
  const count = (v) => (all ?? []).filter((b) => v === "all" || b.status === v).length;

  return (
    <div>
      <PageHeader
        title="My books"
        actions={
          <Button asChild variant="primary">
            <Link to="/books/new">
              <Plus size={18} aria-hidden="true" /> Add a book
            </Link>
          </Button>
        }
      />
      <Tabs value={view} onValueChange={setView}>
        <TabsList aria-label="Library views">
          {VIEWS.map((v) => (
            <TabsTrigger key={v.value} value={v.value}>
              {v.label}
              {all && <span className="tnum ml-s-1 font-normal text-ink-muted">{count(v.value)}</span>}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="mt-s-5">
        {isError ? (
          <ErrorNote onRetry={refetch}>Couldn't load your books.</ErrorNote>
        ) : isPending ? (
          <div className="grid gap-s-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-32" />
            ))}
          </div>
        ) : books.length === 0 ? (
          <EmptyState
            icon={<BookOpenIcon size={32} />}
            title={all?.length ? "Nothing here yet" : "Your shelf is empty"}
            action={
              !all?.length && (
                <Button asChild variant="primary">
                  <Link to="/books/new">Add a book</Link>
                </Button>
              )
            }
          >
            {all?.length ? "Books move here as their status changes." : "Add a book you already own — and the one you keep meaning to start counts."}
          </EmptyState>
        ) : (
          <ul className="grid gap-s-4 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((b) => (
              <li key={b.id}>
                <BookTile book={b} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function BookTile({ book }) {
  return (
    <Link to={`/books/${book.id}`} className="card flex h-full gap-s-4 transition-colors duration-150 hover:bg-surface-sunken">
      <BookCover book={book} size="md" bookmark={book.isPrimary} />
      <div className="flex min-w-0 flex-1 flex-col gap-s-1">
        <div className="flex flex-wrap gap-s-1">
          {book.isPrimary && <Badge tone="ribbon">Primary</Badge>}
          {book.status !== "reading" && <Badge>{STATUS_LABEL[book.status]}</Badge>}
        </div>
        <h3 className="line-clamp-2 text-h3 text-[19px] leading-6">{book.title}</h3>
        {book.authors?.length > 0 && <p className="truncate text-caption text-ink-muted">{authors(book.authors)}</p>}
        <div className="mt-auto pt-s-2">
          <ProgressRibbon value={book.progress} className="h-1.5 [&>div:last-child]:hidden" />
          <p className="tnum mt-s-1 text-caption text-ink-muted">
            {book.status === "completed" ? "Finished" : `${percent(book.progress)} through · p. ${book.currentPage} of ${book.totalPages}`}
          </p>
        </div>
      </div>
    </Link>
  );
}
