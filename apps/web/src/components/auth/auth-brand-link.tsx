import Link from 'next/link';
import { AuthBrandIcon } from './auth-icons';

export function AuthBrandLink({ className = '' }: { className?: string }) {
  return (
    <Link
      href="/"
      className={`inline-flex items-center gap-2.5 ${className}`.trim()}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600 text-white shadow-sm">
        <AuthBrandIcon className="h-5 w-5" />
      </div>
      <span className="text-xl font-bold text-brand-600">Workspace Engine</span>
    </Link>
  );
}
