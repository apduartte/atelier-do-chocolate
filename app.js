"use strict";

(() => {
  const phoneNumber = "5511930248429";
  // Atualize o ano e os prazos desta campanha somente neste objeto.
  const campaign = Object.freeze({
    year: "2026",
    deadlines: Object.freeze({
      largeOrders: "23/12",
      smallOrders: "23/12",
    }),
  });
  const campaignTitle = `Catálogo de Natal ${campaign.year}`;
  const storageKey = `atelier-natal-${campaign.year}-cart`;
  const cards = [...document.querySelectorAll(".product-card[data-option]")];
  const products = new Map(
    cards.map((card) => {
      const variantControl = card.querySelector("[data-product-variant]");
      return [
        card.dataset.option,
        {
          option: card.dataset.option,
          name: card.dataset.name,
          price: Number(card.dataset.price),
          image:
            card.querySelector("img")?.dataset.cartSrc ||
            card.querySelector("img")?.getAttribute("src") ||
            "",
          variantLabel: variantControl?.dataset.variantLabel || "",
          variants: variantControl
            ? [...variantControl.options].map((option) => option.value).filter(Boolean)
            : [],
        },
      ];
    }),
  );
  const dialog = document.getElementById("cart-dialog");
  const itemList = document.getElementById("cart-items");
  const emptyMessage = document.getElementById("cart-empty");
  const subtotalOutput = document.getElementById("cart-subtotal");
  const checkoutLink = document.getElementById("cart-checkout");
  const statusMessage = document.getElementById("cart-status");
  const choiceWarning = document.getElementById("cart-choice-warning");
  const cart = loadCart();

  function loadCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
      let savedEntries = [];
      if (Array.isArray(saved)) {
        savedEntries = saved;
      } else if (saved && typeof saved === "object") {
        savedEntries = Object.entries(saved).map(([option, quantity]) => ({
          option,
          quantity,
        }));
      }
      const loaded = [];

      savedEntries.forEach((entry) => {
        if (!entry || typeof entry !== "object") return;
        const option = String(entry.option || "");
        const product = products.get(option);
        const quantity = entry.quantity;
        if (!product || !Number.isInteger(quantity) || quantity <= 0) return;

        const variant = product.variants.includes(entry.variant) ? entry.variant : "";
        const existing = loaded.find(
          (item) => item.option === option && item.variant === variant,
        );
        if (existing) existing.quantity += quantity;
        else loaded.push({ option, variant, quantity });
      });

      return loaded;
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(cart));
    } catch {
      // The in-memory cart still works when local storage is unavailable.
    }
  }

  function money(value) {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(value);
  }

  function updateCampaignContent() {
    const pageTitle = `Chocolates artesanais de Natal ${campaign.year} | Atelier do Chocolate`;
    document.title = pageTitle;

    const metadata = [
      [
        'meta[name="description"]',
        `Catálogo de Natal ${campaign.year} do Atelier do Chocolate, com barras e kits artesanais sob encomenda em São Paulo e ABC Paulista. Veja 11 opções e peça pelo WhatsApp.`,
      ],
      ['meta[property="og:title"]', pageTitle],
      [
        'meta[property="og:description"]',
        `Conheça 11 chocolates e kits artesanais de Natal, sob encomenda em São Paulo e ABC Paulista. Consulte preços e peça pelo WhatsApp.`,
      ],
    ];
    metadata.forEach(([selector, content]) => {
      const element = document.querySelector(selector);
      if (element) element.setAttribute("content", content);
    });

    document.querySelectorAll("[data-campaign-title]").forEach((element) => {
      element.textContent = campaignTitle;
    });
    document.querySelectorAll("[data-campaign-year]").forEach((element) => {
      element.textContent = ` · ${campaign.year}`;
    });

    const { largeOrders, smallOrders } = campaign.deadlines;
    const deadlineText =
      largeOrders === smallOrders
        ? `Encomendas até ${smallOrders}.`
        : `Pedidos grandes até ${largeOrders} e pedidos menores até ${smallOrders}.`;
    document.querySelectorAll("[data-campaign-deadlines]").forEach((element) => {
      element.textContent = deadlineText;
    });

    const structuredData = document.querySelector('script[type="application/ld+json"]');
    if (structuredData) {
      try {
        const storeData = JSON.parse(structuredData.textContent);
        storeData.description = `Chocolates artesanais e presentes do catálogo de Natal ${campaign.year}, sob encomenda em São Paulo e no ABC Paulista.`;
        structuredData.textContent = JSON.stringify(storeData);
      } catch {
        // Keep the static structured data if it cannot be parsed.
      }
    }
  }

  function makeButton(label, visibleText, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "quantity-button";
    button.dataset.cartAction = action;
    button.setAttribute("aria-label", label);
    button.textContent = visibleText;
    return button;
  }

  function whatsappUrl(message) {
    return `https://wa.me/${phoneNumber}?${new URLSearchParams({ text: message })}`;
  }

  function orderMessage() {
    const messageLines = [
      `Olá, Graça! Gostaria de fazer este pedido do ${campaignTitle}:`,
    ];
    if (window.atelierOrigem) messageLines.push(`Vi no: ${window.atelierOrigem}`);
    let subtotal = 0;

    cart.forEach(({ option, variant, quantity }) => {
      const product = products.get(option);
      if (!product) return;
      const lineTotal = product.price * quantity;
      subtotal += lineTotal;
      const choice = variant ? ` (${product.variantLabel}: ${variant})` : "";
      messageLines.push(
        `Opção ${option} — ${product.name}${choice}: ${quantity} x ${money(product.price)} = ${money(lineTotal)}`,
      );
    });

    messageLines.push(
      `Subtotal dos produtos: ${money(subtotal)}`,
      "Por favor, confirme disponibilidade, prazo, entrega ou retirada e formas de pagamento.",
    );
    return messageLines.join("\n");
  }

  function renderCart() {
    itemList.replaceChildren();
    const entries = cart.filter(
      ({ option, quantity }) => products.has(option) && quantity > 0,
    );
    const count = entries.reduce((total, { quantity }) => total + quantity, 0);
    let subtotal = 0;

    document.querySelectorAll("[data-cart-count]").forEach((node) => {
      node.textContent = String(count);
    });
    document.querySelectorAll("[data-open-cart]").forEach((button) => {
      button.setAttribute(
        "aria-label",
        count === 1 ? "Abrir meu pedido, 1 item" : `Abrir meu pedido, ${count} itens`,
      );
    });

    emptyMessage.hidden = entries.length > 0;
    itemList.hidden = entries.length === 0;

    entries.forEach(({ option, variant, quantity }) => {
      const product = products.get(option);
      const lineTotal = product.price * quantity;
      subtotal += lineTotal;

      const row = document.createElement("article");
      row.className = "cart-line";
      row.dataset.option = option;
      row.dataset.variant = variant;

      const image = document.createElement("img");
      image.className = "cart-line-image";
      image.src = product.image;
      image.alt = "";
      image.loading = "lazy";

      const info = document.createElement("div");
      info.className = "cart-line-info";
      const optionLabel = document.createElement("span");
      optionLabel.className = "cart-line-option";
      optionLabel.textContent = `OPÇÃO ${option}`;
      const name = document.createElement("h3");
      name.textContent = product.name;
      const unitPrice = document.createElement("span");
      unitPrice.className = "cart-line-unit";
      unitPrice.textContent = `${money(product.price)} cada`;
      info.append(optionLabel, name, unitPrice);

      if (product.variants.length) {
        const choiceLabel = document.createElement("label");
        choiceLabel.className = "cart-line-choice";
        const choiceName = document.createElement("span");
        choiceName.textContent = product.variantLabel;
        const choiceSelect = document.createElement("select");
        choiceSelect.className = "cart-variant-select";
        choiceSelect.dataset.cartVariant = "";
        choiceSelect.required = true;
        choiceSelect.setAttribute(
          "aria-label",
          `${product.variantLabel} para ${product.name}`,
        );

        const placeholder = document.createElement("option");
        placeholder.value = "";
        placeholder.textContent = "Selecione uma opção";
        choiceSelect.append(placeholder);
        product.variants.forEach((variantOption) => {
          const optionNode = document.createElement("option");
          optionNode.value = variantOption;
          optionNode.textContent = variantOption;
          choiceSelect.append(optionNode);
        });
        choiceSelect.value = variant;
        choiceLabel.append(choiceName, choiceSelect);
        info.append(choiceLabel);
      }

      const controls = document.createElement("div");
      controls.className = "cart-line-controls";
      controls.append(
        makeButton(`Diminuir quantidade de ${product.name}`, "−", "decrease"),
      );
      const quantityLabel = document.createElement("span");
      quantityLabel.className = "quantity-value";
      quantityLabel.setAttribute("aria-label", `Quantidade: ${quantity}`);
      quantityLabel.textContent = String(quantity);
      controls.append(
        quantityLabel,
        makeButton(`Aumentar quantidade de ${product.name}`, "+", "increase"),
      );

      const amount = document.createElement("strong");
      amount.className = "cart-line-total";
      amount.textContent = money(lineTotal);
      const removeButton = document.createElement("button");
      removeButton.type = "button";
      removeButton.className = "cart-remove";
      removeButton.dataset.cartAction = "remove";
      removeButton.textContent = "Remover";
      removeButton.setAttribute("aria-label", `Remover ${product.name} do pedido`);

      const details = document.createElement("div");
      details.className = "cart-line-details";
      details.append(controls, amount, removeButton);
      row.append(image, info, details);
      itemList.append(row);
    });

    subtotalOutput.textContent = money(subtotal);
    const hasMissingChoice = entries.some(({ option, variant }) => {
      const product = products.get(option);
      return product.variants.length > 0 && !product.variants.includes(variant);
    });
    choiceWarning.hidden = !hasMissingChoice;

    if (entries.length && !hasMissingChoice) {
      checkoutLink.href = whatsappUrl(orderMessage());
      checkoutLink.classList.remove("is-disabled");
      checkoutLink.removeAttribute("aria-disabled");
      checkoutLink.removeAttribute("tabindex");
      delete checkoutLink.dataset.disabledReason;
    } else {
      checkoutLink.href = "#";
      checkoutLink.classList.add("is-disabled");
      checkoutLink.setAttribute("aria-disabled", "true");
      checkoutLink.tabIndex = -1;
      checkoutLink.dataset.disabledReason = hasMissingChoice ? "choice" : "empty";
    }
  }

  document.querySelectorAll("[data-product-order]").forEach((oldLink) => {
    const card = oldLink.closest(".product-card[data-option]");
    if (!card) return;
    const addButton = document.createElement("button");
    addButton.type = "button";
    addButton.className = oldLink.className;
    addButton.dataset.addToCart = "";
    addButton.textContent = "Adicionar ao pedido +";
    addButton.setAttribute("aria-label", `Adicionar ${card.dataset.name} ao pedido`);
    oldLink.replaceWith(addButton);
  });

  document.querySelectorAll("[data-add-to-cart]").forEach((button) => {
    button.addEventListener("click", () => {
      const card = button.closest(".product-card[data-option]");
      if (!card || !products.has(card.dataset.option)) return;
      const option = card.dataset.option;
      const product = products.get(option);
      const variantControl = card.querySelector("[data-product-variant]");
      const variant = variantControl?.value || "";
      if (product.variants.length && !product.variants.includes(variant)) {
        variantControl.focus();
        variantControl.reportValidity();
        statusMessage.textContent = `Escolha ${product.variantLabel.toLowerCase()} antes de adicionar ${product.name} ao pedido.`;
        return;
      }

      const existing = cart.find(
        (item) => item.option === option && item.variant === variant,
      );
      if (existing) existing.quantity += 1;
      else cart.push({ option, variant, quantity: 1 });
      saveCart();
      renderCart();
      const choice = variant ? `, ${product.variantLabel.toLowerCase()}: ${variant}` : "";
      statusMessage.textContent = `${product.name}${choice} adicionado ao pedido.`;
    });
  });

  itemList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-cart-action]");
    const row = button?.closest(".cart-line[data-option]");
    if (!button || !row) return;

    const item = cart.find(
      (entry) =>
        entry.option === row.dataset.option && entry.variant === row.dataset.variant,
    );
    if (!item) return;

    if (button.dataset.cartAction === "increase") {
      item.quantity += 1;
    } else if (button.dataset.cartAction === "decrease") {
      if (item.quantity <= 1) cart.splice(cart.indexOf(item), 1);
      else item.quantity -= 1;
    } else if (button.dataset.cartAction === "remove") {
      cart.splice(cart.indexOf(item), 1);
    }

    saveCart();
    renderCart();
  });

  itemList.addEventListener("change", (event) => {
    const select = event.target.closest("[data-cart-variant]");
    const row = select?.closest(".cart-line[data-option]");
    if (!select || !row) return;

    const item = cart.find(
      (entry) =>
        entry.option === row.dataset.option && entry.variant === row.dataset.variant,
    );
    const product = products.get(row.dataset.option);
    if (!item || !product) return;

    const variant = select.value;
    if (variant && !product.variants.includes(variant)) return;
    const existing = cart.find(
      (entry) =>
        entry !== item && entry.option === item.option && entry.variant === variant,
    );
    if (existing) {
      existing.quantity += item.quantity;
      cart.splice(cart.indexOf(item), 1);
    } else {
      item.variant = variant;
    }

    saveCart();
    renderCart();
  });

  document.querySelectorAll("[data-open-cart]").forEach((button) => {
    button.addEventListener("click", () => {
      if (typeof dialog.showModal === "function" && !dialog.open) dialog.showModal();
    });
  });

  document.querySelectorAll("[data-close-cart]").forEach((button) => {
    button.addEventListener("click", () => dialog.close());
  });

  document.querySelector("[data-clear-cart]")?.addEventListener("click", () => {
    cart.length = 0;
    saveCart();
    renderCart();
    statusMessage.textContent = "Pedido limpo.";
  });

  checkoutLink.addEventListener("click", (event) => {
    if (checkoutLink.getAttribute("aria-disabled") === "true") {
      event.preventDefault();
      if (checkoutLink.dataset.disabledReason === "choice") {
        statusMessage.textContent = "Escolha a versão ou o recheio de cada produto antes de enviar o pedido.";
        const incompleteSelect = itemList.querySelector("[data-cart-variant]:invalid");
        incompleteSelect?.focus();
        incompleteSelect?.reportValidity();
      } else {
        statusMessage.textContent = "Adicione um produto antes de enviar o pedido.";
      }
    }
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  document.querySelectorAll("[data-whatsapp-generic]").forEach((link) => {
    const origin = window.atelierOrigem ? ` (Vi no ${window.atelierOrigem})` : "";
    link.href = whatsappUrl(
      `Olá! Gostaria de fazer uma encomenda do ${campaignTitle} do Atelier do Chocolate.${origin}`,
    );
  });

  updateCampaignContent();
  renderCart();
})();
