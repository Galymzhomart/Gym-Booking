// admin_messages.js (Ruslan). Server texts of the admin panel in kk / ru / en. Used by server.js message().
const adminMessages = {
  kk: {
    adminBadInput: "Өрістерді дұрыс толтырыңыз (бос емес, ең көбі 100 таңба).",
    adminNotFound: "Жазба табылмады.",
    adminTrainerNotFound: "Жаттықтырушы табылмады.",
    adminTrainerInactive: "Жаттықтырушы белсенді емес.",
    adminBadRange: "Аяқталу уақыты басталу уақытынан кейін болуы керек.",
    adminInPast: "Өткен уақытқа жаттығу жасауға немесе өзгертуге болмайды.",
    adminHasSessions: "Жаттықтырушының жаттығулары бар: жоюға болмайды, оны белсенді емес етіңіз.",
    adminHasBookings: "Жаттығуда жазылулар бар (тарих сақталады): өзгертуге немесе жоюға болмайды.",
    adminOverlap: "Жаттықтырушының бұл уақытта басқа жаттығуы бар.",
    adminTrainerCreated: "Жаттықтырушы қосылды.",
    adminTrainerUpdated: "Жаттықтырушы жаңартылды.",
    adminTrainerDeleted: "Жаттықтырушы жойылды.",
    adminSessionCreated: "Жаттығу қосылды.",
    adminSessionUpdated: "Жаттығу жаңартылды.",
    adminSessionDeleted: "Жаттығу жойылды."
  },
  ru: {
    adminBadInput: "Проверьте поля: они не пустые и не длиннее 100 символов.",
    adminNotFound: "Запись не найдена.",
    adminTrainerNotFound: "Тренер не найден.",
    adminTrainerInactive: "Тренер неактивен.",
    adminBadRange: "Конец занятия должен быть позже начала.",
    adminInPast: "Нельзя создать или изменить занятие в прошлом.",
    adminHasSessions: "У тренера есть занятия: удалить нельзя, сделайте его неактивным.",
    adminHasBookings: "У занятия есть записи (история сохраняется): изменить или удалить нельзя.",
    adminOverlap: "У тренера уже есть занятие в это время.",
    adminTrainerCreated: "Тренер добавлен.",
    adminTrainerUpdated: "Тренер обновлён.",
    adminTrainerDeleted: "Тренер удалён.",
    adminSessionCreated: "Занятие добавлено.",
    adminSessionUpdated: "Занятие обновлено.",
    adminSessionDeleted: "Занятие удалено."
  },
  en: {
    adminBadInput: "Check the fields: they must not be empty or longer than 100 characters.",
    adminNotFound: "Record not found.",
    adminTrainerNotFound: "Trainer not found.",
    adminTrainerInactive: "The trainer is not active.",
    adminBadRange: "The end time must be after the start time.",
    adminInPast: "A session in the past cannot be created or changed.",
    adminHasSessions: "The trainer has sessions and cannot be deleted. Deactivate the trainer instead.",
    adminHasBookings: "The session has bookings (history is kept) and cannot be changed or deleted.",
    adminOverlap: "The trainer already has a session at this time.",
    adminTrainerCreated: "Trainer added.",
    adminTrainerUpdated: "Trainer updated.",
    adminTrainerDeleted: "Trainer deleted.",
    adminSessionCreated: "Session added.",
    adminSessionUpdated: "Session updated.",
    adminSessionDeleted: "Session deleted."
  }
};

module.exports = { adminMessages };
