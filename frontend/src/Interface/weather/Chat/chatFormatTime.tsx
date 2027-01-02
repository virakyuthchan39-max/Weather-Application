export function formatSenderTime(
  createdAtIso: string,
  offsetSeconds: number,
  viewerOffsetSeconds?: number  
): string {
  if (!createdAtIso) return "";

  // 1. Parse UTC
  const utcMs = new Date(createdAtIso).getTime();
  if (Number.isNaN(utcMs)) return createdAtIso;   // fallback

  // 2. បម្លែងទៅ sender's local
  const offsetMs = (offsetSeconds || 0) * 1000;
  const senderLocalMs = utcMs + offsetMs;
  const senderLocal = new Date(senderLocalMs);
  const now = new Date();
  const viewerOffsetMs = (viewerOffsetSeconds ?? -now.getTimezoneOffset() * 60) * 1000;
  const nowSenderLocal = new Date(now.getTime() + viewerOffsetMs);

  // 4. ធៀបថ្ងៃ (year/month/day) — ប្រើ sender's local dates
  const ymd = (d: Date) => `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}`;
  const todayYmd = ymd(nowSenderLocal);
  const yesterdayYmd = ymd(new Date(nowSenderLocal.getTime() - 86_400_000));
  const msgYmd = ymd(senderLocal);

  // 5. Format time (HH:MM AM/PM) — ប្រើ UTC getters ព្រោះយើងបាន shift រួច
  const timeStr = senderLocal.toLocaleTimeString("en-US", {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  // 6. Format date (d Mon yyyy)
  const dateStr = senderLocal.toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  // 7. សម្រេច
  if (msgYmd === todayYmd) return timeStr;            // "2:00 PM"
  if (msgYmd === yesterdayYmd) return "Yesterday";    // "Yesterday"
  return dateStr;                                      // "1 Dec 2026"
}

export function formatLastSeen(lastSeenIso: string): string {
  if (!lastSeenIso) return "";

  // ✅ បង្ខំឱ្យមាន Timezone ច្បាស់លាស់ (បើគ្មាន → បន្ថែម Z)
  let iso = lastSeenIso.trim();
  if (!/[zZ]|[+-]\d{2}:?\d{2}$/.test(iso)) {
    iso = iso + "Z";   // ✅ សន្មតថា UTC បើគ្មាន Timezone
  }

  const lastSeen = new Date(iso);
  if (Number.isNaN(lastSeen.getTime())) return "";

  const now = new Date();
  const diffMs = now.getTime() - lastSeen.getTime();
  if (diffMs < 0) return "Just now";   // clock skew

  const diffMin  = Math.floor(diffMs / 60_000);
  const diffHour = Math.floor(diffMs / 3_600_000);

  if (diffMin < 1)  return "Just now";
  if (diffMin < 60) return `${diffMin} minute${diffMin === 1 ? "" : "s"} ago`;
  if (diffHour < 24) return `${diffHour} hour${diffHour === 1 ? "" : "s"} ago`;

  // ធៀបថ្ងៃ (Local)
  const ymd = (d: Date) =>
    `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

  const nowDate = new Date();
  const yesterday = new Date(nowDate);
  yesterday.setDate(nowDate.getDate() - 1);

  const lastSeenLocal = new Date(lastSeen);   // auto Local
  if (ymd(lastSeenLocal) === ymd(yesterday)) return "Yesterday";

  return "Long time ago";
}
