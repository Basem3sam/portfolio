import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Basem Esam — Backend Engineer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const metrics = [
  { value: "100+", label: "endpoints in production" },
  { value: "200+", label: "members served" },
];

const read = (path: string) => readFile(join(process.cwd(), path));

export default async function OpengraphImage() {
  const [regular, bold, mono, portrait] = await Promise.all([
    read("app/fonts/InstrumentSans-Regular.ttf"),
    read("app/fonts/InstrumentSans-Bold.ttf"),
    read("app/fonts/JetBrainsMono-Regular.ttf"),
    read("public/assets/images/og-portrait.png"),
  ]);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        backgroundColor: "#f8f6f0",
        fontFamily: "Instrument Sans",
        color: "#221c10",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: 0,
          right: 0,
          width: 440,
          height: 630,
          display: "flex",
          backgroundColor: "#a04a08",
        }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img
        src={`data:image/png;base64,${portrait.toString("base64")}`}
        width={491}
        height={480}
        style={{ position: "absolute", right: -25, bottom: 0 }}
      />

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: 760,
          padding: "64px 72px",
        }}
      >
        <div style={{ display: "flex", fontFamily: "JetBrains Mono", fontSize: 24 }}>
          basemesam.me
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 104, fontWeight: 700, letterSpacing: -4 }}>
            Basem Esam
          </div>
          <div style={{ display: "flex", fontSize: 44, color: "#a04a08", marginTop: 8 }}>
            Backend Engineer
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "#5c5546", marginTop: 16 }}>
            Node.js · Express · MongoDB
          </div>
        </div>

        <div style={{ display: "flex", gap: 56, borderTop: "2px solid #ddd6c6", paddingTop: 28 }}>
          {metrics.map((metric) => (
            <div key={metric.label} style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: 48, fontWeight: 700 }}>{metric.value}</div>
              <div style={{ display: "flex", fontSize: 22, color: "#5c5546" }}>{metric.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Instrument Sans", data: regular, weight: 400 },
        { name: "Instrument Sans", data: bold, weight: 700 },
        { name: "JetBrains Mono", data: mono, weight: 400 },
      ],
    },
  );
}
