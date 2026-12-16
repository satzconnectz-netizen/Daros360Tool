import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { GoogleAnalyticsConsent } from "./google-analytics-consent";

describe("Google Analytics consent", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it("does not load analytics unless the visitor allows it", async () => {
    render(<GoogleAnalyticsConsent />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Reject analytics" }),
    );

    expect(localStorage.getItem("daros-analytics-consent")).toBe("denied");
    await waitFor(() => {
      expect(
        document.querySelector('script[src*="googletagmanager.com/gtag/js"]'),
      ).not.toBeInTheDocument();
    });
  });

  it("persists an explicit allow choice and supports changing it", async () => {
    render(<GoogleAnalyticsConsent />);

    fireEvent.click(
      await screen.findByRole("button", { name: "Allow analytics" }),
    );
    expect(localStorage.getItem("daros-analytics-consent")).toBe("granted");

    fireEvent.click(screen.getByRole("button", { name: "Cookie settings" }));
    fireEvent.click(screen.getByRole("button", { name: "Reject analytics" }));
    expect(localStorage.getItem("daros-analytics-consent")).toBe("denied");
  });
});
