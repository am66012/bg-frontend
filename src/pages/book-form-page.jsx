import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { BookCover } from "@/components/book-cover";
import { BookFinder } from "@/components/book-finder";
import { Button } from "@/components/ui/button";
import { ChoiceChips, Field, Input, Select, Textarea } from "@/components/ui/field";
import { ErrorNote, PageHeader, PageLoader } from "@/components/ui/misc";
import { api, getApiErrorMessage } from "@/lib/api";
import { STATUS_LABEL } from "@/lib/format";
import { invalidateReading } from "@/lib/query-client";
import { useBook, useHealth } from "@/lib/queries";

const FAMILIARITY = [
  { value: "new", label: "New to me" },
  { value: "some", label: "I know a little" },
  { value: "familiar", label: "Fairly familiar" },
  { value: "expert", label: "I know it well" },
];
const DIFFICULTY = [
  { value: "easy", label: "Easy going" },
  { value: "moderate", label: "Some effort" },
  { value: "hard", label: "Challenging" },
];

const EMPTY = {
  title: "",
  authors: "",
  totalPages: "",
  currentPage: "0",
  isbn: "",
  category: "",
  language: "",
  edition: "",
  format: "",
  description: "",
  topics: "",
  coverUrl: "",
  toc: "",
  status: "want_to_read",
  goalType: "minutes",
  goalValue: "20",
  targetDate: "",
  reason: "",
  outcomes: "",
  familiarity: "",
  difficulty: "",
  similarBooks: "",
  interests: "",
  stopReasons: "",
};

/** One chapter per line. A start page after "|", a tab or dot leaders lets the plan follow chapters. */
export function parseToc(text) {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^(.*?)\s*(?:\||\t|\.{2,})\s*(\d{1,5})\s*$/);
      return m && m[1].trim() ? { title: m[1].trim().slice(0, 200), startPage: Number(m[2]) } : { title: line.slice(0, 200) };
    });
}

const toToc = (chapters = []) => chapters.map((c) => (c.startPage ? `${c.title} | ${c.startPage}` : c.title)).join("\n");

function fromBook(b) {
  return {
    ...EMPTY,
    title: b.title,
    authors: (b.authors ?? []).join(", "),
    totalPages: String(b.totalPages),
    currentPage: String(b.currentPage ?? 0),
    isbn: b.isbn ?? "",
    category: b.category ?? "",
    language: b.language ?? "",
    edition: b.edition ?? "",
    format: b.format ?? "",
    description: b.description ?? "",
    topics: (b.topics ?? []).join(", "),
    coverUrl: b.coverUrl ?? "",
    toc: toToc(b.chapters),
    status: b.status,
    goalType: b.dailyGoal?.type ?? "minutes",
    goalValue: String(b.dailyGoal?.value ?? 20),
    targetDate: b.targetDate ?? "",
    reason: b.reason ?? "",
    outcomes: b.outcomes ?? "",
    familiarity: b.familiarity ?? "",
    difficulty: b.difficulty ?? "",
    similarBooks: b.similarBooks ?? "",
    interests: b.interests ?? "",
    stopReasons: b.stopReasons ?? "",
  };
}

function toPayload(f) {
  return {
    title: f.title,
    authors: f.authors
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean),
    totalPages: Number(f.totalPages),
    currentPage: Math.min(Number(f.currentPage || 0), Number(f.totalPages) || 0),
    isbn: f.isbn,
    category: f.category,
    language: f.language,
    edition: f.edition,
    format: f.format,
    description: f.description,
    topics: f.topics
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    coverUrl: f.coverUrl,
    chapters: parseToc(f.toc),
    status: f.status,
    dailyGoal: { type: f.goalType, value: Number(f.goalValue) || 20 },
    targetDate: f.targetDate,
    reason: f.reason,
    outcomes: f.outcomes,
    familiarity: f.familiarity,
    difficulty: f.difficulty,
    similarBooks: f.similarBooks,
    interests: f.interests,
    stopReasons: f.stopReasons,
  };
}

/** Manual entry (the fallback), optionally pre-filled from a search result ("Change details first"). */
export function NewBookPage() {
  const prefill = useLocation().state?.prefill;
  return <BookForm prefill={prefill} />;
}

export function EditBookPage() {
  const { id } = useParams();
  const { data: book, isPending, isError, refetch } = useBook(id);
  if (isPending) return <PageLoader />;
  if (isError) return <ErrorNote onRetry={refetch}>Couldn't load this book.</ErrorNote>;
  return <BookForm book={book} />;
}

