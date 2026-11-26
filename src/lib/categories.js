export const PALETTE = [
  { key: "clay", hex: "#C86B4E", soft: "#F8E9E2" },
  { key: "forest", hex: "#2F6B54", soft: "#E3EFE9" },
  { key: "ochre", hex: "#BE8A2E", soft: "#F8EEDB" },
  { key: "slate", hex: "#4A6B82", soft: "#E6EDF2" },
  { key: "plum", hex: "#7A4E6B", soft: "#F2E7EE" },
  { key: "moss", hex: "#6E7C4A", soft: "#EDEFE1" },
];

export function paletteOf(key) {
  return PALETTE.find((p) => p.key === key) || PALETTE[0];
}

export const DEFAULT_CATEGORIES = [
  { name: "To Pay", color: "clay", kind: "pay" },
  { name: "To Keep/Save", color: "forest", kind: "save" },
  { name: "Bills", color: "slate", kind: "pay" },
  { name: "Other", color: "ochre", kind: "pay" },
];

export const CATEGORY_KINDS = [
  { value: "pay", label: "To pay" },
  { value: "save", label: "To keep" },
];

export function isSaveCategory(categories, name) {
  return categories?.find((cat) => cat.name === name)?.kind === "save";
}

export function nextColor(index) {
  return PALETTE[index % PALETTE.length].key;
}