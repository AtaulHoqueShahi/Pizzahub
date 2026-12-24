import type { Metadata } from "next";
import "./globals.css";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";

export const metadata: Metadata = {
  title: "PizzaHub | Local Pizza Menu",
  description:
    "Explore pizza menus from local restaurants with PizzaHub.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#faf7f2] text-stone-900 antialiased">
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}