function BookForm({ book, prefill }) {
  const editing = Boolean(book);
  const navigate = useNavigate();
  const { data: health } = useHealth();
  const uploadsEnabled = health?.features?.uploads;
  const [f, setF] = useState(() => (book ? fromBook(book) : { ...EMPTY, ...prefill }));
  const [coverFile, setCoverFile] = useState(null);
  const [coverPreview, setCoverPreview] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const fileRef = useRef(null);

  useEffect(() => () => coverPreview && URL.revokeObjectURL(coverPreview), [coverPreview]);

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e?.target ? e.target.value : e }));
  const chapters = parseToc(f.toc);
  const paged = chapters.filter((c) => c.startPage).length;
  const level = chapters.length && paged ? "Detailed" : f.description || f.category || chapters.length ? "Improved" : "Basic";

  function pickCover(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("Covers must be 5 MB or smaller.");
    setCoverFile(file);
    setCoverPreview(URL.createObjectURL(file));
  }

  async function submit(e) {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const payload = toPayload(f);
      const { data } = editing ? await api.patch(`/books/${book.id}`, payload) : await api.post("/books", payload);
      if (coverFile) {
        const fd = new FormData();
        fd.append("file", coverFile);
        await api.post(`/books/${data.book.id}/cover`, fd).catch((err) => toast.error(`Saved, but the cover didn't upload: ${getApiErrorMessage(err)}`));
      }
      await invalidateReading();
      toast.success(editing ? "Saved." : `${data.book.title} is on your shelf.`);
      navigate(`/books/${data.book.id}`, { replace: true });
    } catch (err) {
      setError(getApiErrorMessage(err));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } finally {
      setSaving(false);
    }
  }

  const previewBook = { title: f.title || "Untitled", cover: coverPreview ?? (f.coverUrl || null) ?? book?.cover ?? null };

  return (
    <form onSubmit={submit} className="mx-auto flex w-full min-w-0 max-w-2xl flex-col gap-s-6">
      {!editing && !prefill && (
        <p className="-mb-s-4 text-caption text-ink-muted">
          Easier:{" "}
          <Link to="/books/new" className="font-semibold text-spine-text underline">
            search for the book
          </Link>{" "}
          and we'll fill everything in.
        </p>
      )}
      <PageHeader title={editing ? "Edit book" : prefill ? "Check the details" : "Add a book by hand"}>
        {editing
          ? book.title
          : prefill
            ? "Everything we found is filled in. Change what you need, then add it."
            : "Title, author and page count are enough to start."}
      </PageHeader>

      {error && (
        <p role="alert" className="card text-danger">
          {error}
        </p>
      )}

      <Section title="The book">
        <Field label="Title">{(p) => <Input {...p} required maxLength={300} value={f.title} onChange={set("title")} />}</Field>
        <Field label="Author(s)" hint="Separate several with commas" optional>
          {(p) => <Input {...p} value={f.authors} onChange={set("authors")} />}
        </Field>
        {editing && (
        <BookFinder
          title={f.title}
          author={f.authors}
          isbn={f.isbn}
          hasToc={Boolean(f.toc.trim())}
          onApply={(fields) => {
            setF((s) => ({ ...s, ...fields }));
            if (fields.description || fields.category || fields.topics || fields.isbn || fields.language) setDetailsOpen(true);
            toast.success("Added. Check the details below before saving.");
            if (fields.coverUrl) {
              setCoverFile(null);
              setCoverPreview(null);
            }
          }}
        />
        )}
        <div className="grid grid-cols-2 gap-s-3">
          <Field label="Total pages">
            {(p) => <Input {...p} type="number" inputMode="numeric" min={1} max={20000} required value={f.totalPages} onChange={set("totalPages")} className="tnum" />}
          </Field>
          <Field label="Current page" hint="0 if you haven't started">
            {(p) => <Input {...p} type="number" inputMode="numeric" min={0} value={f.currentPage} onChange={set("currentPage")} className="tnum" />}
          </Field>
        </div>

        <div className="flex items-start gap-s-4">
          <BookCover book={previewBook} size="lg" />
          <div className="flex flex-1 flex-col gap-s-3">
            {uploadsEnabled && (
              <div>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={pickCover} tabIndex={-1} />
                <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                  {coverFile || book?.cover ? "Change cover" : "Upload a cover"}
                </Button>
                <p className="mt-s-1 text-caption text-ink-muted">JPEG, PNG or WebP, up to 5 MB.</p>
              </div>
            )}
            <Field label="Cover image URL" optional>
              {(p) => <Input {...p} type="url" placeholder="https://…" value={f.coverUrl} onChange={set("coverUrl")} />}
            </Field>
          </div>
        </div>

        <details className="group rounded-md border border-line p-s-3" open={detailsOpen} onToggle={(e) => setDetailsOpen(e.currentTarget.open)}>
          <summary className="cursor-pointer text-label">More details</summary>
          <div className="mt-s-4 flex flex-col gap-s-4">
            <div className="grid grid-cols-2 gap-s-3">
              <Field label="Category" optional>
                {(p) => <Input {...p} value={f.category} onChange={set("category")} placeholder="Psychology" />}
              </Field>
              <Field label="Language" optional>
                {(p) => <Input {...p} value={f.language} onChange={set("language")} placeholder="English" />}
              </Field>
              <Field label="ISBN" optional>
                {(p) => <Input {...p} value={f.isbn} onChange={set("isbn")} maxLength={20} />}
              </Field>
              <Field label="Edition" optional>
                {(p) => <Input {...p} value={f.edition} onChange={set("edition")} />}
              </Field>
            </div>
            <Field label="Format" optional>
              {(p) => (
                <Select {...p} value={f.format} onChange={set("format")}>
                  <option value="">—</option>
                  <option value="print">Print</option>
                  <option value="ebook">Ebook</option>
                  <option value="other">Other</option>
                </Select>
              )}
            </Field>
            <Field label="Description" optional>
              {(p) => <Textarea {...p} rows={4} maxLength={5000} value={f.description} onChange={set("description")} />}
            </Field>
            <Field label="Topics" hint="Separate with commas" optional>
              {(p) => <Input {...p} value={f.topics} onChange={set("topics")} placeholder="habit formation, behaviour change" />}
            </Field>
          </div>
        </details>
      </Section>

      <Section
        title="Table of contents"
        description="One chapter per line. Add the start page after a | and your plan will follow chapter boundaries."
      >
        <Textarea
          rows={8}
          value={f.toc}
          onChange={set("toc")}
          aria-label="Table of contents"
          placeholder={"Introduction | 1\nThe habit loop | 15\nThe craving brain | 47"}
          className="font-sans"
        />
        <p className="text-caption text-ink-muted">
          Book context: <strong className="text-ink">{level}</strong>
          {chapters.length > 0 && ` · ${chapters.length} chapters${paged ? `, ${paged} with page numbers` : ""}`}
          {level !== "Detailed" && " · plans split by pages until chapters have page numbers"}
        </p>
      </Section>

      <Section title="Why you're reading it" description="Optional, but it helps when you come back to the book later.">
        <Field label="Why do you want to read this book?" optional>
          {(p) => <Textarea {...p} rows={2} maxLength={2000} value={f.reason} onChange={set("reason")} />}
        </Field>
        <Field label="What do you want to learn?" optional>
          {(p) => <Textarea {...p} rows={2} maxLength={2000} value={f.outcomes} onChange={set("outcomes")} />}
        </Field>
        <div className="flex flex-col gap-s-2">
          <span className="text-label">How much do you already know about the subject?</span>
          <ChoiceChips label="Familiarity" options={FAMILIARITY} value={f.familiarity} onChange={set("familiarity")} />
        </div>
        <div className="flex flex-col gap-s-2">
          <span className="text-label">How hard do you expect it to be?</span>
          <ChoiceChips label="Expected difficulty" options={DIFFICULTY} value={f.difficulty} onChange={set("difficulty")} />
        </div>
        <details className="rounded-md border border-line p-s-3">
          <summary className="cursor-pointer text-label">A few more questions</summary>
          <div className="mt-s-4 flex flex-col gap-s-4">
            <Field label="Have you read similar books?" optional>
              {(p) => <Input {...p} maxLength={1000} value={f.similarBooks} onChange={set("similarBooks")} />}
            </Field>
            <Field label="Which topics interest you most?" optional>
              {(p) => <Input {...p} maxLength={1000} value={f.interests} onChange={set("interests")} />}
            </Field>
            <Field label="What usually makes you stop reading?" optional>
              {(p) => <Input {...p} maxLength={1000} value={f.stopReasons} onChange={set("stopReasons")} />}
            </Field>
          </div>
        </details>
      </Section>

      <Section title="Your goal" description="On a normal day, how long could you read? Be honest. Small and steady wins.">
        <div className="flex flex-col gap-s-2">
          <span className="text-label">Daily goal</span>
          <div className="flex flex-wrap items-center gap-s-3">
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={600}
              value={f.goalValue}
              onChange={set("goalValue")}
              aria-label="Daily goal amount"
              className="tnum w-24"
            />
            <ChoiceChips
              label="Goal unit"
              options={[
                { value: "minutes", label: "minutes a day" },
                { value: "pages", label: "pages a day" },
              ]}
              value={f.goalType}
              onChange={(v) => set("goalType")(v || "minutes")}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-s-3">
          <Field label="Finish by" hint="Overrides the daily goal" optional>
            {(p) => <Input {...p} type="date" value={f.targetDate} onChange={set("targetDate")} />}
          </Field>
          <Field label="Status">
            {(p) => (
              <Select {...p} value={f.status} onChange={set("status")}>
                {Object.entries(STATUS_LABEL).map(([v, l]) => (
                  <option key={v} value={v}>
                    {l}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
      </Section>

      <div className="sticky bottom-[calc(64px+env(safe-area-inset-bottom))] z-10 -mx-s-4 flex justify-end gap-s-2 border-t border-line bg-surface px-s-4 py-s-3 md:bottom-0">
        <Button asChild variant="quiet">
          <Link to={editing ? `/books/${book.id}` : "/books/new"}>Cancel</Link>
        </Button>
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? "Saving…" : editing ? "Save changes" : "Add to my books"}
        </Button>
      </div>
    </form>
  );
}

function Section({ title, description, children }) {
  return (
    <section className="card flex min-w-0 flex-col gap-s-4">
      <div>
        <h2 className="text-h3">{title}</h2>
        {description && <p className="mt-s-1 text-caption text-ink-muted">{description}</p>}
      </div>
      {children}
    </section>
  );
}
