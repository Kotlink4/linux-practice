const psqlNotes = 'Нужны клиент psql и доступ к локальной учебной базе. Для каждого задания откройте новый сеанс psql. Метакоманды с обратной косой чертой вводите без точки с запятой.';
const dockerNotes = 'Нужен работающий локальный Docker. Подготовку и команды выполняйте в одном окне Bash. Если образ Alpine ещё не загружен, Docker скачает его.';
const containerSetup = String.raw`LAB_CONTAINER=$(docker run -d --rm --network none alpine:3.22 sh -c 'echo ready; echo training; sleep 600') && printf '%s\n' "$LAB_CONTAINER"`;
const containerCleanup = 'docker stop "$LAB_CONTAINER"';

const toolCards = [
  ['psql', 'psql', 'psql [ОПЦИИ] [БАЗА [РОЛЬ]]', 'Открывает клиент PostgreSQL или выполняет команду из системной оболочки.',
    [['-d БАЗА','Выбрать базу.'],['-U РОЛЬ','Указать роль PostgreSQL.'],['-h ХОСТ','Указать сервер.'],['-p ПОРТ','Указать порт.'],['-c КОМАНДА','Выполнить SQL или одну метакоманду.'],['-f ФАЙЛ','Прочитать команды из файла.'],['-X','Пропустить файлы настроек psql.']],
    "psql -d training -c 'SELECT current_database();'", 'Подключится к базе training и выведет её имя.',
    'Из системной оболочки подключитесь к training и выполните SELECT 1; через параметр -c.', ["psql -d training -c 'SELECT 1;'", "psql -c 'SELECT 1;' -d training"]],
  ['psql', '\\conninfo', '\\conninfo', 'Показывает параметры текущего подключения к PostgreSQL.', [],
    '\\conninfo', 'Введите в psql. В выводе будут текущая база и роль.',
    'Какой метакомандой psql посмотреть параметры текущего подключения?', ['\\conninfo']],
  ['psql', '\\l', '\\l[+] [ШАБЛОН]', 'Показывает базы данных на подключённом сервере.', [['+','Показывает дополнительные сведения.'],['ШАБЛОН','Ограничивает список по имени.']],
    '\\l training', 'В psql выведет сведения о базе training, если она существует.',
    'Как показать список баз данных в psql без фильтра?', ['\\l','\\list']],
  ['psql', '\\dt', '\\dt[+] [ШАБЛОН]', 'Перечисляет таблицы. Без имени схемы учитывает текущий путь поиска.', [['+','Показывает дополнительные сведения о таблицах.'],['ШАБЛОН','Например, practice_* для видимых таблиц с общим префиксом.']],
    '\\dt practice_*', 'В psql перечислит видимые таблицы, имена которых начинаются с practice_.',
    'Покажите видимые таблицы по шаблону practice_*.', ['\\dt practice_*']],
  ['psql', '\\d', '\\d[+] [ШАБЛОН]', 'Показывает структуру таблицы или другого подходящего объекта.', [['+','Включает дополнительные сведения.'],['ШАБЛОН','Имя объекта, при необходимости со схемой.']],
    '\\d practice_scores', 'После подготовки задания покажет столбцы и типы временной таблицы practice_scores.',
    'Выведите структуру таблицы practice_scores метакомандой psql.', ['\\d practice_scores']],
  ['psql', '\\pset', '\\pset [ПАРАМЕТР [ЗНАЧЕНИЕ]]', 'Настраивает оформление результата запросов в psql.', [['format','Задаёт формат, например aligned или csv.'],['pager','Управляет постраничным просмотром.']],
    '\\pset format csv', 'Переключит вывод результатов запросов в CSV до конца сеанса или новой смены формата.',
    'В psql переключите формат вывода на CSV с помощью метакоманды.', ['\\pset format csv']],
  ['docker', 'docker run', 'docker run [ОПЦИИ] ОБРАЗ [КОМАНДА] [АРГУМЕНТЫ...]', 'Создаёт контейнер из образа и запускает его.', [['--rm','Удаляет контейнер после завершения.'],['-d','Запускает в фоне.'],['--network none','Отключает внешнюю сеть контейнера.']],
    'docker run --rm --network none alpine:3.22 echo ready', 'Запустит одноразовый контейнер, выведет ready и удалит контейнер.',
    'Запустите alpine:3.22 с командой echo ready, автоудалением и сетью none.', ['docker run --rm --network none alpine:3.22 echo ready','docker run --network none --rm alpine:3.22 echo ready']],
  ['docker', 'docker ps', 'docker ps [ОПЦИИ]', 'Перечисляет запущенные контейнеры.', [['-a','Включает остановленные контейнеры.'],['-q','Выводит только идентификаторы.'],['--filter','Добавляет условие отбора.']],
    'docker ps -a', 'Покажет контейнеры независимо от их состояния.',
    'Покажите все контейнеры, включая остановленные.', ['docker ps -a','docker ps --all','docker container ls -a','docker container ls --all']],
  ['docker', 'docker logs', 'docker logs [ОПЦИИ] КОНТЕЙНЕР', 'Читает вывод контейнера из журнала.', [['--tail N','Показывает последние N строк.'],['-f','Продолжает показывать новые строки.'],['-t','Добавляет метки времени.']],
    'docker logs --tail 1 "$LAB_CONTAINER"', 'Покажет последнюю строку журнала учебного контейнера из переменной LAB_CONTAINER.',
    'Выведите последнюю строку журнала контейнера с именем lab-demo.', ['docker logs --tail 1 lab-demo','docker logs --tail=1 lab-demo','docker logs -n 1 lab-demo','docker container logs --tail 1 lab-demo']],
  ['docker', 'docker exec', 'docker exec [ОПЦИИ] КОНТЕЙНЕР КОМАНДА [АРГУМЕНТЫ...]', 'Выполняет дополнительную команду внутри работающего контейнера.', [['-i','Оставляет открытым стандартный ввод.'],['-t','Создаёт псевдотерминал.'],['-w КАТАЛОГ','Указывает рабочий каталог.']],
    'docker exec "$LAB_CONTAINER" pwd', 'Выведет рабочий каталог команды внутри учебного контейнера.',
    'Выполните pwd внутри работающего контейнера lab-demo.', ['docker exec lab-demo pwd','docker container exec lab-demo pwd']],
  ['docker', 'docker inspect', 'docker inspect [ОПЦИИ] ИМЯ_ИЛИ_ID...', 'Показывает сведения об объекте Docker.', [['--format ШАБЛОН','Выводит выбранные шаблоном поля.'],['--type container','Ограничивает поиск контейнерами.']],
    "docker inspect --format '{{.State.Status}}' \"$LAB_CONTAINER\"", 'Выведет только состояние учебного контейнера.',
    'Выведите состояние lab-demo через шаблон {{.State.Status}} и опцию --format.', ["docker inspect --format '{{.State.Status}}' lab-demo", "docker inspect --format={{.State.Status}} lab-demo"]],
  ['docker', 'docker image ls', 'docker image ls [ОПЦИИ] [ОБРАЗ[:ТЕГ]]', 'Перечисляет локальные образы Docker.', [['-q','Выводит только идентификаторы.'],['--digests','Добавляет столбец с дайджестами.']],
    'docker image ls alpine:3.22', 'Покажет локальный образ с выбранным тегом, если он загружен.',
    'Покажите локальный образ alpine:3.22, если он загружен.', ['docker image ls alpine:3.22','docker images alpine:3.22']]
].map(([group, name, syntax, desc, opts, example, note, task, answers]) => ({
  group, name, syntax, desc, opts, example, note, task, answers,
  topic: group === 'psql' ? 'PostgreSQL · psql' : 'Docker',
  prompt: name.startsWith('\\') ? 'psql>' : '$'
}));

