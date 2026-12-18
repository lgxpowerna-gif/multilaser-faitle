import { SITE_PAUSED, PAUSE_NOTICE } from "./site-config.js";

window.SITE_PAUSED = SITE_PAUSED;
window.PAUSE_NOTICE = PAUSE_NOTICE.fr;

const PAUSE_UI = {
  fr: {
    kicker: "En pause",
    notice: PAUSE_NOTICE.fr,
    lead: "La vitrine reste ouverte. Prenez le temps de regarder les créations gravées au laser, sur bois de palettes revalorisé, faites à Mont-Laurier.",
    nav_home: "Créations",
    nav_files: "Fichiers",
    digital_note: "Les fichiers numériques restent en vente. Les créations en bois, elles, sont en pause.",
    digital_notice: "Les créations en bois sont en pause. Les fichiers de découpe laser, eux, restent en vente : téléchargement immédiat après le paiement.",
    sec_home: "Créations en bois",
    back: "Retour aux créations",
    showroom_back: "← Retour aux créations",
    cart_title: "Le panier est fermé",
    cart_cta: "Voir les créations",
    thanks_back: "Retour aux créations",
    showroom_home: "Créations",
  },
  en: {
    kicker: "Paused for now",
    notice: PAUSE_NOTICE.en,
    lead: "The showcase stays open. Take a look at the laser-engraved pieces, made in Mont-Laurier from reclaimed pallet wood.",
    nav_home: "Creations",
    nav_files: "Files",
    digital_note: "Digital files are still for sale. Wood creations are paused.",
    digital_notice: "Wood creations are paused. Laser cut files are still for sale: instant download after payment.",
    sec_home: "Wood creations",
    back: "Back to the creations",
    showroom_back: "← Back to the creations",
    cart_title: "The cart is closed",
    cart_cta: "See the creations",
    thanks_back: "Back to the creations",
    showroom_home: "Creations",
  },
  es: {
    kicker: "En pausa",
    notice: PAUSE_NOTICE.es,
    lead: "La vitrina sigue abierta. Tómese un momento para ver las creaciones grabadas con láser, en madera de palets revalorizada, hechas en Mont-Laurier.",
    nav_home: "Creaciones",
    nav_files: "Archivos",
    digital_note: "Los archivos digitales siguen a la venta. Las creaciones de madera están en pausa.",
    digital_notice: "Las creaciones de madera están en pausa. Los archivos de corte láser siguen a la venta: descarga inmediata tras el pago.",
    sec_home: "Creaciones de madera",
    back: "Volver a las creaciones",
    showroom_back: "← Volver a las creaciones",
    cart_title: "La cesta está cerrada",
    cart_cta: "Ver las creaciones",
    thanks_back: "Volver a las creaciones",
    showroom_home: "Creaciones",
  },
};

// Page des fichiers numériques : reste en vente même quand la boutique physique est en pause.
const DIGITAL_PAGE = /(^|\/)fichiers(\.html)?$/.test(location.pathname);

function pauseLang() {
  try {
    const code = localStorage.getItem("ml_lang") || "fr";
    return PAUSE_UI[code] ? code : "fr";
  } catch {
    return "fr";
  }
}

function applyPauseCopy(code) {
  const pack = PAUSE_UI[code] || PAUSE_UI.fr;
  window.PAUSE_NOTICE = pack.notice;
  document.querySelectorAll("[data-pause-notice]").forEach((el) => {
    el.textContent = DIGITAL_PAGE && pack.digital_notice ? pack.digital_notice : pack.notice;
  });
  if (DIGITAL_PAGE && pack.digital_note) {
    document.querySelectorAll("[data-pause-digital]").forEach((el) => {
      el.textContent = pack.digital_note;
    });
  }
  document.querySelectorAll("[data-pause-i18n]").forEach((el) => {
    const key = el.getAttribute("data-pause-i18n");
    if (pack[key]) el.textContent = pack[key];
  });
}

function restoreOrdering() {
  document.documentElement.classList.add("site-open");
  document.querySelectorAll("[data-stripe-href]").forEach((el) => {
    if (!el.getAttribute("href")) el.setAttribute("href", el.getAttribute("data-stripe-href"));
  });
  document.querySelectorAll("form[data-order-action]").forEach((form) => {
    form.setAttribute("action", form.getAttribute("data-order-action"));
  });
}

function blockOrdering(keepDigital) {
  document.documentElement.classList.add("site-paused");
  if (keepDigital) document.documentElement.classList.add("digital-open");
  document.querySelectorAll("a[href*='buy.stripe.com'], a[data-stripe-href]").forEach((el) => {
    if (keepDigital && el.closest(".dig-card") && el.hasAttribute("data-stripe-href")) {
      el.setAttribute("href", el.getAttribute("data-stripe-href"));
      el.removeAttribute("aria-disabled");
      return;
    }
    el.removeAttribute("href");
    el.setAttribute("aria-disabled", "true");
  });
  document.addEventListener("click", (event) => {
    const el = event.target && event.target.closest && event.target.closest("a, button");
    if (!el) return;
    const href = (el.getAttribute("href") || "") + (el.getAttribute("data-stripe-href") || "");
    if (keepDigital && el.closest(".dig-card") && (el.getAttribute("href") || "").includes("buy.stripe.com")) return;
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

if (SITE_PAUSED) {
  blockOrdering(DIGITAL_PAGE);
  applyPauseCopy(pauseLang());
  const previousSetLang = window.setLang;
  window.setLang = function (code) {
    if (typeof previousSetLang === "function") previousSetLang(code);
    applyPauseCopy(code);
  };
} else {
  restoreOrdering();
}
