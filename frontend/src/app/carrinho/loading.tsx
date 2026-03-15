export default function CartLoading() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-xl w-36 animate-pulse mb-6" />
        {[1, 2].map(i => (
          <div key={i} className="bg-white dark:bg-gray-800 rounded-2xl mb-4 overflow-hidden animate-pulse">
            <div className="px-5 py-3.5 bg-gray-50 dark:bg-gray-800/80 border-b border-gray-100 dark:border-gray-700/40">
              <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-48" />
              <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-32 mt-1.5" />
            </div>
            <div className="p-5 space-y-4">
              <div className="flex gap-4">
                <div className="w-9 h-9 bg-gray-200 dark:bg-gray-700 rounded-lg shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-40" />
                  <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-24" />
                </div>
                <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-20" />
              </div>
            </div>
          </div>
        ))}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 mt-4 animate-pulse">
          <div className="h-5 bg-gray-200 dark:bg-gray-700 rounded w-36 mb-4" />
          <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-xl w-full" />
        </div>
      </div>
    </div>
  );
}
