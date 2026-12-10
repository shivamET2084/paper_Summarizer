import type { Metadata } from "next";
import type { CSSProperties } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Research Paper Summarizer",
  description:
    "AI-Powered Research Understanding, Drawback Detection, Discovery and Collaboration Platform for REVA University Smart Campus.",
  openGraph: {
    title: "Research Paper Summarizer",
    description:
      "AI-Powered Research Understanding, Drawback Detection, Discovery and Collaboration Platform for REVA University Smart Campus.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Research Paper Summarizer",
    description:
      "AI-Powered Research Understanding, Drawback Detection, Discovery and Collaboration Platform for REVA University Smart Campus.",
  },
};

const fontVariables = {
  "--font-display": '"Plus Jakarta Sans", sans-serif',
  "--font-body": '"Public Sans", sans-serif',
  "--font-mono": '"JetBrains Mono", monospace',
} as CSSProperties;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" style={fontVariables}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@600;700&family=Public+Sans:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        suppressHydrationWarning
        className="min-h-screen bg-slate-50 text-slate-900"
      >
        {children}
      </body>
    </html>
  );
}
