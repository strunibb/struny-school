export const metadata = {
  title: "Базовый минимум — Струны будущего",
  robots: { index: false, follow: true },
};

const destination = "../?instrument=guitar#course";
const forward = `(() => {
  const target = new URL("..", window.location.href);
  const incoming = new URLSearchParams(window.location.search);
  target.searchParams.set("instrument", "guitar");
  for (const [name, value] of incoming) {
    if (name.startsWith("utm_") || name === "yclid") target.searchParams.append(name, value);
  }
  target.hash = "course";
  window.location.replace(target.href);
})();`;

export default function CoursePage() {
  return (
    <main>
      <script dangerouslySetInnerHTML={{ __html: forward }} />
      <a href={destination}>Открыть курс «Базовый минимум» на сайте «Струны будущего»</a>
    </main>
  );
}
