# AOS Load Testing

Проект нагрузочного тестирования локально развёрнутого Advantage Online Shopping (AOS).

Репозиторий: <https://github.com/MousePos/LoadFinalTask>

## Назначение

Репозиторий содержит:

- методику нагрузочного тестирования;
- результаты исследования REST API;
- три отлаженных сценария Apache JMeter с датапулами;
- воспроизводимые скрипты подготовки и очистки тестовых данных;
- конфигурацию мониторинга InfluxDB + Telegraf + Grafana;
- итоговые отчёты и результаты прогонов.

## Стенд

| Компонент | Версия / размещение |
|---|---|
| Host | Windows 10 IoT Enterprise LTSC 21H2 |
| WSL | WSL2, Ubuntu 26.04.1 LTS |
| Docker Engine | 29.10.1 |
| Docker Compose | v5.8.1 |
| AOS | `advantageonlineshopping/*:latest`, API 3.3-SNAPSHOT |
| JMeter | Apache JMeter 5.6.3, Windows |
| Java | OpenJDK 21.0.13.1 LTS |
| InfluxDB | 1.8.10 |
| Telegraf | 1.30 |
| Grafana | 11.2.0 |

AOS расположен в WSL2:

```text
~/projects/account-service/Nimbus_aos/aos_all_in_one
```

## Структура

```text
.
├── README.md
├── .gitignore
├── docs/
│   ├── api-research.md
│   ├── environment-check.md
│   ├── test-methodology.md
│   └── test-report.md
├── jmeter/
│   ├── UC01_view_catalog.jmx
│   ├── UC02_view_product.jmx
│   ├── UC03_add_to_cart.jmx
│   └── data/
│       ├── categories.csv
│       ├── products.csv
│       ├── users.example.csv
│       └── users.local.csv
├── monitoring/
│   ├── docker-compose.yml
│   ├── .env.example
│   ├── grafana/
│   └── telegraf/
├── results/
└── scripts/
    ├── build_charts.py
    ├── cleanup_test_data.py
    ├── collect_run_metrics.py
    ├── keep-awake.ps1
    ├── prepare_test_data.py
    ├── record_generator.ps1
    ├── run_profile.ps1
    ├── run_scenario.ps1
    ├── setup_monitoring.py
    └── summarize_results.py
```

Файлы `jmeter/data/users.local.csv` и `monitoring/.env` исключены из Git.

## Требования

- Работающий Docker Engine в Ubuntu WSL2.
- Запущенные контейнеры AOS.
- Apache JMeter 5.6.3.
- JDK 17 или 21.
- Python 3.
- PowerShell 5.1 или новее.
- Свободные порты `8080`, `8081`, `5432`, `3000`, `8086`.

## Запуск AOS

AOS уже развёрнут. Проверка:

```bash
cd ~/projects/account-service/Nimbus_aos/aos_all_in_one
docker compose ps
```

При необходимости запуска:

```bash
./startup.sh
```

Docker volume с PostgreSQL не удалять.

## Подготовка тестовых данных

Из корня проекта:

```powershell
python scripts\prepare_test_data.py --users 20
```

Скрипт:

- получает реальные категории и товары из AOS;
- оставляет только товары с цветом в наличии;
- записывает `jmeter/data/categories.csv` и `products.csv`;
- создаёт ограниченный пул пользователей в `jmeter/data/users.local.csv`;
- не выводит пароли;
- при повторном запуске не создаёт уже существующих пользователей;
- не публикует реальные учётные данные.

Параметры:

```text
--users N          желаемый размер локального пула
--prefix PREFIX    префикс логинов
--catalog-only     обновить только каталог
```

## JMeter-сценарии

| Файл | Главная транзакция | Профиль |
|---|---|---|
| `jmeter/UC01_view_catalog.jmx` | `_UC01_Просмотр_каталога` | 50% |
| `jmeter/UC02_view_product.jmx` | `_UC02_Просмотр_карточки_товара` | 35% |
| `jmeter/UC03_add_to_cart.jmx` | `_UC03_Добавление_товара_в_корзину` | 15% |

В каждом сценарии:

