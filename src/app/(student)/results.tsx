import { ResultsList } from "@/components/ResultsList";
import { useLang } from "@/i18n";

/** The student's own results (list of published exams → report card). */
export default function StudentResults() {
  const { t } = useLang();
  return <ResultsList title={t("My results", "मेरे परिणाम")} />;
}
