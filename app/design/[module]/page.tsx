
import DesignPageClient from "./DesignPageClient";

export function generateStaticParams() {
  return [
    { module: "airflow" },
    { module: "hvac" },
    { module: "exhaust" },
    { module: "duct" },
    { module: "pressure-loss" },
    { module: "review" },
  ];
}

export default function DesignPage() {
  return <DesignPageClient />;
}
