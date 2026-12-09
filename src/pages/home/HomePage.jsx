import { useEffect, useState } from "react";
import home from "../../assets/home.avif";
import CatalogueButton from "../../components/CatalogueButton";
import FlechaSlideHome from "../../components/FlechaSlideHome";
import { FeaturedSection } from "../../components/FeaturedPerfumes";
import { InstagramFeed } from "../../components/InstagramFeed";

export default function HomePage() {
  const [Particles, setParticles] = useState(null);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setIsMobile(window.innerWidth < 768);

    let cancelado = false;

    Promise.all([import("@tsparticles/react"), import("@tsparticles/slim")])
      .then(async ([react, slim]) => {
        await react.initParticlesEngine(async (engine) => {
          await slim.loadSlim(engine);
        });
        if (!cancelado) setParticles(() => react.default);
      })
      .catch((error) => console.error("Error cargando partículas:", error));

    return () => {
      cancelado = true;
    };
  }, []);

  const particlesOptions = {
    background: { color: { value: "transparent" } },
    fpsLimit: isMobile ? 30 : 60,
    fullScreen: { enable: false },
    particles: {
      color: { value: "#f59e0b" },
      move: {
        enable: true,
        speed: 0.4,
        direction: "top-right",
        outModes: { default: "out" },
      },
      number: {
        density: { enable: true, area: 800 },
        value: isMobile ? 25 : 60,
      },
      opacity: { value: 0.18 },
      shape: { type: "circle" },
      size: { value: { min: 1, max: 2 } },
    },
    detectRetina: true,
  };

  return (
    <div className="bg-black w-full overflow-x-hidden relative min-h-screen">
      <section className="relative h-screen w-full flex items-center px-6 sm:px-10 lg:px-20 overflow-hidden">
        <div className="absolute inset-0">
          <img
            src={home}
            fetchPriority="high"
            decoding="async"
            className="w-full h-full object-cover z-0 select-none pointer-events-none"
            alt="DF Fragancias Home"
          />
          <div className="absolute inset-0 bg-linear-to-b from-black/70 via-black/50 to-black" />

          {Particles && (
            <Particles
              id="tsparticles"
              options={particlesOptions}
              className="absolute inset-0 z-10"
            />
          )}
        </div>

        <FlechaSlideHome />

        <div className="relative z-20 max-w-xl w-full mx-auto sm:mx-0 text-center sm:text-left">
          <p className="tracking-[0.25em] sm:tracking-[0.3em] text-xs sm:text-sm mb-3 sm:mb-4 text-amber-500 font-medium">
            COLECCIÓN EXCLUSIVA {new Date().getFullYear()}
          </p>

          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-white leading-tight mb-4">
            El arte de la{" "}
            <span className="italic text-amber-500">fragancia</span>
          </h1>

          <p className="tracking-[0.2em] sm:tracking-[0.3em] text-neutral-300 text-xs sm:text-sm mb-8 uppercase">
            EXTRACTOS ÁRABES Y DE DISEÑADOR
          </p>

          <div className="flex justify-center sm:justify-start">
            <CatalogueButton />
          </div>
        </div>
      </section>

      <FeaturedSection />

      <InstagramFeed />
    </div>
  );
}
