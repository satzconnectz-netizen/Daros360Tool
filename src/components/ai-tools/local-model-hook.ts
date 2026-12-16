"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { LocalModelKey } from "@/config/local-ai-models";

export type LocalModelStatus =
  "idle" | "loading" | "ready" | "running" | "canceled" | "error";

type ModelEvent = {
  type: "progress" | "loaded" | "fallback" | "token" | "result" | "error";
  requestId: number;
  progress?: number;
  file?: string;
  status?: string;
  modelKey?: LocalModelKey;
  device?: string;
  message?: string;
  result?: string | Blob;
  text?: string;
};

export type LocalChatMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type ModelRequest = {
  requestId: number;
  modelKey: LocalModelKey;
} & (
  | { action: "load" }
  | {
      action: "generate";
      messages: LocalChatMessage[];
      maxNewTokens: number;
    }
  | { action: "translate"; text: string }
  | { action: "remove-background"; image: Blob }
);
type ModelPayload =
  | { action: "load" }
  | {
      action: "generate";
      messages: LocalChatMessage[];
      maxNewTokens: number;
    }
  | { action: "translate"; text: string }
  | { action: "remove-background"; image: Blob };

export type BrowserModelSupport = {
  canRun: boolean;
  webGpu: boolean;
  persistentCache: boolean;
  memoryGb?: number;
  message: string;
};

const serverSupport: BrowserModelSupport = {
  canRun: false,
  webGpu: false,
  persistentCache: false,
  message: "Browser support is checked after the page loads.",
};
let clientSupport: BrowserModelSupport | undefined;

function getClientSupport(): BrowserModelSupport {
  if (typeof navigator === "undefined") return serverSupport;
  if (!clientSupport) {
    const hasWorker = typeof Worker !== "undefined";
    const hasWasm = typeof WebAssembly !== "undefined";
    const hasCache = typeof caches !== "undefined";
    const deviceMemory = (navigator as Navigator & { deviceMemory?: number })
      .deviceMemory;
    const webGpu = "gpu" in navigator;
    clientSupport = {
      canRun: hasWorker && hasWasm,
      webGpu,
      persistentCache: hasCache,
      memoryGb: deviceMemory,
      message:
        hasWorker && hasWasm
          ? webGpu
            ? "WebGPU detected; WASM fallback is available."
            : "WebGPU was not detected; the slower WASM backend will be used."
          : "This browser lacks Web Workers or WebAssembly required to run the model.",
    };
  }
  return clientSupport;
}

const subscribeToSupport = () => () => {};

