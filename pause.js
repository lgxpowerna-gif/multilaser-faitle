import { SITE_PAUSED, PAUSE_NOTICE } from "./site-config.js";

window.SITE_PAUSED = SITE_PAUSED;
window.PAUSE_NOTICE = PAUSE_NOTICE.fr;

function restoreOrdering() {
  document.documentElement.classList.add("site-open");
  document.querySelectorAll("[data-stripe-href]").forEach((el) => {
    if (!el.getAttribute("href")) el.setAttribute("href", el.getAttribute("data-stripe-href"));
  });
  document.querySelectorAll("form[data-order-action]").forEach((form) => {
    form.setAttribute("action", form.getAttribute("data-order-action"));
  });
}

function blockOrdering() {
  document.documentElement.classList.add("site-paused");
  document.querySelectorAll("a[href*='buy.stripe.com'], a[data-stripe-href]").forEach((el) => {
    el.removeAttribute("href");
    el.setAttribute("aria-disabled", "true");
  });
  document.addEventListener("click", (event) => {
    const el = event.target && event.target.closest && event.target.closest("a, button");
    if (!el) return;
    const href = (el.getAttribute("href") || "") + (el.getAttribute("data-stripe-href") || "");
    if (el.classList.contains("order-control") || el.closest(".order-control") || href.includes("buy.stripe.com")) {
      event.preventDefault();
      event.stopPropagation();
    }
  }, true);
  document.addEventListener("submit", (event) => {
    event.preventDefault();
    event.stopPropagation();
  }, true);
}

if (SITE_PAUSED) blockOrdering();
else restoreOrdering();
