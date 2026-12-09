const $ = (id) => document.getElementById(id);
const translations = {
  kk: {
    language:"Тіл", logout:"Шығу", profile:"Профиль", profileLabel:"ЖЕКЕ КАБИНЕТ", membership:"Абонемент", membershipEnd:"Аяқталу күні", daysLeft:"Қалған күн", visitsLeft:"Қалған жаттығулар", searchTrainer:"Жаттықтырушылар мен жаттығуларды іздеу", trainerSearchPlaceholder:"Аты, мамандығы, зал немесе жаттығу ID", noSearchResults:"Ештеңе табылмады", activeMembership:"Белсенді", expiredMembership:"Мерзімі аяқталған", frozenMembership:"Мұздатылған", noMembership:"Белсенді абонемент жоқ", heroEyebrow:"ЖЕКЕ ЖАТТЫҒУЛАР · ЖАЗЫЛУ", heroTitle:"Сенің жаттығуың.<br><span>Сенің уақытың.</span>",
    heroCopy:"Бос жаттығуды таңдап, жазылып, жаттығуларыңды бір жерден басқар.", point1:"01 / Уақытты таңда", point2:"02 / Жазылуды раста", point3:"03 / Жаттығуға кел",
    welcomeBack:"ҚАЙТА ҚОШ КЕЛДІҢІЗ", loginTitle:"Жүйеге кіру", username:"Логин", password:"Құпиясөз", usernamePlaceholder:"Логинді енгізіңіз", passwordPlaceholder:"Құпиясөзді енгізіңіз",
    login:"Кіру", forgotPassword:"Құпиясөзді ұмыттыңыз ба?", accountRecovery:"АККАУНТТЫ ҚАЛПЫНА КЕЛТІРУ", forgotTitle:"Құпиясөзді қалпына келтіру", forgotCopy:"Аккаунтыңызға тіркелген email мекенжайын енгізіңіз. Қалпына келтіру сілтемесін жібереміз.", sendResetLink:"Сілтемені жіберу", newPasswordTitle:"Жаңа құпиясөз", newPasswordCopy:"Аккаунтыңызға жаңа құпиясөз орнатыңыз.", newPassword:"Жаңа құпиясөз", confirmPassword:"Құпиясөзді қайталаңыз", savePassword:"Құпиясөзді сақтау", myProgress:"МЕНІҢ ПРОГРЕСІМ", weeklyProgress:"Апталық прогресс", onlyAvailableToMe:"Маған қолжетімділері ғана", statusFree:"Бос", statusOccupied:"Бос емес", statusUnavailable:"Қолжетімсіз", findNearest:"Ең жақын жаттығуды табу", nearestFound:"Ұсынылған ең жақын уақыт", noNearest:"Сәйкес келетін жаттығу табылмады.", confirmNearest:"Осы уақытқа жазылуды растайсыз ба?", passwordMismatch:"Құпиясөздер сәйкес келмейді.", resetLinkSent:"Егер бұл email тіркелген болса, қалпына келтіру сілтемесі жіберілді.", demoNote:"Демо тіркелгілер мен құпиясөздер demo_seed.sql орындалғаннан кейін README файлында көрсетілген.",
    securityEyebrow:"АККАУНТ ҚАУІПСІЗДІГІ", twofaHero:"Кіруді растаңыз", twofaCopy:"Аккаунтқа кіруді аяқтау үшін бір реттік кодты енгізіңіз.",
    secondStep:"ЕКІНШІ ҚАДАМ", twofaTitle:"Екі факторлы тексеру", otpCode:"Растау коды", otpPlaceholder:"Кодты енгізіңіз", verify:"Растау", backToLogin:"Кіру бетіне оралу",
    dbConnected:"PostgreSQL қосылған", availableSessions:"Бос жаттығулар", bookings:"Жазылулар", chooseTraining:"Жаттығуды таңда", futureSessions:"Белсенді жаттықтырушылардың алдағы жаттығулары көрсетіледі.",
    refresh:"Жаңарту ↻", cancelledHistory:"Бас тартылған жазбалар тарихта сақталады.", memberTitle:"Сенің жаттығуларың", receptionTitle:"Әкімші панелі",
    memberCopy:"Жаттығуларыңды басқар және кестеңді бақыла.", receptionCopy:"Барлық жазылуларды және келушілерді басқар.", myBookings:"Менің жазылуларым", allBookings:"Барлық жазылулар",
    loadingSessions:"Кесте жүктелуде…", noSessions:"Қазір бос алдағы жаттығулар жоқ.", loadingBookings:"Жазылулар жүктелуде…", noBookings:"Әзірге жазылулар жоқ.",
    book:"Жазылу →", booked:"Орын бос емес", bookedReason:"Бұл жаттығуда бос орын жоқ — басқа қатысушы брондап қойған.", free:"Бос", trainer:"Жаттықтырушы", booking:"Жазылу",
    bookingSuccess:"Жазылу сәтті сақталды.", bookingNumber:"Жазылу нөмірі", cancel:"Бас тарту", cancelConfirm:"Жазылудан бас тартасыз ба? Жазба тарихта қалады.",
    cancelled:"Жазылу тоқтатылды. Тарих сақталды.", attended:"Қатысты", noShow:"Келмеді", markAttended:"Қатысты", markNoShow:"Келмеді", attendanceUpdated:"Қатысу күйі жаңартылды.",
    statusConfirmed:"Расталды", statusCancelled:"Бас тартылды", statusAttended:"Қатысты", statusNoShow:"Келмеді", bookingLabel:"Жазылу", logoutFailed:"Сеансты аяқтау мүмкін болмады.",
    trainerNoShowBtn:"Жаттықтырушы келмеді", trainerNoShowConfirm:"Жаттықтырушы жаттығуға келмегенін хабарлайсыз ба?", claimStatusPending:"Өтініш жіберілді", statusTrainerAbsent:"Жаттықтырушы келмеді", claimRejectedChip:"Өтініш қабылданбады",
    chooseReplacement:"Ауыстыру жаттығуын таңдау", replacementMode:"Жазылу {id} үшін ауыстыру таңдалуда. Бос жаттығуды таңдаңыз.", replacementCancelMode:"Таңдауды болдырмау", bookReplacement:"Ауыстыру ретінде таңдау →", replacementDone:"Ауыстыру: жазылу {id}", replacementConfirm:"Бұл жаттығуды ауыстыру ретінде брондайсыз ба?",
    claimsTab:"Өтініштер", claimsHeading:"Жаттықтырушының келмегені туралы өтініштер", claimsHint:"Келмегенін растаңыз — клиентке бір ауыстыру беріледі.", claimConfirmBtn:"Келмегенін растау", claimRejectBtn:"Қабылдамау", claimsEmpty:"Өтініштер әзірге жоқ.", loadingClaims:"Өтініштер жүктелуде…",
    claimAwaiting:"Шешім күтуде", claimStatusConfirmed:"Келмегені расталды", claimStatusRejected:"Қабылданбады", claimReplacementUsed:"Ауыстыру таңдалды", claimReplacementWaiting:"Ауыстыру таңдалмаған", claimConfirmAsk:"Жаттықтырушының келмегенін растайсыз ба?", claimRejectAsk:"Өтінішті қабылдамайсыз ба?", claimClient:"Клиент", claimSubmitted:"Жіберілді", claimPendingNote:"Өтінішті қарағанға дейін қатысуды белгілеуге болмайды.",
    goToLogin:"Кіру бетіне өту", requestNewLink:"Жаңа сілтеме сұрау", resetChecking:"Сілтеме тексерілуде…", trainingSpace:"СЕНІҢ ЖАТТЫҒУ КЕҢІСТІГІҢ", twofaExpired:"Код енгізу уақыты аяқталды. Қайта кіріңіз.", twofaFormat:"Код 6 цифрдан тұрады.", twofaLocked:"Әрекет тым көп. 5 минуттан кейін қайта кіріңіз.", twofaNotEnrolled:"Бұл аккаунтта екі факторлы қорғау қосылмаған.", twofaInvalid:"Код қате. Қайта енгізіңіз.", resetEmailFormat:"Дұрыс email енгізіңіз.", resetRateLimited:"Сұрау тым көп. Кейінірек қайталап көріңіз.", resetInvalid:"Сілтеме жарамсыз. Жаңа сілтеме сұраңыз.", resetExpired:"Сілтеменің мерзімі аяқталды. Жаңа сілтеме сұраңыз.", resetUsed:"Бұл сілтеме бұрын қолданылған. Қажет болса, жаңа сілтеме сұраңыз.", passwordWeak:"Құпиясөз кемінде 8 таңбадан тұруы, әріп пен цифр қамтуы керек.", passwordSame:"Жаңа құпиясөз ескісінен өзгеше болуы керек.", claimNotFound:"Жазылу табылмады немесе ол сізге тиесілі емес.", claimNotConfirmed:"Бұл жазылуға өтініш беруге болмайды: күйі өзгерген.", claimNotStarted:"Жаттығу әлі басталған жоқ.", claimExpired:"Өтініш беру мерзімі өтті (жаттығу аяқталғаннан кейін 24 сағат).", claimExists:"Бұл жазылу бойынша өтініш бұрыннан жіберілген.", claimAlreadyReviewed:"Бұл өтініш бұрын қаралған.", claimBookingChanged:"Жазылу күйі өзгерген, өтінішті растау мүмкін емес.", claimBadDecision:"Белгісіз шешім.", claimPendingBlocksAttendance:"Бұл жазылу бойынша тренердің келмегені туралы өтініш бар. Алдымен оны қараңыз.", replacementNotConfirmed:"Ауыстыру үшін өтініш расталуы керек.", replacementUsed:"Бұл өтініш бойынша ауыстыру құқығы пайдаланылған.",
    membershipEyebrow:"АБОНЕМЕНТ", membershipTitle:"Менің абонементім", membershipUntil:"Жарамды: {date} дейін", membershipStateActive:"Белсенді", membershipStateFrozen:"Қатырылған", membershipStateExpired:"Мерзімі өткен", membershipStateNone:"Белсенді абонемент жоқ",
    membershipExpiredText:"Абонементтің мерзімі аяқталды ({date}).", membershipNoneText:"Белсенді абонемент жоқ. Жазылу үшін абонемент қажет.",
    freezeBtn:"Қатыру", freezeStart:"Қатыру басталуы", freezeEnd:"Қатыру аяқталуы (қоса алғанда)", freezeConfirmBtn:"Қатыруды растау", freezeCancelBtn:"Бас тарту", freezeDone:"Абонемент қатырылды. Жаңа аяқталу күні: {date}", freezeNeedDates:"Екі күнді де таңдаңыз.",
    freezeDays:"{n} күн", freezePreview:"Қатыру кезеңі: {from} – {to} ({days}).\nАбонементтің жаңа аяқталу күні: {expiry}\nҚатырылсын ба?",
    freezeCurrent:"Қатыру жүріп жатыр: {from} – {to}", freezeUpcoming:"Қатыру жоспарланған: {from} – {to}", freezeConflictsTitle:"Алдымен осы жазылулардан бас тартыңыз:",
    statusFrozen:"Абонемент қатырылған", frozenReason:"Бұл күні абонемент қатырылған."
  },
  ru: {
    language:"Язык", logout:"Выйти", profile:"Профиль", profileLabel:"ЛИЧНЫЙ КАБИНЕТ", membership:"Абонемент", membershipEnd:"Дата окончания", daysLeft:"Осталось дней", visitsLeft:"Осталось посещений", searchTrainer:"Поиск тренеров и занятий", trainerSearchPlaceholder:"Имя, специализация, зал или ID занятия", noSearchResults:"Ничего не найдено", activeMembership:"Активен", expiredMembership:"Истёк", frozenMembership:"Заморожен", noMembership:"Нет активного абонемента", heroEyebrow:"PERSONAL TRAINING · BOOKING", heroTitle:"Твоя тренировка.<br><span>Твоё время.</span>",
    heroCopy:"Выбирай свободное занятие, бронируй и управляй своими тренировками в одном месте.", point1:"01 / Выбери время", point2:"02 / Подтверди запись", point3:"03 / Приходи на тренировку",
    welcomeBack:"WELCOME BACK", loginTitle:"Войти в систему", username:"Логин", password:"Пароль", usernamePlaceholder:"Введите логин", passwordPlaceholder:"Введите пароль",
    login:"Войти", forgotPassword:"Забыли пароль?", accountRecovery:"ВОССТАНОВЛЕНИЕ АККАУНТА", forgotTitle:"Восстановление пароля", forgotCopy:"Укажите email, привязанный к аккаунту. Мы отправим ссылку для сброса пароля.", sendResetLink:"Отправить ссылку", newPasswordTitle:"Новый пароль", newPasswordCopy:"Создайте новый пароль для своего аккаунта.", newPassword:"Новый пароль", confirmPassword:"Повторите пароль", savePassword:"Сохранить пароль", myProgress:"МОЙ ПРОГРЕСС", weeklyProgress:"Прогресс за неделю", onlyAvailableToMe:"Только доступные мне", statusFree:"Свободно", statusOccupied:"Занято", statusUnavailable:"Недоступно", findNearest:"Найти ближайшее занятие", nearestFound:"Ближайшее подходящее время", noNearest:"Подходящих занятий не найдено.", confirmNearest:"Подтвердить бронирование на это время?", passwordMismatch:"Пароли не совпадают.", resetLinkSent:"Если этот email зарегистрирован, ссылка для сброса пароля отправлена.", demoNote:"Демо-аккаунты и пароли указаны в README после запуска demo_seed.sql.",
    securityEyebrow:"ACCOUNT SECURITY", twofaHero:"Подтвердите вход", twofaCopy:"Введите одноразовый код, чтобы завершить вход в аккаунт.",
    secondStep:"SECOND STEP", twofaTitle:"Двухфакторная проверка", otpCode:"Код подтверждения", otpPlaceholder:"Введите код", verify:"Подтвердить", backToLogin:"Вернуться ко входу",
    dbConnected:"PostgreSQL connected", availableSessions:"Свободные занятия", bookings:"Бронирования", chooseTraining:"Выбери тренировку", futureSessions:"Показываются будущие занятия активных тренеров.",
    refresh:"Обновить ↻", cancelledHistory:"Отменённые записи остаются в истории.", memberTitle:"Твои тренировки", receptionTitle:"Панель администратора",
    memberCopy:"Управляй своими занятиями и следи за расписанием.", receptionCopy:"Управляйте всеми бронированиями и посещаемостью.", myBookings:"Мои бронирования", allBookings:"Все бронирования",
    loadingSessions:"Загружаем расписание…", noSessions:"Сейчас нет будущих занятий.", loadingBookings:"Загружаем бронирования…", noBookings:"Бронирований пока нет.",
    book:"Забронировать →", booked:"Место занято", bookedReason:"Свободных мест нет — другой участник уже забронировал это занятие.", free:"Свободно", trainer:"Тренер", booking:"Бронь",
    bookingSuccess:"Бронирование успешно сохранено.", bookingNumber:"Номер брони", cancel:"Отменить", cancelConfirm:"Отменить бронирование? Запись останется в истории.",
    cancelled:"Бронирование отменено. История сохранена.", attended:"Посетил", noShow:"Не пришёл", markAttended:"Посетил", markNoShow:"Не пришёл", attendanceUpdated:"Посещаемость обновлена.",
    statusConfirmed:"Подтверждено", statusCancelled:"Отменено", statusAttended:"Посетил", statusNoShow:"Не пришёл", bookingLabel:"Бронь", logoutFailed:"Не удалось завершить сеанс.",
    trainerNoShowBtn:"Тренер не пришёл", trainerNoShowConfirm:"Сообщить, что тренер не пришёл на занятие?", claimStatusPending:"Обращение отправлено", statusTrainerAbsent:"Неявка тренера", claimRejectedChip:"Обращение отклонено",
    chooseReplacement:"Выбрать тренировку на замену", replacementMode:"Выбор замены для брони {id}. Выберите свободное занятие.", replacementCancelMode:"Отменить выбор замены", bookReplacement:"Выбрать на замену →", replacementDone:"Замена: бронь {id}", replacementConfirm:"Забронировать это занятие как замену?",
    claimsTab:"Обращения", claimsHeading:"Обращения о неявке тренера", claimsHint:"Подтвердите неявку, и клиент получит одну замену.", claimConfirmBtn:"Подтвердить неявку", claimRejectBtn:"Отклонить", claimsEmpty:"Обращений пока нет.", loadingClaims:"Загружаем обращения…",
    claimAwaiting:"Ожидает решения", claimStatusConfirmed:"Неявка подтверждена", claimStatusRejected:"Отклонено", claimReplacementUsed:"Замена выбрана", claimReplacementWaiting:"Замена не выбрана", claimConfirmAsk:"Подтвердить неявку тренера?", claimRejectAsk:"Отклонить обращение?", claimClient:"Клиент", claimSubmitted:"Подано", claimPendingNote:"Пока обращение не рассмотрено, посещаемость отметить нельзя.",
    goToLogin:"Перейти ко входу", requestNewLink:"Запросить новую ссылку", resetChecking:"Проверяем ссылку…", trainingSpace:"ТВОЁ ПРОСТРАНСТВО ТРЕНИРОВОК", twofaExpired:"Время ввода кода истекло. Войдите заново.", twofaFormat:"Код состоит из 6 цифр.", twofaLocked:"Слишком много попыток. Подождите 5 минут и войдите заново.", twofaNotEnrolled:"Для этого аккаунта не подключена двухфакторная защита.", twofaInvalid:"Неверный код. Попробуйте ещё раз.", resetEmailFormat:"Введите корректный email.", resetRateLimited:"Слишком много запросов. Попробуйте позже.", resetInvalid:"Ссылка недействительна. Запросите новую.", resetExpired:"Срок действия ссылки истёк. Запросите новую.", resetUsed:"Эта ссылка уже использована. При необходимости запросите новую.", passwordWeak:"Пароль должен содержать не менее 8 символов, буквы и цифры.", passwordSame:"Новый пароль должен отличаться от старого.", claimNotFound:"Бронь не найдена или не принадлежит вам.", claimNotConfirmed:"По этой брони нельзя подать обращение: её статус изменился.", claimNotStarted:"Занятие ещё не началось.", claimExpired:"Срок подачи обращения истёк (24 часа после окончания занятия).", claimExists:"По этой брони обращение уже отправлено.", claimAlreadyReviewed:"Это обращение уже рассмотрено.", claimBookingChanged:"Статус брони изменился, подтвердить обращение нельзя.", claimBadDecision:"Неизвестное решение.", claimPendingBlocksAttendance:"По этой брони есть обращение о неявке тренера. Сначала рассмотрите его.", replacementNotConfirmed:"Для замены обращение должно быть подтверждено.", replacementUsed:"Право на замену по этому обращению уже использовано.",
    membershipEyebrow:"АБОНЕМЕНТ", membershipTitle:"Мой абонемент", membershipUntil:"Действует до {date}", membershipStateActive:"Активен", membershipStateFrozen:"Заморожен", membershipStateExpired:"Истёк", membershipStateNone:"Нет активного абонемента",
    membershipExpiredText:"Срок абонемента истёк ({date}).", membershipNoneText:"Нет активного абонемента. Для записи нужен действующий абонемент.",
    freezeBtn:"Заморозить", freezeStart:"Начало заморозки", freezeEnd:"Конец заморозки (включительно)", freezeConfirmBtn:"Подтвердить заморозку", freezeCancelBtn:"Отмена", freezeDone:"Абонемент заморожен. Новая дата окончания: {date}", freezeNeedDates:"Выберите обе даты.",
    freezeDays:"{n} дн.", freezePreview:"Период заморозки: {from} – {to} ({days}).\nНовая дата окончания абонемента: {expiry}\nЗаморозить?",
    freezeCurrent:"Заморозка идёт: {from} – {to}", freezeUpcoming:"Запланирована заморозка: {from} – {to}", freezeConflictsTitle:"Сначала отмените эти брони:",
    statusFrozen:"Абонемент заморожен", frozenReason:"В эту дату абонемент заморожен."
  },
  en: {
    language:"Language", logout:"Log out", profile:"Profile", profileLabel:"MEMBER PROFILE", membership:"Membership", membershipEnd:"End date", daysLeft:"Days left", visitsLeft:"Visits remaining", searchTrainer:"Search trainers and sessions", trainerSearchPlaceholder:"Name, specialty, location, or session ID", noSearchResults:"No results found", activeMembership:"Active", expiredMembership:"Expired", frozenMembership:"Frozen", noMembership:"No active membership", heroEyebrow:"PERSONAL TRAINING · BOOKING", heroTitle:"Your training.<br><span>Your time.</span>",
    heroCopy:"Choose an available session, book it, and manage your training in one place.", point1:"01 / Choose a time", point2:"02 / Confirm your booking", point3:"03 / Attend your session",
    welcomeBack:"WELCOME BACK", loginTitle:"Sign in", username:"Username", password:"Password", usernamePlaceholder:"Enter username", passwordPlaceholder:"Enter password",
    login:"Sign in", forgotPassword:"Forgot password?", accountRecovery:"ACCOUNT RECOVERY", forgotTitle:"Reset password", forgotCopy:"Enter the email linked to your account. We will send a password reset link.", sendResetLink:"Send reset link", newPasswordTitle:"New password", newPasswordCopy:"Create a new password for your account.", newPassword:"New password", confirmPassword:"Confirm password", savePassword:"Save password", myProgress:"MY PROGRESS", weeklyProgress:"Weekly progress", onlyAvailableToMe:"Only show sessions available to me", statusFree:"Available", statusOccupied:"Occupied", statusUnavailable:"Unavailable", findNearest:"Find nearest session", nearestFound:"Nearest available option", noNearest:"No suitable sessions were found.", confirmNearest:"Confirm booking for this time?", passwordMismatch:"Passwords do not match.", resetLinkSent:"If this email is registered, a reset link has been sent.", demoNote:"Demo accounts and passwords are listed in README after running demo_seed.sql.",
    securityEyebrow:"ACCOUNT SECURITY", twofaHero:"Verify your sign-in", twofaCopy:"Enter the one-time code to finish signing in to your account.",
    secondStep:"SECOND STEP", twofaTitle:"Two-factor verification", otpCode:"Verification code", otpPlaceholder:"Enter code", verify:"Verify", backToLogin:"Back to sign in",
    dbConnected:"PostgreSQL connected", availableSessions:"Available sessions", bookings:"Bookings", chooseTraining:"Choose a session", futureSessions:"Upcoming sessions with active trainers are shown.",
    refresh:"Refresh ↻", cancelledHistory:"Cancelled bookings remain in your history.", memberTitle:"Your training", receptionTitle:"Reception dashboard",
    memberCopy:"Manage your sessions and keep track of your schedule.", receptionCopy:"Manage all bookings and attendance.", myBookings:"My bookings", allBookings:"All bookings",
    loadingSessions:"Loading schedule…", noSessions:"There are no upcoming sessions right now.", loadingBookings:"Loading bookings…", noBookings:"There are no bookings yet.",
    book:"Book session →", booked:"Slot is occupied", bookedReason:"No places are available — another member has already booked this session.", free:"Available", trainer:"Trainer", booking:"Booking",
    bookingSuccess:"Booking saved successfully.", bookingNumber:"Booking ID", cancel:"Cancel booking", cancelConfirm:"Cancel this booking? The record will remain in history.",
    cancelled:"Booking cancelled. History was preserved.", attended:"Attended", noShow:"No-show", markAttended:"Attended", markNoShow:"No-show", attendanceUpdated:"Attendance updated.",
    statusConfirmed:"Confirmed", statusCancelled:"Cancelled", statusAttended:"Attended", statusNoShow:"No-show", bookingLabel:"Booking", logoutFailed:"Could not end the session.",
    trainerNoShowBtn:"Trainer did not come", trainerNoShowConfirm:"Report that the trainer did not come to the session?", claimStatusPending:"Request sent", statusTrainerAbsent:"Trainer absent", claimRejectedChip:"Request rejected",
    chooseReplacement:"Choose a replacement session", replacementMode:"Choosing a replacement for booking {id}. Pick an available session.", replacementCancelMode:"Cancel replacement choice", bookReplacement:"Choose as replacement →", replacementDone:"Replacement: booking {id}", replacementConfirm:"Book this session as the replacement?",
    claimsTab:"Requests", claimsHeading:"Trainer-absence requests", claimsHint:"Confirm the absence and the client gets one replacement.", claimConfirmBtn:"Confirm absence", claimRejectBtn:"Reject", claimsEmpty:"There are no requests yet.", loadingClaims:"Loading requests…",
    claimAwaiting:"Awaiting decision", claimStatusConfirmed:"Absence confirmed", claimStatusRejected:"Rejected", claimReplacementUsed:"Replacement chosen", claimReplacementWaiting:"No replacement chosen yet", claimConfirmAsk:"Confirm the trainer's absence?", claimRejectAsk:"Reject this request?", claimClient:"Client", claimSubmitted:"Sent", claimPendingNote:"Attendance cannot be marked until the request is reviewed.",
    goToLogin:"Go to sign in", requestNewLink:"Request a new link", resetChecking:"Checking the link…", trainingSpace:"YOUR TRAINING SPACE", twofaExpired:"The verification step expired. Sign in again.", twofaFormat:"Enter a six-digit code.", twofaLocked:"Too many attempts. Wait five minutes and sign in again.", twofaNotEnrolled:"Two-factor authentication is not set up for this account.", twofaInvalid:"Incorrect code. Try again.", resetEmailFormat:"Enter a valid e-mail address.", resetRateLimited:"Too many requests. Try again later.", resetInvalid:"The link is not valid. Request a new one.", resetExpired:"The link has expired. Request a new one.", resetUsed:"This link has already been used. Request a new one if needed.", passwordWeak:"The password must have at least 8 characters, including letters and digits.", passwordSame:"The new password must differ from the old one.", claimNotFound:"Booking not found or it does not belong to you.", claimNotConfirmed:"A request cannot be made for this booking: its status has changed.", claimNotStarted:"The session has not started yet.", claimExpired:"The time to file a request has passed (24 hours after the session ended).", claimExists:"A request for this booking has already been sent.", claimAlreadyReviewed:"This request has already been reviewed.", claimBookingChanged:"The booking status has changed, the request cannot be confirmed.", claimBadDecision:"Unknown decision.", claimPendingBlocksAttendance:"This booking has a trainer-absence request. Review it first.", replacementNotConfirmed:"The request must be confirmed before choosing a replacement.", replacementUsed:"The replacement for this request has already been used.",
    membershipEyebrow:"MEMBERSHIP", membershipTitle:"My membership", membershipUntil:"Valid until {date}", membershipStateActive:"Active", membershipStateFrozen:"Frozen", membershipStateExpired:"Expired", membershipStateNone:"No active membership",
    membershipExpiredText:"The membership expired on {date}.", membershipNoneText:"No active membership. A valid membership is required to book.",
    freezeBtn:"Freeze", freezeStart:"Freeze starts", freezeEnd:"Freeze ends (inclusive)", freezeConfirmBtn:"Confirm freeze", freezeCancelBtn:"Cancel", freezeDone:"Membership frozen. New end date: {date}", freezeNeedDates:"Choose both dates.",
    freezeDays:"{n} days", freezePreview:"Freeze period: {from} – {to} ({days}).\nNew membership end date: {expiry}\nFreeze it?",
    freezeCurrent:"Freeze in progress: {from} – {to}", freezeUpcoming:"Freeze scheduled: {from} – {to}", freezeConflictsTitle:"Cancel these bookings first:",
    statusFrozen:"Membership frozen", frozenReason:"The membership is frozen on this date."
  }
};
const registrationCopy = {
  kk: ["Тіркелу", "7 күндік тегін сынақ абонементі.", "Аты-жөні", "Жалғастыру", "Акаунт ашу",
    "Логин 3–50 таңбадан (латын әріптері, сандар, нүкте, сызықша немесе астын сызу), құпиясөз кемінде 10 таңбадан тұруы керек.",
    "Google Authenticator қолданбасында кілтті қолмен енгізіп, уақытқа негізделген түрін таңдаңыз.",
    "Қолданбадағы код", "Деректерді тексеріңіз. Құпиясөз 72 байттан аспауы керек.",
    "Код дұрыс емес. Қолданбадағы жаңа кодты енгізіңіз.", "Баптау мерзімі аяқталды. Қайта жалғастырыңыз.",
    "Бұл логин бос емес.", "Сынақ мерзімінің соңғы күні", "Ұзарту үшін қабылдау бөліміне хабарласыңыз.", "Тіркелу сәтсіз аяқталды."],
  ru: ["Зарегистрироваться", "7 дней бесплатного пробного абонемента.", "Имя и фамилия", "Продолжить", "Создать аккаунт",
    "Логин — 3–50 символов: латинские буквы, цифры, точка, дефис или подчёркивание. Пароль — от 10 символов.",
    "В Google Authenticator добавьте ключ вручную и выберите тип «По времени».",
    "Код из приложения", "Проверьте поля. Пароль должен занимать не более 72 байт.",
    "Код неверный. Введите новый код из приложения.", "Время настройки истекло. Нажмите «Продолжить» ещё раз.",
    "Этот логин уже занят.", "Последний день пробного абонемента", "За продлением обратитесь на ресепшен.", "Не удалось завершить регистрацию."],
  en: ["Create an account", "Free 7-day trial membership.", "Full name", "Continue", "Create account",
    "Use 3–50 letters (A–Z), numbers, periods, hyphens or underscores for your username, and at least 10 characters for your password.",
    "In Google Authenticator, enter the setup key manually and select Time based.",
    "Code from the app", "Check your details. The password must be at most 72 bytes.",
    "Incorrect code. Enter a fresh code from the app.", "Setup expired. Select Continue to start again.",
    "This username is already taken.", "Last day of your trial", "Contact reception to renew.", "Could not complete registration."]
};
const registrationKeys = ["registerTitle", "registerTrial", "registerName", "registerContinue", "registerConfirm",
  "registerInputHelp", "registerKeyHelp", "registerCode", "registerInput", "registerInvalidCode",
  "registerExpired", "registerUsername", "trialExpiry", "trialRenew", "registerFailure"];
