export function sinStock(perfume) {
  return !(Number(perfume?.stock) > 0);
}

export function stockDisponible(perfume) {
  if (!perfume || perfume.stock === undefined) return Infinity;
  return Math.max(0, Math.floor(Number(perfume.stock) || 0));
}

export const collator = new Intl.Collator("es", {
  sensitivity: "base",
  numeric: true,
});

export function ordenarPerfumes(lista) {
  return [...lista].sort((a, b) => {
    const porStock = Number(sinStock(a)) - Number(sinStock(b));
    if (porStock) return porStock;

    if (!a.brand !== !b.brand) return a.brand ? -1 : 1;

    return (
      collator.compare(a.brand || "", b.brand || "") ||
      collator.compare(a.name || "", b.name || "")
    );
  });
}