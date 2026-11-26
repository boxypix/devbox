# Бесплатные источники геоданных для MapLibre на Cloudflare Pages

**Дата проверки:** 26 ноября 2026 года  
**Сценарий:** некоммерческий публичный сайт, MapLibre GL JS, только статический хостинг Cloudflare Pages, без собственного API/тайлового сервера.

> Это технический обзор, а не юридическая консультация. Условия сервисов меняются; перед публикацией нужно ещё раз открыть ссылки на тариф и лицензию выбранных источников.

## Краткий вывод

Для первой версии сайта я бы выбрал такой стек:

1. **Основная подложка — OpenFreeMap.** Векторные тайлы, готовые стили MapLibre, без регистрации и ключа, заявлены без лимита просмотров. Коммерческое использование тоже разрешено, но SLA нет.
2. **Небольшие собственные слои — GeoJSON/TopoJSON в репозитории Pages.** Для границ — Natural Earth или geoBoundaries; для заранее подготовленных POI — GeoNames, Wikidata, OSM/Geofabrik либо Overture.
3. **Рельеф — Mapterhorn.** Готовые `raster-dem` тайлы Terrarium без ключа; MapLibre может строить hillshade и 3D terrain в браузере.
4. **Динамические тематические слои — напрямую из браузера:** USGS Earthquakes, NASA EONET, NASA GIBS, RainViewer и Open-Meteo. У них нет необходимости в вашем сервере, но есть разные лимиты и требования к атрибуции.
5. **Резервная подложка — Stadia Maps или MapTiler Cloud.** Они удобнее при необходимости поддержки и предсказуемого тарифа, но бесплатный доступ ограничен квотой.

Самый простой и устойчивый MVP: **OpenFreeMap + локальные GeoJSON + один-два публичных live API**.

## Что означает «без сервера»

MapLibre в браузере может напрямую читать:

- MapLibre/Mapbox Style JSON;
- векторные тайлы MVT/PBF;
- растровые XYZ/WMTS-тайлы;
- `raster-dem` тайлы для рельефа;
- GeoJSON;
- PMTiles через библиотеку `pmtiles` и HTTP byte-range запросы.

Форматы SHP, GeoPackage, GeoParquet, CSV и обычный GeoTIFF MapLibre сам по себе не превращает в слой. Их лучше конвертировать во время подготовки/сборки в GeoJSON, TopoJSON или MVT/PMTiles.

