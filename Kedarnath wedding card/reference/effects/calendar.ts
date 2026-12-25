/** Tiny iCalendar (.ics) helper: builds the event files and opens the guest's own calendar (see downloadIcs below). */
export type CalEvent = { uid: string; title: string; startISO: string; endISO: string; location?: string; description?: string };

const pad = (n: number) => String(n).padStart(2, "0");
const utc = (iso: string) => {
  const d = new Date(iso);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`;
};
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

export function buildIcs(events: CalEvent[]): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Wedding Invitation//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
  for (const e of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${e.uid}@wedding-invitation`,
      `DTSTAMP:${utc(new Date().toISOString())}`,
      `DTSTART:${utc(e.startISO)}`,
      `DTEND:${utc(e.endISO)}`,
      `SUMMARY:${esc(e.title)}`,
      ...(e.location ? [`LOCATION:${esc(e.location)}`] : []),
      ...(e.description ? [`DESCRIPTION:${esc(e.description)}`] : []),
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${esc(e.title)}`, "END:VALARM",
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

/**
 * "Add to calendar": opens the guest's own calendar, never a file download (people do not open downloaded files).
 *  - iPhone / iPad in Safari: opens calendar/<filename> published next to index.html; Safari shows "Add to Calendar".
 *  - Every other iPhone browser (Chrome, Firefox, Edge, the Google app, Instagram, Facebook, ...) would download that
 *    file, so they get the same address as webcal://, which the iPhone Calendar app opens.
 *  - Android and computers: Google Calendar's own add-event page (the Calendar app on Android).
 * Publish the files at build time: calendar/<function id>.ics for every function and calendar/wedding.ics for the main
 * ceremony, each written with buildIcs([event]). Where those files do not exist (the single-file preview), iPhones also
 * get the Google Calendar page.
 * The name is kept so existing callers keep working.
 */
export function downloadIcs(events: CalEvent[], filename = "wedding.ics") {
  const ua = navigator.userAgent || "";
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const google = () => {
    const a = document.createElement("a");
    a.href = googleCalUrl(events[0]);
    a.target = "_blank";
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };
  if (!ios || !/^https?:$/.test(location.protocol)) return google();
  const file = new URL(`calendar/${filename}`, location.href).href;
  const safari = /Version\/[\d.]+.*Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA\/|FBAN|FBAV|Instagram|Line\/|Snapchat|Twitter/.test(ua);
  fetch(file, { method: "HEAD" })
    .then((r) => {
      if (!r.ok) throw new Error("no calendar file");
      location.href = safari ? file : file.replace(/^https?:/, "webcal:");
    })
    .catch(() => { location.href = googleCalUrl(events[0]); });
}

/** Google Calendar "template" link for one event (opens in the browser, no file needed). */
export function googleCalUrl(e: CalEvent): string {
  const p = new URLSearchParams({ action: "TEMPLATE", text: e.title, dates: `${utc(e.startISO)}/${utc(e.endISO)}`, details: e.description ?? "", location: e.location ?? "" });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}
