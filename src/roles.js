// The role buttons on the Try page swap one picture. The pictures load when the section is near.
const shot = document.querySelector(".role-shot"), picks = [...document.querySelectorAll("[data-role]")];
const source = (pick) => `./try/roles/${pick.dataset.role}.webp`;
new IntersectionObserver((seen, watch) => {
  if (!seen.some((s) => s.isIntersecting)) return;
  watch.disconnect();
  for (const pick of picks) new Image().src = source(pick);
}, { rootMargin: "400px" }).observe(shot);
for (const pick of picks) pick.addEventListener("click", () => {
  for (const other of picks) other.setAttribute("aria-pressed", String(other === pick));
  shot.src = source(pick); shot.alt = pick.dataset.alt;
});
