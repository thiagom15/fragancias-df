import { useEffect, useState } from "react";
import { lockScroll, unlockScroll } from "../scrollLock";
import { PerfumeGame } from "./PerfumeGame";
import { SnakeGame } from "./SnakeGame";

export function MiniGameModal({ onClose }) {
  const [currentGame, setCurrentGame] = useState("perfume");

  useEffect(() => {
    lockScroll();
    return () => unlockScroll();
  }, []);

  const toggleGame = () => {
    setCurrentGame((prev) => (prev === "perfume" ? "snake" : "perfume"));
  };

  return currentGame === "perfume" ? (
    <PerfumeGame onClose={onClose} onNextGame={toggleGame} />
  ) : (
    <SnakeGame onClose={onClose} onNextGame={toggleGame} />
  );
}

export default MiniGameModal;
