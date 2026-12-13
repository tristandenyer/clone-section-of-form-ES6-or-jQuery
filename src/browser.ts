/*
 * Entry point for the <script> build (dist/clone-form.iife.js).
 * Exposes window.CloneForm and sets up every [data-clone-group] when the page loads.
 */
import { autoInit, cloneGroup } from "./index";

declare global {
  interface Window {
    CloneForm: { autoInit: typeof autoInit; cloneGroup: typeof cloneGroup };
  }
}

window.CloneForm = { autoInit, cloneGroup };

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => autoInit());
} else {
  autoInit();
}
