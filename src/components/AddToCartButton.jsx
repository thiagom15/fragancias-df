import { useEffect, useRef, useState } from "react";
import { FaCartPlus, FaCheck } from "react-icons/fa";
import { useCart } from "../context/CartContext";
import { sinStock } from "../stock";

const SIZES = {
  sm: "w-9 h-9 text-xs",
  md: "w-10 h-10 sm:w-11 sm:h-11 text-sm sm:text-base",
  lg: "w-12 h-12 text-lg",
};

export function AddToCartButton({ perfume, size = "md", className = "" }) {
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  if (sinStock(perfume)) return null;

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const agregado = addToCart(perfume, { openCart: false });
    if (!agregado) return;

    setAdded(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setAdded(false), 1300);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={
        added
          ? `${perfume.name} añadido al carrito`
          : `Añadir ${perfume.name} al carrito`
      }
      title="Añadir al carrito"
      className={`absolute z-20 flex items-center justify-center rounded-full text-black shadow-lg shadow-black/50 ring-1 ring-black/20 cursor-pointer transition-all duration-300 active:scale-90 ${
        added
          ? "bg-white scale-110"
          : "bg-amber-500 hover:bg-amber-400 hover:scale-110"
      } ${SIZES[size]} ${className}`}
    >
      {added ? <FaCheck /> : <FaCartPlus />}
    </button>
  );
}

export default AddToCartButton;
