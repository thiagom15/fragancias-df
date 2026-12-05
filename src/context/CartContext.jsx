import { createContext, useContext, useState, useEffect, useMemo } from "react";
import { supabase } from "../supabaseClient";
import { useToast } from "./ToastContext";
import { sinStock, stockDisponible } from "../stock";

const CartContext = createContext();

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem("df_cart");
      if (!savedCart) return [];

      const parsed = JSON.parse(savedCart);
      if (!Array.isArray(parsed)) return [];

      return parsed
        .filter((item) => item && item.id)
        .map((item) => ({
          ...item,
          quantity: Math.max(1, Number(item.quantity) || 1),
          price: Number(item.price) || 18000,
        }));
    } catch {
      return [];
    }
  });

  const [isCartOpen, setIsCartOpen] = useState(false);
  const { showToast } = useToast();

  useEffect(() => {
    const syncCartPrices = async () => {
      if (cartItems.length === 0) return;

      try {
        const itemIds = cartItems.map((item) => item.id);

        const { data: updatedProducts, error } = await supabase
          .from("perfumes")
          .select("id, price, stock")
          .in("id", itemIds);

        if (error) throw error;
        if (!updatedProducts) return;

        const ajustar = (item) => {
          const currentProduct = updatedProducts.find((p) => p.id === item.id);
          if (!currentProduct) return item;

          const maximo = stockDisponible(currentProduct);
          const quantity =
            maximo > 0 ? Math.min(item.quantity, maximo) : item.quantity;

          if (
            currentProduct.price === item.price &&
            currentProduct.stock === item.stock &&
            quantity === item.quantity
          ) {
            return item;
          }

          return {
            ...item,
            price: currentProduct.price,
            stock: currentProduct.stock,
            quantity,
          };
        };

        const recortados = cartItems.filter(
          (item) => ajustar(item).quantity !== item.quantity,
        );

        if (recortados.length > 0) {
          showToast({
            type: "info",
            title: "Carrito actualizado",
            message:
              recortados.length === 1
                ? recortados[0].name
                : `${recortados.length} productos`,
            detail: "Ajustamos la cantidad al stock disponible.",
            groupKey: "cart-sync",
          });
        }

        setCartItems((prev) => prev.map(ajustar));
      } catch (err) {
        console.error("Error sincronizando precios del carrito:", err);
      }
    };

    syncCartPrices();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("df_cart", JSON.stringify(cartItems));
    } catch (error) {
      console.error("Error guardando carrito:", error);
    }
  }, [cartItems]);

  const addToCart = (perfume, { openCart = true } = {}) => {
    if (sinStock(perfume)) {
      showToast({
        type: "error",
        title: "Sin stock",
        message: perfume.name,
        detail: "Este perfume no está disponible por ahora.",
        groupKey: `cart-error-${perfume.id}`,
      });
      return false;
    }

    const enCarrito =
      cartItems.find((item) => item.id === perfume.id)?.quantity || 0;
    const maximo = stockDisponible(perfume);

    if (enCarrito >= maximo) {
      showToast({
        type: "info",
        title: "Máximo disponible",
        message: perfume.name,
        detail: `Ya tenés ${enCarrito} en tu carrito: es todo el stock disponible.`,
        groupKey: `cart-max-${perfume.id}`,
        action: openCart
          ? undefined
          : { label: "Ver carrito", onClick: () => setIsCartOpen(true) },
      });
      if (openCart) setIsCartOpen(true);
      return false;
    }

    setCartItems((prev) => {
      const exists = prev.find((item) => item.id === perfume.id);
      if (exists) {
        return prev.map((item) =>
          item.id === perfume.id
            ? {
                ...item,
                stock: perfume.stock,
                quantity: Math.min(item.quantity + 1, maximo),
              }
            : item,
        );
      }
      return [...prev, { ...perfume, quantity: 1 }];
    });

    if (openCart) {
      setIsCartOpen(true);
    } else {
      showToast({
        type: "success",
        title: "Añadido al carrito",
        message: perfume.name,
        detail: `En tu carrito: ${enCarrito + 1}`,
        image: perfume.image_url,
        groupKey: `cart-add-${perfume.id}`,
        action: { label: "Ver carrito", onClick: () => setIsCartOpen(true) },
      });
    }

    return true;
  };

  const removeItem = (id) => {
    setCartItems((prev) => prev.filter((item) => item.id !== id));
  };

  const updateQuantity = (id, newQuantity) => {
    if (newQuantity <= 0) return removeItem(id);

    const actual = cartItems.find((item) => item.id === id);
    if (actual && newQuantity > actual.quantity) {
      const maximo = stockDisponible(actual);
      if (newQuantity > maximo) {
        showToast({
          type: "info",
          title: "Máximo disponible",
          message: actual.name,
          detail:
            maximo > 0
              ? `Solo hay ${maximo} en stock.`
              : "Este perfume se quedó sin stock.",
          groupKey: `cart-max-${id}`,
        });
        return;
      }
    }

    setCartItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, quantity: newQuantity } : item,
      ),
    );
  };

  const clearCart = () => setCartItems([]);

  const totalCount = useMemo(
    () =>
      cartItems.reduce((acc, item) => acc + (Number(item.quantity) || 0), 0),
    [cartItems],
  );

  const totalPrice = useMemo(
    () =>
      cartItems.reduce(
        (total, item) =>
          total + (Number(item.price) || 18000) * (Number(item.quantity) || 0),
        0,
      ),
    [cartItems],
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        totalCount,
        totalPrice,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
