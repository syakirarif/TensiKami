import {
  Circle,
  Document,
  Font,
  Line,
  Page,
  Polyline,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import { type ChartBox, chartGeometry } from "@/lib/chart-geometry";
import type { Report } from "@/lib/report";

// PRD §13 US7. Black and white only, so it prints on any office printer: series are told apart
// by line pattern and marker shape, categories are written out (never a color).

const FAMILY = "PlusJakartaSans";
const INK = "#111111";
const MUTED = "#444444";
const RULE = "#bbbbbb";

// Called once per realm with the folder that serves public/fonts (an origin URL in the browser).
export function registerFonts(base: string) {
  Font.register({
    family: FAMILY,
    fonts: [
      { src: `${base}/PlusJakartaSans-Regular.ttf`, fontWeight: 400 },
      { src: `${base}/PlusJakartaSans-SemiBold.ttf`, fontWeight: 600 },
      { src: `${base}/PlusJakartaSans-Bold.ttf`, fontWeight: 700 },
    ],
  });
  // Indonesian words are not hyphenated by react-pdf's English rules.
  Font.registerHyphenationCallback((word) => [word]);
}

const s = StyleSheet.create({
  page: {
    fontFamily: FAMILY,
    fontSize: 10,
    color: INK,
    paddingTop: 36,
    paddingHorizontal: 34,
    paddingBottom: 56,
  },
  title: { fontSize: 18, fontWeight: 700 },
  meta: { color: MUTED, marginTop: 2 },
  section: { marginTop: 16 },
  heading: {
    fontSize: 12,
    fontWeight: 700,
    marginBottom: 6,
    paddingBottom: 3,
    borderBottomWidth: 1,
    borderBottomColor: INK,
  },
  pair: { flexDirection: "row", paddingVertical: 2 },
  pairLabel: { width: 190, color: MUTED },
  pairValue: { flex: 1, fontWeight: 600 },
  status: { fontWeight: 700, marginTop: 4 },
  note: { color: MUTED, fontSize: 9, marginTop: 4 },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 34,
    right: 34,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: MUTED,
    borderTopWidth: 0.5,
    borderTopColor: RULE,
    paddingTop: 6,
  },
  row: {
    flexDirection: "row",
    fontSize: 9,
    borderBottomWidth: 0.5,
    borderBottomColor: RULE,
    paddingVertical: 3,
  },
  headRow: {
    flexDirection: "row",
    fontSize: 9,
    borderBottomWidth: 1,
    borderBottomColor: INK,
    paddingBottom: 3,
    fontWeight: 700,
  },
  cell: { paddingRight: 4 },
  // react-pdf has no tabular figures (R17), so numbers line up on the right edge instead.
  num: { paddingRight: 6, textAlign: "right" },
  axis: { position: "absolute", fontSize: 8, color: MUTED },
});

const COLUMNS = [
  { key: "date", label: "Tanggal", width: 58 },
  { key: "time", label: "Jam", width: 32 },
  { key: "period", label: "Periode", width: 42 },
  { key: "arm", label: "Lengan", width: 36 },
  { key: "systolic", label: "SYS", width: 30, num: true },
  { key: "diastolic", label: "DIA", width: 30, num: true },
  { key: "pulse", label: "PULSE", width: 38, num: true },
  { key: "category", label: "Kategori", width: 94 },
  { key: "medication", label: "Obat", width: 70 },
  { key: "note", label: "Catatan" },
] as const;

function Pairs({ rows }: { rows: { label: string; value: string }[] }) {
  return rows.map((row) => (
    <View key={row.label} style={s.pair} wrap={false}>
      <Text style={s.pairLabel}>{row.label}</Text>
      <Text style={s.pairValue}>{row.value}</Text>
    </View>
  ));
}

function Footer() {
  return (
    <View style={s.footer} fixed>
      <Text style={{ flex: 1, paddingRight: 12 }}>
        Dicatat mandiri oleh pasien menggunakan TensiKami. Bukan hasil
        pemeriksaan klinik.
      </Text>
      <Text
        render={({ pageNumber, totalPages }) =>
          `Halaman ${pageNumber} dari ${totalPages}`
        }
      />
    </View>
  );
}

const CHART: ChartBox = {
  width: 527,
  height: 190,
  top: 8,
  right: 8,
  bottom: 18,
  left: 28,
};

