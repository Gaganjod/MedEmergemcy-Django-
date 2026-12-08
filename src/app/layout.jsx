import "./globals.css";
import { VisualEditsMessenger } from "orchids-visual-edits";
import { Toaster } from "@/components/ui/sonner";
import { ThemeProvider } from "next-themes";

export const metadata = {
  title: "MedEmergency | Life-Saving Emergency Care at Your Fingertips",
  description: "24/7 Medical Emergency Response System - One tap to save a life. Track ambulances, connect with hospitals, and get immediate medical assistance.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Google Font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased bg-background text-foreground font-sans">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          {children}
          <Toaster position="bottom-right" richColors closeButton duration={3000} visibleToasts={3} />
          <VisualEditsMessenger />
        </ThemeProvider>
      </body>
    </html>
  );
}
