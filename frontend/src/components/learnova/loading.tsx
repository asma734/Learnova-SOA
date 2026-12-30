import {LoaderCircle} from 'lucide-react';

export function LearningLoading({label='Loading your learning space…'}:{label?:string}) {
  return <div className="learning-loading" role="status" aria-live="polite">
    <LoaderCircle className="spin" size={21}/><span>{label}</span>
  </div>;
}
