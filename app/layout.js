import Script from "next/script";
import { metrikaCounterId, metrikaInit } from "./metrika";
import "./globals.css";
import "./interactive.css";
import "./hub.css";
import "./winter.css";
import "./revamp.css";

export const metadata = {
  title: "Струны будущего — курс гитары и онлайн-уроки музыки",
  description:
    "Полный курс гитары «Базовый минимум», формат 2+2 и индивидуальные занятия с Никитой Осадчуком. Гитара, электрогитара, укулеле, фортепиано и каталог песен.",
  metadataBase: new URL(
    process.env.SITE_URL || "https://strunibb.github.io/struny-school/",
  ),
  alternates: {
    canonical: process.env.SITE_URL || "https://strunibb.github.io/struny-school/",
  },
  openGraph: {
    title: "Струны будущего — школа Никиты Осадчука",
    description:
      "Индивидуальные уроки музыки для детей и взрослых. Гитара, электрогитара, укулеле и фортепиано.",
    type: "website",
    locale: "ru_RU",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="ru">
      <body>
        <Script
          id="school-metrika"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: metrikaInit }}
        />
        <noscript>
          <img
            src={`https://mc.yandex.ru/watch/${metrikaCounterId}`}
            width="1"
            height="1"
            alt=""
            style={{ position: "absolute", left: "-9999px" }}
          />
        </noscript>
        {children}
      </body>
    </html>
  );
}
