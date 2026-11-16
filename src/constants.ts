// Labels shared by several screens: [English, Hindi].
export const TOPICS = {
  general: ["General", "सामान्य"],
  fees: ["Fees", "फ़ीस"],
  academics: ["Studies", "पढ़ाई"],
  transport: ["Transport", "वाहन"],
  documents: ["Documents", "दस्तावेज़"],
  other: ["Other", "अन्य"],
} as const;
export const STATUS = {
  open: ["Waiting for reply", "जवाब का इंतज़ार", "due"],
  answered: ["Answered", "जवाब मिला", "ok"],
  closed: ["Closed", "बंद", "plain"],
} as const;
