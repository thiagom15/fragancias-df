import { useEffect, useState } from "react";

export function useProgressiveList(
  items,
  { initial = 16, step = 12, root = null, rootMargin = "600px 0px" } = {},
) {
  const [count, setCount] = useState(initial);
  const [prevItems, setPrevItems] = useState(items);
  const [sentinel, setSentinel] = useState(null);

  if (items !== prevItems) {
    setPrevItems(items);
    setCount(initial);
  }

  const hasMore = count < items.length;

  useEffect(() => {
    if (!sentinel || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) setCount((c) => c + step);
      },
      { root, rootMargin },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [sentinel, hasMore, count, root, rootMargin, step]);

  return {
    visibleItems: items.slice(0, count),
    hasMore,
    sentinelRef: setSentinel,
  };
}