export function useLocalModel(modelKey: LocalModelKey) {
  const [status, setStatus] = useState<LocalModelStatus>("idle");
  const [progress, setProgress] = useState<number | null>(null);
  const [progressFile, setProgressFile] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<string | Blob | null>(null);
  const [resultUrl, setResultUrl] = useState("");
  const support = useSyncExternalStore(
    subscribeToSupport,
    getClientSupport,
    () => serverSupport,
  );
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const activeRequestRef = useRef(0);
  const resultUrlRef = useRef("");
  const completionRef = useRef<((result: string | Blob | null) => void) | null>(
    null,
  );

  const stopWorker = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    resultUrlRef.current = "";
  }, []);

  useEffect(() => {
    stopWorker();
    return stopWorker;
  }, [stopWorker]);

  const getWorker = useCallback(() => {
    if (workerRef.current) return workerRef.current;
    if (!support.canRun) {
      throw new Error(support.message);
    }
    const worker = new Worker(
      new URL("../../workers/local-model.worker.ts", import.meta.url),
      { type: "module", name: "daros-local-model" },
    );
    worker.onmessage = (event: MessageEvent<ModelEvent>) => {
      const data = event.data;
      if (data.requestId !== activeRequestRef.current) return;
      if (data.type === "progress") {
        setStatus("loading");
        if (typeof data.progress === "number") {
          setProgress(Math.max(0, Math.min(100, data.progress)));
        }
        setProgressFile(data.file ?? data.status ?? "Preparing model files");
      } else if (data.type === "loaded") {
        setStatus("ready");
        setMessage(
          `Model loaded locally with ${data.device === "webgpu" ? "WebGPU" : "WASM"}.`,
        );
        setProgress(100);
        setError("");
      } else if (data.type === "fallback") {
        setMessage(data.message ?? "Switching to the compatible fallback.");
      } else if (data.type === "token") {
        setStatus("running");
        setResult(
          (current) =>
            `${typeof current === "string" ? current : ""}${data.text ?? ""}`,
        );
      } else if (data.type === "result") {
        setStatus("ready");
        setResult(data.result ?? "");
        if (data.result instanceof Blob) {
          if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
          const nextUrl = URL.createObjectURL(data.result);
          resultUrlRef.current = nextUrl;
          setResultUrl(nextUrl);
        }
        setMessage(
          `Completed locally with ${data.device === "webgpu" ? "WebGPU" : "WASM"}.`,
        );
        setError("");
        completionRef.current?.(data.result ?? null);
        completionRef.current = null;
      } else if (data.type === "error") {
        setStatus("error");
        setError(
          data.message ?? "The local model could not complete this task.",
        );
        completionRef.current?.(null);
        completionRef.current = null;
      }
    };
    worker.onerror = (event) => {
      setStatus("error");
      setError(event.message || "The local model worker stopped unexpectedly.");
      completionRef.current?.(null);
      completionRef.current = null;
      stopWorker();
    };
    workerRef.current = worker;
    return worker;
  }, [stopWorker, support.canRun, support.message]);

  const send = useCallback(
    (request: ModelPayload) => {
      const worker = getWorker();
      const requestId = ++requestIdRef.current;
      activeRequestRef.current = requestId;
      setError("");
      setProgress(null);
      setProgressFile("");
      setResult(null);
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
      resultUrlRef.current = "";
      setResultUrl("");
      if (request.action === "load") {
        setStatus("loading");
        setMessage("Downloading and preparing the selected model.");
        worker.postMessage({
          ...request,
          modelKey,
          requestId,
        } satisfies ModelRequest);
      } else {
        setStatus("running");
        setMessage("Running inference on this device.");
        worker.postMessage({
          ...request,
          modelKey,
          requestId,
        } satisfies ModelRequest);
      }
    },
    [getWorker, modelKey],
  );

  const loadModel = useCallback(() => send({ action: "load" }), [send]);

  const generate = useCallback(
    (
      messages: LocalChatMessage[],
      maxNewTokens = 192,
      onComplete?: (result: string | Blob | null) => void,
    ) => {
      completionRef.current = onComplete ?? null;
      send({ action: "generate", messages, maxNewTokens });
    },
    [send],
  );

  const translate = useCallback(
    (text: string) => send({ action: "translate", text }),
    [send],
  );

  const removeBackground = useCallback(
    (image: Blob) => send({ action: "remove-background", image }),
    [send],
  );

  const cancel = useCallback(() => {
    stopWorker();
    completionRef.current?.(null);
    completionRef.current = null;
    activeRequestRef.current = ++requestIdRef.current;
    setStatus("canceled");
    setProgress(null);
    setResult(null);
    setResultUrl("");
    setMessage(
      "Canceled. Downloaded files remain in this browser's model cache.",
    );
  }, [stopWorker]);

  const clearResult = useCallback(() => {
    setResult(null);
    setResultUrl("");
    if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current);
    resultUrlRef.current = "";
  }, []);

  return {
    status,
    progress,
    progressFile,
    message,
    error,
    result,
    resultUrl,
    support,
    loadModel,
    generate,
    translate,
    removeBackground,
    cancel,
    clearResult,
    stopWorker,
  };
}

export async function clearLocalModelCache() {
  if (typeof caches === "undefined") {
    throw new Error("This browser does not support persistent model caching.");
  }
  return caches.delete("daros360tools-local-ai-v1");
}
