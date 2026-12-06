# Результаты прогонов

Каталог `results/<run-id>/` содержит результаты одного запуска:

```text
<run-id>/
├── UC01/
│   ├── UC01.jtl
│   ├── UC01.log
│   └── html/index.html
├── UC02/
├── UC03/
├── generator.csv
├── summary.json
└── summary.md
```

- `*.jtl` и `*.log` исключены из Git из-за размера и возможных чувствительных данных.
- `html/` содержит сгенерированный JMeter HTML-отчёт.
- `summary.json` и `summary.md` создаются `scripts/summarize_results.py`.
- `generator.csv` создаётся при запуске с `-MonitorGenerator`.
- В Git публикуются сводки, графики и при необходимости отдельные обезличенные фрагменты результатов.

## Расчёт сводки

```powershell
python scripts\summarize_results.py --run-dir results\<run-id> --warmup 60 --cooldown 30
```

`--warmup` и `--cooldown` задаются в секундах и исключают ramp-up/ramp-down из анализа.

## Важно

- Не использовать невалидные прогоны в итоговых выводах.
- Не усреднять перцентили разных запусков.
- Учитывать, что JMeter Backend Listener может передавать аномальные parent samples в момент остановки; итоговые метрики брать из JTL.
- Секреты, JWT и тестовые пароли в results не сохраняются.
