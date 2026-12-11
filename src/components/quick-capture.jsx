import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ChoiceChips, Input, Select, Textarea } from "@/components/ui/field";
import { AiAssistIcon } from "@/components/brand/icons";
import { getAutoOrganize, organizeNote, setAutoOrganize, useAiEnabled } from "@/lib/ai";
import { api, getApiErrorMessage } from "@/lib/api";
import { NOTE_TYPE_LABEL } from "@/lib/format";
import { invalidateReading } from "@/lib/query-client";
import { useBooks } from "@/lib/queries";

const TYPES = Object.entries(NOTE_TYPE_LABEL).map(([value, label]) => ({ value, label }));

const MODE_KEY = "bg-note-mode";
const readMode = () => {
  try {
    return localStorage.getItem(MODE_KEY) ?? "ai";
  } catch {
    return "ai";
  }
};

/**
 * Two ways to take a note, both in seconds:
 *  - "Make a note for me": type a topic ("LLM"), a sentence or a page ("p. 45"); the AI writes a full
 *    study note in the background. Press Enter and type the next one — the sheet stays open.
 *  - "Just my words": saves exactly what you typed (optionally tidied by AI, for review).
 */
export function QuickCapture({ open, onOpenChange, bookId: defaultBookId, page: defaultPage, onSaved }) {
  const { data: books = [] } = useBooks();
  const [raw, setRaw] = useState("");
  const [type, setType] = useState("idea");
  const [bookId, setBookId] = useState(defaultBookId ?? "");
  const [page, setPage] = useState("");
  const [saving, setSaving] = useState(false);
  const aiEnabled = useAiEnabled();
  const [mode, setModeState] = useState(readMode);
  const [autoAi, setAutoAi] = useState(getAutoOrganize);
  const [queued, setQueued] = useState([]);
  const textRef = useRef(null);
  const aiMode = aiEnabled && mode === "ai";

  const setMode = (m) => {
    setModeState(m);
    try {
      localStorage.setItem(MODE_KEY, m);
    } catch {
      /* ignore */
    }
    setTimeout(() => textRef.current?.focus(), 30);
  };

  useEffect(() => {
    if (open) {
      setBookId(defaultBookId ?? "");
      setPage(defaultPage ? String(defaultPage) : "");
      setQueued([]);
      setTimeout(() => textRef.current?.focus(), 30);
    }
  }, [open, defaultBookId, defaultPage]);

  async function save(e) {
    e?.preventDefault();
    if (!raw.trim() || saving) return;
    setSaving(true);
    try {
      const { data } = await api.post("/notes", {
        raw,
        type: aiMode ? undefined : type,
        bookId: bookId || undefined,
        page: page ? Number(page) : undefined,
        generate: aiMode || undefined,
      });
      onSaved?.(data.note);
      invalidateReading();
      setRaw("");
      if (aiMode) {
        // Keep the sheet open: the reader can fire off the next topic straight away.
        setQueued((q) => [...q, data.note.raw]);
        setTimeout(() => textRef.current?.focus(), 30);
      } else {
        const organize = aiEnabled && autoAi;
        toast.success(organize ? "Saved. The AI is organizing it — review the suggestion in your notes." : "Saved. It's in your notes.");
        if (organize) organizeNote(data.note.id, { quiet: true });
        setType("idea");
        onOpenChange(false);
      }
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={aiMode ? "Make a note" : "Quick note"}
      description={aiMode ? "Type a topic, a sentence or a page. We'll write the note." : "A line, a word, a question. We'll file it."}
    >
      <form onSubmit={save} className="flex flex-col gap-s-4">
        {aiEnabled && (
          <ChoiceChips
            label="Note mode"
            options={[
              { value: "ai", label: "Make a note for me" },
              { value: "own", label: "Just my words" },
            ]}
            value={mode}
            onChange={(v) => v && setMode(v)}
          />
        )}
        <Textarea
          ref={textRef}
          value={raw}
          onChange={(e) => setRaw(e.target.value)}
          onKeyDown={(e) => {
            // AI mode: Enter sends (Shift+Enter for a new line). Own words: Ctrl/⌘+Enter.
            if (e.key === "Enter" && ((aiMode && !e.shiftKey) || e.metaKey || e.ctrlKey)) save(e);
          }}
          rows={aiMode ? 2 : 4}
          maxLength={5000}
          placeholder={aiMode ? "e.g. LLM · RAG · p. 45 · a sentence you want explained" : "A line, a word, a question. We'll file it."}
          aria-label={aiMode ? "Topic, sentence or page" : "Your note"}
          className="text-body-lg"
        />
        {!aiMode && <ChoiceChips label="Note type" options={TYPES} value={type} onChange={(v) => setType(v || "idea")} />}
        <div className="grid grid-cols-[1fr_110px] gap-s-3">
          <Select value={bookId} onChange={(e) => setBookId(e.target.value)} aria-label="Book">
            <option value="">No book</option>
            {books.map((b) => (
              <option key={b.id} value={b.id}>
                {b.title}
              </option>
            ))}
          </Select>
          <Input
            type="number"
            inputMode="numeric"
            min={0}
            value={page}
            onChange={(e) => setPage(e.target.value)}
            placeholder="Page"
            aria-label="Page"
            className="tnum"
          />
        </div>
        {aiMode && queued.length > 0 && (
          <div className="rounded-md bg-spine-soft p-s-3 text-caption" role="status">
            <p className="flex items-center gap-s-1 font-semibold text-spine-text">
              <AiAssistIcon size={16} className="animate-pulse" /> Writing {queued.length === 1 ? "your note" : `${queued.length} notes`}
            </p>
            <p className="mt-s-1 text-ink">{queued.map((q) => (q.length > 40 ? `${q.slice(0, 40)}…` : q)).join(" · ")}</p>
            <p className="mt-s-1 text-ink-muted">They'll appear in your notes in a few seconds. Add another, or close this.</p>
          </div>
        )}
        {!aiMode && aiEnabled && (
          <label className="flex items-center gap-s-2 text-caption text-ink-muted">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[var(--spine)]"
              checked={autoAi}
              onChange={(e) => {
                setAutoAi(e.target.checked);
                setAutoOrganize(e.target.checked);
              }}
            />
            <AiAssistIcon size={16} />
            Tidy it up with AI after saving (you review it; your words are kept)
          </label>
        )}
        <div className="flex justify-end gap-s-2">
          <Button variant="quiet" onClick={() => onOpenChange(false)}>
            {aiMode && queued.length ? "Done" : "Cancel"}
          </Button>
          <Button type="submit" variant="primary" disabled={!raw.trim() || saving}>
            {saving ? "Saving…" : aiMode ? "Make note" : "Save note"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
