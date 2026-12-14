// Abay Books - Bilingual i18n Engine (English & Amharic)

const TRANSLATIONS = {
  en: {
    // Navigation & Header
    "brand_name": "Abay Books",
    "brand_name_sub": "ዓባይ መጽሐፍት",
    "search_placeholder": "Search books by title, author, or category...",
    "search_btn": "Search",
    "nav_home": "Home",
    "nav_catalog": "Catalog",
    "nav_categories": "Categories",
    "nav_about": "About Us",
    "nav_contact": "Contact",
    "lang_switch": "አማርኛ",
    "cart_title": "Cart",
    "badge_local_payment": "Local Payments: Telebirr & CBE Birr",
    "badge_delivery": "Delivery across Addis Ababa only",

    // Hero Section
    "hero_badge": "Authentic Ethiopian Bookstore",
    "hero_title": "Discover Timeless Wisdom & Great Ethiopian Books",
    "hero_subtitle": "From classic masterworks to history, philosophy, and personal growth. Quick and reliable delivery direct to your home or office in Addis Ababa.",
    "hero_browse_btn": "Browse Books",
    "hero_telegram_btn": "Order via Telegram (@Abaybook1 / 0954987935)",
    "feature_1_title": "Addis Ababa Delivery",
    "feature_1_desc": "Delivered promptly to any of the 11 sub-cities",
    "feature_2_title": "Telebirr & CBE Birr",
    "feature_2_desc": "Pay seamlessly with local Ethiopian mobile money",
    "feature_3_title": "Authentic Literature",
    "feature_3_desc": "Original editions of cherished cultural books",

    // Catalog & Filters
    "catalog_heading": "Curated Book Collection",
    "catalog_subheading": "Explore our rich selection of classical and modern literature",
    "filter_all": "All Books",
    "filter_fiction": "Fiction & Literature",
    "filter_biography": "Biography",
    "filter_history": "History & Heritage",
    "filter_philosophy": "Philosophy & Spiritual",
    "filter_selfhelp": "Self-Growth & Mindset",
    "filter_children": "Children's Books",
    "sort_by": "Sort by:",
    "sort_featured": "Featured",
    "sort_price_low": "Price: Low to High",
    "sort_price_high": "Price: High to Low",
    "sort_title": "Title (A - Z)",
    "no_results": "No books found matching your criteria. Try another search or filter.",
    "reset_filter": "View All Books",

    // Book Card
    "bestseller": "Bestseller",
    "featured": "Featured",
    "etb": "ETB",
    "add_to_cart": "Add to Cart",
    "view_details": "Details",
    "in_stock": "In Stock",

    // Book Details Modal
    "book_details": "Book Details",
    "author_label": "Author:",
    "category_label": "Category:",
    "pages_label": "Pages:",
    "language_label": "Language:",
    "year_label": "Year:",
    "isbn_label": "ISBN:",
    "quantity_label": "Quantity:",
    "close_modal": "Close",
    "buy_now": "Buy Now",

    // Cart Drawer
    "cart_heading": "Your Shopping Cart",
    "cart_empty_title": "Your cart is empty",
    "cart_empty_desc": "Select books from our collection to add them to your cart.",
    "cart_subtotal": "Subtotal:",
    "cart_delivery_fee": "Addis Ababa Delivery:",
    "cart_free_delivery": "FREE",
    "cart_free_delivery_notice": "Add {amount} ETB more to get FREE delivery!",
    "cart_free_delivery_unlocked": "🎉 You've unlocked FREE delivery in Addis Ababa!",
    "cart_total": "Total Amount:",
    "checkout_btn": "Proceed to Checkout",
    "clear_cart": "Clear Cart",
    "item_removed": "Item removed from cart",

    // Checkout Modal
    "checkout_title": "Complete Your Order",
    "step_customer_info": "1. Delivery Information (Addis Ababa Only)",
    "customer_name": "Full Name",
    "customer_name_placeholder": "e.g. Abebe Balcha",
    "customer_phone": "Phone Number (Telebirr/Calls)",
    "customer_phone_placeholder": "09... or 07...",
    "sub_city": "Addis Ababa Sub-City",
    "sub_city_select": "Choose your sub-city...",
    "delivery_address": "Specific Drop-off Location / Landmark",
    "delivery_address_placeholder": "e.g. Bole Medhanialem, next to Morning Star, House #402",
    "delivery_notes": "Special Delivery Instructions (Optional)",
    "delivery_notes_placeholder": "e.g. Call before arrival, deliver after 2:00 PM...",

    "step_payment_method": "2. Select Payment Method",
    "pay_telebirr_title": "Telebirr (ቴሌብር)",
    "pay_telebirr_desc": "Transfer to 0954987935 via Telebirr App or *127#",
    "pay_cbe_title": "CBE Birr / CBE Bank (ንግድ ባንክ)",
    "pay_cbe_desc": "Commercial Bank of Ethiopia: 1000xxxxxxxx",
    "pay_chapa_title": "Chapa Digital Gateway (ቻፓ)",
    "pay_chapa_desc": "Instant online payment checkout simulation",
    "pay_cod_title": "Cash on Delivery",
    "pay_cod_desc": "Pay with cash or Telebirr upon delivery in Addis Ababa",

    "step_payment_verification": "3. Payment Confirmation",
    "telebirr_guide": "Please transfer the exact total to Telebirr Account: 0954987935 (Abay Books). Enter the Transaction ID / SMS reference code received below:",
    "cbe_guide": "Please transfer to CBE Account: 1000xxxxxxxxx (Abay Books / ዓባይ መጽሐፍት). Enter the payment reference code or transaction ID below:",
    "cod_guide": "You have chosen Cash on Delivery. You can pay in cash or via Telebirr to the delivery rider when your books arrive.",
    "chapa_guide": "Click below to complete simulated secure digital payment through Chapa gateway.",
    "transaction_ref_label": "Transaction Reference / SMS Code",
    "transaction_ref_placeholder": "e.g. 7GA9481948 or Bank Receipt Code",
    "order_summary_heading": "Order Summary",
    "place_order_btn": "Confirm & Place Order",
    "validation_error": "Please fill in all required fields marked with *",

    // Order Success Modal
    "order_success_title": "Order Placed Successfully! 🎉",
    "order_success_sub": "Thank you for supporting Ethiopian literature at Abay Books!",
    "order_id_label": "Order Reference:",
    "order_customer_label": "Recipient:",
    "order_location_label": "Delivery Address:",
    "order_payment_label": "Payment:",
    "order_total_label": "Total Paid:",
    "telegram_step_title": "Fast Confirmation via Telegram",
    "telegram_step_desc": "Send your order summary and payment receipt directly to the seller's Telegram account to expedite packaging and delivery:",
    "btn_open_telegram": "Send to Seller on Telegram",
    "btn_copy_order": "Copy Order Summary",
    "btn_done": "Back to Home",
    "copied_toast": "Order summary copied to clipboard!",

    // Community Seller / Sell Book
    "btn_sell_book": "Sell Your Book",
    "hero_sell_btn": "Sell a Book",
    "sell_modal_title": "Sell Your Book on Abay Books",
    "seller_info_section": "1. Seller & Contact Information",
    "seller_name_label": "Your Name / Store Name *",
    "seller_name_placeholder": "e.g. Dawit Kebede or Bole Bookshop",
    "seller_phone_label": "Seller Phone Number (Telebirr) *",
    "seller_phone_placeholder": "09... or 07...",
    "seller_telegram_label": "Telegram Account / Phone *",
    "seller_telegram_placeholder": "e.g. @dawit_books or 0954987935",
    "seller_location_label": "Area / Location (Addis Ababa)",
    "seller_location_placeholder": "e.g. Bole, Addis Ababa",
    "seller_facebook_label": "Facebook Profile Link",
    "seller_instagram_label": "Instagram Profile Link",
    "seller_social_placeholder": "e.g. facebook.com/yourpage",
    "book_condition_label": "Book Condition *",
    "condition_new": "Brand New",
    "condition_likenew": "Like New (Mint)",
    "condition_used": "Gently Used",
    "book_details_section": "2. Book Information",
    "admin_title_en": "Title (English) *",
    "admin_title_am": "Title (Amharic) *",
    "admin_author_en": "Author (English) *",
    "admin_author_am": "Author (Amharic) *",
    "admin_category": "Category *",
    "admin_price": "Price in ETB *",
    "admin_pages": "Pages",
    "upload_cover_label": "Book Photos (up to 4)",
    "upload_cover_hint": "Click or drag & drop book photos here",
    "upload_multiple_note": "Upload up to 4 photos — the first photo becomes the cover",
    "upload_cover_or_url": "Or enter cover image URL",
    "admin_desc_en": "Synopsis / Details (English)",
    "admin_desc_am": "Synopsis / Details (Amharic)",
    "admin_save_btn": "List Book for Sale",
    "admin_cancel_btn": "Cancel",
    "book_added_toast": "Your book has been listed for sale on Abay Books!",
    "sold_by_label": "Sold by:",
    "contact_seller_btn": "Chat with Seller on Telegram",
    "call_seller_btn": "Call Seller",
    "official_seller_badge": "Official Store",
    "individual_seller_badge": "Community Seller",

    // Footer
    "footer_tagline": "Connecting readers with the rich literary heritage of Ethiopia.",
    "footer_nav": "Quick Navigation",
    "footer_contact": "Contact & Ordering",
    "footer_delivery_note": "Service Area: All 11 Sub-cities of Addis Ababa",
    "footer_telegram": "Telegram: @Abaybook1",
    "footer_phone": "Direct Phone: 0954987935",
    "footer_rights": "All rights reserved."
  },

  am: {
    // Navigation & Header
    "brand_name": "ዓባይ መጽሐፍት",
    "brand_name_sub": "Abay Books",
    "search_placeholder": "መጽሐፍትን በርዕስ፣ ደራሲ ወይም በዓይነት ይፈልጉ...",
    "search_btn": "ፈልግ",
    "nav_home": "መነሻ",
    "nav_catalog": "መጻሕፍት",
    "nav_categories": "ምድቦች",
    "nav_about": "ስለ እኛ",
    "nav_contact": "ያግኙን",
    "lang_switch": "English",
    "cart_title": "ቅርጫት",
    "badge_local_payment": "የሀገር ውስጥ ክፍያዎች: ቴሌብር እና ንግድ ባንክ",
    "badge_delivery": "ማድረሻ ለአዲስ አበባ ብቻ",

    // Hero Section
    "hero_badge": "ትክክለኛው የኢትዮጵያ መጽሐፍት መደብር",
    "hero_title": "አእምሮዎን በምርጥ የኢትዮጵያና የዓለም መጻሕፍት ያበልጽጉ",
    "hero_subtitle": "ታላላቅ ክላሲክ ልቦለዶች፣ የታሪክ ማህደራት፣ መንፈሳዊ ድርሰቶች፣ የስነ-ልቦና እና የልጆች መጻሕፍት ፈጣን የማድረሻ አገልግሎት ጋር በአዲስ አበባ።",
    "hero_browse_btn": "መጻሕፍትን ይቃኙ",
    "hero_telegram_btn": "በቴሌግራም ይዘዙ (@Abaybook1 / 0954987935)",
    "feature_1_title": "አዲስ አበባ ማድረሻ",
    "feature_1_desc": "በሁሉም 11 ክፍለ ከተሞች ፈጣን ማድረሻ",
    "feature_2_title": "ቴሌብር እና ንግድ ባንክ",
    "feature_2_desc": "በቀላሉ በሞባይል ክፍያ ይፈጽሙ",
    "feature_3_title": "ጥራት ያላቸው መጻሕፍት",
    "feature_3_desc": "ኦሪጅናል ህትመቶች እና ታማኝ አገልግሎት",

    // Catalog & Filters
    "catalog_heading": "የተመረጡ መጻሕፍት ስብስብ",
    "catalog_subheading": "የሚፈልጉትን ድንቅ መጽሐፍ ከስብስባችን ውስጥ ይምረጡ",
    "filter_all": "ሁሉም መጻሕፍት",
    "filter_fiction": "ልቦለድና ስነ-ጽሁፍ",
    "filter_history": "ታሪክና ቅርስ",
    "filter_philosophy": "ፍልስፍናና መንፈሳዊ",
    "filter_selfhelp": "የግል እድገትና አስተሳሰብ",
    "filter_children": "የልጆች መጻሕፍት",
    "sort_by": "አቀማመጥ፦",
    "sort_featured": "የተመረጡ",
    "sort_price_low": "ዋጋ፡ ከዝቅተኛ ወደ ከፍተኛ",
    "sort_price_high": "ዋጋ፡ ከከፍተኛ ወደ ዝቅተኛ",
    "sort_title": "በፊደል ቅደም ተከተል",
    "no_results": "የፈለጉት መጽሐፍ አልተገኘም። እባክዎ በሌላ ቃል ወይም ምድብ ይሞክሩ።",
    "reset_filter": "ሁሉንም መጻሕፍት አሳይ",

    // Book Card
    "bestseller": "ተወዳጅ",
    "featured": "የተመረጠ",
    "etb": "ብር",
    "add_to_cart": "ወደ ቅርጫት ጨምር",
    "view_details": "ዝርዝር",
    "in_stock": "በክምችት አለ",

    // Book Details Modal
    "book_details": "የመጽሐፉ ዝርዝር መረጃ",
    "author_label": "ደራሲ፦",
    "category_label": "ምድብ፦",
    "pages_label": "የገጽ ብዛት፦",
    "language_label": "ቋንቋ፦",
    "year_label": "የታተመበት ዓ.ም፦",
    "isbn_label": "መለያ ቁጥር (ISBN)፦",
    "quantity_label": "ብዛት፦",
    "close_modal": "ዝጋ",
    "buy_now": "አሁን ግዛ",

    // Cart Drawer
    "cart_heading": "የግዢ ቅርጫትዎ",
    "cart_empty_title": "ቅርጫትዎ ውስጥ ምንም መጽሐፍ የለም",
    "cart_empty_desc": "ከመጻሕፍት ስብስባችን ውስጥ የሚወዱትን መርጠው ወደ ቅርጫትዎ ይጨምሩ።",
    "cart_subtotal": "ንዑስ ድምር፦",
    "cart_delivery_fee": "የአዲስ አበባ ማድረሻ፦",
    "cart_free_delivery": "ነፃ",
    "cart_free_delivery_notice": "ነፃ ማድረሻ ለማግኘት {amount} ብር ተጨማሪ ይዘዙ!",
    "cart_free_delivery_unlocked": "🎉 ነፃ የማድረሻ አገልግሎት አግኝተዋል!",
    "cart_total": "ጠቅላላ ድምር፦",
    "checkout_btn": "ትዕዛዝ አጠናቅቅ",
    "clear_cart": "ቅርጫቱን አጽዳ",
    "item_removed": "መጽሐፉ ከቅርጫቱ ወጥቷል",

    // Checkout Modal
    "checkout_title": "ትዕዛዝዎን ያጠናቅቁ",
    "step_customer_info": "1. የማድረሻ መረጃ (ለአዲስ አበባ ብቻ)",
    "customer_name": "ሙሉ ስም",
    "customer_name_placeholder": "ለምሳሌ፦ አበበ ባልቻ",
    "customer_phone": "ስልክ ቁጥር (ለቴሌብርና ለደወል)",
    "customer_phone_placeholder": "09... ወይም 07...",
    "sub_city": "የአዲስ አበባ ክፍለ ከተማ",
    "sub_city_select": "ክፍለ ከተማ ይምረጡ...",
    "delivery_address": "የመኖሪያ ወይም የስራ ቦታ / የመስመር ምልክት",
    "delivery_address_placeholder": "ለምሳሌ፦ ቦሌ መድኃኔዓለም፣ ሞርኒንግ ስታር አጠገብ፣ የቤት ቁጥር 402",
    "delivery_notes": "ተጨማሪ ማስታወሻ (አስፈላጊ ከሆነ)",
    "delivery_notes_placeholder": "ለምሳሌ፦ ከመድረስዎ በፊት ይደውሉልኝ...",

    "step_payment_method": "2. የክፍያ ዘዴ ይምረጡ",
    "pay_telebirr_title": "ቴሌብር (Telebirr)",
    "pay_telebirr_desc": "በቴሌብር መተግበሪያ ወይም በ *127# ወደ 0954987935 ያስተላልፉ",
    "pay_cbe_title": "የኢትዮጵያ ንግድ ባንክ (CBE Birr)",
    "pay_cbe_desc": "የባንክ ሂሳብ ቁጥር: 1000123456789",
    "pay_chapa_title": "ቻፓ ዲጂታል ክፍያ (Chapa)",
    "pay_chapa_desc": "ፈጣን የኦንላይን ዲጂታል ክፍያ አማራጭ",
    "pay_cod_title": "በአድራሻ ሲደርስ ክፍያ (Cash on Delivery)",
    "pay_cod_desc": "መጽሐፉ በአድራሻዎ ሲደርስ በጥሬ ገንዘብ ወይም በቴሌብር ይክፈሉ",

    "step_payment_verification": "3. የክፍያ ዝርዝርና ማረጋገጫ",
    "telebirr_guide": "እባክዎ ትክክለኛውን ጠቅላላ ሂሳብ ወደ ቴሌብር ቁጥር 0954987935 (ዓባይ መጽሐፍት) ይላኩ። ከቴሌብር የደረሰዎትን የግብይት ቁጥር (Transaction ID) ከታች ያስገቡ፦",
    "cbe_guide": "እባክዎ ወደ ንግድ ባንክ ሂሳብ 1000123456789 (ዓባይ መጽሐፍት) ያስተላልፉ። የደረሰኝ ወይም የባንክ መለያ ቁጥሩን ከታች ያስገቡ፦",
    "cod_guide": "በአድራሻ ሲደርስ ክፍያን መርጠዋል። መጽሐፍትዎ ሲደርስዎት ለሚያደርሰው ሰው በጥሬ ገንዘብ ወይም በቴሌብር መክፈል ይችላሉ።",
    "chapa_guide": "በቻፓ የዲጂታል ክፍያ አማካኝነት ለመክፈል ከታች ይጫኑ።",
    "transaction_ref_label": "የግብይት መለያ / የኤስኤምኤስ ቁጥር",
    "transaction_ref_placeholder": "ለምሳሌ፦ 7GA9481948 ወይም የባንክ ደረሰኝ ቁጥር",
    "order_summary_heading": "የትዕዛዝ ማጠቃለያ",
    "place_order_btn": "ትዕዛዙን አረጋግጥ",
    "validation_error": "እባክዎ በኮከብ (*) የተመለከቱትን መረጃዎች በትክክል ይሙሉ",

    // Order Success Modal
    "order_success_title": "ትዕዛዝዎ በተሳካ ሁኔታ ተመዝግቧል! 🎉",
    "order_success_sub": "ከዓባይ መጽሐፍት ስለገዙ ከልብ እናመሰግናለን!",
    "order_id_label": "የትዕዛዝ መለያ፦",
    "order_customer_label": "ተቀባይ፦",
    "order_location_label": "የማድረሻ አድራሻ፦",
    "order_payment_label": "የክፍያ ዘዴ፦",
    "order_total_label": "ጠቅላላ የተከፈለ፦",
    "telegram_step_title": "ፈጣን ማረጋገጫ በቴሌግራም",
    "telegram_step_desc": "መጽሐፍትዎ በአፋጣኝ ተዘጋጅቶ እንዲላክ የትዕዛዙን ዝርዝር እና የክፍያ ማረጋገጫ ደረሰኝ በቀጥታ ወደ ሻጩ የቴሌግራም አድራሻ ይላኩ፦",
    "btn_open_telegram": "ወደ ሻጩ ቴሌግራም ላክ",
    "btn_copy_order": "የትዕዛዙን መረጃ ኮፒ አድርግ",
    "btn_done": "ወደ መነሻ ተመለስ",
    "copied_toast": "የትዕዛዙ መረጃ ኮፒ ተደርጓል!",

    // Community Seller / Sell Book
    "btn_sell_book": "መጽሐፍ ይሽጡ",
    "hero_sell_btn": "መጽሐፍ ይሽጡ",
    "sell_modal_title": "መጽሐፍዎን በዓባይ መጽሐፍት ይሽጡ",
    "seller_info_section": "1. የሻጭና የመገናኛ መረጃ",
    "seller_name_label": "የእርስዎ ወይም የመደብሩ ስም *",
    "seller_name_placeholder": "ለምሳሌ፦ ዳዊት ከበደ ወይም ቦሌ መጽሐፍት መደብር",
    "seller_phone_label": "የሻጩ ስልክ ቁጥር (ለቴሌብር) *",
    "seller_phone_placeholder": "09... ወይም 07...",
    "seller_telegram_label": "የቴሌግራም አካውንት ወይም ስልክ *",
    "seller_telegram_placeholder": "ለምሳሌ፦ @dawit_books ወይም 0954987935",
    "seller_location_label": "የአካባቢ / የመድረሻ አድራሻ (አዲስ አበባ)",
    "seller_location_placeholder": "ለምሳሌ፦ ቦሌ፣ አዲስ አበባ",
    "seller_facebook_label": "የፌስቡክ መገለጫ ሊንክ",
    "seller_instagram_label": "የኢንስታግራም መገለጫ ሊንክ",
    "seller_social_placeholder": "ለምሳሌ፦ facebook.com/yourpage",
    "book_condition_label": "የመጽሐፉ ሁኔታ *",
    "condition_new": "አዲስ (Brand New)",
    "condition_likenew": "እንደ አዲስ (Like New)",
    "condition_used": "ያገለገለ (Used)",
    "book_details_section": "2. የመጽሐፉ መረጃ",
    "admin_title_en": "ርዕስ (በእንግሊዝኛ) *",
    "admin_title_am": "ርዕስ (በአማርኛ) *",
    "admin_author_en": "ደራሲ (በእንግሊዝኛ) *",
    "admin_author_am": "ደራሲ (በአማርኛ) *",
    "admin_category": "ምድብ *",
    "admin_price": "ዋጋ በብር *",
    "admin_pages": "የገጽ ብዛት",
    "upload_cover_label": "የመጽሐፉ ፎቶዎች (እስከ አራት)",
    "upload_cover_hint": "የመጽሐፉን ፎቶዎች እዚህ ይጫኑ ወይም ይጎትቱ",
    "upload_multiple_note": "እስከ 4 ፎቶዎች መምረጥ ይችላሉ — የመጀመሪያው ፎቶ የመጽሐፉ ሽፋን ይሆናል",
    "upload_cover_or_url": "ወይም የሽፋን ፎቶ ሊንክ ያስገቡ",
    "admin_desc_en": "ማብራሪያ (በእንግሊዝኛ)",
    "admin_desc_am": "ማብራሪያ (በአማርኛ)",
    "admin_save_btn": "መጽሐፉን ለሽያጭ መዝግብ",
    "admin_cancel_btn": "ሰርዝ",
    "book_added_toast": "መጽሐፍዎ በተሳካ ሁኔታ ለሽያጭ ተመዝግቧል!",
    "sold_by_label": "ሻጭ፦",
    "contact_seller_btn": "ሻጩን በቴሌግራም ያነጋግሩ",
    "call_seller_btn": "ለሻጩ ይደውሉ",
    "official_seller_badge": "የተረጋገጠ መደብር",
    "individual_seller_badge": "የግል ሻጭ",

    // Footer
    "footer_tagline": "አንባቢዎችን ከታላቁ የኢትዮጵያ ስነ-ጽሁፍ ቅርስ ጋር እናገናኛለን።",
    "footer_nav": "ፈጣን አገናኞች",
    "footer_contact": "አድራሻና ግንኙነት",
    "footer_delivery_note": "የአገልግሎት ክልል፦ በሁሉም 11 የአዲስ አበባ ክፍለ ከተሞች",
    "footer_telegram": "ቴሌግራም፦ @Abaybook1",
    "footer_phone": "ስልክ፦ 0954987935",
    "footer_rights": "መብቱ በህግ የተጠበቀ ነው።"
  }
};

