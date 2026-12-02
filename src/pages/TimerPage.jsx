import Card from "../components/Card";
import { useT } from "../i18n/useT";

export default function TimerPage() {
  const t = useT();

  return (
    <Card className="mx-auto max-w-2xl">
      <h2 className="text-2xl font-semibold">{t("nav.timer")}</h2>
      <p className="mt-2 text-text-muted">{t("pages.timer.description")}</p>
    </Card>
  );
}
