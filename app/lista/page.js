import { Suspense } from 'react';
import GuideTopBar from '@/src/components/GuideTopBar';
import SharedList from './SharedList';

// Lists are made by visitors and live only in their address, so they are not
// for search engines.
export const metadata = {
  title: 'Λίστα βιβλίων | Portify',
  description: 'Μια λίστα σχολικών βιβλίων που μοιράστηκε κάποιος μαζί σου στο Portify.',
  robots: { index: false, follow: true },
};

export default function ListPage() {
  return (
    <>
      <GuideTopBar />
      <main id="main" style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 20px 80px' }}>
        <Suspense fallback={null}><SharedList /></Suspense>
      </main>
    </>
  );
}
