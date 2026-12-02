import Card from "../components/Card";
import { useT } from "../i18n/useT";

export default function SettingsPage() {
  const t = useT();

  return (
    <Card className="max-w-2xl">
      <h2 className="text-2xl font-semibold">{t("nav.settings")}</h2>
      <p className="mt-2 text-text-muted">{t("pages.settings.description")}</p>
    </Card>
  );
}
