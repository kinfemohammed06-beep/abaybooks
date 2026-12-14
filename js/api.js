/**
 * Abay Books - Client API Helper
 * Communicates with the Node.js/Express backend, with graceful fallback to localStorage when offline.
 */
(function (window) {
  const API_BASE = window.location.origin && window.location.origin.startsWith("http")
    ? window.location.origin
    : "http://localhost:3000";

  const abayApi = {
    baseUrl: API_BASE,

    /**
     * Check if backend server is online
     */
    async isOnline() {
      try {
        const res = await fetch(`${this.baseUrl}/api/health`, { method: "GET", signal: AbortSignal.timeout(2000) });
        return res.ok;
      } catch (e) {
        return false;
      }
    },

/**
     * Get approved community books for the public catalog.
     * Returns { online, books } so callers can distinguish "server is up but
     * has no approved books" from "server unreachable, using local cache".
     */
    async getApprovedBooks() {
      try {
        const res = await fetch(`${this.baseUrl}/api/books`, { signal: AbortSignal.timeout(10000) });
        if (res.ok) {
          const contentType = res.headers.get("content-type") || "";
          const data = contentType.includes("application/json") ? await res.json() : null;
          if (data && data.success && Array.isArray(data.books)) {
            return { online: true, books: data.books };
          }
          // Server answered, but the payload was not the expected catalog —
          // treat it as authoritative (empty) rather than a sync failure.
          return { online: true, books: [] };
        }
      } catch (err) {
        console.warn("[AbayApi] Backend unavailable, falling back to localStorage:", err.message);
      }

      // Offline fallback: load from localStorage
      return { online: false, books: this.getLocalCustomBooks() };
    },

    /**
     * Books previously submitted while offline (local-only cache).
     */
    getLocalCustomBooks() {
      try {
        return JSON.parse(localStorage.getItem("abay_custom_books") || "[]");
      } catch (e) {
        return [];
      }
    },

    /**
     * Submit a community book for admin approval
     */
    async submitBook(bookData) {
      try {
        const res = await fetch(`${this.baseUrl}/api/books`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bookData),
          signal: AbortSignal.timeout(8000)
        });

        if (res.ok) {
          const data = await res.json();
          return { success: true, book: data.book, message: data.message, isRemote: true };
        }
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || "Submission failed on server");
      } catch (err) {
        console.warn("[AbayApi] Server submit failed or offline, saving locally:", err.message);
        // Fallback: save to localStorage
        const saved = JSON.parse(localStorage.getItem("abay_custom_books") || "[]");
        saved.push(bookData);
        localStorage.setItem("abay_custom_books", JSON.stringify(saved));
        return { success: true, book: bookData, message: "Saved locally (offline mode)", isRemote: false };
      }
    },

    /**
     * Submit a customer order
     */
    async submitOrder(orderData) {
      try {
        const res = await fetch(`${this.baseUrl}/api/orders`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(orderData),
          signal: AbortSignal.timeout(6000)
        });

        if (res.ok) {
          const data = await res.json();
          return { success: true, orderId: data.orderId, isRemote: true };
        }
      } catch (err) {
        console.warn("[AbayApi] Server order sync offline:", err.message);
      }

      return { success: true, orderId: orderData.orderId || orderData.id, isRemote: false };
    }
  };

  window.abayApi = abayApi;
})(window);
