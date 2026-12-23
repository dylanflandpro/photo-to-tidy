import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { CaptureStep } from "./-components/capture-step";
import { DetectionStep } from "./-components/detection-step";
import { EditStep } from "./-components/edit-step";
import { ConfirmStep } from "./-components/confirm-step";
import { StepIndicator, type Step } from "./-components/step-indicator";
import { createItem, type Item } from "./-lib/items";

export const Route = createFileRoute("/tidy/")({
  component: TidyPage,
});

function TidyPage() {
  const [currentStep, setCurrentStep] = useState<Step>("capture");
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [sentCount, setSentCount] = useState(0);

  function handleImageCaptured(dataUrl: string) {
    setImageDataUrl(dataUrl);
    setCurrentStep("detection");
  }

  function handleDetectionComplete(labels: string[]) {
    setItems(labels.map(createItem));
    setSentCount(0);
    setCurrentStep("edit");
  }

  function handleManualEntry() {
    setItems([]);
    setSentCount(0);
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

  function handleSent(sent: Item[]) {
    const sentIds = new Set(sent.map((item) => item.id));
    setItems((current) => current.filter((item) => !sentIds.has(item.id)));
    setSentCount((count) => count + sent.length);
  }

  function handleSuccess() {
    setCurrentStep("success");
  }

  function handleNewCapture() {
    setImageDataUrl(null);
    setItems([]);
    setCurrentStep("capture");
  }

  return (
    <div className="mx-auto flex min-h-svh w-full max-w-md flex-col gap-6 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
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
            items={items}
            onItemsChange={setItems}
            onContinue={handleContinueToConfirm}
            onBack={handleBackToCapture}
          />
        )}

        {(currentStep === "confirm" || currentStep === "success") && (
          <ConfirmStep
            items={items.filter((item) => item.selected)}
            sentCount={sentCount}
            onSent={handleSent}
            onSuccess={handleSuccess}
            onBack={handleBackToEdit}
            onNewCapture={handleNewCapture}
          />
        )}
      </main>
    </div>
  );
}
