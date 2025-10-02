import { useEffect, useState, useRef } from 'react'
import { api } from '../api.js'
import { useAuth } from '../auth.jsx'

const values = [
  { key: 'labor', label: 'Трудолюбие и профессионализм' },
  { key: 'independence', label: 'Независимость и патриотизм' },
  { key: 'unity', label: 'Единство и солидарность' },
  { key: 'justice', label: 'Справедливость и ответственность' },
  { key: 'law', label: 'Закон и порядок' },
  { key: 'creation', label: 'Созидание и новаторство' },
]

const laborQuestions = [
  {
    q: 'Что означает ценность «трудолюбие» в программе «Адал азамат»?',
    options: [
      'Умение хорошо отдыхать',
      'Уважение к труду и готовность прилагать усилия',
      'Желание командовать другими',
      'Умение избегать трудностей',
    ],
    correct: 1,
  },
  {
    q: 'Как проявляется профессионализм?',
    options: [
      'Только в высоком заработке',
      'В знании дела, честности и ответственности',
      'В умении критиковать коллег',
      'В стремлении избегать сложных задач',
    ],
    correct: 1,
  },
  {
    q: 'Какой проект продвигает ценность трудолюбия и интерес к профессиям?',
    options: [
      '«Қамқор»',
      '«Шабыт»',
      '«Еңбегі адал – жас өрен»',
      '«Smart Bala»',
    ],
    correct: 2,
  },
  {
    q: 'На ярмарке «Күзгі асар» ученики…',
    options: [
      'Поют гимн страны',
      'Презентуют поделки из природных материалов',
      'Участвуют в спортивных соревнованиях',
      'Играют в интеллектуальные игры',
    ],
    correct: 1,
  },
  {
    q: 'Какой навык относится к профессионализму?',
    options: [
      'Умение лениться',
      'Умение постоянно учиться и совершенствоваться',
      'Умение спорить без аргументов',
      'Умение избегать ответственности',
    ],
    correct: 1,
  },
  {
    q: 'Что формирует уважение к труду у школьников?',
    options: [
      'Участие в трудовой деятельности и помощь семье',
      'Игры без правил',
      'Бездействие и ожидание помощи',
      'Критика без дела',
    ],
    correct: 0,
  },
  {
    q: 'Что показывает готовность к профессионализму?',
    options: [
      'Отказ от новых знаний',
      'Умение брать ответственность за результаты',
      'Желание переложить работу на других',
      'Стремление работать только ради оценки',
    ],
    correct: 1,
  },
  {
    q: 'Какое из высказываний соответствует ценности трудолюбия?',
    options: [
      '«Работа мешает отдыху»',
      '«Честный труд — залог успеха»',
      '«Лучше ничего не делать, чем ошибиться»',
      '«Пусть за меня сделают другие»',
    ],
    correct: 1,
  },
  {
    q: 'Почему важно бережно относиться к результатам чужого труда?',
    options: [
      'Это экономит деньги',
      'Это проявление уважения и справедливости',
      'Это избавляет от собственной работы',
      'Это делает труд легким',
    ],
    correct: 1,
  },
  {
    q: 'В конкурсе «Марафон профессий» школьники…',
    options: [
      'Соревнуются в знании сказок',
      'Демонстрируют навыки в разных профессиях',
      'Поют военные песни',
      'Смотрят фильмы',
    ],
    correct: 1,
  },
  {
    q: 'Что является основой профессионального роста?',
    options: [
      'Постоянное обучение и саморазвитие',
      'Отказ от новых знаний',
      'Умение отдыхать дольше других',
      'Игнорирование трудностей',
    ],
    correct: 0,
  },
  {
    q: 'Как трудолюбие влияет на личность?',
    options: [
      'Делает человека зависимым от других',
      'Формирует настойчивость и ответственность',
      'Лишает свободного времени',
      'Приводит только к усталости',
    ],
    correct: 1,
  },
  {
    q: 'Какая черта НЕ относится к профессионализму?',
    options: [
      'Этическое поведение',
      'Честность и прозрачность',
      'Безответственность',
      'Умение работать в команде',
    ],
    correct: 2,
  },
  {
    q: 'В чем проявляется ценность трудолюбия в семье?',
    options: [
      'В умении помогать родным по дому',
      'В умении руководить взрослыми',
      'В отказе от домашних обязанностей',
      'В критике родителей',
    ],
    correct: 0,
  },
  {
    q: 'Почему трудолюбие и профессионализм важны для общества?',
    options: [
      'Они помогают развивать экономику и культуру',
      'Они позволяют избегать труда',
      'Они нужны только для личной выгоды',
      'Они мешают новаторству',
    ],
    correct: 0,
  },
]

