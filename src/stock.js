export function sinStock(perfume) {
  return !(Number(perfume?.stock) > 0);
}

export function stockDisponible(perfume) {
  if (!perfume || perfume.stock === undefined) return Infinity;
  return Math.max(0, Math.floor(Number(perfume.stock) || 0));
}