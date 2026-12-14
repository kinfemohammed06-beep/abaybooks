// Abay Books - Catalog Data (ዓባይ መጽሐፍት የመጻሕፍት ዝርዝር)
// Official inventory is maintained here. Community sellers list books via the
// "Sell Your Book" form on the site (stored in localStorage: abay_custom_books).

const INITIAL_BOOKS = [
  {
    id: "abay-001",
    title: {
      en: "Fikir Eske Meqabir (Love Unto Crypt)",
      am: "ፍቅር እስከ መቃብር"
    },
    author: {
      en: "Haddis Alemayehu",
      am: "ሀዲስ አለማየሁ"
    },
    category: "fiction",
    price: 380,
    originalPrice: 450,
    rating: 4.9,
    reviewsCount: 128,
    isBestseller: true,
    isFeatured: true,
    language: {
      en: "Amharic",
      am: "አማርኛ"
    },
    pages: 560,
    publishedYear: "1968 (1960 E.C.)",
    isbn: "978-99944-0-012-3",
    coverImage: "https://upload.wikimedia.org/wikipedia/en/7/79/Love_to_the_Grave.jpeg?utm_source=en.wikipedia.org&utm_campaign=parser&utm_content=thumbnail_unscaled",
    synopsis: {
      en: "The greatest masterpiece of Ethiopian classical literature. An unforgettable tale of romance between Bezabih and Seblewongel, confronting the rigid feudal social hierarchies of 20th century Gojjam.",
      am: "በኢትዮጵያ ስነ-ጽሁፍ ውስጥ ወደር የማይገኝለት ታላቅ ክላሲክ ልቦለድ። የበዛብህ እና የሰብለወንጌል ልብ የሚነካ የፍቅር ታሪክ፣ እንዲሁም የ20ኛው ክፍለ ዘመን የኢትዮጵያ ማህበራዊ እና ባላባታዊ ስርዓት ቁልጭ ብሎ የታየበት ድንቅ ስራ።"
    }
  },
  {
    id: "abay-002",
    title: {
      en: "Oromay",
      am: "ኦሮማይ"
    },
    author: {
      en: "Baalu Girma",
      am: "በዓሉ ግርማ"
    },
    category: "fiction",
    price: 350,
    originalPrice: 400,
    rating: 4.8,
    reviewsCount: 94,
    isBestseller: true,
    isFeatured: true,
    language: {
      en: "Amharic",
      am: "አማርኛ"
    },
    pages: 390,
    publishedYear: "1983 (1975 E.C.)",
    isbn: "978-99944-0-034-5",
    coverImage: "https://thumb.wikimedia.org/wikipedia/am/thumb/d/d4/Bifocals-cov.jpg/960px-Bifocals-cov.jpg?utm_source=am.wikipedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    synopsis: {
      en: "A historic, daring and gripping political novel capturing the Red Star campaign in Asmara. One of modern Ethiopia's most influential and discussed literary works.",
      am: "በደራሲ በዓሉ ግርማ የተደረሰ በታሪካዊው የቀይ ኮከብ ዘመቻ ዙሪያ የተጻፈ ታላቅና አነጋጋሪ የፖለቲካ ልቦለድ መጽሐፍ። የዘመኑን እውነተኛ ገጽታ በድፍረት ያጋለጠ ድንቅ ድርሰት።"
    }
  },
  {
    id: "abay-003",
    title: {
      en: "Homo Deus",
      am: "ሆሞ ደዩስ"
    },
    author: {
      en: "Yuval Noah Harari",
      am: "ትርጉም = ዳግም ጥላሁን"
    },
    category: "philosophy",
    price: 600,
    originalPrice: 680,
    rating: 3.9,
    reviewsCount: 76,
    isBestseller: false,
    isFeatured: true,
    language: {
      en: "Amharic",
      am: "አማርኛ"
    },
    pages: 510,
    publishedYear: "2012 (2004 E.C.)",
    isbn: "978-99944-5-102-1",
    coverImage: "assets/books/20260915_042218_0000.png",
    synopsis: {
      en: "Sequel to the international Best seller sapiens, Noah harari has brought as a new perspective to idea of evolution in his new book Homo Deus.",
      am: "Sequel to the international Best seller sapiens, Noah harari has brought as a new perspective to idea of evolution in his new book Homo Deus"
    }
  },
  {
    id: "abay-004",
    title: {
      en: "Sapiens",
      am: "ሳፒያንስ"
    },
    author: {
      en: "Noah Harari",
      am: "ትርጉም በአብዲሳ ቶሎሳ"
    },
    category: "history",
    price: 500,
    originalPrice: 550,
    rating: 5.0,
    reviewsCount: 160,
    isBestseller: true,
    isFeatured: true,
    language: {
      en: "Amharic",
      am: "አማርኛ"
    },
    pages: 480,
    publishedYear: "2017 (2009 E.C.)",
    isbn: "978-99944-8-220-4",
    coverImage: "assets/books/20260915_042137_0000.png",
    synopsis: {
      en: "The book surveys the history of humankind, beginning in the Stone Age and ending in the 21st century.", 
      am: "The book surveys the history of humankind, beginning in the Stone Age and ending in the 21st century"
    }
  },
  {
    id: "abay-005",
    title: {
      en: "The History of Ethiopia: From the beginning to the Present",
      am: "የኢትዮጵያ ታሪክ: ከመጀመርያው እስከ አሁኑ ዘመን"
    },
    author: {
      en: "Andrzej Bartnicki and Joanna Mantel-Niecko",
      am: "አንድረይ ባርትኒኪ እና ጆዋና ማንቴል-ኒኮ"
    },
    category: "history",
    price: 520,
    originalPrice: 580,
    rating: 4.8,
    reviewsCount: 110,
    isBestseller: false,
    isFeatured: false,
    language: {
      en: "Amharic",
      am: "አማርኛ"
    },
    pages: 512,
    publishedYear: "2019 (2011 E.C.)",
    isbn: "978-99944-8-225-9",
    coverImage: "assets/books/20260909_174830_0000.png",
    synopsis: {
      en: "A comprehensive and detailed account of Ethiopia's history, covering its ancient civilizations, medieval kingdoms, and modern developments.",
      am: "ይህ መጽሐፍ የኢትዮጵያን ታሪክ በዝርዝር እና በጥልቅ የሚያቀርብ መጽሐፍ ነው፣ ከጥንታዊ ሥልጣናት፣ መካከለኛው ዘመን መንግስታት፣ እስከ ዘመናዊ ታሪክ ድረስ ያሳያል።"
    }
  },
  {
    id: "abay-006",
    title: {
      en: "Wisdom",
      am: "ጥበብ ከጲላጦስ"
    },
    author: {
      en: "H/Giorgis Mamo",
      am: "ሀ/ጊዮርጊስ ማሞ"
    },
    category: "philosophy",
    price: 390,
    originalPrice: 440,
    rating: 4.9,
    reviewsCount: 145,
    isBestseller: true,
    isFeatured: true,
    language: {
      en: "Amharic",
      am: "አማርኛ"
    },
    pages: 310,
    publishedYear: "2015 (2007 E.C.)",
    isbn: "978-99944-9-001-8",
    coverImage: "assets/books/20260912_090345_0000.png",
    synopsis: {
      en: "The classic philosphical work by H/Giorgis Mamo, exploring the nature of human consciousness, morality, and the pursuit of wisdom.",
      am: "የሀ/ጊዮርጊስ ማሞ ክላሲክ የፍልስፍና መጽሐፍ፣ የሰው አእምሮን፣ የምግባርን እና የጥበብን ፍለጋ ታሪክ በውስጡ ያካተተ ነው።"
    }
  },
  {
    id: "abay-007",
    title: {
      en: "The Philosophy of Higher Education",
      am: "የከፍተኛ ትምህርት ዘይቤ"
    },
    author: {
      en: "Dr. Egual G/Yohannes",
      am: "ዶ/ር እጓለ ገ/ዮሐንስ"
    },
    category: "philosophy",
    price: 240,
    originalPrice: 290,
    rating: 4.7,
    reviewsCount: 52,
    isBestseller: false,
    isFeatured: false,
    language: {
      en: "Bilingual (Amharic & English)",
      am: "ሁለት ቋንቋ (አማርኛ እና እንግሊዝኛ)"
    },
    pages: 140,
    publishedYear: "2023 (2015 E.C.)",
    isbn: "978-99944-3-112-0",
    coverImage: "assets/books/20260912_090755_0000.png",
    synopsis: {
      en: "",
      am: ""
    }
  },
  {
    id: "abay-008",
    title: {
      en: "The Words of the Philosophers",
      am: "አንጋረ ፈላስፋ"
    },
    author: {
      en: "Liqe Mezmeran Moges Ekub-Giorgis ",
      am: "ሊቀ መዘምራን ሞገስ እቁበ-ጊዮርጊስ"
    },
    category: "philosophy",
    price: 360,
    rating: 4.8,
    language: {
      en: "Amharic",
      am: "አማርኛ"
    },
    pages: 420,
    publishedYear: "2009 (2002 E.C.)",
    coverImage: "assets/books/20260912_091352_0000.png",
    synopsis: {
      en: "",
      am: ""
    }
 },  
 {
   id: "abay-009",
    title: { 
      en: "Keenless",
      am: "አልቦ ዘመድ"
    },
    author: {
      en: "Birhanu Dinqe",
      am: "ብርሃኑ ድንቄ"
    },
    category: "biography",
    price: 600,
    rating: 4.5,
    pages: 400,
    publishedYear: "2020 (2012 E.C.)",
    coverImage: "assets/books/Keenless.png",
    synopsis: {
      en: "",
      am: ""
    }
  },
  

  
];

