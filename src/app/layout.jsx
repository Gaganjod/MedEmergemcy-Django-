import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "next-themes";
import AuthSessionSync from "@/components/AuthSessionSync";

export const metadata = {
  title: {
    default: "MedEmergency | Clinical Emergency Response & Care Coordination",
    template: "%s | MedEmergency",
  },
  description:
    "24/7 clinical emergency dispatch, hospital bed coordination, specialist appointments, blood bank lookup, and encrypted patient records.",
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&family=Newsreader:ital,opsz,wght@0,6..72,500;0,6..72,600;1,6..72,500&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased bg-background text-foreground font-sans">
        <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
          <AuthSessionSync />
          {children}
          <Toaster position="bottom-right" richColors closeButton duration={3200} visibleToasts={3} />
        </ThemeProvider>
      </body>
    </html>
  );
}
