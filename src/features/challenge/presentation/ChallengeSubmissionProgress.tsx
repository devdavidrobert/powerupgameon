type ChallengeSubmissionProgressProps = {
  message: string;
};

export default function ChallengeSubmissionProgress({
  message,
}: ChallengeSubmissionProgressProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-4 rounded-lg bg-white p-6 shadow-xl">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-blue-900 border-t-transparent" />
        <p className="font-bold text-slate-700">{message}</p>
      </div>
    </div>
  );
}
