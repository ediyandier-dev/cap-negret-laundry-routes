import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Cap Negret Reparto" },
      { name: "description", content: "Ruta diaria del repartidor: clientes, carros, sacas y fotos." },
      { property: "og:title", content: "Cap Negret Reparto" },
      { property: "og:description", content: "Ruta diaria del repartidor: clientes, carros, sacas y fotos." },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/entrada" });
  },
});
