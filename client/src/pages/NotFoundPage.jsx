import React from 'react';
import { Link } from 'react-router-dom';
import { Zap } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-surface-900 flex flex-col items-center justify-center text-center px-4">
      <div className="font-mono text-8xl font-bold text-surface-600 mb-4">404</div>
      <h1 className="text-xl font-semibold text-gray-300 mb-2">Page not found</h1>
      <p className="text-gray-500 mb-8 max-w-xs">
        This route doesn't exist. Head back to the problems list.
      </p>
      <Link to="/problems" className="btn-primary inline-flex items-center gap-2 px-6 py-2.5">
        <Zap size={15} /> Go to Problems
      </Link>
    </div>
  );
}
