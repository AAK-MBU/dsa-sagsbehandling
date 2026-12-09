-- Migration 009: skolebegynder cases close by themselves (R18)
-- Run once against the target database (test / prod), after 008.
-- Safe to re-run — every step checks before it changes anything.
--
-- Context (R18, agreed 2026-12-03, Q34-Q37):
--   Until now a case became "Skoleplaceret" once it had a school offer and a
--   skoletilbudstype, and a caseworker closed it with the Afslut button.
--   From now on usp_recalculate_skolebegynder_status closes it itself
--   ("Afsluttet") once the decision is made:
--
--     - skoletilbud (campus) and skoletilbudstype are both filled, and
--     - for "Henvist til anden skole end distriktsskolen": krav_paa_befordring
--       is Ja or Nej, i.e. someone has decided on befordring (Q34);
--     - "Skolegangsudsat", "Flyttet ud af kommunen" and "Ansøgning
--       annulleret" close on the type alone, with no school offer (Q37).
--
--   "Skoleplaceret" is left for a case with an offer that is not closed:
--   a henvist case waiting for the befordring decision (Q35), or a case that
--   was reopened.
--
--   The procedure still never moves a case OUT of "Afsluttet".
--
--   New column:
--     genaabnet   1 once a caseworker reopens a closed case. A reopened case
--                 does not close itself again until skoletilbud,
--                 skoletilbudstype or krav_paa_befordring changes (Q36) — the
--                 API clears the flag when one of them does. The Afslut
--                 button clears it too and closes the case if the rule holds.

USE [DSA];
GO

IF OBJECT_ID(N'[dsa].[Skolebegynder]', N'U') IS NULL
BEGIN
    RAISERROR('STOPPET: dsa.Skolebegynder findes ikke. Koer migration 001-008 foerst.', 16, 1);
    SET NOEXEC ON;
END
GO


-- --- 1. Skolebegynder.genaabnet ----------------------------------------------

IF COL_LENGTH(N'dsa.Skolebegynder', N'genaabnet') IS NULL
BEGIN
    ALTER TABLE [dsa].[Skolebegynder]
        ADD genaabnet BIT NOT NULL
            CONSTRAINT DF_Skolebegynder_genaabnet DEFAULT (0);
    PRINT 'Added dsa.Skolebegynder.genaabnet.';
END
GO


-- --- 2. Status descriptions --------------------------------------------------

DECLARE @skolebegyndere INT = (
    SELECT fagomraade_id FROM [dsa].[Fagomraade] WHERE fagomraade_tekst = N'Skolebegynderscreeninger');

UPDATE s
SET    s.beskrivelse = v.beskrivelse
FROM   [dsa].[Status] s
JOIN (VALUES
    (N'Skoleplaceret', N'Automatisk: skoletilbud og skoletilbudstype er udfyldt, men sagen er ikke afsluttet (henvist uden stillingtagen til befordring, eller genåbnet)'),
    (N'Afsluttet',     N'Automatisk, når afgørelsen er truffet, eller manuelt med Afslut')
) AS v (status_tekst, beskrivelse)
    ON v.status_tekst = s.status_tekst
WHERE  s.fagomraade_id = @skolebegyndere;
PRINT CONCAT('Status (skolebegyndere): ', @@ROWCOUNT, ' description(s) updated.');
GO


SET NOEXEC OFF;
GO


-- Next, in this order:
--   1. views/view_Skolebegyndere.sql
--   2. stored_procedures/usp_recalculate_skolebegynder_status.sql
--   3. EXEC [dsa].[usp_recalculate_skolebegynder_status] @dry_run = 1;
--      -- preview: every open case with an offer and a type (and, for
--      -- henviste, befordring) is listed with calculated_status_text
--      -- "Afsluttet". Check the list, then:
--   4. EXEC [dsa].[usp_recalculate_skolebegynder_status];
--   5. (test) seed/seed_test_data.sql