- одна главная транзакция;
- пронумерованные вложенные транзакции;
- CSV-датапулы;
- JSON extractors;
- проверки HTTP-кодов и содержимого;
- проверки логина, создания сущности и завершения;
- очистка корзины;
- Backend Listener для InfluxDB.

Для сохранения профиля каждый ВС выполняет не более `tpmPerUser` главных транзакций в минуту. Значение по умолчанию — 12. Пауза выполняется перед главной транзакцией и не входит в её время ответа.

Параметры `ThinkMin` и `ThinkRange` задают дополнительную паузу перед каждым HTTP-шагом. По умолчанию они равны нулю: для смешанного профиля достаточно pacing на границе транзакции.

## Запуск JMeter

JMeter в проекте не копируется. Используется установленный:

```text
C:\apache-jmeter-5.6.3\bin\jmeter.bat
```

Путь можно переопределить переменной окружения `JMETER_BIN`.

Из-за локальной политики PowerShell скрипты запускаются так:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\run_scenario.ps1 `
  -Scenario UC01 -Users 1 -Duration 30 -Ramp 1 -TpmPerUser 12
```

Параметры `run_scenario.ps1`:

```text
-Scenario UC01|UC02|UC03
-Users N
-Duration seconds
-Ramp seconds
-ThinkMin ms
-ThinkRange ms
-TpmPerUser N
-RunId string
-InfluxUrl URL
-MonitorGenerator
-Force
```

Для ступенчатых и длительных тестов используйте `-MonitorGenerator`: в каталог прогона будет записан `generator.csv` с загрузкой CPU Windows и Java-процессов JMeter.

Смешанный профиль:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\run_profile.ps1 `
  -Users 10 -Duration 300 -Ramp 30 -TpmPerUser 12 -RunId baseline-01
```

Распределение ВС рассчитывается из `50/35/15`; для 10 ВС используются 5 / 4 / 1.

Рекомендуемая последовательность:

```text
Smoke -> Baseline 20 ВС -> ступени по TPM -> подтверждение максимума -> 90 минут стабильности
```

Минимальный размер выборки для точного профиля — 20 ВС: 10 / 7 / 3. Для коротких smoke-проверок допустимо 6 ВС: 3 / 2 / 1, но распределение будет грубее.

Воспроизведение максимальной ступени:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\run_profile.ps1 `
  -Users 26 -Uc01Users 12 -Uc02Users 8 -Uc03Users 6 `
  -Uc01Tpm 150 -Uc02Tpm 158 -Uc03Tpm 90 `
  -Duration 300 -Ramp 30 -RunId capacity-60tps-repro -MonitorGenerator
```

Воспроизведение soak-теста:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\run_profile.ps1 `
  -Users 20 -Duration 5700 -Ramp 120 -TpmPerUser 120 `
  -RunId stability-90min-repro -MonitorGenerator
```

После прогонов:

```powershell
python scripts\summarize_results.py --run-dir results\capacity-60tps-repro --warmup 30 --cooldown 20
python scripts\collect_run_metrics.py --run-dir results\capacity-60tps-repro
```

Длительный тест нельзя запускать при включённом сне Windows. Временная блокировка сна без изменения системных настроек:

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\keep-awake.ps1 -Hours 3
```

## Результаты

Каждый прогон сохраняется в:

```text
results/<run-id>/UCxx/
├── UCxx.jtl
├── UCxx.log
└── html/index.html
```

Сводка:

```powershell
python scripts\summarize_results.py --run-dir results\<run-id> --warmup 60 --cooldown 30
```

Создаются:

- `summary.json`;
- `summary.md`.

Перцентили рассчитываются по сырым выборкам JTL.

Ресурсные метрики из InfluxDB:

```powershell
python scripts\collect_run_metrics.py --run-dir results\<run-id>
```

Создаются `resources.json` и `resources.md`.

CPU контейнеров в Telegraf/Docker выражается в процентах одного ядра: `100%` соответствует полному использованию одного CPU, а не всего 12-ядерного WSL2.

## Мониторинг

Первый запуск:

```powershell
python scripts\setup_monitoring.py
wsl.exe -d Ubuntu -- docker compose --project-directory /mnt/c/Projects/OpenCodeProjects/FinalProject/monitoring --env-file /mnt/c/Projects/OpenCodeProjects/FinalProject/monitoring/.env -f /mnt/c/Projects/OpenCodeProjects/FinalProject/monitoring/docker-compose.yml up -d
```

