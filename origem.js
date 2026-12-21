"use strict";

/*
  Origem do visitante e evento de contato.
  - Lê ?utm_source= do link (ex.: ?utm_source=instagram) ou, sem ele, o site
    de onde a pessoa veio; guarda durante a visita.
  - Acrescenta "(Vi no Instagram)" às mensagens prontas dos links wa.me desta
    página. O carrinho (app.js) usa window.atelierOrigem na própria mensagem.
  - Quando o Pixel da Meta estiver instalado, registra "Contact" a cada clique
    num link do WhatsApp. Sem Pixel, não faz nada.
*/
(() => {
  const names = {
    instagram: "Instagram",
    ig: "Instagram",
    facebook: "Facebook",
    fb: "Facebook",
    whatsapp: "WhatsApp",
    wa: "WhatsApp",
    google: "Google",
    tiktok: "TikTok",
  };

  let source = "";
  try {
    const fromUrl = new URLSearchParams(location.search).get("utm_source");
    if (fromUrl) {
      source = fromUrl.toLowerCase();
      sessionStorage.setItem("origem", source);
    } else {
      source = sessionStorage.getItem("origem") || "";
    }
  } catch {
    // sessionStorage indisponível: segue só com o referrer.
  }

  if (!source) {
    const referrer = document.referrer || "";
    if (/instagram\.com/.test(referrer)) source = "instagram";
    else if (/facebook\.com|fb\.me/.test(referrer)) source = "facebook";
    else if (/google\./.test(referrer)) source = "google";
  }

  const name = names[source] || "";
  window.atelierOrigem = name;

  if (name) {
    document.querySelectorAll('a[href*="wa.me/"]').forEach((link) => {
      const url = new URL(link.href);
      const text = url.searchParams.get("text");
      if (!text || text.includes("Vi no ")) return;
      url.searchParams.set("text", `${text} (Vi no ${name})`);
      link.href = url.toString();
    });
  }

  window.atelierContato = () => {
    if (typeof window.fbq === "function") {
      window.fbq("track", "Contact", { origem: name || "direto" });
    }
  };

  document.addEventListener("click", (event) => {
    const link = event.target.closest?.('a[href*="wa.me/"]');
    if (link && !link.classList.contains("is-disabled")) window.atelierContato();
  });
})();
