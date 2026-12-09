import { PRECIO_POR_DEFECTO } from "./config";

export function sinStock(perfume) {
  return !(Number(perfume?.stock) > 0);
}

export function stockDisponible(perfume) {
  if (!perfume || perfume.stock === undefined) return Infinity;
  return Math.max(0, Math.floor(Number(perfume.stock) || 0));
}

let precioBase = PRECIO_POR_DEFECTO;

export function actualizarPrecioBase(perfumes) {
  const repeticiones = new Map();
  for (const perfume of perfumes || []) {
    const precio = Number(perfume?.price);
    if (precio > 0) {
      repeticiones.set(precio, (repeticiones.get(precio) || 0) + 1);
    }
  }

  let masRepetido = 0;
  let veces = 0;
  for (const [precio, cantidad] of repeticiones) {
    if (cantidad > veces) {
      masRepetido = precio;
      veces = cantidad;
    }
  }

  if (masRepetido > 0) precioBase = masRepetido;
}

export function precioGlobal() {
  return precioBase;
}

export function precioDe(item) {
  return Number(item?.price) || precioBase;
}

export const collator = new Intl.Collator("es", {
  sensitivity: "base",
  numeric: true,
});

export function claveMarca(marca) {
  return nombreMarca(marca)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function nombreMarca(marca) {
  return (marca || "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function ordenarPerfumes(lista) {
  return [...lista].sort((a, b) => {
    const porStock = Number(sinStock(a)) - Number(sinStock(b));
    if (porStock) return porStock;

    const marcaA = claveMarca(a.brand);
    const marcaB = claveMarca(b.brand);
    if (!marcaA !== !marcaB) return marcaA ? -1 : 1;

    return (
      collator.compare(marcaA, marcaB) ||
      collator.compare(a.name || "", b.name || "")
    );
  });
}
