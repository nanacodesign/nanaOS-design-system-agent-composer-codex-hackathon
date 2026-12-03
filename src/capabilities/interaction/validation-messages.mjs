// The words a control prints when its own validation fails, in the language
// of the page it stands on. A browser's own validation message follows the
// browser's language, which the page cannot know and cannot mark, so a
// rendered control prints these words instead (WCAG 3.1.1 Language of Page,
// 3.1.2 Language of Parts). A language with no table here reads the
// English words, and the control marks the message with the language it is
// written in. A product's own words (Select and Input supporting, Date Input
// and Time Input errorMessage, a message set with setCustomValidity, Field
// error) always win over these.
const VALIDATION_MESSAGES = {
  en: {
    "select-required": "Choose an option.",
    "input-required": "Enter a value.",
    "input-email": "Enter an email address, for example name@example.com.",
    "input-url": "Enter a web address, for example https://example.com.",
    "input-number": "Enter a number.",
    "input-pattern": "Use the requested format.",
    "input-too-short": "Use {min} characters or more.",
    "input-too-long": "Use {max} characters or fewer.",
    "input-min": "Enter {min} or more.",
    "input-max": "Enter {max} or less.",
    "input-step": "Enter a value in steps of {step}.",
    "input-tel": "Use digits with an optional leading +, spaces, hyphens, periods, or parentheses.",
    "input-tel-notice": "Only digits and phone formatting characters are accepted: an optional leading +, spaces, hyphens, periods, or parentheses.",
    "date-required": "Enter a date.",
    "date-invalid": "Enter a valid date using the displayed format.",
    "date-from": "Choose a date from {min}.",
    "date-through": "Choose a date through {max}.",
    "date-between": "Choose a date from {min} through {max}.",
    "time-required": "Enter a time.",
    "time-invalid": "Enter a valid time, for example 9:00 AM or 21:00.",
    "time-from": "Choose a time from {min}.",
    "time-through": "Choose a time through {max}.",
    "time-between": "Choose a time from {min} through {max}.",
    "time-step": "Use {step}-minute increments.",
  },
  ko: {
    "select-required": "항목을 선택하세요.",
    "input-required": "값을 입력하세요.",
    "input-email": "이메일 주소를 입력하세요. 예: name@example.com.",
    "input-url": "웹 주소를 입력하세요. 예: https://example.com.",
    "input-number": "숫자를 입력하세요.",
    "input-pattern": "요청한 형식에 맞게 입력하세요.",
    "input-too-short": "{min}자 이상 입력하세요.",
    "input-too-long": "{max}자 이하로 입력하세요.",
    "input-min": "{min} 이상의 값을 입력하세요.",
    "input-max": "{max} 이하의 값을 입력하세요.",
    "input-step": "{step} 단위의 값을 입력하세요.",
    "input-tel": "숫자를 입력하세요. 맨 앞의 +, 공백, 하이픈, 마침표, 괄호도 쓸 수 있습니다.",
    "input-tel-notice": "숫자와 전화번호 기호만 입력할 수 있습니다. 기호는 맨 앞의 +, 공백, 하이픈, 마침표, 괄호입니다.",
    "date-required": "날짜를 입력하세요.",
    "date-invalid": "표시된 형식에 맞게 날짜를 입력하세요.",
    "date-from": "{min} 이후의 날짜를 선택하세요.",
    "date-through": "{max} 이전의 날짜를 선택하세요.",
    "date-between": "{min}부터 {max}까지의 날짜를 선택하세요.",
    "time-required": "시간을 입력하세요.",
    "time-invalid": "올바른 시간을 입력하세요. 예: 9:00 AM 또는 21:00.",
    "time-from": "{min} 이후의 시간을 선택하세요.",
    "time-through": "{max} 이전의 시간을 선택하세요.",
    "time-between": "{min}부터 {max}까지의 시간을 선택하세요.",
    "time-step": "{step}분 단위로 입력하세요.",
  },
};

const primary = (tag) => (typeof tag === "string" ? tag.trim().split(/[-_]/)[0].toLowerCase() : "");

/**
 * The language a control's validation words are written in: the control's
 * own locale when the product set one, else the nearest lang attribute at or
 * above the control, as its primary subtag ("ko" for ko-KR). With neither it
 * is "en": a page that names no language gets the English words, never the
 * browser's language.
 */
export function validationLanguage(context, locale) {
  const requested = primary(locale);
  if (requested && requested !== "auto") return requested;
  let current = context;
  while (current && typeof current.getAttribute === "function") {
    const inherited = primary(current.getAttribute("lang"));
    if (inherited) return inherited;
    current = current.parentElement;
  }
  return "en";
}

/** The words for one validation failure, with the language they are written in. */
export function validationMessage(key, language = "en", values = {}) {
  const lang = Object.hasOwn(VALIDATION_MESSAGES, language) ? language : "en";
  const template = VALIDATION_MESSAGES[lang][key] ?? VALIDATION_MESSAGES.en[key] ?? "";
  return { text: template.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? "")), lang };
}
