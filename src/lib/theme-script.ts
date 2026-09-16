/**
 * Runs inline in <head> (layout.tsx) to set <html data-theme> before first
 * paint. Hook-free on purpose so the server-component layout can import it.
 * Keep the resolution logic in step with resolve() in theme.ts.
 */
export const THEME_KEY = "mfg:theme";

export const THEME_SCRIPT = `(function(){try{var p=localStorage.getItem("${THEME_KEY}")||"system";var t=p==="system"?(window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"):p;document.documentElement.dataset.theme=t;}catch(e){document.documentElement.dataset.theme="dark";}})();`;
