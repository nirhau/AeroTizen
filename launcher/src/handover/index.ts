import type { LauncherHandover } from "./openStoredLauncher";
import { openStoredLauncher } from "./openStoredLauncher";

declare global {
  interface Window {
    AeroHandover?: LauncherHandover;
  }
}

// This classic bundle is the first script in the page.
if (import.meta.env.MODE !== "local-integration") {
  window.AeroHandover = openStoredLauncher(window);
}
