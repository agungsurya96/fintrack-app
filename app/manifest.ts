import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Fintrack - Catat Keuangan & Dompet',
    short_name: 'Fintrack',
    description: 'Kelola arus kas harian, dompet, dan catatan keuangan pribadi.',
    start_url: '/',
    display: 'standalone',
    background_color: '#080B0F',
    theme_color: '#080B0F',
    orientation: 'portrait',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'maskable',
      },
      {
        src: '/icon.svg',
        sizes: '192x192',
        type: 'image/svg+xml',
      },
      {
        src: '/icon.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
      },
    ],
  };
}