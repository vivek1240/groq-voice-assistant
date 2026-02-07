import "@livekit/components-styles";
import "./globals.css";
// Note: globals.css is imported AFTER livekit styles so our overrides take precedence

export const metadata = {
  title: "Pax Voice AI - Evaluation Dashboard",
  description: "Real-time voice AI assistant with call analytics and evaluation metrics",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full font-satoshi antialiased">{children}</body>
    </html>
  );
}
