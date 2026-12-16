USE [DSA]
GO

SET ANSI_NULLS ON
GO

SET QUOTED_IDENTIFIER ON
GO

/*
    One row per child and current sibling — the only source for siblings
    (R33, migration 013).

    Who is a sibling comes from Elev_Soeskende, the periods open today; a
    pair that is sibling on both grounds is one row, with both in grundlag
    ("Fælles forælder, Samme adresse"). The sibling's name, protection and
    school come from Soeskende. Both are borgerdata, delivered by SAS.

    Two schools per sibling:
      skolekode ...           where the sibling goes now.
      kommende_skolekode ...  where the sibling will go from a later date.
                              From Soeskende (kommende_*) when the source has
                              it. Otherwise, for a sibling who is to start in
                              0. klasse, from the sibling's own skolebegynder
                              case — the etableringsliste's only part here
                              (Q106): its school offer, or until there is
                              one, its wanted school. kommende_kilde says
                              which ("Borgerdata", "Skoletilbud",
                              "Skoleønske").
    A skolebegynder case counts when its school start (1 August of skoleaar)
    is still ahead and its type does not mean the child is not starting
    (Skolegangsudsat, Flyttet ud af kommunen, Ansøgning annulleret).

    har_elev is 1 when the sibling is a child in DSA (Elev), so the student
    page can link to them.

    navne_adresse_beskyttelse is passed through: the application marks a
    protected sibling in red, so their school does not end up in a letter.

    Depends on view_Skoler; create that first.
*/

CREATE OR ALTER VIEW [dsa].[view_Soeskende]
AS
SELECT
    es.cpr,
    es.cpr_soeskende,
    es.grundlag,
    s.adresseringsnavn,
    s.navne_adresse_beskyttelse,
    CAST(CASE WHEN el.cpr IS NULL THEN 0 ELSE 1 END AS BIT)  AS har_elev,

    -- Now
    s.skolekode,
    sk.skolenavn                                             AS skole_navn,
    s.klassetrin,
    s.klassebetegnelse,
    s.skole_startdato,

    -- Later
    COALESCE(s.kommende_skolekode, sb.skolekode)             AS kommende_skolekode,
    ks.skolenavn                                             AS kommende_skole_navn,
    CASE WHEN s.kommende_skolekode IS NOT NULL THEN s.kommende_klassetrin
         WHEN sb.skolekode IS NOT NULL THEN N'0.' END        AS kommende_klassetrin,
    CASE WHEN s.kommende_skolekode IS NOT NULL
         THEN s.kommende_klassebetegnelse END                AS kommende_klassebetegnelse,
    CASE WHEN s.kommende_skolekode IS NOT NULL THEN s.kommende_startdato
         WHEN sb.skolekode IS NOT NULL THEN sb.startdato END AS kommende_startdato,
    CASE WHEN s.kommende_skolekode IS NOT NULL THEN N'Borgerdata'
         WHEN sb.skolekode IS NOT NULL THEN sb.kilde END     AS kommende_kilde
FROM (
    SELECT
        x.cpr,
        x.cpr_soeskende,
        -- Not STRING_AGG: the DSA database rejects its separator (Msg 8116).
        -- There are only two grounds, so spell the combinations out.
        CASE
            WHEN MAX(CASE WHEN x.grundlag = N'Fælles forælder' THEN 1 ELSE 0 END) = 1
             AND MAX(CASE WHEN x.grundlag = N'Samme adresse' THEN 1 ELSE 0 END) = 1
                THEN N'Fælles forælder, Samme adresse'
            ELSE MAX(x.grundlag)
        END AS grundlag
    FROM
        [dsa].[Elev_Soeskende] x
    WHERE
        x.gyldig_fra <= CAST(GETDATE() AS DATE)
        AND x.gyldig_til >= CAST(GETDATE() AS DATE)
    GROUP BY
        x.cpr, x.cpr_soeskende
) es
INNER JOIN
    [dsa].[Soeskende] s
    ON s.cpr = es.cpr_soeskende
LEFT JOIN
    [dsa].[Elev] el
    ON el.cpr = es.cpr_soeskende
OUTER APPLY (
    -- The sibling's next school start in DSA, if any.
    SELECT TOP (1)
        COALESCE(tm.skolekode, b.oensket_skolekode)          AS skolekode,
        DATEFROMPARTS(b.skoleaar, 8, 1)                      AS startdato,
        CASE WHEN tm.skolekode IS NOT NULL THEN N'Skoletilbud'
             ELSE N'Skoleønske' END                          AS kilde
    FROM
        [dsa].[Skolebegynder] b
    LEFT JOIN
        [dsa].[Skolematrikel] tm
        ON tm.matrikel_id = b.skoletilbud_matrikel_id
    LEFT JOIN
        [dsa].[Skoletilbudstype] stt
        ON stt.skoletilbudstype_id = b.skoletilbudstype_id
    WHERE
        b.cpr = es.cpr_soeskende
        AND b.aktiv = 1
        AND DATEFROMPARTS(b.skoleaar, 8, 1) > CAST(GETDATE() AS DATE)
        AND COALESCE(stt.skoletilbudstype_tekst, N'') NOT IN
            (N'Skolegangsudsat', N'Flyttet ud af kommunen', N'Ansøgning annulleret')
    ORDER BY
        b.skoleaar
) sb
LEFT JOIN
    [dsa].[view_Skoler] sk
    ON sk.skolekode = s.skolekode
LEFT JOIN
    [dsa].[view_Skoler] ks
    ON ks.skolekode = COALESCE(s.kommende_skolekode, sb.skolekode);
GO
