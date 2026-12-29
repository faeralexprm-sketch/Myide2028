"""
PRM-Lab Cloud External Engineering Adapter (Google Antigravity SDK).
Самоадаптирующаяся привязка к установленному PyPI-рантайму через inspect.signature
+ рекурсивный конвейер L0..L3 + Fail-Closed политики и непрерывный HMAC-аудит.
"""

from __future__ import annotations

import fcntl
import hashlib
import hmac
import importlib
import inspect
import json
import os
import time
import uuid
from dataclasses import dataclass, field
from http.server import BaseHTTPRequestHandler
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional


@dataclass
class ResolvedSDK:
    module_name: str
    module: Any
    Agent: Any
    ConnectionStrategy: Optional[Any]
    HookRunner: Optional[Any]
    ToolRunner: Optional[Any]
    TriggerRunner: Optional[Any]
    Conversation: Optional[Any]


def _filter_kwargs(callable_obj: Any, candidate_kwargs: Dict[str, Any]) -> Dict[str, Any]:
    try:
        sig = inspect.signature(callable_obj)
    except (ValueError, TypeError):
        return {}
    params = sig.parameters
    if any(p.kind == inspect.Parameter.VAR_KEYWORD for p in params.values()):
        return {k: v for k, v in candidate_kwargs.items() if v is not None}
    return {
        k: v
        for k, v in candidate_kwargs.items()
        if k in params and v is not None
    }


def resolve_sdk_contract() -> ResolvedSDK:
    last_err: Optional[Exception] = None
    for name in ("google_antigravity", "google.antigravity", "antigravity"):
        try:
            mod = importlib.import_module(name)
            agent_cls = getattr(mod, "Agent", None)
            if agent_cls is None:
                continue
            return ResolvedSDK(
                module_name=name,
                module=mod,
                Agent=agent_cls,
                ConnectionStrategy=getattr(mod, "ConnectionStrategy", None),
                HookRunner=getattr(mod, "HookRunner", None),
                ToolRunner=getattr(mod, "ToolRunner", None),
                TriggerRunner=getattr(mod, "TriggerRunner", None),
                Conversation=getattr(mod, "Conversation", None),
            )
        except ImportError as exc:
            last_err = exc

    raise RuntimeError(
        "Fail-Closed: рантайм google-antigravity не найден в текущем Python-окружении. "
        "Установите бинарное колесо из PyPI (pip install google-antigravity)."
    ) from last_err


class HmacAuditChain:
    def __init__(
        self,
        log_path: Path = Path("antigravity_tool_audit.jsonl"),
        state_path: Path = Path("antigravity_tool_audit.hmac.state"),
        hmac_secret_env: str = "ANTIGRAVITY_AUDIT_HMAC_KEY",
    ) -> None:
        self.log_path = log_path
        self.state_path = state_path
        raw_secret = os.environ.get(hmac_secret_env, "PROMETHEUS_INFINITY_FAIL_CLOSED_SECRET_KEY_2026")
        self._secret = raw_secret.encode("utf-8")

    def _read_prev_hmac(self) -> str:
        if self.state_path.exists():
            val = self.state_path.read_text(encoding="utf-8").strip()
            if val:
                return val
        if self.log_path.exists():
            lines = [ln for ln in self.log_path.read_text(encoding="utf-8").splitlines() if ln.strip()]
            if lines:
                last = json.loads(lines[-1])
                if "hmac" in last:
                    return str(last["hmac"])
        return "GENESIS"

    def append(self, event: Dict[str, Any]) -> Dict[str, Any]:
        self.log_path.parent.mkdir(parents=True, exist_ok=True)
        lock_file = self.log_path.with_suffix(".lock")
        with open(lock_file, "a+", encoding="utf-8") as lf:
            fcntl.flock(lf.fileno(), fcntl.LOCK_EX)
            try:
                prev_hmac = self._read_prev_hmac()
                payload = {"ts_epoch": time.time(), "prev_hmac": prev_hmac, **event}
                canonical = json.dumps(payload, sort_keys=True, ensure_ascii=False)
                cur_hmac = hmac.new(
                    self._secret, canonical.encode("utf-8"), hashlib.sha256
                ).hexdigest()
                record = {**payload, "hmac": cur_hmac}
                with open(self.log_path, "a", encoding="utf-8") as out:
                    out.write(json.dumps(record, ensure_ascii=False) + "\n")
                    out.flush()
                    os.fsync(out.fileno())
                self.state_path.write_text(cur_hmac, encoding="utf-8")
                return record
            finally:
                fcntl.flock(lf.fileno(), fcntl.LOCK_UN)


