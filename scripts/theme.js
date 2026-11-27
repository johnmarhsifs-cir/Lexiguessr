(() => {
  const root = document.documentElement;
  let savedTheme = null;
  try {
    savedTheme = localStorage.getItem("theme");
  } catch {}

  if (savedTheme === "dark" || savedTheme === "light") {
    root.dataset.theme = savedTheme;
  } else {
    root.dataset.theme = window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  document.addEventListener("DOMContentLoaded", () => {
    const themeBtn = document.getElementById("theme-toggle");
    if (!themeBtn) return;

    themeBtn.textContent = root.dataset.theme === "dark" ? "Light Mode" : "Dark Mode";

    themeBtn.addEventListener("click", () => {
      const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
      root.dataset.theme = nextTheme;
      themeBtn.textContent = nextTheme === "dark" ? "Light Mode" : "Dark Mode";
      try {
        localStorage.setItem("theme", nextTheme);
      } catch {}
    });
  });
})();

// "Like I care! I'm the fairy who shall soon lord over Gensokyo! I can go anywhere and do anything I want!" -Cirno (HSiFS).
