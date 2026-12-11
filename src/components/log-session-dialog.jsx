import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { api, getApiErrorMessage } from "@/lib/api";
import { pageRange, toLocalInput } from "@/lib/format";
import { invalidateReading } from "@/lib/query-client";
import { useBooks } from "@/lib/queries";

/**
 * Manual logging, for when you read without starting the timer. Timer use is always optional.
 */
export function LogSessionDialog({ open, onOpenChange, book: fixedBook, onLogged }) {
  const { data: books = [] } = useBooks("reading");
  const [bookId, setBookId] = useState("");
  const [when, setWhen] = useState(toLocalInput());
  const [mins, setMins] = useState("20");
  const [endPage, setEndPage] = useState("");
  const [chapter, setChapter] = useState("");
  const [reflection, setReflection] = useState("");
  const [saving, setSaving] = useState(false);

  const book = fixedBook ?? books.find((b) => b.id === bookId) ?? null;

  useEffect(() => {
    if (!open) return;
    setBookId(fixedBook?.id ?? books[0]?.id ?? "");
    setWhen(toLocalInput());
    setMins("20");
    setEndPage("");
    setChapter("");
    setReflection("");
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submit(e) {
    e.preventDefault();
    if (!book) return;
    setSaving(true);
    try {
      const duration = Math.max(0, Math.round(Number(mins) * 60));
      const started = new Date(when);
      const { data } = await api.post("/sessions", {
        bookId: book.id,
        startedAt: started.toISOString(),
        durationSec: duration,
        endPage: Number(endPage),
        chapter: chapter || undefined,
        reflection: reflection || undefined,
        source: "manual",
      });
      const s = data.session;
      toast.success(
        data.finished
          ? `You finished ${book.title}. That's not nothing.`
          : `Logged. ${s.pagesRead ? pageRange(s.startPage + 1, s.endPage) + ", " : ""}${Math.round(s.durationSec / 60)} min.`
      );
      await invalidateReading();
      onLogged?.(data);
      onOpenChange(false);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Log reading" description="Forgot the timer? Add the session here.">
      <form onSubmit={submit} className="flex flex-col gap-s-4">
        {!fixedBook && (
          <Field label="Book">
            {(p) => (
              <Select {...p} value={bookId} onChange={(e) => setBookId(e.target.value)} required>
                {books.length === 0 && <option value="">No books in progress</option>}
                {books.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        <div className="grid grid-cols-2 gap-s-3">
          <Field label="Stopped at page" hint={book ? `You were on p. ${book.currentPage} of ${book.totalPages}` : undefined}>
            {(p) => (
              <Input
                {...p}
                type="number"
                inputMode="numeric"
                min={book?.currentPage ?? 0}
                max={book?.totalPages}
                required
                value={endPage}
                onChange={(e) => setEndPage(e.target.value)}
                className="tnum"
              />
            )}
          </Field>
          <Field label="Minutes read">
            {(p) => (
              <Input {...p} type="number" inputMode="numeric" min={0} max={720} required value={mins} onChange={(e) => setMins(e.target.value)} className="tnum" />
            )}
          </Field>
        </div>
        <Field label="When">
          {(p) => <Input {...p} type="datetime-local" required value={when} max={toLocalInput()} onChange={(e) => setWhen(e.target.value)} />}
        </Field>
        <Field label="Chapter or section" optional>
          {(p) => <Input {...p} value={chapter} onChange={(e) => setChapter(e.target.value)} maxLength={200} />}
        </Field>
        <Field label="One-line reflection" optional>
          {(p) => <Textarea {...p} rows={2} value={reflection} onChange={(e) => setReflection(e.target.value)} maxLength={500} />}
        </Field>
        <div className="flex justify-end gap-s-2">
          <Button variant="quiet" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!book || saving || endPage === ""}>
            {saving ? "Saving…" : "Log session"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
