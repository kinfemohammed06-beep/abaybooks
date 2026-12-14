// Abay Books - Ethiopian Local Payment Gateway & Checkout Processor

const PAYMENT_METHODS = {
  TELEBIRR: "telebirr",
  CBE: "cbe",
  CHAPA: "chapa",
  COD: "cod"
};

class PaymentManager {
  constructor() {
    this.selectedMethod = PAYMENT_METHODS.TELEBIRR;
    this.currentOrder = null;
  }

  setPaymentMethod(method) {
    if (Object.values(PAYMENT_METHODS).includes(method)) {
      this.selectedMethod = method;
      this.updatePaymentUI();
    }
  }

  updatePaymentUI() {
    // Highlight selected card
    document.querySelectorAll(".payment-method-card").forEach(card => {
      const isSelected = card.dataset.method === this.selectedMethod;
      card.classList.toggle("active", isSelected);
      const radio = card.querySelector("input[type='radio']");
      if (radio) radio.checked = isSelected;
    });

    // Show/hide relevant instruction boxes
    const telebirrBox = document.getElementById("pay-instructions-telebirr");
    const cbeBox = document.getElementById("pay-instructions-cbe");
    const chapaBox = document.getElementById("pay-instructions-chapa");
    const codBox = document.getElementById("pay-instructions-cod");
    const refContainer = document.getElementById("txn-ref-container");

    if (telebirrBox) telebirrBox.classList.toggle("hidden", this.selectedMethod !== PAYMENT_METHODS.TELEBIRR);
    if (cbeBox) cbeBox.classList.toggle("hidden", this.selectedMethod !== PAYMENT_METHODS.CBE);
    if (chapaBox) chapaBox.classList.toggle("hidden", this.selectedMethod !== PAYMENT_METHODS.CHAPA);
    if (codBox) codBox.classList.toggle("hidden", this.selectedMethod !== PAYMENT_METHODS.COD);

    // Transaction reference is mandatory for Telebirr and CBE, not required for COD or Chapa
    if (refContainer) {
      refContainer.classList.toggle("hidden", this.selectedMethod === PAYMENT_METHODS.COD || this.selectedMethod === PAYMENT_METHODS.CHAPA);
      const refInput = document.getElementById("checkout-txn-ref");
      if (refInput) {
        refInput.required = (this.selectedMethod === PAYMENT_METHODS.TELEBIRR || this.selectedMethod === PAYMENT_METHODS.CBE);
      }
    }
  }

  generateOrderId() {
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const dateStr = new Date().toISOString().slice(2, 7).replace("-", "");
    return `AB-${dateStr}-${randomNum}`;
  }

  validateForm(formData) {
    const errors = [];
    if (!formData.name || formData.name.trim().length < 2) {
      errors.push(i18n.getLang() === "am" ? "እባክዎ ሙሉ ስምዎን ያስገቡ" : "Please enter your full name");
    }

    const phoneClean = formData.phone ? formData.phone.replace(/[\s\-]/g, "") : "";
    const isEthPhone = /^(09|07|\+2519|\+2517)\d{8}$/.test(phoneClean);
    if (!isEthPhone) {
      errors.push(i18n.getLang() === "am" ? "እባክዎ ትክክለኛ የኢትዮጵያ ስልክ ቁጥር ያስገቡ (09... ወይም 07...)" : "Please enter a valid Ethiopian phone number (09... or 07...)");
    }

    if (!formData.subCity || formData.subCity === "") {
      errors.push(i18n.getLang() === "am" ? "እባክዎ የአዲስ አበባ ክፍለ ከተማ ይምረጡ" : "Please select your Addis Ababa sub-city");
    }

    if (!formData.address || formData.address.trim().length < 3) {
      errors.push(i18n.getLang() === "am" ? "እባክዎ ትክክለኛ የመኖሪያ ወይም የስራ ቦታ ምልክት ያስገቡ" : "Please enter your specific delivery landmark or street");
    }

    if (this.selectedMethod === PAYMENT_METHODS.TELEBIRR || this.selectedMethod === PAYMENT_METHODS.CBE) {
      if (formData.sellerTxnRefs && Object.keys(formData.sellerTxnRefs).length > 1) {
        for (const [key, val] of Object.entries(formData.sellerTxnRefs)) {
          if (!val || val.trim().length < 4) {
            const inputElem = typeof document !== "undefined" && typeof document.querySelector === "function"
              ? document.querySelector(`.checkout-seller-txn-input[data-seller-key="${key}"]`)
              : null;
            const sName = inputElem?.dataset?.sellerName || "ሻጭ";
            errors.push(i18n.getLang() === "am"
              ? `እባክዎ ለ${sName} የተከፈለበትን የግብይት ቁጥር (Transaction ID) ያስገቡ`
              : `Please enter the Transaction ID for ${sName}`);
          }
        }
      } else if (!formData.txnRef || formData.txnRef.trim().length < 4) {
        errors.push(i18n.getLang() === "am" ? "እባክዎ የግብይት መለያ ቁጥር (Transaction ID / Ref) ያስገቡ" : "Please enter the Transaction Reference ID from your payment SMS");
      }
    }

    return errors;
  }

