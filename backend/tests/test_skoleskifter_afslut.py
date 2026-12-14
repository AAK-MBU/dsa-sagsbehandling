"""A skoleskifter case closes once the offer is sent (R32: app/services/skoleskifter_service.py)."""

from datetime import date
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from app.services.skoleskifter_service import afgoerelse_aendres, tjek_dato_skoletilbud


def sag(**felter):
    standard = {"skoletilbud_matrikel_id": 7, "skoletilbudstype_id": 3, "dato_skoletilbud": date(2026, 12, 10)}
    return SimpleNamespace(**(standard | felter))


def test_a_new_school_offer_is_a_change():
    assert afgoerelse_aendres(sag(), {"skoletilbud_matrikel_id": 8})


def test_a_new_type_is_a_change():
    assert afgoerelse_aendres(sag(), {"skoletilbudstype_id": 4})


def test_a_new_date_is_a_change():
    assert afgoerelse_aendres(sag(), {"dato_skoletilbud": date(2026, 12, 14)})


def test_clearing_the_offer_is_a_change():
    assert afgoerelse_aendres(sag(), {"skoletilbud_matrikel_id": None})


def test_sending_the_same_values_is_not_a_change():
    assert not afgoerelse_aendres(sag(), {"skoletilbud_matrikel_id": 7, "dato_skoletilbud": date(2026, 12, 10)})


def test_other_fields_are_not_a_change():
    assert not afgoerelse_aendres(sag(), {"bemaerkning": "Forældrene gør indsigelse", "krav_paa_befordring": True})


def test_an_offer_date_today_or_earlier_is_accepted():
    tjek_dato_skoletilbud(date(2026, 12, 14), date(2026, 12, 14))
    tjek_dato_skoletilbud(date(2026, 12, 1), date(2026, 12, 14))
    tjek_dato_skoletilbud(None, date(2026, 12, 14))


def test_an_offer_date_in_the_future_is_refused():
    with pytest.raises(HTTPException) as fejl:
        tjek_dato_skoletilbud(date(2026, 12, 15), date(2026, 12, 14))

    assert fejl.value.status_code == 400
