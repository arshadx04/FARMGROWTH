import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import App from "./App";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("FARmgrowth App shell (Phase 1)", () => {
  it("shows connected status when /api/v1/health succeeds", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          status: "ok",
          service: "FARmgrowth API",
          version: "0.1.0",
          environment: "test",
          timestamp_utc: "2026-12-25T00:00:00Z",
          phase: "phase-1-foundation",
        }),
      }),
    );

    render(<App />);
    await waitFor(() => {
      expect(screen.getByText("Backend API Connected")).toBeInTheDocument();
    });
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(
      /Make your next\s+farm decision with confidence\./,
    );
  });

  it("shows unavailable state honestly when backend is offline", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Network error")));

    render(<App />);
    await waitFor(() => {
      expect(screen.getByText("Backend API Offline")).toBeInTheDocument();
    });
  });

  it("switches between English and Hindi and opens the crop recommendation prototype", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Offline")));

    render(<App />);
    fireEvent.click(screen.getByTestId("language-toggle"));
    expect(
      screen.getByRole("heading", { level: 2 }),
    ).toHaveTextContent(/अगला कृषि निर्णय\s+भरोसे के साथ लें।/);

    fireEvent.click(screen.getAllByText("फसल सुझाव")[0]);
    expect(screen.getByText("अपने खेत के लिए पारदर्शी फसल सुझाव देखने हेतु कुछ सरल प्रश्नों के उत्तर दें।")).toBeInTheDocument();
  });
});
