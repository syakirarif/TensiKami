import type { Metadata } from "next";
import { GuideSection } from "@/components/panduan/guide-section";
import { CATEGORY_FILLS } from "@/components/readings/category-fills";
import { BP_CATEGORY_LABELS } from "@/lib/bp";
import {
  CATEGORY_ROWS,
  formatRange,
  GUIDE_PARTS,
  type GuideBlock,
  PANDUAN_CLOSING,
} from "@/lib/panduan-content";

export const metadata: Metadata = { title: "Panduan · TensiKami" };

// Three short columns fit 296px of card width at 360px, so the table needs no scroll container.
function CategoryTable() {
  return (
    <table className="w-full border-collapse text-left">
      <caption className="mb-2 text-left font-semibold">
        Kategori tekanan darah (mmHg)
      </caption>
      <thead>
        <tr className="border-b border-divider">
          <th scope="col" className="py-2 pr-3 font-semibold">
            Kategori
          </th>
          <th scope="col" className="py-2 pr-3 font-semibold">
            SYS
          </th>
          <th scope="col" className="py-2 font-semibold">
            DIA
          </th>
        </tr>
      </thead>
      <tbody>
        {CATEGORY_ROWS.map(({ category, systolic, diastolic }) => (
          <tr key={category} className="border-b border-divider">
            <th scope="row" className="py-2 pr-3 font-semibold">
              {/* The chip's fill as a swatch ties the row to the chip; a full pill wraps badly at 360px. */}
              <span className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className={`mt-1.5 size-3.5 shrink-0 rounded-sm ${CATEGORY_FILLS[category]}`}
                />
                {BP_CATEGORY_LABELS[category]}
              </span>
            </th>
            <td className="py-2 pr-3 whitespace-nowrap">
              {formatRange(systolic)}
            </td>
            <td className="py-2 whitespace-nowrap">{formatRange(diastolic)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Block({ block }: { block: GuideBlock }) {
  if (typeof block === "string") return <p>{block}</p>;
  if ("table" in block) return <CategoryTable />;
  return (
    <ul className="flex list-disc flex-col gap-2 pl-5">
      {block.list.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

// PRD §6 Panduan: static content, no data fetch, no active profile.
export default function PanduanPage() {
  return (
    <>
      <h1 className="text-h1 font-bold">Panduan</h1>
      <nav aria-labelledby="daftar-isi" className="card flex flex-col gap-2">
        <h2 id="daftar-isi" className="text-title font-bold">
          Daftar isi
        </h2>
        {GUIDE_PARTS.map((part) => (
          <div key={part.id}>
            <a
              href={`#${part.id}`}
              className="flex min-h-12 items-center font-semibold text-primary underline underline-offset-4 hover:decoration-2 active:decoration-2"
            >
              {part.title}
            </a>
            <ul className="pl-4">
              {part.topics.map((topic) => (
                <li key={topic.id}>
                  <a
                    href={`#${topic.id}`}
                    className="flex min-h-12 items-center text-primary underline underline-offset-4 hover:decoration-2 active:decoration-2"
                  >
                    {topic.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      {GUIDE_PARTS.map((part) => (
        <section
          key={part.id}
          id={part.id}
          aria-labelledby={`${part.id}-judul`}
          className="flex flex-col gap-3"
        >
          <h2 id={`${part.id}-judul`} className="text-h2 font-bold">
            {part.title}
          </h2>
          {part.topics.map((topic) => (
            <GuideSection
              key={topic.id}
              id={topic.id}
              title={topic.title}
              sources={"sources" in topic ? topic.sources : undefined}
            >
              {topic.body.map((block, i) => (
                // Static content: the order never changes, so the index is a stable key.
                <Block key={i} block={block} />
              ))}
            </GuideSection>
          ))}
        </section>
      ))}
      <p className="font-semibold">{PANDUAN_CLOSING}</p>
    </>
  );
}
