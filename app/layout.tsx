import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
    title: "Vote Trading - Social Trading Platform",
    description: "Crowdsourced trading decisions with community voting",
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en">
            <body className="min-h-screen bg-gray-50">{children}</body>
        </html>
    );
}