for (const [language, copy] of Object.entries(registrationCopy)) {
  registrationKeys.forEach((key, index) => { translations[language][key] = copy[index]; });
}
Object.assign(translations.kk, {
  registerEmail: "Электрондық пошта",
  registerEmailHelp: "Құпиясөзді қалпына келтіру сілтемесі осы мекенжайға жіберіледі.",
  registerEmailInvalid: "Дұрыс электрондық пошта мекенжайын енгізіңіз.",
  registerEmailTaken: "Бұл электрондық пошта тіркелген."
});
Object.assign(translations.ru, {
  registerEmail: "Электронная почта",
  registerEmailHelp: "На эту почту придёт ссылка для сброса пароля.",
  registerEmailInvalid: "Введите корректный адрес электронной почты.",
  registerEmailTaken: "Эта почта уже привязана к аккаунту."
});
Object.assign(translations.en, {
  registerEmail: "Email",
  registerEmailHelp: "We will send password reset links to this address.",
  registerEmailInvalid: "Enter a valid email address.",
  registerEmailTaken: "This email is already linked to an account."
});
Object.assign(translations.kk, {
  adminTitle: "Әкімшілік панелі", adminCopy: "Жаттықтырушылар мен жаттығуларды басқарыңыз.",
  adminTrainersTab: "Жаттықтырушылар", adminSessionsTab: "Жаттығулар",
  adminTrainersHeading: "Жаттықтырушылар", adminTrainersHint: "Жаттықтырушыларды қосыңыз, өзгертіңіз, белсенділігін басқарыңыз.",
  adminSessionsHeading: "Жаттығулар", adminSessionsHint: "Уақыт Алматы бойынша. Жазылулары бар жаттығуды өзгертуге және жоюға болмайды.",
  adminAdd: "Қосу", adminEdit: "Өзгерту", adminDelete: "Жою", adminSave: "Сақтау", adminCancel: "Бас тарту",
  adminLoading: "Жүктелуде…", adminEmptyTrainers: "Жаттықтырушылар жоқ.", adminEmptySessions: "Жаттығулар жоқ.",
  adminFullName: "Жаттықтырушы аты", adminSpecialization: "Мамандығы", adminActiveLabel: "Белсенді",
  adminActive: "Белсенді", adminInactive: "Белсенді емес", adminSessionsCount: "Жаттығулар", adminUpcoming: "алдағы",
  adminTrainer: "Жаттықтырушы", adminStart: "Басталуы", adminEnd: "Аяқталуы", adminLocation: "Зал",
  adminDeleteAsk: "Жазбаны жою керек пе?", adminBookingsCount: "Жазылулар", adminLocked: "Жазылулары бар"
});
Object.assign(translations.ru, {
  adminTitle: "Панель администратора", adminCopy: "Управляйте тренерами и занятиями.",
  adminTrainersTab: "Тренеры", adminSessionsTab: "Занятия",
  adminTrainersHeading: "Тренеры", adminTrainersHint: "Добавляйте, изменяйте и деактивируйте тренеров.",
  adminSessionsHeading: "Занятия", adminSessionsHint: "Время указывается по Алматы. Занятие с записями изменить и удалить нельзя.",
  adminAdd: "Добавить", adminEdit: "Изменить", adminDelete: "Удалить", adminSave: "Сохранить", adminCancel: "Отмена",
  adminLoading: "Загрузка…", adminEmptyTrainers: "Тренеров пока нет.", adminEmptySessions: "Занятий пока нет.",
  adminFullName: "Имя тренера", adminSpecialization: "Специализация", adminActiveLabel: "Активен",
  adminActive: "Активен", adminInactive: "Неактивен", adminSessionsCount: "Занятий", adminUpcoming: "предстоящих",
  adminTrainer: "Тренер", adminStart: "Начало", adminEnd: "Конец", adminLocation: "Зал",
  adminDeleteAsk: "Удалить запись?", adminBookingsCount: "Записей", adminLocked: "Есть записи"
});
Object.assign(translations.en, {
  adminTitle: "Admin panel", adminCopy: "Manage trainers and sessions.",
  adminTrainersTab: "Trainers", adminSessionsTab: "Sessions",
  adminTrainersHeading: "Trainers", adminTrainersHint: "Add, edit and deactivate trainers.",
  adminSessionsHeading: "Sessions", adminSessionsHint: "Times are in Almaty time. A session with bookings cannot be changed or deleted.",
  adminAdd: "Add", adminEdit: "Edit", adminDelete: "Delete", adminSave: "Save", adminCancel: "Cancel",
  adminLoading: "Loading…", adminEmptyTrainers: "No trainers yet.", adminEmptySessions: "No sessions yet.",
  adminFullName: "Trainer name", adminSpecialization: "Specialization", adminActiveLabel: "Active",
  adminActive: "Active", adminInactive: "Inactive", adminSessionsCount: "Sessions", adminUpcoming: "upcoming",
  adminTrainer: "Trainer", adminStart: "Start", adminEnd: "End", adminLocation: "Location",
  adminDeleteAsk: "Delete this record?", adminBookingsCount: "Bookings", adminLocked: "Has bookings"
});
let trialExpiry = null;
let lang = localStorage.getItem("gym-language") || "ru";
if (!translations[lang]) lang = "ru";
let currentUser = null;
let activeTab = "available";
let membership = null;    // answer of GET /api/membership (status, expiry, freeze)
let replacement = null;   // {claimId, bookingId} while the client chooses a replacement session
const t = (key) => translations[lang][key] || translations.ru[key] || key;