const independenceQuestions = [
  {
    q: 'Что означает независимость для государства?',
    options: [
      'Возможность опираться только на союзников',
      'Право самостоятельно принимать решения без внешнего давления',
      'Умение критиковать другие страны',
      'Отказ от развития',
    ],
    correct: 1,
  },
  {
    q: 'Что является проявлением патриотизма?',
    options: [
      'Безразличие к судьбе страны',
      'Забота о развитии Родины и уважение к её символам',
      'Стремление жить только за границей',
      'Критика своей страны без предложений',
    ],
    correct: 1,
  },
  {
    q: 'Какая из ценностей связана с готовностью защищать суверенитет Казахстана?',
    options: [
      'Единство',
      'Закон и порядок',
      'Независимость и патриотизм',
      'Созидание',
    ],
    correct: 2,
  },
  {
    q: 'Какое действие выражает патриотизм школьника?',
    options: [
      'Игнорирование государственных праздников',
      'Участие в мероприятиях, посвящённых истории страны',
      'Отказ изучать государственный язык',
      'Отрицание культурных традиций',
    ],
    correct: 1,
  },
  {
    q: 'Почему знание государственного языка важно для патриотизма?',
    options: [
      'Оно помогает критиковать правительство',
      'Оно усиливает личные интересы',
      'Оно укрепляет национальную идентичность',
      'Оно нужно только для экзамена',
    ],
    correct: 2,
  },
  {
    q: 'Какая из перечисленных черт характеризует независимого гражданина?',
    options: [
      'Умение копировать чужие решения',
      'Ответственность за судьбу своей страны',
      'Стремление избегать трудностей',
      'Полное безразличие к обществу',
    ],
    correct: 1,
  },
  {
    q: 'Какой праздник символизирует независимость Казахстана?',
    options: [
      'День Победы',
      'День Конституции',
      'День Независимости',
      'День единства народа',
    ],
    correct: 2,
  },
  {
    q: 'Что значит быть патриотом?',
    options: [
      'Критиковать чужие ошибки',
      'Любить Родину, уважать её культуру и трудиться на её благо',
      'Ставить личные интересы выше общественных',
      'Жить без гражданских обязанностей',
    ],
    correct: 1,
  },
  {
    q: 'Какая черта НЕ относится к патриотизму?',
    options: [
      'Гордость за достижения страны',
      'Участие в защите Родины',
      'Уважение к символам',
      'Безразличие к судьбе государства',
    ],
    correct: 3,
  },
  {
    q: 'В чём проявляется уважение к государственным символам?',
    options: [
      'Игнорирование гимна',
      'Правильное использование флага и герба',
      'Отказ вставать при звучании гимна',
      'Шутки над символикой',
    ],
    correct: 1,
  },
  {
    q: 'Какое высказывание отражает идею патриотизма?',
    options: [
      'Чужое всегда лучше',
      'Моя страна – моя гордость',
      'Мне всё равно, где жить',
      'Главное – личная выгода',
    ],
    correct: 1,
  },
  {
    q: 'Что помогает школьникам воспитывать патриотизм?',
    options: [
      'Изучение истории и культуры Казахстана',
      'Игнорирование уроков',
      'Копирование чужих традиций',
      'Изоляция от общества',
    ],
    correct: 0,
  },
  {
    q: 'Как независимость влияет на развитие государства?',
    options: [
      'Позволяет сохранять суверенитет и развивать экономику',
      'Препятствует прогрессу',
      'Уменьшает ответственность граждан',
      'Уничтожает культуру',
    ],
    correct: 0,
  },
  {
    q: 'Как патриотизм проявляется в повседневной жизни школьника?',
    options: [
      'В равнодушии к Родине',
      'В уважении к учителям и помощи в школе',
      'В отказе от обучения',
      'В нежелании участвовать в жизни коллектива',
    ],
    correct: 1,
  },
  {
    q: 'Почему молодёжи важно быть патриотами?',
    options: [
      'Чтобы избежать гражданских обязанностей',
      'Чтобы жить только ради материальных ценностей',
      'Чтобы укреплять страну и её будущее',
      'Чтобы уехать за границу',
    ],
    correct: 2,
  },
]

