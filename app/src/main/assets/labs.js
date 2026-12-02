const labSetup = [
  'lab=$(mktemp -d "$HOME/linux-practice.XXXXXXXX") && cd -- "$lab" &&',
  'mkdir docs logs backup &&',
  "printf '%s\\n' 'INFO start' 'ERROR timeout' 'WARN retry' 'ERROR disk full' > logs/app.log &&",
  "printf '%s\\n' 'Anna,15' 'Boris,9' 'Vera,22' > docs/scores.csv &&",
  "printf '%s\\n' 'draft report' > docs/draft.txt"
].join('\n');

const labs = [
  ['directories', 'mkdir', 'Создайте дерево каталогов backup/daily/reports одной командой.', 'Родительские каталоги может создать сама команда.', 'find backup -type d | sort', 'В списке есть backup, backup/daily и backup/daily/reports.'],
  ['copy', 'cp', 'Скопируйте docs/draft.txt в backup под именем report.txt. Исходный файл должен остаться.', 'Задайте путь к исходнику и полный путь к копии.', 'cmp docs/draft.txt backup/report.txt && echo OK', 'Терминал выводит OK.'],
  ['rename', 'mv', 'Переименуйте docs/draft.txt в docs/report.txt.', 'Укажите новое имя в том же каталоге.', 'ls docs', 'В списке есть report.txt и scores.csv. Файл draft.txt исчез из списка.'],
  ['filter', 'grep', 'Сохраните строки из logs/app.log, которые начинаются с ERROR, в backup/errors.txt.', 'В шаблоне ^ обозначает начало строки. Для записи вывода используйте >.', 'cat backup/errors.txt', 'Две строки в таком порядке: ERROR timeout и ERROR disk full.'],
  ['line-numbers', 'nl', 'Выведите журнал logs/app.log с номерами всех строк.', 'Выберите режим нумерации всех строк.', 'nl -ba logs/app.log', 'Строки пронумерованы от 1 до 4, последняя содержит ERROR disk full.'],
  ['tail', 'tail', 'Сохраните две последние строки logs/app.log в backup/last.txt.', 'Задайте число строк и перенаправьте вывод в файл.', 'cat backup/last.txt', 'Первая строка — WARN retry, вторая — ERROR disk full.'],
  ['count', 'wc', 'Посчитайте количество строк в logs/app.log и выведите число без имени файла.', 'Передайте содержимое журнала через перенаправление стандартного ввода.', 'wc -l < logs/app.log', 'Вывод содержит число 4.'],
  ['names', 'cut', 'Извлеките имена из первого столбца docs/scores.csv и запишите их в backup/names.txt.', 'Поля разделены запятой.', 'cat backup/names.txt', 'Три строки в таком порядке: Anna, Boris, Vera.'],
  ['sort', 'sort', 'Отсортируйте docs/scores.csv по баллам от большего к меньшему и сохраните итог в backup/ranking.csv.', 'Используйте запятую как разделитель и сортируйте численно по второму полю в обратном порядке.', 'cat backup/ranking.csv', 'Три строки в таком порядке: Vera,22 → Anna,15 → Boris,9.'],
  ['find', 'find', 'В текущем каталоге найдите все обычные файлы с расширением .txt.', 'Заключите шаблон имени в кавычки, чтобы его обработала команда поиска.', "find . -type f -name '*.txt'", 'Из файлов, созданных при подготовке, подходит только ./docs/draft.txt.']
].map(([id, command, task, hint, check, expected]) => ({id, command, task, hint, check, expected}));
