"""Лабораторная 13. Только синтетические записи, никаких сетевых запросов."""
import csv
import json
import random
from pathlib import Path
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import precision_score, recall_score, confusion_matrix

ROOT = Path(__file__).resolve().parent
FEATURES = ['failed_logins', 'unusual_connections', 'data_transfer']


def generate_events(seed):
    """1000 событий. Признаки — сводка активности пользователя за сеанс.
    Последние 150 записей: подбор пароля → сканирование → передача данных.
    Счётчики этой цепочки накапливаются, поэтому риск растёт.
    """
    rng = random.Random(seed)
    events = []
    for i in range(1000):
        attack = i >= 850
        user = f'user_{rng.randint(1, 10):02}' if not attack else 'user_07'
        kind = rng.choice(['Вход', 'Доступ к файлу', 'Веб-запрос', 'DNS-запрос', 'Ошибка входа'])
        failed, connections, mb = rng.randint(0, 2), rng.randint(0, 3), rng.uniform(0, 60)
        if 850 <= i < 900:
            kind = 'Подбор пароля'
            failed = i - 849
        elif 900 <= i < 950:
            kind = 'Сканирование портов'
            failed, connections = 50, i - 899
        elif i >= 950:
            kind = 'Необычная передача'
            failed, connections, mb = 50, 50, (i - 949) * rng.uniform(25, 35)
        elif i % 100 == 0:
            # Легитимная резервная копия: большой объём сам по себе не атака.
            kind, mb = 'Резервная копия', rng.uniform(700, 1200)
        events.append(dict(id=i + 1, user=user, server=f'SRV-{rng.randint(1, 5):02}',
                           kind=kind, failed_logins=failed, unusual_connections=connections,
                           data_transfer=round(mb, 1), actual=int(attack)))
    return events


def features(events):
    # Истинная метка и название события НЕ передаются модели.
    return [[event[name] for name in FEATURES] for event in events]


def risk_score(event):
    # Переводим разные единицы измерения в диапазон 0–1.
    failed = min(event['failed_logins'] / 10, 1)
    connections = min(event['unusual_connections'] / 20, 1)
    transfer = min(event['data_transfer'] / 1000, 1)
    return round(0.3 * failed + 0.4 * connections + 0.3 * transfer, 3)


def risk_level(score):
    # Границы задания пересекаются; 0.3 относится к Medium, 0.7 — к High.
    return 'High' if score >= 0.7 else 'Medium' if score >= 0.3 else 'Low'


def main():
    # Отдельный учебный прогон для обучения; основной прогон модель не видела.
    training = generate_events(42)
    events = generate_events(2026)
    model = RandomForestClassifier(n_estimators=60, max_depth=5, random_state=42)
    model.fit(features(training), [e['actual'] for e in training])
    predictions = model.predict(features(events))
    for event, prediction in zip(events, predictions):
        event['prediction'] = int(prediction)
        event['risk'] = risk_score(event)
        event['level'] = risk_level(event['risk'])
        event['alert'] = event['level'] == 'High'
    actual = [e['actual'] for e in events]
    report = dict(events=events, metrics=dict(
        precision=round(precision_score(actual, predictions, zero_division=0), 4),
        recall=round(recall_score(actual, predictions, zero_division=0), 4),
        confusion=confusion_matrix(actual, predictions, labels=[0, 1]).tolist()),
        importance=dict(zip(FEATURES, model.feature_importances_.tolist())))
    out = ROOT / 'output'
    out.mkdir(exist_ok=True)
    for name, rows in [('events', events), ('alerts', [e for e in events if e['alert']])]:
        with (out / f'{name}.csv').open('w', encoding='utf-8-sig', newline='') as file:
            writer = csv.DictWriter(file, fieldnames=list(events[0]))
            writer.writeheader()
            writer.writerows(rows)
    # JS вместо fetch: готовый интерфейс работает даже при открытии двойным кликом.
    (ROOT / 'data.js').write_text('window.LAB_DATA = ' + json.dumps(report, ensure_ascii=False) + ';', encoding='utf-8')
    print(f'Events: {len(events)} | Alerts: {sum(e["alert"] for e in events)}')
    print(report['metrics'])
    print('Done. Open index.html')


if __name__ == '__main__':
    main()