const unityQuestions = [
  {
    q: 'Что означает ценность «единство» в обществе?',
    options: [
      'Одинаковость всех людей',
      'Совместное стремление к общим целям',
      'Подчинение одного другим',
      'Игнорирование различий',
    ],
    correct: 1,
  },
  {
    q: 'Какая черта характеризует солидарного человека?',
    options: [
      'Индивидуализм',
      'Готовность помогать другим',
      'Отказ от общения',
      'Желание выделяться любой ценой',
    ],
    correct: 1,
  },
  {
    q: 'Как проявляется единство в школьном коллективе?',
    options: [
      'В изоляции отдельных учеников',
      'В совместной деятельности и поддержке',
      'В отказе от сотрудничества',
      'В конкуренции без правил',
    ],
    correct: 1,
  },
  {
    q: 'Что помогает поддерживать позитивный климат в коллективе?',
    options: [
      'Конфликты и недоверие',
      'Доверительные отношения и уважение',
      'Игнорирование чужого мнения',
      'Доминирование одного человека',
    ],
    correct: 1,
  },
  {
    q: 'Какая способность способствует укреплению солидарности?',
    options: [
      'Умение слушать и понимать других',
      'Умение прерывать собеседника',
      'Отказ учитывать чужие эмоции',
      'Безразличие',
    ],
    correct: 0,
  },
  {
    q: 'Что такое медиация?',
    options: [
      'Вид соревнования',
      'Способ разрешения конфликтов мирным путём',
      'Отказ от общения',
      'Обвинение одной стороны',
    ],
    correct: 1,
  },
  {
    q: 'Какую роль играет уважение культурных различий?',
    options: [
      'Разделяет людей',
      'Укрепляет мир и согласие',
      'Вызывает конфликты',
      'Не имеет значения',
    ],
    correct: 1,
  },
  {
    q: 'Что означает «нести ответственность за коллектив»?',
    options: [
      'Работать только на себя',
      'Поддерживать общее дело и помогать другим',
      'Уклоняться от заданий',
      'Обвинять одноклассников',
    ],
    correct: 1,
  },
  {
    q: 'Какая фраза отражает идею солидарности?',
    options: [
      'Каждый сам за себя',
      'Один за всех и все за одного',
      'Моя правда важнее',
      'Не хочу участвовать',
    ],
    correct: 1,
  },
  {
    q: 'Какое качество необходимо для единства в обществе?',
    options: [
      'Эгоизм',
      'Взаимопомощь',
      'Безответственность',
      'Лень',
    ],
    correct: 1,
  },
  {
    q: 'Какое действие способствует солидарности?',
    options: [
      'Разделение класса на группы врагов',
      'Поддержка друга в трудной ситуации',
      'Игнорирование чужих проблем',
      'Насмешки',
    ],
    correct: 1,
  },
  {
    q: 'В чём проявляется забота об обществе?',
    options: [
      'В безразличии к проблемам',
      'В действиях на благо общего блага',
      'В критике без участия',
      'В равнодушии',
    ],
    correct: 1,
  },
  {
    q: 'Какое умение помогает решать конфликты мирным путём?',
    options: [
      'Упрямство',
      'Навыки переговоров',
      'Молчание',
      'Агрессия',
    ],
    correct: 1,
  },
  {
    q: 'Что развивает чувство единства у школьников?',
    options: [
      'Совместные проекты и мероприятия',
      'Индивидуальные игры без общения',
      'Разобщение',
      'Постоянные ссоры',
    ],
    correct: 0,
  },
  {
    q: 'Почему важна солидарность в обществе?',
    options: [
      'Она мешает развитию',
      'Она обеспечивает стабильность и согласие',
      'Она не имеет значения',
      'Она полезна только в спорте',
    ],
    correct: 1,
  },
]

