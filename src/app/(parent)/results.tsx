import { ResultsList } from "@/components/ResultsList";
import { useLang } from "@/i18n";
import { useChild } from "@/parent/ChildProvider";

/** The current child's published results (the website's ParentResults). */
export default function ParentResults() {
  const { t } = useLang();
  const { current } = useChild();
  return <ResultsList title={t("Results", "परिणाम")} sub={current?.name} child={current?.id ?? null} />;
}
