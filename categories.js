/* GhanaMarket product categories enhancement.
 * Include this file after the existing inline application script in index.html.
 * Run categories.sql in the Supabase SQL editor before publishing.
 */
(function () {
  "use strict";

  const CATEGORIES = [
    "All categories",
    "Electronics & Gadgets",
    "Phones & Accessories",
    "Fashion & Clothing",
    "Home & Kitchen",
    "Beauty & Personal Care",
    "Food & Groceries",
    "Books & Stationery",
    "Sports & Outdoors",
    "Baby & Kids",
    "Automotive",
    "Other"
  ];

  function makeSelect(id, labelText) {
    const wrapper = document.createElement("label");
    wrapper.className = "category-field";
    wrapper.htmlFor = id;
    wrapper.append(document.createTextNode(labelText));

    const select = document.createElement("select");
    select.id = id;
    select.name = id;
    select.required = id === "productCategory";
    select.setAttribute("aria-label", labelText);

    CATEGORIES.slice(1).forEach((category) => {
      const option = document.createElement("option");
      option.value = category;
      option.textContent = category;
      select.appendChild(option);
    });

    wrapper.appendChild(select);
    return wrapper;
  }

  function addStyles() {
    const style = document.createElement("style");
    style.textContent = `
      .category-field { display:block; margin:12px 0; color:#334155; font-weight:600; }
      .category-field select { display:block; width:100%; margin-top:7px; padding:12px;
        border:1px solid #cbd5e1; border-radius:8px; background:#fff; font:inherit; }
      .category-toolbar { display:flex; flex-wrap:wrap; gap:9px; margin:0 0 22px; }
      .category-chip { border:1px solid #d5deea; border-radius:999px; padding:9px 15px;
        background:#fff; color:#24543a; cursor:pointer; font:600 14px Poppins,Arial,sans-serif; }
      .category-chip:hover,.category-chip[aria-pressed="true"] { background:#00843d; border-color:#00843d; color:#fff; }
      .product-category { display:inline-block; margin:0 0 10px; padding:4px 9px;
        border-radius:999px; background:#e6f5ec; color:#006b31; font-size:12px; font-weight:600; }
      @media (max-width:600px) { .category-toolbar { flex-wrap:nowrap; overflow-x:auto; padding-bottom:8px; } .category-chip { white-space:nowrap; } }
    `;
    document.head.appendChild(style);
  }

  function normalizeCategory(value) {
    return CATEGORIES.includes(value) && value !== "All categories" ? value : "Other";
  }

  function initializeCategoryFeature() {
    const products = document.getElementById("products");
    const dashboard = document.getElementById("sellerDashboard");
    if (!products || !dashboard) return;

    addStyles();

    // Seller category input: the Supabase insert hook below persists this value.
    const productName = document.getElementById("productName");
    if (productName && !document.getElementById("productCategory")) {
      productName.insertAdjacentElement("afterend", makeSelect("productCategory", "Product category"));
    }

    // Category chips for storefront browsing.
    const toolbar = document.createElement("nav");
    toolbar.className = "category-toolbar";
    toolbar.setAttribute("aria-label", "Filter products by category");
    const hero = document.querySelector(".hero");
    if (hero) hero.insertAdjacentElement("afterend", toolbar);

    let activeCategory = "All categories";
    CATEGORIES.forEach((category) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "category-chip";
      chip.textContent = category;
      chip.setAttribute("aria-pressed", String(category === activeCategory));
      chip.addEventListener("click", () => {
        activeCategory = category;
        toolbar.querySelectorAll(".category-chip").forEach((button) => {
          button.setAttribute("aria-pressed", String(button.textContent === category));
        });
        applyFilters();
      });
      toolbar.appendChild(chip);
    });

    function categoryForCard(card) {
      if (card.dataset.category) return normalizeCategory(card.dataset.category);
      // The original sample cards predate categories; classify them usefully.
      const name = (card.dataset.name || card.querySelector("h3")?.textContent || "").toLowerCase();
      if (/headphone|watch|speaker|camera|laptop|tablet|electronic|gadget/.test(name)) return "Electronics & Gadgets";
      if (/shoe|sneaker|shirt|dress|fashion|clothing/.test(name)) return "Fashion & Clothing";
      if (/backpack|bag|kitchen|home/.test(name)) return "Home & Kitchen";
      return "Other";
    }

    function decorateCards() {
      products.querySelectorAll(".product").forEach((card) => {
        const category = categoryForCard(card);
        card.dataset.category = category;
        const info = card.querySelector(".product-info");
        if (info && !info.querySelector(".product-category")) {
          const badge = document.createElement("span");
          badge.className = "product-category";
          badge.textContent = category;
          const title = info.querySelector("h3");
          if (title) title.insertAdjacentElement("afterend", badge);
          else info.prepend(badge);
        }
      });
    }

    function applyFilters() {
      decorateCards();
      const search = (document.getElementById("search")?.value || "").trim().toLowerCase();
      let visible = 0;
      products.querySelectorAll(".product").forEach((card) => {
        const matchesCategory = activeCategory === "All categories" || card.dataset.category === activeCategory;
        const matchesSearch = !search || (card.dataset.name || "").toLowerCase().includes(search)
          || (card.textContent || "").toLowerCase().includes(search);
        card.style.display = matchesCategory && matchesSearch ? "" : "none";
        if (matchesCategory && matchesSearch) visible += 1;
      });
      const noResults = document.getElementById("noResults");
      if (noResults) noResults.style.display = visible ? "none" : "block";
    }

    // Wrap search so category and text filters work together.
    if (typeof window.searchProducts === "function") {
      const originalSearch = window.searchProducts;
      window.searchProducts = function () {
        originalSearch();
        applyFilters();
      };
    }

    // Attach the category to product inserts while leaving the existing upload flow intact.
    if (window.supabaseClient && typeof window.supabaseClient.from === "function") {
      const originalFrom = window.supabaseClient.from.bind(window.supabaseClient);
      window.supabaseClient.from = function (table) {
        const builder = originalFrom(table);
        if (table !== "products" || !builder || typeof builder.insert !== "function") return builder;
        return new Proxy(builder, {
          get(target, property) {
            if (property === "insert") {
              return (values, options) => {
                const category = normalizeCategory(document.getElementById("productCategory")?.value);
                const rows = Array.isArray(values) ? values : [values];
                const categorized = rows.map((row) => ({ ...row, category }));
                return target.insert(categorized, options);
              };
            }
            const value = Reflect.get(target, property, target);
            return typeof value === "function" ? value.bind(target) : value;
          }
        });
      };
    }

    // Re-decorate cards when Supabase replaces the product list asynchronously.
    new MutationObserver(() => {
      decorateCards();
      applyFilters();
    }).observe(products, { childList: true });

    decorateCards();
    applyFilters();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeCategoryFeature, { once: true });
  } else {
    initializeCategoryFeature();
  }
})();
