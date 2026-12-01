// claim_messages.js (Ruslan). Texts for the "trainer did not come" scenario. The interface shows them by `code`.
// Kazakh texts are a draft: Yernur checks them together with the interface translation.
const claimMessages = {
  kk: {
    claimSent: "Өтініш жіберілді. Ресепшен оны қарап шығады.",
    claimNotFound: "Жазылу табылмады немесе ол сізге тиесілі емес.",
    claimNotConfirmed: "Бұл жазылуға өтініш беруге болмайды: күйі өзгерген.",
    claimNotStarted: "Жаттығу әлі басталған жоқ.",
    claimExpired: "Өтініш беру мерзімі өтті (жаттығу аяқталғаннан кейін 24 сағат).",
    claimExists: "Бұл жазылу бойынша өтініш бұрыннан жіберілген.",
    claimConfirmedMsg: "Тренердің келмегені расталды. Клиентке ауыстыру құқығы берілді.",
    claimRejectedMsg: "Өтініш қабылданбады.",
    claimAlreadyReviewed: "Бұл өтініш бұрын қаралған.",
    claimBookingChanged: "Жазылу күйі өзгерген, өтінішті растау мүмкін емес.",
    claimNotAllowed: "Бұл әрекет үшін құқығыңыз жоқ.",
    claimBadDecision: "Белгісіз шешім.",
    claimPendingBlocksAttendance: "Бұл жазылу бойынша тренердің келмегені туралы өтініш бар. Алдымен оны қараңыз.",
    replacementNotConfirmed: "Ауыстыру үшін өтініш расталуы керек.",
    replacementUsed: "Бұл өтініш бойынша ауыстыру құқығы пайдаланылған.",
    replacementBooked: "Ауыстыру жаттығуы брондалды."
  },
  ru: {
    claimSent: "Обращение отправлено. Ресепшен его рассмотрит.",
    claimNotFound: "Бронь не найдена или не принадлежит вам.",
    claimNotConfirmed: "По этой брони нельзя подать обращение: её статус изменился.",
    claimNotStarted: "Занятие ещё не началось.",
    claimExpired: "Срок подачи обращения истёк (24 часа после окончания занятия).",
    claimExists: "По этой брони обращение уже отправлено.",
    claimConfirmedMsg: "Неявка тренера подтверждена. Клиенту доступна замена.",
    claimRejectedMsg: "Обращение отклонено.",
    claimAlreadyReviewed: "Это обращение уже рассмотрено.",
    claimBookingChanged: "Статус брони изменился, подтвердить обращение нельзя.",
    claimNotAllowed: "У вас нет прав для этого действия.",
    claimBadDecision: "Неизвестное решение.",
    claimPendingBlocksAttendance: "По этой брони есть обращение о неявке тренера. Сначала рассмотрите его.",
    replacementNotConfirmed: "Для замены обращение должно быть подтверждено.",
    replacementUsed: "Право на замену по этому обращению уже использовано.",
    replacementBooked: "Замена забронирована."
  },
  en: {
    claimSent: "Request sent. Reception will review it.",
    claimNotFound: "Booking not found or it does not belong to you.",
    claimNotConfirmed: "A request cannot be made for this booking: its status has changed.",
    claimNotStarted: "The session has not started yet.",
    claimExpired: "The time to file a request has passed (24 hours after the session ended).",
    claimExists: "A request for this booking has already been sent.",
    claimConfirmedMsg: "Trainer absence confirmed. The client can now pick a replacement.",
    claimRejectedMsg: "Request rejected.",
    claimAlreadyReviewed: "This request has already been reviewed.",
    claimBookingChanged: "The booking status has changed, the request cannot be confirmed.",
    claimNotAllowed: "You are not allowed to perform this action.",
    claimBadDecision: "Unknown decision.",
    claimPendingBlocksAttendance: "This booking has a trainer-absence request. Review it first.",
    replacementNotConfirmed: "The request must be confirmed before choosing a replacement.",
    replacementUsed: "The replacement for this request has already been used.",
    replacementBooked: "Replacement session booked."
  }
};

module.exports = { claimMessages };
