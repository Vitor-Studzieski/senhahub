import HtmlTemplate from "../../components/shared/HtmlTemplate";
import SamsungTvControls from "../../components/shared/SamsungTvControls";
import CallKeyboardShortcuts from "./CallKeyboardShortcuts";

export const metadata = {
  title: "TV de atendimento",
  description: "Chamadas de senha e conteúdos da loja do Supermercado Pompeia."
};

export const viewport = {
  themeColor: "#FF7200"
};

export default function ButcherDisplayPage() {
  return (
    <>
      <HtmlTemplate fileName="tv-acougue.html" />
      <SamsungTvControls />
      <script defer src="/tv-acougue.js?v=20261211.tv-session" />
      <CallKeyboardShortcuts />
    </>
  );
}
