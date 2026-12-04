export function formatServiceScore(
  average?: number | null,
  count?: number | null,
) {
  const total = Number(count || 0);
  if (!total) return "Chưa có đánh giá";
  const value = Number(average);
  const shown = Number.isFinite(value)
    ? value.toFixed(1).replace(".", ",")
    : "—";
  return shown;
}
