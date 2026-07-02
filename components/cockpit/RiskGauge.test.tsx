import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { RiskGauge } from "./RiskGauge";

describe("RiskGauge", () => {
  it("exposes the score as an accessible meter", () => {
    render(<RiskGauge score={88} />);
    const meter = screen.getByRole("meter");
    expect(meter).toHaveAttribute("aria-valuenow", "88");
    expect(meter).toHaveAttribute("aria-valuemin", "0");
    expect(meter).toHaveAttribute("aria-valuemax", "100");
  });

  it("announces the risk band in the label", () => {
    render(<RiskGauge score={72} />);
    expect(screen.getByRole("meter")).toHaveAccessibleName(/high risk/i);
  });

  it("labels a critical-band score as critical", () => {
    render(<RiskGauge score={88} />);
    expect(screen.getByRole("meter")).toHaveAccessibleName(/critical/i);
  });

  it("announces a low-risk call as low risk", () => {
    render(<RiskGauge score={11} />);
    expect(screen.getByRole("meter")).toHaveAccessibleName(/low risk/i);
  });

  it("flags synthetic voice when a deepfake is suspected", () => {
    render(<RiskGauge score={93} deepfakeSuspected />);
    expect(screen.getByRole("meter")).toHaveAccessibleName(/synthetic voice/i);
    expect(screen.getByText(/synthetic voice suspected/i)).toBeInTheDocument();
  });

  it("clamps out-of-range scores", () => {
    render(<RiskGauge score={150} />);
    expect(screen.getByRole("meter")).toHaveAttribute("aria-valuenow", "100");
  });
});
