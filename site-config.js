// Interrupteur unique de la boutique MultiLaser Créations.
// true  = activités en pause : aucune commande et aucun paiement.
// false = boutique ouverte. Les boutons, formulaires et liens Stripe
//         redeviennent actifs sans toucher au catalogue.
export const SITE_PAUSED = true;

export const PAUSE_NOTICE = {
  fr: "Nos activités sont à l'arrêt pour le moment. Nous n'acceptons plus de commandes. Merci à tous pour votre soutien!",
  en: "Our activities are paused for the moment. We are no longer accepting orders. Thank you all for your support!",
  es: "Nuestras actividades están en pausa por el momento. Ya no aceptamos pedidos. ¡Gracias a todos por su apoyo!",
};