const justiceQuestions = [
  {
    q: 'Что означает справедливость?',
    options: [
      'Равенство прав и обязанностей',
      'Привилегии для избранных',
      'Игнорирование чужих интересов',
      'Отказ от правил',
    ],
    correct: 0,
  },
  {
    q: 'Как проявляется ответственность?',
    options: [
      'В откладывании дел',
      'В выполнении обязательств качественно и в срок',
      'В уклонении от работы',
      'В обвинении других',
    ],
    correct: 1,
  },
  {
    q: 'Что должен сделать человек, если допустил ошибку?',
    options: [
      'Скрыть её',
      'Признать и исправить',
      'Обвинить коллег',
      'Игнорировать',
    ],
    correct: 1,
  },
  {
    q: 'Какая черта относится к справедливому человеку?',
    options: [
      'Беспристрастность',
      'Предвзятость',
      'Эгоизм',
      'Лень',
    ],
    correct: 0,
  },
  {
    q: 'Что помогает школьникам развивать чувство ответственности?',
    options: [
      'Выполнение поручений и доведение дел до конца',
      'Отказ от заданий',
      'Перекладывание работы',
      'Ложь',
    ],
    correct: 0,
  },
  {
    q: 'Какое качество важно для справедливого лидера?',
    options: [
      'Отсутствие мнения',
      'Умение учитывать интересы всех',
      'Желание выделить «своих»',
      'Несправедливость',
    ],
    correct: 1,
  },
  {
    q: 'Что значит «нести ответственность за результаты работы»?',
    options: [
      'Перекладывать ошибки',
      'Принимать последствия своих действий',
      'Игнорировать итоги',
      'Уходить от обязанностей',
    ],
    correct: 1,
  },
  {
    q: 'Какая норма поддерживает справедливость в обществе?',
    options: [
      'Соблюдение законов',
      'Игнорирование правил',
      'Беззаконие',
      'Произвол',
    ],
    correct: 0,
  },
  {
    q: 'Какое высказывание отражает ответственность?',
    options: [
      'Это не моя проблема',
      'Я выполню задание в срок',
      'Кто-то другой сделает',
      'Мне всё равно',
    ],
    correct: 1,
  },
  {
    q: 'Что помогает поддерживать порядок в классе?',
    options: [
      'Соблюдение правил',
      'Игнорирование норм',
      'Конфликты',
      'Леность',
    ],
    correct: 0,
  },
  {
    q: 'Какое качество формирует справедливость?',
    options: [
      'Уважение к другим',
      'Эгоизм',
      'Несправедливость',
      'Равнодушие',
    ],
    correct: 0,
  },
  {
    q: 'В чём проявляется ответственность школьника?',
    options: [
      'В невыполнении заданий',
      'В честном отношении к учёбе и коллективу',
      'В игнорировании обязанностей',
      'В списывании',
    ],
    correct: 1,
  },
  {
    q: 'Почему справедливость важна в обществе?',
    options: [
      'Она укрепляет доверие и порядок',
      'Она создаёт хаос',
      'Она мешает развитию',
      'Она не имеет значения',
    ],
    correct: 0,
  },
  {
    q: 'Какое качество помогает быть ответственным?',
    options: [
      'Настойчивость и усердие',
      'Лень',
      'Безразличие',
      'Самоустранение',
    ],
    correct: 0,
  },
  {
    q: 'Какая сфера требует справедливости и ответственности?',
    options: [
      'Только спорт',
      'Только семья',
      'Все сферы жизни: учеба, работа, общество',
      'Только досуг',
    ],
    correct: 2,
  },
]

