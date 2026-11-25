/**
 * A template (unlike a layout) mounts fresh on every navigation, so each page eases in instead of snapping.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in flex min-h-0 flex-1 flex-col">{children}</div>;
}
