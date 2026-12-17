import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { JsonTokenDebugger } from "./json-token-debugger";

describe("JSON Token Debugger interface", () => {
  afterEach(cleanup);

  it("copies output, swaps the editors, and clears both panels", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<JsonTokenDebugger />);

    const input = screen.getByRole("textbox", { name: "Input" });
    fireEvent.change(input, { target: { value: '{"key":"value"}' } });
    await user.click(screen.getByRole("button", { name: "Pretty Print" }));
    expect(screen.getByText("JSON pretty-printed.")).toBeInTheDocument();
    expect(screen.getByLabelText("Output").textContent).toBe(
      '{\n  "key": "value"\n}',
    );

    await user.click(screen.getByRole("button", { name: "Copy output" }));
    expect(writeText).toHaveBeenCalledWith('{\n  "key": "value"\n}');

    await user.click(
      screen.getByRole("button", { name: "Swap input and output" }),
    );
    expect(input).toHaveValue('{\n  "key": "value"\n}');
    expect(screen.getByLabelText("Output").textContent).toBe('{"key":"value"}');
    expect(screen.getByLabelText("Input type")).toHaveValue("auto");

    await user.click(
      screen.getByRole("button", { name: "Clear input and output" }),
    );
    expect(input).toHaveValue("");
    expect(screen.getByLabelText("Output").textContent).toBe(
      "Your result will appear here.",
    );
  });

  it("retains responsive and light/dark editor styling", () => {
    render(<JsonTokenDebugger />);
    const input = screen.getByRole("textbox", { name: "Input" });
    expect(input.className).toContain("dark:bg-slate-950");
    expect(screen.getByLabelText("Output").className).toContain(
      "dark:bg-slate-950",
    );
    expect(input.parentElement?.parentElement?.className).toContain(
      "md:grid-cols-2",
    );
  });
});
