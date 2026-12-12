import { permanentRedirect } from "next/navigation";
import { INVEST_OPTIONS_PATH } from "@/lib/chrome/nav";

export default function OptionsPage() {
  permanentRedirect(INVEST_OPTIONS_PATH);
}
