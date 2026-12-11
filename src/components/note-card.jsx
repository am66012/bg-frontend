import { useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Pin, PinOff, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AiAssistIcon } from "@/components/brand/icons";
import { SimpleMarkdown } from "@/components/simple-markdown";
import { GeneratedNote } from "@/components/generated-note";
import { Badge, NOTE_TONE } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ChoiceChips, Field, Input, Textarea } from "@/components/ui/field";
import { api, getApiErrorMessage } from "@/lib/api";
import { NOTE_TYPE_LABEL, shortDate } from "@/lib/format";
import { organizeNote, regenerateNote, reviewNote, useAiEnabled, useOrganizing } from "@/lib/ai";
import { invalidateReading } from "@/lib/query-client";
import { cn } from "@/lib/utils";

const TYPES = Object.entries(NOTE_TYPE_LABEL).map(([value, label]) => ({ value, label }));

/**
 * A note in the reader's own words. If an AI-organized version exists it is shown above, labelled,
 * and "Your words" always stay visible beneath it.
 */
export function NoteCard(props) {
  const status = props.note.generationStatus;
  if (status && status !== "none") return <AiNoteCard {...props} />;
  return <OwnNoteCard {...props} />;
}

/** A note the AI is writing / has written from a quick prompt ("LLM", "RAG", "p. 45"). */
function AiNoteCard({ note, bookTitle, showActions = true, compact = false, className }) {
  const aiEnabled = useAiEnabled();
  const [expanded, setExpanded] = useState(!compact);
  const ref = [
    bookTitle && note.bookId ? (
      <Link key="b" to={`/books/${note.bookId}`} className="hover:underline">
        {bookTitle}
      </Link>
    ) : null,
    note.page ? `p. ${note.page}` : null,
    shortDate(note.createdAt),
  ].filter(Boolean);

  async function togglePin() {
    try {
      await api.patch(`/notes/${note.id}`, { pinned: !note.pinned });
      invalidateReading();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }
  async function remove() {
    if (!window.confirm("Delete this note? This can't be undone.")) return;
    try {
      await api.delete(`/notes/${note.id}`);
      toast.success("Note deleted.");
      invalidateReading();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  return (
    <article className={cn("card flex flex-col gap-s-3", className)}>
      <header className="flex flex-wrap items-center justify-between gap-s-2">
        <div className="flex items-center gap-s-2">
          {note.pinned && (
            <span className="inline-flex items-center gap-s-1 text-caption text-ink-muted">
              <Pin size={14} aria-hidden="true" /> Pinned
            </span>
          )}
        </div>
        <span className="tnum flex flex-wrap gap-x-s-1 text-caption text-ink-muted">
          {ref.map((r, i) => (
            <span key={i}>
              {i > 0 && "· "}
              {r}
            </span>
          ))}
        </span>
      </header>

      {note.generationStatus === "pending" && (
        <div className="flex flex-col gap-s-3" role="status">
          <p className="flex items-center gap-s-2 text-ink">
            <AiAssistIcon size={18} className="animate-pulse text-spine-text" />
            Writing your note on <strong>“{note.raw.length > 80 ? `${note.raw.slice(0, 80)}…` : note.raw}”</strong>…
          </p>
          <div className="h-4 w-3/4 animate-pulse rounded-sm bg-surface-sunken" />
          <div className="h-4 w-full animate-pulse rounded-sm bg-surface-sunken" />
          <div className="h-4 w-5/6 animate-pulse rounded-sm bg-surface-sunken" />
          <p className="text-caption text-ink-muted">Usually 10–20 seconds. You can keep reading — it'll appear here.</p>
        </div>
      )}

      {note.generationStatus === "failed" && (
        <div className="flex flex-col gap-s-2">
          <p className="text-ink">
            <strong>“{note.raw}”</strong> — {note.generationError || "the note couldn't be written."}
          </p>
          {aiEnabled && (
            <div>
              <Button variant="secondary" size="sm" onClick={() => regenerateNote(note.id)}>
                <RefreshCw size={16} aria-hidden="true" /> Try again
              </Button>
            </div>
          )}
        </div>
      )}

      {note.generationStatus === "ready" && (
        <>
          <div className={cn(!expanded && "relative max-h-72 overflow-hidden")}>
            <GeneratedNote note={note} />
            {!expanded && <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-surface-raised" />}
          </div>
          {compact && (
            <button type="button" onClick={() => setExpanded((e) => !e)} className="w-fit text-label text-spine-text">
              {expanded ? "Show less" : "Read the whole note"}
            </button>
          )}
        </>
      )}

      {note.tags?.length > 0 && note.generationStatus === "ready" && (
        <ul className="flex flex-wrap gap-s-1" aria-label="Tags">
          {note.tags.map((t) => (
            <li key={t} className="text-caption text-spine-text">
              #{t}
            </li>
          ))}
        </ul>
      )}

      {showActions && note.generationStatus !== "pending" && (
        <div className="-mb-s-2 -ml-s-2 flex flex-wrap gap-s-1">
          <Button variant="quiet" size="sm" onClick={togglePin}>
            {note.pinned ? <PinOff size={16} aria-hidden="true" /> : <Pin size={16} aria-hidden="true" />}
            {note.pinned ? "Unpin" : "Pin"}
          </Button>
          {aiEnabled && note.generationStatus === "ready" && (
            <Button
              variant="quiet"
              size="sm"
              onClick={() => window.confirm("Write this note again? The current version will be replaced.") && regenerateNote(note.id)}
            >
              <RefreshCw size={16} aria-hidden="true" /> Rewrite
            </Button>
          )}
          <Button variant="quiet" size="sm" onClick={remove} className="text-ink-muted">
            <Trash2 size={16} aria-hidden="true" /> Delete
          </Button>
        </div>
      )}
    </article>
  );
}

function OwnNoteCard({ note, bookTitle, showActions = true, className }) {
  const [editing, setEditing] = useState(false);
  const organizing = useOrganizing(note.id);
  const [editingAi, setEditingAi] = useState(false);
  const aiEnabled = useAiEnabled();
  const isQuote = note.type === "quote";
  const status = note.organized ? note.organizedStatus : "none";

  const organize = () => organizeNote(note.id);
  const ref = [
    bookTitle && note.bookId ? (
      <Link key="b" to={`/books/${note.bookId}`} className="hover:underline">
        {bookTitle}
      </Link>
    ) : null,
    note.page ? `p. ${note.page}` : null,
    shortDate(note.createdAt),
  ].filter(Boolean);

  async function togglePin() {
    try {
      await api.patch(`/notes/${note.id}`, { pinned: !note.pinned });
      invalidateReading();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  async function remove() {
    if (!window.confirm("Delete this note? This can't be undone.")) return;
    try {
      await api.delete(`/notes/${note.id}`);
      toast.success("Note deleted.");
      invalidateReading();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    }
  }

  const body = (text) => <p className={cn("whitespace-pre-wrap break-words", isQuote ? "text-quote italic" : "text-body-lg")}>{text}</p>;

  return (
    <article className={cn("card flex flex-col gap-s-3", isQuote && "bg-highlight-soft shadow-none", className)}>
      <header className="flex flex-wrap items-center justify-between gap-s-2">
        <div className="flex items-center gap-s-2">
          <Badge tone={NOTE_TONE[note.type] ?? "neutral"}>{NOTE_TYPE_LABEL[note.type]}</Badge>
          {note.pinned && (
            <span className="inline-flex items-center gap-s-1 text-caption text-ink-muted">
              <Pin size={14} aria-hidden="true" /> Pinned
            </span>
          )}
        </div>
        <span className="tnum flex flex-wrap gap-x-s-1 text-caption text-ink-muted">
          {ref.map((r, i) => (
            <span key={i}>
              {i > 0 && "· "}
              {r}
            </span>
          ))}
        </span>
      </header>

      {status === "suggested" ? (
        <>
          <div className="border-b border-line pb-s-3">
            <p className="mb-s-1 text-overline uppercase text-ink-muted">Your words</p>
            {body(note.raw)}
          </div>
          <AiVersion note={note} suggested />
          {showActions && (
            <div className="-ml-s-2 flex flex-wrap gap-s-1">
              <Button variant="secondary" size="sm" onClick={() => reviewNote(note.id, { action: "accept" }, "Kept the organized version.")}>
                Keep it
              </Button>
              <Button variant="quiet" size="sm" onClick={() => setEditingAi(true)}>
                Edit first
              </Button>
              <Button variant="quiet" size="sm" className="text-ink-muted" onClick={() => reviewNote(note.id, { action: "reject" }, "Dismissed. Your words stay as they are.")}>
                Dismiss
              </Button>
            </div>
          )}
        </>
      ) : status === "accepted" ? (
        <>
          <AiVersion note={note} />
          <div className="border-t border-line pt-s-3">
            <p className="mb-s-1 text-overline uppercase text-ink-muted">Your words</p>
            {body(note.raw)}
          </div>
        </>
      ) : (
        body(note.raw)
      )}

      {organizing && (
        <p className="flex items-center gap-s-2 text-caption text-ink-muted" role="status">
          <AiAssistIcon size={16} className="animate-pulse" /> The AI is organizing this note…
        </p>
      )}

      {note.tags?.length > 0 && (
        <ul className="flex flex-wrap gap-s-1" aria-label="Tags">
          {note.tags.map((t) => (
            <li key={t} className="text-caption text-spine-text">
              #{t}
            </li>
          ))}
        </ul>
      )}

      {showActions && (
        <div className="-mb-s-2 -ml-s-2 flex flex-wrap gap-s-1">
          <Button variant="quiet" size="sm" onClick={() => setEditing(true)}>
            <Pencil size={16} aria-hidden="true" /> Edit
          </Button>
          <Button variant="quiet" size="sm" onClick={togglePin}>
            {note.pinned ? <PinOff size={16} aria-hidden="true" /> : <Pin size={16} aria-hidden="true" />}
            {note.pinned ? "Unpin" : "Pin"}
          </Button>
          {aiEnabled && status !== "suggested" && (
            <Button
              variant="quiet"
              size="sm"
              disabled={organizing}
              onClick={status === "accepted" ? () => reviewNote(note.id, { action: "reject" }, "Removed the AI version.") : organize}
            >
              <AiAssistIcon size={16} />
              {organizing ? "Organizing…" : status === "accepted" ? "Remove AI version" : "Organize with AI"}
            </Button>
          )}
          <Button variant="quiet" size="sm" onClick={remove} className="text-ink-muted">
            <Trash2 size={16} aria-hidden="true" /> Delete
          </Button>
        </div>
      )}
      {editing && <EditNoteDialog note={note} onClose={() => setEditing(false)} />}
      {editingAi && <EditAiDialog note={note} onClose={() => setEditingAi(false)} />}
    </article>
  );
}

function EditNoteDialog({ note, onClose }) {
  const [raw, setRaw] = useState(note.raw);
  const [type, setType] = useState(note.type);
  const [page, setPage] = useState(note.page ? String(note.page) : "");
  const [tags, setTags] = useState((note.tags ?? []).join(", "));
  const [saving, setSaving] = useState(false);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await api.patch(`/notes/${note.id}`, {
        raw,
        type,
        page: page === "" ? null : Number(page),
        tags: tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
      });
      toast.success("Note updated.");
      invalidateReading();
      onClose();
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="Edit note">
      <form onSubmit={save} className="flex flex-col gap-s-4">
        <Textarea value={raw} onChange={(e) => setRaw(e.target.value)} rows={5} maxLength={5000} aria-label="Your note" className="text-body-lg" required />
        <ChoiceChips label="Note type" options={TYPES} value={type} onChange={(v) => setType(v || "idea")} />
        <div className="grid grid-cols-[110px_1fr] gap-s-3">
          <Field label="Page" optional>
            {(p) => <Input {...p} type="number" min={0} value={page} onChange={(e) => setPage(e.target.value)} className="tnum" />}
          </Field>
          <Field label="Tags" hint="Separate with commas" optional>
            {(p) => <Input {...p} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="habits, psychology" />}
          </Field>
        </div>
        <div className="flex justify-end gap-s-2">
          <Button variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!raw.trim() || saving}>
            {saving ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** The AI-organized version: always labelled, with anything the AI added kept apart as background. */
function AiVersion({ note, suggested = false }) {
  const typeChanged = note.suggestedType && note.suggestedType !== note.type;
  const newTags = (note.suggestedTags ?? []).filter((t) => !note.tags?.includes(t));
  return (
    <div className={cn("flex flex-col gap-s-2 rounded-md", suggested && "border border-dashed border-line p-s-3")}>
      <div className="flex flex-wrap items-center gap-s-2">
        <Badge tone="ai">{suggested ? "AI suggestion" : "AI-organized"}</Badge>
        <span className="text-caption text-ink-muted">{note.rewritten ? "Reworded and structured" : "Spelling and structure only"}</span>
      </div>
      {note.organizedTitle && <p className="font-semibold">{note.organizedTitle}</p>}
      <SimpleMarkdown text={note.organized} className="text-body" />
      {note.aiContext && (
        <div className="rounded-sm bg-surface-sunken p-s-3 text-caption">
          <p className="mb-s-1 font-semibold text-ink-muted">Background from the AI — not from your notes or the book</p>
          <p className="text-ink">{note.aiContext}</p>
        </div>
      )}
      {suggested && (typeChanged || newTags.length > 0) && (
        <p className="text-caption text-ink-muted">
          Suggests{typeChanged ? ` filing it as ${NOTE_TYPE_LABEL[note.suggestedType].toLowerCase()}` : ""}
          {typeChanged && newTags.length ? " and" : ""}
          {newTags.length ? ` adding ${newTags.map((t) => `#${t}`).join(" ")}` : ""}.
        </p>
      )}
    </div>
  );
}

function EditAiDialog({ note, onClose }) {
  const [title, setTitle] = useState(note.organizedTitle ?? "");
  const [text, setText] = useState(note.organized ?? "");
  const [keepContext, setKeepContext] = useState(Boolean(note.aiContext));
  const [applySuggestions, setApplySuggestions] = useState(true);
  const [saving, setSaving] = useState(false);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    const ok = await reviewNote(note.id, { action: "accept", organized: text, organizedTitle: title, keepContext, applySuggestions }, "Saved your edited version.");
    setSaving(false);
    if (ok) onClose();
  }

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()} title="Edit the organized note" description="Your original words stay as they are.">
      <form onSubmit={save} className="flex flex-col gap-s-4">
        <div className="rounded-sm bg-surface-sunken p-s-3">
          <p className="mb-s-1 text-overline uppercase text-ink-muted">Your words</p>
          <p className="whitespace-pre-wrap">{note.raw}</p>
        </div>
        <Field label="Title" optional>
          {(p) => <Input {...p} value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />}
        </Field>
        <Field label="Organized note" hint='Use "- " at the start of a line for bullets'>
          {(p) => <Textarea {...p} rows={6} required maxLength={8000} value={text} onChange={(e) => setText(e.target.value)} />}
        </Field>
        {note.aiContext && (
          <label className="flex items-start gap-s-2 text-caption">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--spine)]" checked={keepContext} onChange={(e) => setKeepContext(e.target.checked)} />
            Keep the AI background note
          </label>
        )}
        {(note.suggestedType || note.suggestedTags?.length > 0) && (
          <label className="flex items-start gap-s-2 text-caption">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--spine)]" checked={applySuggestions} onChange={(e) => setApplySuggestions(e.target.checked)} />
            Use the suggested type and tags
          </label>
        )}
        <div className="flex justify-end gap-s-2">
          <Button variant="quiet" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!text.trim() || saving}>
            {saving ? "Saving…" : "Keep this version"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