const errorCodeKeys = {
  "2FA_EXPIRED": "twofaExpired",
  "2FA_LOCKED": "twofaLocked",
  "2FA_NOT_ENROLLED": "twofaNotEnrolled",
  "2FA_INVALID": "twofaInvalid",
  "CODE_FORMAT": "twofaFormat",
  "EMAIL_FORMAT": "resetEmailFormat",
  "RESET_RATE_LIMITED": "resetRateLimited",
  "RESET_INVALID": "resetInvalid",
  "RESET_EXPIRED": "resetExpired",
  "RESET_USED": "resetUsed",
  "PASSWORD_WEAK": "passwordWeak",
  "PASSWORD_SAME": "passwordSame",
  "PASSWORD_MISMATCH": "passwordMismatch",
  "CLAIM_NOT_FOUND": "claimNotFound",
  "CLAIM_NOT_CONFIRMED": "claimNotConfirmed",
  "CLAIM_NOT_STARTED": "claimNotStarted",
  "CLAIM_EXPIRED": "claimExpired",
  "CLAIM_EXISTS": "claimExists",
  "CLAIM_ALREADY_REVIEWED": "claimAlreadyReviewed",
  "CLAIM_BOOKING_CHANGED": "claimBookingChanged",
  "CLAIM_BAD_DECISION": "claimBadDecision",
  "CLAIM_PENDING": "claimPendingBlocksAttendance",
  "REPLACEMENT_NOT_CONFIRMED": "replacementNotConfirmed",
  "REPLACEMENT_USED": "replacementUsed"
};
function setMsg(el, key, fallback = "", isError = false) {
  if (!el) return;
  el.dataset.msgKey = key || "";
  el.textContent = key ? t(key) : fallback;
  if (el.classList.contains("form-message")) el.classList.toggle("error-text", isError);
}
function refreshActiveMessages() {
  ["login-error", "twofa-error", "forgot-message", "reset-message", "register-message", "notice"].forEach(id => {
    const el = $(id);
    if (el && !el.classList.contains("hidden") && el.dataset.msgKey) {
      el.textContent = t(el.dataset.msgKey);
    }
  });
}
function onlyDate(value) {
  const date = new Date(value);
  if (lang === "kk") {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Almaty", year: "numeric", month: "numeric", day: "numeric"
    }).formatToParts(date);
    const get = type => parts.find(p => p.type === type).value;
    const months = ["қаңтар","ақпан","наурыз","сәуір","мамыр","маусым","шілде","тамыз","қыркүйек","қазан","қараша","желтоқсан"];
    return `${get("day")} ${months[Number(get("month")) - 1]} ${get("year")} ж.`;
  }
  return new Intl.DateTimeFormat(locale(), {
    timeZone: "Asia/Almaty", day: "numeric", month: "long", year: "numeric"
  }).format(date);
}


