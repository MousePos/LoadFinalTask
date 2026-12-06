# Мониторинг AOS Load Testing

Стек:

- InfluxDB 1.8.10 — база `jmeter` для JMeter и `telegraf` для инфраструктуры;
- Telegraf 1.30 — CPU, RAM, disk, diskio, net, Docker, PostgreSQL, health-check;
- Grafana 11.2.0 — дашборд `AOS Load Testing`.

## Первый запуск

Из корня проекта в Windows:

```powershell
python scripts\setup_monitoring.py
```

Скрипт:

- создаёт `monitoring/.env`;
- генерирует локальные пароли;
- создаёт или обновляет PostgreSQL-роль `telegraf_ro` с правами `pg_monitor`;
- записывает GID Docker socket для доступа Telegraf к Docker API.

`monitoring/.env` исключён из Git.

Запуск из WSL:

```bash
cd /mnt/c/Projects/OpenCodeProjects/FinalProject/monitoring
docker compose --env-file .env up -d
```

## Проверка

```bash
docker ps --filter name=aos_
docker logs --tail 100 aos_telegraf
docker exec aos_influxdb influx -execute 'SHOW DATABASES'
docker exec aos_influxdb influx -database telegraf -execute 'SHOW MEASUREMENTS'
docker exec aos_influxdb influx -database jmeter -execute 'SHOW MEASUREMENTS'
```

Ожидаемые измерения JMeter: `jmeter`, `events`.

Ожидаемые измерения Telegraf:

```text
aos_main_health
aos_account_health
cpu
disk
diskio
docker
docker_container_*
mem
net
postgresql
processes
swap
system
```

Grafana:

```text
http://localhost:3000
admin / пароль из monitoring/.env
```

## Остановка

```bash
cd /mnt/c/Projects/OpenCodeProjects/FinalProject/monitoring
docker compose --env-file .env down
```

Команда не удаляет Docker volume AOS.

## Особенности

- InfluxDB слушает только `127.0.0.1:8086`; JMeter в Windows обращается через `localhost`.
- Grafana слушает только `127.0.0.1:3000`.
- InfluxDB 1.8 не использует пароль, поэтому порт ограничен loopback. Стек предназначен только для локального тестового стенда.
- Telegraf запускается с entrypoint-пользователем `telegraf`, поэтому GID Docker socket добавляется через `group_add`.
- При изменении GID `/var/run/docker.sock` повторить `python scripts\setup_monitoring.py`.
- При ошибке Docker Hub `429 Too Many Requests` отключить VPN и повторить загрузку образов.
- JMeter Backend Listener может присылать аномальные значения `avg`/`min` для незавершённых parent samples в момент остановки теста. Для отчёта используются JTL и перцентили; дашборд показывает p95 и счётчики.
