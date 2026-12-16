"""Service layer for citizen-related business logic.

This module contains database operations related to citizens/students.

The service is responsible for:

- Fetching citizen stamdata
- Fetching parent/guardian data

Ported from befordringssystemet's CitizenService: the same methods, reading
the same-named views (view_Stamdata, view_ParentData). DSA: create_elev and
genberegn_skole are omitted — they belong to befordring's conversion bot and
its walking-distance calculation.

Stamdata itself is maintained by external systems and is read-only here.
"""

from sqlalchemy import text
from sqlalchemy.orm import Session


class CitizenService:
    """Service class for citizen-related operations.

    Args:
        db:
            SQLAlchemy database session.
    """

    def __init__(self, db: Session):
        """Initialize the service with a database session."""

        self.db = db


    def _rows_to_dicts(self, result):
        """Convert SQLAlchemy result rows into normal dictionaries.

        Args:
            result:
                SQLAlchemy result object.

        Returns:
            A list of dictionaries.

        Notes:
            This is useful when reading from SQL views using raw SQL.
        """

        return [dict(row) for row in result.mappings().all()]


    @staticmethod
    def _escape_like(value: str) -> str:
        """Neutralise LIKE wildcards in user input.

        Without this a caseworker typing "%" matches every student in the
        municipality. Bracket-escaping avoids needing an ESCAPE clause; "["
        must be handled first or it would re-escape the brackets added after.
        """

        return (
            value.replace("[", "[[]")
            .replace("%", "[%]")
            .replace("_", "[_]")
        )


    # DSA: befordringssystemet's OverviewService.search_elever, moved here with
    # the endpoint (see endpoints/citizen.py). Otherwise verbatim but for the
    # schema.
    def search_elever(self, q: str):
        """Search students by CPR or name, for the global search box.

        Args:
            q:
                Search string. Must be at least 2 characters.

        Returns:
            Up to 20 students, each with ``cpr_elev`` and ``adresseringsnavn``.

        Notes:
            Reads [Elev] directly rather than view_Stamdata, which joins in
            what the search does not need. (Name and CPR stayed on Elev in
            migration 006, so this needs none of the history tables.)

            Digits and text are handled as separate statements so each can use an
            index:

            * CPR is matched as a prefix, which seeks the primary key. Nobody
              searches a CPR by its middle digits.
            * Names are matched as a WORD prefix — "starts with" OR "contains a
              word starting with" — because adresseringsnavn is stored as
              "Fornavn Efternavn" and searching by surname has to work. The
              second pattern keeps a leading wildcard, so it scans; an index on
              adresseringsnavn keeps that scan narrow. If it ever gets too slow,
              a full-text index with CONTAINS(..., '"q*"') is the proper fix.
        """

        query = (q or "").strip()

        if len(query) < 2:
            return []

        digits = "".join(ch for ch in query if ch.isdigit())

        # A CPR may be typed with or without its hyphen.
        if digits and not any(ch.isalpha() for ch in query):
            sql = text("""
                SELECT TOP 20
                    e.cpr AS cpr_elev,
                    e.adresseringsnavn
                FROM
                    [dsa].[Elev] e
                WHERE
                    e.cpr LIKE :prefix
                ORDER BY
                    e.cpr
            """)

            params = {"prefix": f"{self._escape_like(digits)}%"}

        else:
            escaped = self._escape_like(query)

            sql = text("""
                SELECT TOP 20
                    e.cpr AS cpr_elev,
                    e.adresseringsnavn
                FROM
                    [dsa].[Elev] e
                WHERE
                    e.adresseringsnavn LIKE :prefix
                    OR e.adresseringsnavn LIKE :word_prefix
                ORDER BY
                    e.adresseringsnavn
            """)

            params = {"prefix": f"{escaped}%", "word_prefix": f"% {escaped}%"}

        result = self.db.execute(sql, params)

        return self._rows_to_dicts(result)


    def get_stamdata(self, cpr: str):
        """Get stamdata for a citizen/student.

        Args:
            cpr:
                CPR number of the citizen/student.

        Returns:
            A dictionary containing stamdata if found.
            Otherwise None.

        Notes:
            Data is read from view_Stamdata, not directly from the Elev table.
            This means the returned object may contain joined/calculated fields
            that are not present directly on the Elev model.
        """

        sql = text("""
            SELECT
                *
            FROM
                [dsa].[view_Stamdata]
            WHERE
                cpr = :cpr
        """)

        result = self.db.execute(sql, {"cpr": cpr})
        records = self._rows_to_dicts(result)

        # No stamdata was found for this CPR.
        if not records:
            return None

        # CPR should identify one citizen/student, so return the first row.
        return records[0]


    def get_parent_data(self, cpr: str):
        """Get parent/guardian data for a citizen/student.

        Args:
            cpr:
                CPR number of the citizen/student.

        Returns:
            A list of parent/guardian records.

        Notes:
            Data is read from view_ParentData.

            The result is ordered by:
            1. foraelderrolle_sortering
            2. adresseringsnavn

            This gives the frontend a stable and predictable display order.
        """

        sql = text("""
            SELECT
                adresseringsnavn,
                cpr_foraelder,
                adresse_tekst,
                relation,
                navne_adresse_beskyttelse,
                maa_vide_barns_adresse
            FROM
                [dsa].[view_ParentData]
            WHERE
                cpr_elev = :cpr
            ORDER BY
                foraelderrolle_sortering,
                adresseringsnavn
        """)

        result = self.db.execute(sql, {"cpr": cpr})

        return self._rows_to_dicts(result)


    # DSA: not in befordringssystemet.
    def get_soeskende(self, cpr: str) -> list[dict]:
        """The child's siblings, with their schools and their cases in DSA.

        R33: one source, view_Soeskende — borgerdata delivered by SAS
        (Elev_Soeskende and Soeskende, migration 013). A sibling shares a
        parent with the child or lives at the same address (grundlag), and
        need not have a case in DSA (har_elev).

        Returns:
            One dict per sibling: cpr, adresseringsnavn, protection, grundlag,
            har_elev, the school now (skolekode, skole_navn, klassetrin,
            klassebetegnelse, skole_startdato), the school later (kommende_*,
            and kommende_kilde: "Borgerdata", "Skoletilbud" or "Skoleønske"),
            and ``sager`` — their skolebegynder and skoleskifter cases, newest
            first, as (omraade, beskrivelse, status_tekst, skoletilbud, dato).
            Siblings at school first, the one who started earliest first.
        """

        soeskende = self._rows_to_dicts(self.db.execute(
            text("""
                SELECT
                    cpr_soeskende AS cpr,
                    adresseringsnavn,
                    navne_adresse_beskyttelse,
                    grundlag,
                    har_elev,
                    skolekode,
                    skole_navn,
                    klassetrin AS elevklassetrin,
                    klassebetegnelse,
                    skole_startdato,
                    kommende_skolekode,
                    kommende_skole_navn,
                    kommende_klassetrin,
                    kommende_klassebetegnelse,
                    kommende_startdato,
                    kommende_kilde
                FROM
                    [dsa].[view_Soeskende]
                WHERE
                    cpr = :cpr
                ORDER BY
                    CASE WHEN skole_startdato IS NULL THEN 1 ELSE 0 END,
                    skole_startdato,
                    adresseringsnavn
            """),
            {"cpr": cpr},
        ))

        for s in soeskende:
            # A sibling who is not a child in DSA has no cases here.
            if not s["har_elev"]:
                s["sager"] = []
                continue
            s["sager"] = self._rows_to_dicts(self.db.execute(
                text("""
                    SELECT
                        N'skolebegynder'                          AS omraade,
                        CONCAT(N'Skolebegynder ', skoleaar)       AS beskrivelse,
                        status_tekst,
                        skoletilbud_matrikel                      AS skoletilbud,
                        CAST(modtaget_tidspunkt AS DATE)          AS dato
                    FROM [dsa].[view_Skolebegyndere]
                    WHERE cpr = :cpr
                    UNION ALL
                    SELECT
                        N'skoleskiftere',
                        variant,
                        status_tekst,
                        skoletilbud_matrikel,
                        CAST(modtaget_tidspunkt AS DATE)
                    FROM [dsa].[view_Skoleskiftere]
                    WHERE cpr = :cpr
                    ORDER BY dato DESC
                """),
                {"cpr": s["cpr"]},
            ))

        return soeskende


    # DSA: not in befordringssystemet.
    def get_historik(self, cpr: str) -> dict:
        """The child's history from the Elev_* tables (migration 006).

        What the student page's Institutionshistorik and Sprog og støtte tabs
        show. Read-only: LIS fills these tables, the backend never writes them
        (see models/elev_historik.py).

        Each list is newest period first. Open periods come back as they are
        stored: gyldig_til NULL in Elev_Skolehistorik and
        Elev_Dagtilbudshistorik, 9999-12-31 in the others. The frontend reads
        both as "open".

        Returns:
            A dict with skolehistorik, dagtilbudshistorik, modersmaal,
            sprogstoettebehov, ppr and sprogvurderinger (lists), and indrejse
            (one dict, or None when the child has no row).
        """

        params = {"cpr": cpr}

        skolehistorik = self._rows_to_dicts(self.db.execute(
            text("""
                SELECT
                    h.skolehistorik_id,
                    h.gyldig_fra,
                    h.gyldig_til,
                    h.skolekode,
                    sk.skolenavn          AS skole_navn,
                    h.elevklassetrin,
                    h.klassebetegnelse,
                    h.distriktsskolekode,
                    ds.skolenavn          AS distriktsskole
                FROM
                    [dsa].[Elev_Skolehistorik] h
                LEFT JOIN
                    [dsa].[view_Skoler] sk
                    ON sk.skolekode = h.skolekode
                LEFT JOIN
                    [dsa].[view_Skoler] ds
                    ON ds.skolekode = h.distriktsskolekode
                WHERE
                    h.cpr = :cpr
                ORDER BY
                    h.gyldig_fra DESC
            """),
            params,
        ))

        # DSA (R24, migration 008): filled from KMD I2 via LIS.
        dagtilbudshistorik = self._rows_to_dicts(self.db.execute(
            text("""
                SELECT
                    dagtilbudshistorik_id,
                    gyldig_fra,
                    gyldig_til,
                    dagtilbud,
                    afdeling,
                    dagtilbudstype
                FROM [dsa].[Elev_Dagtilbudshistorik]
                WHERE cpr = :cpr
                ORDER BY gyldig_fra DESC
            """),
            params,
        ))

        modersmaal = self._rows_to_dicts(self.db.execute(
            text("""
                SELECT modersmaal, gyldig_fra, gyldig_til
                FROM [dsa].[Elev_Modersmaal]
                WHERE cpr = :cpr
                ORDER BY gyldig_fra DESC
            """),
            params,
        ))

        sprogstoettebehov = self._rows_to_dicts(self.db.execute(
            text("""
                SELECT startdato, slutdato
                FROM [dsa].[Elev_Sprogstoettebehov]
                WHERE cpr = :cpr
                ORDER BY startdato DESC
            """),
            params,
        ))

        ppr = self._rows_to_dicts(self.db.execute(
            text("""
                SELECT startdato, slutdato
                FROM [dsa].[Elev_PPR]
                WHERE cpr = :cpr
                ORDER BY startdato DESC
            """),
            params,
        ))

        # DSA (R30, migration 011): earlier assessments, from Hjernen og
        # Hjertet by a SAS job. Newest first, as the lists above.
        sprogvurderinger = self._rows_to_dicts(self.db.execute(
            text("""
                SELECT sprogvurdering_id, kilde, dato, materiale, resultat
                FROM [dsa].[Elev_Sprogvurdering]
                WHERE cpr = :cpr
                ORDER BY dato DESC
            """),
            params,
        ))

        indrejse = self._rows_to_dicts(self.db.execute(
            text("""
                SELECT foerste_indrejse, seneste_indrejse
                FROM [dsa].[Elev_Indrejse]
                WHERE cpr = :cpr
            """),
            params,
        ))

        return {
            "skolehistorik": skolehistorik,
            "dagtilbudshistorik": dagtilbudshistorik,
            "modersmaal": modersmaal,
            "sprogstoettebehov": sprogstoettebehov,
            "ppr": ppr,
            "sprogvurderinger": sprogvurderinger,
            "indrejse": indrejse[0] if indrejse else None,
        }
