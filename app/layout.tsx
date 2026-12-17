import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { DemoProvider } from "@/components/DemoProvider";
import { Header } from "@/components/Header";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Real estate CRM + AI demo: lead qualification, pipeline, transactions",
  description:
    "Working prototype on sample data: AI lead scoring and routing, a CRM pipeline with interaction timelines and drafted follow-ups, and transaction coordination with document checklists, deadlines and reminders.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-slate-50 text-slate-900">
        <Header />
        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6">
          <DemoProvider>{children}</DemoProvider>
        </main>
        <footer className="border-t border-slate-200 bg-white">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-1 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <span>
              Prototype on SAMPLE data. Harborline Realty is fictional; all names, phones, emails and addresses are synthetic. Emails, SMS and reminders are simulated, nothing is sent.
            </span>
            <span>
              Built by{" "}
              <a href="https://oleg-berdyshev.vercel.app" className="font-medium text-slate-800 underline underline-offset-2">
                Oleg Berdyshev
              </a>
            </span>
          </div>
        </footer>
      </body>
    </html>
  );
}
