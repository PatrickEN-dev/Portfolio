import { readFile } from "node:fs/promises";
import path from "node:path";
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
  const scene = await readFile(path.join(process.cwd(), "public/plates/share.jpg"), "base64");

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", backgroundColor: "#101B30", color: "#EDF3FA" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/jpeg;base64,${scene}`} alt="" width={1200} height={330} />
        <div style={{ display: "flex", flexGrow: 1, justifyContent: "space-between", alignItems: "center", padding: "0 64px", gap: 56 }}>
          <div style={{ display: "flex", flexDirection: "column", flexShrink: 0 }}>
            <div style={{ display: "flex", fontSize: 66, letterSpacing: -2 }}>{profile.shortName}</div>
            <div style={{ display: "flex", marginTop: 8, fontSize: 30, color: "#F2B632" }}>{hero("eyebrow")}</div>
          </div>
          <div style={{ display: "flex", maxWidth: 560, fontSize: 27, lineHeight: 1.4, color: "#B0BED2" }}>{meta("ogDescription")}</div>
        </div>
      </div>
    ),
    size,
  );
}
