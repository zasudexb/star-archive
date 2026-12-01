import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'STAR ARCHIVE · 青稚粉丝素材档案馆',
  description: '青稚（张庆波）非官方粉丝共享素材档案馆',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
