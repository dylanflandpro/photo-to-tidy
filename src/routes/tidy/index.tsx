import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { CaptureStep } from "./-components/capture-step";
import { DetectionStep } from "./-components/detection-step";
import { EditStep } from "./-components/edit-step";
import { ConfirmStep } from "./-components/confirm-step";
import { StepIndicator, type Step } from "./-components/step-indicator";

export const Route = createFileRoute("/tidy/")({
  component: TidyPage,
});

function TidyPage() {
  const [currentStep, setCurrentStep] = useState<Step>("capture");
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [detectedItems, setDetectedItems] = useState<string[]>([]);
  const [selectedItems, setSelectedItems] = useState<Set<string>>(new Set());

  function handleImageCaptured(dataUrl: string) {
    setImageDataUrl(dataUrl);
    setCurrentStep("detection");
  }

  function handleDetectionComplete(items: string[]) {
    setDetectedItems(items);
    setSelectedItems(new Set(items));
    setCurrentStep("edit");
  }

  function handleManualEntry() {
    setDetectedItems([]);
    setSelectedItems(new Set());
    setCurrentStep("edit");
  }

  function handleBackToCapture() {
    setCurrentStep("capture");
  }

  function handleBackToEdit() {
    setCurrentStep("edit");
  }

  function handleContinueToConfirm() {
    setCurrentStep("confirm");
  }

  function handleSuccess() {
    setCurrentStep("success");
  }

  function handleNewCapture() {
    setImageDataUrl(null);
    setDetectedItems([]);
    setSelectedItems(new Set());
    setCurrentStep("capture");
  }

  const selectedItemsArray = Array.from(selectedItems);

  return (
    <div className="flex min-h-svh flex-col gap-6 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <header className="flex flex-col gap-4">
        <h1 className="text-center text-xl font-semibold">Photo to Tidy</h1>
        <StepIndicator currentStep={currentStep} />
      </header>

      <main className="flex flex-1 flex-col">
        {currentStep === "capture" && <CaptureStep onImageCaptured={handleImageCaptured} />}

        {currentStep === "detection" && imageDataUrl && (
          <DetectionStep
            imageDataUrl={imageDataUrl}
            onDetectionComplete={handleDetectionComplete}
            onManualEntry={handleManualEntry}
            onBack={handleBackToCapture}
          />
        )}

        {currentStep === "edit" && (
          <EditStep
            items={detectedItems}
            selectedItems={selectedItems}
            onItemsChange={setDetectedItems}
            onSelectionChange={setSelectedItems}
            onContinue={handleContinueToConfirm}
            onBack={handleBackToCapture}
          />
        )}

        {(currentStep === "confirm" || currentStep === "success") && (
          <ConfirmStep
            items={selectedItemsArray}
            onSuccess={handleSuccess}
            onBack={handleBackToEdit}
            onNewCapture={handleNewCapture}
          />
        )}
      </main>
    </div>
  );
}
