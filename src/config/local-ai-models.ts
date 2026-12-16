export type LocalModelKey =
  "writer" | "code" | "en-fr" | "fr-en" | "portrait-cutout";

type LocalModel = {
  id: string;
  revision: string;
  pipeline: "text-generation" | "translation" | "background-removal";
  approximateDownload: string;
  license: string;
  licenseUrl: string;
  sourceUrl: string;
  language: string;
  limitations: string;
};

export const localModels: Record<LocalModelKey, LocalModel> = {
  writer: {
    id: "HuggingFaceTB/SmolLM2-360M-Instruct",
    revision: "a10cc1512eabd3dde888204e902eca88bddb4951",
    pipeline: "text-generation",
    approximateDownload: "About 273 MB with WebGPU; about 388 MB with WASM",
    license: "Apache-2.0",
    licenseUrl:
      "https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct/blob/main/LICENSE",
    sourceUrl: "https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct",
    language: "English",
    limitations:
      "Compact model; output may be incomplete or inaccurate. Not suitable for high-stakes advice or fact verification.",
  },
  code: {
    id: "onnx-community/Qwen2.5-Coder-0.5B-Instruct",
    revision: "604bb1988ff789d5024d589c63cf9ae81c0c8ab5",
    pipeline: "text-generation",
    approximateDownload: "About 555 MB with WebGPU; about 862 MB with WASM",
    license: "Apache-2.0 (derived from the Qwen2.5-Coder model)",
    licenseUrl:
      "https://huggingface.co/Qwen/Qwen2.5-Coder-0.5B-Instruct/blob/main/LICENSE",
    sourceUrl:
      "https://huggingface.co/onnx-community/Qwen2.5-Coder-0.5B-Instruct",
    language: "Primarily English prompts; code generation for common languages",
    limitations:
      "Large download and high memory demand. Generated code, SQL, and regular expressions may be incorrect or unsafe; review and test before use.",
  },
  "en-fr": {
    id: "Xenova/opus-mt-en-fr",
    revision: "28726206f80896b90035bd99cccd5cc1e151f916",
    pipeline: "translation",
    approximateDownload: "About 150 MB with WebGPU; about 275 MB with WASM",
    license: "Apache-2.0 (OPUS-MT model)",
    licenseUrl: "https://huggingface.co/Helsinki-NLP/opus-mt-en-fr",
    sourceUrl: "https://huggingface.co/Xenova/opus-mt-en-fr",
    language: "English to French",
    limitations:
      "Only English-to-French translation is supported by this model. Review translations, especially names and technical language.",
  },
  "fr-en": {
    id: "Xenova/opus-mt-fr-en",
    revision: "6b166a182780e118c997879d0ad5be4b53671644",
    pipeline: "translation",
    approximateDownload: "About 150 MB with WebGPU; about 275 MB with WASM",
    license: "Apache-2.0 (OPUS-MT model)",
    licenseUrl: "https://huggingface.co/Helsinki-NLP/opus-mt-fr-en",
    sourceUrl: "https://huggingface.co/Xenova/opus-mt-fr-en",
    language: "French to English",
    limitations:
      "Only French-to-English translation is supported by this model. Review translations, especially names and technical language.",
  },
  "portrait-cutout": {
    id: "Xenova/modnet",
    revision: "fa2fa546052fba4c08921230a26cc69a333fca12",
    pipeline: "background-removal",
    approximateDownload: "About 12 MB with WebGPU; about 23 MB with WASM",
    license: "Apache-2.0",
    licenseUrl: "https://huggingface.co/Xenova/modnet",
    sourceUrl: "https://huggingface.co/Xenova/modnet",
    language: "Portrait photos",
    limitations:
      "MODNet is designed for portrait matting. It may not cleanly separate products, animals, or complex scenes.",
  },
};

export function getTranslationModelKey(
  sourceLanguage: "en" | "fr",
  targetLanguage: "en" | "fr",
): "en-fr" | "fr-en" {
  if (sourceLanguage === targetLanguage) {
    throw new Error("Choose two different languages to translate.");
  }
  return sourceLanguage === "en" ? "en-fr" : "fr-en";
}
