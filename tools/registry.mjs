import { readFileSync, mkdirSync, statSync, writeFileSync, readdirSync } from 'node:fs'
const assets = 'public/assets/'
const folder = 'public/licenses/'
mkdirSync(folder, { recursive: true })
const copies = {
  'Apache-2.0.md': '@babylonjs/core/license.md',
  'Babylon-notice.md': '@babylonjs/core/NOTICE.md',
  'KTX2-notice.md': '@babylonjs/ktx2decoder/NOTICE.md',
  'Havok-MIT.txt': '@babylonjs/havok/LICENSE',
  'Oswald-OFL.txt': '@fontsource/oswald/LICENSE',
  'IBM-Plex-Mono-OFL.txt': '@fontsource/ibm-plex-mono/LICENSE',
}
for (const [file, source] of Object.entries(copies))
  writeFileSync(folder + file, readFileSync('node_modules/' + source, 'utf8').replace(/\r\n/g, '\n'))
const rows = []
const tracked = new Set()
function item(file, author, source, licence, purpose, path = assets + file) {
  const suffix = file.split('.').at(-1).toUpperCase()
  rows.push(['`' + file + '`', author, source, licence, suffix, statSync(path).size, purpose])
  tracked.add(file)
}
const poly = (id) => '[' + id + '](https://polyhaven.com/a/' + id + ')'
const textures = [
  ['road', 'aerial_asphalt_01', 'Rob Tuytel', 'Асфальт и повреждённое покрытие'],
  ['soil', 'brown_mud_leaves_01', 'Rob Tuytel', 'Почва, лесная подстилка'],
  ['plank', 'weathered_brown_planks', 'Dimitrios Savva, Rico Cilliers', 'Обшивка, ограды, мелкие детали'],
  ['wall', 'concrete_wall_004', 'Charlotte Baglioni, Dario Barresi', 'Фасады, бетон АЗС, старая разметка'],
  ['rust', 'rusty_metal_02', 'Rob Tuytel', 'Состаренная эмаль и кузова'],
]
for (const [name, id, author, use] of textures) {
  item(name + '.ktx2', author, poly(id), 'CC0', use + ', цвет 1K')
  item(name + '-n.webp', author, poly(id), 'CC0', use + ', нормали ' + (name === 'road' ? '1K' : '512'))
}
const tree = 'Rico Cilliers, Rob Tuytel'
for (const [file, role] of [
  ['bark_diff.ktx2', 'Кора 1K'],
  ['fir.webp', 'Атлас ветки, собран из twig_diff и twig_alpha'],
  ['pine.webp', 'Дальний LOD, собрано из веток'],
])
  item(file, tree, poly('pine_tree_01'), 'CC0¹', role)
for (const [file, role] of [
  ['sky.jpg', 'Панорама 2048 × 1024, преобразование из HDR'],
  ['evening.env', 'Карта PBR-отражений с фильтрацией по шероховатости, 128 px на грань'],
])
  item(file, 'Sergej Majboroda, Jarod Guest', poly('evening_road_01_puresky'), 'CC0¹', role)
for (const [file, tool, role] of [
  ['rover.glb', 'models', 'Управляемый внедорожник, приборы, колёса'],
  ['salvage.glb', 'salvage', 'Заброшенные седаны'],
  ['traveler.glb', 'traveler', 'Герой и водитель с иерархией суставов'],
  ['grass.webp', 'foliage', 'Пучки травы и колосья'],
])
  item(file, 'AFTERWORLD', '[Генератор](tools/' + tool + '.mjs)', 'Проект²', role)
for (const file of readdirSync(assets)) if (!tracked.has(file)) throw Error('Missing licence: ' + file)
for (const [id, author, styles] of [
  ['oswald', 'The Oswald Project Authors', ['latin-600', 'cyrillic-500', 'latin-500']],
  ['ibm-plex-mono', 'IBM Corp.', ['latin-500', 'cyrillic-500']],
]) {
  for (const style of styles)
    for (const ext of ['woff2', 'woff']) {
      const file = id + '-' + style + '-normal.' + ext
      item(
        file,
        author,
        '[Fontsource](https://fontsource.org/fonts/' + id + ')',
        'SIL OFL 1.1',
        'HUD и меню',
        'node_modules/@fontsource/' + id + '/files/' + file,
      )
    }
}
writeFileSync(
  'ASSET_REGISTRY.md',
  `# Реестр ресурсов AFTERWORLD v0.1

Проверка 13 декабря 2026 г. Размеры в байтах относятся к подготовленным файлам до HTTP-сжатия. Исходные текстуры и небо скачаны с опубликованных страниц [Poly Haven](https://polyhaven.com/license). Для ресурсов библиотеки действует [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Регистрация для выбранных файлов не потребовалась. Используются только сами ресурсы. API и материалы оформления сайта в игру не включены.

| Файл | Автор | Источник | Лицензия | Формат | Байт | Назначение |
|---|---|---|---|---|---:|---|
` +
    rows.map((row) => '| ' + row.join(' | ') + ' |').join('\n') +
    `

¹ CC0 относится к исходному материалу. Преобразования, компоновка и генераторы выполнены в проекте. Ссылка на модель сосны относится только к использованным картам коры и хвои. Геометрия деревьев построена в коде.

² Оригинальная работа для AFTERWORLD, внешняя лицензия не требуется. Публикация репозитория не устанавливает отдельную открытую лицензию на эти материалы. Геометрия рельефа и застройки, надписи, пиктограммы и звуковой синтез создаются из кода во время работы и не требуют внешних файлов.

## Инструменты и воспроизведение

- В [tools/download.mjs](tools/download.mjs) приведены точные пути к файлам Poly Haven. Сырьё сохраняется в игнорируемой папке \`.work/\`. Для обычного запуска повторная загрузка не нужна.
- Выполните \`node tools/download.mjs\`, \`node tools/textures.mjs\`, \`node tools/foliage.mjs\` и \`npm run models\`. Подготовка проверена на macOS ARM64. Basis Universal создаёт ETC1S с mip-уровнями. Для ENV нужен запущенный Vite на порту 5173 и \`node tools/environment.mjs\` в отдельном терминале.
- После изменения ассетов выполните \`node tools/registry.mjs\`. Скрипт проверяет покрытие файлов реестром и копирует уведомления о лицензиях из установленных пакетов.
- Babylon.js, загрузчики и декодер KTX2 поставляются по Apache-2.0. Havok для WebAssembly распространяется по MIT. Шрифты входят в npm-пакеты Fontsource, в браузере выбирается один из двух форматов. Лицензии и уведомления хранятся в [public/licenses](public/licenses) и попадают в сборку. Версии кода и инструментов указаны в [package-lock.json](package-lock.json).
- Скрипт Telegram запрашивается с официального домена только при наличии параметров запуска Mini App. Локальная копия SDK не распространяется.

## Другие проверенные источники

- У [ambientCG](https://docs.ambientcg.com/license/), [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds) и [Quaternius Ultimate Stylized Nature](https://quaternius.com/packs/ultimatestylizednature.html) есть ресурсы CC0. Для данной сцены хватило карт Poly Haven, собственных моделей и синтеза, поэтому дополнительные пакеты не включены.
- [Mixamo](https://www.mixamo.com/) требует Adobe ID. [Условия Adobe](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html) допускают коммерческие проекты. Вместо загрузки персонажей в этой версии используется собственная анимация суставов.
- На [Freesound](https://freesound.org/help/faq/) условия зависят от отдельной записи. Сторонние записи и файлы с пометкой NC в репозиторий не добавлялись.
`,
)
