import type { Metadata } from 'next';
import { StudioApp } from '@/components/studio/StudioApp';

export const metadata: Metadata = {
  title: 'Buzz Studio — every tool in one workspace',
  description:
    'Open several tools as tabs, keep your work while you switch, and chain tools into finished packs like quote to invoice to receipt. Runs in your browser.'
};

export default function StudioPage() {
  return <StudioApp />;
}
