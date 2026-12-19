import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'La Correspondencia de Santa | Buzón Oficial del Polo Norte',
  description:
    'Escribe tu carta navideña y recibe al instante una cálida postal de Santa Claus desde el Polo Norte.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className="font-sans antialiased text-christmas-ink selection:bg-christmas-gold/35 selection:text-christmas-crimson">
        {children}
      </body>
    </html>
  );
}
