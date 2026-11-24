import type { Metadata } from 'next';
import { StudioApp } from '@/components/studio/StudioApp';

export const metadata: Metadata = {
  title: 'Buzz Studio — every tool in one workspace',
  description:
    'Open several Banao Buzz tools as tabs, keep your work while you switch, and chain tools into finished packs: quote to GST invoice to receipt, margin to break-even, bill split to settlements. Runs in your browser.'
};

export default function StudioPage() {
  return <StudioApp />;
}
