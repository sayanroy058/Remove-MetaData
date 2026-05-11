import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Metadata Remover - Secure Office Document Cleaning',
  description: 'Remove metadata from Word, Excel, and PowerPoint documents while preserving content and file names.',
  keywords: 'metadata remover, document cleaning, privacy, word, excel, powerpoint, office documents',
  authors: [{ name: 'Metadata Remover Team' }],
  openGraph: {
    title: 'Metadata Remover - Secure Office Document Cleaning',
    description: 'Remove metadata from Word, Excel, and PowerPoint documents while preserving content and file names.',
    type: 'website',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <nav className="bg-white border-b border-gray-200">
          <div className="container mx-auto px-4 py-3 flex items-center justify-between">
            <a href="/" className="text-lg font-semibold text-gray-900">Metadata Remover</a>
            <div className="flex items-center space-x-4">
              <a href="/notebooks" className="text-sm text-gray-700 hover:text-gray-900">Notebooks HTML/PDF</a>
              <a href="/office-to-pdf" className="text-sm text-gray-700 hover:text-gray-900">Office to PDF</a>
            </div>
          </div>
        </nav>
        {children}
      </body>
    </html>
  )
}