# Проверка окружения AOS

Дата проверки: 2026-12-06, часовой пояс `UTC+03:00`.

## 1. Стенд

| Компонент | Фактическое значение |
|---|---|
| Host OS | Windows 10 IoT Enterprise LTSC 21H2 |
| WSL | WSL 2 |
| Linux | Ubuntu 26.04.1 LTS |
| Ядро | Linux 6.18.58.1-microsoft-standard-WSL2, x86_64 |
| Docker Engine | 29.10.1 |
| Docker Compose | v5.8.1 |
| Доступные ресурсы WSL | 12 CPU, 7,7 ГиБ RAM, 2 ГиБ swap |
| Java для JMeter | OpenJDK 21.0.13.1 LTS |
| JMeter | Apache JMeter 5.6.3 |
| AOS REST API | 3.3-SNAPSHOT (по Swagger Catalog, Order и Account) |

Docker Desktop не используется. Docker Engine работает непосредственно в Ubuntu под WSL2.

## 2. Контейнеры до перезапуска

Проверка `docker compose ps` показала:

| Контейнер | Статус | Порты |
|---|---|---|
| `postgresql` | `Up (healthy)` | `5432:5432` |
| `tomcat_6` | `Up (healthy)` | `8080:8080` |
| `tomcat_account` | `Up (healthy)` | `8081:8080` |

Используемые локальные образы `latest`:

| Образ | Локальный image ID |
|---|---|
| `advantageonlineshopping/aos-postgres:latest` | `sha256:2b9ae85171265d81ee75b28659a992e837cfc539a2fc8b0c19b276c52db10eb1` |
| `advantageonlineshopping/aos-main-app:latest` | `sha256:555530855ceb258ae531154d33f05dd7fa0128cf3bd4fd13c9040bdf63b9c497` |
| `advantageonlineshopping/aos-accountservice:latest` | `sha256:b084b52cc733ff9d329a606f2cca45c58072c671ca620e2fbd08120fb09afc3c` |

## 3. Перезапуск

Выполнена команда:

```bash
docker compose restart
```

Все три контейнера были перезапущены без пересоздания и без удаления Docker volume базы данных.

PostgreSQL сразу писал в лог `database system is ready to accept connections`, но его healthcheck выполняется с интервалом 4 минуты. Поэтому контейнер некоторое время находился в состоянии `health: starting` при `FailingStreak=0`. После плановой проверки он перешёл в `healthy`.

Итоговое состояние после перезапуска:

| Контейнер | Состояние | Health | RestartCount |
|---|---|---|---:|
| `postgresql` | `running` | `healthy` | 0 |
| `tomcat_6` | `running` | `healthy` | 0 |
| `tomcat_account` | `running` | `healthy` | 0 |

`RestartCount=0` относится к жизненному циклу контейнера после команды `restart`; контейнеры не пересоздавались.

## 4. Проверки после перезапуска

| Проверка | Результат |
|---|---|
| `GET http://localhost:8080/` | HTTP 200 |
| `GET /accountservice/accountrest/api/v1/health-check` | HTTP 200, тело `"Success"` |
| `GET http://localhost:8080/catalog/v2/api-docs` | HTTP 200 |
| `GET http://localhost:8080/order/v2/api-docs` | HTTP 200 |
| `GET http://localhost:8081/accountservice/accountrest/v2/api-docs` | HTTP 200 |

После выполнения API-проверок все контейнеры оставались в состоянии `running/healthy`.

## 5. Ресурсы после проверки

Показатели `docker stats --no-stream` при отсутствии нагрузки:

| Контейнер | CPU | RAM | PIDs |
|---|---:|---:|---:|
| `tomcat_6` | около 4% | около 776 МиБ | 58 |
| `tomcat_account` | около 4% | около 599 МиБ | 59 |
| `postgresql` | 0% | около 60 МиБ | 7 |

Значения являются разовым снимком, а не результатом нагрузочного теста.

## 6. Наблюдения по журналам

В журналах присутствуют известные предупреждения и сообщения, которые не привели к отказу проверенных функций:

- Compose предупреждает об устаревшем поле `version` в `docker-compose.yml`;
- Tomcat не смог применить устаревшие свойства коннектора `maxSpareThreads` и `compressableMimeType`;
- Spring сообщает, что `spring.jpa.open-in-view` включён;
- основной сервис пишет предупреждение Hibernate о `createClob()` и составном ключе;
- в основном приложении отсутствует реализация логирования Log4j2, используется SimpleLogger;
- CEF-фильтр пишет `Incorrect cefData` для запросов Swagger, несмотря на успешный HTTP-ответ;
- PostgreSQL при первичной инициализации ранее писал ошибки отсутствия `databasechangeloglock`; после инициализации база запускается нормально.

Технические ошибки, специально вызванные проверками API, описаны в `docs/api-research.md` и не являются отказами стенда.

## 7. Мониторинг

Дополнительно развёрнут отдельный Compose-проект:

| Компонент | Версия | Состояние |
|---|---|---|
| InfluxDB | 1.8.10 | healthy |
| Grafana | 11.2.0 | отвечает HTTP 200 |
| Telegraf | 1.30 | работает |

Проверено:

- JMeter Backend Listener передаёт измерения в базу `jmeter`;
- Telegraf пишет в базу `telegraf`;
- собираются CPU, RAM, disk, diskio, net, Docker containers, PostgreSQL и health-проверки;
- дашборд `AOS Load Testing` загружен в Grafana через provisioning;
- источники данных `JMeter InfluxDB` и `AOS Infrastructure` доступны.

Docker Hub первоначально вернул `429 Too Many Requests` из-за VPN. После отключения VPN образы загрузились без ошибок.

## 8. Ограничения

- Полный перезапуск WSL и проверка автоматического обновления IP в `startup.sh` в рамках этого этапа не выполнялись.
- JMeter, AOS и будущий мониторинг будут работать на одной физической машине. Windows-JMeter обращается к опубликованным портам WSL2 через `localhost`.
- Поэтому результаты нагрузочных тестов будут характеризовать данный стенд, а не производительность production-среды.
- Доступность после `docker compose restart` подтверждена. Доступность в течение 90 минут будет проверяться отдельным длительным тестом.
