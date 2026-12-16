// Which kind of business a client is, so the Annual year never puts aesthetics posts on a dentist, an academy or a recruitment agency.
export type Sector = "aesthetics" | "dental" | "academy" | "recruitment" | "social";

export function annualSector(name: string): Sector {
  if (/castle/i.test(name)) return "dental";
  if (/academy/i.test(name)) return "academy";
  if (/tailored|\btrp\b|recruit/i.test(name)) return "recruitment";
  if (/very\s*vanessa|vvmg|social\s*media\s*sis|^sms$/i.test(name)) return "social";
  return "aesthetics";
}
