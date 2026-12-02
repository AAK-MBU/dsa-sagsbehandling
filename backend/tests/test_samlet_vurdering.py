"""Which results a caseworker may save as Samlet vurdering / samlet resultat."""

import pytest
from pydantic import ValidationError

from app.schemas.skolebegynder import SkolebegynderUpdateRequest
from app.schemas.skoleskifter import SkoleskifterUpdateRequest


@pytest.mark.parametrize(
    "resultat", ["Alderssvarende dansk", "Sprogstøttebehov", "Basisundervisning i dansk"]
)
def test_skolebegynder_accepts_pufs_results_and_basisundervisning(resultat: str) -> None:
    assert SkolebegynderUpdateRequest(puf_screeningsresultat=resultat).puf_screeningsresultat == resultat


def test_skolebegynder_rejects_other_text() -> None:
    with pytest.raises(ValidationError):
        SkolebegynderUpdateRequest(puf_screeningsresultat="Basisundervisning")


def test_skoleskifter_does_not_take_basisundervisning_yet() -> None:
    # Skoleskifternes resultater venter på R10.
    with pytest.raises(ValidationError):
        SkoleskifterUpdateRequest(samlet_resultat="Basisundervisning i dansk")
