export type JsonTokenInputType = "auto" | "json" | "base64";
export type JsonTokenAction =
  "encode" | "decode" | "validate" | "format" | "minify";

type JsonTokenResult = {
  output: string;
  status: string;
};

function parseJson(input: string): unknown {
  if (!input.trim()) throw new Error("Enter JSON to process.");
  try {
    return JSON.parse(input);
  } catch (error) {
    const details =
      error instanceof Error ? ` ${error.message}` : " Check the JSON syntax.";
    throw new Error(`Invalid JSON.${details}`);
  }
}

function decodeBase64Text(input: string): string {
  const compact = input.replace(/\s+/g, "");
  if (!compact) throw new Error("Enter Base64 text to decode.");

  const hasPadding = compact.includes("=");
  const validPadded =
    /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)$/.test(
      compact,
    );
  const validUnpadded =
    !hasPadding && /^[A-Za-z0-9+/]+$/.test(compact) && compact.length % 4 !== 1;
  if (!validPadded && !validUnpadded) {
    throw new Error(
      "Invalid Base64. Use standard Base64 characters with valid padding.",
    );
  }

  const base64 = validUnpadded
    ? compact.padEnd(compact.length + ((4 - (compact.length % 4)) % 4), "=")
    : compact;
  let binary: string;
  try {
    binary = atob(base64);
  } catch {
    throw new Error(
      "Invalid Base64. Use standard Base64 characters with valid padding.",
    );
  }

  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("Decoded Base64 is not valid UTF-8 text.");
  }
}

function encodeUtf8Base64(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(
      ...bytes.subarray(offset, offset + chunkSize),
    );
  }
  return btoa(binary);
}

function resolveJsonSource(
  input: string,
  inputType: JsonTokenInputType,
): string {
  if (inputType === "json") {
    parseJson(input);
    return input;
  }
  if (inputType === "base64") {
    const decoded = decodeBase64Text(input);
    parseJson(decoded);
    return decoded;
  }

  try {
    parseJson(input);
    return input;
  } catch {
    try {
      const decoded = decodeBase64Text(input);
      parseJson(decoded);
      return decoded;
    } catch {
      throw new Error(
        "Auto-detect could not identify valid JSON or Base64 containing valid JSON.",
      );
    }
  }
}

export function detectJsonTokenInputType(
  input: string,
): "empty" | "json" | "base64" | "unknown" {
  if (!input.trim()) return "empty";
  try {
    parseJson(input);
    return "json";
  } catch {
    try {
      parseJson(decodeBase64Text(input));
      return "base64";
    } catch {
      return "unknown";
    }
  }
}

export function runJsonTokenAction(
  input: string,
  inputType: JsonTokenInputType,
  action: JsonTokenAction,
): JsonTokenResult {
  if (
    action === "encode" &&
    (inputType === "base64" ||
      (inputType === "auto" && detectJsonTokenInputType(input) === "base64"))
  ) {
    throw new Error("Choose JSON input to encode; this input is Base64.");
  }

  if (action === "decode") {
    if (inputType === "json") {
      throw new Error("Select Base64 or Auto-detect to decode a token.");
    }
    const decoded = decodeBase64Text(input);
    const value = parseJson(decoded);
    return {
      output: JSON.stringify(value, null, 2),
      status: "Decoded Base64 and validated the JSON.",
    };
  }

  const source = resolveJsonSource(input, inputType);
  const value = parseJson(source);

  switch (action) {
    case "encode":
      return {
        output: encodeUtf8Base64(source),
        status: "Validated JSON and encoded it as UTF-8 Base64.",
      };
    case "validate":
      return {
        output: JSON.stringify(value, null, 2),
        status: "Valid JSON.",
      };
    case "format":
      return {
        output: JSON.stringify(value, null, 2),
        status: "JSON pretty-printed.",
      };
    case "minify":
      return {
        output: JSON.stringify(value),
        status: "JSON minified.",
      };
  }
}
