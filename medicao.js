"use strict";

/*
  Medição de visitas com o Google Analytics 4.
  - Cole em measurementId o código que começa com "G-". Enquanto estiver
    vazio, este arquivo não faz nada e o aviso não aparece.
  - O Google só é carregado depois que a pessoa toca em "Aceitar".
  - Eventos enviados: clique_whatsapp e adicionar_ao_pedido.
*/
(() => {
  const measurementId = "";
  if (!/^G-[A-Z0-9]+$/.test(measurementId)) return;

  const storageKey = "atelier-medicao";
  let choice = "";
  try {
    choice = localStorage.getItem(storageKey) || "";
  } catch {
    // Sem armazenamento: o aviso volta a aparecer na próxima página.
  }
  let loaded = false;
  let notice = null;

  function gtag() {
    window.dataLayer.push(arguments);
  }

  function load() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    gtag("consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "granted",
    });
    gtag("js", new Date());
    gtag("config", measurementId);
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.append(script);
  }

  window.atelierMedir = (eventName, params = {}) => {
    if (loaded) gtag("event", eventName, params);
  };

  function choose(value) {
    const wasLoaded = loaded;
    choice = value;
    try {
      localStorage.setItem(storageKey, value);
    } catch {
      // A escolha vale só para esta página.
    }
    notice?.remove();
    notice = null;
    if (value === "sim") load();
    else if (wasLoaded) location.reload();
  }

  function showNotice() {
    if (notice) return;
    notice = document.createElement("section");
    notice.className = "measure-notice";
    notice.setAttribute("aria-label", "Aviso de cookies");
    const text = document.createElement("p");
    text.textContent =
      "Podemos usar cookies do Google Analytics para contar visitas e cliques e melhorar o site? Você pode recusar e usar tudo normalmente.";
    const actions = document.createElement("div");
    [["Recusar", "nao"], ["Aceitar", "sim"]].forEach(([label, value]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", () => choose(value));
      actions.append(button);
    });
    notice.append(text, actions);
    document.body.append(notice);
  }

  document.addEventListener("click", (event) => {
    const link = event.target.closest?.('a[href*="wa.me/"]');
    if (!link || link.classList.contains("is-disabled")) return;
    window.atelierMedir("clique_whatsapp", {
      tipo: link.id === "cart-checkout" ? "pedido" : "conversa",
      origem: window.atelierOrigem || "direto",
    });
  });

  const preferences = document.createElement("button");
  preferences.type = "button";
  preferences.className = "measure-preferences";
  preferences.textContent = "Preferências de cookies";
  preferences.addEventListener("click", showNotice);
  document.querySelector(".site-footer > a:last-child")?.before(preferences);

  if (choice === "sim") load();
  else if (choice !== "nao") showNotice();
})();
