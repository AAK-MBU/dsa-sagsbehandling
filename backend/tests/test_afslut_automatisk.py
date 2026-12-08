"""When a reopened case's decision changes (R18, Q36: app/services/skolebegynder_service.py)."""

from types import SimpleNamespace

from app.services.skolebegynder_service import afgoerelse_aendres


def sag(**felter):
    standard = {"skoletilbud_matrikel_id": 7, "skoletilbudstype_id": 3, "krav_paa_befordring": None}
    return SimpleNamespace(**(standard | felter))


def test_a_new_school_offer_is_a_change():
    assert afgoerelse_aendres(sag(), {"skoletilbud_matrikel_id": 8})


def test_a_new_type_is_a_change():
    assert afgoerelse_aendres(sag(), {"skoletilbudstype_id": 4})


def test_deciding_on_befordring_is_a_change():
    assert afgoerelse_aendres(sag(), {"krav_paa_befordring": False})


def test_clearing_the_offer_is_a_change():
    assert afgoerelse_aendres(sag(), {"skoletilbud_matrikel_id": None})


def test_sending_the_same_values_is_not_a_change():
    assert not afgoerelse_aendres(sag(), {"skoletilbud_matrikel_id": 7, "skoletilbudstype_id": 3})


def test_other_fields_are_not_a_change():
    assert not afgoerelse_aendres(sag(), {"afklaring": "Ny note", "sagsbehandlingsdato": None})
