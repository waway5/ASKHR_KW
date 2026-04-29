export default function RootLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-violet-50 via-purple-50 to-fuchsia-50">
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-purple-100 bg-white/75 px-8 py-6 shadow-xl backdrop-blur-sm">
        <div className="relative h-12 w-12">
          <div className="absolute inset-0 rounded-full border-4 border-purple-200" />
          <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-purple-600" />
        </div>
        <p className="text-sm font-medium text-purple-700">Loading page...</p>
      </div>
    </div>
  );
}
