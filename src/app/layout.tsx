import type { Metadata } from "next";
import "./globals.css";
import Navbar from "./components/navbar";
import Footer from "./components/Footer";

export const metadata: Metadata = {
  title: "PizzaHub",
  description: "Discover pizza menus and restaurants on PizzaHub.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-[#fff8ed] text-stone-900">
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}