function applyLanguage() {
  document.documentElement.lang = lang;
  $("language-select").value = lang;
  document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-i18n-html]").forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  if ($("trainer-search")) $("trainer-search").placeholder = t("trainerSearchPlaceholder");
  refreshActiveMessages();
  renderProfileSummary();
  renderTrialExpiry();
  if (currentUser) {
    $("welcome-title").textContent = welcomeText(currentUser.role, "Title");
    $("welcome-copy").textContent = welcomeText(currentUser.role, "Copy");
    $("bookings-heading").textContent = currentUser.role === "Reception" ? t("allBookings") : t("myBookings");
    if (currentUser.role === "Member") { loadProgress(); renderMembership(); }
    renderReplaceBanner();
    if (currentUser.role === "Admin") loadAdminActive();
    else if (activeTab === "available") loadSessions(); else if (activeTab === "claims") loadClaims(); else loadBookings();
  }
}
$("language-select").addEventListener("change", e => {
  lang = e.target.value;
  localStorage.setItem("gym-language", lang);
  applyLanguage();
});

async function api(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", "Accept-Language": lang, ...(options.headers || {}) },
    credentials: "same-origin"
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "Request failed.");
    error.code = data.code;
    error.data = data;
    throw error;
  }
  return data;
}
function showNotice(message, bad = false, key = "") {
  const el = $("notice");
  el.dataset.msgKey = key;
  el.textContent = key ? t(key) : message;
  el.classList.toggle("bad", bad);
  el.classList.remove("hidden");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c]));
}
const locale = () => ({kk:"kk-KZ",ru:"ru-RU",en:"en-US"}[lang]);
function dateTime(value) {
  const date = new Date(value);

  if (lang === "kk") {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Almaty",
      year: "numeric",
      month: "numeric",
      day: "numeric"
    }).formatToParts(date);

    const get = type => parts.find(p => p.type === type).value;
    const months = [
      "қаңтар", "ақпан", "наурыз", "сәуір",
      "мамыр", "маусым", "шілде", "тамыз",
      "қыркүйек", "қазан", "қараша", "желтоқсан"
    ];

    return `${get("day")} ${months[Number(get("month")) - 1]} ${get("year")} ж., ${time(value)}`;
  }

  return new Intl.DateTimeFormat(locale(), {
    timeZone: "Asia/Almaty",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

function time(value) {
  return new Intl.DateTimeFormat(locale(), { timeZone:"Asia/Almaty", hour:"2-digit", minute:"2-digit" }).format(new Date(value));
}
function initials(value) { return String(value || "ME").trim().split(/\s+/).slice(0,2).map(x=>x[0]||"").join("").toUpperCase() || "ME"; }
let profileSummary = null;
function renderProfileSummary() {
  if (!profileSummary) return;
  const { state, expiry, daysLeft, visitsRemaining, freeze } = profileSummary;
  const labels = { active: "membershipStateActive", frozen: "membershipStateFrozen", expired: "membershipStateExpired", inactive: "membershipStateNone" };
  $("membership-status").textContent = t(labels[state]);
  $("profile-membership-expiry").textContent = expiry ? dateOnly(expiry) : "—";
  $("membership-days").textContent = daysLeft ?? "—";
  $("membership-visits").textContent = visitsRemaining ?? "—";
  const note = $("membership-freeze");
  const showFreeze = freeze && (state === "active" || state === "frozen");
  note.classList.toggle("hidden", !showFreeze);
  note.textContent = showFreeze
    ? fill(t(freeze.phase === "current" ? "freezeCurrent" : "freezeUpcoming"), { from: dateOnly(freeze.startDate), to: dateOnly(freeze.endDate) })
    : "";
}

async function openProfile() {
  const user = currentUser;
  if (user?.role !== "Member") return;
  const panel = $("profile-panel");
  panel.classList.remove("hidden");
  $("profile-name").textContent = "…";
  $("profile-email").textContent = "—";
  try {
    const [{ profile }, summary] = await Promise.all([api("/api/profile"), api("/api/membership/summary")]);
    if (user !== currentUser || panel.classList.contains("hidden")) return;
    $("profile-name").textContent = profile.full_name || user.memberId;
    $("profile-email").textContent = profile.email || "—";
    const initialsText = initials(profile.full_name || user.memberId);
    $("profile-initials").textContent = initialsText;
    $("profile-avatar").textContent = initialsText;
    profileSummary = summary;
    renderProfileSummary();
  } catch (err) {
    if (user === currentUser) $("profile-name").textContent = err.message;
  }
}
function closeProfile() {
  $("profile-panel").classList.add("hidden");
  profileSummary = null;
}
function showApp(user) {
  currentUser = user;
  loadTrialExpiry(user);
  ["login-view","forgot-view","reset-view","twofa-view","register-view"].forEach(id => $(id).classList.add("hidden"));
  $("app-view").classList.remove("hidden");
  $("user-area").classList.remove("hidden");
  $("profile-open").classList.toggle("hidden", user.role !== "Member");
  $("profile-avatar").textContent = user.role === "Admin" ? "AD" : user.role === "Reception" ? "RC" : initials(user.memberId);
  $("welcome-title").textContent = welcomeText(user.role, "Title");
  $("welcome-copy").textContent = welcomeText(user.role, "Copy");
  $("bookings-heading").textContent = user.role === "Reception" ? t("allBookings") : t("myBookings");
  document.querySelector('[data-tab="available"]').classList.toggle("hidden", user.role !== "Member");
  document.querySelector('[data-tab="bookings"]').classList.toggle("hidden", user.role === "Admin");
  document.querySelector('[data-tab="claims"]').classList.toggle("hidden", user.role !== "Reception");
  document.querySelector('[data-tab="admin-trainers"]').classList.toggle("hidden", user.role !== "Admin");
  document.querySelector('[data-tab="admin-sessions"]').classList.toggle("hidden", user.role !== "Admin");
  replacement = null;
  activeTab = user.role === "Admin" ? "admin-trainers" : "available";
  applyLanguage();
  if (user.role === "Admin") { $("progress-panel").classList.add("hidden"); $("membership-panel").classList.add("hidden"); switchTab("admin-trainers"); }
  else if (user.role === "Reception") { $("progress-panel").classList.add("hidden"); $("membership-panel").classList.add("hidden"); switchTab("bookings"); refreshClaimsBadge(); }
  else { $("progress-panel").classList.remove("hidden"); $("membership-panel").classList.remove("hidden"); loadProgress(); loadMembership(); switchTab("available"); }
}
function showTwoFactor() {
  ["login-view","forgot-view","reset-view"].forEach(id => $(id).classList.add("hidden"));
  $("twofa-view").classList.remove("hidden");
  $("twofa-form").reset();
  $("twofa-error").textContent = "";
  $("twofa-form").elements.code.focus();
}
function showLogin() {
  closeProfile();
  currentUser = null;
  replacement = null;
  membership = null;
  closeFreezeForm();
  $("notice").classList.add("hidden");
  $("login-error").textContent = "";
  $("app-view").classList.add("hidden");
  $("forgot-view").classList.add("hidden");
  $("reset-view").classList.add("hidden");
  $("twofa-view").classList.add("hidden");
  $("register-view").classList.add("hidden");
  $("user-area").classList.add("hidden");
  $("login-view").classList.remove("hidden");
}
async function loadSessions() {
  const list = $("sessions-list");
  const trainerResults = $("trainer-results");
  trainerResults.classList.add("hidden");
  list.innerHTML = `<div class="empty">${t("loadingSessions")}</div>`;
  try {
    const { sessions, trainers } = await api("/api/sessions");
    const query = $("trainer-search").value.trim().toLocaleLowerCase();
    const matches = (...values) => values.some(value =>
      String(value ?? "").toLocaleLowerCase().includes(query)
    );
    if (query) {
      const found = trainers.filter(trainer => matches(trainer.full_name, trainer.specialization, trainer.trainer_id));
      $("trainer-results-list").innerHTML = found.length
        ? found.map(trainer => `<article class="session-card">
            <p class="trainer">${escapeHtml(trainer.full_name)}</p>
            <p class="specialty">${escapeHtml(trainer.specialization)}</p>
          </article>`).join("")
        : `<div class="empty">${t("noSearchResults")}</div>`;
      trainerResults.classList.remove("hidden");
    }
    $("session-results-title").classList.toggle("hidden", !query);
    const filtered = sessions.filter(session =>
      matches(session.trainer, session.specialization, session.location, session.session_id)
    );
    if (!filtered.length) { list.innerHTML = `<div class="empty">${query ? t("noSearchResults") : t("noSessions")}</div>`; return; }
    list.innerHTML = filtered.map(s => {
      const status = s.slot_status || (s.is_booked ? "occupied" : "free");
      const occupied = status === "occupied";
      const unavailable = status === "unavailable";
      const frozen = status === "frozen";
      if ($("only-available").checked && status !== "free") return "";
      return `<article class="session-card ${occupied ? "occupied" : unavailable || frozen ? "unavailable" : ""}">
        <p class="trainer">${escapeHtml(s.trainer)}</p>
        <p class="specialty">${escapeHtml(s.specialization || "")}</p>
        <div class="session-time">${time(s.start_time)} – ${time(s.end_time)}</div>
        <div class="session-date">${onlyDate(s.start_time)}</div>
        <p class="location">⌖ ${escapeHtml(s.location)}</p>
        <div class="session-footer ${occupied ? "session-footer-occupied" : "session-footer-free"}">
          ${occupied
            ? `<button class="button button-booked" type="button" disabled aria-disabled="true">${t("statusOccupied")}</button><p class="slot-reason">${t("bookedReason")}</p><button class="button button-ghost nearest-button" type="button" data-nearest="${escapeHtml(s.session_id)}">${t("findNearest")}</button>`
            : frozen
              ? `<button class="button button-booked" type="button" disabled>${t("statusFrozen")}</button><p class="slot-reason">${t("frozenReason")}</p>`
            : unavailable
              ? `<button class="button button-booked" type="button" disabled>${t("statusUnavailable")}</button>`
              : `<button class="button button-primary" type="button" data-book="${escapeHtml(s.session_id)}">${replacement ? t("bookReplacement") : t("book")}</button>`}
        </div>
      </article>`;
    }).join("");
    if (!list.innerHTML.trim()) list.innerHTML = `<div class="empty">${t("noSessions")}</div>`;
    list.querySelectorAll("[data-book]").forEach(btn => btn.addEventListener("click", () => replacement ? bookReplacement(btn.dataset.book, btn) : createBooking(btn.dataset.book, btn)));
    list.querySelectorAll("[data-nearest]").forEach(btn => btn.addEventListener("click", () => findNearest(btn.dataset.nearest, btn)));
  } catch (e) { list.innerHTML = `<div class="empty">${escapeHtml(e.message)}</div>`; }
}

// ---------- Membership and freeze (Ruslan) ----------
const KK_MONTHS = ["қаңтар","ақпан","наурыз","сәуір","мамыр","маусым","шілде","тамыз","қыркүйек","қазан","қараша","желтоқсан"];
function dateOnly(value) {                    // "YYYY-MM-DD" is a calendar date, no time zone shift
  const [y, m, d] = String(value).split("-").map(Number);
  if (lang === "kk") return `${d} ${KK_MONTHS[m - 1]} ${y} ж.`;
  return new Intl.DateTimeFormat(locale(), { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" }).format(new Date(Date.UTC(y, m - 1, d)));
}
const fill = (text, values) => Object.entries(values).reduce((out, [k, v]) => out.split(`{${k}}`).join(v), text);
function setFreezeMessage(text, bad = false) {
  const out = $("freeze-message");
  out.textContent = text || "";
  out.classList.toggle("error-text", bad);
}
function showFreezeConflicts(conflicts) {
  const list = $("freeze-conflicts");
  list.replaceChildren();
  (conflicts || []).forEach(c => {
    const li = document.createElement("li");
    li.textContent = `${c.booking_id} · ${dateTime(c.start_time)} – ${time(c.end_time)}`;
    list.appendChild(li);
  });
  list.classList.toggle("hidden", !(conflicts && conflicts.length));
}
function closeFreezeForm() {
  const form = $("freeze-form");
  form.reset();
  form.classList.add("hidden");
  $("freeze-open").setAttribute("aria-expanded", "false");
  showFreezeConflicts([]);
  setFreezeMessage("");
}
async function loadMembership() {
  if (!currentUser || currentUser.role !== "Member") return;
  try { membership = await api("/api/membership"); renderMembership(); }
  catch (e) { membership = null; $("membership-expiry").textContent = e.message; }
}
function renderMembership() {
  if (!currentUser || currentUser.role !== "Member" || !membership) return;
  const { membership: m, freeze } = membership;
  const chip = $("membership-state");
  const labels = { active: "membershipStateActive", frozen: "membershipStateFrozen", expired: "membershipStateExpired", inactive: "membershipStateNone" };
  chip.textContent = t(labels[m.state]);
  chip.className = "status " + ({ active: "Confirmed", frozen: "Pending", expired: "Cancelled", inactive: "Cancelled" }[m.state]);
  $("membership-expiry").textContent = m.state === "inactive" ? t("membershipNoneText")
    : m.state === "expired" ? fill(t("membershipExpiredText"), { date: dateOnly(m.expiry) })
    : fill(t("membershipUntil"), { date: dateOnly(m.expiry) });
  const info = $("membership-freeze-info");
  if (freeze && (m.state === "active" || m.state === "frozen")) {
    info.textContent = fill(t(freeze.phase === "current" ? "freezeCurrent" : "freezeUpcoming"), { from: dateOnly(freeze.startDate), to: dateOnly(freeze.endDate) });
    info.classList.remove("hidden");
  } else info.classList.add("hidden");
  const canFreeze = m.state === "active" || m.state === "frozen";
  $("freeze-open").classList.toggle("hidden", !canFreeze);
  if (!canFreeze) closeFreezeForm();
  for (const input of $("freeze-form").querySelectorAll("input[type=date]")) input.min = m.today;
}
$("freeze-open").addEventListener("click", () => {
  const form = $("freeze-form");
  const opening = form.classList.contains("hidden");
  if (!opening) { closeFreezeForm(); return; }
  form.classList.remove("hidden");
  $("freeze-open").setAttribute("aria-expanded", "true");
  form.elements.startDate.focus();
});
$("freeze-cancel").addEventListener("click", () => { closeFreezeForm(); $("freeze-open").focus(); });
$("freeze-form").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.currentTarget;
  const { startDate, endDate } = Object.fromEntries(new FormData(form));
  const submit = form.querySelector("button[type=submit]");
  showFreezeConflicts([]);
  setFreezeMessage("");
  if (!startDate || !endDate) { setFreezeMessage(t("freezeNeedDates"), true); return; }
  submit.disabled = true;                      // a second click cannot send a second request
  try {
    const body = JSON.stringify({ startDate, endDate });
    const { freeze } = await api("/api/membership/freeze/preview", { method: "POST", body });
    const ask = fill(t("freezePreview"), { from: dateOnly(freeze.startDate), to: dateOnly(freeze.endDate), days: fill(t("freezeDays"), { n: freeze.days }), expiry: dateOnly(freeze.newExpiry) });
    if (!confirm(ask)) { setFreezeMessage(""); return; }
    const done = await api("/api/membership/freeze", { method: "POST", body });
    closeFreezeForm();
    const doneText = fill(t("freezeDone"), { date: dateOnly(done.freeze.newExpiry) });
    setFreezeMessage(doneText);
    showNotice(doneText);
    await loadMembership();
    if (activeTab === "available") loadSessions();
  } catch (err) {
    setFreezeMessage(err.message, true);
    if (err.data && err.data.conflicts) { setFreezeMessage(t("freezeConflictsTitle"), true); showFreezeConflicts(err.data.conflicts); }
    if (["FREEZE_EXISTS", "FREEZE_NOT_ACTIVE", "FREEZE_EXPIRED"].includes(err.code)) loadMembership();
  } finally { submit.disabled = false; }
});
async function loadProgress() {
  if (!currentUser || currentUser.role !== "Member") return;
  try {
    const { progress } = await api("/api/progress");
    const attended = Number(progress.attended || 0), target = Number(progress.target || 4);
    $("progress-label").textContent = lang === "en"
      ? `${attended} of ${target} sessions`
      : lang === "kk"
        ? `${attended} / ${target} жаттығу`
        : `${attended} из ${target} тренировок`;
    $("progress-fill").style.width = `${Math.min(100, attended / target * 100)}%`;
    $("progress-fill").setAttribute("aria-valuenow", String(attended));
  } catch (e) { $("progress-label").textContent = e.message; }
}
async function findNearest(sourceSessionId, button) {
  button.disabled = true;
  try {
    const { session } = await api(`/api/sessions/${encodeURIComponent(sourceSessionId)}/nearest`);
    if (!session) { showNotice(t("noNearest"), true); return; }
    const when = `${dateTime(session.start_time)} – ${time(session.end_time)}`;
    if (confirm(`${t("nearestFound")}: ${session.trainer}
${when}
${session.location}

${t("confirmNearest")}`)) {
      await createBooking(session.session_id, button);
    }
  } catch (e) { showNotice(e.message, true); }
  finally { button.disabled = false; }
}

async function createBooking(sessionId, button) {
  button.disabled = true;
  try {
    const { booking, message } = await api("/api/bookings", { method:"POST", body:JSON.stringify({ sessionId }) });
    showNotice(`${message || t("bookingSuccess")} ${t("bookingNumber")}: ${booking.booking_id}`);
    await loadSessions(); await loadBookings();
    switchTab("bookings");
  } catch (e) { showNotice(e.message, true); button.disabled = false; }
}
const statusKeys = { Confirmed:"statusConfirmed", Cancelled:"statusCancelled", Attended:"statusAttended", "No-show":"statusNoShow", "Trainer-absent":"statusTrainerAbsent" };
async function loadBookings() {
  const list = $("bookings-list");
  list.innerHTML = `<div class="empty">${t("loadingBookings")}</div>`;
  try {
    const { bookings } = await api("/api/bookings");
    if (!bookings.length) { list.innerHTML = `<div class="empty">${t("noBookings")}</div>`; return; }
    const isMember = currentUser.role === "Member", isReception = currentUser.role === "Reception";
    list.innerHTML = bookings.map(b => {
      const pending = b.claim_status === "Pending";
      const chips = [`<span class="status ${escapeHtml(b.status)}">${t(statusKeys[b.status])}</span>`];
      if (pending) chips.unshift(`<span class="status Pending">${isReception ? t("claimAwaiting") : t("claimStatusPending")}</span>`);
      if (b.claim_status === "Rejected") chips.push(`<span class="status Rejected">${t("claimRejectedChip")}</span>`);
      const actions = [];
      if (isMember && b.status === "Confirmed" && !b.started) actions.push(`<button class="button button-danger" data-cancel="${escapeHtml(b.booking_id)}">${t("cancel")}</button>`);
      if (isMember && b.can_report_absence) actions.push(`<button class="button button-warn" data-absence="${escapeHtml(b.booking_id)}">${t("trainerNoShowBtn")}</button>`);
      if (isMember && b.can_choose_replacement) actions.push(`<button class="button button-primary" data-replace-claim="${escapeHtml(b.claim_id)}" data-replace-booking="${escapeHtml(b.booking_id)}">${t("chooseReplacement")}</button>`);
      if (isReception && b.status === "Confirmed" && !pending) actions.push(`<button class="button button-ghost" data-attendance="${escapeHtml(b.booking_id)}" data-status="Attended">${t("markAttended")}</button><button class="button button-ghost" data-attendance="${escapeHtml(b.booking_id)}" data-status="No-show">${t("markNoShow")}</button>`);
      const note = (isReception && pending) ? `<div class="booking-note">${t("claimPendingNote")}</div>`
        : b.replacement_booking_id ? `<div class="booking-note">${t("replacementDone").replace("{id}", escapeHtml(b.replacement_booking_id))}</div>` : "";
      return `
      <article class="booking-card">
        <div>
          <div class="booking-title">${escapeHtml(b.trainer)} · ${escapeHtml(b.location)}</div>
          <div class="booking-meta">${t("bookingLabel")} ${escapeHtml(b.booking_id)} · ${dateTime(b.start_time)} – ${time(b.end_time)}${isReception ? ` · ${escapeHtml(b.member_name)}` : ""}</div>
          ${note}
          ${actions.length ? `<div class="booking-actions">${actions.join("")}</div>` : ""}
        </div>
        <div class="status-stack">${chips.join("")}</div>
      </article>`;
    }).join("");
    list.querySelectorAll("[data-absence]").forEach(btn => btn.addEventListener("click", () => reportAbsence(btn.dataset.absence, btn)));
    list.querySelectorAll("[data-replace-claim]").forEach(btn => btn.addEventListener("click", () => startReplacement(btn.dataset.replaceClaim, btn.dataset.replaceBooking)));
    list.querySelectorAll("[data-cancel]").forEach(btn => btn.addEventListener("click", () => cancelBooking(btn.dataset.cancel)));
    list.querySelectorAll("[data-attendance]").forEach(btn => btn.addEventListener("click", () => updateAttendance(btn.dataset.attendance, btn.dataset.status)));
  } catch (e) { list.innerHTML = `<div class="empty">${escapeHtml(e.message)}</div>`; }
}
async function cancelBooking(id) {
  if (!confirm(t("cancelConfirm"))) return;
  try {
    const { message } = await api(`/api/bookings/${encodeURIComponent(id)}/cancel`, { method:"POST", body:"{}" });
    showNotice(message || t("cancelled")); await loadBookings(); await loadSessions();
  } catch (e) { showNotice(e.message, true); }
}
async function updateAttendance(id, status) {
  try {
    const { message } = await api(`/api/bookings/${encodeURIComponent(id)}/attendance`, { method:"POST", body:JSON.stringify({ status }) });
    showNotice(message || t("attendanceUpdated")); await loadBookings(); await loadProgress();
  } catch (e) { showNotice(e.message, true); }
}
async function reportAbsence(bookingId, button) {
  if (!confirm(t("trainerNoShowConfirm"))) return;
  button.disabled = true;
  try {
    const { message } = await api(`/api/bookings/${encodeURIComponent(bookingId)}/trainer-absence`, { method:"POST", body:"{}" });
    showNotice(message || t("claimStatusPending"));
  } catch (e) { showNotice(e.message, true); }
  await loadBookings();
}
function renderReplaceBanner() {
  const banner = $("replace-banner");
  if (!replacement) { banner.classList.add("hidden"); return; }
  $("replace-text").textContent = t("replacementMode").replace("{id}", replacement.bookingId);
  banner.classList.remove("hidden");
}
function startReplacement(claimId, bookingId) {
  replacement = { claimId, bookingId };
  renderReplaceBanner();
  switchTab("available");
  window.scrollTo({ top: 0, behavior: "smooth" });
}
function stopReplacement() { replacement = null; renderReplaceBanner(); if (activeTab === "available") loadSessions(); }
async function bookReplacement(sessionId, button) {
  if (!replacement || !confirm(t("replacementConfirm"))) return;
  button.disabled = true;
  try {
    const { booking, message } = await api(`/api/claims/${encodeURIComponent(replacement.claimId)}/replacement`, { method:"POST", body:JSON.stringify({ sessionId }) });
    replacement = null; renderReplaceBanner();
    showNotice(`${message} ${t("bookingNumber")}: ${booking.booking_id}`);
    await loadBookings(); await loadSessions();
    switchTab("bookings");
  } catch (e) {
    // The place may have been taken a second ago. The right to a replacement is NOT spent, the client can pick another session.
    showNotice(e.message, true); await loadSessions();
  }
}
async function refreshClaimsBadge() {
  if (!currentUser || currentUser.role !== "Reception") return;
  try {
    const { claims } = await api("/api/claims");
    const n = claims.filter(c => c.status === "Pending").length;
    $("claims-badge").textContent = String(n);
    $("claims-badge").classList.toggle("hidden", n === 0);
  } catch (_) { /* the badge is optional */ }
}
async function loadClaims() {
  const list = $("claims-list");
  list.innerHTML = `<div class="empty">${t("loadingClaims")}</div>`;
  try {
    const { claims } = await api("/api/claims");
    const n = claims.filter(c => c.status === "Pending").length;
    $("claims-badge").textContent = String(n); $("claims-badge").classList.toggle("hidden", n === 0);
    if (!claims.length) { list.innerHTML = `<div class="empty">${t("claimsEmpty")}</div>`; return; }
    const chipFor = c => c.status === "Pending" ? `<span class="status Pending">${t("claimAwaiting")}</span>`
      : c.status === "Confirmed" ? `<span class="status Trainer-absent">${t("claimStatusConfirmed")}</span>`
      : `<span class="status Rejected">${t("claimStatusRejected")}</span>`;
    list.innerHTML = claims.map(c => `
      <article class="booking-card">
        <div>
          <div class="booking-title">${t("claimClient")}: ${escapeHtml(c.member_name)} · ${t("trainer")}: ${escapeHtml(c.trainer)}</div>
          <div class="booking-meta">${t("bookingLabel")} ${escapeHtml(c.booking_id)} · ${dateTime(c.start_time)} – ${time(c.end_time)} · ${escapeHtml(c.location)}</div>
          <div class="booking-meta">${t("claimSubmitted")}: ${dateTime(c.created_at)}</div>
          ${c.status === "Confirmed" ? `<div class="booking-note">${c.replacement_booking_id ? t("replacementDone").replace("{id}", escapeHtml(c.replacement_booking_id)) : t("claimReplacementWaiting")}</div>` : ""}
          ${c.status === "Pending" ? `<div class="booking-actions"><button class="button button-confirm" data-review="confirm" data-claim="${escapeHtml(c.claim_id)}">${t("claimConfirmBtn")}</button><button class="button button-ghost" data-review="reject" data-claim="${escapeHtml(c.claim_id)}">${t("claimRejectBtn")}</button></div>` : ""}
        </div>
        <div class="status-stack">${chipFor(c)}</div>
      </article>`).join("");
    list.querySelectorAll("[data-review]").forEach(btn => btn.addEventListener("click", () => reviewClaim(btn.dataset.claim, btn.dataset.review)));
  } catch (e) { list.innerHTML = `<div class="empty">${escapeHtml(e.message)}</div>`; }
}
async function reviewClaim(claimId, decision) {
  if (!confirm(t(decision === "confirm" ? "claimConfirmAsk" : "claimRejectAsk"))) return;
  try {
    const { message } = await api(`/api/claims/${encodeURIComponent(claimId)}/review`, { method:"POST", body:JSON.stringify({ decision }) });
    showNotice(message);
  } catch (e) { showNotice(e.message, true); }
  await loadClaims();
}
// ---------------------------------------------------------------------------------------------------------
// Admin panel (Ruslan): CRUD of trainers and sessions. Only the role Admin sees these tabs; the server checks the role
// again on every /api/admin/* route and the database checks it once more (app_admin_* functions).
function welcomeText(role, part) {
  const key = role === "Reception" ? "reception" : role === "Admin" ? "admin" : "member";
  return t(key + part);
}
let adminTrainers = [];
let adminTrainerEditId = null;
let adminSessionEditId = null;
function loadAdminActive() { if (activeTab === "admin-sessions") loadAdminSessions(); else loadAdminTrainers(); }

async function loadAdminTrainers() {
  const list = $("admin-trainers-list");
  list.innerHTML = `<div class="empty">${t("adminLoading")}</div>`;
  try {
    const { trainers } = await api("/api/admin/trainers");
    adminTrainers = trainers;
    if (!trainers.length) { list.innerHTML = `<div class="empty">${t("adminEmptyTrainers")}</div>`; return; }
    list.innerHTML = trainers.map(x => `
      <article class="booking-card">
        <div>
          <div class="booking-title">${escapeHtml(x.fullName)} · ${escapeHtml(x.specialization)}</div>
          <div class="booking-meta">${escapeHtml(x.trainerId)} · ${t("adminSessionsCount")}: ${x.sessionsTotal} (${t("adminUpcoming")}: ${x.sessionsUpcoming})</div>
          <div class="booking-actions">
            <button class="button button-ghost" type="button" data-trainer-edit="${escapeHtml(x.trainerId)}">${t("adminEdit")}</button>
            <button class="button button-warn" type="button" data-trainer-delete="${escapeHtml(x.trainerId)}">${t("adminDelete")}</button>
          </div>
        </div>
        <div class="status-stack"><span class="status ${x.isActive ? "Confirmed" : "Cancelled"}">${t(x.isActive ? "adminActive" : "adminInactive")}</span></div>
      </article>`).join("");
    list.querySelectorAll("[data-trainer-edit]").forEach(b => b.addEventListener("click", () => openTrainerForm(b.dataset.trainerEdit)));
    list.querySelectorAll("[data-trainer-delete]").forEach(b => b.addEventListener("click", () => deleteTrainer(b.dataset.trainerDelete)));
  } catch (e) { list.innerHTML = `<div class="empty">${escapeHtml(e.message)}</div>`; }
}
function openTrainerForm(id) {
  const form = $("admin-trainer-form");
  const x = id ? adminTrainers.find(v => v.trainerId === id) : null;
  adminTrainerEditId = x ? x.trainerId : null;
  form.reset();
  form.fullName.value = x ? x.fullName : "";
  form.specialization.value = x ? x.specialization : "";
  form.isActive.checked = x ? x.isActive : true;
  form.classList.remove("hidden");
  form.fullName.focus();
}
async function saveTrainer(e) {
  e.preventDefault();
  const f = e.target;
  const body = JSON.stringify({ fullName: f.fullName.value, specialization: f.specialization.value, isActive: f.isActive.checked });
  try {
    const r = adminTrainerEditId
      ? await api(`/api/admin/trainers/${encodeURIComponent(adminTrainerEditId)}`, { method: "PUT", body })
      : await api("/api/admin/trainers", { method: "POST", body });
    showNotice(r.message);
    f.classList.add("hidden"); adminTrainerEditId = null;
    await loadAdminTrainers();
  } catch (err) { showNotice(err.message, true); }
}
async function deleteTrainer(id) {
  if (!confirm(t("adminDeleteAsk"))) return;
  try { const r = await api(`/api/admin/trainers/${encodeURIComponent(id)}`, { method: "DELETE" }); showNotice(r.message); }
  catch (err) { showNotice(err.message, true); }
  await loadAdminTrainers();
}

async function loadAdminSessions() {
  const list = $("admin-sessions-list");
  list.innerHTML = `<div class="empty">${t("adminLoading")}</div>`;
  try {
    if (!adminTrainers.length) adminTrainers = (await api("/api/admin/trainers")).trainers;
    const { sessions } = await api("/api/admin/sessions");
    if (!sessions.length) { list.innerHTML = `<div class="empty">${t("adminEmptySessions")}</div>`; return; }
    list.innerHTML = sessions.map(s => {
      const locked = s.bookingsActive > 0;
      return `
      <article class="booking-card">
        <div>
          <div class="booking-title">${escapeHtml(s.trainerName)} · ${escapeHtml(s.location)}</div>
          <div class="booking-meta">${escapeHtml(s.sessionId)} · ${dateTime(s.startTime)} – ${time(s.endTime)} · ${t("adminBookingsCount")}: ${s.bookingsActive}</div>
          <div class="booking-actions">
            <button class="button button-ghost" type="button" data-session-edit="${escapeHtml(s.sessionId)}" ${locked ? "disabled" : ""}>${t("adminEdit")}</button>
            <button class="button button-warn" type="button" data-session-delete="${escapeHtml(s.sessionId)}" ${s.bookingsTotal > 0 ? "disabled" : ""}>${t("adminDelete")}</button>
          </div>
        </div>
        <div class="status-stack">${locked ? `<span class="status Pending">${t("adminLocked")}</span>` : ""}</div>
      </article>`;
    }).join("");
    const byId = Object.fromEntries(sessions.map(s => [s.sessionId, s]));
    list.querySelectorAll("[data-session-edit]").forEach(b => b.addEventListener("click", () => openSessionForm(byId[b.dataset.sessionEdit])));
    list.querySelectorAll("[data-session-delete]").forEach(b => b.addEventListener("click", () => deleteSession(b.dataset.sessionDelete)));
  } catch (e) { list.innerHTML = `<div class="empty">${escapeHtml(e.message)}</div>`; }
}
async function openSessionForm(s) {
  const form = $("admin-session-form");
  if (!adminTrainers.length) { try { adminTrainers = (await api("/api/admin/trainers")).trainers; } catch (_) {} }
  adminSessionEditId = s ? s.sessionId : null;
  form.reset();
  form.trainerId.innerHTML = adminTrainers
    .filter(x => x.isActive || (s && x.trainerId === s.trainerId))
    .map(x => `<option value="${escapeHtml(x.trainerId)}">${escapeHtml(x.fullName)} (${escapeHtml(x.specialization)})</option>`).join("");
  if (s) { form.trainerId.value = s.trainerId; form.location.value = s.location; form.start.value = s.startLocal; form.end.value = s.endLocal; }
  form.classList.remove("hidden");
  form.location.focus();
}
async function saveSession(e) {
  e.preventDefault();
  const f = e.target;
  const body = JSON.stringify({ trainerId: f.trainerId.value, location: f.location.value, start: f.start.value, end: f.end.value });
  try {
    const r = adminSessionEditId
      ? await api(`/api/admin/sessions/${encodeURIComponent(adminSessionEditId)}`, { method: "PUT", body })
      : await api("/api/admin/sessions", { method: "POST", body });
    showNotice(r.message);
    f.classList.add("hidden"); adminSessionEditId = null;
    await loadAdminSessions();
  } catch (err) { showNotice(err.message, true); }
}
async function deleteSession(id) {
  if (!confirm(t("adminDeleteAsk"))) return;
  try { const r = await api(`/api/admin/sessions/${encodeURIComponent(id)}`, { method: "DELETE" }); showNotice(r.message); }
  catch (err) { showNotice(err.message, true); }
  await loadAdminSessions();
}
$("admin-trainer-add").addEventListener("click", () => openTrainerForm(null));
$("admin-trainer-cancel").addEventListener("click", () => $("admin-trainer-form").classList.add("hidden"));
$("admin-trainer-form").addEventListener("submit", saveTrainer);
$("refresh-admin-trainers").addEventListener("click", loadAdminTrainers);
$("admin-session-add").addEventListener("click", () => openSessionForm(null));
$("admin-session-cancel").addEventListener("click", () => $("admin-session-form").classList.add("hidden"));
$("admin-session-form").addEventListener("submit", saveSession);
$("refresh-admin-sessions").addEventListener("click", loadAdminSessions);
// ---------------------------------------------------------------------------------------------------------
function switchTab(tab) {
  activeTab = tab;
  $("available-panel").classList.toggle("hidden", tab !== "available");
  $("bookings-panel").classList.toggle("hidden", tab !== "bookings");
  $("claims-panel").classList.toggle("hidden", tab !== "claims");
  $("admin-trainers-panel").classList.toggle("hidden", tab !== "admin-trainers");
  $("admin-sessions-panel").classList.toggle("hidden", tab !== "admin-sessions");
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  renderReplaceBanner();
  if (tab === "available") loadSessions(); else if (tab === "claims") loadClaims();
  else if (tab === "admin-trainers" || tab === "admin-sessions") loadAdminActive();
  else loadBookings();
}
function showRecovery(view) {
  ["login-view","forgot-view","reset-view","twofa-view","register-view","app-view"].forEach(id => $(id).classList.add("hidden"));
  $(view).classList.remove("hidden");
  $("user-area").classList.add("hidden");
}
function renderTrialExpiry() {
  const element = $("trial-expiry");
  element.classList.toggle("hidden", !currentUser || !trialExpiry);
  element.textContent = trialExpiry ? `${t("trialExpiry")}: ${onlyDate(trialExpiry)}. ${t("trialRenew")}` : "";
}

async function loadTrialExpiry(user) {
  trialExpiry = null;
  renderTrialExpiry();
  if (user.role !== "Member") return;
  try {
    const result = await api("/api/membership/trial");
    if (currentUser !== user) return;
    trialExpiry = result.expiry;
    renderTrialExpiry();
  } catch {
    // The registration summary is independent of the booking screens.
  }
}

const registrationForm = $("register-form");
function setRegistrationSetup(key = "") {
  $("register-key").textContent = key;
  $("register-setup").classList.toggle("hidden", !key);
  registrationForm.elements.username.readOnly = !!key;
  registrationForm.elements.code.required = !!key;
  registrationForm.elements.code.value = "";
  const caption = $("register-submit");
  caption.dataset.i18n = key ? "registerConfirm" : "registerContinue";
  caption.textContent = t(caption.dataset.i18n);
}
$("register-link").addEventListener("click", () => {
  registrationForm.reset();
  setRegistrationSetup();
  setMsg($("register-message"), "");
  showRecovery("register-view");
  registrationForm.elements.fullName.focus();
});
$("register-back").addEventListener("click", () => {
  registrationForm.reset();
  setRegistrationSetup();
  showLogin();
});
registrationForm.addEventListener("submit", async event => {
  event.preventDefault();
  const button = registrationForm.querySelector('[type="submit"]');
  if (button.disabled) return;
  const back = $("register-back");
  const data = Object.fromEntries(new FormData(registrationForm));
  const confirming = registrationForm.elements.code.required;
  button.disabled = back.disabled = true;
  setMsg($("register-message"), "");
  try {
    const result = await api(confirming ? "/api/register/confirm" : "/api/register/start", {
      method: "POST", body: JSON.stringify(confirming ? data : { username: data.username })
    });
    if (confirming) {
      registrationForm.reset();
      setRegistrationSetup();
      showApp(result.user);
    } else {
      setRegistrationSetup(result.key);
      registrationForm.elements.code.focus();
    }
  } catch (err) {
    const keys = { REG_INPUT: "registerInput", REG_CODE: "registerInvalidCode",
      REG_EXPIRED: "registerExpired", REG_USERNAME: "registerUsername",
      REG_EMAIL_INVALID: "registerEmailInvalid", REG_EMAIL_TAKEN: "registerEmailTaken" };
    if (err.code === "REG_EXPIRED" || err.code === "REG_USERNAME") setRegistrationSetup();
    setMsg($("register-message"), keys[err.code] || "registerFailure", "", true);
  } finally {
    button.disabled = back.disabled = false;
  }
});
$("forgot-password-link").addEventListener("click", () => { showRecovery("forgot-view"); $("forgot-message").textContent = ""; });
$("forgot-back").addEventListener("click", () => showLogin());
$("forgot-form").addEventListener("submit", async e => {
  e.preventDefault(); const email = new FormData(e.currentTarget).get("email");
  const out = $("forgot-message"); out.textContent = "";
  try { const result = await api("/api/password/forgot", { method:"POST", body:JSON.stringify({ email }) }); setMsg(out, "resetLinkSent", result.message, false); }
  catch (err) { setMsg(out, errorCodeKeys[err.code] || "", err.message, true); }
});
const resetToken = () => new URLSearchParams(location.hash.slice(1)).get("reset-password");
function leaveResetLink() { history.replaceState(null, "", location.pathname + location.search); }
$("reset-form").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.currentTarget;                       // keep it: currentTarget is null after the first await
  const data = new FormData(form);
  const password = data.get("password"), confirmPassword = data.get("confirmPassword");
  const out = $("reset-message"); out.textContent = ""; out.classList.remove("error-text");
  const lock = () => [...form.querySelectorAll("input, button[type=submit]")].forEach(el => el.disabled = true);
  if (password !== confirmPassword) { setMsg(out, "passwordMismatch", "", true); return; }
  try {
    const result = await api("/api/password/reset", { method:"POST", body:JSON.stringify({ token: resetToken(), password, confirmPassword }) });
    out.textContent = result.message || "OK";
    form.reset(); leaveResetLink();                   // the link is spent: remove it from the address bar
    lock();
    $("reset-to-login").classList.remove("hidden");
  } catch (err) {
    setMsg(out, errorCodeKeys[err.code] || "", err.message, true);
    if (["RESET_INVALID", "RESET_EXPIRED", "RESET_USED"].includes(err.code)) {
      lock();
      $("reset-new-link").classList.remove("hidden");
    }
  }
});
$("reset-to-login").addEventListener("click", () => { leaveResetLink(); showLogin(); });
$("reset-new-link").addEventListener("click", () => { leaveResetLink(); showRecovery("forgot-view"); $("forgot-message").textContent = ""; });
// Opening the e-mail link: check it first, so an expired or already used link shows a clear message instead of an empty form.
async function openResetLink() {
  showRecovery("reset-view");
  const form = $("reset-form"), out = $("reset-message");
  form.reset(); out.classList.remove("error-text"); out.textContent = t("resetChecking");
  $("reset-to-login").classList.add("hidden"); $("reset-new-link").classList.add("hidden");
  [...form.querySelectorAll("input, button[type=submit]")].forEach(el => el.disabled = false);
  try {
    await api("/api/password/reset/check", { method:"POST", body:JSON.stringify({ token: resetToken() }) });
    out.textContent = "";
  } catch (err) {
    out.textContent = err.message; out.classList.add("error-text");
    [...form.querySelectorAll("input, button[type=submit]")].forEach(el => el.disabled = true);
    $("reset-new-link").classList.remove("hidden");
  }
}

