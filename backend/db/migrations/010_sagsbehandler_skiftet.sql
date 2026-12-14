-- Migration 010: a skoleskifter case logs a change of caseworker (R28)
-- Run once against the target database (test / prod), after 009.
-- Safe to re-run — the step checks before it changes anything.
--
-- Context (R28, Q90, agreed 2026-12-14):
--   The caseworker (Skoleskifter.sagsbehandler_id, migration 007) can now be
--   set on the case page and in the overview. Every change is written to the
--   case's Sagsforløb as "Sagsbehandler skiftet", under its own event kind so
--   the frontend can tell it from the others.
--
--   The API writes the event even before this migration has run (its
--   aktivitetstype_id is then NULL), so the order against a deploy does not
--   matter.

USE [DSA];
GO

IF OBJECT_ID(N'[dsa].[SagsaktivitetType]', N'U') IS NULL
BEGIN
    RAISERROR('STOPPET: dsa.SagsaktivitetType findes ikke. Koer migration 001-009 foerst.', 16, 1);
    SET NOEXEC ON;
END
GO


-- --- 1. SagsaktivitetType 'sagsbehandler_skiftet' ---------------------------

IF NOT EXISTS (SELECT 1 FROM [dsa].[SagsaktivitetType] WHERE type_kode = N'sagsbehandler_skiftet')
BEGIN
    INSERT INTO [dsa].[SagsaktivitetType] (type_kode) VALUES (N'sagsbehandler_skiftet');
    PRINT 'Added SagsaktivitetType sagsbehandler_skiftet.';
END
GO


SET NOEXEC OFF;
GO
