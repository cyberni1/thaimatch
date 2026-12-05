export function isAdult(y: number, m: number, d: number, now = new Date()): boolean {
  const limit = new Date(now.getFullYear() - 18, now.getMonth(), now.getDate());
  return new Date(y, m - 1, d) <= limit;
}

export const daysIn = (y: number, m: number): number => new Date(y, m, 0).getDate();

// "today" / "yesterday" / "3d" style short time for lists
export function shortTime(iso: string, lang: 'th' | 'en', now = new Date()): string {
  const d = new Date(iso);
  const day = 86400000;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (d.getTime() >= start) return d.toLocaleTimeString(lang === 'th' ? 'th-TH' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
  if (d.getTime() >= start - day) return lang === 'th' ? 'เมื่อวาน' : 'yesterday';
  return d.toLocaleDateString(lang === 'th' ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short' });
}

export function ageFrom(birthdate: string, now = new Date()): number {
  const b = new Date(birthdate);
  let a = now.getFullYear() - b.getFullYear();
  if (now.getMonth() < b.getMonth() || (now.getMonth() === b.getMonth() && now.getDate() < b.getDate())) a--;
  return a;
}