const toolLabs = [
  ['psql', 'pg-connect', '\\conninfo', 'Узнайте, к какой базе и под какой ролью подключён текущий сеанс.', 'Подойдёт метакоманда со словом info.', '\\conninfo', 'Сверьте имена базы и роли со своим учебным подключением.'],
  ['psql', 'pg-list', '\\l', 'Выведите список баз данных на локальном учебном сервере.', 'В psql есть метакоманда для списка баз.', '\\l', 'Появится таблица с именами баз и их владельцами.'],
  ['psql', 'pg-tables', '\\dt', 'Найдите подготовленную временную таблицу practice_scores в списке таблиц.', 'Передайте имя таблицы метакоманде для списка таблиц.', '\\dt practice_scores', 'В выводе есть practice_scores, а имя её временной схемы начинается с pg_temp_.'],
  ['psql', 'pg-structure', '\\d', 'Узнайте имена и типы столбцов временной таблицы practice_scores.', 'Используйте метакоманду для описания объекта.', '\\d practice_scores', 'Столбец name имеет тип text, а score — integer.'],
  ['psql', 'pg-csv', '\\pset', 'Переключите вывод psql на CSV и выведите пары имени и баллов, отсортированные по имени.', 'Установите формат CSV перед запуском SELECT.', 'SELECT name, score FROM pg_temp.practice_scores ORDER BY name;', 'Заголовок name,score и строки Anna,15 и Boris,9.'],
  ['psql', 'pg-shell', 'psql', 'Из Bash выполните SELECT 1 через psql и вернитесь к приглашению Bash.', 'Укажите имя своей учебной базы и передайте запрос через -c.', "psql -d training -c 'SELECT 1;'", 'Замените training именем своей учебной базы. В результате будет одна строка со значением 1.'],
  ['docker', 'docker-run', 'docker run', 'Запустите отдельный контейнер Alpine, который выводит ready и автоматически удаляется.', 'Используйте --rm и передайте команду echo ready после образа.', 'echo "$?"', 'Сразу после запуска в терминале видна строка ready, а проверка выводит код завершения 0.'],
  ['docker', 'docker-running', 'docker ps', 'Покажите только работающий учебный контейнер по его идентификатору.', 'У docker ps есть фильтр id.', 'docker ps --filter "id=$LAB_CONTAINER"', 'В таблице одна строка с образом alpine:3.22.'],
  ['docker', 'docker-last-log', 'docker logs', 'Покажите только последнюю строку журнала учебного контейнера.', 'Нужна опция, ограничивающая число строк с конца.', 'docker logs --tail 1 "$LAB_CONTAINER"', 'Одна строка со словом training.'],
  ['docker', 'docker-exec', 'docker exec', 'Выполните pwd внутри работающего учебного контейнера.', 'Передайте идентификатор, затем команду pwd.', 'docker exec "$LAB_CONTAINER" pwd', 'Вывод содержит /.'],
  ['docker', 'docker-status', 'docker inspect', 'Выведите только состояние учебного контейнера.', 'Выберите поле .State.Status в шаблоне.', "docker inspect --format '{{.State.Status}}' \"$LAB_CONTAINER\"", 'Пока контейнер работает, вывод — running.'],
  ['docker', 'docker-alpine', 'docker image ls', 'Покажите в списке локальных образов только alpine:3.22.', 'Передайте имя и тег образа после команды просмотра списка.', 'docker image ls alpine:3.22', 'В выводе видны alpine и тег 3.22.']
].map(([group, id, command, task, hint, check, expected]) => {
  const isPsql = group === 'psql';
  const temporaryTable = ['pg-tables', 'pg-structure', 'pg-csv'].includes(id);
  const backgroundContainer = ['docker-running', 'docker-last-log', 'docker-exec', 'docker-status'].includes(id);
  return {
    group, id, command, task, hint, check, expected,
    prompt: isPsql && id !== 'pg-shell' ? 'psql>' : '$',
    instructions: isPsql ? (id === 'pg-shell' ? 'Нужен psql и доступ к локальной учебной базе. Выполняйте это задание в Bash.' : psqlNotes) : dockerNotes,
    setup: temporaryTable
      ? "CREATE TEMP TABLE practice_scores(name text, score integer);\nINSERT INTO pg_temp.practice_scores VALUES ('Anna', 15), ('Boris', 9);"
      : backgroundContainer ? containerSetup : id === 'docker-alpine' ? 'docker pull alpine:3.22' : '',
    cleanup: backgroundContainer ? containerCleanup : temporaryTable ? '\\q' : ''
  };
});
