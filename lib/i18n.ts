export type IndianLanguage =
  | "hi-IN"
  | "te-IN"
  | "ta-IN"
  | "kn-IN"
  | "ml-IN"
  | "mr-IN"
  | "bn-IN"
  | "gu-IN"
  | "pa-IN"
  | "or-IN"
  | "en-IN";

export interface LangMeta {
  name: string;
  nluRule: string;
  samplePrompt: string;
}

export const LANG_META: Record<IndianLanguage, LangMeta> = {
  "hi-IN": {
    name: "Hinglish",
    nluRule: "Write spokenReply and clarificationQuestion strictly in natural Hinglish (Hindi + English).",
    samplePrompt: '"Ramesh ke khate mein 2 kilo chini aur 1 litre tel likh do"',
  },
  "te-IN": {
    name: "Telangana Telugu",
    nluRule: "Write spokenReply and clarificationQuestion strictly in natural Telugu (తెలుగు) or Telangana Tenglish, with ZERO Hindi words.",
    samplePrompt: '"Lakshmi Garu khata lo rendu kilo sakkara, oka litre noone raasko"',
  },
  "ta-IN": {
    name: "Tamil (தமிழ்)",
    nluRule: "Write spokenReply and clarificationQuestion strictly in natural spoken Tamil script (தமிழ்). Do NOT use any Hindi or Hinglish words.",
    samplePrompt: '"ரமேஷ் கணக்கில் 2 கிலோ சர்க்கரை எழுதுங்கள்"',
  },
  "kn-IN": {
    name: "Kannada (ಕನ್ನಡ)",
    nluRule: "Write spokenReply and clarificationQuestion strictly in natural spoken Kannada script (ಕನ್ನಡ). Do NOT use any Hindi or Hinglish words.",
    samplePrompt: '"ರಮೇಶ್ ಖಾತೆಗೆ 2 ಕೆಜಿ ಸಕ್ಕರೆ ಬರೆಯಿರಿ"',
  },
  "ml-IN": {
    name: "Malayalam (മലയാളം)",
    nluRule: "Write spokenReply and clarificationQuestion strictly in natural spoken Malayalam script (മലയാളം). Do NOT use any Hindi or Hinglish words.",
    samplePrompt: '"രമേഷിന്റെ കണക്കിൽ 2 കിലോ പഞ്ചസാര എഴുതൂ"',
  },
  "mr-IN": {
    name: "Marathi (मराठी)",
    nluRule: "Write spokenReply and clarificationQuestion strictly in natural spoken Marathi (मराठी Devanagari). Do NOT use Hinglish words like 'kar diya' or 'likh diye'.",
    samplePrompt: '"रमेशच्या खात्यात २ किलो साखर लिहा"',
  },
  "bn-IN": {
    name: "Bengali (বাংলা)",
    nluRule: "Write spokenReply and clarificationQuestion strictly in natural spoken Bengali script (বাংলা). Do NOT use any Hindi or Hinglish words.",
    samplePrompt: '"রমেশের খাতায় ২ কেজি চিনি লিখে দিন"',
  },
  "gu-IN": {
    name: "Gujarati (ગુજરાતી)",
    nluRule: "Write spokenReply and clarificationQuestion strictly in natural spoken Gujarati script (ગુજરાતી). Do NOT use any Hindi or Hinglish words.",
    samplePrompt: '"રમેશના ખાતામાં ૨ કિલો ખાંડ લખો"',
  },
  "pa-IN": {
    name: "Punjabi (ਪੰਜਾਬੀ)",
    nluRule: "Write spokenReply and clarificationQuestion strictly in natural spoken Punjabi Gurmukhi script (ਪੰਜਾਬੀ). Do NOT use any Hindi or Hinglish words.",
    samplePrompt: '"ਰਮੇਸ਼ ਦੇ ਖਾਤੇ ਵਿੱਚ 2 ਕਿਲੋ ਖੰਡ ਲਿਖ ਦਿਓ"',
  },
  "or-IN": {
    name: "Odia (ଓଡ଼ିଆ)",
    nluRule: "Write spokenReply and clarificationQuestion strictly in natural spoken Odia script (ଓଡ଼ିଆ). Do NOT use any Hindi or Hinglish words.",
    samplePrompt: '"ରମେଶଙ୍କ ଖାତାରେ ୨ କିଲో ଚିନି ଲେଖନ୍ତୁ"',
  },
  "en-IN": {
    name: "Indian English",
    nluRule: "Write spokenReply and clarificationQuestion strictly in clear, polite Indian English. Do NOT use any Hindi or Hinglish words.",
    samplePrompt: '"Add 2 kg sugar and 1 litre cooking oil to Ramesh credit account"',
  },
};

export function getLangMeta(lang: string): LangMeta {
  return LANG_META[(lang as IndianLanguage)] ?? LANG_META["hi-IN"];
}

export interface ReplySet {
  navOpened: (label: string) => string;
  nightModeOn: string;
  morningModeOn: string;
  toolOpened: (label: string) => string;
  langSwitched: (langName: string) => string;
  qrPaid: (amt: number) => string;
  briefing: (params: {
    expiringCount: number;
    expNames: string;
    predText: string;
    lowCount: number;
    lowNames: string;
    totalUdhaar: number;
  }) => string;
  predItem: (name: string, days: number, qty: number, unit: string) => string;
  discountApplied: (name: string, pct: number, price: number) => string;
  cartUdhaar: (custName: string, amt: number) => string;
  cartBill: (amt: number) => string;
  askChoice: (a: string, b: string) => string;
  supplierRecall: (item: string, sup: string, cost: number, unit: string) => string;
  customerUdhaar: (name: string, total: number) => string;
  customerNotFound: (name?: string) => string;
  analytics: (cash: number, upi: number, udhaar: number, profit: number) => string;
  qrShown: (amt: number) => string;
  itemNotFound: string;
  askNewCustomerPhone: (name: string) => string;
  askCustomerName: string;
  unclearCustomerOrAmount: string;
  paymentReceived: (name: string, amt: number, balance: number) => string;
  expenseLogged: (amt: number, note: string) => string;
  purchaseStock: (sup: string, itemsText: string) => string;
  askNewItemPrice: (name: string) => string;
  saleUdhaar: (name: string, amt: number, newTotal: number) => string;
  saleCounter: (amt: number, mode: "UPI" | "Cash") => string;
  fallbackUnclear: string;
  undone: string;
  supplierExists: (name: string) => string;
  supplierAdded: (name: string) => string;
  csvImported: (count: number) => string;
}

