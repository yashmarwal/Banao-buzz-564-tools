import React from 'react';

export const metadata = {
  title: 'Open-Source Licenses & Attribution | Banao Buzz',
  description: 'Third-party open-source software libraries, permissive licenses, and credits powering the Banao Buzz client-side suite.',
};

export default function OpenSourcePage() {
  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">Open-Source Licenses & Attribution</h1>
        <p className="text-xs text-slate-500 font-mono mt-1">Last Updated: December 2026</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider font-mono">1. Banao Buzz</h2>
        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-xs leading-relaxed text-slate-700">
          <p>
            Banao Buzz itself is not open-source software. All rights in the Banao Buzz website and its code are reserved.
            The libraries listed below are open-source and are used under their own licences, which are credited here.
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider font-mono">2. Third-Party Libraries & Dependencies</h2>
        <p className="text-xs text-slate-600">
          Banao Buzz is built on permissive open-source libraries (MIT, ISC, Apache 2.0).
          We gratefully acknowledge the creators and maintainers of these core packages:
        </p>

        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 font-mono text-[11px] text-slate-700">
              <tr>
                <th className="px-4 py-2.5">Package</th>
                <th className="px-4 py-2.5">License</th>
                <th className="px-4 py-2.5">Purpose</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono text-[11px] text-slate-600">
              <tr>
                <td className="px-4 py-2 text-slate-900 font-semibold">pdf-lib</td>
                <td className="px-4 py-2 text-emerald-600">MIT</td>
                <td className="px-4 py-2 font-sans">Client-side PDF document generation, splitting, and merging</td>
              </tr>
              <tr>
                <td className="px-4 py-2 text-slate-900 font-semibold">framer-motion</td>
                <td className="px-4 py-2 text-emerald-600">MIT</td>
                <td className="px-4 py-2 font-sans">Spring physics and responsive bottom-sheet gestures</td>
              </tr>
              <tr>
                <td className="px-4 py-2 text-slate-900 font-semibold">lucide-react</td>
                <td className="px-4 py-2 text-emerald-600">ISC</td>
                <td className="px-4 py-2 font-sans">Vector iconography across 28 domains</td>
              </tr>
              <tr>
                <td className="px-4 py-2 text-slate-900 font-semibold">next / react</td>
                <td className="px-4 py-2 text-emerald-600">MIT</td>
                <td className="px-4 py-2 font-sans">React 19 App Router UI framework and static compilation</td>
              </tr>
              <tr>
                <td className="px-4 py-2 text-slate-900 font-semibold">tailwindcss</td>
                <td className="px-4 py-2 text-emerald-600">MIT</td>
                <td className="px-4 py-2 font-sans">Utility-first daylight enterprise design tokens</td>
              </tr>
              <tr>
                <td className="px-4 py-2 text-slate-900 font-semibold">@supabase/supabase-js</td>
                <td className="px-4 py-2 text-emerald-600">MIT</td>
                <td className="px-4 py-2 font-sans">Zero-history authentication and atomic usage RPC client</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-semibold text-slate-900 uppercase tracking-wider font-mono">3. Zero Proprietary Telemetry Guarantee</h2>
        <p className="text-xs text-slate-600">
          None of our third-party dependencies bundle closed-source trackers, advertising SDKs, or session-recording pixels.
          All computations remain strictly inside your browser volatile memory.
        </p>
      </section>
    </div>
  );
}
