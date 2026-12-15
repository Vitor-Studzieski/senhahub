import HtmlTemplate from "../../components/shared/HtmlTemplate";
import SamsungTvControls from "../../components/shared/SamsungTvControls";

export const metadata = {
  title: "TV Pitch Day",
  description: "Chamadas de senha e conteúdos do atendimento Pitch Day."
};

export const viewport = {
  themeColor: "#FF7200"
};

export default function PitchdayDisplayPage() {
  return (
    <>
      <HtmlTemplate fileName="tv-acougue.html" />
      <SamsungTvControls />
      <script defer src="/tv-acougue.js?v=20261211.tv-session" />
    </>
  );
}