$("login-form").addEventListener("submit", async e => {
  e.preventDefault();
  const loginForm = e.currentTarget;
  $("login-error").textContent = "";
  const form = new FormData(loginForm);
  try {
    const result = await api("/api/login", { method:"POST", body:JSON.stringify({ username:form.get("username"), password:form.get("password") }) });
    loginForm.reset();
    if (result.twoFactorRequired) showTwoFactor();
  } catch (err) { setMsg($("login-error"), errorCodeKeys[err.code] || "", err.message); }
});
$("twofa-form").addEventListener("submit", async e => {
  e.preventDefault();
  $("twofa-error").textContent = "";
  const codeForm = e.currentTarget;
  const code = new FormData(codeForm).get("code");
  try {
    const result = await api("/api/login/2fa", { method:"POST", body:JSON.stringify({ code }) });
    codeForm.reset();
    showApp(result.user);
  } catch (err) {
    const k = errorCodeKeys[err.code] || "";
    if (["2FA_EXPIRED", "2FA_LOCKED", "2FA_NOT_ENROLLED"].includes(err.code)) {
      showLogin();
      setMsg($("login-error"), k, err.message);
    } else {
      setMsg($("twofa-error"), k, err.message);
    }
  }
});
$("back-to-login").addEventListener("click", async () => {
  try {
    await api("/api/logout", { method: "POST", body: "{}" });
    $("twofa-form").reset();
    showLogin();
  } catch (err) {
    $("twofa-error").textContent = err.message;
  }
});
$("logout-btn").addEventListener("click", async () => { try { await api("/api/logout", { method:"POST", body:"{}" }); } finally { closeProfile(); showLogin(); } });
$("profile-open").addEventListener("click", openProfile); $("profile-close").addEventListener("click", closeProfile); $("profile-panel").addEventListener("click", e => { if(e.target === $("profile-panel")) closeProfile(); }); $("profile-logout").addEventListener("click", async () => { try { await api("/api/logout", {method:"POST",body:"{}"}); } finally { closeProfile(); showLogin(); } });
let trainerSearchTimer;
$("trainer-search").addEventListener("input", () => {
  clearTimeout(trainerSearchTimer);
  trainerSearchTimer = setTimeout(() => {
    if (currentUser && activeTab === "available") loadSessions();
  }, 200);
});
$("refresh-sessions").addEventListener("click", loadSessions);
$("only-available").addEventListener("change", loadSessions);
$("refresh-bookings").addEventListener("click", loadBookings);
$("refresh-claims").addEventListener("click", loadClaims);
$("replace-cancel").addEventListener("click", stopReplacement);
document.querySelectorAll(".tab").forEach(b => b.addEventListener("click", () => switchTab(b.dataset.tab)));
(async function init() {
  applyLanguage();
  if (new URLSearchParams(location.hash.slice(1)).has("reset-password")) {
    await openResetLink();
    return;
  }
  try { const { user, pending } = await api("/api/me"); if (user) showApp(user); else if (pending) showTwoFactor(); }
  catch (_) { showLogin(); }
})();
