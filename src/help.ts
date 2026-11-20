// The app's built-in help (like the website's Help / Guide): short chapters of numbered steps in English and Hindi,
// written for this app's own screens. A chapter shows only to the people it is for (parent, student or both), and only
// when the school's plan has its module.

import type Ionicons from "@expo/vector-icons/Ionicons";

export type HelpWho = "parent" | "student";
type Icon = keyof typeof Ionicons.glyphMap;
type Line = { en: string; hi: string };

export type HelpChapter = {
  id: string;
  who: HelpWho[];
  module?: string;
  icon: Icon;
  tint: string;
  bg: string;
  title: Line;
  intro: Line;
  steps: Line[];
};

const BOTH: HelpWho[] = ["parent", "student"];

export const HELP: HelpChapter[] = [
  // ------------------------------------------------------------------ everyone
  {
    id: "signin", who: BOTH, icon: "log-in", tint: "#0b68b0", bg: "#e6f2fb",
    title: { en: "Signing in", hi: "साइन इन करना" },
    intro: { en: "Use the school code, login ID and password from your school.", hi: "स्कूल से मिला स्कूल कोड, लॉगिन आईडी और पासवर्ड इस्तेमाल करें।" },
    steps: [
      { en: "Press Sign in and type your school code. A green tick and your school's name show when the code is right.", hi: "साइन इन दबाएँ और स्कूल कोड लिखें। कोड सही हो तो हरा टिक और स्कूल का नाम दिखता है।" },
      { en: "Type your login ID (admission no., mobile number or email) and your password, then press Sign in.", hi: "अपनी लॉगिन आईडी (प्रवेश संख्या, मोबाइल नंबर या ईमेल) और पासवर्ड लिखें, फिर साइन इन दबाएँ।" },
      { en: "The first time, the school gives you a temporary password. The app then asks you to choose your own.", hi: "पहली बार स्कूल एक अस्थायी पासवर्ड देता है। फिर ऐप आपसे अपना पासवर्ड बनाने को कहता है।" },
      { en: "For your safety you are signed out 24 hours after signing in. Just sign in again.", hi: "आपकी सुरक्षा के लिए साइन इन के 24 घंटे बाद आप लॉग आउट हो जाते हैं। बस दोबारा साइन इन करें।" },
    ],
  },
  {
    id: "password", who: BOTH, icon: "key", tint: "#d97706", bg: "#fff4e0",
    title: { en: "Changing your password", hi: "पासवर्ड बदलना" },
    intro: { en: "Choose a strong password only you know.", hi: "ऐसा मज़बूत पासवर्ड चुनें जो सिर्फ़ आप जानते हों।" },
    steps: [
      { en: "Open My Profile (tap your picture at the top right) and press Change password.", hi: "मेरी प्रोफ़ाइल खोलें (ऊपर दाईं ओर अपनी फ़ोटो दबाएँ) और पासवर्ड बदलें दबाएँ।" },
      { en: "Type your current password, then the new one. The bar under the box turns green (Strong) when the new password is good enough.", hi: "मौजूदा पासवर्ड लिखें, फिर नया। नया पासवर्ड ठीक हो तो बॉक्स के नीचे की पट्टी हरी (मज़बूत) हो जाती है।" },
      { en: "Type the new password again and press Save password.", hi: "नया पासवर्ड दोबारा लिखें और पासवर्ड सेव करें दबाएँ।" },
      { en: "Forgot your password? Ask the school office to reset it.", hi: "पासवर्ड भूल गए? स्कूल ऑफ़िस से रीसेट करवाएँ।" },
    ],
  },
  {
    id: "language", who: BOTH, icon: "language", tint: "#0891b2", bg: "#e0f5fa",
    title: { en: "Hindi or English", hi: "हिंदी या अंग्रेज़ी" },
    intro: { en: "Use the app in the language you like.", hi: "ऐप अपनी पसंद की भाषा में चलाएँ।" },
    steps: [
      { en: "Press the अ/A button at the top of any screen and choose English or हिंदी.", hi: "किसी भी स्क्रीन पर ऊपर अ/A बटन दबाएँ और English या हिंदी चुनें।" },
      { en: "Your choice is remembered next time.", hi: "आपकी पसंद अगली बार के लिए याद रहती है।" },
    ],
  },
  {
    id: "notices", who: BOTH, icon: "megaphone", tint: "#e11d48", bg: "#fdecf0",
    title: { en: "Announcements", hi: "घोषणाएँ" },
    intro: { en: "Holidays, meetings, exams and messages from school.", hi: "छुट्टियाँ, बैठकें, परीक्षाएँ और स्कूल के संदेश।" },
    steps: [
      { en: "Press the bell at the top of the screen.", hi: "स्क्रीन के ऊपर घंटी दबाएँ।" },
      { en: "Your Announcements are sent to you by name; Announcements are for the whole class or school.", hi: "‘आपकी घोषणाएँ’ आपके नाम से भेजी जाती हैं; ‘घोषणाएँ’ पूरी कक्षा या स्कूल के लिए होती हैं।" },
      { en: "Press one to read it in full and open any file attached.", hi: "पूरी पढ़ने और जुड़ी फ़ाइल खोलने के लिए किसी घोषणा को दबाएँ।" },
    ],
  },
  {
    id: "ask", who: BOTH, icon: "chatbubbles", tint: "#0891b2", bg: "#e0f5fa",
    title: { en: "Ask the school", hi: "स्कूल से पूछें" },
    intro: { en: "Send a question to the school office and get the reply here.", hi: "स्कूल ऑफ़िस को सवाल भेजें और जवाब यहीं पाएँ।" },
    steps: [
      { en: "Open My Profile (tap your picture at the top right) and press Ask the school.", hi: "मेरी प्रोफ़ाइल खोलें (ऊपर दाईं ओर अपनी फ़ोटो दबाएँ) और ‘स्कूल से पूछें’ दबाएँ।" },
      { en: "Press Ask a new question, choose the topic, write a subject and your question, and send it.", hi: "‘नया सवाल पूछें’ दबाएँ, विषय का प्रकार चुनें, विषय और सवाल लिखें और भेजें।" },
      { en: "The office's answer appears in the same question. You can reply until it is closed.", hi: "ऑफ़िस का जवाब उसी सवाल में दिखता है। बंद होने तक आप जवाब दे सकते हैं।" },
    ],
  },

  // ------------------------------------------------------------------ parents
  {
    id: "parent-children", who: ["parent"], icon: "people", tint: "#4f46e5", bg: "#eef2ff",
    title: { en: "More than one child", hi: "एक से ज़्यादा बच्चे" },
    intro: { en: "Every page shows one child at a time.", hi: "हर पेज एक समय में एक बच्चे की जानकारी दिखाता है।" },
    steps: [
      { en: "After signing in, choose whose school day you want to see.", hi: "साइन इन के बाद चुनें कि किस बच्चे की जानकारी देखनी है।" },
      { en: "The child you are viewing is written under the school's name at the top: Viewing: name · class.", hi: "जिस बच्चे को देख रहे हैं उसका नाम ऊपर स्कूल के नाम के नीचे लिखा होता है: देख रहे हैं: नाम · कक्षा।" },
      { en: "To switch, open My Profile → My details → My children, press the child at the top, then Show this child on every page.", hi: "बदलने के लिए मेरी प्रोफ़ाइल → मेरी जानकारी → मेरे बच्चे खोलें, ऊपर बच्चा दबाएँ, फिर ‘हर पेज पर इसी बच्चे को दिखाएँ’।" },
    ],
  },
  {
    id: "parent-home", who: ["parent"], icon: "grid", tint: "#0b68b0", bg: "#e6f2fb",
    title: { en: "Your Dashboard", hi: "आपका डैशबोर्ड" },
    intro: { en: "Your child's day at a glance.", hi: "आपके बच्चे का दिन एक नज़र में।" },
    steps: [
      { en: "The top card shows today's date and whether your child is in school, absent, or the school is closed.", hi: "ऊपर का कार्ड आज की तारीख और बच्चा स्कूल में है, अनुपस्थित है, या स्कूल बंद है, दिखाता है।" },
      { en: "The fees card shows what is due now for all your children. Press the arrow to see each child's due, and Pay now to pay.", hi: "फ़ीस कार्ड सभी बच्चों का अभी देय दिखाता है। हर बच्चे का बकाया देखने के लिए तीर दबाएँ, और भुगतान के लिए ‘भुगतान करें’।" },
      { en: "Below are attendance, fees, result and homework numbers, the latest result and notice, and the homework.", hi: "नीचे उपस्थिति, फ़ीस, परिणाम और गृहकार्य के अंक, नया परिणाम और सूचना, और गृहकार्य हैं।" },
      { en: "Pull the page down to refresh it.", hi: "ताज़ा करने के लिए पेज को नीचे खींचें।" },
    ],
  },
  {
    id: "parent-fees", who: ["parent"], module: "fees", icon: "wallet", tint: "#d97706", bg: "#fff4e0",
    title: { en: "Paying fees", hi: "फ़ीस भरना" },
    intro: { en: "Pay online by UPI and keep the receipts.", hi: "UPI से ऑनलाइन भुगतान करें और रसीदें सँभालें।" },
    steps: [
      { en: "Open the Fees tab. You see the year's total, what is paid and what is due.", hi: "फ़ीस टैब खोलें। साल का कुल, जमा और बकाया दिखता है।" },
      { en: "What is due now is already ticked. Tick or untick instalments as you like.", hi: "जो अभी देय है वह पहले से टिक होता है। अपनी पसंद से किस्तें टिक या अनटिक करें।" },
      { en: "Press Pay … by UPI and finish the payment. A receipt is made for each child.", hi: "‘UPI से … भुगतान करें’ दबाएँ और भुगतान पूरा करें। हर बच्चे की रसीद बनती है।" },
      { en: "Open a receipt to save, share or print it as a PDF.", hi: "रसीद खोलकर उसे PDF में सेव, शेयर या प्रिंट करें।" },
    ],
  },
  {
    id: "parent-attendance", who: ["parent"], module: "attendance", icon: "calendar", tint: "#059669", bg: "#e3f6ee",
    title: { en: "Attendance and absence notes", hi: "उपस्थिति और अनुपस्थिति का कारण" },
    intro: { en: "See every school day and explain an absence.", hi: "हर स्कूल का दिन देखें और अनुपस्थिति का कारण बताएँ।" },
    steps: [
      { en: "Open the Attendance tab. The calendar's colours show each day: green present, red absent, yellow late, grey holiday.", hi: "उपस्थिति टैब खोलें। कैलेंडर के रंग हर दिन दिखाते हैं: हरा उपस्थित, लाल अनुपस्थित, पीला देर से, धूसर छुट्टी।" },
      { en: "Use the arrows to see other months.", hi: "दूसरे महीने देखने के लिए तीर इस्तेमाल करें।" },
      { en: "Under the calendar each absence has Send a reason. Write it (for example, fever) and press Send to teacher.", hi: "कैलेंडर के नीचे हर अनुपस्थिति पर ‘कारण भेजें’ है। कारण लिखें (जैसे बुखार) और ‘शिक्षक को भेजें’ दबाएँ।" },
    ],
  },
  {
    id: "parent-homework", who: ["parent"], icon: "book", tint: "#7c3aed", bg: "#f1eafe",
    title: { en: "Homework", hi: "गृहकार्य" },
    intro: { en: "What your child has to do, and what is done.", hi: "बच्चे को क्या करना है, और क्या हो गया।" },
    steps: [
      { en: "Open the Homework tab. Pending work is shown first, then what is done.", hi: "गृहकार्य टैब खोलें। पहले बाकी काम, फिर पूरे हुए काम दिखते हैं।" },
      { en: "Each one shows the subject, the due date, the teacher, whether the PDF was handed in, and the teacher's remark.", hi: "हर एक में विषय, अंतिम तिथि, शिक्षक, PDF जमा हुई या नहीं, और शिक्षक की टिप्पणी दिखती है।" },
    ],
  },
  {
    id: "parent-results", who: ["parent"], module: "report_cards", icon: "bar-chart", tint: "#ea580c", bg: "#ffedd5",
    title: { en: "Results and report cards", hi: "परिणाम और रिपोर्ट कार्ड" },
    intro: { en: "Marks, grades and rank once the school publishes them.", hi: "स्कूल के प्रकाशित करने पर अंक, ग्रेड और स्थान।" },
    steps: [
      { en: "Open the Results tab and press an exam.", hi: "परिणाम टैब खोलें और कोई परीक्षा दबाएँ।" },
      { en: "You see the total, the rank, each subject with its grade, and the teacher's remark.", hi: "कुल, स्थान, हर विषय ग्रेड के साथ, और शिक्षक की टिप्पणी दिखती है।" },
      { en: "Save, share or print the report card as a PDF.", hi: "रिपोर्ट कार्ड को PDF में सेव, शेयर या प्रिंट करें।" },
    ],
  },
  {
    id: "parent-profile", who: ["parent"], icon: "person", tint: "#0b68b0", bg: "#e6f2fb",
    title: { en: "My Profile", hi: "मेरी प्रोफ़ाइल" },
    intro: { en: "Your details, your children and the parents.", hi: "आपकी जानकारी, आपके बच्चे और माता-पिता।" },
    steps: [
      { en: "Tap your picture at the top right to open My Profile; tap it again to close.", hi: "मेरी प्रोफ़ाइल खोलने के लिए ऊपर दाईं ओर अपनी फ़ोटो दबाएँ; बंद करने के लिए फिर दबाएँ।" },
      { en: "Press My details to see your details and the other parent's. Use Edit to change yours, or add the other parent if they are not there yet.", hi: "अपनी और दूसरे अभिभावक की जानकारी देखने के लिए ‘मेरी जानकारी’ दबाएँ। अपनी जानकारी ‘बदलें’ से बदलें, या दूसरे अभिभावक न जुड़े हों तो उन्हें जोड़ें।" },
      { en: "On that page press My children to see the child you are viewing; your other children are buttons at the top.", hi: "उसी पेज पर ‘मेरे बच्चे’ दबाएँ: जिस बच्चे को देख रहे हैं उसकी जानकारी खुलेगी; बाकी बच्चे ऊपर बटन के रूप में हैं।" },
      { en: "Log out is at the very bottom.", hi: "लॉग आउट सबसे नीचे है।" },
    ],
  },

  // ------------------------------------------------------------------ students
  {
    id: "student-home", who: ["student"], icon: "grid", tint: "#0b68b0", bg: "#e6f2fb",
    title: { en: "Your Dashboard", hi: "आपका डैशबोर्ड" },
    intro: { en: "Your day at a glance.", hi: "आपका दिन एक नज़र में।" },
    steps: [
      { en: "The top card shows today's date and whether you are marked in school, or the school is closed.", hi: "ऊपर का कार्ड आज की तारीख और आप स्कूल में दर्ज हैं या स्कूल बंद है, दिखाता है।" },
      { en: "Below are your homework, attendance, result and today's schedule, the latest result and notice, and the homework due.", hi: "नीचे आपका गृहकार्य, उपस्थिति, परिणाम और आज की समय-सारणी, नया परिणाम और सूचना, और बाकी गृहकार्य हैं।" },
      { en: "Pull the page down to refresh it.", hi: "ताज़ा करने के लिए पेज को नीचे खींचें।" },
    ],
  },
  {
    id: "student-homework", who: ["student"], icon: "book", tint: "#7c3aed", bg: "#f1eafe",
    title: { en: "Homework and PDFs", hi: "गृहकार्य और PDF" },
    intro: { en: "Tick off your homework and hand in PDFs.", hi: "गृहकार्य पर टिक लगाएँ और PDF जमा करें।" },
    steps: [
      { en: "Open the Homework tab. The top says how many are still to do.", hi: "गृहकार्य टैब खोलें। ऊपर लिखा होता है कितने बाकी हैं।" },
      { en: "When you finish one, tap its box to tick it done.", hi: "एक पूरा होने पर उसके डिब्बे को दबाकर टिक करें।" },
      { en: "If it says PDF needed, upload the PDF first (or take photos and the app makes a PDF). Only then can you tick it done.", hi: "अगर ‘PDF चाहिए’ लिखा है, तो पहले PDF अपलोड करें (या फ़ोटो लें, ऐप PDF बना देता है)। उसके बाद ही टिक कर सकते हैं।" },
      { en: "If you remove the PDF, the homework is not done any more.", hi: "PDF हटाने पर गृहकार्य फिर से अधूरा हो जाता है।" },
    ],
  },
  {
    id: "student-results", who: ["student"], module: "report_cards", icon: "bar-chart", tint: "#ea580c", bg: "#ffedd5",
    title: { en: "Results", hi: "परिणाम" },
    intro: { en: "See how you did in each exam.", hi: "देखें हर परीक्षा में आपने कैसा किया।" },
    steps: [
      { en: "Open the Results tab and press an exam.", hi: "परिणाम टैब खोलें और कोई परीक्षा दबाएँ।" },
      { en: "You see your total, each subject with its grade, and how it compares with the last test.", hi: "आपका कुल, हर विषय ग्रेड के साथ, और पिछले टेस्ट से तुलना दिखती है।" },
    ],
  },
  {
    id: "student-timetable", who: ["student"], module: "timetable", icon: "time", tint: "#0b68b0", bg: "#e6f2fb",
    title: { en: "Timetable", hi: "समय-सारणी" },
    intro: { en: "Your periods, with times and teachers.", hi: "आपके पीरियड, समय और शिक्षक के साथ।" },
    steps: [
      { en: "Open the Timetable tab to see today's periods.", hi: "आज के पीरियड देखने के लिए समय-सारणी टैब खोलें।" },
      { en: "Press another day to see its periods.", hi: "दूसरे दिन के पीरियड देखने के लिए वह दिन दबाएँ।" },
    ],
  },
  {
    id: "student-profile", who: ["student"], icon: "person", tint: "#0b68b0", bg: "#e6f2fb",
    title: { en: "My Profile", hi: "मेरी प्रोफ़ाइल" },
    intro: { en: "Your details and your parents.", hi: "आपकी जानकारी और आपके माता-पिता।" },
    steps: [
      { en: "Tap your picture at the top right to open My Profile; tap it again to close.", hi: "मेरी प्रोफ़ाइल खोलने के लिए ऊपर दाईं ओर अपनी फ़ोटो दबाएँ; बंद करने के लिए फिर दबाएँ।" },
      { en: "Press a card (Academic record, Personal details, Contact & address, Parents) to open it.", hi: "खोलने के लिए कोई कार्ड दबाएँ (शैक्षणिक रिकॉर्ड, व्यक्तिगत जानकारी, संपर्क और पता, माता-पिता)।" },
      { en: "You can change your personal and contact details with Edit. Class, roll number and parents are kept by the school.", hi: "‘बदलें’ से आप अपनी व्यक्तिगत और संपर्क जानकारी बदल सकते हैं। कक्षा, रोल नंबर और माता-पिता की जानकारी स्कूल रखता है।" },
    ],
  },
];

/** The chapters for this person: their kind, and only modules the school's plan has (all while that is not known). */
export function helpFor(who: HelpWho, modules?: string[]): HelpChapter[] {
  return HELP.filter((c) => c.who.includes(who) && (!c.module || !modules || modules.includes(c.module)));
}
