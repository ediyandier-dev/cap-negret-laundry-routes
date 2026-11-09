import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Reparto Lavandería" },
      { name: "description", content: "Ruta diaria del repartidor: clientes, carros, sacas y fotos." },
      { property: "og:title", content: "Reparto Lavandería" },
      { property: "og:description", content: "Ruta diaria del repartidor: clientes, carros, sacas y fotos." },
    ],
  }),
  beforeLoad: () => {
    throw redirect({ to: "/ruta" });
  },
});
