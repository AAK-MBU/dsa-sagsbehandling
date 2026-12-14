-- Migration 012: a skoleskifter case closes once the school offer is sent (R32)
-- Run once against the target database (test / prod), after 011.
-- Safe to re-run — every step checks before it changes anything.
--
-- Context (R32, agreed 2026-12-14, Q101, Q102):
--   Until now a case with a school offer stood as "Skoletilbud afsendt" and
--   closed by itself the day after dato_skoletilbud. That needed a nightly
--   run nobody started, and reopening such a case closed it again at once.
--
--   dato_skoletilbud is the day the offer is sent (Q101). From now on
--   usp_recalculate_skoleskifter_status closes the case ("Afsluttet") as soon
--   as skoletilbud, skoletilbudstype and dato_skoletilbud are filled — no
--   waiting, so no nightly run. The API refuses a dato_skoletilbud in the
--   future.
--
--   A reopened case (parents object, say) is marked, as skolebegynder cases
--   are since R18:
--
--     genaabnet   1 once a caseworker reopens a closed case. The case does
--                 not close itself again until skoletilbud, skoletilbudstype
--                 or dato_skoletilbud changes — the API clears the flag when
--                 one of them does. Afslut clears it too.
--
--   "Skoletilbud afsendt" is renamed "Genåbnet": a reopened case with a
--   school offer stands there (Q102). The status keeps its id and sorting.

USE [DSA];
GO

IF OBJECT_ID(N'[dsa].[Skoleskifter]', N'U') IS NULL
BEGIN
    RAISERROR('STOPPET: dsa.Skoleskifter findes ikke. Koer migration 001-011 foerst.', 16, 1);
    SET NOEXEC ON;
END
GO


-- --- 1. Skoleskifter.genaabnet -----------------------------------------------

IF COL_LENGTH(N'dsa.Skoleskifter', N'genaabnet') IS NULL
BEGIN
    ALTER TABLE [dsa].[Skoleskifter]
        ADD genaabnet BIT NOT NULL
            CONSTRAINT DF_Skoleskifter_genaabnet DEFAULT (0);
    PRINT 'Added dsa.Skoleskifter.genaabnet.';
END
GO


-- --- 2. "Skoletilbud afsendt" becomes "Genåbnet" ------------------------------

DECLARE @skoleskiftere INT = (
    SELECT fagomraade_id FROM [dsa].[Fagomraade] WHERE fagomraade_tekst = N'Skoleskiftere og tilflyttere');

IF NOT EXISTS (SELECT 1 FROM [dsa].[Status]
               WHERE fagomraade_id = @skoleskiftere AND status_tekst = N'Genåbnet')
BEGIN
    UPDATE [dsa].[Status]
    SET    status_tekst = N'Genåbnet'
    WHERE  fagomraade_id = @skoleskiftere
      AND  status_tekst = N'Skoletilbud afsendt';
    PRINT CONCAT('Status (skoleskiftere): ', @@ROWCOUNT, ' renamed to Genåbnet.');
END

UPDATE s
SET    s.beskrivelse = v.beskrivelse
FROM   [dsa].[Status] s
JOIN (VALUES
    (N'Genåbnet',  N'Automatisk: sagen er genåbnet og har et skoletilbud. Afsluttes, når skoletilbuddet ændres, eller med Afslut'),
    (N'Afsluttet', N'Automatisk, når skoletilbud, skoletilbudstype og dato for skoletilbud er udfyldt, eller manuelt med Afslut')
) AS v (status_tekst, beskrivelse)
    ON v.status_tekst = s.status_tekst
WHERE  s.fagomraade_id = @skoleskiftere;
PRINT CONCAT('Status (skoleskiftere): ', @@ROWCOUNT, ' description(s) updated.');
GO


SET NOEXEC OFF;
GO


-- Next, in this order:
--   1. views/view_Skoleskiftere.sql
--   2. stored_procedures/usp_recalculate_skoleskifter_status.sql
--   3. EXEC [dsa].[usp_recalculate_skoleskifter_status] @dry_run = 1;
--      -- preview: every open case with an offer, a type and a date is
--      -- listed with calculated_status_text "Afsluttet". Check the list:
--      -- a case whose dato_skoletilbud is still ahead closes too. Then:
--   4. EXEC [dsa].[usp_recalculate_skoleskifter_status];
--   5. (test) seed/seed_test_data.sql
