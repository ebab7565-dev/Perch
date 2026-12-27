/** @type {import('next').NextConfig} */
const staging = process.env.PERCH_STAGING === '1';
export default {
  transpilePackages: ['@perch/core', '@perch/ingest', '@perch/geo'],
  images: {
    // Illustrative suburb photography only (see app/ListingPhoto.tsx).
    remotePatterns: [{ protocol: 'https', hostname: 'thumb.wikimedia.org', pathname: '/wikipedia/commons/**' }],
  },
  // Staging previews are never indexable (robots.ts and page metadata agree).
  async headers() {
    if (!staging) return [];
    return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }];
  },
};
