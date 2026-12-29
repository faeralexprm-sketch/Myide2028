---
name: recursive-cloud-architect
version: 1.0.0
description: Облачный рекурсивный синтез L0-L3 (Prometheus Infinity + PRM-Lab Antigravity) с Human-in-the-Loop и Fail-Closed аудитом.
---

# Recursive Cloud Architect

## Назначение
Выполняет пошаговую рекурсивную декомпозицию и генерацию артефактов (`L0 CORE` → `L1 INTEGRATE` → `L2 HARDEN` → `L3 FINALIZE`) строго через защищённый серверный контур и адаптер `PRM-Lab`.

## Контракт безопасности
- Не использует небезопасные клиенты и не хранит приватные ключи провайдеров в браузере.
- Перед каждым уровнем и при пробуждении отложенного выполнения (`DelaySkills`) запрашивает подтверждение оператора (Human-in-the-Loop).
- Возвращает в оркестратор: `task_id`, `status`, `key_fingerprint` (`sha256[:8]`) и артефакты в виртуальной файловой системе.
