import './globals.css';

export const metadata = {
  title: 'Bağımdan — Fermerdən birbaşa',
  description: 'Yerli Azərbaycan fermerlərindən süd, ət, bal, tərəvəz və digər kənd təsərrüfatı məhsulları tapın.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="az" style={{ backgroundColor: '#f4f0e6', margin: 0, padding: 0 }}>
      <body style={{ backgroundColor: '#f4f0e6', margin: 0, padding: 0 }}>{children}</body>
    </html>
  );
}