const REPLIES: Record<IndianLanguage, ReplySet> = {
  "hi-IN": {
    navOpened: (label) => `${label} khol diya hai.`,
    nightModeOn: "Night mode on ho gaya.",
    morningModeOn: "Morning mode on ho gaya.",
    toolOpened: (label) => `${label} khol diya hai.`,
    langSwitched: (name) => `${name} mode on ho gaya.`,
    qrPaid: (amt) => `₹${amt} UPI payment galla mein add ho gaya.`,
    briefing: ({ expiringCount, expNames, predText, lowCount, lowNames, totalUdhaar }) =>
      `Namaste! ${
        expiringCount > 0
          ? `${expiringCount} items (${expNames}) jaldi expire hone wale hain, inhe aage rakhein. `
          : ""
      }${predText}${
        lowCount > 0 && !predText
          ? `${lowCount} items (${lowNames}) low stock hain. `
          : ""
      }Total customer udhaar ₹${totalUdhaar} baaki hai.`,
    predItem: (name, days, qty, unit) =>
      `${name} ${days} din mein khatam hogi (${qty} ${unit} bachi hai)`,
    discountApplied: (name, pct, price) =>
      `${name} par ${pct}% discount laga diya, naya rate ₹${price}.`,
    cartUdhaar: (custName, amt) => `${custName} ke khate mein ₹${amt} likh diye.`,
    cartBill: (amt) => `₹${amt} ka bill ban gaya.`,
    askChoice: (a, b) => `${a} ya ${b}?`,
    supplierRecall: (item, sup, cost, unit) =>
      `${item} ka last supplier ${sup} hai, cost ₹${cost}/${unit}.`,
    customerUdhaar: (name, total) => `${name} ka total udhaar ₹${total} hai.`,
    customerNotFound: (name) =>
      name ? `${name} khata mein nahi mila.` : "Customer khata mein nahi mila.",
    analytics: (cash, upi, udhaar, profit) =>
      `Aaj ki sale: Cash ₹${cash}, UPI ₹${upi}, Udhaar ₹${udhaar}. Net profit ₹${profit}.`,
    qrShown: (amt) => `₹${amt} ka UPI QR code screen par dikhaya gaya hai.`,
    itemNotFound: "Item inventory mein nahi mila.",
    askNewCustomerPhone: (name) => `${name} naya customer hai — mobile number daalein.`,
    askCustomerName: "Kis customer ke khate mein likhna hai? Naam bolein.",
    unclearCustomerOrAmount: "Customer aur amount clear nahi hua.",
    paymentReceived: (name, amt, balance) =>
      `${name} ke ₹${amt} jama ho gaye, ab baki udhaar ₹${balance} hai.`,
    expenseLogged: (amt, note) => `Galla se ₹${amt} kharch (${note}) likh liya hai.`,
    purchaseStock: (sup, itemsText) => `${sup} se ${itemsText} stock mein add ho gaya.`,
    askNewItemPrice: (name) => `${name} naya item hai—selling rate kya rakhna hai?`,
    saleUdhaar: (name, amt, newTotal) =>
      `${name} ke khate mein ₹${amt} likh diye, ab total udhaar ₹${newTotal} hai.`,
    saleCounter: (amt, mode) => `₹${amt} ${mode} sale darj ho gayi.`,
    fallbackUnclear: "Samajh nahi aaya, phir se bolein.",
    undone: "Pichli entry undo kar di gayi hai.",
    supplierExists: (name) => `${name} supplier list mein pehle se hai.`,
    supplierAdded: (name) => `${name} ko supplier list mein add kar diya hai.`,
    csvImported: (count) => `${count} items CSV se inventory mein add ho gaye.`,
  },

  "te-IN": {
    navOpened: (label) => `${label} open chesamu.`,
    nightModeOn: "Night mode on chesamu.",
    morningModeOn: "Morning mode on chesamu.",
    toolOpened: (label) => `${label} open chesamu.`,
    langSwitched: (name) => `${name} mode on chesamu.`,
    qrPaid: (amt) => `₹${amt} UPI payment galla lo add ayindi.`,
    briefing: ({ expiringCount, expNames, predText, lowCount, lowNames, totalUdhaar }) =>
      `Namaskaram! ${
        expiringCount > 0
          ? `${expiringCount} items (${expNames}) tvaralo expire avtunnayi, mundu shelf lo pettandi. `
          : ""
      }${predText}${
        lowCount > 0 && !predText
          ? `${lowCount} items (${lowNames}) stock takkuva undi. `
          : ""
      }Motham customer baaki ₹${totalUdhaar} undi.`,
    predItem: (name, days, qty, unit) =>
      `${name} ${days} days lo ayipothundi (${qty} ${unit} undi)`,
    discountApplied: (name, pct, price) =>
      `${name} meeda ${pct}% discount pettamu, kotha rate ₹${price}.`,
    cartUdhaar: (custName, amt) => `${custName} khata lo ₹${amt} raasamu.`,
    cartBill: (amt) => `₹${amt} bill complete ayindi.`,
    askChoice: (a, b) => `${a} leda ${b}?`,
    supplierRecall: (item, sup, cost, unit) =>
      `${item} last supplier ${sup}, cost ₹${cost}/${unit} undi.`,
    customerUdhaar: (name, total) => `${name} motham baaki ₹${total} undi.`,
    customerNotFound: (name) =>
      name ? `${name} khata lo dorakaledu.` : "Customer khata lo dorakaledu.",
    analytics: (cash, upi, udhaar, profit) =>
      `Ivala sale: Cash ₹${cash}, UPI ₹${upi}, Baaki ₹${udhaar}. Net profit ₹${profit}.`,
    qrShown: (amt) => `₹${amt} UPI QR code screen meeda undi.`,
    itemNotFound: "Item inventory lo dorakaledu.",
    askNewCustomerPhone: (name) => `${name} kotha customer — mobile number cheppandi.`,
    askCustomerName: "Yevariki khata lo rayali? Customer peru cheppandi.",
    unclearCustomerOrAmount: "Customer mariyu amount clear ga ledu.",
    paymentReceived: (name, amt, balance) =>
      `${name} ₹${amt} kattaru, baki ₹${balance} undi.`,
    expenseLogged: (amt, note) => `Galla nundi ₹${amt} kharchu (${note}) raasamu.`,
    purchaseStock: (sup, itemsText) => `${sup} nundi ${itemsText} stock lo add ayindi.`,
    askNewItemPrice: (name) => `${name} kotha item — selling rate entha pettali?`,
    saleUdhaar: (name, amt, newTotal) =>
      `${name} khata lo ₹${amt} raasamu, motham baaki ₹${newTotal} undi.`,
    saleCounter: (amt, mode) => `₹${amt} ${mode} sale raasamu.`,
    fallbackUnclear: "Artham kaledu, malli cheppandi.",
    undone: "Mundhu entry undo chesamu.",
    supplierExists: (name) => `${name} supplier already list lo undi.`,
    supplierAdded: (name) => `${name} supplier list lo add chesamu.`,
    csvImported: (count) => `${count} items CSV nundi inventory lo add ayinayi.`,
  },

  "en-IN": {
    navOpened: (label) => `Opened ${label}.`,
    nightModeOn: "Night mode turned on.",
    morningModeOn: "Morning mode turned on.",
    toolOpened: (label) => `Opened ${label}.`,
    langSwitched: (name) => `Switched to ${name}.`,
    qrPaid: (amt) => `₹${amt} UPI payment recorded.`,
    briefing: ({ expiringCount, expNames, predText, lowCount, lowNames, totalUdhaar }) =>
      `Hello! ${
        expiringCount > 0
          ? `${expiringCount} items (${expNames}) are expiring soon, move them to the front. `
          : ""
      }${predText}${
        lowCount > 0 && !predText
          ? `${lowCount} items (${lowNames}) are low on stock. `
          : ""
      }Total pending customer credit is ₹${totalUdhaar}.`,
    predItem: (name, days, qty, unit) =>
      `${name} will run out in ${days} days (${qty} ${unit} left)`,
    discountApplied: (name, pct, price) =>
      `Applied ${pct}% discount on ${name}, new price ₹${price}.`,
    cartUdhaar: (custName, amt) => `Added ₹${amt} credit to ${custName}'s account.`,
    cartBill: (amt) => `Bill for ₹${amt} saved.`,
    askChoice: (a, b) => `Do you mean ${a} or ${b}?`,
    supplierRecall: (item, sup, cost, unit) =>
      `Last supplier for ${item} is ${sup} at ₹${cost} per ${unit}.`,
    customerUdhaar: (name, total) => `${name}'s total pending balance is ₹${total}.`,
    customerNotFound: (name) =>
      name ? `${name} was not found in the ledger.` : "Customer not found in the ledger.",
    analytics: (cash, upi, udhaar, profit) =>
      `Today's sales: Cash ₹${cash}, UPI ₹${upi}, Credit ₹${udhaar}. Net profit ₹${profit}.`,
    qrShown: (amt) => `Showing UPI QR code for ₹${amt}.`,
    itemNotFound: "Item not found in inventory.",
    askNewCustomerPhone: (name) => `${name} is a new customer. Please enter their mobile number.`,
    askCustomerName: "Which customer account should I add this to?",
    unclearCustomerOrAmount: "Could not catch the customer name or amount.",
    paymentReceived: (name, amt, balance) =>
      `Recorded ₹${amt} payment from ${name}. Remaining balance is ₹${balance}.`,
    expenseLogged: (amt, note) => `Logged ₹${amt} cash expense for ${note}.`,
    purchaseStock: (sup, itemsText) => `Added ${itemsText} from ${sup} into inventory.`,
    askNewItemPrice: (name) => `${name} is a new item. What is the selling price?`,
    saleUdhaar: (name, amt, newTotal) =>
      `Added ₹${amt} credit for ${name}. Total balance is ₹${newTotal}.`,
    saleCounter: (amt, mode) => `Recorded ₹${amt} ${mode} sale.`,
    fallbackUnclear: "Sorry, I did not catch that. Please try again.",
    undone: "Last entry has been undone.",
    supplierExists: (name) => `${name} is already in your supplier list.`,
    supplierAdded: (name) => `Added ${name} to your supplier list.`,
    csvImported: (count) => `Imported ${count} items from CSV into inventory.`,
  },

  "ta-IN": {
    navOpened: (label) => `${label} திறக்கப்பட்டது.`,
    nightModeOn: "இரவு பயன்முறை இயக்கப்பட்டது.",
    morningModeOn: "பகல் பயன்முறை இயக்கப்பட்டது.",
    toolOpened: (label) => `${label} திறக்கப்பட்டது.`,
    langSwitched: (name) => `${name} மொழி மாற்றப்பட்டது.`,
    qrPaid: (amt) => `₹${amt} யூபிஐ பணம் சேர்க்கப்பட்டது.`,
    briefing: ({ expiringCount, expNames, predText, lowCount, lowNames, totalUdhaar }) =>
      `வணக்கம்! ${
        expiringCount > 0 ? `${expiringCount} பொருட்கள் (${expNames}) விரைவில் காலாவதியாகின்றன. ` : ""
      }${predText}${
        lowCount > 0 && !predText ? `${lowCount} பொருட்கள் (${lowNames}) கையிருப்பு குறைவாக உள்ளது. ` : ""
      }மொத்த வாடிக்கையாளர் பாக்கி ₹${totalUdhaar}.`,
    predItem: (name, days, qty, unit) =>
      `${name} ${days} நாட்களில் தீர்ந்துவிடும் (${qty} ${unit} உள்ளது)`,
    discountApplied: (name, pct, price) =>
      `${name} மீது ${pct}% தள்ளுபடி, புதிய விலை ₹${price}.`,
    cartUdhaar: (custName, amt) => `${custName} கணக்கில் ₹${amt} கடன் சேர்க்கப்பட்டது.`,
    cartBill: (amt) => `₹${amt} பில் பதிவு செய்யப்பட்டது.`,
    askChoice: (a, b) => `${a} அல்லது ${b}?`,
    supplierRecall: (item, sup, cost, unit) =>
      `${item} கடைசி சப்ளையர் ${sup}, விலை ₹${cost}/${unit}.`,
    customerUdhaar: (name, total) => `${name} மொத்த பாக்கி ₹${total}.`,
    customerNotFound: (name) =>
      name ? `${name} கணக்கில் கிடைக்கவில்லை.` : "வாடிக்கையாளர் கிடைக்கவில்லை.",
    analytics: (cash, upi, udhaar, profit) =>
      `இன்றைய விற்பனை: ரொக்கம் ₹${cash}, யூபிஐ ₹${upi}, கடன் ₹${udhaar}. நிகர லாபம் ₹${profit}.`,
    qrShown: (amt) => `₹${amt} யூபிஐ க்யூஆர் திரையில் காட்டப்பட்டுள்ளது.`,
    itemNotFound: "பொருள் கையிருப்பில் இல்லை.",
    askNewCustomerPhone: (name) => `${name} புதிய வாடிக்கையாளர் — மொபைல் எண் சொல்லுங்கள்.`,
    askCustomerName: "எந்த வாடிக்கையாளர் கணக்கில் சேர்க்க வேண்டும்?",
    unclearCustomerOrAmount: "வாடிக்கையாளர் அல்லது தொகை தெளிவாக இல்லை.",
    paymentReceived: (name, amt, balance) =>
      `${name} ₹${amt} செலுத்தினார், மீதி பாக்கி ₹${balance}.`,
    expenseLogged: (amt, note) => `₹${amt} செலவு (${note}) பதிவு செய்யப்பட்டது.`,
    purchaseStock: (sup, itemsText) => `${sup} இடமிருந்து ${itemsText} ஸ்டாக்கில் சேர்க்கப்பட்டது.`,
    askNewItemPrice: (name) => `${name} புதிய பொருள் — விற்பனை விலை என்ன?`,
    saleUdhaar: (name, amt, newTotal) =>
      `${name} கணக்கில் ₹${amt} சேர்க்கப்பட்டது, மொத்த பாக்கி ₹${newTotal}.`,
    saleCounter: (amt, mode) => `₹${amt} ${mode} விற்பனை பதிவு செய்யப்பட்டது.`,
    fallbackUnclear: "புரியவில்லை, மீண்டும் சொல்லுங்கள்.",
    undone: "முந்தைய பதிவு நீக்கப்பட்டது.",
    supplierExists: (name) => `${name} ஏற்கனவே பட்டியலில் உள்ளது.`,
    supplierAdded: (name) => `${name} சப்ளையர் பட்டியலில் சேர்க்கப்பட்டது.`,
    csvImported: (count) => `CSV இலிருந்து ${count} பொருட்கள் சேர்க்கப்பட்டன.`,
  },

  "kn-IN": {
    navOpened: (label) => `${label} ತೆರೆಯಲಾಗಿದೆ.`,
    nightModeOn: "ರಾತ್ರಿ ಮೋಡ್ ಆನ್ ಆಗಿದೆ.",
    morningModeOn: "ಬೆಳಗಿನ ಮೋಡ್ ಆನ್ ಆಗಿದೆ.",
    toolOpened: (label) => `${label} ತೆರೆಯಲಾಗಿದೆ.`,
    langSwitched: (name) => `${name} ಭಾಷೆಗೆ ಬದಲಾಯಿಸಲಾಗಿದೆ.`,
    qrPaid: (amt) => `₹${amt} ಯುಪಿಐ ಪಾವತಿ ಸೇರಿಸಲಾಗಿದೆ.`,
    briefing: ({ expiringCount, expNames, predText, lowCount, lowNames, totalUdhaar }) =>
      `ನಮಸ್ಕಾರ! ${
        expiringCount > 0 ? `${expiringCount} ವಸ್ತುಗಳು (${expNames}) ಶೀಘ್ರದಲ್ಲೇ ಅವಧಿ ಮುಗಿಯಲಿವೆ. ` : ""
      }${predText}${
        lowCount > 0 && !predText ? `${lowCount} ವಸ್ತುಗಳ (${lowNames}) ಸ್ಟಾಕ್ ಕಡಿಮೆಯಿದೆ. ` : ""
      }ಒಟ್ಟು ಗ್ರಾಹಕರ ಬಾಕಿ ₹${totalUdhaar}.`,
    predItem: (name, days, qty, unit) =>
      `${name} ${days} ದಿನಗಳಲ್ಲಿ ಮುಗಿಯಲಿದೆ (${qty} ${unit} ಉಳಿದಿದೆ)`,
    discountApplied: (name, pct, price) =>
      `${name} ಮೇಲೆ ${pct}% ರಿಯಾಯಿತಿ, ಹೊಸ ಬೆಲೆ ₹${price}.`,
    cartUdhaar: (custName, amt) => `${custName} ಖಾತೆಗೆ ₹${amt} ಬಾಕಿ ಸೇರಿಸಲಾಗಿದೆ.`,
    cartBill: (amt) => `₹${amt} ಬಿಲ್ ಉಳಿಸಲಾಗಿದೆ.`,
    askChoice: (a, b) => `${a} ಅಥವಾ ${b}?`,
    supplierRecall: (item, sup, cost, unit) =>
      `${item} ಕೊನೆಯ ಪೂರೈಕೆದಾರರು ${sup}, ದರ ₹${cost}/${unit}.`,
    customerUdhaar: (name, total) => `${name} ಒಟ್ಟು ಬಾಕಿ ₹${total}.`,
    customerNotFound: (name) =>
      name ? `${name} ಖಾತೆಯಲ್ಲಿ ಸಿಗಲಿಲ್ಲ.` : "ಗ್ರಾಹಕರು ಸಿಗಲಿಲ್ಲ.",
    analytics: (cash, upi, udhaar, profit) =>
      `ಇಂದಿನ ಮಾರಾಟ: ನಗದು ₹${cash}, ಯುಪಿಐ ₹${upi}, ಬಾಕಿ ₹${udhaar}. ನಿವ್ವಳ ಲಾಭ ₹${profit}.`,
    qrShown: (amt) => `₹${amt} ಯುಪಿಐ ಕ್ಯೂಆರ್ ತೋರಿಸಲಾಗಿದೆ.`,
    itemNotFound: "ವಸ್ತು ಸ್ಟಾಕ್‌ನಲ್ಲಿ ಸಿಗಲಿಲ್ಲ.",
    askNewCustomerPhone: (name) => `${name} ಹೊಸ ಗ್ರಾಹಕರು — ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ನಮೂದಿಸಿ.`,
    askCustomerName: "ಯಾವ ಗ್ರಾಹಕರ ಖಾತೆಗೆ ಸೇರಿಸಬೇಕು?",
    unclearCustomerOrAmount: "ಗ್ರಾಹಕರು ಮತ್ತು ಮೊತ್ತ ಸ್ಪಷ್ಟವಾಗಿಲ್ಲ.",
    paymentReceived: (name, amt, balance) =>
      `${name} ₹${amt} ಪಾವತಿಸಿದ್ದಾರೆ, ಉಳಿದ ಬಾಕಿ ₹${balance}.`,
    expenseLogged: (amt, note) => `₹${amt} ಖರ್ಚು (${note}) ದಾಖಲಿಸಲಾಗಿದೆ.`,
    purchaseStock: (sup, itemsText) => `${sup} ನಿಂದ ${itemsText} ಸ್ಟಾಕ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ.`,
    askNewItemPrice: (name) => `${name} ಹೊಸ ವಸ್ತು — ಮಾರಾಟ ಬೆಲೆ ಎಷ್ಟು?`,
    saleUdhaar: (name, amt, newTotal) =>
      `${name} ಖಾತೆಗೆ ₹${amt} ಸೇರಿಸಲಾಗಿದೆ, ಒಟ್ಟು ಬಾಕಿ ₹${newTotal}.`,
    saleCounter: (amt, mode) => `₹${amt} ${mode} ಮಾರಾಟ ದಾಖಲಾಗಿದೆ.`,
    fallbackUnclear: "ಅರ್ಥವಾಗಲಿಲ್ಲ, ದಯವಿಟ್ಟು ಮತ್ತೆ ಹೇಳಿ.",
    undone: "ಹಿಂದಿನ ನಮೂದನ್ನು ರದ್ದುಗೊಳಿಸಲಾಗಿದೆ.",
    supplierExists: (name) => `${name} ಈಗಾಗಲೇ ಪಟ್ಟಿಯಲ್ಲಿದೆ.`,
    supplierAdded: (name) => `${name} ಪೂರೈಕೆದಾರರ ಪಟ್ಟಿಗೆ ಸೇರಿಸಲಾಗಿದೆ.`,
    csvImported: (count) => `CSV ನಿಂದ ${count} ವಸ್ತುಗಳು ಸ್ಟಾಕ್‌ಗೆ ಸೇರಿವೆ.`,
  },

  "ml-IN": {
    navOpened: (label) => `${label} തുറന്നു.`,
    nightModeOn: "നൈറ്റ് മോഡ് ഓൺ ആക്കി.",
    morningModeOn: "മോർണിംഗ് മോഡ് ഓൺ ആക്കി.",
    toolOpened: (label) => `${label} തുറന്നു.`,
    langSwitched: (name) => `${name} ഭാഷയിലേക്ക് മാറ്റി.`,
    qrPaid: (amt) => `₹${amt} യുപിഐ പേയ്‌മെന്റ് ചേർത്തു.`,
    briefing: ({ expiringCount, expNames, predText, lowCount, lowNames, totalUdhaar }) =>
      `നമസ്കാരം! ${
        expiringCount > 0 ? `${expiringCount} സാധനങ്ങൾ (${expNames}) ഉടൻ കാലാവധി തീരും. ` : ""
      }${predText}${
        lowCount > 0 && !predText ? `${lowCount} സാധനങ്ങളുടെ (${lowNames}) സ്റ്റോക്ക് കുറവാണ്. ` : ""
      }ആകെ കടം ₹${totalUdhaar}.`,
    predItem: (name, days, qty, unit) =>
      `${name} ${days} ദിവസത്തിനുള്ളിൽ തീരും (${qty} ${unit} ബാക്കിയുണ്ട്)`,
    discountApplied: (name, pct, price) =>
      `${name}-ന് ${pct}% ഡിസ്കൗണ്ട് നൽകി, പുതിയ വില ₹${price}.`,
    cartUdhaar: (custName, amt) => `${custName}-ന്റെ കണക്കിൽ ₹${amt} ചേർത്തു.`,
    cartBill: (amt) => `₹${amt} ബിൽ സേവ് ചെയ്തു.`,
    askChoice: (a, b) => `${a} അതോ ${b}?`,
    supplierRecall: (item, sup, cost, unit) =>
      `${item} അവസാന സപ്ലയർ ${sup}, വില ₹${cost}/${unit}.`,
    customerUdhaar: (name, total) => `${name}-ന്റെ ആകെ ബാക്കി ₹${total}.`,
    customerNotFound: (name) =>
      name ? `${name} കണക്കിൽ കണ്ടെത്തിയില്ല.` : "കസ്റ്റമറെ കണ്ടെത്തിയില്ല.",
    analytics: (cash, upi, udhaar, profit) =>
      `ഇന്നത്തെ വിൽപ്പന: ക്യാഷ് ₹${cash}, യുപിഐ ₹${upi}, കടം ₹${udhaar}. ലാഭം ₹${profit}.`,
    qrShown: (amt) => `₹${amt} യുപിഐ ക്യുആർ സ്ക്രീനിൽ കാണിച്ചിരിക്കുന്നു.`,
    itemNotFound: "സാധനം സ്റ്റോക്കിൽ ഇല്ല.",
    askNewCustomerPhone: (name) => `${name} പുതിയ കസ്റ്റമറാണ് — മൊബൈൽ നമ്പർ നൽകുക.`,
    askCustomerName: "ഏത് കസ്റ്റമറുടെ കണക്കിൽ എഴുതണം?",
    unclearCustomerOrAmount: "കസ്റ്റമറും തുകയും വ്യക്തമല്ല.",
    paymentReceived: (name, amt, balance) =>
      `${name} ₹${amt} നൽകി, ബാക്കി ₹${balance}.`,
    expenseLogged: (amt, note) => `₹${amt} ചെലവ് (${note}) രേഖപ്പെടുത്തി.`,
    purchaseStock: (sup, itemsText) => `${sup}-ൽ നിന്ന് ${itemsText} സ്റ്റോക്കിൽ ചേർത്തു.`,
    askNewItemPrice: (name) => `${name} പുതിയ സാധനമാണ് — വിൽപ്പന വില എത്ര?`,
    saleUdhaar: (name, amt, newTotal) =>
      `${name}-ന്റെ കണക്കിൽ ₹${amt} ചേർത്തു, ആകെ ബാക്കി ₹${newTotal}.`,
    saleCounter: (amt, mode) => `₹${amt} ${mode} വിൽപ്പന രേഖപ്പെടുത്തി.`,
    fallbackUnclear: "മനസ്സിലായില്ല, വീണ്ടും പറയൂ.",
    undone: "കഴിഞ്ഞ എൻട്രി റദ്ദാക്കി.",
    supplierExists: (name) => `${name} ഇതിനകം പട്ടികയിലുണ്ട്.`,
    supplierAdded: (name) => `${name} സപ്ലയർ പട്ടികയിൽ ചേർത്തു.`,
    csvImported: (count) => `CSV-ൽ നിന്ന് ${count} സാധനങ്ങൾ ചേർത്തു.`,
  },

  "mr-IN": {
    navOpened: (label) => `${label} उघडले आहे.`,
    nightModeOn: "नाईट मोड सुरू झाला आहे.",
    morningModeOn: "मॉर्निंग मोड सुरू झाला आहे.",
    toolOpened: (label) => `${label} उघडले आहे.`,
    langSwitched: (name) => `${name} भाषा निवडली आहे.`,
    qrPaid: (amt) => `₹${amt} यूपीआय पेमेंट जमा झाले.`,
    briefing: ({ expiringCount, expNames, predText, lowCount, lowNames, totalUdhaar }) =>
      `नमस्कार! ${
        expiringCount > 0 ? `${expiringCount} वस्तू (${expNames}) लवकरच एक्सपायर होणार आहेत. ` : ""
      }${predText}${
        lowCount > 0 && !predText ? `${lowCount} वस्तूंचा (${lowNames}) साठा कमी आहे. ` : ""
      }एकूण ग्राहकांची उधारी ₹${totalUdhaar} आहे.`,
    predItem: (name, days, qty, unit) =>
      `${name} ${days} दिवसांत संपेल (${qty} ${unit} शिल्लक आहे)`,
    discountApplied: (name, pct, price) =>
      `${name} वर ${pct}% सूट लागू केली, नवीन दर ₹${price}.`,
    cartUdhaar: (custName, amt) => `${custName} च्या खात्यात ₹${amt} नोंदवले.`,
    cartBill: (amt) => `₹${amt} चे बिल तयार झाले.`,
    askChoice: (a, b) => `${a} की ${b}?`,
    supplierRecall: (item, sup, cost, unit) =>
      `${item} चे मागील पुरवठादार ${sup}, दर ₹${cost}/${unit}.`,
    customerUdhaar: (name, total) => `${name} ची एकूण उधारी ₹${total} आहे.`,
    customerNotFound: (name) =>
      name ? `${name} खात्यात सापडले नाही.` : "ग्राहक सापडला नाही.",
    analytics: (cash, upi, udhaar, profit) =>
      `आजची विक्री: रोख ₹${cash}, यूपीआय ₹${upi}, उधारी ₹${udhaar}. निव्वळ नफा ₹${profit}.`,
    qrShown: (amt) => `₹${amt} चा यूपीआय क्यूआर कोड स्क्रीनवर दाखवला आहे.`,
    itemNotFound: "वस्तू साठ्यात सापडली नाही.",
    askNewCustomerPhone: (name) => `${name} नवीन ग्राहक आहे — मोबाईल नंबर टाका.`,
    askCustomerName: "कोणत्या ग्राहकाच्या खात्यात लिहायचे आहे?",
    unclearCustomerOrAmount: "ग्राहक आणि रक्कम स्पष्ट झाली नाही.",
    paymentReceived: (name, amt, balance) =>
      `${name} चे ₹${amt} जमा झाले, शिल्लक उधारी ₹${balance}.`,
    expenseLogged: (amt, note) => `गल्ल्यातून ₹${amt} खर्च (${note}) नोंदवला.`,
    purchaseStock: (sup, itemsText) => `${sup} कडून ${itemsText} साठ्यात जमा झाले.`,
    askNewItemPrice: (name) => `${name} नवीन वस्तू आहे — विक्री दर काय ठेवायचा?`,
    saleUdhaar: (name, amt, newTotal) =>
      `${name} च्या खात्यात ₹${amt} लिहिले, एकूण उधारी ₹${newTotal}.`,
    saleCounter: (amt, mode) => `₹${amt} ${mode} विक्री नोंदवली.`,
    fallbackUnclear: "समजले नाही, कृपया पुन्हा बोला.",
    undone: "मागील नोंद रद्द केली आहे.",
    supplierExists: (name) => `${name} आधीच यादीत आहे.`,
    supplierAdded: (name) => `${name} पुरवठादार यादीत जोडले आहे.`,
    csvImported: (count) => `CSV मधून ${count} वस्तू साठ्यात जोडल्या.`,
  },

  "bn-IN": {
    navOpened: (label) => `${label} খোলা হয়েছে।`,
    nightModeOn: "নাইট মোড চালু হয়েছে।",
    morningModeOn: "মর্নিং মোড চালু হয়েছে।",
    toolOpened: (label) => `${label} খোলা হয়েছে।`,
    langSwitched: (name) => `${name} ভাষা চালু হয়েছে।`,
    qrPaid: (amt) => `₹${amt} ইউপিআই পেমেন্ট যোগ হয়েছে।`,
    briefing: ({ expiringCount, expNames, predText, lowCount, lowNames, totalUdhaar }) =>
      `নমস্কার! ${
        expiringCount > 0 ? `${expiringCount}টি জিনিস (${expNames}) শীঘ্রই মেয়াদোত্তীর্ণ হবে। ` : ""
      }${predText}${
        lowCount > 0 && !predText ? `${lowCount}টি জিনিসের (${lowNames}) স্টক কম আছে। ` : ""
      }মোট বাকি ₹${totalUdhaar}।`,
    predItem: (name, days, qty, unit) =>
      `${name} ${days} দিনে শেষ হবে (${qty} ${unit} বাকি আছে)`,
    discountApplied: (name, pct, price) =>
      `${name}-এ ${pct}% ছাড় দেওয়া হয়েছে, নতুন দাম ₹${price}।`,
    cartUdhaar: (custName, amt) => `${custName}-এর খাতায় ₹${amt} লেখা হয়েছে।`,
    cartBill: (amt) => `₹${amt}-এর বিল তৈরি হয়েছে।`,
    askChoice: (a, b) => `${a} না ${b}?`,
    supplierRecall: (item, sup, cost, unit) =>
      `${item}-এর শেষ সাপ্লায়ার ${sup}, দাম ₹${cost}/${unit}।`,
    customerUdhaar: (name, total) => `${name}-এর মোট বাকি ₹${total}।`,
    customerNotFound: (name) =>
      name ? `${name} খাতায় পাওয়া যায়নি।` : "গ্রাহক পাওয়া যায়নি।",
    analytics: (cash, upi, udhaar, profit) =>
      `আজকের বিক্রি: ক্যাশ ₹${cash}, ইউপিআই ₹${upi}, বাকি ₹${udhaar}। মোট লাভ ₹${profit}।`,
    qrShown: (amt) => `₹${amt}-এর ইউপিআই কিউআর কোড দেখানো হয়েছে।`,
    itemNotFound: "জিনিসটি স্টকে পাওয়া যায়নি।",
    askNewCustomerPhone: (name) => `${name} নতুন গ্রাহক — মোবাইল নম্বর দিন।`,
    askCustomerName: "কোন গ্রাহকের খাতায় লিখতে হবে?",
    unclearCustomerOrAmount: "গ্রাহক ও টাকার পরিমাণ স্পষ্ট হয়নি।",
    paymentReceived: (name, amt, balance) =>
      `${name} ₹${amt} জমা দিয়েছেন, এখন বাকি ₹${balance}।`,
    expenseLogged: (amt, note) => `₹${amt} খরচ (${note}) লেখা হয়েছে।`,
    purchaseStock: (sup, itemsText) => `${sup} থেকে ${itemsText} স্টকে যোগ হয়েছে।`,
    askNewItemPrice: (name) => `${name} নতুন জিনিস — বিক্রয় মূল্য কত হবে?`,
    saleUdhaar: (name, amt, newTotal) =>
      `${name}-এর খাতায় ₹${amt} লেখা হয়েছে, মোট বাকি ₹${newTotal}।`,
    saleCounter: (amt, mode) => `₹${amt} ${mode} বিক্রি লেখা হয়েছে।`,
    fallbackUnclear: "বুঝতে পারিনি, আবার বলুন।",
    undone: "আগের এন্ট্রি বাতিল করা হয়েছে।",
    supplierExists: (name) => `${name} আগে থেকেই তালিকায় আছে।`,
    supplierAdded: (name) => `${name} সাপ্লায়ার তালিকায় যোগ করা হয়েছে।`,
    csvImported: (count) => `CSV থেকে ${count}টি জিনিস স্টকে যোগ হয়েছে।`,
  },

  "gu-IN": {
    navOpened: (label) => `${label} ખોલવામાં આવ્યું છે.`,
    nightModeOn: "નાઇટ મોડ ચાલુ થયો છે.",
    morningModeOn: "મોર્નિંગ મોડ ચાલુ થયો છે.",
    toolOpened: (label) => `${label} ખોલવામાં આવ્યું છે.`,
    langSwitched: (name) => `${name} ભાષા પસંદ થઈ છે.`,
    qrPaid: (amt) => `₹${amt} યુપીઆઈ ચુકવણી ઉમેરાઈ છે.`,
    briefing: ({ expiringCount, expNames, predText, lowCount, lowNames, totalUdhaar }) =>
      `નમસ્તે! ${
        expiringCount > 0 ? `${expiringCount} વસ્તુઓ (${expNames}) જલ્દી એક્સપાયર થશે. ` : ""
      }${predText}${
        lowCount > 0 && !predText ? `${lowCount} વસ્તુઓ (${lowNames}) નો સ્ટોક ઓછો છે. ` : ""
      }કુલ ગ્રાહક ઉધાર ₹${totalUdhaar} બાકી છે.`,
    predItem: (name, days, qty, unit) =>
      `${name} ${days} દિવસમાં પૂરું થશે (${qty} ${unit} બાકી છે)`,
    discountApplied: (name, pct, price) =>
      `${name} પર ${pct}% ડિસ્કાઉન્ટ લાગુ થયું, નવો ભાવ ₹${price}.`,
    cartUdhaar: (custName, amt) => `${custName} ના ખાતામાં ₹${amt} ઉધાર લખ્યા.`,
    cartBill: (amt) => `₹${amt} નું બિલ બની ગયું છે.`,
    askChoice: (a, b) => `${a} કે ${b}?`,
    supplierRecall: (item, sup, cost, unit) =>
      `${item} ના છેલ્લા સપ્લાયર ${sup}, ભાવ ₹${cost}/${unit}.`,
    customerUdhaar: (name, total) => `${name} નું કુલ ઉધાર ₹${total} છે.`,
    customerNotFound: (name) =>
      name ? `${name} ખાતામાં મળ્યા નથી.` : "ગ્રાહક ખાતામાં મળ્યા નથી.",
    analytics: (cash, upi, udhaar, profit) =>
      `આજનું વેચાણ: રોકડ ₹${cash}, યુપીઆઈ ₹${upi}, ઉધાર ₹${udhaar}. ચોખ્ખો નફો ₹${profit}.`,
    qrShown: (amt) => `₹${amt} નો યુપીઆઈ ક્યુઆર કોડ સ્ક્રીન પર છે.`,
    itemNotFound: "વસ્તુ સ્ટોકમાં મળી નથી.",
    askNewCustomerPhone: (name) => `${name} નવા ગ્રાહક છે — મોબાઈલ નંબર નાખો.`,
    askCustomerName: "કયા ગ્રાહકના ખાતામાં લખવું છે?",
    unclearCustomerOrAmount: "ગ્રાહક અને રકમ સ્પષ્ટ નથી.",
    paymentReceived: (name, amt, balance) =>
      `${name} ના ₹${amt} જમા થયા, હવે બાકી ₹${balance}.`,
    expenseLogged: (amt, note) => `ગલ્લામાંથી ₹${amt} ખર્ચ (${note}) નોંધ્યો.`,
    purchaseStock: (sup, itemsText) => `${sup} પાસેથી ${itemsText} સ્ટોકમાં ઉમેરાયું.`,
    askNewItemPrice: (name) => `${name} નવી વસ્તુ છે — વેચાણ ભાવ શું રાખવો?`,
    saleUdhaar: (name, amt, newTotal) =>
      `${name} ના ખાતામાં ₹${amt} લખ્યા, કુલ ઉધાર ₹${newTotal}.`,
    saleCounter: (amt, mode) => `₹${amt} ${mode} વેચાણ નોંધાયું.`,
    fallbackUnclear: "સમજાયું નહીં, ફરીથી બોલો.",
    undone: "છેલ્લી એન્ટ્રી રદ કરવામાં આવી છે.",
    supplierExists: (name) => `${name} પહેલેથી જ યાદીમાં છે.`,
    supplierAdded: (name) => `${name} સપ્લાયર યાદીમાં ઉમેરવામાં આવ્યા છે.`,
    csvImported: (count) => `CSV માંથી ${count} વસ્તુઓ સ્ટોકમાં ઉમેરાઈ.`,
  },

  "pa-IN": {
    navOpened: (label) => `${label} ਖੋਲ੍ਹ ਦਿੱਤਾ ਗਿਆ ਹੈ।`,
    nightModeOn: "ਨਾਈਟ ਮੋਡ ਚਾਲੂ ਹੋ ਗਿਆ ਹੈ।",
    morningModeOn: "ਮਾਰਨਿੰਗ ਮੋਡ ਚਾਲੂ ਹੋ ਗਿਆ ਹੈ।",
    toolOpened: (label) => `${label} ਖੋਲ੍ਹ ਦਿੱਤਾ ਗਿਆ ਹੈ।`,
    langSwitched: (name) => `${name} ਭਾਸ਼ਾ ਚੁਣੀ ਗਈ ਹੈ।`,
    qrPaid: (amt) => `₹${amt} ਯੂਪੀਆਈ ਭੁਗਤਾਨ ਜੋੜਿਆ ਗਿਆ।`,
    briefing: ({ expiringCount, expNames, predText, lowCount, lowNames, totalUdhaar }) =>
      `ਸਤ ਸ੍ਰੀ ਅਕਾਲ! ${
        expiringCount > 0 ? `${expiringCount} ਚੀਜ਼ਾਂ (${expNames}) ਜਲਦੀ ਐਕਸਪਾਇਰ ਹੋਣ ਵਾਲੀਆਂ ਹਨ। ` : ""
      }${predText}${
        lowCount > 0 && !predText ? `${lowCount} ਚੀਜ਼ਾਂ (${lowNames}) ਦਾ ਸਟਾਕ ਘੱਟ ਹੈ। ` : ""
      }ਕੁੱਲ ਗਾਹਕ ਉਧਾਰ ₹${totalUdhaar} ਬਾਕੀ ਹੈ।`,
    predItem: (name, days, qty, unit) =>
      `${name} ${days} ਦਿਨਾਂ ਵਿੱਚ ਖਤਮ ਹੋ ਜਾਵੇਗੀ (${qty} ${unit} ਬਾਕੀ ਹੈ)`,
    discountApplied: (name, pct, price) =>
      `${name} ਉੱਤੇ ${pct}% ਛੋਟ ਲਗਾਈ ਗਈ, ਨਵਾਂ ਰੇਟ ₹${price}।`,
    cartUdhaar: (custName, amt) => `${custName} ਦੇ ਖਾਤੇ ਵਿੱਚ ₹${amt} ਲਿਖੇ ਗਏ।`,
    cartBill: (amt) => `₹${amt} ਦਾ ਬਿੱਲ ਬਣ ਗਿਆ ਹੈ।`,
    askChoice: (a, b) => `${a} ਜਾਂ ${b}?`,
    supplierRecall: (item, sup, cost, unit) =>
      `${item} ਦਾ ਪਿਛਲਾ ਸਪਲਾਇਰ ${sup} ਹੈ, ਰੇਟ ₹${cost}/${unit}।`,
    customerUdhaar: (name, total) => `${name} ਦਾ ਕੁੱਲ ਉਧਾਰ ₹${total} ਹੈ।`,
    customerNotFound: (name) =>
      name ? `${name} ਖਾਤੇ ਵਿੱਚ ਨਹੀਂ ਮਿਲਿਆ।` : "ਗਾਹਕ ਖਾਤੇ ਵਿੱਚ ਨਹੀਂ ਮਿਲਿਆ।",
    analytics: (cash, upi, udhaar, profit) =>
      `ਅੱਜ ਦੀ ਵਿਕਰੀ: ਨਕਦ ₹${cash}, ਯੂਪੀਆਈ ₹${upi}, ਉਧਾਰ ₹${udhaar}। ਕੁੱਲ ਮੁਨਾਫ਼ਾ ₹${profit}।`,
    qrShown: (amt) => `₹${amt} ਦਾ ਯੂਪੀਆਈ ਕਿਊਆਰ ਕੋਡ ਸਕਰੀਨ ਉੱਤੇ ਦਿਖਾਇਆ ਗਿਆ ਹੈ।`,
    itemNotFound: "ਚੀਜ਼ ਸਟਾਕ ਵਿੱਚ ਨਹੀਂ ਮਿਲੀ।",
    askNewCustomerPhone: (name) => `${name} ਨਵਾਂ ਗਾਹਕ ਹੈ — ਮੋਬਾਈਲ ਨੰਬਰ ਦੱਸੋ।`,
    askCustomerName: "ਕਿਸ ਗਾਹਕ ਦੇ ਖਾਤੇ ਵਿੱਚ ਲਿਖਣਾ ਹੈ?",
    unclearCustomerOrAmount: "ਗਾਹਕ ਅਤੇ ਰਕਮ ਸਪੱਸ਼ਟ ਨਹੀਂ ਹੋਏ।",
    paymentReceived: (name, amt, balance) =>
      `${name} ਦੇ ₹${amt} ਜਮ੍ਹਾਂ ਹੋਏ, ਬਾਕੀ ਉਧਾਰ ₹${balance}।`,
    expenseLogged: (amt, note) => `₹${amt} ਖਰਚਾ (${note}) ਦਰਜ ਕੀਤਾ ਗਿਆ।`,
    purchaseStock: (sup, itemsText) => `${sup} ਤੋਂ ${itemsText} ਸਟਾਕ ਵਿੱਚ ਜੋੜਿਆ ਗਿਆ।`,
    askNewItemPrice: (name) => `${name} ਨਵੀਂ ਚੀਜ਼ ਹੈ — ਵਿਕਰੀ ਰੇਟ ਕੀ ਰੱਖਣਾ ਹੈ?`,
    saleUdhaar: (name, amt, newTotal) =>
      `${name} ਦੇ ਖਾਤੇ ਵਿੱਚ ₹${amt} ਲਿਖੇ, ਕੁੱਲ ਉਧਾਰ ₹${newTotal}।`,
    saleCounter: (amt, mode) => `₹${amt} ${mode} ਵਿਕਰੀ ਦਰਜ ਹੋ ਗਈ।`,
    fallbackUnclear: "ਸਮਝ ਨਹੀਂ ਆਇਆ, ਦੁਬਾਰਾ ਬੋਲੋ।",
    undone: "ਪਿਛਲੀ ਐਂਟਰੀ ਰੱਦ ਕਰ ਦਿੱਤੀ ਗਈ ਹੈ।",
    supplierExists: (name) => `${name} ਪਹਿਲਾਂ ਹੀ ਸੂਚੀ ਵਿੱਚ ਹੈ।`,
    supplierAdded: (name) => `${name} ਨੂੰ ਸਪਲਾਇਰ ਸੂਚੀ ਵਿੱਚ ਜੋੜਿਆ ਗਿਆ।`,
    csvImported: (count) => `CSV ਤੋਂ ${count} ਚੀਜ਼ਾਂ ਸਟਾਕ ਵਿੱਚ ਜੋੜੀਆਂ ਗਈਆਂ।`,
  },

  "or-IN": {
    navOpened: (label) => `${label} ଖୋଲାଯାଇଛି।`,
    nightModeOn: "ନାଇଟ୍ ମୋଡ୍ ଅନ୍ ହୋଇଛି।",
    morningModeOn: "ମର୍ଣ୍ଣିଂ ମୋଡ୍ ଅନ୍ ହୋଇଛି।",
    toolOpened: (label) => `${label} ଖୋଲାଯାଇଛି।`,
    langSwitched: (name) => `${name} ଭାଷା ଚୟନ ହୋଇଛି।`,
    qrPaid: (amt) => `₹${amt} ୟୁପିଆଇ ପେମେଣ୍ଟ ଯୋଡାଯାଇଛି।`,
    briefing: ({ expiringCount, expNames, predText, lowCount, lowNames, totalUdhaar }) =>
      `ନମସ୍କାର! ${
        expiringCount > 0 ? `${expiringCount}ଟି ଜିନିଷ (${expNames}) ଶୀଘ୍ର ଏକ୍ସପାୟାର ହେବ। ` : ""
      }${predText}${
        lowCount > 0 && !predText ? `${lowCount}ଟି ଜିନିଷର (${lowNames}) ଷ୍ଟକ୍ କମ୍ ଅଛି। ` : ""
      }ମୋଟ ବାକି ₹${totalUdhaar}।`,
    predItem: (name, days, qty, unit) =>
      `${name} ${days} ଦିନରେ ସରିଯିବ (${qty} ${unit} ବାକି ଅଛି)`,
    discountApplied: (name, pct, price) =>
      `${name} ଉପରେ ${pct}% ରିହାତି ଦିଆଗଲା, ନୂଆ ଦର ₹${price}।`,
    cartUdhaar: (custName, amt) => `${custName} ଖାତାରେ ₹${amt} ଲେଖାଯାଇଛି।`,
    cartBill: (amt) => `₹${amt} ବିଲ୍ ସେଭ୍ ହୋଇଛି।`,
    askChoice: (a, b) => `${a} ନା ${b}?`,
    supplierRecall: (item, sup, cost, unit) =>
      `${item} ଶେଷ ସପ୍ଲାୟର ${sup}, ଦର ₹${cost}/${unit}।`,
    customerUdhaar: (name, total) => `${name} ମୋଟ ବାକି ₹${total}।`,
    customerNotFound: (name) =>
      name ? `${name} ଖାତାରେ ମିଳିଲେ ନାହିଁ।` : "ଗ୍ରାହକ ମିଳିଲେ ନାହିଁ।",
    analytics: (cash, upi, udhaar, profit) =>
      `ଆଜିର ବିକ୍ରି: ନଗଦ ₹${cash}, ୟୁପିଆଇ ₹${upi}, ବାକି ₹${udhaar}। ଲାଭ ₹${profit}।`,
    qrShown: (amt) => `₹${amt} ୟୁପିଆଇ କ୍ୟୁଆର୍ ଦେଖାଯାଉଛି।`,
    itemNotFound: "ଜିନିଷ ଷ୍ଟକରେ ମିଳିଲା ନାହିଁ।",
    askNewCustomerPhone: (name) => `${name} ନୂଆ ଗ୍ରାହକ — ମୋବାଇଲ୍ ନମ୍ବର ଦିଅନ୍ତୁ।`,
    askCustomerName: "କେଉଁ ଗ୍ରାହକଙ୍କ ଖାତାରେ ଲେଖିବାକୁ ହେବ?",
    unclearCustomerOrAmount: "ଗ୍ରାହକ ଏବଂ ଟଙ୍କା ସ୍ପଷ୍ଟ ହୋଇନାହିଁ।",
    paymentReceived: (name, amt, balance) =>
      `${name} ₹${amt} ଦେଇଛନ୍ତି, ବାକି ₹${balance}।`,
    expenseLogged: (amt, note) => `₹${amt} ଖର୍ଚ୍ଚ (${note}) ଲେଖାଯାଇଛି।`,
    purchaseStock: (sup, itemsText) => `${sup} ଠାରୁ ${itemsText} ଷ୍ଟକରେ ଯୋଡାଯାଇଛି।`,
    askNewItemPrice: (name) => `${name} ନୂଆ ଜିନିଷ — ବିକ୍ରି ଦର କେତେ?`,
    saleUdhaar: (name, amt, newTotal) =>
      `${name} ଖାତାରେ ₹${amt} ଲେଖାଗଲା, ମୋଟ ବାକି ₹${newTotal}।`,
    saleCounter: (amt, mode) => `₹${amt} ${mode} ବିକ୍ରି ଲେଖାଯାଇଛି।`,
    fallbackUnclear: "ବୁଝିହେଲା ନାହିଁ, ଦୟାକରି ପୁଣି କୁହନ୍ତୁ।",
    undone: "ପୂର୍ବ ଏଣ୍ଟ୍ରି ରଦ୍ଦ ହୋଇଛି।",
    supplierExists: (name) => `${name} ପୂର୍ବରୁ ତାଲିକାରେ ଅଛି।`,
    supplierAdded: (name) => `${name} ସପ୍ଲାୟର ତାଲିକାରେ ଯୋଡାଯାଇଛି।`,
    csvImported: (count) => `CSV ରୁ ${count}ଟି ଜିନିଷ ଷ୍ଟକରେ ଯୋଡାଯାଇଛି।`,
  },
};

export function getReplies(lang: string): ReplySet {
  return REPLIES[(lang as IndianLanguage)] ?? REPLIES["hi-IN"];
}
