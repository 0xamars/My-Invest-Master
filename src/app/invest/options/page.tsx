import { permanentRedirect } from "next/navigation";
import { INVEST_OPTIONS_PATH } from "@/lib/chrome/nav";

export default function InvestOptionsPage() {
  permanentRedirect(INVEST_OPTIONS_PATH);
}
