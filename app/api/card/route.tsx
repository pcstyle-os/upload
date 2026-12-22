import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// Share cards for files and collections, in the style of public/og.png: a big
// pixel word throws aurora light upward, one Bayer-dithered beam per column.

const W = 1200, H = 630, LEFT = 132, BASE = 400;

// Departure Mono at its native 11px: ten rows per glyph, seven bits per row,
// the last two rows below the baseline.
const GLYPHS: Record<string, string> = {
  0: "1c22262a3222221c0000", 1: "083808080808083e0000", 2: "1c2202040810203e0000", 3: "1c22020c0202221c0000", 4: "060a1222223e02020000",
  5: "3e20203c0202221c0000", 6: "1c22203c2222221c0000", 7: "3e020204081010100000", 8: "1c22221c2222221c0000", 9: "1c2222221e02221c0000",
  a: "00001c021e22261a0000", b: "20202c322222322c0000", c: "00001c222020221c0000", d: "02021a262222261a0000", e: "00001c223e20221c0000",
  f: "0e103e101010103c0000", g: "00001a262222261a021c", h: "20202c32222222220000", i: "080038080808083e0000", j: "04001c04040404042418",
  k: "20202224283824220000", l: "380808080808083e0000", m: "0000342a2a2a2a2a0000", n: "00002c32222222220000", o: "00001c222222221c0000",
  p: "00002c322222322c2020", q: "00001a262222261a0202", r: "000036181010103c0000", s: "00001c221c02221c0000", t: "10103e101010120c0000",
  u: "000022222222261a0000", v: "00002222221414080000", w: "00002a2a2a2a2a160000", x: "00002214081422220000", y: "00002222221414080830",
  z: "00003e040810203e0000",
};

const B8 = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,
            3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21];
// letters, then the aurora ramp of components/Aurora.tsx from faint to core
const COLORS = ["#e8e6e3", "#271846", "#563391", "#8f54ea", "#d7559a", "#f6c5dd"];

function beams(word: string) {
  // the largest pixel that fits; a multiple of 4 so each splits into 4x4 dither cells
  const size = Math.min(32, Math.floor((W - 2 * LEFT) / (word.length * 7 - 2) / 4) * 4);
  const cell = size / 4;
  const on = (col: number, row: number) =>
    ((parseInt(GLYPHS[word[Math.floor(col / 7)]]?.substr(row * 2, 2) ?? "0", 16) >> (6 - (col % 7))) & 1) === 1;
  const paths = COLORS.map(() => "");
  const top = BASE - 8 * size, rows = Math.ceil(top / cell);
  // column 0 of every glyph is blank, so start one pixel early to align the ink
  const x0 = LEFT - size;

  for (let col = 0; col < word.length * 7; col++) {
    const first = Array.from({ length: 10 }, (_, row) => row).find(row => on(col, row));
    if (first === undefined) continue;
    for (let row = first; row < 10; row++) if (on(col, row)) paths[0] += `M${x0 + col * size} ${top + row * size}h${size}v${size}h-${size}z`;
    for (let x = col * 4; x < col * 4 + 4; x++) {
      const ray = 0.5 + 0.5 * Math.sin(x * 0.31 + 1.2) * Math.sin(x * 0.113 + 0.4);
      const reach = (78 + 156 * ray) / cell;
      for (let y = -rows; y < first * 4; y++) {
        const value = 4.7 * Math.exp((y - first * 4) / reach) * (0.72 + 0.28 * ray);
        const threshold = (B8[((y & 7) << 3) + (x & 7)] + 0.5) / 64;
        const level = Math.min(5, Math.floor(value) + (value % 1 > threshold ? 1 : 0));
        if (level) paths[level] += `M${x0 + x * cell} ${top + y * cell}h${cell}v${cell}h-${cell}z`;
      }
    }
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" shape-rendering="crispEdges">${paths.map((d, i) => `<path fill="${COLORS[i]}" d="${d}"/>`).join("")}</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const word = (query.get("word") ?? "").toLowerCase().replace(/[^a-z0-9 ]/g, "").trim().slice(0, 9) || "file";
  const font = await readFile(join(process.cwd(), "app/fonts/DepartureMono-Regular.woff"));
  const line = { position: "absolute", left: LEFT, width: W - 2 * LEFT, fontSize: 44, lineHeight: "66px" } as const;

  return new ImageResponse(
    <div style={{ display: "flex", width: W, height: H, background: "#0a0a0b", color: "#e8e6e3", fontFamily: "Departure Mono" }}>
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img src={beams(word)} width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }} />
      <div style={{ ...line, top: 476, display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{(query.get("title") ?? "").slice(0, 80)}</div>
      <div style={{ ...line, top: 542, display: "flex", justifyContent: "space-between", color: "#8a8782" }}>
        <span>{(query.get("meta") ?? "").slice(0, 12)}</span>
        <span>upload.pcstyle.dev</span>
      </div>
    </div>,
    {
      width: W, height: H, fonts: [{ name: "Departure Mono", data: font, weight: 400 }],
      // the URL holds everything on the card, so one render can serve every unfurl
      headers: { "Cache-Control": "public, s-maxage=31536000, immutable" },
    },
  );
}
