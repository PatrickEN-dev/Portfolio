import { ImageResponse } from "next/og";
import { getTranslations } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { profile } from "@/lib/data";

export const alt = "Patrick Almeida";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

/** Preview card shown when the site is shared on LinkedIn, Slack, email, etc. */
export default async function OpengraphImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const hero = await getTranslations({ locale, namespace: "hero" });
  const meta = await getTranslations({ locale, namespace: "metadata" });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          backgroundColor: "#E6E0D5",
          color: "#1A1611",
        }}
      >
        <div style={{ display: "flex", fontSize: 34, color: "#7D542E" }}>{hero("eyebrow")}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 104, letterSpacing: -3 }}>{profile.shortName}</div>
          <div style={{ display: "flex", marginTop: 24, fontSize: 36, lineHeight: 1.35, color: "#4E443A" }}>
            {meta("ogDescription")}
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "#4E443A" }}>{hero("techList")}</div>
      </div>
    ),
    size,
  );
}
