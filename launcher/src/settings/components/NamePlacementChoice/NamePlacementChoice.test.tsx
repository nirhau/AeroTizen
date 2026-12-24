import { fireEvent, render, screen } from "@testing-library/preact";
import { expect, test, vi } from "vitest";

import en from "../../../shared/i18n/en.json";
import { createNavigation } from "../../../shared/navigation/createNavigation";

import { NamePlacementChoice } from "./NamePlacementChoice";

const navigation = createNavigation(() => undefined);

vi.mock("../../hooks/useSettingsEnvironment", () => ({
  useSettingsEnvironment: () => ({ navigation }),
}));

vi.mock("../../../shared/i18n/useTranslation", () => ({
  useTranslation: () => ({ t: (key: keyof typeof en) => en[key] }),
}));

test("draws each name placement and offers no nameless option for small icons", () => {
  const onSelect = vi.fn();
  const { rerender } = render(<NamePlacementChoice value="none" compact={false} size="100" onSelect={onSelect} />);

  expect(screen.getByRole("button", { name: "None", pressed: true })).toBeDefined();
  fireEvent.click(screen.getByRole("button", { name: "Below the tile" }));
  expect(onSelect).toHaveBeenCalledExactlyOnceWith("below");

  rerender(<NamePlacementChoice value="inside" compact size="100" onSelect={onSelect} />);
  expect(screen.queryByRole("button", { name: "None" })).toBeNull();
  expect(screen.getByRole("button", { name: "On the tile", pressed: true })).toBeDefined();
});
