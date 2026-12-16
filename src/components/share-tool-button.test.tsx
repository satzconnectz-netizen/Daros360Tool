import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ShareToolButton } from "./share-tool-button";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("ShareToolButton", () => {
  it("uses the native share dialog and shares the clean page URL", async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("navigator", { share });
    window.history.pushState(
      {},
      "",
      "/tools/developer/json-formatter?private=value",
    );

    render(
      <ShareToolButton
        toolName="JSON Formatter"
        description="Format JSON in your browser."
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Share JSON Formatter" }),
    );

    await waitFor(() => expect(share).toHaveBeenCalledOnce());
    expect(share).toHaveBeenCalledWith({
      title: "JSON Formatter",
      text: "Format JSON in your browser.",
      url: "http://localhost:3000/tools/developer/json-formatter",
    });
    expect(screen.getByRole("status")).toHaveTextContent("Tool shared.");
  });

  it("copies the page URL when native sharing is unavailable", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    window.history.pushState(
      {},
      "",
      "/tools/developer/json-formatter?private=value",
    );
    vi.stubGlobal("navigator", {
      clipboard: { writeText },
      share: undefined,
    });

    render(
      <ShareToolButton
        toolName="JSON Formatter"
        description="Format JSON in your browser."
      />,
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Share JSON Formatter" }),
    );

    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        `${window.location.origin}/tools/developer/json-formatter`,
      ),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Tool link copied.");
  });
});
