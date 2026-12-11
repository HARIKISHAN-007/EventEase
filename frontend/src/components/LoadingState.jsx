import { Loader2 } from 'lucide-react';

function LoadingState({ message = 'Loading...', minHeightClass = 'min-h-[260px]' }) {
  return (
    <div className={`flex ${minHeightClass} items-center justify-center`}>
      <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
        <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        <span>{message}</span>
      </div>
    </div>
  );
}

export default LoadingState;
