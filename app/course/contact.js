"use client";

import { useState } from "react";
import { courseMessage, maxChat, telegramDraft } from "../course-data";
import { getDirectCampaignLine, reachMetrikaGoal } from "../metrika";
import styles from "./page.module.css";

export default function CourseContact({ plan }) {
  const [notice, setNotice] = useState("");
  const message = courseMessage(plan);

  function attributedMessage() {
    return courseMessage(plan, getDirectCampaignLine(new URLSearchParams(location.search)));
  }

  return (
    <>
      <div className={styles.actions}>
        <a
          className={styles.telegram}
          href={telegramDraft(message)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(event) => {
            event.currentTarget.href = telegramDraft(attributedMessage());
            reachMetrikaGoal(plan.goal);
          }}
        >
          Написать в Telegram
        </a>
        <a
          className={styles.max}
          href={maxChat}
          target="_blank"
          rel="noopener noreferrer"
          onClick={async () => {
            reachMetrikaGoal("lead_max_open");
            try {
              await navigator.clipboard.writeText(attributedMessage());
              setNotice("Текст скопирован. Вставьте его в чате MAX и отправьте.");
            } catch {
              setNotice("В чате MAX напишите, какой тариф выбрали.");
            }
          }}
        >
          Написать в MAX
        </a>
      </div>
      <p className={styles.hint} aria-live="polite">
        {notice || "В MAX вставьте скопированный текст. Если он не скопировался, напишите название тарифа."}
      </p>
    </>
  );
}