Путь к проекту при необходимости заменить на фактический.

Интерфейсы:

- Grafana: `http://localhost:3000`, дашборд `AOS Load Testing`;
- InfluxDB: `http://localhost:8086`, базы `jmeter` и `telegraf`.

Логин Grafana — `admin`. Пароль находится только в `monitoring/.env`.

Проверка:

```bash
docker ps --filter name=aos_
docker logs --tail 100 aos_telegraf
docker exec aos_influxdb influx -database telegraf -execute 'SHOW MEASUREMENTS'
```

Остановка:

```powershell
wsl.exe -d Ubuntu -- docker compose --project-directory /mnt/c/Projects/OpenCodeProjects/FinalProject/monitoring --env-file /mnt/c/Projects/OpenCodeProjects/FinalProject/monitoring/.env -f /mnt/c/Projects/OpenCodeProjects/FinalProject/monitoring/docker-compose.yml down
```

Остановка мониторинга не удаляет данные AOS.

## Очистка корзин

```powershell
wsl.exe -d Ubuntu -- python3 /mnt/c/Projects/OpenCodeProjects/FinalProject/scripts/cleanup_test_data.py --carts
```

## Административное удаление пользователей

Пользователь с ролью `USER` не может безвозвратно удалить себя через API. Для очистки нужен администратор AOS.

Переменные окружения:

```text
AOS_ADMIN_LOGIN
AOS_ADMIN_EMAIL
AOS_ADMIN_PASSWORD
```

Команда:

```powershell
wsl.exe -d Ubuntu -- python3 /mnt/c/Projects/OpenCodeProjects/FinalProject/scripts/cleanup_test_data.py --admin-delete --extra-id 314374227
```

`--extra-id` удаляет временный аккаунт, созданный при исследовании API и не входящий в локальный пул.

Секреты администратора не должны попадать в Git, логи или отчёт.

## Секреты

В Git не включаются:

- `jmeter/data/users.local.csv`;
- `monitoring/.env`;
- JWT;
- пароли;
- `.env_private`;
- сырые JTL и логи.

Перед публикацией проверить:

```powershell
git status --ignored
Select-String -Path .\**\*.md -Pattern 'eyJ|password\s*[:=]\s*[^<]'
```

## Известные особенности AOS

- Logout не отзывает ранее выданный JWT.
- Запрос без `Authorization` к корзине возвращает `500`, а не `401`.
- Безвозвратное удаление пользователя доступно только администратору.
- В категориях ID товара называется `id`, в карточке и корзине — `productId`.
- Healthcheck PostgreSQL выполняется раз в 4 минуты.
- После изменения IP WSL2 может потребоваться повторный `startup.sh`.

Подробности: `docs/api-research.md`.

## Итоговые результаты

- Baseline: 4,00 TPS, p95 289 мс, 0 ошибок.
- Максимальная валидная нагрузка: **53,14 TPS**, p95 1028 мс, 0 ошибок.
- 90-минутный тест: **39,84 TPS**, p95 430 мс, 0 ошибок, 91 минута стабильной фазы.
- Перезапусков контейнеров не было.
- Основное узкое место — PostgreSQL и операции корзины.

Подробности: [docs/test-report.md](docs/test-report.md).

## Статус

- [x] AOS развёрнут и проверен после перезапуска.
- [x] Исследованы Account, Catalog и Order API.
- [x] Подготовлена методика.
- [x] Созданы три JMeter-сценария.
- [x] Подготовлены датапулы и пул пользователей.
- [x] Развёрнут мониторинг.
- [x] Пройдены smoke-прогоны без ошибок.
- [x] Baseline.
- [x] Поиск максимальной производительности.
- [x] 90-минутный тест стабильности.
- [x] Итоговый отчёт.
- [x] Корзины тестовых пользователей очищены.
- [ ] Административное удаление аккаунтов — не выполнено: административные учётные данные недоступны. Аккаунты остаются только в локальной БД.
- [x] Публикация на GitHub: <https://github.com/MousePos/LoadFinalTask>.
