import './globals.css';

export const metadata = {
  title: 'Bagimdan - Fresh From the Farm',
  description: 'Shop directly from local Azerbaijani farmers. Fresh dairy, meat, honey, vegetables and more.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" style={{ backgroundColor: '#162b19', margin: 0, padding: 0 }}>
      <body style={{ backgroundColor: '#162b19', margin: 0, padding: 0 }}>{children}</body>
    </html>
  );
}
