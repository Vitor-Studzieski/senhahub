import HtmlTemplate from "../components/shared/HtmlTemplate";
import SamsungTvControls from "../components/shared/SamsungTvControls";

export const viewport = {
  themeColor: "#FF7200"
};

export default function LoginPage() {
  return (
    <>
      <HtmlTemplate fileName="login.html" />
      <script src="/login.js?v=20261211.tv-session" />
      <SamsungTvControls />
    </>
  );
}
