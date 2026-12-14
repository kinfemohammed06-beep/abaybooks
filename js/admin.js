(function () {
  const state = {
    token: localStorage.getItem("abay_admin_token") || null,
    admin: null,
    books: [],
    orders: [],
    currentTab: "books",
    currentStatusFilter: "all",
    searchQuery: "",
    pendingDeleteId: null
  };

  const DOM = {
    loginSection: document.getElementById("login-section"),
    dashboardSection: document.getElementById("dashboard-section"),
    navUserSection: document.getElementById("nav-user-section"),
    currentAdminEmail: document.getElementById("current-admin-email"),
    loginForm: document.getElementById("login-form"),
    loginEmail: document.getElementById("login-email"),
    loginPassword: document.getElementById("login-password"),
    loginAlert: document.getElementById("login-alert"),
    btnLoginSubmit: document.getElementById("btn-login-submit"),
    btnLogout: document.getElementById("btn-logout"),

    statTotal: document.getElementById("stat-total"),
    statPending: document.getElementById("stat-pending"),
    statApproved: document.getElementById("stat-approved"),
    statOrders: document.getElementById("stat-orders"),
    tabPendingBadge: document.getElementById("tab-pending-badge"),

    booksLoading: document.getElementById("books-loading"),
    booksContainer: document.getElementById("books-container"),
    booksEmpty: document.getElementById("books-empty"),
    booksSearchInput: document.getElementById("books-search-input"),

    tabContentBooks: document.getElementById("tab-content-books"),
    tabContentOrders: document.getElementById("tab-content-orders"),
    ordersTableBody: document.getElementById("orders-table-body"),

    deleteModal: document.getElementById("delete-modal"),
    deleteBookTitle: document.getElementById("delete-book-title"),
    btnCancelDelete: document.getElementById("btn-cancel-delete"),
    btnConfirmDelete: document.getElementById("btn-confirm-delete"),

    btnOpenAddModal: document.getElementById("btn-open-add-modal"),
    addBookModal: document.getElementById("add-book-modal"),
    btnCloseAddModal: document.getElementById("btn-close-add-modal"),
    btnCancelAddModal: document.getElementById("btn-cancel-add-modal"),
    adminAddBookForm: document.getElementById("admin-add-book-form"),
    adminCoverFile: document.getElementById("admin-cover-file"),
    adminCoverUrl: document.getElementById("admin-cover-url"),
    adminCoverPreviewBox: document.getElementById("admin-cover-preview-box"),
    adminCoverPreviewImg: document.getElementById("admin-cover-preview-img"),
    btnSubmitAddBook: document.getElementById("btn-submit-add-book"),

    toast: document.getElementById("admin-toast")
  };

  function escapeHtml(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function compressImageFile(file, maxDim = 900, quality = 0.82) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const scale = maxDim / Math.max(width, height);
            width = Math.round(width * scale);
            height = Math.round(height * scale);
          }
          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const resized = canvas.toDataURL("image/jpeg", quality);
          resolve(resized.length < e.target.result.length ? resized : e.target.result);
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function showToast(msg) {
    DOM.toast.textContent = msg;
    DOM.toast.classList.add("active");
    setTimeout(() => DOM.toast.classList.remove("active"), 3500);
  }

  function showAlert(msg) {
    DOM.loginAlert.textContent = msg;
    DOM.loginAlert.style.display = "block";
  }

  function hideAlert() {
    DOM.loginAlert.style.display = "none";
  }

  const API_BASE = (function () {
    if (typeof window === "undefined" || !window.location) return "";
    const proto = window.location.protocol;
    const port = window.location.port;
    if (proto === "file:" || ["5500", "5501", "5502", "8080", "5173"].includes(port)) {
      return "http://localhost:3000";
    }
    return "";
  })();

  function apiUrl(url) {
    if (url.startsWith("http://") || url.startsWith("https://")) return url;
    return API_BASE + url;
  }

  async function safeJson(res) {
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      return await res.json();
    }
    const text = await res.text();
    if (text.trim().startsWith("<")) {
      throw new Error(
        "የሰርቨር ችግር፦ ሰርቨሩ የኤፒአይ (JSON) ምላሽ ከመስጠት ይልቅ የድር ገጽ (HTML) መልሷል። እባክዎ ሰርቨሩ በ http://localhost:3000 መስራቱን ወይም በፕሌስክ (Plesk) ላይ ሪቨርስ ፕሮክሲው መስተካከሉን ያረጋግጡ።"
      );
    }
    throw new Error("ያልተጠበቀ የሰርቨር ምላሽ፦ " + text.slice(0, 100));
  }

  async function authFetch(url, options = {}) {
    const headers = {
      "Content-Type": "application/json",
      ...(options.headers || {})
    };
    if (state.token) {
      headers["Authorization"] = `Bearer ${state.token}`;
    }
    const res = await fetch(apiUrl(url), { ...options, headers });
    if (res.status === 401) {
      logout();
      throw new Error("Session expired. Please log in again.");
    }
    return res;
  }

  async function checkSession() {
    if (!state.token) {
      showLogin();
      return;
    }

    try {
      const res = await authFetch("/api/admin/me");
      if (res.ok) {
        const data = await safeJson(res);
        state.admin = data.admin;
        showDashboard();
        loadAllData();
      } else {
        logout();
      }
    } catch (e) {
      logout();
    }
  }

  function showLogin() {
    DOM.loginSection.style.display = "block";
    DOM.dashboardSection.style.display = "none";
    DOM.navUserSection.style.display = "none";
  }

  function showDashboard() {
    DOM.loginSection.style.display = "none";
    DOM.dashboardSection.style.display = "block";
    DOM.navUserSection.style.display = "flex";
    DOM.currentAdminEmail.textContent = state.admin?.email || "Admin";
  }

  function logout() {
    state.token = null;
    state.admin = null;
    localStorage.removeItem("abay_admin_token");
    showLogin();
  }

  async function handleLogin(e) {
    e.preventDefault();
    hideAlert();
    DOM.btnLoginSubmit.disabled = true;
    DOM.btnLoginSubmit.textContent = "በመግባት ላይ...";

    const email = DOM.loginEmail.value.trim();
    const password = DOM.loginPassword.value;

    try {
      const res = await fetch(apiUrl("/api/admin/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
      });

      const data = await safeJson(res);

      if (!res.ok || !data.success) {
        throw new Error(data.error || "የተሳሳተ ኢሜይል ወይም የይለፍ ቃል");
      }

      state.token = data.token;
      state.admin = data.admin;
      localStorage.setItem("abay_admin_token", data.token);

      showDashboard();
      loadAllData();
      showToast("እንኳን ደህና መጡ! (Login successful)");
    } catch (err) {
      showAlert(err.message);
    } finally {
      DOM.btnLoginSubmit.disabled = false;
      DOM.btnLoginSubmit.textContent = "ይግቡ (Sign In)";
    }
  }

  async function loadAllData() {
    await Promise.all([loadBooks(), loadOrders()]);
  }

  async function loadBooks() {
    DOM.booksLoading.style.display = "block";
    DOM.booksContainer.style.display = "none";
    DOM.booksEmpty.style.display = "none";

    try {
      const res = await authFetch(`/api/admin/books?status=${state.currentStatusFilter}`);
      const data = await safeJson(res);
      if (data.success) {
        state.books = data.books || [];

        // Update stats
        if (data.stats) {
          DOM.statTotal.textContent = data.stats.total || 0;
          DOM.statPending.textContent = data.stats.pending || 0;
          DOM.statApproved.textContent = data.stats.approved || 0;

          if (data.stats.pending > 0) {
            DOM.tabPendingBadge.style.display = "inline-block";
            DOM.tabPendingBadge.textContent = data.stats.pending;
          } else {
            DOM.tabPendingBadge.style.display = "none";
          }
        }

        renderBooks();
      }
    } catch (err) {
      showToast("መጻሕፍትን ማግኘት አልተቻለም፦ " + err.message);
    } finally {
      DOM.booksLoading.style.display = "none";
    }
  }

  function renderBooks() {
    const query = state.searchQuery.toLowerCase();
    const filtered = state.books.filter(b => {
      const title = ((b.title?.am || "") + " " + (b.title?.en || "")).toLowerCase();
      const authorStr = typeof b.author === "object" && b.author !== null ? ((b.author.am || "") + " " + (b.author.en || "")) : String(b.author || "");
      const author = authorStr.toLowerCase();
      const seller = (b.seller?.name || "").toLowerCase() + " " + (b.seller?.phone || "");
      return title.includes(query) || author.includes(query) || seller.includes(query);
    });

    if (filtered.length === 0) {
      DOM.booksContainer.style.display = "none";
      DOM.booksEmpty.style.display = "block";
      return;
    }

    DOM.booksEmpty.style.display = "none";
    DOM.booksContainer.style.display = "grid";
    DOM.booksContainer.innerHTML = filtered.map(b => {
      const title = b.title?.am || b.title?.en || "ያልተሰየመ መጽሐፍ";
      const authorDisplay = typeof b.author === "object" && b.author !== null ? (b.author.am || b.author.en || "ያልታወቀ ደራሲ") : (b.author || "ያልታወቀ ደራሲ");
      const cover = b.coverImage || (b.images && b.images[0]) || "assets/images/book-placeholder.jpg";
      const statusBadge = b.status === "approved"
        ? `<span class="badge badge-approved">የጸደቀ (Approved)</span>`
        : b.status === "rejected"
        ? `<span class="badge badge-rejected">ውድቅ የተደረገ (Rejected)</span>`
        : `<span class="badge badge-pending">ውሳኔ የሚጠብቅ (Pending)</span>`;

      const safeTgUsername = (b.seller?.telegram || "").replace(/^@/, "").replace(/[^a-zA-Z0-9_]/g, "");
      const sellerTelegram = safeTgUsername ? `@${safeTgUsername}` : "አልተጠቀሰም";
      const tgUrl = safeTgUsername ? `https://t.me/${safeTgUsername}` : "#";

      return `
        <div class="book-card" id="card-${escapeHtml(b.id)}">
          <div class="book-card-top">
            <img src="${escapeHtml(cover)}" alt="${escapeHtml(title)}" class="book-thumb" onerror="this.src='https://placehold.co/70x95/e2e8f0/1e3a8a?text=Book'">
            <div class="book-card-info">
              <div style="margin-bottom: 0.35rem;">${statusBadge}</div>
              <h3 class="book-card-title">${escapeHtml(title)}</h3>
              <div class="book-card-author">✍️ ${escapeHtml(authorDisplay)} · ${escapeHtml(b.condition || "ጥሩ")}</div>
              <div class="book-card-price">${escapeHtml(b.price)} ETB</div>
            </div>
          </div>

          <div class="seller-box">
            <div class="seller-box-title">👤 የሻጭ መረጃ (Seller Details)</div>
            <div class="seller-line"><span>ስም፦</span> <strong>${escapeHtml(b.seller?.name || "አልታወቀም")}</strong></div>
            <div class="seller-line"><span>ስልክ/ቴሌብር፦</span> <a href="tel:${escapeHtml(b.seller?.phone || "")}">${escapeHtml(b.seller?.phone || "—")}</a></div>
            <div class="seller-line"><span>ቴሌግራም፦</span> <a href="${escapeHtml(tgUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(sellerTelegram)}</a></div>
            <div class="seller-line"><span>አድራሻ፦</span> <span>${escapeHtml(b.seller?.location || "አዲስ አበባ")}</span></div>
          </div>

          <div class="book-actions">
            ${b.status !== "approved" ? `
              <button class="btn-action btn-approve" onclick="window.adminActions.approveBook('${escapeQuotes(b.id)}')">
                ✅ አጽድቅ (Approve)
              </button>
            ` : `
              <button class="btn-action btn-reject" onclick="window.adminActions.rejectBook('${escapeQuotes(b.id)}')">
                ⏸️ ሰርዝ (Reject)
              </button>
            `}
            <button class="btn-action btn-delete" title="ይህንን መጽሐፍ በቋሚነት አጥፋ" onclick="window.adminActions.promptDelete('${escapeQuotes(b.id)}', '${escapeQuotes(title)}')">
              🗑️ አጥፋ (Delete)
            </button>
          </div>
        </div>
      `;
    }).join("");
  }

  function escapeQuotes(str) {
    return (str || "").replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/"/g, "&quot;");
  }

  async function loadOrders() {
    try {
      const res = await authFetch("/api/admin/orders");
      const data = await safeJson(res);
      if (data.success) {
        state.orders = data.orders || [];
        DOM.statOrders.textContent = state.orders.length;
        renderOrders();
      }
    } catch (err) {
      console.error("Orders load failed:", err);
    }
  }

  function renderOrders() {
    if (state.orders.length === 0) {
      DOM.ordersTableBody.innerHTML = `<tr><td colspan="7" style="text-align:center; padding: 2rem;">ምንም ትዕዛዝ አልተገኘም (No orders yet)</td></tr>`;
      return;
    }

    DOM.ordersTableBody.innerHTML = state.orders.map(o => {
      const itemsSummary = (o.items || []).map(i => `• ${escapeHtml(i.titleAm || i.titleEn || "Book")} (x${escapeHtml(i.quantity)})`).join("<br>");
      const rawTxnRef = o.transaction_ref || "COD";
      const formattedTxnRef = rawTxnRef.split(" | ").map(escapeHtml).join("<br>");

      return `
        <tr>
          <td><strong>#${escapeHtml(o.id)}</strong><br><small style="color: var(--text-muted);">${new Date(o.created_at).toLocaleDateString()}</small></td>
          <td><strong>${escapeHtml(o.customer_name)}</strong><br><a href="tel:${escapeHtml(o.customer_phone)}">${escapeHtml(o.customer_phone)}</a></td>
          <td>${escapeHtml(o.customer_subcity || "")}<br><small style="color: var(--text-muted);">${escapeHtml(o.customer_address || "")}</small></td>
          <td>${itemsSummary || "—"}</td>
          <td><strong>${escapeHtml(o.payment_method)}</strong><br><small style="display: block; line-height: 1.4; margin-top: 4px;">${formattedTxnRef}</small></td>
          <td><strong style="color: var(--accent);">${escapeHtml(o.total)} ETB</strong></td>
          <td>
            <select class="order-status-select" onchange="window.adminActions.updateOrderStatus('${escapeQuotes(o.id)}', this.value)">
              <option value="PENDING" ${o.status === "PENDING" ? "selected" : ""}>PENDING</option>
              <option value="CONFIRMED" ${o.status === "CONFIRMED" ? "selected" : ""}>CONFIRMED</option>
              <option value="DELIVERED" ${o.status === "DELIVERED" ? "selected" : ""}>DELIVERED</option>
              <option value="CANCELLED" ${o.status === "CANCELLED" ? "selected" : ""}>CANCELLED</option>
            </select>
          </td>
        </tr>
      `;
    }).join("");
  }

  // Actions exposed globally
  window.adminActions = {
    async approveBook(id) {
      try {
        const res = await authFetch(`/api/admin/books/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: "approved" })
        });
        if (res.ok) {
          showToast("✅ መጽሐፉ ጸድቋል! አሁን በመደብሩ ላይ ይታያል። (Book approved and live!)");
          loadBooks();
        }
      } catch (e) {
        showToast("ስህተት ተከስቷል፦ " + e.message);
      }
    },

    async rejectBook(id) {
      try {
        const res = await authFetch(`/api/admin/books/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: "rejected" })
        });
        if (res.ok) {
          showToast("መጽሐፉ ውድቅ ተደርጓል (Book marked rejected)");
          loadBooks();
        }
      } catch (e) {
        showToast("ስህተት ተከስቷል፦ " + e.message);
      }
    },

    promptDelete(id, title) {
      state.pendingDeleteId = id;
      DOM.deleteBookTitle.textContent = title;
      DOM.deleteModal.classList.add("active");
    },

    async executeDelete() {
      if (!state.pendingDeleteId) return;
      const id = state.pendingDeleteId;
      try {
        const res = await authFetch(`/api/admin/books/${id}`, {
          method: "DELETE"
        });
        if (res.ok) {
          showToast("🗑️ መጽሐፉ ከዳታቤዝ ላይ ተሰርዟል! (Book permanently deleted)");
          DOM.deleteModal.classList.remove("active");
          state.pendingDeleteId = null;
          loadBooks();
        }
      } catch (e) {
        showToast("መሰረዝ አልተቻለም፦ " + e.message);
      }
    },

    async updateOrderStatus(id, status) {
      try {
        const res = await authFetch(`/api/admin/orders/${id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status })
        });
        if (res.ok) {
          showToast(`የትዕዛዝ ሁኔታ ወደ ${status} ተቀይሯል`);
        }
      } catch (e) {
        showToast("የትዕዛዝ ሁኔታ መቀየር አልተቻለም");
      }
    }
  };

  // --- Admin Add Book Modal Logic ---
  let adminUploadedCoverBase64 = "";

  function openAddModal() {
    if (!DOM.addBookModal) return;
    adminUploadedCoverBase64 = "";
    if (DOM.adminAddBookForm) DOM.adminAddBookForm.reset();
    if (DOM.adminCoverPreviewBox) DOM.adminCoverPreviewBox.style.display = "none";
    if (DOM.adminCoverPreviewImg) DOM.adminCoverPreviewImg.src = "";
    DOM.addBookModal.classList.add("active");
  }

  function closeAddModal() {
    if (!DOM.addBookModal) return;
    DOM.addBookModal.classList.remove("active");
    if (DOM.adminAddBookForm) DOM.adminAddBookForm.reset();
    adminUploadedCoverBase64 = "";
  }

  if (DOM.adminCoverFile) {
    DOM.adminCoverFile.addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        adminUploadedCoverBase64 = await compressImageFile(file, 900, 0.82);
        if (DOM.adminCoverPreviewImg) DOM.adminCoverPreviewImg.src = adminUploadedCoverBase64;
        if (DOM.adminCoverPreviewBox) DOM.adminCoverPreviewBox.style.display = "block";
      } catch (err) {
        console.error("Cover compression failed:", err);
      }
    });
  }

  if (DOM.adminCoverUrl) {
    DOM.adminCoverUrl.addEventListener("input", () => {
      const url = DOM.adminCoverUrl.value.trim();
      if (url && !adminUploadedCoverBase64) {
        if (DOM.adminCoverPreviewImg) DOM.adminCoverPreviewImg.src = url;
        if (DOM.adminCoverPreviewBox) DOM.adminCoverPreviewBox.style.display = "block";
      } else if (!url && !adminUploadedCoverBase64) {
        if (DOM.adminCoverPreviewBox) DOM.adminCoverPreviewBox.style.display = "none";
      }
    });
  }

  async function handleAdminAddBook(e) {
    e.preventDefault();
    if (DOM.btnSubmitAddBook) {
      DOM.btnSubmitAddBook.disabled = true;
      DOM.btnSubmitAddBook.textContent = "በመመዝገብ ላይ...";
    }

    const titleAm = document.getElementById("admin-title-am")?.value.trim() || "";
    const titleEn = document.getElementById("admin-title-en")?.value.trim() || "";
    const authorAm = document.getElementById("admin-author-am")?.value.trim() || "";
    const authorEn = document.getElementById("admin-author-en")?.value.trim() || "";
    const category = document.getElementById("admin-category")?.value || "fiction";
    const price = parseFloat(document.getElementById("admin-price")?.value) || 350;
    const condition = document.getElementById("admin-condition")?.value || "new";
    const pages = parseInt(document.getElementById("admin-pages")?.value, 10) || 280;
    const year = document.getElementById("admin-year")?.value.trim() || new Date().getFullYear().toString();
    const descAm = document.getElementById("admin-desc-am")?.value.trim() || "";
    const descEn = document.getElementById("admin-desc-en")?.value.trim() || "";
    const urlInput = DOM.adminCoverUrl?.value.trim() || "";

    const coverImage = adminUploadedCoverBase64 || urlInput || "assets/books/fikir_eske_meqabir.svg";

    const payload = {
      title: { am: titleAm || titleEn, en: titleEn || titleAm },
      author: { am: authorAm || authorEn, en: authorEn || authorAm },
      category,
      price,
      condition,
      pages,
      publishedYear: year,
      coverImage,
      synopsis: { am: descAm, en: descEn },
      seller: {
        name: "Abay Books (Official)",
        nameAm: "ዓባይ መጽሐፍት (ዋና መደብር)",
        phone: "0954987935",
        telegram: "@Abaybook1",
        isOfficial: true
      },
      status: "approved"
    };

    try {
      const res = await authFetch("/api/admin/books", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      const data = await safeJson(res);
      if (!res.ok || !data.success) {
        throw new Error(data.error || "መጽሐፉን መመዝገብ አልተቻለም");
      }

      showToast("✅ አዲሱ መጽሐፍ በመደብሩ ላይ በተሳካ ሁኔታ ተጨምሯል!");
      closeAddModal();
      loadBooks();
    } catch (err) {
      showToast("ስህተት፦ " + err.message);
    } finally {
      if (DOM.btnSubmitAddBook) {
        DOM.btnSubmitAddBook.disabled = false;
        DOM.btnSubmitAddBook.textContent = "💾 መጽሐፉን መዝግብ (Save Book)";
      }
    }
  }

  // Event listeners
  DOM.loginForm.addEventListener("submit", handleLogin);
  DOM.btnLogout.addEventListener("click", logout);

  if (DOM.btnOpenAddModal) DOM.btnOpenAddModal.addEventListener("click", openAddModal);
  if (DOM.btnCloseAddModal) DOM.btnCloseAddModal.addEventListener("click", closeAddModal);
  if (DOM.btnCancelAddModal) DOM.btnCancelAddModal.addEventListener("click", closeAddModal);
  if (DOM.adminAddBookForm) DOM.adminAddBookForm.addEventListener("submit", handleAdminAddBook);
  if (DOM.addBookModal) {
    DOM.addBookModal.addEventListener("click", (e) => {
      if (e.target === DOM.addBookModal) closeAddModal();
    });
  }

  DOM.btnCancelDelete.addEventListener("click", () => {
    DOM.deleteModal.classList.remove("active");
    state.pendingDeleteId = null;
  });
  DOM.btnConfirmDelete.addEventListener("click", window.adminActions.executeDelete);

  // Search
  DOM.booksSearchInput.addEventListener("input", (e) => {
    state.searchQuery = e.target.value.trim();
    renderBooks();
  });

  // Filter pills
  document.querySelectorAll(".filter-pill").forEach(btn => {
    btn.addEventListener("click", (e) => {
      document.querySelectorAll(".filter-pill").forEach(p => p.classList.remove("active"));
      e.target.classList.add("active");
      state.currentStatusFilter = e.target.dataset.status || "all";
      loadBooks();
    });
  });

  // Tabs
  document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", (e) => {
      document.querySelectorAll(".tab-btn").forEach(t => t.classList.remove("active"));
      const target = e.currentTarget;
      target.classList.add("active");
      state.currentTab = target.dataset.tab;

      if (state.currentTab === "books") {
        DOM.tabContentBooks.style.display = "block";
        DOM.tabContentOrders.style.display = "none";
      } else {
        DOM.tabContentBooks.style.display = "none";
        DOM.tabContentOrders.style.display = "block";
        loadOrders();
      }
    });
  });

  // Start by checking token
  checkSession();
})();