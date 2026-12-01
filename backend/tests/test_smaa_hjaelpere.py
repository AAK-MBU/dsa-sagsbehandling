"""Small helpers: LIKE escaping in the student search, and audit column widths."""

from app.services.audit_log_service import _fit
from app.services.citizen_service import CitizenService


def test_like_wildcards_in_a_search_are_taken_literally():
    assert CitizenService._escape_like("100%") == "100[%]"
    assert CitizenService._escape_like("a_b") == "a[_]b"
    # "[" first, or the brackets added for % and _ would be escaped again.
    # A lone "]" needs no escaping in SQL Server LIKE.
    assert CitizenService._escape_like("[%]") == "[[][%]]"
    assert CitizenService._escape_like("Anna") == "Anna"


def test_audit_values_are_cut_to_the_column_width():
    assert _fit("abcdef", 3) == "abc"
    assert _fit("ab", 3) == "ab"
    assert _fit(None, 3) is None