  createOrder(customerDetails, cartItems, pricing) {
    const orderId = this.generateOrderId();
    const order = {
      orderId,
      createdAt: new Date().toISOString(),
      customer: customerDetails,
      items: cartItems.map(item => {
        const fallbackSeller = {
          name: "Abay Books (Official)",
          nameAm: "ዓባይ መጽሐፍት (ዋና መደብር)",
          phone: "0954987935",
          telegram: "@Abaybook1",
          isOfficial: true
        };
        const seller = item.seller || (item.book && item.book.seller) || fallbackSeller;
        const sellerKey = seller.phone || seller.telegram || seller.name;
        const itemTxnRef = (customerDetails.sellerTxnRefs && customerDetails.sellerTxnRefs[sellerKey])
          ? customerDetails.sellerTxnRefs[sellerKey]
          : customerDetails.txnRef;

        return {
          id: item.book.id,
          titleEn: item.book.title.en,
          titleAm: item.book.title.am,
          price: item.book.price,
          quantity: item.quantity,
          total: item.book.price * item.quantity,
          seller: {
            name: seller.name || "Abay Books",
            nameAm: seller.nameAm || seller.name || "ዓባይ መጽሐፍት",
            phone: seller.phone || "0954987935",
            telegram: seller.telegram || "@Abaybook1",
            isOfficial: !!seller.isOfficial
          },
          transactionRef: itemTxnRef || ""
        };
      }),
      pricing: {
        subtotal: pricing.subtotal,
        deliveryFee: pricing.deliveryFee,
        total: pricing.total
      },
      payment: {
        method: this.selectedMethod,
        methodNameEn: this.getMethodName(this.selectedMethod, "en"),
        methodNameAm: this.getMethodName(this.selectedMethod, "am"),
        transactionRef: customerDetails.txnRef || "Pending / COD",
        sellerTxnRefs: customerDetails.sellerTxnRefs || {},
        status: this.selectedMethod === PAYMENT_METHODS.COD ? "COD_PENDING" : "VERIFICATION_PENDING"
      }
    };

    // Save to localStorage history
    const history = JSON.parse(localStorage.getItem("abay_orders") || "[]");
    history.unshift(order);
    localStorage.setItem("abay_orders", JSON.stringify(history));

    // Also sync to server database if online
    if (typeof window !== "undefined" && window.abayApi && typeof window.abayApi.submitOrder === "function") {
      window.abayApi.submitOrder(order).catch(err => console.warn("[Payments] Order server sync note:", err));
    }

    this.currentOrder = order;
    return order;
  }

  getMethodName(method, lang = "en") {
    switch (method) {
      case PAYMENT_METHODS.TELEBIRR:
        return lang === "am" ? "ቴሌብር (Telebirr)" : "Telebirr";
      case PAYMENT_METHODS.CBE:
        return lang === "am" ? "የኢትዮጵያ ንግድ ባንክ (CBE Birr)" : "Commercial Bank of Ethiopia (CBE)";
      case PAYMENT_METHODS.CHAPA:
        return lang === "am" ? "ቻፓ ዲጂታል ክፍያ (Chapa)" : "Chapa Gateway";
      case PAYMENT_METHODS.COD:
        return lang === "am" ? "በአድራሻ ሲደርስ ክፍያ (Cash on Delivery)" : "Cash on Delivery (COD)";
      default:
        return method;
    }
  }

  // Group ordered items by seller
  getSellersGroups(order) {
    const groups = new Map();
    (order.items || []).forEach(item => {
      const seller = item.seller || {
        name: "Abay Books (Official)",
        nameAm: "ዓባይ መጽሐፍት (ዋና መደብር)",
        phone: "0954987935",
        telegram: "@Abaybook1",
        isOfficial: true
      };
      const key = seller.phone || seller.telegram || seller.name;
      if (!groups.has(key)) {
        groups.set(key, {
          seller: seller,
          items: [],
          subtotal: 0
        });
      }
      const grp = groups.get(key);
      grp.items.push(item);
      grp.subtotal += item.total;
    });
    return Array.from(groups.values());
  }

