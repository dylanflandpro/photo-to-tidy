import { useEffect, useState } from "react";
import { AlertCircleIcon, RefreshCwIcon, ExternalLinkIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

import { analyzeImageWithClaude, validateClaudeApiKey } from "../-lib/claude";
import { dataUrlToBase64 } from "../-lib/image-utils";
import { analyzeImage as analyzeImageWithOllama } from "../-lib/ollama";
import { getClaudeApiKey, setClaudeApiKey, hasClaudeApiKey } from "../-lib/storage";

interface DetectionStepProps {
  imageDataUrl: string;
  onDetectionComplete: (items: string[]) => void;
  onManualEntry: () => void;
  onBack: () => void;
}

type Status = "need-key" | "analyzing" | "error";
type Provider = "claude" | "ollama";

export function DetectionStep({
  imageDataUrl,
  onDetectionComplete,
  onManualEntry,
  onBack,
}: DetectionStepProps) {
  const [status, setStatus] = useState<Status>(hasClaudeApiKey() ? "analyzing" : "need-key");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showKeyDialog, setShowKeyDialog] = useState(!hasClaudeApiKey());
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [provider, setProvider] = useState<Provider>("claude");

  async function runDetection(selected: Provider = provider) {
    setProvider(selected);
    const apiKey = getClaudeApiKey();
    if (selected === "claude" && !apiKey) {
      setStatus("need-key");
      setShowKeyDialog(true);
      return;
    }

    setStatus("analyzing");
    setErrorMessage(null);

    try {
      const base64 = dataUrlToBase64(imageDataUrl);
      const items =
        selected === "ollama"
          ? await analyzeImageWithOllama(base64)
          : await analyzeImageWithClaude(apiKey!, base64);

      if (items.length === 0) {
        setErrorMessage("Aucun objet à ranger détecté dans cette image.");
        setStatus("error");
        return;
      }

      onDetectionComplete(items);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Erreur lors de l'analyse de l'image");
      setStatus("error");
    }
  }

  async function handleKeySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!apiKeyInput.trim()) return;

    setIsValidating(true);
    setKeyError(null);

    const result = await validateClaudeApiKey(apiKeyInput.trim());

    if (result.valid) {
      setClaudeApiKey(apiKeyInput.trim());
      setShowKeyDialog(false);
      setApiKeyInput("");
      runDetection("claude");
    } else {
      setKeyError(result.error || "Clé API invalide");
    }

    setIsValidating(false);
  }

  useEffect(() => {
    if (hasClaudeApiKey()) {
      runDetection();
    }
  }, []);

  return (
    <div className="flex flex-1 flex-col gap-6">
      <Dialog open={showKeyDialog} onOpenChange={setShowKeyDialog}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Clé API Claude</DialogTitle>
            <DialogDescription>
              Entrez votre clé API Anthropic pour l'analyse d'images.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleKeySubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Input
                type="password"
                placeholder="sk-ant-..."
                value={apiKeyInput}
                onChange={(e) => setApiKeyInput(e.target.value)}
                autoFocus
              />
              {keyError && <p className="text-sm text-destructive">{keyError}</p>}
            </div>

            <a
              href="https://console.anthropic.com/settings/keys"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
              Obtenir une clé API
              <ExternalLinkIcon className="size-3" />
            </a>

            <DialogFooter>
              <Button variant="secondary" type="button" onClick={onManualEntry}>
                Saisie manuelle
              </Button>
              <Button
                variant="secondary"
                type="button"
                onClick={() => {
                  setShowKeyDialog(false);
                  runDetection("ollama");
                }}
              >
                Ollama (local)
              </Button>
              <Button type="submit" disabled={isValidating || !apiKeyInput.trim()}>
                {isValidating && <Spinner />}
                Valider
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="relative h-48 overflow-hidden rounded-lg border bg-black/5">
        <img
          src={imageDataUrl}
          alt="Image à analyser"
          className="absolute inset-0 h-full w-full object-contain"
        />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        {status === "analyzing" && (
          <>
            <Spinner className="size-8" />
            <p className="text-muted-foreground">Analyse avec {provider === "ollama" ? "Ollama" : "Claude Vision"}...</p>
          </>
        )}

        {status === "need-key" && !showKeyDialog && (
          <div className="flex flex-col items-center gap-4 text-center">
            <AlertCircleIcon className="size-10 text-muted-foreground" />
            <div>
              <p className="font-medium">Clé API requise</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Une clé API Claude est nécessaire pour l'analyse d'images.
              </p>
            </div>
            <Button onClick={() => setShowKeyDialog(true)}>Entrer la clé API</Button>
          </div>
        )}

        {status === "error" && (
          <div className="flex flex-col items-center gap-4 text-center">
            <AlertCircleIcon className="size-10 text-muted-foreground" />
            <div>
              <p className="font-medium">Erreur d'analyse</p>
              {errorMessage && <p className="mt-1 text-sm text-muted-foreground">{errorMessage}</p>}
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="secondary" onClick={() => runDetection()}>
                <RefreshCwIcon />
                Réessayer
              </Button>
              {provider === "claude" && (
                <Button variant="secondary" onClick={() => runDetection("ollama")}>
                  Ollama (local)
                </Button>
              )}
              <Button variant="secondary" onClick={onManualEntry}>
                Saisie manuelle
              </Button>
            </div>
          </div>
        )}
      </div>

      <Button variant="ghost" onClick={onBack}>
        Retour
      </Button>
    </div>
  );
}
