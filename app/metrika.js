export const metrikaCounterId = 104105881;

export const metrikaInit = `
  (function (window, document) {
    window.ym = window.ym || function () {
      (window.ym.a = window.ym.a || []).push(arguments);
    };
    window.ym.l = Date.now();
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://mc.yandex.ru/metrika/tag.js";
    document.head.appendChild(script);
  })(window, document);
  ym(${metrikaCounterId}, "init", {
    clickmap: false,
    trackLinks: false,
    webvisor: ["strunib.ru", "www.strunib.ru"].includes(window.location.hostname)
  });
`;

const campaignLabels = new Map([
  ["guitar_lessons", "индивидуальные уроки"],
  ["ukulele_lessons", "уроки укулеле"],
  ["guitar_course", "Базовый минимум"],
  ["guitar_2plus2", "2+2"],
]);

export function getDirectCampaignLine(params) {
  if (params.get("utm_source") !== "yandex" || params.get("utm_medium") !== "cpc") {
    return null;
  }
  const label = campaignLabels.get(params.get("utm_campaign"));
  return label ? "Источник: Яндекс Директ — " + label : null;
}

export function reachMetrikaGoal(goal, onComplete) {
  if (!goal || typeof window.ym !== "function") {
    onComplete?.();
    return;
  }

  if (!onComplete) {
    window.ym(metrikaCounterId, "reachGoal", goal);
    return;
  }

  let completed = false;
  const finish = () => {
    if (completed) return;
    completed = true;
    window.clearTimeout(timeout);
    onComplete();
  };
  const timeout = window.setTimeout(finish, 250);
  window.ym(metrikaCounterId, "reachGoal", goal, {}, finish);
}
