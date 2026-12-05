export function fmt(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs < 1000) {
    return `${sign}${Math.floor(abs)}`;
  }
  if (abs < 1000000) {
    return `${sign}${(abs / 1000).toFixed(1)}k`;
  }
  return `${sign}${(abs / 1000000).toFixed(1)}m`;
}
