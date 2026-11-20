import { ResultsList } from "@/components/ResultsList";
import { useLang } from "@/i18n";

/** The current child's published results (the same screen and API as the student's). The child is named in the top bar. */
export default function ParentResults() {
  const { t } = useLang();
  return <ResultsList title={t("Results", "परिणाम")} sub={t("Exam results and report cards", "परीक्षा परिणाम और रिपोर्ट कार्ड")} />;
}