class I18nManager {
  constructor() {
    this.currentLang = localStorage.getItem("abay_lang") || "am"; // Default to Amharic, can toggle to English
  }

  getLang() {
    return this.currentLang;
  }

  setLang(lang) {
    if (lang === "en" || lang === "am") {
      this.currentLang = lang;
      localStorage.setItem("abay_lang", lang);
      document.documentElement.lang = lang;
      this.updateDOM();
      return true;
    }
    return false;
  }

  toggleLang() {
    const nextLang = this.currentLang === "am" ? "en" : "am";
    this.setLang(nextLang);
    return nextLang;
  }

  t(key, params = {}) {
    const langDict = TRANSLATIONS[this.currentLang] || TRANSLATIONS.en;
    let text = langDict[key] || TRANSLATIONS.en[key] || key;
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, "g"), v);
    }
    return text;
  }

  updateDOM() {
    document.documentElement.lang = this.currentLang;
    
    // Update all elements with data-i18n
    document.querySelectorAll("[data-i18n]").forEach(el => {
      const key = el.getAttribute("data-i18n");
      const translation = this.t(key);
      if (translation) {
        el.textContent = translation;
      }
    });

    // Update placeholders
    document.querySelectorAll("[data-i18n-placeholder]").forEach(el => {
      const key = el.getAttribute("data-i18n-placeholder");
      const translation = this.t(key);
      if (translation) {
        el.setAttribute("placeholder", translation);
      }
    });

    // Update titles
    document.querySelectorAll("[data-i18n-title]").forEach(el => {
      const key = el.getAttribute("data-i18n-title");
      const translation = this.t(key);
      if (translation) {
        el.setAttribute("title", translation);
      }
    });

    // Update Language Toggle Button label
    const langToggleBtn = document.getElementById("lang-toggle-btn");
    if (langToggleBtn) {
      langToggleBtn.innerHTML = this.currentLang === "am"
        ? `<span class="lang-flag">🇬🇧</span> <span class="lang-text">English</span>`
        : `<span class="lang-flag">🇪🇹</span> <span class="lang-text">አማርኛ</span>`;
    }

    // Trigger re-render of dynamic components (catalog, cart modal, etc.)
    window.dispatchEvent(new CustomEvent("languageChanged", { detail: { lang: this.currentLang } }));
  }
}

const i18n = new I18nManager();