import { ResultsList } from "@/components/ResultsList";
import { useLang } from "@/i18n";
import { useChild } from "@/parent/ChildProvider";

/** The current child's published results (the same screen and API as the student's). */
export default function ParentResults() {
  const { t } = useLang();
  const { current } = useChild();
  return <ResultsList title={t("Results", "परिणाम")} sub={current?.name} />;
}