Важные ограничения [Cloudflare Pages](https://developers.cloudflare.com/pages/platform/limits/):

- максимум **25 MiB на один статический файл**;
- максимум **20 000 файлов** на бесплатном плане;
- секретный API-ключ нельзя спрятать в клиентском JavaScript — переменная сборки всё равно попадёт в bundle;
- внешний источник должен разрешать CORS, иначе браузер не даст MapLibre прочитать ответ.

Следствия:

- не стоит складывать в Pages дерево из десятков тысяч `z/x/y` файлов;
- большой мировой GeoJSON загрузит память и затормозит главный поток;
- PMTiles больше 25 MiB на Pages не поместится;
- даже для маленького PMTiles нужно отдельно проверить `206 Partial Content`, `Content-Range` и отсутствие проблем со сжатием. PMTiles зависит от byte-range; у Cloudflare в 2026 году были изменения поведения range-запросов. Надёжнее использовать небольшой GeoJSON либо внешний PMTiles-хост с явно заявленной поддержкой Range.

## 1. Готовые базовые карты

| Источник | Формат / MapLibre | Бесплатные условия на 26.11.2026 | Ключ | Атрибуция | Оценка для проекта |
|---|---|---|---|---|---|
| **[OpenFreeMap](https://openfreemap.org/)** | Vector tiles + готовый Style JSON | Без лимита просмотров/запросов; разрешено и коммерческое использование | Нет | OpenMapTiles + OpenStreetMap; готовый стиль добавляет её автоматически | **Лучший старт**. Нет SLA, сервис может измениться или закрыться |
| **[Stadia Maps](https://stadiamaps.com/pricing)** | Vector/raster, готовые стили для MapLibre | Free: 200 000 credits/месяц, только non-commercial; сверх квоты запросы не предоставляются | Доменная авторизация или ключ | Обязательна, зависит от стиля | **Хороший резерв** с понятной non-commercial лицензией |
| **[MapTiler Cloud](https://www.maptiler.com/cloud/pricing/)** | Vector/raster/satellite/styles | Free: 5 000 map sessions или 100 000 API requests/месяц; personal/non-commercial; после квоты сервис ставится на паузу | Публичный ключ с Allowed HTTP origins | Логотип MapTiler и источники данных | Хорош для спутника, геокодинга и редактора стилей; следить, считается ли интеграция session или tile request |
| **[Thunderforest](https://www.thunderforest.com/pricing/)** | Raster и vector styles | Hobby: 150 000 tile requests/месяц; bulk download запрещён | Да | Thunderforest + OpenStreetMap | Хорошие тематические стили: outdoor, cycling, transport. Бесплатный план скорее для небольшого hobby-проекта |
| **[ArcGIS Location Platform](https://developers.arcgis.com/pricing/)** | Vector/raster/satellite; есть [интеграция MapLibre](https://developers.arcgis.com/maplibre-gl-js/maps/) | 2 млн basemap tiles или 1 000 basemap sessions бесплатно; далее тарификация | Access token/API key | Esri и динамический список поставщиков | Сильный вариант для World Imagery, но это free quota, а не безусловно бесплатный сервис; исключить риск платного overage |
| **[OSM Standard tiles](https://operations.osmfoundation.org/policies/tiles/)** | Raster XYZ | Числовой лимит не обещан; только умеренный интерактивный просмотр, best-effort, блокировка без уведомления возможна | Нет | `© OpenStreetMap contributors` со ссылкой на лицензию | Только демо/малый трафик. Не использовать как основную production-подложку |

### 1.1. OpenFreeMap — рекомендуемый вариант

[Условия OpenFreeMap](https://openfreemap.org/tos/) разрешают публичное использование без регистрации и ключа. На сайте проекта заявлены отсутствие лимита запросов и возможность коммерческого использования. Ограничения: нет SLA, сервис предоставляется «как есть», автоматическое массовое скачивание запрещено, кроме оговорённых небольших offline-пакетов.

Готовый стиль:

```js
const map = new maplibregl.Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/liberty',
  center: [44.793, 41.715],
  zoom: 11
});
```

Другие стили и пример подключения: [OpenFreeMap Quick Start](https://openfreemap.org/quick_start/). Если изменить стиль в Maputnik, небольшой Style JSON можно хранить на Cloudflare Pages; атрибуцию источников удалять нельзя.

### 1.2. Почему не стоит брать `tile.openstreetmap.org` по умолчанию

Данные OpenStreetMap открыты по ODbL, но публичный тайловый сервер — отдельный ограниченный ресурс. [Политика OSMF](https://operations.osmfoundation.org/policies/tiles/) требует видимую атрибуцию, корректный `Referer`, соблюдение HTTP-кэша и запрещает bulk download, prefetch и offline. SLA нет. Это допустимо для небольшого сайта с умеренным человеческим просмотром, но OpenFreeMap или free-tier провайдера безопаснее как основной слой.

### 1.3. Ключи на статическом сайте

На Pages допустим только ключ, который провайдер считает **публичным клиентским ключом** и позволяет ограничить вашим доменом. Для MapTiler нужно задать `Allowed HTTP origins`; Stadia рекомендует domain authentication. Не помещать в JavaScript ключи с правами записи, биллингом без лимита или доступом к приватным данным.

## 2. Рельеф и 3D terrain

### 2.1. Mapterhorn — рекомендуемый terrain

[Mapterhorn](https://mapterhorn.com/) даёт глобальный DEM примерно 30 м и более детальные открытые модели для многих стран. [HTTP endpoint и TileJSON](https://mapterhorn.com/data-access/) доступны без ключа. Проект разрешает использовать tile endpoint в коммерческих и некоммерческих проектах, кэшировать и скачивать данные; лицензии исходных DEM различаются, поэтому нужно дать ссылку на [полный список атрибуций](https://mapterhorn.com/attribution/).

```js
map.addSource('terrain', {
  type: 'raster-dem',
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  tileSize: 512,
  encoding: 'terrarium',
  maxzoom: 17,
  attribution: '<a href="https://mapterhorn.com/attribution/">Terrain data sources</a>'
});

map.setTerrain({ source: 'terrain', exaggeration: 1.2 });
```

Плюсы: CORS разрешён, нет заявленного rate limit, высокое разрешение в части стран. Минус: небольшой community/open-data проект без SLA.

### 2.2. AWS Terrain Tiles / Mapzen — резерв

[Terrain Tiles в AWS Open Data](https://registry.opendata.aws/terrain-tiles/) — глобальные Terrarium PNG до z15, без аккаунта AWS. URL:

```text
https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png
```

Это стабильный технический fallback, но набор обновляется нерегулярно, а лицензии и атрибуции зависят от каждого исходного DEM. Для нового проекта Mapterhorn удобнее.

## 3. Статические векторные данные и POI

Эти источники лучше скачивать/фильтровать заранее и коммитить в сайт как оптимизированный GeoJSON/TopoJSON. Это убирает внешние лимиты и делает сайт воспроизводимым.

| Источник | Что содержит | Лицензия / атрибуция | Как использовать без сервера | Оценка |
|---|---|---|---|---|
| **[Natural Earth](https://www.naturalearthdata.com/downloads/)** | Страны, берега, реки, озёра, города, физическая география на масштабах 1:10m–1:110m | Public domain; атрибуция не обязательна | Скачать SHP/GPKG, упростить и конвертировать в GeoJSON/TopoJSON | **Лучший вариант для мировой карты на малых zoom** |
| **[geoBoundaries](https://www.geoboundaries.org/api.html)** | ADM0–ADM5 по странам | `gbOpen` — CC BY 4.0; другие коллекции имеют иные условия | API возвращает ссылки на GeoJSON; CORS `*`. Можно загружать runtime или зафиксировать файл в репозитории | **Лучшие открытые административные границы** |
| **[OpenStreetMap / Geofabrik](https://download.geofabrik.de/)** | Дороги, здания, POI, землепользование и почти всё остальное | ODbL; видимая атрибуция; производная база может требовать share-alike | Скачать региональный PBF/GPKG, отфильтровать нужные объекты, экспортировать небольшой GeoJSON/PMTiles | Очень богато, но нужна подготовка данных |
| **[Overture Maps](https://docs.overturemaps.org/getting-data/)** | Buildings, places, transportation, divisions, base, addresses | Base/buildings/divisions/transportation — ODbL; places — в основном CDLA Permissive/другие; addresses имеют лицензии по источникам | CLI умеет скачать bbox сразу в GeoJSON; затем хранить статический subset | Отлично для зданий и POI, но проверять [атрибуцию каждой темы](https://docs.overturemaps.org/attribution/) |
| **[GeoNames](https://www.geonames.org/export/)** | Названия населённых пунктов, топонимы, население, высоты, часовые пояса | CC BY, ссылка на GeoNames; коммерческое использование разрешено | Статический country dump или JSON API; free API: 10 000 credits/day и 1 000/hour, нужен username | **Хорошо для городов и подписей** |
| **[Wikidata](https://www.wikidata.org/wiki/Wikidata:Data_access)** | Геокоординаты и свойства культурных объектов, организаций, персон, событий и т. д. | CC0; атрибуция не обязательна, но желательна | Узкий SPARQL-запрос или заранее сохранённый GeoJSON | Очень гибко, но публичный SPARQL нельзя использовать как тяжёлую production-БД |
| **[Eurostat GISCO](https://gisco-services.ec.europa.eu/distribution/v2/)** | NUTS, LAU, страны, города, побережья, европейская статистическая география | Для NUTS/LAU — non-commercial и обязательное `© EuroGeographics ...`; условия зависят от набора | Прямые статические GeoJSON/TopoJSON URL с CORS или локальная копия | **Отлично для карты Европы** |
| **[World Bank Indicators API](https://datahelpdesk.worldbank.org/knowledgebase/articles/889392-about-the-indicators-api-documentation)** | Тысячи показателей по странам и годам | Проверять лицензию конкретного dataset и дать атрибуцию World Bank/поставщику | JSON API без ключа и с CORS; соединить по ISO-коду с границами Natural Earth | Хорошо для country choropleth |
| **[Our World in Data](https://ourworldindata.org/faqs)** | Удобные CSV/JSON по глобальным темам | Материалы OWID обычно CC BY, но данные сторонних поставщиков сохраняют их собственные лицензии | Скачать CSV во время сборки или fetch из Grapher, затем соединить по стране | Удобно, но лицензию проверять у исходного поставщика |

### 3.1. Natural Earth

[Natural Earth прямо объявляет](https://www.naturalearthdata.com/about/terms-of-use/) все свои растровые и векторные данные public domain и разрешает изменение и распространение. Это лучший источник для лёгких мировых границ на z0–z5. Для улиц и отдельных зданий детализации недостаточно.

### 3.2. geoBoundaries

Использовать именно `gbOpen`. В [официальном API](https://www.geoboundaries.org/api.html) коллекции разделены:

- `gbOpen` — CC BY 4.0, подходит;
- `gbHumanitarian` — лицензия может отличаться по стране;
- `gbAuthoritative` — проверенные государственные границы, но коммерческое использование ограничено.

Пример metadata endpoint:

```text
https://www.geoboundaries.org/api/current/gbOpen/GEO/ADM0/
```

Из ответа нужно взять `gjDownloadURL`, а атрибуцию построить по полям источника и лицензии.

### 3.3. OSM и Overture: важный нюанс ODbL

[OpenStreetMap](https://www.openstreetmap.org/copyright) разрешает копирование и адаптацию при атрибуции, но производная публично распространяемая база должна оставаться под ODbL. Отрисованная карта считается Produced Work, однако если вы публикуете сам GeoJSON/PBF, это уже распространение данных — сохраните лицензионные notices и возможность получить производную базу на условиях ODbL.

У Overture нельзя писать одну общую строку «всё CDLA». На текущей [странице лицензирования](https://docs.overturemaps.org/attribution/) base, buildings, divisions и transportation указаны как ODbL; places собраны из нескольких permissive-источников; addresses имеют отдельные условия по странам.

### 3.4. Wikidata

Wikidata удобен для культурного наследия, музеев, памятников, персон и событий. Данные CC0. Публичный SPARQL подходит только для узких запросов. В ноябре 2026 года идёт переход на WDQS v2: старый и новый endpoint планируется держать параллельно до июня 2027 года. Практически безопаснее выполнять запрос на этапе сборки и публиковать его результат как статический GeoJSON.

При проверке CORS `https://query.wikidata.org/sparql` разрешал `*`, а новый `https://query-next.wikidata.org/sparql` не возвращал CORS-заголовок. Если нужен runtime fetch, это необходимо перепроверить перед миграцией.

## 4. Спутниковые и аэрофотоснимки

### 4.1. NASA GIBS — глобальные научные растровые слои

[NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/) публикует готовые WMTS-тайлы наблюдений Земли: true color, пожары, облака, снег, температура, аэрозоли и сотни других слоёв. Ключ не нужен, Web Mercator endpoint поддерживает CORS.

Пример текущего true-color слоя без фиксации даты:

```js
map.addSource('nasa-true-color', {
  type: 'raster',
  tiles: [
    'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/' +
    'MODIS_Terra_CorrectedReflectance_TrueColor/default/' +
    'GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpeg'
  ],
  tileSize: 256,
  maxzoom: 9,
  attribution: 'Imagery: NASA GIBS/ESDIS'
});
```

Обратите внимание на порядок **`{z}/{y}/{x}`**, а не обычный XYZ. Для исторической даты в URL добавляется `YYYY-MM-DD`. Слой научный и сравнительно низкого zoom — это не замена высокодетальной городской спутниковой подложки. Официальные URL и параметры нужно брать из [WMTS capabilities и документации](https://nasa-gibs.github.io/gibs-api-docs/map-library-usage/).

### 4.2. OpenAerialMap — локальные открытые снимки

[OpenAerialMap](https://openaerialmap.org/about/) содержит спутниковые/UAV/аэрофото под CC BY 4.0, но покрытие фрагментарное. Условия требуют атрибуцию Open Imagery Network contributors и просят связаться при использовании API/imagery services сверх reasonable use.

Техническое ограничение: 26.11.2026 API каталога отвечал `Access-Control-Allow-Origin: https://map.openaerialmap.org`, то есть ваш Pages-домен не сможет динамически искать снимки напрямую. Рабочие варианты без backend:

- заранее найти конкретный TMS и жёстко прописать его URL;
- получать metadata на этапе сборки и сохранять результат;
- использовать OAM только как каталог для скачивания, а небольшой подготовленный слой разместить отдельно.

### 4.3. Esri World Imagery / MapTiler Satellite

Для высокой детализации проще взять free quota ArcGIS Location Platform или MapTiler. У ArcGIS есть [официальный пример MapLibre World Imagery](https://developers.arcgis.com/maplibre-gl-js/maps/raster-tile-basemaps/display-multiple-basemap-layers/); требуется token и полная динамическая атрибуция поставщиков. У обоих вариантов нужно исключить неожиданный платный overage.

## 5. Динамические данные, которые можно fetch прямо из браузера

| Источник | Данные | Доступ и лимиты | Лицензия / атрибуция | Пригодность |
|---|---|---|---|---|
| **[USGS Earthquake GeoJSON](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php)** | Землетрясения за час/день/7/30 дней | Без ключа; готовый GeoJSON; обновление до раза в минуту; CORS `*` | Данные правительства США; указывать USGS | **Идеальный live-слой для MapLibre** |
| **[NASA EONET v3](https://eonet.gsfc.nasa.gov/docs/v3)** | Пожары, штормы, вулканы, ледники, наводнения и другие natural events | Без ключа; есть `/events/geojson`; bbox/date/category filters; CORS `*` | NASA и исходные источники события | **Очень удобный глобальный event layer** |
| **[RainViewer Weather Maps API](https://www.rainviewer.com/api.html)** | Радар осадков, кадры за последние 2 часа | Без ключа; personal/educational/small community; с 2026 года z≤7 и 100 requests/IP/min | Видимое `Weather data by RainViewer` | Хороший weather overlay, но низкий max zoom и без SLA |
| **[NASA GIBS](https://nasa-gibs.github.io/gibs-api-docs/)** | Сотни спутниковых raster layers | Без ключа; WMTS; CORS `*` | NASA GIBS/ESDIS и иногда конкретная научная миссия | **Лучший бесплатный научный raster overlay** |
| **[Open-Meteo](https://open-meteo.com/en/terms)** | Прогноз, архив, air quality, marine, flood и др. в JSON | Без ключа; non-commercial: <10 000 calls/day, 5 000/hour, 600/minute | Данные CC BY 4.0, атрибуция Open-Meteo и исходных моделей | Отлично для точек/попапов; это не готовые тайлы |
| **[NASA FIRMS](https://firms.modaps.eosdis.nasa.gov/api/)** | Near-real-time active fire/hotspots, WMS/WFS/CSV | Бесплатный MAP_KEY; лимит окна 10 минут | NASA FIRMS/LANCE и миссия/сенсор | Данные отличные, но ключ нельзя надёжно защитить на статическом сайте |
| **World Bank API** | Социально-экономические значения по странам | Без ключа, CORS `*`, разумный объём запросов | По условиям конкретного dataset | Хорошо для choropleth, геометрии взять отдельно |

### 5.1. USGS — пример без преобразования

USGS уже возвращает `FeatureCollection`, поэтому URL можно сразу передать в MapLibre:

```js
map.addSource('earthquakes', {
  type: 'geojson',
  data: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson',
  cluster: true,
  clusterRadius: 45
});
```

[USGS рекомендует](https://earthquake.usgs.gov/fdsnws/event/1/schemas) для автоматических карт использовать именно real-time GeoJSON feeds, а не постоянно выполнять тяжёлые запросы к каталогу.

### 5.2. NASA EONET

Пример:

```text
https://eonet.gsfc.nasa.gov/api/v3/events/geojson?status=open&days=30
```

Можно фильтровать по `category`, `source`, `bbox`, датам и ограничивать число результатов. Для карты природных событий это один из самых простых источников.

### 5.3. RainViewer

Сначала получить timeline:

```text
https://api.rainviewer.com/public/weather-maps.json
```

Затем собрать raster URL из `host` и `path`:

```text
{host}{path}/256/{z}/{x}/{y}/2/1_1.png
```

В 2026 году бесплатный API оставляет исторические радарные кадры за два часа с шагом 10 минут, max zoom 7 и лимит 100 запросов на IP в минуту. Это годится для обзорной карты, но не для детального локального weather-продукта.

### 5.4. Open-Meteo

Open-Meteo возвращает данные для координат, а не тайлы. Подходящие варианты:

- запрос погоды при клике на карту;
- заранее определённая сетка точек и `circle`/heatmap layer;
- несколько координат в одном запросе вместо запроса на каждую точку;
- кэш в `localStorage` с TTL.

Не строить плотную мировую сетку в браузере: она быстро исчерпает дневной лимит и создаст лишнюю нагрузку.

### 5.5. FIRMS и ключ на фронтенде

FIRMS требует бесплатный `MAP_KEY` для API/WMS/WFS. На чистом Pages его увидит любой посетитель и сможет использовать вашу квоту. Без Workers/backend это допустимо только если NASA явно считает ключ публичным, риск злоупотребления вас устраивает, а карта умеет деградировать после исчерпания лимита. Более безопасный вариант без сервера — обновлять небольшой CSV/GeoJSON на этапе сборки/CI и публиковать snapshot.

## 6. Поиск и геокодинг

### 6.1. OSM Nominatim — только умеренный поиск по кнопке

[Публичная политика Nominatim](https://operations.osmfoundation.org/policies/nominatim/) допускает запросы, инициированные пользователем, для сайтов с умеренной аудиторией при суммарном абсолютном максимуме 1 request/second на приложение. Требуются `Referer`/идентификация и атрибуция OSM.

Запрещены:

- autocomplete;
- систематические запросы по сетке;
- массовое получение POI/индексов;
- регулярный bulk geocoding.

Для простого поля «введите место → нажмите Найти» это возможно; для autocomplete лучше free quota Stadia/MapTiler/Esri.

### 6.2. GeoNames

GeoNames даёт browser-friendly JSON, CORS и бесплатный username. Подходит для поиска городов, ближайших топонимов, часового пояса и простого reverse lookup. Лимит бесплатного API — 10 000 credits/day и 1 000/hour на приложение. Username виден в URL, поэтому выставить мониторинг и не полагаться на сервис как на единственный источник.

## 7. Источники, которые не стоит ставить в основу

| Источник/подход | Почему не рекомендован для этого сценария |
|---|---|
| `tile.openstreetmap.org` как единственная production-подложка | Нет SLA/квоты, community-funded, возможна блокировка; жёсткая политика к bulk/prefetch |
| Public Overpass API как runtime-источник всех POI | Тяжёлые запросы, общая инфраструктура, нестабильное время ответа; лучше один раз выгрузить subset |
| GADM без отдельной проверки | Бесплатность ориентирована на academic/non-commercial; публичная раздача исходного GeoJSON может считаться redistribution и требует внимательного чтения лицензии |
| Старые бесплатные Stamen tile URLs | Старый бесплатный хостинг прекращён; актуальные стили предоставляются через Stadia Maps |
| OpenTopoMap/CyclOSM/public demo tiles без явной usage policy | Открытый стиль/данные не гарантируют право нагружать конкретный публичный сервер |
| Случайные GitHub `raw` GeoJSON | Нет гарантий происхождения, лицензии, схемы, CORS и стабильности URL |
| Любой приватный API key в JS | Секрет неизбежно раскрывается; Cloudflare Pages environment variables не делают клиентский bundle секретным |
| Один огромный GeoJSON | Полный download, parsing и indexing в браузере; плохая мобильная производительность |
| PMTiles на Pages без проверки Range | Формат требует корректных `206`/`Content-Range`; плюс один файл ограничен 25 MiB |

## 8. Практическая архитектура для Cloudflare Pages

### Вариант A — рекомендуемый MVP

- OpenFreeMap как base style;
- `data/*.geojson` размером желательно до нескольких мегабайт каждый;
- отдельные слои по теме/региону, загружаемые только при включении;
- live API только для реально динамических данных;
- все атрибуции всегда видимы в MapLibre AttributionControl;
- приложение работает даже при отказе внешнего overlay.

### Вариант B — тематическая мировая карта

- Natural Earth 110m/50m для z0–z4;
- geoBoundaries или Overture divisions для выбранных регионов;
- GeoNames/Wikidata как заранее собранные точки;
- OpenFreeMap включается на z5+;
- country-level показатели World Bank/OWID соединяются по ISO-коду в браузере.

### Вариант C — природные события

- OpenFreeMap;
- NASA EONET для текущих событий;
- USGS для землетрясений;
- RainViewer для осадков;
- NASA GIBS для спутникового контекста;
- Mapterhorn для 3D terrain.

### Оптимизация локальных данных

1. Удалить ненужные свойства.
2. Упростить геометрию под реальный zoom.
3. Разбить данные по регионам/темам.
4. Для границ рассмотреть TopoJSON; MapLibre напрямую его не читает, поэтому конвертировать в GeoJSON при сборке или один раз при загрузке.
5. Для точек включить `cluster: true`.
6. Не загружать слой, пока пользователь его не включил.
7. Хранить рядом `LICENSES.md`/`ATTRIBUTION.md` и дату snapshot.

## 9. Проверка CORS 26.11.2026

Ниже — фактическая проверка HTTP-заголовков прямых URL. Это состояние на дату отчёта, не гарантия на будущее.

| Endpoint | Результат |
|---|---|
| OpenFreeMap style | `Access-Control-Allow-Origin: *` |
| OSM raster tile | `Access-Control-Allow-Origin: *` |
| USGS Earthquake GeoJSON | `Access-Control-Allow-Origin: *`, cache 60 s |
| NASA EONET GeoJSON | `Access-Control-Allow-Origin: *` |
| RainViewer timeline | `Access-Control-Allow-Origin: *` |
| NASA GIBS WMTS | `Access-Control-Allow-Origin: *` |
| Mapterhorn TileJSON | `Access-Control-Allow-Origin: *` |
| geoBoundaries API | `Access-Control-Allow-Origin: *` |
| GeoNames JSON API | `Access-Control-Allow-Origin: *` |
| Eurostat GISCO API | `Access-Control-Allow-Origin: *` |
| World Bank API | `Access-Control-Allow-Origin: *` |
| Wikidata `query.wikidata.org` | `Access-Control-Allow-Origin: *` |
| Wikidata `query-next.wikidata.org` | CORS-заголовок не получен — не использовать из браузера без повторной проверки |
| OpenAerialMap catalog API | Разрешён только `https://map.openaerialmap.org` — runtime fetch с вашего домена заблокируется |

## 10. Итоговый рейтинг

### Базовая карта

1. **OpenFreeMap** — лучший баланс свободы, отсутствия ключа и простоты.
2. **Stadia Maps Free** — лучший резерв для строго некоммерческого проекта.
3. **MapTiler Free** — если нужны satellite, editor, geocoding и удобная единая платформа.
4. **ArcGIS Location Platform** — если критична World Imagery и устраивает учёт free quota/overage.
5. **OSM Standard** — только небольшой трафик или прототип.

### Границы и локальные данные

1. **Natural Earth** — мир и страны на малых zoom.
2. **geoBoundaries `gbOpen`** — административные уровни.
3. **OSM/Geofabrik** — максимальная детализация после фильтрации.
4. **Overture** — здания, POI и транспорт с удобным bbox download.
5. **GeoNames + Wikidata** — подписи и тематические точки.

### Live layers

1. **USGS Earthquakes** — самый готовый GeoJSON.
2. **NASA EONET** — природные события.
3. **NASA GIBS** — научные спутниковые слои.
4. **RainViewer** — обзорный радар осадков.
5. **Open-Meteo** — значения в точке/небольшой сетке.

### Рельеф

1. **Mapterhorn**.
2. **AWS Terrain Tiles / Mapzen** как fallback.

## 11. Что нужно выбрать дальше

Для следующего шага достаточно определить:

1. географию проекта — весь мир, одна страна, один город;
2. тему — POI, культура, недвижимость, статистика, природа, погода, история и т. д.;
3. ожидаемый трафик;
4. нужен ли спутник и 3D;
5. данные должны быть live или допустим snapshot при каждой сборке.

После этого можно сузить список до 3–5 источников, составить точные строки атрибуции и подготовить рабочий `style.json`/конфигурацию MapLibre.
