"""Display names from OIDC claims, and comment ownership (app/utils/identitet.py)."""

from types import SimpleNamespace

from app.utils.identitet import samme_bruger, visningsnavn


def test_name_claim_is_used_when_present():
    assert visningsnavn(SimpleNamespace(name="Anna Jensen")) == "Anna Jensen"


def test_entra_displayname_in_raw_is_found():
    # Entra ID (prod) has no "name" claim; the name is under "displayname".
    principal = SimpleNamespace(name=None, raw={"displayname": " Bo Hansen "})
    assert visningsnavn(principal) == "Bo Hansen"


def test_name_wins_over_displayname():
    principal = SimpleNamespace(name="Anna Jensen", raw={"displayname": "Anden"})
    assert visningsnavn(principal) == "Anna Jensen"


def test_name_is_built_from_its_parts():
    principal = SimpleNamespace(raw={"given_name": "Anna", "family_name": "Jensen"})
    assert visningsnavn(principal) == "Anna Jensen"
    assert visningsnavn(SimpleNamespace(raw={"givenName": "Anna"})) == "Anna"


def test_no_usable_name_gives_none():
    assert visningsnavn(SimpleNamespace(name="   ", raw={})) is None
    assert visningsnavn(SimpleNamespace()) is None


def test_same_user_is_trimmed_and_case_folded():
    assert samme_bruger(" Anna Jensen", "anna jensen ") is True
    assert samme_bruger("Anna Jensen", "Bo Hansen") is False


def test_blank_and_system_are_nobodys_own():
    assert samme_bruger("", "") is False
    assert samme_bruger(None, None) is False
    assert samme_bruger("System", "system") is False
