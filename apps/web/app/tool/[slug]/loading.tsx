/** Shown the moment a tool is tapped, until its page is ready. */
export default function ToolLoading() {
  return (
    <div className="container-page flex-1 py-8" role="status" aria-label="Opening the tool">
      <div className="skeleton h-5 w-40 rounded-lg" />
      <div className="skeleton mt-5 h-40 w-full max-w-3xl rounded-2xl" />
      <div className="skeleton mt-5 h-64 w-full max-w-3xl rounded-2xl" />
    </div>
  );
}
