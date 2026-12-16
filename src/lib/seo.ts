import type { Metadata } from "next";

export const siteUrl = "https://daros360tools.ai";
export const siteName = "Daros 360 Tools";
export const socialImage = {
  url: "/branding/daros-360-logo.png",
  width: 1045,
  height: 426,
  alt: "Daros 360 Tools — Every Tool. One Destination.",
};

export function absoluteUrl(path: string) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${siteUrl}${normalizedPath === "/" ? "" : normalizedPath}`;
}

export function createPageMetadata({
  title,
  description,
  path,
  keywords,
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string[];
}): Metadata {
  const url = absoluteUrl(path);
  return {
    title,
    description,
    ...(keywords?.length ? { keywords } : {}),
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName,
      type: "website",
      images: [socialImage],
    },
    twitter: {
      card: "summary",
      title,
      description,
      images: [socialImage.url],
    },
  };
}
