import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "VINORYX | Virtual F&I workspace",
  description: "Explore the VINORYX finance and insurance presentation workspace.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "VINORYX", statusBarStyle: "default" },
  icons: { icon: "/vx-mark.svg", apple: "/icons/vinoryx-180.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
