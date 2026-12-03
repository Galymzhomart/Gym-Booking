# Новые подписи для перевода (для Ернура)

Все ключи уже есть в `public/app.js` в блоках `kk`, `ru`, `en`. Русский и английский готовы. **Казахский — черновик, его нужно проверить.**
Текст с `{id}` — место, куда подставляется номер брони (не удалять).

| Ключ | Русский | English | Қазақша (черновик) |
|---|---|---|---|
| `trainerNoShowBtn` | Тренер не пришёл | Trainer did not come | Жаттықтырушы келмеді |
| `trainerNoShowConfirm` | Сообщить, что тренер не пришёл на занятие? | Report that the trainer did not come to the session? | Жаттықтырушы жаттығуға келмегенін хабарлайсыз ба? |
| `claimStatusPending` | Обращение отправлено | Request sent | Өтініш жіберілді |
| `statusTrainerAbsent` | Неявка тренера | Trainer absent | Жаттықтырушы келмеді |
| `claimRejectedChip` | Обращение отклонено | Request rejected | Өтініш қабылданбады |
| `chooseReplacement` | Выбрать тренировку на замену | Choose a replacement session | Ауыстыру жаттығуын таңдау |
| `replacementMode` | Выбор замены для брони {id}. Выберите свободное занятие. | Choosing a replacement for booking {id}. Pick an available session. | Жазылу {id} үшін ауыстыру таңдалуда. Бос жаттығуды таңдаңыз. |
| `replacementCancelMode` | Отменить выбор замены | Cancel replacement choice | Таңдауды болдырмау |
| `bookReplacement` | Выбрать на замену → | Choose as replacement → | Ауыстыру ретінде таңдау → |
| `replacementDone` | Замена: бронь {id} | Replacement: booking {id} | Ауыстыру: жазылу {id} |
| `replacementConfirm` | Забронировать это занятие как замену? | Book this session as the replacement? | Бұл жаттығуды ауыстыру ретінде брондайсыз ба? |
| `claimsTab` | Обращения | Requests | Өтініштер |
| `claimsHeading` | Обращения о неявке тренера | Trainer-absence requests | Жаттықтырушының келмегені туралы өтініштер |
| `claimsHint` | Подтвердите неявку, и клиент получит одну замену. | Confirm the absence and the client gets one replacement. | Келмегенін растаңыз — клиентке бір ауыстыру беріледі. |
| `claimConfirmBtn` | Подтвердить неявку | Confirm absence | Келмегенін растау |
| `claimRejectBtn` | Отклонить | Reject | Қабылдамау |
| `claimsEmpty` | Обращений пока нет. | There are no requests yet. | Өтініштер әзірге жоқ. |
| `loadingClaims` | Загружаем обращения… | Loading requests… | Өтініштер жүктелуде… |
| `claimAwaiting` | Ожидает решения | Awaiting decision | Шешім күтуде |
| `claimStatusConfirmed` | Неявка подтверждена | Absence confirmed | Келмегені расталды |
| `claimStatusRejected` | Отклонено | Rejected | Қабылданбады |
| `claimReplacementWaiting` | Замена не выбрана | No replacement chosen yet | Ауыстыру таңдалмаған |
| `claimConfirmAsk` | Подтвердить неявку тренера? | Confirm the trainer's absence? | Жаттықтырушының келмегенін растайсыз ба? |
| `claimRejectAsk` | Отклонить обращение? | Reject this request? | Өтінішті қабылдамайсыз ба? |
| `claimClient` | Клиент | Client | Клиент |
| `claimSubmitted` | Подано | Sent | Жіберілді |
| `claimPendingNote` | Пока обращение не рассмотрено, посещаемость отметить нельзя. | Attendance cannot be marked until the request is reviewed. | Өтінішті қарағанға дейін қатысуды белгілеуге болмайды. |
| `goToLogin` | Перейти ко входу | Go to sign in | Кіру бетіне өту |
| `requestNewLink` | Запросить новую ссылку | Request a new link | Жаңа сілтеме сұрау |
| `resetChecking` | Проверяем ссылку… | Checking the link… | Сілтеме тексерілуде… |

Тексты ответов сервера (kk/ru/en) лежат в `claim_messages.js`, текст письма — в `mailer.js` (объект `texts`).
Названия состояний в базе не переводятся: `Trainer-absent`, `Pending`, `Confirmed`, `Rejected` — переводятся только подписи на экране.
