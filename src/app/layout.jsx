import "./globals.css";
import { VisualEditsMessenger } from "orchids-visual-edits";
import { Toaster } from "sonner";
import { ThemeProvider } from "next-themes";
import Header from "@/components/Header";

export const metadata = {
  title: "MedEmergency | Life-Saving Emergency Care at Your Fingertips",
  description: "24/7 Medical Emergency Response System - One tap to save a life. Track ambulances, connect with hospitals, and get immediate medical assistance.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className="dark">
      <head>
        {/* Google Font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased bg-background text-foreground font-sans">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
          <Header />
          {children}
          <Toaster position="top-right" richColors />
          <VisualEditsMessenger />
        </ThemeProvider>
      </body>
    </html>
  );
}
