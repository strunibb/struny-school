import { coursePlans } from "../course-data";
import CourseContact from "./contact";
import styles from "./page.module.css";

export const metadata = {
  title: "Базовый минимум — онлайн-курс гитары с нуля",
  description: "Видеокурс «Базовый минимум»: аккорды, 10 боёв и разборы песен. Год доступа, по желанию три месяца проверки домашних заданий.",
  robots: { index: false, follow: true },
};

export default function CoursePage() {
  return (
    <main id="course" className={styles.page}>
      <div className={styles.wrap}>
        <a className={styles.brand} href="../">Струны будущего</a>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>Онлайн-курс гитары с нуля</p>
          <h1>«Базовый минимум»</h1>
          <p>Освойте первые аккорды и 10 популярных боёв, разберите знакомые песни и научитесь играть их целиком. Видеоуроки можно проходить в своём темпе.</p>
        </div>
        <section id="course-tariffs" aria-labelledby="course-tariffs-title">
          <h2 id="course-tariffs-title">Выберите тариф</h2>
          <div className={styles.plans}>
            {coursePlans.map((plan) => (
              <article className={styles.plan} key={plan.key} aria-labelledby={plan.key + "-title"}>
                <h3 id={plan.key + "-title"}>{plan.title}</h3>
                <p className={styles.price}>{plan.price} ₽</p>
                <ul>
                  {plan.points.map((point) => <li key={point}>{point}</li>)}
                </ul>
                <CourseContact plan={plan} />
              </article>
            ))}
          </div>
          <p className={styles.bonus}>Бонусные уроки после заявки.</p>
        </section>
        <section className={styles.program} aria-labelledby="program-title">
          <h2 id="program-title">Что внутри курса</h2>
          <ul>
            <li>Настройка гитары, постановка рук, аккорды и чтение табулатуры.</li>
            <li>Бои с акцентами и глушением, переборы и упражнения на смену аккордов.</li>
            <li>Разборы песен, в том числе «Пачка сигарет», «Юность» и «Районы-кварталы».</li>
          </ul>
          <a href="../?instrument=guitar#course">Подробнее о программе и примеры уроков</a>
        </section>
      </div>
    </main>
  );
}