const lawQuestions = [
  {
    q: 'Что означает ценность «закон и порядок»?',
    options: [
      'Свобода от любых правил',
      'Соблюдение норм права и поддержание общественной безопасности',
      'Следование только личным интересам',
      'Отказ от обязанностей',
    ],
    correct: 1,
  },
  {
    q: 'Какая черта характеризует законопослушного гражданина?',
    options: [
      'Игнорирование законов',
      'Соблюдение правил и обязанностей',
      'Лень и равнодушие',
      'Умение нарушать нормы',
    ],
    correct: 1,
  },
  {
    q: 'Что помогает поддерживать порядок в школе?',
    options: [
      'Игнорирование дисциплины',
      'Соблюдение правил поведения',
      'Конфликты',
      'Отказ от обязанностей',
    ],
    correct: 1,
  },
  {
    q: 'Что должен знать выпускник основной школы по ценности «закон и порядок»?',
    options: [
      'Только правила игр',
      'Гражданско-правовые знания и моральные нормы',
      'Исключительно иностранные законы',
      'Только обязанности других',
    ],
    correct: 1,
  },
  {
    q: 'Какое действие является примером соблюдения порядка?',
    options: [
      'Мусорить в классе',
      'Поддерживать чистоту и порядок',
      'Игнорировать уборку',
      'Ломать имущество',
    ],
    correct: 1,
  },
  {
    q: 'Зачем важно знание прав человека?',
    options: [
      'Чтобы нарушать правила',
      'Чтобы защищать себя и других',
      'Чтобы оправдывать бездействие',
      'Чтобы спорить без причин',
    ],
    correct: 1,
  },
  {
    q: 'Что помогает обществу быть безопасным?',
    options: [
      'Соблюдение законов',
      'Хаос',
      'Игнорирование правил',
      'Вандализм',
    ],
    correct: 0,
  },
  {
    q: 'Что значит «правовая грамотность»?',
    options: [
      'Умение читать художественные книги',
      'Знание и применение законов в жизни',
      'Отказ от изучения норм права',
      'Незнание правил',
    ],
    correct: 1,
  },
  {
    q: 'Как проявляется ответственность школьника за порядок?',
    options: [
      'В бездействии',
      'В дисциплинированном поведении',
      'В нарушении правил',
      'В равнодушии',
    ],
    correct: 1,
  },
  {
    q: 'Что формирует уважение к закону?',
    options: [
      'Пример родителей и учителей',
      'Отказ от воспитания',
      'Игнорирование правил',
      'Безнаказанность',
    ],
    correct: 0,
  },
  {
    q: 'В чём проявляется порядок в обществе?',
    options: [
      'В согласованности действий граждан',
      'В хаосе',
      'В нарушениях',
      'В безразличии',
    ],
    correct: 0,
  },
  {
    q: 'Что должен делать гражданин при нарушении закона?',
    options: [
      'Уклоняться от ответственности',
      'Следовать установленным процедурам',
      'Игнорировать ситуацию',
      'Оправдывать проступки',
    ],
    correct: 1,
  },
  {
    q: 'Какая способность важна в экстремальных ситуациях?',
    options: [
      'Организованность и спокойствие',
      'Паника',
      'Агрессия',
      'Безразличие',
    ],
    correct: 0,
  },
  {
    q: 'Что помогает школьникам понять значение законов?',
    options: [
      'Уроки правовой грамотности',
      'Игнорирование учёбы',
      'Нарушение дисциплины',
      'Отказ от правил',
    ],
    correct: 0,
  },
  {
    q: 'Почему важно соблюдать порядок в обществе?',
    options: [
      'Для укрепления безопасности и справедливости',
      'Чтобы ограничить развитие',
      'Чтобы уменьшить ответственность',
      'Чтобы нарушать свободы',
    ],
    correct: 0,
  },
]

const creationQuestions = [
  {
    q: 'Что означает ценность «созидание»?',
    options: [
      'Разрушение старого',
      'Создание и улучшение общества',
      'Игнорирование идей',
      'Конфликты',
    ],
    correct: 1,
  },
  {
    q: 'Какая черта относится к новаторству?',
    options: [
      'Следование только привычным способам',
      'Генерация новых идей',
      'Отказ от экспериментов',
      'Лень',
    ],
    correct: 1,
  },
  {
    q: 'Что формирует креативное мышление?',
    options: [
      'Умение видеть новые связи и решения',
      'Механическое повторение',
      'Копирование чужого',
      'Отказ от анализа',
    ],
    correct: 0,
  },
  {
    q: 'Как выпускник должен проявлять новаторство?',
    options: [
      'В умении генерировать идеи и проекты',
      'В отказе от знаний',
      'В копировании',
      'В критике',
    ],
    correct: 0,
  },
  {
    q: 'Какая способность необходима для созидательной личности?',
    options: [
      'Умение разрушать',
      'Умение строить и преобразовывать',
      'Умение спорить',
      'Умение бездействовать',
    ],
    correct: 1,
  },
  {
    q: 'Что помогает развивать инновационное мышление?',
    options: [
      'Научные исследования и эксперименты',
      'Отказ от наблюдений',
      'Игнорирование науки',
      'Лень',
    ],
    correct: 0,
  },
  {
    q: 'Какая роль технологий в новаторстве?',
    options: [
      'Они мешают развитию',
      'Они помогают решать новые задачи',
      'Они заменяют труд',
      'Они только усложняют',
    ],
    correct: 1,
  },
  {
    q: 'В чём проявляется созидание школьника?',
    options: [
      'В бережном отношении к школе и труду',
      'В ломании имущества',
      'В игнорировании обязанностей',
      'В безразличии',
    ],
    correct: 0,
  },
  {
    q: 'Какое качество помогает адаптироваться к изменениям?',
    options: [
      'Гибкость',
      'Упрямство',
      'Равнодушие',
      'Лень',
    ],
    correct: 0,
  },
  {
    q: 'Что означает «лидерство в инновациях»?',
    options: [
      'Ведение других к новым идеям и прогрессу',
      'Игнорирование идей',
      'Подчинение чужим взглядам',
      'Отказ от действий',
    ],
    correct: 0,
  },
  {
    q: 'Что помогает школьникам быть созидательными?',
    options: [
      'Участие в проектах и творческой деятельности',
      'Отказ от участия',
      'Конфликты',
      'Копирование',
    ],
    correct: 0,
  },
  {
    q: 'Какая способность отражает научный подход?',
    options: [
      'Умение проводить измерения и эксперименты',
      'Отказ от науки',
      'Лень',
      'Копирование',
    ],
    correct: 0,
  },
  {
    q: 'Почему важно развивать новаторство?',
    options: [
      'Чтобы страна была конкурентоспособной',
      'Чтобы остановить развитие',
      'Чтобы сохранять старые методы',
      'Чтобы ограничить знания',
    ],
    correct: 0,
  },
  {
    q: 'В чём проявляется созидательная деятельность общества?',
    options: [
      'В развитии культуры, науки и технологий',
      'В разрушении ценностей',
      'В отказе от прогресса',
      'В хаосе',
    ],
    correct: 0,
  },
  {
    q: 'Какое качество связано с инновациями?',
    options: [
      'Критическое мышление',
      'Безразличие',
      'Лень',
      'Отказ от знаний',
    ],
    correct: 0,
  },
]

