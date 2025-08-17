import React from 'react';

function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8 text-center">
        <h2 className="mt-6 text-center text-5xl font-extrabold text-gray-900">404</h2>
        <p className="mt-2 text-center text-3xl font-bold text-gray-600">Page Not Found</p>
        <p className="mt-2 text-center text-lg text-gray-500">
          The page you are looking for doesn't exist or has been moved.
        </p>
        <div className="mt-5">
          <a
            href="/"
            className="inline-flex items-center px-4 py-2 border border-transparent text-base font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
          >
            Go Back Home
          </a>
        </div>
      </div>
    </div>
  );
}

export default NotFound;
