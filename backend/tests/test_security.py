"""API key hashing and the API_KEY_HASHES parser (app/core/security.py)."""

import asyncio
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.core.security import (
    UNNAMED_API_KEY,
    get_api_key_entries,
    hash_api_key,
    match_api_key,
    verify_api_key,
)


def test_hash_is_sha256_hex():
    assert hash_api_key("abc") == "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"


def test_entries_accept_named_and_bare_hashes(monkeypatch):
    monkeypatch.setenv("API_KEY_HASHES", "os2forms:aaa, bbb ,, :ccc, tom: ")
    assert get_api_key_entries() == [
        ("os2forms", "aaa"),
        (UNNAMED_API_KEY, "bbb"),
        (UNNAMED_API_KEY, "ccc"),
    ]


def test_no_configured_keys(monkeypatch):
    monkeypatch.delenv("API_KEY_HASHES", raising=False)
    assert get_api_key_entries() == []
    assert match_api_key("hvad-som-helst") is None


def test_match_returns_the_keys_name(monkeypatch):
    monkeypatch.setenv("API_KEY_HASHES", f"robot:{hash_api_key('hemmelig')}")
    assert match_api_key("hemmelig") == "robot"
    assert match_api_key("forkert") is None


def test_verify_stamps_the_name_or_refuses(monkeypatch):
    monkeypatch.setenv("API_KEY_HASHES", f"robot:{hash_api_key('hemmelig')}")
    request = SimpleNamespace(state=SimpleNamespace())

    asyncio.run(verify_api_key(request, "hemmelig"))  # type: ignore[arg-type]
    assert request.state.api_key_name == "robot"

    with pytest.raises(HTTPException) as mangler:
        asyncio.run(verify_api_key(request, None))  # type: ignore[arg-type]
    assert mangler.value.status_code == 401

    with pytest.raises(HTTPException) as forkert:
        asyncio.run(verify_api_key(request, "forkert"))  # type: ignore[arg-type]
    assert forkert.value.status_code == 403