// Delivery options strictly for Addis Ababa sub-cities
const ADDIS_ABABA_SUB_CITIES = [
  { id: "bole", en: "Bole", am: "ቦሌ" },
  { id: "kirkos", en: "Kirkos", am: "ቂርቆስ" },
  { id: "yeka", en: "Yeka", am: "የካ" },
  { id: "arada", en: "Arada", am: "አራዳ" },
  { id: "lideta", en: "Lideta", am: "ልደታ" },
  { id: "nifassilk", en: "Nifas Silk-Lafto", am: "ንፋስ ስልክ ላፍቶ" },
  { id: "kolfe", en: "Kolfe Keranio", am: "ኮልፌ ቀራኒዮ" },
  { id: "gullele", en: "Gullele", am: "ጉለሌ" },
  { id: "akaky", en: "Akaky Kaliti", am: "አቃቂ ቃሊቲ" },
  { id: "addisketema", en: "Addis Ketema", am: "አዲስ ከተማ" },
  { id: "lemikura", en: "Lemi Kura", am: "ለሚ ኩራ" }
];

const STORE_CONFIG = {
  storeName: "Abay Books",
  storeNameAmharic: "ዓባይ መጽሐፍት",
  taglineEn: "Your Gateway to Ethiopian Literature & World Knowledge",
  taglineAm: "የኢትዮጵያ ስነ-ጽሁፍ እና የዓለም እውቀት መድረክ",
  phone: "0954987935",
  telegramNumber: "0954987935",
  telegramLink: "https://t.me/Abaybook1",
  deliveryFee: 100, // ETB for Addis Ababa
  freeDeliveryThreshold: 1200, // Free delivery for orders >= 1200 ETB
  telebirrAccount: "0954987935 (Abay Books)",
  cbeAccount: "1000123456789 (Abay Books / ዓባይ መጽሐፍት)",
  cbeAccountHolder: "Abay Books - ዓባይ መጽሐፍት"
};

// Ensure all initial books have official seller metadata & condition
INITIAL_BOOKS.forEach(b => {
  if (!b.seller) {
    b.seller = {
      name: "Abay Books (Official)",
      nameAm: "ዓባይ መጽሐፍት (ዋና መደብር)",
      phone: "0954987935",
      telegram: "0954987935",
      isOfficial: true
    };
  }
  if (!b.condition) {
    b.condition = "new";
  }
});