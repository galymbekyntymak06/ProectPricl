"""Безопасное структурированное логирование без утечки паролей и токенов."""

from __future__ import annotations

import logging
import re

_SENSITIVE_PATTERN = re.compile(
    r"(Bearer\s+[A-Za-z0-9\-_\.]+|password['\"]?\s*[:=]\s*['\"]?[^'\"\s,}]+)",
    re.IGNORECASE,
)


class SensitiveDataFilter(logging.Filter):
    """Маскирует случайные упоминания токенов и паролей в сообщениях лога."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = _SENSITIVE_PATTERN.sub("[REDACTED]", record.msg)
        if record.args:
            sanitized_args = []
            for arg in record.args:
                if isinstance(arg, str):
                    sanitized_args.append(_SENSITIVE_PATTERN.sub("[REDACTED]", arg))
                else:
                    sanitized_args.append(arg)
            record.args = tuple(sanitized_args)
        return True


def configure_logging(level: str = "INFO") -> logging.Logger:
    """Настраивает корневой логгер приложения с фильтром секретных данных."""
    logger = logging.getLogger("privacy_cloud")
    logger.setLevel(getattr(logging, level, logging.INFO))

    if not logger.handlers:
        handler = logging.StreamHandler()
        formatter = logging.Formatter(
            "%(asctime)s [%(levelname)s] %(name)s: %(message)s",
            datefmt="%Y-%m-%d %H:%M:%S",
        )
        handler.setFormatter(formatter)
        handler.addFilter(SensitiveDataFilter())
        logger.addHandler(handler)

    logger.propagate = False
    return logger
