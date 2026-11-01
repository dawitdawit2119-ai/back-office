type Translate = (key: string, options: { defaultValue: string }) => string;

/** "Addis Ababa" / "debre_zeit" / "Djibouti Port" -> location_addis_ababa ... */
export function locationLabel(t: Translate, value?: string | null): string {
  if (!value) return "—";
  const key = `location_${value.toLowerCase().replace(/[\s-]+/g, "_")}`;
  return t(key, { defaultValue: value });
}

export function sizeLabel(t: Translate, value?: string | null): string {
  if (!value) return "—";
  return t(`size_${value}`, { defaultValue: value });
}
