/// <reference lib="webworker" />

import { TextStreamer, env, pipeline } from "@huggingface/transformers";
import type {
  BackgroundRemovalPipeline,
  TextGenerationOutput,
  TextGenerationPipeline,
  TranslationPipeline,
} from "@huggingface/transformers";
import { localModels, type LocalModelKey } from "@/config/local-ai-models";

type Request = {
  requestId: number;
  modelKey: LocalModelKey;
} & (
  | { action: "load" }
  | {
      action: "generate";
      messages: { role: "system" | "user" | "assistant"; content: string }[];
      maxNewTokens: number;
    }
  | { action: "translate"; text: string }
  | { action: "remove-background"; image: Blob }
);

type LoadedPipeline =
  | { kind: "text-generation"; model: TextGenerationPipeline; device: string }
  | { kind: "translation"; model: TranslationPipeline; device: string }
  | {
      kind: "background-removal";
      model: BackgroundRemovalPipeline;
      device: string;
    };

const modelPipelines = new Map<LocalModelKey, LoadedPipeline>();
const workerScope = self as DedicatedWorkerGlobalScope;
const cacheKey = "daros360tools-local-ai-v1";

env.cacheKey = cacheKey;
env.useBrowserCache = true;
env.allowLocalModels = false;
env.allowRemoteModels = true;

function post(message: Record<string, unknown>) {
  workerScope.postMessage(message);
}

function getPreferredDevice(): "webgpu" | "wasm" {
  const gpu = (
    navigator as Navigator & {
      gpu?: { requestAdapter: () => Promise<unknown> };
    }
  ).gpu;
  return gpu ? "webgpu" : "wasm";
}

function reportProgress(requestId: number, detail: unknown) {
  const progress =
    typeof detail === "object" && detail !== null
      ? (detail as { progress?: unknown; file?: unknown; status?: unknown })
      : {};
  post({
    type: "progress",
    requestId,
    progress:
      typeof progress.progress === "number" ? progress.progress : undefined,
    file: typeof progress.file === "string" ? progress.file : undefined,
    status: typeof progress.status === "string" ? progress.status : undefined,
  });
}

async function createPipeline(
  key: LocalModelKey,
  device: "webgpu" | "wasm",
  requestId: number,
): Promise<LoadedPipeline> {
  const config = localModels[key];
  const dtype = device === "webgpu" ? "q4f16" : "q4";
  const progress_callback = (detail: unknown) =>
    reportProgress(requestId, detail);
  const options = {
    revision: config.revision,
    device,
    dtype,
    progress_callback,
  } as const;

  if (config.pipeline === "text-generation") {
    return {
      kind: config.pipeline,
      model: await pipeline("text-generation", config.id, options),
      device,
    };
  }
  if (config.pipeline === "translation") {
    return {
      kind: config.pipeline,
      model: await pipeline("translation", config.id, options),
      device,
    };
  }
  return {
    kind: config.pipeline,
    model: await pipeline("background-removal", config.id, options),
    device,
  };
}

async function loadModel(key: LocalModelKey, requestId: number) {
  const cached = modelPipelines.get(key);
  if (cached) {
    post({ type: "loaded", requestId, modelKey: key, device: cached.device });
    return cached;
  }

  const preferred = getPreferredDevice();
  try {
    const loaded = await createPipeline(key, preferred, requestId);
    modelPipelines.set(key, loaded);
    post({ type: "loaded", requestId, modelKey: key, device: preferred });
    return loaded;
  } catch (gpuError) {
    if (preferred !== "webgpu") throw gpuError;
    post({
      type: "fallback",
      requestId,
      message: "WebGPU initialization failed. Trying the slower WASM backend.",
    });
    const loaded = await createPipeline(key, "wasm", requestId);
    modelPipelines.set(key, loaded);
    post({ type: "loaded", requestId, modelKey: key, device: "wasm" });
    return loaded;
  }
}

function generationText(
  result: TextGenerationOutput | TextGenerationOutput[],
): string {
  const first = result[0];
  const output = Array.isArray(first) ? first[0] : first;
  const generated = output?.generated_text;
  if (typeof generated === "string") return generated;
  const last = generated?.at(-1);
  if (!last) return "";
  if (typeof last.content === "string") return last.content;
  return last.content
    .map((part) =>
      typeof part === "object" &&
      part !== null &&
      "text" in part &&
      typeof part.text === "string"
        ? part.text
        : "",
    )
    .join("");
}

async function handle(request: Request) {
  const config = localModels[request.modelKey];
  try {
    if (request.action === "load") {
      await loadModel(request.modelKey, request.requestId);
      return;
    }

    const loaded = await loadModel(request.modelKey, request.requestId);
    if (request.action === "generate") {
      if (loaded.kind !== "text-generation") {
        throw new Error("This model does not support text generation.");
      }
      const streamer = new TextStreamer(loaded.model.tokenizer, {
        skip_prompt: true,
        skip_special_tokens: true,
        callback_function: (text) =>
          post({ type: "token", requestId: request.requestId, text }),
      });
      const result = await loaded.model(request.messages, {
        max_new_tokens: request.maxNewTokens,
        do_sample: true,
        temperature: 0.65,
        top_p: 0.9,
        repetition_penalty: 1.05,
        streamer,
      });
      post({
        type: "result",
        requestId: request.requestId,
        result: generationText(result),
        device: loaded.device,
      });
      return;
    }

    if (request.action === "translate") {
      if (loaded.kind !== "translation") {
        throw new Error("This model does not support translation.");
      }
      const result = await loaded.model(request.text, { max_new_tokens: 256 });
      post({
        type: "result",
        requestId: request.requestId,
        result: result[0]?.translation_text ?? "",
        device: loaded.device,
      });
      return;
    }

    if (loaded.kind !== "background-removal") {
      throw new Error("This model does not support portrait matting.");
    }
    const result = await loaded.model(request.image);
    const output = Array.isArray(result) ? result[0] : result;
    if (!output) throw new Error("The model returned no processed image.");
    const image = await output.toBlob("image/png");
    post({
      type: "result",
      requestId: request.requestId,
      result: image,
      device: loaded.device,
    });
  } catch (error) {
    post({
      type: "error",
      requestId: request.requestId,
      message:
        error instanceof Error
          ? error.message
          : `Unable to run ${config.id} in this browser.`,
    });
  }
}

workerScope.addEventListener("message", (event: MessageEvent<Request>) => {
  void handle(event.data);
});
