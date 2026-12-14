"""R28: the Sagsforløb text when a skoleskifter case changes caseworker."""

from app.services.skoleskifter_service import sagsbehandler_kommentar


def test_names_both_caseworkers():
    assert sagsbehandler_kommentar("Testsagsbehandler A", "Testsagsbehandler B") == (
        "Fra Testsagsbehandler A til Testsagsbehandler B"
    )


def test_a_missing_caseworker_reads_as_ingen():
    assert sagsbehandler_kommentar(None, "Testsagsbehandler A") == "Fra ingen til Testsagsbehandler A"
    assert sagsbehandler_kommentar("Testsagsbehandler A", None) == "Fra Testsagsbehandler A til ingen"
