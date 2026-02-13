import type { Metadata, Viewport } from "next"
import { Inter, JetBrains_Mono } from "next/font/google"
import { Toaster } from "sonner"

import "./globals.css"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
})

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
})

export const metadata: Metadata = {
  title: "UIRGP - Unified Institutional Resource Governance Platform",
  description:
    "Multi-level approval-based institutional resource allocation system with conflict-free scheduling and real-time availability tracking.",
}

export const viewport: Viewport = {
  themeColor: "#0d4f4a",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="font-sans antialiased">
        {children}
        <Toaster
          theme="dark"
          position="bottom-right"
          toastOptions={{
            style: {
              background: "hsl(220, 13%, 11%)",
              border: "1px solid hsl(220, 12%, 18%)",
              color: "hsl(210, 20%, 95%)",
            },
          }}
        />
      </body>
    </html>
  )
}
