import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/shared/lib/utils'

const STEPS = [
  { key: 'step1', duration: 1500 },
  { key: 'step2', duration: 2000 },
  { key: 'step3', duration: 0 },   // waits for completion
  { key: 'step4', duration: 2000 },
  { key: 'step5', duration: 1000 },
] as const

interface GenerateModalProps {
  isOpen: boolean
  isComplete: boolean
  onClose: () => void
  batchIndex?: number
  batchTotal?: number
}

export function GenerateModal({
  isOpen,
  isComplete,
  onClose,
  batchIndex,
  batchTotal,
}: GenerateModalProps) {
  const { t } = useTranslation()
  const [currentStep, setCurrentStep] = useState(0)

  useEffect(() => {
    if (!isOpen) {
      setCurrentStep(0)
      return
    }

    // Auto-advance through steps 0 and 1
    if (currentStep < 2) {
      const timer = setTimeout(() => {
        setCurrentStep((prev) => prev + 1)
      }, STEPS[currentStep].duration)
      return () => clearTimeout(timer)
    }
  }, [isOpen, currentStep])

  // When generation completes, advance to step 3 (uploading), then 4 (done)
  useEffect(() => {
    if (isComplete && currentStep === 2) {
      setCurrentStep(3)
      const t1 = setTimeout(() => setCurrentStep(4), STEPS[3].duration)
      return () => clearTimeout(t1)
    }
  }, [isComplete, currentStep])

  // Auto-close after done step
  useEffect(() => {
    if (currentStep === 4) {
      const timer = setTimeout(onClose, STEPS[4].duration)
      return () => clearTimeout(timer)
    }
  }, [currentStep, onClose])

  if (!isOpen) return null

  const isBatch = batchTotal !== undefined && batchTotal > 1

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
      <div className="bg-brand-card border border-brand-border rounded-2xl p-8 max-w-sm w-full mx-4 text-center">
        {/* Batch progress */}
        {isBatch && (
          <p className="text-brand-cyan font-semibold text-sm mb-4">
            {t('aiGenerate.batch.progressTitle', {
              current: batchIndex ?? 1,
              total: batchTotal,
            })}
          </p>
        )}

        {/* Animated title */}
        <h2 className="text-white text-xl font-bold mb-6">
          {t('aiGenerate.generateModal.title')}
        </h2>

        {/* Step indicators */}
        <div className="space-y-3">
          {STEPS.map((step, i) => (
            <div
              key={step.key}
              className={cn(
                'flex items-center gap-3 text-sm transition-all duration-300',
                i < currentStep
                  ? 'text-green-400'
                  : i === currentStep
                    ? 'text-brand-cyan animate-pulse'
                    : 'text-brand-muted/40',
              )}
            >
              <span className="w-5 text-center">
                {i < currentStep ? '✓' : i === currentStep ? '●' : '○'}
              </span>
              <span>{t(`aiGenerate.generateModal.${step.key}`)}</span>
            </div>
          ))}
        </div>

        {/* Progress bar */}
        <div className="mt-6 w-full bg-brand-sidebar rounded-full h-1.5 overflow-hidden">
          <div
            className="h-full bg-brand-cyan transition-all duration-500 ease-out"
            style={{ width: `${((currentStep + 1) / STEPS.length) * 100}%` }}
          />
        </div>
      </div>
    </div>
  )
}
