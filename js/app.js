// Abay Books - Main Application Controller

function escapeHtml(str) {
  if (str == null) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

class AbayStoreApp {
  constructor() {
    this.books = [];
    this.cart = [];
    this.currentCategory = "all";
    this.searchQuery = "";
    this.sortBy = "featured";
    this.activeBookModal = null;

    this.init();
  }

  init() {
    this.loadBooks();
    this.loadCart();
    this.initSubCities();
    this.bindEvents();
    this.bindSyncEvents();

    // Initial UI render
    i18n.updateDOM();
    this.renderCatalog();
    this.updateCartUI();
  }

  async loadBooks() {
    const savedCustomBooks = JSON.parse(localStorage.getItem("abay_custom_books") || "[]");
    this.books = [...INITIAL_BOOKS, ...savedCustomBooks];
    await this.syncFromServer(savedCustomBooks);
  }

  bindSyncEvents() {
    // Re-sync the catalog whenever the tab is shown/focused so books added or
    // approved through the admin panel appear without a hard page reload.
    window.addEventListener("pageshow", () => {
      this.syncFromServer(JSON.parse(localStorage.getItem("abay_custom_books") || "[]"));
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") {
        this.syncFromServer(JSON.parse(localStorage.getItem("abay_custom_books") || "[]"));
      }
    });
  }

  async syncFromServer(savedCustomBooks) {
    if (!window.abayApi || typeof window.abayApi.getApprovedBooks !== "function") return;

    let result;
    try {
      result = await window.abayApi.getApprovedBooks();
    } catch (e) {
      console.warn("[App] Could not sync approved books from server:", e);
      this.notifyOfflineOnce();
      return;
    }

    if (result && result.online) {
      // The database is the single source of truth when the server is reachable.
      // Local-only community books (submitted while offline, never synced) are kept,
      // and the static INITIAL_BOOKS are intentionally NOT force-merged so that
      // admin edits/deletes propagate to the storefront.
      const map = new Map();
      (result.books || []).forEach(b => map.set(b.id, b));
      (savedCustomBooks || []).forEach(b => {
        if (!map.has(b.id)) map.set(b.id, b);
      });
      this.books = Array.from(map.values());
      this.renderCatalog();
    } else {
      console.warn("[App] Server offline — showing locally cached catalog.");
      this.notifyOfflineOnce();
    }
  }

  notifyOfflineOnce() {
    if (this._offlineNotified) return;
    this._offlineNotified = true;
    const isAm = i18n && typeof i18n.getLang === "function" && i18n.getLang() === "am";
    this.showToast(
      isAm
        ? "⚠️ የሰርቨር ማስተካከያ ስለሌለ የዳታቤዝ መጻሕፍት አይታዩም። (መደብሩ በአካባቢው ካታሎግ እየሰራ ነው)"
        : "⚠️ Offline mode: database books (admin additions) are not synced. Showing local catalog."
    );
  }

  /**
   * Remove a locally-stored (offline) community book once it has been
   * successfully submitted to the server, preventing duplicates.
   */
  removeLocalCustomBook(matchFn) {
    try {
      const saved = JSON.parse(localStorage.getItem("abay_custom_books") || "[]");
      const remaining = saved.filter(b => !matchFn(b));
      localStorage.setItem("abay_custom_books", JSON.stringify(remaining));
    } catch (e) {
      console.warn("[App] Could not clean local custom books:", e);
    }
  }

  loadCart() {
    this.cart = JSON.parse(localStorage.getItem("abay_cart") || "[]");
  }

  saveCart() {
    localStorage.setItem("abay_cart", JSON.stringify(this.cart));
    this.updateCartUI();
  }

  initSubCities() {
    const select = document.getElementById("checkout-subcity");
    if (!select) return;

    const currentLang = i18n.getLang();
    select.innerHTML = `<option value="">${i18n.t("sub_city_select")}</option>` +
      ADDIS_ABABA_SUB_CITIES.map(sc => `<option value="${sc.id}">${currentLang === "am" ? sc.am : sc.en}</option>`).join("");
  }

  bindEvents() {
    // Language Switcher
    const langBtn = document.getElementById("lang-toggle-btn");
    if (langBtn) {
      langBtn.addEventListener("click", () => {
        i18n.toggleLang();
      });
    }

    // React to language change
    window.addEventListener("languageChanged", () => {
      this.initSubCities();
      this.renderCatalog();
      this.updateCartUI();
      this.renderCoverPreviews();
      paymentManager.updatePaymentUI();
      if (this.activeBookModal) {
        this.openBookDetails(this.activeBookModal.id);
      }
      const detailed = this.getCartDetailed();
      if (detailed.length > 0) {
        this.updateTelebirrInstructions(detailed);
        this.updateTxnRefInputs(detailed);
      }
    });

    // Search Input
    const searchInput = document.getElementById("search-input");
    const searchBtn = document.getElementById("search-btn");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        this.searchQuery = e.target.value.trim().toLowerCase();
        this.renderCatalog();
      });
    }
    if (searchBtn) {
      searchBtn.addEventListener("click", () => {
        if (searchInput) {
          this.searchQuery = searchInput.value.trim().toLowerCase();
          this.renderCatalog();
        }
      });
    }

    // Category Filter Buttons
    document.querySelectorAll(".category-pill").forEach(pill => {
      pill.addEventListener("click", (e) => {
        document.querySelectorAll(".category-pill").forEach(p => p.classList.remove("active"));
        const target = e.currentTarget;
        target.classList.add("active");
        this.currentCategory = target.dataset.category || "all";
        this.renderCatalog();
      });
    });

    // Sort Dropdown
    const sortSelect = document.getElementById("catalog-sort");
    if (sortSelect) {
      sortSelect.addEventListener("change", (e) => {
        this.sortBy = e.target.value;
        this.renderCatalog();
      });
    }

    // Cart Drawer Toggle
    const cartBtn = document.getElementById("nav-cart-btn");
    const cartCloseBtn = document.getElementById("cart-drawer-close");
    const cartOverlay = document.getElementById("cart-drawer-overlay");
    if (cartBtn) cartBtn.addEventListener("click", () => this.openCart());
    if (cartCloseBtn) cartCloseBtn.addEventListener("click", () => this.closeCart());
    if (cartOverlay) cartOverlay.addEventListener("click", () => this.closeCart());

    // Clear Cart Button
    const clearCartBtn = document.getElementById("btn-clear-cart");
    if (clearCartBtn) {
      clearCartBtn.addEventListener("click", () => {
        if (this.cart.length === 0) return;
        if (confirm(i18n.getLang() === "am" ? "እርግጠኛ ነዎት ቅርጫቱን ማጽዳት ይፈልጋሉ?" : "Are you sure you want to clear your cart?")) {
          this.cart = [];
          this.saveCart();
          this.showToast(i18n.t("clear_cart"));
        }
      });
    }

    // Checkout Flow Buttons
    const proceedCheckoutBtn = document.getElementById("btn-proceed-checkout");
    if (proceedCheckoutBtn) {
      proceedCheckoutBtn.addEventListener("click", () => {
        if (this.cart.length === 0) return;
        this.closeCart();
        this.openCheckoutModal();
      });
    }

    const checkoutModalClose = document.getElementById("checkout-modal-close");
    const checkoutOverlay = document.getElementById("checkout-modal-overlay");
    if (checkoutModalClose) checkoutModalClose.addEventListener("click", () => this.closeCheckoutModal());
    if (checkoutOverlay) checkoutOverlay.addEventListener("click", () => this.closeCheckoutModal());

    // Payment Method Selection
    document.querySelectorAll(".payment-method-card").forEach(card => {
      card.addEventListener("click", () => {
        const method = card.dataset.method;
        paymentManager.setPaymentMethod(method);
      });
    });

    // Checkout Form Submission
    const checkoutForm = document.getElementById("checkout-form");
    if (checkoutForm) {
      checkoutForm.addEventListener("submit", (e) => {
        e.preventDefault();
        this.handleCheckoutSubmit();
      });
    }

    // Order Success Modal Close & Actions
    const successCloseBtn = document.getElementById("success-modal-close");
    const successDoneBtn = document.getElementById("btn-order-done");
    if (successCloseBtn) successCloseBtn.addEventListener("click", () => this.closeSuccessModal());
    if (successDoneBtn) successDoneBtn.addEventListener("click", () => this.closeSuccessModal());

    const copyOrderBtn = document.getElementById("btn-copy-order");
    if (copyOrderBtn) {
      copyOrderBtn.addEventListener("click", () => {
        if (!paymentManager.currentOrder) return;
        const text = paymentManager.generateTelegramMessage(paymentManager.currentOrder);
        navigator.clipboard.writeText(text).then(() => {
          this.showToast(i18n.t("copied_toast"));
        });
      });
    }

    // Sell Book Modal (Community Marketplace)
    const sellBtn = document.getElementById("btn-sell-book");
    const heroSellBtn = document.getElementById("hero-sell-btn");
    const sellClose = document.getElementById("sell-modal-close");
    const sellOverlay = document.getElementById("sell-modal-overlay");
    const sellCancel = document.getElementById("sell-cancel-btn");
    const sellForm = document.getElementById("sell-book-form");

    if (sellBtn) sellBtn.addEventListener("click", () => this.openSellModal());
    if (heroSellBtn) heroSellBtn.addEventListener("click", () => this.openSellModal());
    if (sellClose) sellClose.addEventListener("click", () => this.closeSellModal());
    if (sellOverlay) sellOverlay.addEventListener("click", () => this.closeSellModal());
    if (sellCancel) sellCancel.addEventListener("click", () => this.closeSellModal());
    if (sellForm) {
      sellForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
          await this.handleSellBook();
        } catch (err) {
          console.error("Sell form error:", err);
          this.showToast("ይቅርታ፣ ስህተት ተፈጥሯል። እንደገና ይሞክሩ");
          // Re-enable submit button if it got stuck
          const btn = document.querySelector("#sell-book-form button[type='submit']");
          if (btn) { btn.disabled = false; btn.textContent = i18n.getLang() === "am" ? "መጽሐፉን ለሽያጭ መዝግብ" : "List Book for Sale"; }
        }
      });
    }

    // Cover / Gallery Image Upload Handling (multi-image support)
    this.uploadedCovers = [];
    const coverFile = document.getElementById("sell-cover-file");
    const dropzone = document.getElementById("cover-dropzone");
    const thumbnailsBox = document.getElementById("cover-thumbnails");
    const coverUrlInput = document.getElementById("sell-cover-url");

    if (dropzone) {
      // Click the hidden file input when the dropzone is clicked
      dropzone.addEventListener("click", (e) => {
        const removeBtn = e.target.closest(".cover-thumb-remove");
        if (removeBtn) {
          e.preventDefault();
          e.stopPropagation();
          const index = parseInt(removeBtn.dataset.index, 10);
          this.removeUploadedCover(index);
          return;
        }

        // Prevent recursive event bubbling when coverFile.click() triggers click event
        if (e.target === coverFile) return;

        if (this.uploadedCovers.length >= 4) {
          this.showToast(i18n.getLang() === "am"
            ? "እስከ 4 ፎቶዎች ብቻ መጫን ይቻላል"
            : "Maximum 4 photos reached");
          return;
        }

        if (coverFile) coverFile.click();
      });

      ["dragenter", "dragover"].forEach(eventName => {
        dropzone.addEventListener(eventName, (e) => {
          e.preventDefault();
          e.stopPropagation();
          dropzone.classList.add("dragover");
        });
      });

      ["dragleave", "drop"].forEach(eventName => {
        dropzone.addEventListener(eventName, (e) => {
          e.preventDefault();
          e.stopPropagation();
          dropzone.classList.remove("dragover");
        });
      });

      dropzone.addEventListener("drop", (e) => {
        const files = e.dataTransfer.files;
        if (files && files.length) this.processCoverImageFiles(files);
      });
    }

    if (coverFile) {
      coverFile.addEventListener("change", (e) => {
        if (e.target.files && e.target.files.length) {
          this.processCoverImageFiles(e.target.files);
        }
        coverFile.value = "";
      });
    }

    // Delegated remove handler for individual thumbnails
    if (thumbnailsBox) {
      thumbnailsBox.addEventListener("click", (e) => {
        const btn = e.target.closest(".cover-thumb-remove");
        if (!btn) return;
        e.stopPropagation();
        const index = parseInt(btn.dataset.index, 10);
        this.removeUploadedCover(index);
      });
    }

    if (coverUrlInput) {
      coverUrlInput.addEventListener("input", () => {
        const url = coverUrlInput.value.trim();
        if (url && this.uploadedCovers.length === 0) {
          this.renderCoverPreviews();
        }
      });
    }

    // Photo gallery navigation in Book Details modal
    const galleryPrev = document.getElementById("modal-gallery-prev");
    const galleryNext = document.getElementById("modal-gallery-next");
    const galleryThumbs = document.getElementById("modal-gallery-thumbs");
    if (galleryPrev) galleryPrev.addEventListener("click", () => this.showModalImage((this.modalGalleryIndex || 0) - 1));
    if (galleryNext) galleryNext.addEventListener("click", () => this.showModalImage((this.modalGalleryIndex || 0) + 1));
    if (galleryThumbs) {
      galleryThumbs.addEventListener("click", (e) => {
        const thumb = e.target.closest(".gallery-thumb");
        if (!thumb) return;
        const index = parseInt(thumb.dataset.index, 10);
        if (!isNaN(index)) this.showModalImage(index);
      });
    }

    // Backward compatibility with btn-admin-add if present
    const legacyAdminBtn = document.getElementById("btn-admin-add");
    if (legacyAdminBtn) legacyAdminBtn.addEventListener("click", () => this.openSellModal());

    // Book Details Modal Close
    const detailsCloseBtn = document.getElementById("book-details-close");
    const detailsOverlay = document.getElementById("book-details-overlay");
    if (detailsCloseBtn) detailsCloseBtn.addEventListener("click", () => this.closeBookDetails());
    if (detailsOverlay) detailsOverlay.addEventListener("click", () => this.closeBookDetails());

    // Close modal on clicking backdrop outside container
    document.querySelectorAll(".modal-overlay").forEach(overlay => {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
          overlay.classList.remove("active");
          document.body.classList.remove("modal-open");
          this.activeBookModal = null;
        }
      });
    });

    // Escape Key Listener to close any open modal
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        this.closeCart();
        this.closeCheckoutModal();
        this.closeSuccessModal();
        this.closeBookDetails();
        this.closeSellModal();
      }
    });
  }

  // --- Catalog Rendering ---
  getFilteredBooks() {
    let list = [...this.books];

    // Filter by category
    if (this.currentCategory !== "all") {
      list = list.filter(b => b.category === this.currentCategory);
    }

    // Search query
    if (this.searchQuery) {
      const q = this.searchQuery;
      list = list.filter(b => {
        const titleEn = (b.title.en || "").toLowerCase();
        const titleAm = (b.title.am || "").toLowerCase();
        const authorEn = (b.author.en || "").toLowerCase();
        const authorAm = (b.author.am || "").toLowerCase();
        const category = (b.category || "").toLowerCase();
        return titleEn.includes(q) || titleAm.includes(q) || authorEn.includes(q) || authorAm.includes(q) || category.includes(q);
      });
    }

    // Sort
    if (this.sortBy === "price-low") {
      list.sort((a, b) => a.price - b.price);
    } else if (this.sortBy === "price-high") {
      list.sort((a, b) => b.price - a.price);
    } else if (this.sortBy === "title") {
      const isAm = i18n.getLang() === "am";
      list.sort((a, b) => {
        const tA = isAm ? a.title.am : a.title.en;
        const tB = isAm ? b.title.am : b.title.en;
        return tA.localeCompare(tB);
      });
    } else {
      // featured
      list.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0));
    }

    return list;
  }

  renderCatalog() {
    const grid = document.getElementById("books-grid");
    const emptyState = document.getElementById("catalog-empty-state");
    if (!grid) return;

    const filtered = this.getFilteredBooks();
    const currentLang = i18n.getLang();
    const isAm = currentLang === "am";

    if (filtered.length === 0) {
      grid.innerHTML = "";
      if (emptyState) emptyState.classList.remove("hidden");
      return;
    }

    if (emptyState) emptyState.classList.add("hidden");

    grid.innerHTML = filtered.map(book => {
      const title = isAm ? book.title.am : book.title.en;
      const author = isAm ? book.author.am : book.author.en;
      const safeTitle = escapeHtml(title);
      const safeAuthor = escapeHtml(author);
      const safeId = escapeHtml(book.id);
      const originalPriceHtml = book.originalPrice ? `<span class="book-original-price">${escapeHtml(book.originalPrice)} ${i18n.t("etb")}</span>` : "";
      const sellerDisplayName = isAm ? (book.seller?.nameAm || book.seller?.name || "ዓባይ መጽሐፍት") : (book.seller?.name || "Abay Books");
      const safeSellerName = escapeHtml(sellerDisplayName);
      const safeCoverImage = escapeHtml(book.coverImage || "assets/books/fikir_eske_meqabir.svg");

      return `
        <article class="book-card" data-book-id="${safeId}">
          <div class="book-card-cover-wrap" onclick="app.openBookDetails('${safeId}')">
            <img src="${safeCoverImage}" alt="${safeTitle}" class="book-card-cover" loading="lazy" onerror="this.src='assets/books/fikir_eske_meqabir.svg'" />
            <div class="book-badge-stack">
              ${book.isBestseller ? `<span class="badge badge-bestseller">${i18n.t("bestseller")}</span>` : ""}
              ${book.isFeatured && !book.isBestseller ? `<span class="badge badge-featured">${i18n.t("featured")}</span>` : ""}
              ${book.condition === 'likenew' ? `<span class="badge badge-condition-likenew">${isAm ? 'እንደ አዲስ' : 'Like New'}</span>` : ''}
              ${book.condition === 'used' ? `<span class="badge badge-condition-used">${isAm ? 'ያገለገለ' : 'Used'}</span>` : ''}
            </div>
            <button class="book-quick-view-btn" title="${i18n.t("view_details")}">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              <span>${i18n.t("view_details")}</span>
            </button>
          </div>
          <div class="book-card-info">
            <span class="book-category-tag">${this.formatCategoryName(book.category, isAm)}</span>
            <h3 class="book-title" onclick="app.openBookDetails('${safeId}')" title="${safeTitle}">${safeTitle}</h3>
            <p class="book-author">${safeAuthor}</p>
            <div class="book-card-seller-tag">
              <span class="seller-by-prefix">${i18n.t("sold_by_label")}</span>
              <span class="seller-display-name">${safeSellerName}</span>
              ${book.seller?.isOfficial ? `<span class="badge-official-mini" title="${i18n.t("official_seller_badge")}">✓</span>` : `<span class="badge-community-mini" title="${i18n.t("individual_seller_badge")}">👤</span>`}
            </div>
            <div class="book-rating-row">
              <div class="stars-visual">★★★★★</div>
              <span class="rating-num">${escapeHtml(book.rating || 4.8)}</span>
            </div>
            <div class="book-card-footer">
              <div class="book-price-box">
                <span class="book-current-price">${escapeHtml(book.price)} <small>${i18n.t("etb")}</small></span>
                ${originalPriceHtml}
              </div>
              <button class="btn btn-primary btn-add-cart" onclick="event.stopPropagation(); app.addToCart('${safeId}', 1)" title="${i18n.t("add_to_cart")}">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
                <span>${i18n.t("add_to_cart")}</span>
              </button>
            </div>
          </div>
        </article>
      `;
    }).join("");
  }

  formatCategoryName(category, isAm) {
    const map = {
      fiction: isAm ? "ልቦለድ" : "Fiction",
      biography: isAm ? "ግለ-ታሪክ" : "Biography",
      history: isAm ? "ታሪክና ቅርስ" : "History",
      philosophy: isAm ? "ፍልስፍና" : "Philosophy",
      selfhelp: isAm ? "የግል እድገት" : "Self-Help",
      children: isAm ? "የልጆች" : "Children"
    };
    return map[category] || category;
  }

  normalizeSocialUrl(url, platform) {
    if (!url) return "#";
    let value = url.trim();
    if (/^https?:\/\//i.test(value)) return value;
    if (value.startsWith("www.")) return "https://" + value;
    if (platform === "facebook" && /^[^./]/.test(value)) {
      return "https://www.facebook.com/" + value.replace(/^@/, "");
    }
    if (platform === "instagram" && /^[^./]/.test(value)) {
      return "https://www.instagram.com/" + value.replace(/^@/, "");
    }
    return "https://" + value;
  }

  // --- Book Details Modal ---
  openBookDetails(bookId) {
    const book = this.books.find(b => b.id === bookId);
    if (!book) return;

    this.activeBookModal = book;
    const isAm = i18n.getLang() === "am";
    const title = isAm ? book.title.am : book.title.en;
    const author = isAm ? book.author.am : book.author.en;
    const synopsis = isAm ? book.synopsis.am : book.synopsis.en;
    const langLabel = isAm ? (book.language?.am || "አማርኛ") : (book.language?.en || "Amharic");

    // Configure photo gallery (multi-image support)
    const galleryImages = (Array.isArray(book.images) && book.images.length > 0)
      ? book.images
      : [book.coverImage];
    this.modalGalleryIndex = 0;
    this.renderModalGallery(galleryImages);

    document.getElementById("modal-book-title").textContent = title;
    document.getElementById("modal-book-author").textContent = author;
    document.getElementById("modal-book-price").innerHTML = `${book.price} <small>${i18n.t("etb")}</small>`;
    document.getElementById("modal-book-category").textContent = this.formatCategoryName(book.category, isAm);
    document.getElementById("modal-book-pages").textContent = book.pages || "350";
    document.getElementById("modal-book-lang").textContent = langLabel;
    document.getElementById("modal-book-year").textContent = book.publishedYear || "-";
    document.getElementById("modal-book-isbn").textContent = book.isbn || "N/A";
    document.getElementById("modal-book-synopsis").textContent = synopsis;

    // --- Populate Seller Profile Card ---
    const seller = book.seller || {
      name: "Abay Books (Official)",
      nameAm: "ዓባይ መጽሐፍት (ዋና መደብር)",
      phone: "0954987935",
      telegram: "@Abaybook1",
      isOfficial: true
    };
    const sellerName = isAm ? (seller.nameAm || seller.name) : seller.name;
    document.getElementById("modal-seller-name").textContent = sellerName;

    const badge = document.getElementById("modal-seller-badge");
    badge.textContent = i18n.t(seller.isOfficial ? "official_seller_badge" : "individual_seller_badge");
    badge.className = seller.isOfficial ? "badge-seller-verified" : "badge-seller-community";

    document.getElementById("modal-seller-phone").textContent = "📞 " + seller.phone;

    // Seller location (optional)
    const locationEl = document.getElementById("modal-seller-location");
    const locationRow = document.getElementById("modal-seller-location-row");
    if (locationEl) locationEl.textContent = seller.location || "";
    if (locationRow) locationRow.classList.toggle("hidden", !seller.location);

    // Seller social links (optional)
    const fbLink = document.getElementById("modal-seller-facebook-link");
    const igLink = document.getElementById("modal-seller-instagram-link");
    if (fbLink) {
      const fb = seller.social?.facebook;
      fbLink.classList.toggle("hidden", !fb);
      fbLink.href = this.normalizeSocialUrl(fb, "facebook");
    }
    if (igLink) {
      const ig = seller.social?.instagram;
      igLink.classList.toggle("hidden", !ig);
      igLink.href = this.normalizeSocialUrl(ig, "instagram");
    }

    // Condition badge
    const condMap = {
      new:     isAm ? "አዲስ" : "Brand New",
      likenew: isAm ? "እንደ አዲስ" : "Like New",
      used:    isAm ? "ያገለገለ" : "Used"
    };
    const condBadge = document.getElementById("modal-book-condition-badge");
    condBadge.textContent = condMap[book.condition || "new"];
    condBadge.className = "badge-condition-pill condition-" + (book.condition || "new");

    // Telegram link
    const tg = seller.telegram || seller.phone;
    const tgUrl = tg.startsWith("@")
      ? "https://t.me/" + tg.replace("@", "")
      : "https://t.me/+" + tg.replace(/^0/, "251");
    document.getElementById("modal-seller-telegram-link").href = tgUrl;
    document.getElementById("modal-seller-call-link").href = "tel:" + seller.phone;

    const qtyInput = document.getElementById("modal-book-qty");
    if (qtyInput) qtyInput.value = 1;

    // Actions
    const addBtn = document.getElementById("modal-btn-add-cart");
    const buyBtn = document.getElementById("modal-btn-buy-now");

    if (addBtn) {
      addBtn.onclick = () => {
        const qty = parseInt(qtyInput ? qtyInput.value : 1, 10) || 1;
        this.addToCart(book.id, qty);
        this.closeBookDetails();
      };
    }

    if (buyBtn) {
      buyBtn.onclick = () => {
        const qty = parseInt(qtyInput ? qtyInput.value : 1, 10) || 1;
        this.addToCart(book.id, qty);
        this.closeBookDetails();
        this.openCheckoutModal();
      };
    }

    const modal = document.getElementById("book-details-modal");
    if (modal) modal.classList.add("active");
    document.body.classList.add("modal-open");
  }

  closeBookDetails() {
    this.activeBookModal = null;
    this.modalGalleryImages = null;
    const modal = document.getElementById("book-details-modal");
    if (modal) modal.classList.remove("active");
    document.body.classList.remove("modal-open");
  }

  renderModalGallery(images) {
    this.modalGalleryImages = images;
    this.modalGalleryIndex = 0;

    const mainImg = document.getElementById("modal-book-cover");
    const prevBtn = document.getElementById("modal-gallery-prev");
    const nextBtn = document.getElementById("modal-gallery-next");
    const thumbsBox = document.getElementById("modal-gallery-thumbs");
    if (!mainImg) return;

    mainImg.src = images[0];
    const multi = images.length > 1;

    if (prevBtn) prevBtn.classList.toggle("hidden", !multi);
    if (nextBtn) nextBtn.classList.toggle("hidden", !multi);

    if (thumbsBox) {
      thumbsBox.innerHTML = multi ? images.map((src, i) => `
        <button type="button" class="gallery-thumb ${i === 0 ? "active" : ""}" data-index="${i}" aria-label="Photo ${i + 1}">
          <img src="${src}" alt="Photo ${i + 1}">
        </button>
      `).join("") : "";
      thumbsBox.classList.toggle("hidden", !multi);
    }
  }

  showModalImage(index) {
    if (!this.modalGalleryImages || this.modalGalleryImages.length === 0) return;
    const length = this.modalGalleryImages.length;
    if (length === 1) return;

    this.modalGalleryIndex = (index + length) % length;

    const mainImg = document.getElementById("modal-book-cover");
    if (mainImg) mainImg.src = this.modalGalleryImages[this.modalGalleryIndex];

    const thumbsBox = document.getElementById("modal-gallery-thumbs");
    if (thumbsBox) {
      thumbsBox.querySelectorAll(".gallery-thumb").forEach((thumb, i) => {
        thumb.classList.toggle("active", i === this.modalGalleryIndex);
      });
    }
  }

  // --- Cart Operations ---
  addToCart(bookId, quantity = 1) {
    const book = this.books.find(b => b.id === bookId);
    if (!book) return;

    const existingIndex = this.cart.findIndex(item => item.bookId === bookId);
    if (existingIndex > -1) {
      this.cart[existingIndex].quantity += quantity;
    } else {
      this.cart.push({
        bookId: book.id,
        quantity: quantity
      });
    }

    this.saveCart();
    this.showToast(i18n.getLang() === "am" ? `«${book.title.am}» ወደ ቅርጫት ተጨምሯል` : `Added "${book.title.en}" to cart`);
  }

  updateQuantity(bookId, delta) {
    const index = this.cart.findIndex(item => item.bookId === bookId);
    if (index === -1) return;

    this.cart[index].quantity += delta;
    if (this.cart[index].quantity <= 0) {
      this.cart.splice(index, 1);
      this.showToast(i18n.t("item_removed"));
    }

    this.saveCart();
  }

  removeFromCart(bookId) {
    this.cart = this.cart.filter(item => item.bookId !== bookId);
    this.saveCart();
    this.showToast(i18n.t("item_removed"));
  }

  getCartDetailed() {
    return this.cart.map(item => {
      const book = this.books.find(b => b.id === item.bookId);
      if (!book) return null;
      return {
        book,
        quantity: item.quantity,
        seller: book.seller || {
          name: "Abay Books (Official)",
          nameAm: "ዓባይ መጽሐፍት (ዋና መደብር)",
          phone: "0954987935",
          telegram: "@Abaybook1",
          isOfficial: true
        }
      };
    }).filter(Boolean);
  }

  getCartTotals() {
    const detailed = this.getCartDetailed();
    const subtotal = detailed.reduce((sum, item) => sum + (item.book.price * item.quantity), 0);
    const isFreeDelivery = subtotal >= STORE_CONFIG.freeDeliveryThreshold || subtotal === 0;
    const deliveryFee = (subtotal === 0 || isFreeDelivery) ? 0 : STORE_CONFIG.deliveryFee;
    const total = subtotal + deliveryFee;

    return {
      subtotal,
      deliveryFee,
      total,
      isFreeDelivery,
      neededForFree: Math.max(0, STORE_CONFIG.freeDeliveryThreshold - subtotal)
    };
  }

  updateCartUI() {
    const badge = document.getElementById("cart-count-badge");
    const totalCount = this.cart.reduce((sum, i) => sum + i.quantity, 0);

    if (badge) {
      badge.textContent = totalCount;
      badge.classList.toggle("has-items", totalCount > 0);
    }

    const cartContainer = document.getElementById("cart-items-container");
    const emptyNotice = document.getElementById("cart-empty-notice");
    const cartFooter = document.getElementById("cart-drawer-footer");
    if (!cartContainer) return;

    const detailed = this.getCartDetailed();
    const isAm = i18n.getLang() === "am";

    if (detailed.length === 0) {
      cartContainer.innerHTML = "";
      if (emptyNotice) emptyNotice.classList.remove("hidden");
      if (cartFooter) cartFooter.classList.add("hidden");
      return;
    }

    if (emptyNotice) emptyNotice.classList.add("hidden");
    if (cartFooter) cartFooter.classList.remove("hidden");

    cartContainer.innerHTML = detailed.map(item => {
      const title = isAm ? item.book.title.am : item.book.title.en;
      const author = isAm ? item.book.author.am : item.book.author.en;
      const safeTitle = escapeHtml(title);
      const safeAuthor = escapeHtml(author);
      const safeId = escapeHtml(item.book.id);
      const safeCover = escapeHtml(item.book.coverImage || "assets/books/fikir_eske_meqabir.svg");
      const itemSubtotal = item.book.price * item.quantity;

      return `
        <div class="cart-item">
          <img src="${safeCover}" alt="${safeTitle}" class="cart-item-img" />
          <div class="cart-item-details">
            <h4 class="cart-item-title">${safeTitle}</h4>
            <p class="cart-item-author">${safeAuthor}</p>
            <div class="cart-item-pricing">
              <span class="cart-item-unit-price">${escapeHtml(item.book.price)} ${i18n.t("etb")}</span>
              <span class="cart-item-line-total">= ${escapeHtml(itemSubtotal)} ${i18n.t("etb")}</span>
            </div>
            <div class="cart-item-actions">
              <div class="quantity-picker-mini">
                <button class="btn-qty" onclick="app.updateQuantity('${safeId}', -1)">−</button>
                <span class="qty-display">${escapeHtml(item.quantity)}</span>
                <button class="btn-qty" onclick="app.updateQuantity('${safeId}', 1)">+</button>
              </div>
              <button class="btn-remove-item" onclick="app.removeFromCart('${safeId}')" title="Remove">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              </button>
            </div>
          </div>
        </div>
      `;
    }).join("");

    // Calculate totals
    const totals = this.getCartTotals();
    const subtotalEl = document.getElementById("cart-subtotal-val");
    const deliveryEl = document.getElementById("cart-delivery-val");
    const totalEl = document.getElementById("cart-total-val");
    const freePromoEl = document.getElementById("cart-free-delivery-promo");

    if (subtotalEl) subtotalEl.textContent = `${totals.subtotal} ${i18n.t("etb")}`;
    if (deliveryEl) {
      deliveryEl.textContent = totals.isFreeDelivery ? i18n.t("cart_free_delivery") : `${totals.deliveryFee} ${i18n.t("etb")}`;
      deliveryEl.className = totals.isFreeDelivery ? "free-text" : "";
    }
    if (totalEl) totalEl.textContent = `${totals.total} ${i18n.t("etb")}`;

    if (freePromoEl) {
      if (totals.isFreeDelivery) {
        freePromoEl.innerHTML = `<span class="free-badge">${i18n.t("cart_free_delivery_unlocked")}</span>`;
      } else {
        freePromoEl.innerHTML = `<span class="promo-text">${i18n.t("cart_free_delivery_notice", { amount: totals.neededForFree })}</span>`;
      }
    }
  }

  // Helper function to build dynamic Telebirr instructions based on cart sellers
  updateTelebirrInstructions(cartDetailed) {
    const telebirrBox = document.getElementById("pay-instructions-telebirr");
    if (!telebirrBox) return;

    const isAm = i18n.getLang() === "am";

    // Group items and amounts by seller
    const sellerMap = new Map();
    for (const item of cartDetailed) {
      const seller = item.seller || {
        name: "Abay Books (Official)",
        nameAm: "ዓባይ መጽሐፍት (ዋና መደብር)",
        phone: "0954987935",
        telegram: "@Abaybook1",
        isOfficial: true
      };
      const key = seller.phone || seller.telegram || seller.name;
      if (!sellerMap.has(key)) {
        sellerMap.set(key, {
          seller,
          totalAmount: 0,
          bookTitles: []
        });
      }
      const entry = sellerMap.get(key);
      entry.totalAmount += (item.book.price * item.quantity);
      entry.bookTitles.push(isAm ? item.book.title.am : item.book.title.en);
    }

    const sellers = Array.from(sellerMap.values());

    if (sellers.length === 1) {
      // Single seller: display their specific Telebirr phone & name clearly
      const s = sellers[0].seller;
      const sName = isAm ? (s.nameAm || s.name) : s.name;
      const guideText = isAm
        ? `እባክዎ ትክክለኛውን ሂሳብ ወደ ሻጩ ቴሌብር ቁጥር <strong>${s.phone}</strong> (${sName}) ያስተላልፉ። ከቴሌብር የደረሰዎትን የግብይት ቁጥር (Transaction ID) ከታች ያስገቡ፦`
        : `Please transfer the total amount to the seller's Telebirr account: <strong>${s.phone}</strong> (${sName}). Enter your SMS Transaction ID below:`;

      telebirrBox.innerHTML = `
        <p class="instruction-guide-text">${guideText}</p>
        <div class="highlight-box" style="margin-top: 8px;">
          <strong>Telebirr:</strong> ${s.phone} <span style="opacity: 0.85;">(${sName}${s.isOfficial ? " - Official Store" : ""})</span>
        </div>
      `;
    } else {
      // Multi-seller breakdown
      const guideText = isAm
        ? `በቅርጫትዎ ውስጥ ከተለያዩ ሻጮች የተመረጡ መጻሕፍት አሉ። እባክዎ ለየሻጩ የተመለከተውን ሂሳብ በየራሳቸው ቴሌብር ቁጥር ይላኩ፦`
        : `Your cart contains books from multiple sellers. Please transfer each amount to the respective seller's Telebirr number:`;

      const listHtml = sellers.map(entry => {
        const s = entry.seller;
        const sName = isAm ? (s.nameAm || s.name) : s.name;
        return `
          <div class="highlight-box" style="margin-top: 8px; text-align: left;">
            <div style="font-weight: 700; color: var(--primary);">${sName} ${s.isOfficial ? "(ዋና መደብር)" : ""}</div>
            <div style="font-size: 0.9rem; margin: 4px 0;">📚 ${entry.bookTitles.join(", ")}</div>
            <div style="font-size: 0.95rem;"><strong>Telebirr:</strong> ${s.phone} &nbsp;|&nbsp; <strong>${entry.totalAmount} ${i18n.t("etb")}</strong></div>
          </div>
        `;
      }).join("");

      telebirrBox.innerHTML = `
        <p class="instruction-guide-text">${guideText}</p>
        ${listHtml}
      `;
    }
  }

  // Build dynamic transaction reference inputs based on cart sellers
  updateTxnRefInputs(cartDetailed) {
    const container = document.getElementById("txn-ref-fields");
    if (!container) return;

    const isAm = i18n.getLang() === "am";

    // Group items and amounts by seller
    const sellerMap = new Map();
    for (const item of cartDetailed) {
      const seller = item.seller || {
        name: "Abay Books (Official)",
        nameAm: "ዓባይ መጽሐፍት (ዋና መደብር)",
        phone: "0954987935",
        telegram: "@Abaybook1",
        isOfficial: true
      };
      const key = seller.phone || seller.telegram || seller.name;
      if (!sellerMap.has(key)) {
        sellerMap.set(key, {
          seller,
          key,
          totalAmount: 0,
          bookTitles: []
        });
      }
      const entry = sellerMap.get(key);
      entry.totalAmount += (item.book.price * item.quantity);
      entry.bookTitles.push(isAm ? item.book.title.am : item.book.title.en);
    }

    const sellers = Array.from(sellerMap.values());

    if (sellers.length <= 1) {
      // Single seller: standard single transaction reference input
      const s = sellers[0]?.seller;
      const sName = s ? (isAm ? (s.nameAm || s.name) : s.name) : "";
      const labelText = isAm ? "የግብይት መለያ / የኤስኤምኤስ ቁጥር *" : "Transaction ID / SMS Reference *";
      const placeholderText = isAm ? "ለምሳሌ፦ 7GA9481948 ወይም የባንክ ደረሰኝ ቁጥር" : "e.g. 7GA9481948 or Bank Ref";
      const key = sellers[0] ? sellers[0].key : "default";

      container.innerHTML = `
        <label for="checkout-txn-ref" data-i18n="transaction_ref_label" style="font-weight: 600; margin-bottom: 4px; display: block;">${labelText}</label>
        <input type="text" id="checkout-txn-ref" class="form-control checkout-seller-txn-input" data-seller-key="${key}" data-seller-name="${sName}" placeholder="${placeholderText}">
      `;
    } else {
      // Multiple sellers: separate transaction input for each seller
      const heading = isAm
        ? `<div style="font-weight: 700; margin-bottom: 6px; color: var(--primary);">🧾 የየሻጩ የግብይት ቁጥሮች (Transaction References) *</div>
           <p style="font-size: 0.82rem; color: var(--text-muted); margin-bottom: 12px;">ለእያንዳንዱ ሻጭ በየራሳቸው ቴሌብር የላኩትን የግብይት ቁጥር (Txn ID) ከታች በተዘጋጀላቸው ሳጥን ያስገቡ፦</p>`
        : `<div style="font-weight: 700; margin-bottom: 6px; color: var(--primary);">🧾 Individual Seller Transaction References *</div>
           <p style="font-size: 0.82rem; color: var(--text-muted); margin-bottom: 12px;">Please enter the payment Transaction ID for each individual seller in their respective field below:</p>`;

      const fieldsHtml = sellers.map((entry, idx) => {
        const s = entry.seller;
        const sName = isAm ? (s.nameAm || s.name) : s.name;
        const inputId = `checkout-txn-ref-seller-${idx}`;
        const labelText = isAm
          ? `የግብይት ቁጥር ለ ${sName} (${entry.totalAmount} ${i18n.t("etb")}) *`
          : `Transaction Ref for ${sName} (${entry.totalAmount} ${i18n.t("etb")}) *`;
        const placeholderText = isAm
          ? `ወደ ቴሌብር ${s.phone} የተላከበት ቁጥር (ምሳሌ፦ 7GA9481948)`
          : `Txn ID sent to Telebirr ${s.phone} (e.g. 7GA9481948)`;

        return `
          <div class="seller-txn-field-group" style="margin-bottom: 12px; background: #f8fafc; padding: 10px 12px; border-radius: 8px; border: 1px solid var(--border);">
            <label for="${inputId}" style="font-weight: 600; font-size: 0.88rem; display: block; margin-bottom: 6px; color: var(--primary-dark);">
              🏷️ ${labelText}
            </label>
            <input type="text" id="${inputId}" class="form-control checkout-seller-txn-input" data-seller-key="${entry.key}" data-seller-name="${sName}" placeholder="${placeholderText}">
          </div>
        `;
      }).join("");

      container.innerHTML = heading + fieldsHtml;
    }
  }

  openCart() {
    this.updateCartUI();
    const drawer = document.getElementById("cart-drawer");
    if (drawer) drawer.classList.add("active");
    document.body.classList.add("drawer-open");
  }

  closeCart() {
    const drawer = document.getElementById("cart-drawer");
    if (drawer) drawer.classList.remove("active");
    document.body.classList.remove("drawer-open");
  }

  // --- Checkout Workflow ---
  openCheckoutModal() {
    const detailed = this.getCartDetailed();
    if (detailed.length === 0) {
      this.showToast(i18n.t("cart_empty_title"));
      return;
    }

    const modal = document.getElementById("checkout-modal");
    if (!modal) return;

    // Update order summary in checkout
    const totals = this.getCartTotals();
    const summaryContainer = document.getElementById("checkout-items-summary");
    const isAm = i18n.getLang() === "am";

    if (summaryContainer) {
      summaryContainer.innerHTML = detailed.map(item => `
        <div class="checkout-summary-item">
          <span>${escapeHtml(isAm ? item.book.title.am : item.book.title.en)} × ${escapeHtml(item.quantity)}</span>
          <strong>${escapeHtml(item.book.price * item.quantity)} ${i18n.t("etb")}</strong>
        </div>
      `).join("");
    }

    document.getElementById("checkout-sum-subtotal").textContent = `${totals.subtotal} ${i18n.t("etb")}`;
    document.getElementById("checkout-sum-delivery").textContent = totals.isFreeDelivery ? i18n.t("cart_free_delivery") : `${totals.deliveryFee} ${i18n.t("etb")}`;
    document.getElementById("checkout-sum-total").textContent = `${totals.total} ${i18n.t("etb")}`;

    // Update Telebirr instructions & transaction reference inputs with seller information
    this.updateTelebirrInstructions(detailed);
    this.updateTxnRefInputs(detailed);

    modal.classList.add("active");
    document.body.classList.add("modal-open");
  }

  closeCheckoutModal() {
    const modal = document.getElementById("checkout-modal");
    if (modal) modal.classList.remove("active");
    document.body.classList.remove("modal-open");
  }

  handleCheckoutSubmit() {
    const name = document.getElementById("checkout-name").value.trim();
    const phone = document.getElementById("checkout-phone").value.trim();
    const subCity = document.getElementById("checkout-subcity").value;
    const address = document.getElementById("checkout-address").value.trim();
    const notes = document.getElementById("checkout-notes").value.trim();

    // Collect all transaction references (supports single or multiple sellers)
    const sellerTxnInputs = document.querySelectorAll(".checkout-seller-txn-input");
    const sellerTxnRefs = {};
    const refStrings = [];

    sellerTxnInputs.forEach(input => {
      const key = input.dataset.sellerKey || "default";
      const sName = input.dataset.sellerName || "";
      const val = input.value.trim();
      sellerTxnRefs[key] = val;
      if (val) {
        refStrings.push(sName ? `${sName}: ${val}` : val);
      }
    });

    const txnRef = refStrings.join(" | ");

    const formData = { name, phone, subCity, address, notes, txnRef, sellerTxnRefs };
    const errors = paymentManager.validateForm(formData);

    const errorContainer = document.getElementById("checkout-errors");
    if (errors.length > 0) {
      if (errorContainer) {
        errorContainer.innerHTML = errors.map(err => `<p>⚠️ ${err}</p>`).join("");
        errorContainer.classList.remove("hidden");
      }
      return;
    }

    if (errorContainer) errorContainer.classList.add("hidden");

    // Create Order
    const cartDetailed = this.getCartDetailed();
    const totals = this.getCartTotals();
    const order = paymentManager.createOrder(formData, cartDetailed, totals);

    // Empty cart and save
    this.cart = [];
    this.saveCart();

    // Close checkout and open success modal
    this.closeCheckoutModal();
    this.openSuccessModal(order);
  }

  openSuccessModal(order) {
    const modal = document.getElementById("order-success-modal");
    if (!modal) return;

    const isAm = i18n.getLang() === "am";
    const subCityObj = ADDIS_ABABA_SUB_CITIES.find(sc => sc.id === order.customer.subCity);
    const subCityLabel = subCityObj ? (isAm ? subCityObj.am : subCityObj.en) : order.customer.subCity;

    document.getElementById("success-order-id").textContent = `#${order.orderId}`;
    document.getElementById("success-customer").textContent = `${order.customer.name} (${order.customer.phone})`;
    document.getElementById("success-location").textContent = `Addis Ababa - ${subCityLabel}, ${order.customer.address}`;
    document.getElementById("success-payment").textContent = `${order.payment.methodNameAm} (Ref: ${order.payment.transactionRef})`;
    document.getElementById("success-total").textContent = `${order.pricing.total} ${i18n.t("etb")}`;

    // Prepare Dynamic Telegram Link(s) per seller
    const sellerActionsContainer = document.getElementById("telegram-seller-actions-container");
    const sellerGroups = paymentManager.getSellersGroups(order);

    if (sellerActionsContainer) {
      sellerActionsContainer.innerHTML = sellerGroups.map(grp => {
        const s = grp.seller;
        const sName = isAm ? (s.nameAm || s.name) : s.name;
        const tgUrl = paymentManager.getTelegramUrl(order, s);
        const bookCountText = grp.items.length === 1
          ? (isAm ? grp.items[0].titleAm : grp.items[0].titleEn)
          : (isAm ? `${grp.items.length} መጻሕፍት` : `${grp.items.length} books`);

        const buttonLabel = s.isOfficial
          ? (isAm ? `ወደ ዓባይ መጽሐፍት ቴሌግራም ላክ (${grp.subtotal} ETB)` : `Send to Abay Books (${grp.subtotal} ETB)`)
          : (isAm ? `ወደ ሻጭ ${sName} ቴሌግራም ላክ (${grp.subtotal} ETB)` : `Send to Seller: ${sName} (${grp.subtotal} ETB)`);

        return `
          <div style="background: var(--bg-surface); border: 1px solid var(--border-subtle); border-radius: 8px; padding: 10px; text-align: left;">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 6px;">
              <span style="font-weight: 700; font-size: 0.95rem; color: var(--text-heading);">
                ${s.isOfficial ? "🏛️ " : "👤 "}${sName}
              </span>
              <span class="${s.isOfficial ? "badge-seller-verified" : "badge-seller-community"}" style="font-size: 0.75rem;">
                ${s.isOfficial ? (isAm ? "ዋና መደብር" : "Official") : (isAm ? "ሻጭ" : "Seller")}
              </span>
            </div>
            <div style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 8px;">
              📖 ${bookCountText} &nbsp;|&nbsp; <strong>${grp.subtotal} ${i18n.t("etb")}</strong>
            </div>
            <a href="${tgUrl}" target="_blank" rel="noopener noreferrer" class="btn btn-telegram" style="width: 100%; justify-content: center;">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .37z"/></svg>
              <span>${buttonLabel}</span>
            </a>
          </div>
        `;
      }).join("");
    } else {
      // Fallback single button
      const telegramBtn = document.getElementById("btn-telegram-direct");
      if (telegramBtn) {
        telegramBtn.href = paymentManager.getTelegramUrl(order);
      }
    }

    modal.classList.add("active");
    document.body.classList.add("modal-open");
  }

  closeSuccessModal() {
    const modal = document.getElementById("order-success-modal");
    if (modal) modal.classList.remove("active");
    document.body.classList.remove("modal-open");
  }

  // --- Sell Book Modal (Community Marketplace) ---
  openSellModal() {
    const modal = document.getElementById("sell-book-modal");
    if (modal) {
      modal.classList.add("active");
      document.body.classList.add("modal-open");
      const form = document.getElementById("sell-book-form");
      if (form) form.reset();
      this.clearCoverImagePreview();
    }
  }

  closeSellModal() {
    const modal = document.getElementById("sell-book-modal");
    if (modal) {
      modal.classList.remove("active");
      document.body.classList.remove("modal-open");
      const form = document.getElementById("sell-book-form");
      if (form) form.reset();
      this.clearCoverImagePreview();
    }
  }

  async handleSellBook() {
    const titleAm  = document.getElementById("sell-title-am")?.value.trim() || "";
    const titleEn  = document.getElementById("sell-title-en")?.value.trim() || "";
    const authorAm = document.getElementById("sell-author-am")?.value.trim() || "";
    const authorEn = document.getElementById("sell-author-en")?.value.trim() || "";
    const category = document.getElementById("sell-category")?.value || "fiction";
    const price    = parseFloat(document.getElementById("sell-price")?.value) || 350;
    const pages    = parseInt(document.getElementById("sell-pages")?.value, 10) || 280;
    const descAm   = document.getElementById("sell-desc-am")?.value.trim() || "";
    const descEn   = document.getElementById("sell-desc-en")?.value.trim() || "";

    const sellerName     = document.getElementById("sell-seller-name")?.value.trim() || "";
    const sellerPhone    = document.getElementById("sell-seller-phone")?.value.trim() || "";
    const sellerTelegram = document.getElementById("sell-seller-telegram")?.value.trim() || "";
    const sellerLocation = document.getElementById("sell-seller-location")?.value.trim() || "";
    const sellerFacebook = document.getElementById("sell-seller-facebook")?.value.trim() || "";
    const sellerInstagram = document.getElementById("sell-seller-instagram")?.value.trim() || "";
    const condition      = document.getElementById("sell-book-condition")?.value || "new";

    if (!titleAm && !titleEn) { this.showToast("እባክዎ የመጽሐፉን ርዕስ ያስገቡ"); return; }
    if (!sellerName)           { this.showToast("እባክዎ ስምዎን ያስገቡ"); return; }
    if (!sellerPhone)          { this.showToast("እባክዎ ስልክ ቁጥርዎን ያስገቡ"); return; }
    if (!sellerTelegram)       { this.showToast("እባክዎ የቴሌግራም አካውንት ያስገቡ"); return; }

    // Validate Ethiopian phone number (09... / 07... / +2519 / +2517)
    const phoneClean = sellerPhone.replace(/[\s\-]/g, "");
    const isEthPhone = /^(09|07|\+2519|\+2517)\d{8}$/.test(phoneClean);
    if (!isEthPhone) {
      this.showToast(i18n.getLang() === "am"
        ? "እባክዎ ትክክለኛ የኢትዮጵያ ስልክ ቁጥር ያስገቡ (09... ወይም 07...)"
        : "Please enter a valid Ethiopian phone number (09... or 07...)");
      return;
    }

    // Normalize Telegram handle: strip leading "t.me/" if a full link was pasted.
    // Phone numbers are kept as-is so the details modal builds a "+251" phone link.
    let telegram = sellerTelegram.trim();
    const tgMatch = telegram.match(/t\.me\/(.+)$/i);
    if (tgMatch) telegram = tgMatch[1].trim();
    if (telegram.startsWith("@")) telegram = "@" + telegram.replace(/^@+/, "");

    // Resolve gallery images: uploaded photos > URL input > default placeholder
    const coverUrl = document.getElementById("sell-cover-url")?.value.trim() || "";
    const placeholderCover = "assets/books/fikir_eske_meqabir.svg";
    let images = [];
    if (this.uploadedCovers.length > 0) {
      images = [...this.uploadedCovers];
    } else if (coverUrl) {
      images = [coverUrl];
    } else {
      images = [placeholderCover];
    }
    const coverImage = images[0];

    const newBook = {
      id: "community-" + Date.now(),
      title:  { en: titleEn || titleAm, am: titleAm || titleEn },
      author: { en: authorEn || authorAm, am: authorAm || authorEn },
      category,
      price,
      rating: 5.0,
      reviewsCount: 1,
      isBestseller: false,
      isFeatured: true,
      condition,
      language: { en: "Amharic", am: "አማርኛ" },
      pages,
      publishedYear: new Date().getFullYear().toString(),
      isbn: "978-COMM-" + Math.floor(1000 + Math.random() * 9000),
      coverImage,
      images,
      synopsis: {
        en: descEn || "A book listed by a community seller on Abay Books.",
        am: descAm || "ዓባይ መጽሐፍት ላይ ከማህበረሰቡ ሻጭ የቀረበ መጽሐፍ።"
      },
      seller: {
        name: sellerName,
        nameAm: sellerName,
        phone: sellerPhone,
        telegram: telegram,
        location: sellerLocation,
        social: {
          facebook: sellerFacebook,
          instagram: sellerInstagram
        },
        isOfficial: false
      }
    };

    const submitBtn = document.querySelector("#sell-book-form button[type='submit']");
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = i18n.getLang() === "am" ? "በመላክ ላይ..." : "Submitting...";
    }

    if (window.abayApi && typeof window.abayApi.submitBook === "function") {
      try {
        const res = await window.abayApi.submitBook(newBook);
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = i18n.getLang() === "am" ? "መጽሐፉን መዝግብ" : "Submit Book";
        }
        this.closeSellModal();
        if (res.isRemote) {
          // Re-submission guard: if this exact book was previously stored
          // locally (offline), remove it so it isn't rendered twice.
          this.removeLocalCustomBook(b =>
            b.title?.en === newBook.title.en &&
            b.title?.am === newBook.title.am &&
            b.seller?.phone === newBook.seller.phone
          );
          this.showToast(i18n.getLang() === "am"
            ? "✅ መጽሐፍዎ ለግምገማ ተልኳል! ከአስተዳዳሪው ሲጸድቅ በመደብሩ ላይ ይታያል።"
            : "✅ Book submitted for review! It will appear once approved by admin.");
        } else {
          this.books.push(newBook);
          this.renderCatalog();
          this.showToast(i18n.t("book_added_toast") || "✅ መጽሐፉ ለሽያጭ ተመዝግቧል!");
        }
        return;
      } catch (err) {
        console.error("Submit error:", err);
      }
    }

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = i18n.getLang() === "am" ? "መጽሐፉን መዝግብ" : "Submit Book";
    }

    try {
      const saved = JSON.parse(localStorage.getItem("abay_custom_books") || "[]");
      saved.push(newBook);
      localStorage.setItem("abay_custom_books", JSON.stringify(saved));
    } catch (err) {
      this.closeSellModal();
      this.showToast(i18n.getLang() === "am"
        ? "ይቅርታ፣ የማከማቻ ቦታ ሞልቷል። እባክዎ ጥቂት ወይም ትንሽ ፎቶዎች በመጠቀም እንደገና ይሞክሩ"
        : "Storage is full. Please try again with fewer or smaller photos.");
      return;
    }

    this.books.push(newBook);
    this.renderCatalog();
    this.closeSellModal();
    this.showToast(i18n.t("book_added_toast") || "✅ መጽሐፉ ለሽያጭ ተመዝግቧል!");
  }

  async processCoverImageFiles(fileList) {
    const MAX_BOOK_IMAGES = 4;
    const isImageFile = f => (f && f.type && f.type.startsWith("image/")) || (f && /\.(jpe?g|png|webp|gif|svg|avif|bmp)$/i.test(f.name || ""));
    const files = [...fileList].filter(isImageFile);

    if (files.length === 0) {
      this.showToast(i18n.getLang() === "am" ? "እባክዎ ትክክለኛ የፎቶ ፋይል ይምረጡ (JPG, PNG, WEBP)" : "Please select a valid image file (JPG, PNG, WEBP)");
      return;
    }

    const remaining = MAX_BOOK_IMAGES - this.uploadedCovers.length;
    const toAdd = files.slice(0, remaining);
    const skipped = files.length - toAdd.length;

    for (const file of toAdd) {
      const dataUrl = await this.resizeImage(file);
      if (dataUrl) this.uploadedCovers.push(dataUrl);
    }

    this.renderCoverPreviews();

    if (skipped > 0) {
      this.showToast(i18n.getLang() === "am"
        ? `እስከ ${MAX_BOOK_IMAGES} ፎቶዎች ብቻ መምረጥ ይችላሉ`
        : `You can select up to ${MAX_BOOK_IMAGES} photos`);
    }
  }

  resizeImage(file) {
    return new Promise((resolve) => {
      const isImageFile = file && ((file.type && file.type.startsWith("image/")) || /\.(jpe?g|png|webp|gif|svg|avif|bmp)$/i.test(file.name || ""));
      if (!isImageFile) return resolve(null);
      const reader = new FileReader();
      reader.onerror = () => resolve(null);
      reader.onload = (e) => {
        const original = e.target.result;
        const img = new Image();
        img.onerror = () => resolve(original);
        img.onload = () => {
          const MAX_DIM = 900;
          let { width, height } = img;
          if (width > MAX_DIM || height > MAX_DIM) {
            const scale = MAX_DIM / Math.max(width, height);
            width = Math.round(width * scale);
            height = Math.round(height * scale);
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          // Fill background with white in case of transparent PNG
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const resized = canvas.toDataURL("image/jpeg", 0.8);
          // Keep the original when re-encoding produces a larger file
          resolve(resized.length < original.length ? resized : original);
        };
        img.src = original;
      };
      reader.readAsDataURL(file);
    });
  }

  renderCoverPreviews() {
    const thumbnailsBox = document.getElementById("cover-thumbnails");
    const previewBox = document.getElementById("dropzone-preview-box");
    const prompt = document.getElementById("dropzone-prompt");
    const urlInput = document.getElementById("sell-cover-url");
    const isAm = i18n.getLang() === "am";

    const displayList = this.uploadedCovers.length > 0
      ? this.uploadedCovers
      : (urlInput?.value.trim() ? [urlInput.value.trim()] : []);

    if (thumbnailsBox) {
      thumbnailsBox.innerHTML = displayList.map((src, i) => `
        <div class="cover-thumb">
          <img src="${src}" alt="${isAm ? `የመጽሐፍ ፎቶ ${i + 1}` : `Book photo ${i + 1}`}" onerror="this.src='assets/books/fikir_eske_meqabir.svg'">
          ${i === 0 ? `<span class="cover-thumb-cover-tag">${isAm ? "ሽፋን" : "Cover"}</span>` : ""}
          <button type="button" class="cover-thumb-remove" data-index="${i}" aria-label="Remove photo ${i + 1}" title="Remove">&times;</button>
        </div>
      `).join("");
    }
    if (previewBox) previewBox.classList.toggle("hidden", displayList.length === 0);
    if (prompt) prompt.classList.toggle("hidden", displayList.length > 0);
    this.updateCoverCount();
  }

  updateCoverCount() {
    const countEl = document.getElementById("cover-upload-count");
    if (!countEl) return;
    const isAm = i18n.getLang() === "am";
    if (this.uploadedCovers.length === 0) {
      countEl.textContent = "";
      return;
    }
    countEl.textContent = isAm
      ? `${this.uploadedCovers.length}/4 ፎቶዎች ተመርጠዋል`
      : `${this.uploadedCovers.length}/4 photos selected`;
  }

  removeUploadedCover(index) {
    if (index < 0 || index >= this.uploadedCovers.length) {
      const urlInput = document.getElementById("sell-cover-url");
      if (urlInput) urlInput.value = "";
      this.renderCoverPreviews();
      return;
    }
    this.uploadedCovers.splice(index, 1);
    this.renderCoverPreviews();
  }

  clearCoverImagePreview() {
    this.uploadedCovers = [];
    this.renderCoverPreviews();
    const fileInput = document.getElementById("sell-cover-file");
    if (fileInput) fileInput.value = "";
    const urlInput = document.getElementById("sell-cover-url");
    if (urlInput) urlInput.value = "";
  }

  // --- Notification Toast ---
  showToast(message) {
    const toast = document.getElementById("global-toast");
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");

    if (this.toastTimeout) clearTimeout(this.toastTimeout);
    this.toastTimeout = setTimeout(() => {
      toast.classList.remove("show");
    }, 3000);
  }
}

// Instantiate and expose globally
let app;
document.addEventListener("DOMContentLoaded", () => {
  app = new AbayStoreApp();
});
