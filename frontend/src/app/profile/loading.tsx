export default function ProfileLoading() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-xl w-32 animate-pulse mb-6" />
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 animate-pulse space-y-4">
          <div className="h-6 bg-gray-200 dark:bg-gray-700 rounded w-48" />
          <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-xl w-full" />
          <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-xl w-full" />
          <div className="h-10 bg-gray-200 dark:bg-gray-700 rounded-xl w-full" />
        </div>
      </div>
    </div>
  );
}
