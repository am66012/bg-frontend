import { useEffect, useState } from "react";
import { Download, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ChoiceChips, Field, Input, Select } from "@/components/ui/field";
import { PageHeader } from "@/components/ui/misc";
import { api, getApiErrorMessage } from "@/lib/api";
import { WEEKDAYS } from "@/lib/format";
import { invalidateReading } from "@/lib/query-client";
import { useHealth } from "@/lib/queries";
import { useAuth } from "@/providers/auth-provider";
import { ThemePicker } from "@/components/theme-picker";

const ZONES = typeof Intl.supportedValuesOf === "function" ? Intl.supportedValuesOf("timeZone") : [];
const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

export function SettingsPage() {
  const { user, setUser, signOut } = useAuth();
  const { data: health } = useHealth();
  const [name, setName] = useState(user.name);
  const [timezone, setTimezone] = useState(user.settings.timezone);
  const [readingDays, setReadingDays] = useState(user.settings.readingDays);
  const [sessionMinutes, setSessionMinutes] = useState(String(user.settings.defaultSessionMinutes));
  const [reminderTime, setReminderTime] = useState(user.settings.reminderTime ?? "");
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  useEffect(() => {
    if (window.location.hash === "#theme") document.getElementById("theme")?.scrollIntoView({ block: "start" });
  }, []);

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.patch("/users/me", {
        name,
        settings: {
          timezone,
          readingDays,
          defaultSessionMinutes: Number(sessionMinutes) || 20,
          ...(reminderTime ? { reminderTime } : {}),
        },
      });
      setUser(data.user);
      await invalidateReading();
      toast.success("Saved.");
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function exportData() {
    setExporting(true);
    try {
      const { data, headers } = await api.get("/export", { responseType: "blob" });
      const name = /filename="([^"]+)"/.exec(headers["content-disposition"] ?? "")?.[1] ?? "bindgram-export.json";
      const url = URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-s-6">
      <PageHeader title="Settings" />

      <form onSubmit={save} className="card flex flex-col gap-s-5">
        <h2 className="text-h3">Your reading</h2>
        <div className="flex flex-col gap-s-2">
          <span className="text-label">Reading days</span>
          <p className="-mt-s-1 text-caption text-ink-muted">Other days are rest days. They're part of the plan, not gaps.</p>
          <ChoiceChips
            multiple
            label="Reading days"
            options={DAY_ORDER.map((d) => ({ value: d, label: WEEKDAYS[d].slice(0, 3) }))}
            value={readingDays}
            onChange={(v) => v.length && setReadingDays(v)}
          />
        </div>
        <div className="grid grid-cols-2 gap-s-3">
          <Field label="Default session length" hint="Minutes, when there's no plan">
            {(p) => <Input {...p} type="number" min={5} max={180} value={sessionMinutes} onChange={(e) => setSessionMinutes(e.target.value)} className="tnum" />}
          </Field>
          <Field label="Reminder time" hint="Reminders arrive in a later version" optional>
            {(p) => <Input {...p} type="time" value={reminderTime} onChange={(e) => setReminderTime(e.target.value)} />}
          </Field>
        </div>
        <Field label="Time zone" hint={timezone !== browserZone ? `This device is on ${browserZone}.` : "Used for days, weeks and your calendar."}>
          {(p) => (
            <Select {...p} value={timezone} onChange={(e) => setTimezone(e.target.value)}>
              {!ZONES.includes(timezone) && <option value={timezone}>{timezone}</option>}
              {ZONES.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label="Name">{(p) => <Input {...p} required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <div>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Saving…" : "Save settings"}
          </Button>
        </div>
      </form>

      <section id="theme" className="card flex flex-col gap-s-4">
        <div>
          <h2 className="text-h3">Theme</h2>
          <p className="mt-s-1 text-caption text-ink-muted">Saved on this device. Bookcloth is Bindgram's own colours.</p>
        </div>
        <ThemePicker />
      </section>

      <section className="card flex flex-col gap-s-3">
        <h2 className="text-h3">Your data</h2>
        <p className="text-ink-muted">Download everything — books, sessions and notes — as a JSON file. Keep a copy somewhere safe.</p>
        <div>
          <Button variant="secondary" onClick={exportData} disabled={exporting}>
            <Download size={18} aria-hidden="true" /> {exporting ? "Preparing…" : "Export my data"}
          </Button>
        </div>
        {health && (
          <p className="text-caption text-ink-muted">
            Cover uploads {health.features?.uploads ? "on" : "off"} · AI help {health.features?.ai ? "on" : "off"}
          </p>
        )}
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-s-3">
        <p className="text-ink-muted">
          Signed in as <span className="text-ink">{user.email}</span>
        </p>
        <Button variant="secondary" onClick={signOut}>
          <LogOut size={18} aria-hidden="true" /> Sign out
        </Button>
      </section>
    </div>
  );
}
