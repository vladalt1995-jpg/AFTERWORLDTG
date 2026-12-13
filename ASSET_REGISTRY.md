# Реестр ресурсов AFTERWORLD v0.1

Проверка 13 декабря 2026 г. Размеры в байтах относятся к подготовленным файлам до HTTP-сжатия. Исходные текстуры и небо скачаны с опубликованных страниц [Poly Haven](https://polyhaven.com/license). Для ресурсов библиотеки действует [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Регистрация для выбранных файлов не потребовалась. Используются только сами ресурсы. API и материалы оформления сайта в игру не включены.

| Файл | Автор | Источник | Лицензия | Формат | Байт | Назначение |
|---|---|---|---|---|---:|---|
| `road.ktx2` | Rob Tuytel | [aerial_asphalt_01](https://polyhaven.com/a/aerial_asphalt_01) | CC0 | KTX2 | 221088 | Асфальт и повреждённое покрытие, цвет 1K |
| `road-n.webp` | Rob Tuytel | [aerial_asphalt_01](https://polyhaven.com/a/aerial_asphalt_01) | CC0 | WEBP | 80214 | Асфальт и повреждённое покрытие, нормали 1K |
| `soil.ktx2` | Rob Tuytel | [brown_mud_leaves_01](https://polyhaven.com/a/brown_mud_leaves_01) | CC0 | KTX2 | 261162 | Почва, лесная подстилка, цвет 1K |
| `soil-n.webp` | Rob Tuytel | [brown_mud_leaves_01](https://polyhaven.com/a/brown_mud_leaves_01) | CC0 | WEBP | 114274 | Почва, лесная подстилка, нормали 512 |
| `plank.ktx2` | Dimitrios Savva, Rico Cilliers | [weathered_brown_planks](https://polyhaven.com/a/weathered_brown_planks) | CC0 | KTX2 | 213402 | Обшивка, ограды, мелкие детали, цвет 1K |
| `plank-n.webp` | Dimitrios Savva, Rico Cilliers | [weathered_brown_planks](https://polyhaven.com/a/weathered_brown_planks) | CC0 | WEBP | 20662 | Обшивка, ограды, мелкие детали, нормали 512 |
| `wall.ktx2` | Charlotte Baglioni, Dario Barresi | [concrete_wall_004](https://polyhaven.com/a/concrete_wall_004) | CC0 | KTX2 | 167610 | Фасады, бетон АЗС, старая разметка, цвет 1K |
| `wall-n.webp` | Charlotte Baglioni, Dario Barresi | [concrete_wall_004](https://polyhaven.com/a/concrete_wall_004) | CC0 | WEBP | 30780 | Фасады, бетон АЗС, старая разметка, нормали 512 |
| `rust.ktx2` | Rob Tuytel | [rusty_metal_02](https://polyhaven.com/a/rusty_metal_02) | CC0 | KTX2 | 224652 | Состаренная эмаль и кузова, цвет 1K |
| `rust-n.webp` | Rob Tuytel | [rusty_metal_02](https://polyhaven.com/a/rusty_metal_02) | CC0 | WEBP | 5934 | Состаренная эмаль и кузова, нормали 512 |
| `bark_diff.ktx2` | Rico Cilliers, Rob Tuytel | [pine_tree_01](https://polyhaven.com/a/pine_tree_01) | CC0¹ | KTX2 | 201984 | Кора 1K |
| `fir.webp` | Rico Cilliers, Rob Tuytel | [pine_tree_01](https://polyhaven.com/a/pine_tree_01) | CC0¹ | WEBP | 53874 | Атлас ветки, собран из twig_diff и twig_alpha |
| `pine.webp` | Rico Cilliers, Rob Tuytel | [pine_tree_01](https://polyhaven.com/a/pine_tree_01) | CC0¹ | WEBP | 108136 | Дальний LOD, собрано из веток |
| `sky.jpg` | Sergej Majboroda, Jarod Guest | [evening_road_01_puresky](https://polyhaven.com/a/evening_road_01_puresky) | CC0¹ | JPG | 154731 | Панорама 2048 × 1024, преобразование из HDR |
| `evening.env` | Sergej Majboroda, Jarod Guest | [evening_road_01_puresky](https://polyhaven.com/a/evening_road_01_puresky) | CC0¹ | ENV | 94543 | Карта PBR-отражений с фильтрацией по шероховатости, 128 px на грань |
| `rover.glb` | AFTERWORLD | [Генератор](tools/models.mjs) | Проект² | GLB | 1075720 | Управляемый внедорожник, приборы, колёса |
| `salvage.glb` | AFTERWORLD | [Генератор](tools/salvage.mjs) | Проект² | GLB | 196956 | Заброшенные седаны |
| `traveler.glb` | AFTERWORLD | [Генератор](tools/traveler.mjs) | Проект² | GLB | 273388 | Герой и водитель с иерархией суставов |
| `grass.webp` | AFTERWORLD | [Генератор](tools/foliage.mjs) | Проект² | WEBP | 37466 | Пучки травы и колосья |
| `oswald-latin-600-normal.woff2` | The Oswald Project Authors | [Fontsource](https://fontsource.org/fonts/oswald) | SIL OFL 1.1 | WOFF2 | 12740 | HUD и меню |
| `oswald-latin-600-normal.woff` | The Oswald Project Authors | [Fontsource](https://fontsource.org/fonts/oswald) | SIL OFL 1.1 | WOFF | 16176 | HUD и меню |
| `oswald-cyrillic-500-normal.woff2` | The Oswald Project Authors | [Fontsource](https://fontsource.org/fonts/oswald) | SIL OFL 1.1 | WOFF2 | 6844 | HUD и меню |
| `oswald-cyrillic-500-normal.woff` | The Oswald Project Authors | [Fontsource](https://fontsource.org/fonts/oswald) | SIL OFL 1.1 | WOFF | 8608 | HUD и меню |
| `oswald-latin-500-normal.woff2` | The Oswald Project Authors | [Fontsource](https://fontsource.org/fonts/oswald) | SIL OFL 1.1 | WOFF2 | 12704 | HUD и меню |
| `oswald-latin-500-normal.woff` | The Oswald Project Authors | [Fontsource](https://fontsource.org/fonts/oswald) | SIL OFL 1.1 | WOFF | 16156 | HUD и меню |
| `ibm-plex-mono-latin-500-normal.woff2` | IBM Corp. | [Fontsource](https://fontsource.org/fonts/ibm-plex-mono) | SIL OFL 1.1 | WOFF2 | 14904 | HUD и меню |
| `ibm-plex-mono-latin-500-normal.woff` | IBM Corp. | [Fontsource](https://fontsource.org/fonts/ibm-plex-mono) | SIL OFL 1.1 | WOFF | 13128 | HUD и меню |
| `ibm-plex-mono-cyrillic-500-normal.woff2` | IBM Corp. | [Fontsource](https://fontsource.org/fonts/ibm-plex-mono) | SIL OFL 1.1 | WOFF2 | 8456 | HUD и меню |
| `ibm-plex-mono-cyrillic-500-normal.woff` | IBM Corp. | [Fontsource](https://fontsource.org/fonts/ibm-plex-mono) | SIL OFL 1.1 | WOFF | 7200 | HUD и меню |

¹ CC0 относится к исходному материалу. Преобразования, компоновка и генераторы выполнены в проекте. Ссылка на модель сосны относится только к использованным картам коры и хвои. Геометрия деревьев построена в коде.

² Оригинальная работа для AFTERWORLD, внешняя лицензия не требуется. Публикация репозитория не устанавливает отдельную открытую лицензию на эти материалы. Геометрия рельефа и застройки, надписи, пиктограммы и звуковой синтез создаются из кода во время работы и не требуют внешних файлов.

## Инструменты и воспроизведение

- В [tools/download.mjs](tools/download.mjs) приведены точные пути к файлам Poly Haven. Сырьё сохраняется в игнорируемой папке `.work/`. Для обычного запуска повторная загрузка не нужна.
- Выполните `node tools/download.mjs`, `node tools/textures.mjs`, `node tools/foliage.mjs` и `npm run models`. Подготовка проверена на macOS ARM64. Basis Universal создаёт ETC1S с mip-уровнями. Для ENV нужен запущенный Vite на порту 5173 и `node tools/environment.mjs` в отдельном терминале.
- После изменения ассетов выполните `node tools/registry.mjs`. Скрипт проверяет покрытие файлов реестром и копирует уведомления о лицензиях из установленных пакетов.
- Babylon.js, загрузчики и декодер KTX2 поставляются по Apache-2.0. Havok для WebAssembly распространяется по MIT. Шрифты входят в npm-пакеты Fontsource, в браузере выбирается один из двух форматов. Лицензии и уведомления хранятся в [public/licenses](public/licenses) и попадают в сборку. Версии кода и инструментов указаны в [package-lock.json](package-lock.json).
- Скрипт Telegram запрашивается с официального домена только при наличии параметров запуска Mini App. Локальная копия SDK не распространяется.

## Другие проверенные источники

- У [ambientCG](https://docs.ambientcg.com/license/), [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds) и [Quaternius Ultimate Stylized Nature](https://quaternius.com/packs/ultimatestylizednature.html) есть ресурсы CC0. Для данной сцены хватило карт Poly Haven, собственных моделей и синтеза, поэтому дополнительные пакеты не включены.
- [Mixamo](https://www.mixamo.com/) требует Adobe ID. [Условия Adobe](https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html) допускают коммерческие проекты. Вместо загрузки персонажей в этой версии используется собственная анимация суставов.
- На [Freesound](https://freesound.org/help/faq/) условия зависят от отдельной записи. Сторонние записи и файлы с пометкой NC в репозиторий не добавлялись.
