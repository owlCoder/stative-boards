export const THEME_KEY = "sb-theme";

/** Runs before first paint so the page never flashes the wrong theme. */
export const themeInitScript = `try{var t=localStorage.getItem("${THEME_KEY}");var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}`;