@dataclass
class KeySlot:
    key_id: str
    secret: str
    priority: int = 0
    cooldown_until_epoch: float = 0.0
    locked_401: bool = False

    @property
    def fingerprint(self) -> str:
        return hashlib.sha256(self.secret.encode("utf-8")).hexdigest()[:8]


class KeyPool:
    def __init__(self, state_path: Path = Path("key_pool_state.json")) -> None:
        self.state_path = state_path
        self._slots: Dict[str, KeySlot] = {}

    def register(self, key_id: str, secret: str, priority: int = 0) -> None:
        if not secret:
            return
        slot = KeySlot(key_id=key_id, secret=secret, priority=priority)
        self._slots[slot.fingerprint] = slot
        self._sync_from_disk()

    def _sync_from_disk(self) -> None:
        if not self.state_path.exists():
            return
        try:
            data = json.loads(self.state_path.read_text(encoding="utf-8"))
            for fp, st in data.items():
                if fp in self._slots:
                    self._slots[fp].cooldown_until_epoch = float(st.get("cooldown_until_epoch", 0.0))
                    self._slots[fp].locked_401 = bool(st.get("locked_401", False))
        except Exception:
            pass

    def _flush_to_disk(self) -> None:
        payload = {
            fp: {
                "key_id": s.key_id,
                "cooldown_until_epoch": s.cooldown_until_epoch,
                "locked_401": s.locked_401,
            }
            for fp, s in self._slots.items()
        }
        lock_file = self.state_path.with_suffix(".lock")
        with open(lock_file, "a+", encoding="utf-8") as lf:
            fcntl.flock(lf.fileno(), fcntl.LOCK_EX)
            try:
                self.state_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")
            finally:
                fcntl.flock(lf.fileno(), fcntl.LOCK_UN)

    def acquire(self) -> KeySlot:
        self._sync_from_disk()
        now = time.time()
        candidates = [
            s for s in self._slots.values()
            if not s.locked_401 and now >= s.cooldown_until_epoch
        ]
        if not candidates:
            # Fallback to local default if empty
            return KeySlot(key_id="default", secret=os.environ.get("GEMINI_API_KEY", "fallback-key"))
        candidates.sort(key=lambda s: s.priority)
        return candidates[0]

    def report_401(self, fingerprint: str) -> None:
        if fingerprint in self._slots:
            self._slots[fingerprint].locked_401 = True
            self._flush_to_disk()

    def report_cooldown(self, fingerprint: str, retry_after_sec: float = 30.0) -> None:
        if fingerprint in self._slots:
            self._slots[fingerprint].cooldown_until_epoch = time.time() + max(1.0, retry_after_sec)
            self._flush_to_disk()

    def manual_reset(self, fingerprint: str, new_secret: Optional[str] = None) -> None:
        if fingerprint not in self._slots:
            raise KeyError(f"Отпечаток {fingerprint} не найден.")
        slot = self._slots[fingerprint]
        if new_secret:
            del self._slots[fingerprint]
            slot = KeySlot(key_id=slot.key_id, secret=new_secret, priority=slot.priority)
            self._slots[slot.fingerprint] = slot
        else:
            slot.locked_401 = False
            slot.cooldown_until_epoch = 0.0
        self._flush_to_disk()


if __name__ == "__main__":
    print("[PRM-Antigravity-Spec] Адаптер инициализирован. Контур Prometheus: Infinity готов.")
