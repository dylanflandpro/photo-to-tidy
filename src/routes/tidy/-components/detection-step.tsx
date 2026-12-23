import { useEffect, useEffectEvent, useRef, useState } from "react";
import { AlertCircleIcon, RefreshCwIcon, ExternalLinkIcon, SettingsIcon } from "lucide-react";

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
import {
  getClaudeApiKey,
  getProvider,
  hasClaudeApiKey,
  saveProvider,
  setClaudeApiKey,
  type Provider,
} from "../-lib/storage";

interface DetectionStepProps {
  imageDataUrl: string;
  onDetectionComplete: (items: string[]) => void;
  onManualEntry: () => void;
  onBack: () => void;
}

type Status = "choosing" | "analyzing" | "error";

function canStartRightAway() {
  return getProvider() === "ollama" || hasClaudeApiKey();
}

export function DetectionStep({
  imageDataUrl,
  onDetectionComplete,
  onManualEntry,
  onBack,
}: DetectionStepProps) {
  const [status, setStatus] = useState<Status>(canStartRightAway() ? "analyzing" : "choosing");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showKeyDialog, setShowKeyDialog] = useState(!canStartRightAway());
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [keyError, setKeyError] = useState<string | null>(null);
  const [provider, setProvider] = useState<Provider>(getProvider);
  const requestRef = useRef<AbortController>(null);

  function cancelRequest() {
    requestRef.current?.abort();
  }

  function startRequest() {
    cancelRequest();
    requestRef.current = new AbortController();
    return requestRef.current.signal;
  }

  function openProviderDialog() {
    cancelRequest();
    setStatus("choosing");
    setKeyError(null);
    setShowKeyDialog(true);
  }

  function handleDialogOpenChange(open: boolean) {
    if (!open) cancelRequest();
    setShowKeyDialog(open);
  }

  async function runDetection(selected: Provider = provider) {
    setProvider(selected);
    saveProvider(selected);
    const apiKey = getClaudeApiKey();
    if (selected === "claude" && !apiKey) {
      openProviderDialog();
      return;
    }

    const signal = startRequest();
    setStatus("analyzing");
    setErrorMessage(null);

    try {
      const base64 = dataUrlToBase64(imageDataUrl);
      const items =
        selected === "ollama"
          ? await analyzeImageWithOllama(base64, signal)
          : await analyzeImageWithClaude(apiKey!, base64, signal);

      if (items.length === 0) {
        setErrorMessage("Aucun objet à ranger détecté dans cette image.");
        setStatus("error");
        return;
      }

      onDetectionComplete(items);
    } catch (err) {
      if (signal.aborted) return;
      setErrorMessage(err instanceof Error ? err.message : "Erreur lors de l'analyse de l'image");
      setStatus("error");
    }
  }

  async function handleKeySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!apiKeyInput.trim()) {
      setShowKeyDialog(false);
      runDetection("claude");
      return;
    }

    setIsValidating(true);
    setKeyError(null);

    const signal = startRequest();
    const result = await validateClaudeApiKey(apiKeyInput.trim(), signal);
    setIsValidating(false);
    if (signal.aborted) return;

    if (result.valid) {
      setClaudeApiKey(apiKeyInput.trim());
      setShowKeyDialog(false);
      setApiKeyInput("");
      runDetection("claude");
    } else {
      setKeyError(result.error || "Clé API invalide");
    }
  }

  const startWithSavedChoice = useEffectEvent(() => {
    if (canStartRightAway()) runDetection();
  });

  useEffect(() => {
    // Deferred so that StrictMode's double mount in dev sends (and bills) one analysis, not two
    const timer = setTimeout(startWithSavedChoice);
    return () => {
      clearTimeout(timer);
      requestRef.current?.abort();
    };
  }, []);

  return (
    <div className="flex flex-1 flex-col gap-6">
      <Dialog open={showKeyDialog} onOpenChange={handleDialogOpenChange}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Comment analyser la photo ?</DialogTitle>
            <DialogDescription>
              Avec Claude et votre clé API Anthropic, avec Ollama sur votre machine, ou en
              saisissant la liste vous-même.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleKeySubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Input
                type="password"
                aria-label="Clé API Claude"
                placeholder={hasClaudeApiKey() ? "Clé enregistrée" : "sk-ant-..."}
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

            <DialogFooter className="sm:flex-col-reverse">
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
              <Button
                type="submit"
                disabled={isValidating || (!apiKeyInput.trim() && !hasClaudeApiKey())}
              >
                {isValidating && <Spinner />}
                Analyser avec Claude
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

        {status === "choosing" && !showKeyDialog && (
          <p className="text-center text-muted-foreground">
            Choisissez un modèle pour lancer l'analyse.
          </p>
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

      <div className="flex flex-col gap-3">
        <Button variant="secondary" onClick={openProviderDialog}>
          <SettingsIcon />
          Changer de modèle ou de clé
        </Button>
        <Button variant="ghost" onClick={onBack}>
          Retour
        </Button>
      </div>
    </div>
  );
}
