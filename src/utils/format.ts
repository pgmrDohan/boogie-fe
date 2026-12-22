export const formatCount = (value?: number | null) => {
  const safe =
    typeof value === "number" && Number.isFinite(value)
      ? Math.max(0, Math.floor(value))
      : 0;
  return safe > 999 ? "999+" : String(safe);
};
