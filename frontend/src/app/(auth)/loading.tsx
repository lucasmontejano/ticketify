export default function AuthLoading() {
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex items-center justify-center">
      <div className="w-full max-w-md px-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-sm animate-pulse space-y-5">
          <div className="h-8 bg-gray-200 dark:bg-gray-700 rounded-xl w-40 mx-auto" />
          <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-56 mx-auto" />
          <div className="space-y-4 pt-2">
            <div className="h-11 bg-gray-200 dark:bg-gray-700 rounded-xl" />
            <div className="h-11 bg-gray-200 dark:bg-gray-700 rounded-xl" />
            <div className="h-11 bg-gray-200 dark:bg-gray-700 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
