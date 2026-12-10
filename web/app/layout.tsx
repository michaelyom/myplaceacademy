import type { Metadata, Viewport } from 'next';
import './globals.css';
import { TopNav, BottomNav } from './nav';

export const metadata: Metadata = {
  metadataBase: new URL('https://myacademy.info'),
  title: { default: '마이아카', template: '%s · 마이아카' },
  description: '지도와 목록으로 동네 학원을 찾고, 공공데이터로 확인된 정보를 비교하세요.',
  icons: { icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }, { url: '/favicon-32.png', sizes: '32x32' }] },
  openGraph: { title: '마이아카', description: '우리 동네 학원 찾기', url: 'https://myacademy.info', siteName: '마이아카', locale: 'ko_KR', type: 'website' },
};

export const viewport: Viewport = { themeColor: '#E53957', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <TopNav />
        <main className="with-bottomnav">{children}</main>
        <BottomNav />
      </body>
    </html>
  );
}
