"use strict";

(() => {
  const phoneNumber = "5511930248429";
  const storageKey = "atelier-natal-2026-cart";
  const cards = [...document.querySelectorAll(".product-card[data-option]")];
  const products = new Map(
    cards.map((card) => [
      card.dataset.option,
      {
        option: card.dataset.option,
        name: card.dataset.name,
        price: Number(card.dataset.price),
        image: card.querySelector("img")?.getAttribute("src") || "",
      },
    ]),
  );
  const dialog = document.getElementById("cart-dialog");
  const itemList = document.getElementById("cart-items");
  const emptyMessage = document.getElementById("cart-empty");
  const subtotalOutput = document.getElementById("cart-subtotal");
  const checkoutLink = document.getElementById("cart-checkout");
  const statusMessage = document.getElementById("cart-status");
  const cart = loadCart();

  function loadCart() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
      return Object.fromEntries(
        Object.entries(saved).filter(
          ([option, quantity]) =>
            products.has(option) && Number.isInteger(quantity) && quantity > 0,
        ),
      );
    } catch {
      return {};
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
      "Olá, Graça! Gostaria de fazer este pedido do Catálogo de Natal 2026:",
    ];
    let subtotal = 0;

    Object.entries(cart).forEach(([option, quantity]) => {
      const product = products.get(option);
      if (!product) return;
      const lineTotal = product.price * quantity;
      subtotal += lineTotal;
      messageLines.push(
        `Opção ${option} — ${product.name}: ${quantity} x ${money(product.price)} = ${money(lineTotal)}`,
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
    const entries = Object.entries(cart).filter(
      ([option, quantity]) => products.has(option) && quantity > 0,
    );
    const count = entries.reduce((total, [, quantity]) => total + quantity, 0);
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

    entries.forEach(([option, quantity]) => {
      const product = products.get(option);
      const lineTotal = product.price * quantity;
      subtotal += lineTotal;

      const row = document.createElement("article");
      row.className = "cart-line";
      row.dataset.option = option;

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
    if (entries.length) {
      checkoutLink.href = whatsappUrl(orderMessage());
      checkoutLink.classList.remove("is-disabled");
      checkoutLink.removeAttribute("aria-disabled");
      checkoutLink.removeAttribute("tabindex");
    } else {
      checkoutLink.href = "#";
      checkoutLink.classList.add("is-disabled");
      checkoutLink.setAttribute("aria-disabled", "true");
      checkoutLink.tabIndex = -1;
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
      cart[option] = (cart[option] || 0) + 1;
      saveCart();
      renderCart();
      statusMessage.textContent = `${products.get(option).name} adicionado ao pedido.`;
    });
  });

  itemList.addEventListener("click", (event) => {
    const button = event.target.closest("[data-cart-action]");
    const row = button?.closest(".cart-line[data-option]");
    if (!button || !row) return;

    const option = row.dataset.option;
    if (button.dataset.cartAction === "increase") {
      cart[option] = (cart[option] || 0) + 1;
    } else if (button.dataset.cartAction === "decrease") {
      if (cart[option] <= 1) delete cart[option];
      else cart[option] -= 1;
    } else if (button.dataset.cartAction === "remove") {
      delete cart[option];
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
    Object.keys(cart).forEach((option) => delete cart[option]);
    saveCart();
    renderCart();
    statusMessage.textContent = "Pedido limpo.";
  });

  checkoutLink.addEventListener("click", (event) => {
    if (checkoutLink.getAttribute("aria-disabled") === "true") {
      event.preventDefault();
      statusMessage.textContent = "Adicione um produto antes de enviar o pedido.";
    }
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  document.querySelectorAll("[data-whatsapp-generic]").forEach((link) => {
    link.href = whatsappUrl(
      "Olá! Gostaria de fazer uma encomenda do Catálogo de Natal 2026 do Atelier do Chocolate.",
    );
  });

  renderCart();
})();
