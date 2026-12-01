"""Who may write, and who an action is attributed to (app/api/dependencies.py)."""

from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.api import dependencies
from app.api.dependencies import (
    aktiv_session,
    edit_role_names,
    get_udfoert_af,
    require_edit,
)
from app.core.config import settings


@pytest.fixture
def roller(monkeypatch):
    monkeypatch.setattr(settings, "edit_roles", " Skolebegynder-Redigering ,admin,, ")


def test_edit_roles_are_trimmed_and_lowercased(roller):
    assert edit_role_names() == frozenset({"skolebegynder-redigering", "admin"})


def test_a_user_with_an_edit_role_may_write(roller):
    bruger = SimpleNamespace(roles=["SKOLEBEGYNDER-REDIGERING"])
    assert require_edit(bruger) is bruger


def test_a_user_without_an_edit_role_gets_403(roller):
    with pytest.raises(HTTPException) as fejl:
        require_edit(SimpleNamespace(roles=["laeser"]))
    assert fejl.value.status_code == 403

    with pytest.raises(HTTPException):
        require_edit(SimpleNamespace(roles=None))


def test_an_api_key_caller_passes_the_edit_check(roller):
    robot = {"auth_type": "api_key", "api_key_name": "robot"}
    assert require_edit(robot) is robot


def test_api_key_callers_are_attributed_to_system():
    assert get_udfoert_af({"auth_type": "api_key"}) == "System"


def test_humans_are_attributed_by_name_then_email_then_subject():
    assert get_udfoert_af(SimpleNamespace(name="Anna Jensen")) == "Anna Jensen"
    assert get_udfoert_af(SimpleNamespace(email="anna@example.org", raw={})) == "anna@example.org"
    assert get_udfoert_af(SimpleNamespace(sub="abc-123", raw={})) == "abc-123"
    assert get_udfoert_af(SimpleNamespace(raw={})) == "Ukendt"


def test_attribution_is_cut_to_the_column_width():
    assert len(get_udfoert_af(SimpleNamespace(name="x" * 150))) == 100


def test_with_oidc_off_every_request_is_the_placeholder_developer(monkeypatch, roller):
    monkeypatch.setattr(settings, "oidc_enabled", False)
    bruger = aktiv_session(SimpleNamespace())  # type: ignore[arg-type]
    assert bruger.sub == "oidc-disabled"
    assert set(bruger.roles) == {"oidc-disabled", "skolebegynder-redigering", "admin"}


def test_an_expired_session_gets_401(monkeypatch):
    monkeypatch.setattr(settings, "oidc_enabled", True)
    monkeypatch.setattr(dependencies, "get_current_user", lambda request: SimpleNamespace(iat=None))
    with pytest.raises(HTTPException) as fejl:
        aktiv_session(SimpleNamespace())  # type: ignore[arg-type]
    assert fejl.value.status_code == 401
