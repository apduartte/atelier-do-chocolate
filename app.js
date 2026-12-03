"use strict";

(() => {
  const phoneNumber = "5511930248429";
  const formatPrice = (value) =>
    new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);

  const createWhatsAppUrl = (message) => {
    const query = new URLSearchParams({ text: message });
    return `https://wa.me/${phoneNumber}?${query.toString()}`;
  };

  document.querySelectorAll("[data-product-order]").forEach((link) => {
    const card = link.closest("[data-option]");
    if (!card) return;

    const option = card.dataset.option;
    const name = card.dataset.name;
    const price = Number(card.dataset.price);
    const message = `Olá! Gostaria de encomendar a Opção ${option} — ${name}, do Catálogo de Natal 2026. Valor indicado: ${formatPrice(price)}.`;

    link.href = createWhatsAppUrl(message);
    link.setAttribute(
      "aria-label",
      `Encomendar opção ${option}, ${name}, por ${formatPrice(price)} pelo WhatsApp`,
    );
  });

  const generalMessage =
    "Olá! Gostaria de fazer uma encomenda do Catálogo de Natal 2026 do Atelier do Chocolate.";
  document.querySelectorAll("[data-whatsapp-generic]").forEach((link) => {
    link.href = createWhatsAppUrl(generalMessage);
  });
})();