function Chart({ chart }: { chart: Report["chart"] }) {
  const g = chartGeometry(chart.points, chart.domain, CHART);
  const day = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    timeZone: chart.timeZone,
  });
  const line = (points: { x: number; y: number }[]) =>
    points.map((p) => `${p.x},${p.y}`).join(" ");
  const plotRight = CHART.width - CHART.right;
  const plotBottom = CHART.height - CHART.bottom;

  return (
    <View wrap={false}>
      {/* Legend: the line pattern and marker carry identity, the words name it. */}
      <View style={{ flexDirection: "row", gap: 14, marginBottom: 4 }}>
        {[
          { label: "SYS", dash: undefined, fill: INK },
          { label: "DIA", dash: "4 3", fill: "#ffffff" },
          { label: "Batas tensi rumah (135/85)", dash: "1 2", fill: null },
        ].map((item) => (
          <View
            key={item.label}
            style={{ flexDirection: "row", alignItems: "center", gap: 4 }}
          >
            <Svg width={22} height={8}>
              <Line
                x1={1}
                y1={4}
                x2={21}
                y2={4}
                stroke={item.fill ? INK : MUTED}
                strokeWidth={item.fill ? 1.5 : 1}
                strokeDasharray={item.dash}
              />
              {item.fill && (
                <Circle
                  cx={11}
                  cy={4}
                  r={2.5}
                  fill={item.fill}
                  stroke={INK}
                  strokeWidth={1}
                />
              )}
            </Svg>
            <Text style={{ fontSize: 9 }}>{item.label}</Text>
          </View>
        ))}
      </View>
      <View
        style={{
          position: "relative",
          width: CHART.width,
          height: CHART.height,
        }}
      >
        <Svg width={CHART.width} height={CHART.height}>
          {g.yTicks.map((tick) => (
            <Line
              key={`grid-${tick.value}`}
              x1={CHART.left}
              y1={tick.y}
              x2={plotRight}
              y2={tick.y}
              stroke={RULE}
              strokeWidth={0.5}
            />
          ))}
          {g.refLines.map((ref) => (
            <Line
              key={`ref-${ref.value}`}
              x1={CHART.left}
              y1={ref.y}
              x2={plotRight}
              y2={ref.y}
              stroke={MUTED}
              strokeWidth={1}
              strokeDasharray="1 2"
            />
          ))}
          <Line
            x1={CHART.left}
            y1={plotBottom}
            x2={plotRight}
            y2={plotBottom}
            stroke={INK}
            strokeWidth={0.75}
          />
          {g.systolic.length > 1 && (
            <Polyline
              points={line(g.systolic)}
              fill="none"
              stroke={INK}
              strokeWidth={1.5}
            />
          )}
          {g.diastolic.length > 1 && (
            <Polyline
              points={line(g.diastolic)}
              fill="none"
              stroke={INK}
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
          )}
          {g.systolic.map((p, i) => (
            <Circle key={`s${i}`} cx={p.x} cy={p.y} r={2.5} fill={INK} />
          ))}
          {g.diastolic.map((p, i) => (
            <Circle
              key={`d${i}`}
              cx={p.x}
              cy={p.y}
              r={2.5}
              fill="#ffffff"
              stroke={INK}
              strokeWidth={1}
            />
          ))}
        </Svg>
        {/* Axis labels are page text, so they use the report font and print sharp. */}
        {g.yTicks.map((tick) => (
          <Text
            key={`y-${tick.value}`}
            style={[
              s.axis,
              {
                left: 0,
                width: CHART.left - 4,
                top: tick.y - 5,
                textAlign: "right",
              },
            ]}
          >
            {tick.value}
          </Text>
        ))}
        {g.xTicks.map((tick) => (
          <Text
            key={`x-${tick.t}`}
            style={[
              s.axis,
              {
                left: tick.x - 30,
                width: 60,
                top: plotBottom + 4,
                textAlign: "center",
              },
            ]}
          >
            {day.format(tick.t)}
          </Text>
        ))}
      </View>
      <Text style={s.note}>
        Tiap titik adalah satu sesi (pengukuran berjarak paling lama 10 menit).
      </Text>
    </View>
  );
}

export function ReportDocument({ report }: { report: Report }) {
  const { homeBp } = report;
  return (
    <Document title={report.fileName} language="id" author="TensiKami">
      <Page size="A4" style={s.page}>
        <Text style={s.title}>Riwayat Tensi</Text>
        <Text style={s.meta}>Rentang: {report.range}</Text>
        <Text style={s.meta}>Dicetak: {report.printedAt}</Text>

        <View style={s.section}>
          <Text style={s.heading}>Data Pasien</Text>
          <Pairs rows={report.patient} />
        </View>

        <View style={s.section} wrap={false}>
          <Text style={s.heading}>Rerata Tensi Rumah (HBPM)</Text>
          <Pairs rows={homeBp.rows} />
          {homeBp.counted && <Text style={s.meta}>{homeBp.counted}</Text>}
          <Text style={s.status}>{homeBp.status}</Text>
          <Text style={s.note}>{homeBp.method}</Text>
        </View>

        <View style={s.section} wrap={false}>
          <Text style={s.heading}>Ringkasan</Text>
          <Pairs rows={report.summary} />
        </View>

        <View style={s.section}>
          <Text style={s.heading}>Grafik SYS dan DIA</Text>
          <Chart chart={report.chart} />
        </View>
        <Footer />
      </Page>

      <Page size="A4" style={s.page}>
        {/* fixed: the title and column header repeat at the top of every table page. */}
        <View fixed>
          <Text style={[s.heading, { borderBottomWidth: 0 }]}>
            Daftar pengukuran
          </Text>
          <View style={s.headRow}>
            {COLUMNS.map((col) => (
              <Text
                key={col.key}
                style={[
                  "num" in col ? s.num : s.cell,
                  "width" in col ? { width: col.width } : { flex: 1 },
                ]}
              >
                {col.label}
              </Text>
            ))}
          </View>
        </View>
        {report.rows.map((row, i) => (
          <View key={i} style={s.row} wrap={false}>
            {COLUMNS.map((col) => (
              <Text
                key={col.key}
                style={[
                  "num" in col ? s.num : s.cell,
                  "width" in col ? { width: col.width } : { flex: 1 },
                ]}
              >
                {row[col.key]}
              </Text>
            ))}
          </View>
        ))}
        <Text style={s.note}>
          Kategori: klasifikasi TD klinik, PNPK Hipertensi Dewasa 2026 (Tabel 2,
          ESC 2024).
        </Text>
        <Footer />
      </Page>
    </Document>
  );
}

// pdf() is typed for the <Document> element itself, and ReportDocument uses no hooks, so it is
// called as a plain function here instead of through createElement.
export const reportDocument = (report: Report) => ReportDocument({ report });
