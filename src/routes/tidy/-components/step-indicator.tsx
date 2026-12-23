import { cn } from "@/lib/utils";

export type Step = "capture" | "detection" | "edit" | "confirm" | "success";

const STEPS: { key: Step; label: string }[] = [
  { key: "capture", label: "Photo" },
  { key: "detection", label: "Analyse" },
  { key: "edit", label: "Liste" },
  { key: "confirm", label: "Envoi" },
];

interface StepIndicatorProps {
  currentStep: Step;
}

export function StepIndicator({ currentStep }: StepIndicatorProps) {
  const currentIndex = STEPS.findIndex((s) => s.key === currentStep);

  if (currentStep === "success") {
    return null;
  }

  return (
    <div className="flex items-center justify-center gap-2">
      {STEPS.map((step, index) => {
        const isActive = index === currentIndex;
        const isCompleted = index < currentIndex;

        return (
          <div key={step.key} className="flex items-center gap-2">
            <div className="flex flex-col items-center gap-1">
              <div
                className={cn(
                  "flex size-8 items-center justify-center rounded-full border-2 text-xs font-medium transition-colors",
                  isActive && "border-foreground bg-foreground text-background",
                  isCompleted && "border-foreground bg-foreground/10 text-foreground",
                  !isActive && !isCompleted && "border-border text-muted-foreground",
                )}
              >
                {isCompleted ? (
                  <svg className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </svg>
                ) : (
                  index + 1
                )}
              </div>
              <span
                className={cn(
                  "text-xs transition-colors",
                  isActive ? "text-foreground font-medium" : "text-muted-foreground",
                )}
              >
                {step.label}
              </span>
            </div>
            {index < STEPS.length - 1 && (
              <div
                className={cn(
                  "mb-5 h-0.5 w-8 transition-colors",
                  index < currentIndex ? "bg-foreground" : "bg-border",
                )}
              />
            )}
          </div>
        );
      })}
    </div>
  );
}
