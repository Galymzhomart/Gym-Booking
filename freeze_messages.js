// freeze_messages.js (Ruslan). Texts for the membership freeze. The interface shows them by `code`.
// Kazakh texts are a draft: Yernur checks them together with the interface translation.
const freezeMessages = {
  kk: {
    freezeDone: "Абонемент қатырылды. Жаңа аяқталу күні: {date}.",
    freezePreviewOk: "Қатыру мүмкін. Жаңа аяқталу күні: {date}.",
    freezeNotActive: "Қатыру үшін белсенді абонемент қажет.",
    freezeExpired: "Абонементтің мерзімі аяқталған, оны қатыру мүмкін емес.",
    freezeBadRange: "Бастау және аяқтау күндерін көрсетіңіз. Аяқтау күні бастау күнінен ерте болмауы керек.",
    freezeInPast: "Өткен күннен бастап қатыруға болмайды.",
    freezeBeyondExpiry: "Қатыру кезеңі абонементтің аяқталу күнінен кеш аяқталмауы керек.",
    freezeExists: "Бұл кезең бұрын қатырылған. Мерзім қайта ұзартылмады.",
    freezeOverlap: "Таңдалған кезең бұрынғы қатырумен қиылысады.",
    freezeHasBookings: "Таңдалған кезеңде белсенді жазылулар бар. Алдымен оларды бас тартыңыз.",
    freezeNotFound: "Қатысушы табылмады.",
    frozenOnDate: "Бұл күні абонемент қатырылған. Басқа күнді таңдаңыз."
  },
  ru: {
    freezeDone: "Абонемент заморожен. Новая дата окончания: {date}.",
    freezePreviewOk: "Заморозка возможна. Новая дата окончания: {date}.",
    freezeNotActive: "Заморозить можно только действующий абонемент.",
    freezeExpired: "Срок абонемента закончился, заморозить его нельзя.",
    freezeBadRange: "Укажите дату начала и окончания. Дата окончания не может быть раньше даты начала.",
    freezeInPast: "Нельзя начинать заморозку с прошедшей даты.",
    freezeBeyondExpiry: "Период заморозки должен закончиться не позже даты окончания абонемента.",
    freezeExists: "Этот период уже заморожен. Срок повторно не продлевался.",
    freezeOverlap: "Выбранный период пересекается с уже оформленной заморозкой.",
    freezeHasBookings: "В выбранном периоде есть активные брони. Сначала отмените их.",
    freezeNotFound: "Клиент не найден.",
    frozenOnDate: "В эту дату абонемент заморожен. Выберите другую дату."
  },
  en: {
    freezeDone: "Membership frozen. New end date: {date}.",
    freezePreviewOk: "The freeze is possible. New end date: {date}.",
    freezeNotActive: "Only an active membership can be frozen.",
    freezeExpired: "The membership has expired and cannot be frozen.",
    freezeBadRange: "Enter the start and end dates. The end date cannot be earlier than the start date.",
    freezeInPast: "A freeze cannot start on a past date.",
    freezeBeyondExpiry: "The freeze period must end no later than the membership end date.",
    freezeExists: "This period is already frozen. The term was not extended again.",
    freezeOverlap: "The selected period overlaps an existing freeze.",
    freezeHasBookings: "There are active bookings in the selected period. Cancel them first.",
    freezeNotFound: "Member not found.",
    frozenOnDate: "The membership is frozen on this date. Choose another date."
  }
};
module.exports = { freezeMessages };