  generateTelegramMessage(order, sellerFilter = null) {
    const isAm = i18n.getLang() === "am";
    const subCityObj = ADDIS_ABABA_SUB_CITIES.find(sc => sc.id === order.customer.subCity);
    const subCityName = subCityObj ? (isAm ? subCityObj.am : subCityObj.en) : order.customer.subCity;

    let targetItems = order.items;
    let headerTitle = "አዲስ ትዕዛዝ ከዓባይ መጽሐፍት / Abay Books Order";

    if (sellerFilter) {
      const filterKey = sellerFilter.phone || sellerFilter.telegram || sellerFilter.name;
      targetItems = order.items.filter(it => {
        const s = it.seller;
        return s && (s.phone === filterKey || s.telegram === filterKey || s.name === filterKey);
      });
      const sName = isAm ? (sellerFilter.nameAm || sellerFilter.name) : sellerFilter.name;
      headerTitle = sellerFilter.isOfficial
        ? `አዲስ ትዕዛዝ / Order for Abay Books (ዋና መደብር)`
        : `አዲስ ትዕዛዝ ለሻጭ / Order for Seller: ${sName}`;
    }

    const itemsSubtotal = targetItems.reduce((acc, it) => acc + it.total, 0);
    const itemsText = targetItems.map(it => `  • ${isAm ? it.titleAm : it.titleEn} (${it.quantity}x) = ${it.total} ETB`).join("\n");

    let specificTxnRef = order.payment.transactionRef;
    if (sellerFilter) {
      const filterKey = sellerFilter.phone || sellerFilter.telegram || sellerFilter.name;
      if (order.payment.sellerTxnRefs && order.payment.sellerTxnRefs[filterKey]) {
        specificTxnRef = order.payment.sellerTxnRefs[filterKey];
      }
    }

    const message = `📚 *${headerTitle}*
━━━━━━━━━━━━━━━━━━━━
🔖 *Order ID:* #${order.orderId}
👤 *ደንበኛ / Name:* ${order.customer.name}
📞 *ስልክ / Phone:* ${order.customer.phone}
📍 *አድራሻ / Location:* አዲስ አበባ - ${subCityName}, ${order.customer.address}
${order.customer.notes ? `📝 *ማስታወሻ:* ${order.customer.notes}\n` : ""}📦 *የታዘዙ መጻሕፍት / Books:*
${itemsText}

💰 *የመጽሐፍ ድምር / Subtotal:* ${itemsSubtotal} ETB
${!sellerFilter || sellerFilter.isOfficial ? `🚚 *ማድረሻ / Delivery:* ${order.pricing.deliveryFee === 0 ? "FREE (ነፃ)" : `${order.pricing.deliveryFee} ETB`}\n` : ""}💵 *ጠቅላላ ክፍያ / Total:* ${sellerFilter && !sellerFilter.isOfficial ? itemsSubtotal : order.pricing.total} ETB
💳 *የክፍያ ዘዴ / Payment:* ${order.payment.methodNameAm}
🧾 *የግብይት ቁጥር / Ref:* ${specificTxnRef}
━━━━━━━━━━━━━━━━━━━━
እባክዎ የክፍያ ማረጋገጫ ደረሰኝ ስክሪንሾት (Screenshot) አብረው ይላኩ። እናመሰግናለን!`;

    return message;
  }

  getTelegramUrl(order, seller = null) {
    const text = encodeURIComponent(this.generateTelegramMessage(order, seller));
    let tgTarget = "@Abaybook1"; // default admin

    if (seller) {
      tgTarget = seller.telegram || seller.phone || "@Abaybook1";
    } else if (order.items && order.items.length > 0) {
      const firstSeller = order.items[0].seller;
      if (firstSeller) {
        tgTarget = firstSeller.telegram || firstSeller.phone || "@Abaybook1";
      }
    }

    let clean = (tgTarget || "").trim();
    if (clean.includes("t.me/")) {
      clean = clean.split("t.me/")[1].replace("/", "").trim();
    }

    if (clean.startsWith("@")) {
      return `https://t.me/${clean.replace(/^@+/, "")}?text=${text}`;
    } else if (/^[a-zA-Z]/.test(clean)) {
      return `https://t.me/${clean}?text=${text}`;
    } else {
      const intlPhone = clean.startsWith("+") ? clean : clean.replace(/^0/, "+251");
      return `https://t.me/${intlPhone}?text=${text}`;
    }
  }
}

const paymentManager = new PaymentManager();
