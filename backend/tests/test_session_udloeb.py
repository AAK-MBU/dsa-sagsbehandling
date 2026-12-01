"""The nightly 01:00 session boundary (app/core/session_udloeb.py)."""

from datetime import UTC, datetime

from app.core.session_udloeb import TIDSZONE, er_udloebet, udloebstidspunkt


def lokal(*dele: int) -> datetime:
    return datetime(*dele, tzinfo=TIDSZONE)


def test_login_in_the_morning_expires_at_one_the_next_night():
    assert udloebstidspunkt(lokal(2026, 3, 10, 8, 0)) == lokal(2026, 3, 11, 1, 0)


def test_login_just_after_midnight_expires_at_one_the_same_night():
    assert udloebstidspunkt(lokal(2026, 3, 10, 0, 30)) == lokal(2026, 3, 10, 1, 0)


def test_login_exactly_at_one_runs_to_one_the_next_day():
    assert udloebstidspunkt(lokal(2026, 3, 10, 1, 0)) == lokal(2026, 3, 11, 1, 0)


def test_boundary_is_local_time_across_daylight_saving():
    # Summer time starts on 29 March 2026 at 02:00; 01:00 exists both days.
    graense = udloebstidspunkt(lokal(2026, 3, 28, 12, 0))
    assert graense == lokal(2026, 3, 29, 1, 0)
    assert graense.utcoffset().total_seconds() == 3600


def test_login_given_in_utc_is_read_as_local_time():

    # 23:30 UTC on 9 March is 00:30 on 10 March in Copenhagen.
    login = datetime(2026, 3, 9, 23, 30, tzinfo=UTC)
    assert udloebstidspunkt(login) == lokal(2026, 3, 10, 1, 0)


def test_a_fresh_session_is_not_expired():
    login = lokal(2026, 3, 10, 8, 0)
    assert er_udloebet(login.timestamp(), nu=lokal(2026, 3, 10, 16, 0)) is False


def test_a_session_from_yesterday_is_expired_after_one():
    login = lokal(2026, 3, 10, 8, 0)
    assert er_udloebet(login.timestamp(), nu=lokal(2026, 3, 11, 0, 59)) is False
    assert er_udloebet(login.timestamp(), nu=lokal(2026, 3, 11, 1, 0)) is True


def test_a_session_that_cannot_be_dated_is_expired():
    nu = lokal(2026, 3, 10, 12, 0)
    assert er_udloebet(None, nu=nu) is True
    assert er_udloebet("ikke et tal", nu=nu) is True  # type: ignore[arg-type]
    assert er_udloebet(float("inf"), nu=nu) is True
