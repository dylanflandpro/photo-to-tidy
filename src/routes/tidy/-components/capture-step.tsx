import { useRef, useState } from "react";
import { CameraIcon, ImageIcon } from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

import { fileToDataUrl, resizeImage } from "../-lib/image-utils";

interface CaptureStepProps {
  onImageCaptured: (dataUrl: string) => void;
}

export function CaptureStep({ onImageCaptured }: CaptureStepProps) {
  const [preview, setPreview] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function handleFile(file: File) {
    setIsProcessing(true);
    try {
      const dataUrl = await fileToDataUrl(file);
      const resized = await resizeImage(dataUrl, 1024, 1024, 0.85);
      setPreview(resized);
    } catch {
      toast.error("Image illisible. Essayez une photo au format JPEG ou PNG.");
      handleReset();
    } finally {
      setIsProcessing(false);
    }
  }

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  }

  function handleConfirm() {
    if (preview) {
      onImageCaptured(preview);
    }
  }

  function handleReset() {
    setPreview(null);
    if (cameraInputRef.current) cameraInputRef.current.value = "";
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleInputChange}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleInputChange}
      />

      {!preview ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-6">
          <p className="text-center text-muted-foreground">
            Prenez une photo de la pièce ou choisissez une image existante
          </p>

          <div className="flex flex-col gap-3 w-full max-w-xs">
            <Button
              size="lg"
              onClick={() => cameraInputRef.current?.click()}
              disabled={isProcessing}
              className="w-full"
            >
              <CameraIcon />
              Prendre une photo
            </Button>

            <Button
              variant="secondary"
              size="lg"
              onClick={() => fileInputRef.current?.click()}
              disabled={isProcessing}
              className="w-full"
            >
              <ImageIcon />
              Choisir une image
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col gap-4">
          <div className="relative flex-1 overflow-hidden rounded-lg border bg-black/5">
            <img
              src={preview}
              alt="Aperçu de la photo"
              className={cn(
                "absolute inset-0 h-full w-full object-contain",
                isProcessing && "opacity-50",
              )}
            />
          </div>

          <div className="flex gap-3">
            <Button
              variant="secondary"
              className="flex-1"
              onClick={handleReset}
              disabled={isProcessing}
            >
              Reprendre
            </Button>
            <Button className="flex-1" onClick={handleConfirm} disabled={isProcessing}>
              Analyser
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