export default function Tests() {
  const [activeTab, setActiveTab] = useState(values[0].key)
  const [testStarted, setTestStarted] = useState(false)
  const [answers, setAnswers] = useState([])
  const [showResult, setShowResult] = useState(false)
  const [saving, setSaving] = useState(false)
  const [attempts, setAttempts] = useState([])
  const attemptsCacheRef = useRef({}) // { valueKey: [attempts] }
  const [reviewAttempt, setReviewAttempt] = useState(null)
  const [unansweredIndex, setUnansweredIndex] = useState(null)
  const questionRefs = useRef([])
  const { user } = useAuth()

  // Выбор вопросов по вкладке
  const questions =
    activeTab === 'labor'
      ? laborQuestions
      : activeTab === 'independence'
      ? independenceQuestions
      : activeTab === 'unity'
      ? unityQuestions
      : activeTab === 'justice'
      ? justiceQuestions
      : activeTab === 'law'
      ? lawQuestions
      : activeTab === 'creation'
      ? creationQuestions
      : []

  const handleOption = (qIdx, oIdx) => {
    const updated = [...answers]
    updated[qIdx] = oIdx
    setAnswers(updated)
  }

  const handleFinish = async () => {
    // Проверяем все ответы
    const firstUnanswered = answers.findIndex(a => a == null)
    if (firstUnanswered !== -1) {
      setUnansweredIndex(firstUnanswered)
      // Прокрутка к вопросу
      try { questionRefs.current[firstUnanswered]?.scrollIntoView({ behavior: 'smooth', block: 'center' }) } catch {}
      return
    }
    setUnansweredIndex(null)
    setShowResult(true)
    // Сразу выходим из режима прохождения, чтобы список попыток был виден
    setTestStarted(false)
    if (!user) return
    try {
      setSaving(true)
      const resp = await api.saveTestAttempt(activeTab, answers)
      if (resp.attempts) {
        setAttempts(resp.attempts)
        attemptsCacheRef.current[activeTab] = resp.attempts
      } else {
        const data = await api.getTestAttempts(activeTab)
        setAttempts(data.attempts || [])
        attemptsCacheRef.current[activeTab] = data.attempts || []
      }
    } catch (e) {
      console.error(e)
      alert(e.data?.error || 'Не удалось сохранить попытку')
    } finally {
      setSaving(false)
    }
  }

  const handleRestart = () => {
    setTestStarted(false)
    setAnswers(Array(questions.length).fill(null))
    setShowResult(false)
    setReviewAttempt(null)
  }

  // initial load for all attempts once
  useEffect(() => {
    let ignore = false
    async function bootstrap() {
      if (!user) { attemptsCacheRef.current = {}; setAttempts([]); return }
      try {
        const data = await api.getAllTestAttempts()
        if (ignore) return
        // data.attempts = { valueKey: [ ... ] }
        attemptsCacheRef.current = data.attempts || {}
        setAttempts(attemptsCacheRef.current[activeTab] || [])
      } catch (e) {
        if (!ignore) {
          attemptsCacheRef.current = {}
          setAttempts([])
        }
      }
    }
    bootstrap()
    return () => { ignore = true }
  }, [user])

  // when activeTab changes, just read from cache; lazy fetch if not present
  useEffect(() => {
    if (!user) return
    const cached = attemptsCacheRef.current[activeTab]
    if (cached) {
      setAttempts(cached)
      setReviewAttempt(null)
      return
    }
    let ignore = false
    ;(async () => {
      try {
        const data = await api.getTestAttempts(activeTab)
        if (ignore) return
        attemptsCacheRef.current[activeTab] = data.attempts || []
        setAttempts(data.attempts || [])
        setReviewAttempt(null)
      } catch (e) {
        if (!ignore) setAttempts([])
      }
    })()
    return () => { ignore = true }
  }, [activeTab, user])

  const correctCount = answers.filter(
    (ans, idx) => ans === questions[idx]?.correct
  ).length
  const percent = questions.length
    ? Math.round((correctCount / questions.length) * 100)
    : 0

  return (
    <section>
      <h2 className="text-2xl font-semibold mb-6">Тесты по ценностям</h2>
      {/* Навигация по вкладкам: переносится, залипает наверху при прокрутке */}
      <div className="sticky top-0 z-10 bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/70">
        <nav
          aria-label="Ценности"
          role="tablist"
          className="border-b mb-4 pt-2 pb-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {values.map((v) => (
              <button
                key={v.key}
                role="tab"
                aria-selected={activeTab === v.key}
                className={`w-full justify-center text-center leading-snug px-4 py-3 rounded-lg ring-1 transition-colors ${
                  activeTab === v.key
                    ? 'ring-green-500 text-green-700 bg-green-50'
                    : 'ring-transparent text-slate-700 hover:text-green-700 hover:bg-green-50'
                }`}
                onClick={() => {
              setActiveTab(v.key)
              setTestStarted(false)
              setAnswers(Array(
                v.key === 'labor'
                  ? laborQuestions.length
                  : v.key === 'independence'
                  ? independenceQuestions.length
                  : v.key === 'unity'
                  ? unityQuestions.length
                  : v.key === 'justice'
                  ? justiceQuestions.length
                  : v.key === 'law'
                  ? lawQuestions.length
                  : v.key === 'creation'
                  ? creationQuestions.length
                  : 0
              ).fill(null))
              setShowResult(false)
              try {
                window.scrollTo({ top: 0, behavior: 'smooth' })
              } catch {}
                }}
              >
                {v.label}
              </button>
            ))}
          </div>
        </nav>
      </div>
      <div className="p-4 bg-white rounded shadow">
        {questions.length > 0 && !testStarted && (
          <>
            {!showResult && (
              <button
                className="bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700"
                onClick={() => { setReviewAttempt(null); setTestStarted(true); setShowResult(false); setAnswers(Array(questions.length).fill(null)) }}
              >
                Пройти тест
              </button>
            )}
            {user && attempts.length > 0 && (
              <div className="mt-6">
                <h3 className="font-semibold mb-2">Ваши попытки</h3>
                <ul className="space-y-2 max-h-60 overflow-auto pr-1">
                  {[...attempts].slice().reverse().map(a => (
                    <li key={a.id} className="border rounded p-2 text-sm flex items-center justify-between">
                      <div>
                        <div>#{a.id} • {new Date(a.ts).toLocaleString()}</div>
                        <div className="text-slate-600">{a.result.percent}% ({a.result.correctCount}/{a.result.total})</div>
                      </div>
                      <button onClick={async () => { 
                        try {
                          const full = await api.getTestAttempt(activeTab, a.id)
                          setReviewAttempt(full.attempt || a)
                          setTestStarted(false); setShowResult(false)
                        } catch {
                          setReviewAttempt(a)
                        }
                      }} className="text-green-700 hover:underline ml-2">Разбор</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
        {questions.length > 0 && testStarted && !showResult && (
          <form
            onSubmit={e => {
              e.preventDefault()
              handleFinish()
            }}
          >
            {questions.map((q, idx) => (
              <div
                key={idx}
                ref={el => (questionRefs.current[idx] = el)}
                className={`mb-6 rounded p-2 -m-2 ${unansweredIndex === idx ? 'ring-2 ring-red-400 bg-red-50' : ''}`}
              >
                <div className="font-medium mb-2">{idx + 1}. {q.q}</div>
                <div className="grid gap-2">
                  {q.options.map((opt, oIdx) => {
                    const selected = answers[idx] === oIdx
                    return (
                      <button
                        type="button"
                        key={oIdx}
                        onClick={() => handleOption(idx, oIdx)}
                        className={`text-left px-3 py-2 rounded border transition-colors text-sm ${selected ? 'bg-yellow-200 border-yellow-400 shadow-inner' : 'bg-slate-50 hover:bg-yellow-50 border-slate-200'}`}
                      >
                        <span className="font-mono mr-2">{String.fromCharCode(97 + oIdx)})</span>{opt}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
            {unansweredIndex != null && (
              <div className="text-sm text-red-600 mb-3">
                Ответьте на все вопросы (не отвечен № {unansweredIndex + 1}).
              </div>
            )}
            <button
              type="submit"
              aria-disabled={answers.some(a => a == null) ? 'false' : 'false'}
              className={`px-6 py-2 rounded text-white font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-1 ${
                answers.some(a => a == null)
                  ? 'bg-yellow-400 hover:bg-yellow-500 focus:ring-yellow-600'
                  : 'bg-green-600 hover:bg-green-700 focus:ring-green-600'
              }`}
              title={answers.some(a => a == null) ? 'Ответьте на все вопросы чтобы завершить' : 'Завершить тест'}
            >
              {answers.some(a => a == null) ? 'Заполните все и завершите' : 'Завершить тест'}
            </button>
          </form>
        )}
        {questions.length > 0 && showResult && !reviewAttempt && (
          <div>
            <div className="text-xl font-semibold mb-4">
              Ваш результат: {percent}%
            </div>
            <div className="mb-4">
              Правильных ответов: {correctCount} из {questions.length}
            </div>
            <div className="mb-6 space-y-3">
              {questions.map((q, idx) => {
                const userAns = answers[idx]
                const correctIdx = q.correct
                const isCorrect = userAns === correctIdx
                return (
                  <div key={idx} className={`p-3 rounded border ${isCorrect ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                    <div className="font-medium mb-1">{idx + 1}. {q.q}</div>
                    <div className="text-sm mb-1">Ваш ответ: {userAns != null ? q.options[userAns] : '—'}</div>
                    {!isCorrect && (
                      <div className="text-sm">Правильный ответ: {q.options[correctIdx]}</div>
                    )}
                  </div>
                )
              })}
            </div>
            <button
              className="bg-gray-300 text-black px-4 py-2 rounded hover:bg-gray-400"
              onClick={handleRestart}
            >
              Пройти ещё раз
            </button>
            {saving && <div className="text-xs text-slate-500 mt-2">Сохранение...</div>}
          </div>
        )}
        {reviewAttempt && (
          <div>
            <div className="text-xl font-semibold mb-4">Разбор попытки #{reviewAttempt.id}</div>
            <div className="mb-2 text-slate-600">Результат: {reviewAttempt.result.percent}% ({reviewAttempt.result.correctCount}/{reviewAttempt.result.total})</div>
            <div className="space-y-3 mb-6">
              {reviewAttempt.result.perQuestion.map(r => {
                const q = questions[r.idx]
                return (
                  <div key={r.idx} className={`p-3 rounded border ${r.isCorrect ? 'border-green-300 bg-green-50' : 'border-red-300 bg-red-50'}`}>
                    <div className="font-medium mb-1">{r.idx + 1}. {q?.q}</div>
                    <div className="text-sm mb-1">Ответ пользователя: {r.answer != null ? q?.options[r.answer] : '—'}</div>
                    {!r.isCorrect && <div className="text-sm">Правильный: {q?.options[r.correct]}</div>}
                  </div>
                )
              })}
            </div>
            <button onClick={() => setReviewAttempt(null)} className="bg-gray-300 text-black px-4 py-2 rounded hover:bg-gray-400 mr-3">Закрыть разбор</button>
            <button onClick={handleRestart} className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">Новая попытка</button>
          </div>
        )}
        {questions.length === 0 && (
          <div>
            <p>Тест для этой ценности пока не добавлен.</p>
          </div>
        )}
      </div>
    </section>
  )
}
