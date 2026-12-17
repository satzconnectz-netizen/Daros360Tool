import { describe, expect, it } from "vitest";
import {
  detectJsonTokenInputType,
  runJsonTokenAction,
} from "./json-token-debugger";

describe("JSON Token Debugger utilities", () => {
  it("encodes and decodes validated JSON with Unicode and emoji", () => {
    const source = '{"message":"Hello, 🌍 — café"}';
    const encoded = runJsonTokenAction(source, "json", "encode").output;

    expect(runJsonTokenAction(encoded, "base64", "decode").output).toBe(
      JSON.stringify(JSON.parse(source), null, 2),
    );
    expect(detectJsonTokenInputType(encoded)).toBe("base64");
  });

  it("validates, pretty-prints, and minifies JSON", () => {
    const source = '{"items":[1,{"ok":true}]}';

    expect(runJsonTokenAction(source, "auto", "validate").status).toBe(
      "Valid JSON.",
    );
    expect(runJsonTokenAction(source, "json", "format").output).toBe(
      JSON.stringify(JSON.parse(source), null, 2),
    );
    expect(runJsonTokenAction(source, "json", "minify").output).toBe(source);
  });

  it("rejects malformed JSON, Base64, and decoded non-JSON content", () => {
    expect(() => runJsonTokenAction('{"invalid":}', "json", "encode")).toThrow(
      /Invalid JSON/,
    );
    expect(() => runJsonTokenAction("%%%=", "base64", "decode")).toThrow(
      /Invalid Base64/,
    );
    expect(() =>
      runJsonTokenAction("bm90IGpzb24=", "base64", "decode"),
    ).toThrow(/Invalid JSON/);
    expect(() => runJsonTokenAction("e30=", "auto", "encode")).toThrow(
      /input is Base64/,
    );
  });

  it("encodes and decodes large JSON strings without argument-size failures", () => {
    const source = JSON.stringify({ value: "🚀".repeat(150_000) });
    const encoded = runJsonTokenAction(source, "json", "encode").output;

    expect(runJsonTokenAction(encoded, "base64", "decode").output).toBe(
      JSON.stringify(JSON.parse(source), null, 2),
    );
  });
});
