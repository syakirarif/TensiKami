import type { MetadataRoute } from "next";

// PRD §13 US9. Colors from DESIGN.md bagian 4 (primary, bg, light theme). Icons are placeholders
// until the owner approves a logo (public/icons/README.md).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TensiKami",
    short_name: "TensiKami",
    description:
      "Catat tensi darah keluarga, lihat grafik, dan ekspor PDF untuk dokter.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    lang: "id",
    theme_color: "#0B5D59",
    background_color: "#F6F3EE",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
