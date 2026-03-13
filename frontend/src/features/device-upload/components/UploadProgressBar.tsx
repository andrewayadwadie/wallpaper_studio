interface UploadProgressBarProps {
  percent: number
}

export function UploadProgressBar({ percent }: UploadProgressBarProps) {
  if (percent === 0) return null

  return (
    <div className="w-full">
      <div className="flex justify-between text-xs text-brand-muted mb-1">
        <span>Uploading...</span>
        <span>{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="w-full h-2 rounded-full bg-white/10 overflow-hidden"
      >
        <div
          className="h-full rounded-full bg-brand-cyan transition-all duration-200"
          style={{ width: `${percent}%`, marginInlineStart: 0 }}
        />
      </div>
    </div>
  )
}
