-- Migration 011: dsa.Elev_Sprogvurdering — the child's earlier language assessments
-- Run once against the target database (test / prod), after 010.
-- Safe to re-run — every step checks before it changes anything.
--
-- Context (R30, agreed 2026-12-14, Q96 and Q97):
--   The student page gets a tab "Tidligere sprogvurderinger" with the
--   assessments the child had before DSA saw them: the sprogvurderinger made
--   in dagtilbud and at school start, recorded in Hjernen og Hjertet (HH).
--   DSA's own earlier screenings are shown beside them; they are already in
--   Skolebegynder and Skoleskifter and are not copied here.
--
--   A SAS job delivers the HH assessments into this table, as with the other
--   Elev_* tables; the backend only reads it. One row per assessment, not per
--   period, so there is no gyldig_fra/gyldig_til.
--
--   kilde       where the assessment comes from: "Hjernen og Hjertet" for
--               now. A column, so another source can be added without a
--               change to the table.
--   dato        when the child was assessed
--   materiale   the assessment, e.g. "Sprogvurdering 3 år"
--   resultat    the outcome, e.g. "Generel indsats", "Fokuseret indsats",
--               "Særlig indsats"
--
--   The SAS job's fields are not known yet (Q97). If they differ, change
--   this script before it runs against production.

USE [DSA];
GO

IF OBJECT_ID(N'[dsa].[Elev]', N'U') IS NULL
BEGIN
    RAISERROR('STOPPET: dsa.Elev findes ikke. Koer migration 001-010 foerst.', 16, 1);
    SET NOEXEC ON;
END
GO


-- --- 1. dsa.Elev_Sprogvurdering ------------------------------------------------

IF OBJECT_ID(N'[dsa].[Elev_Sprogvurdering]', N'U') IS NULL
BEGIN
    CREATE TABLE [dsa].[Elev_Sprogvurdering] (
        sprogvurdering_id   INT            IDENTITY(1,1) NOT NULL,
        cpr                 VARCHAR(10)    NOT NULL,
        kilde               NVARCHAR(50)   NOT NULL,
        dato                DATE           NOT NULL,
        materiale           NVARCHAR(100)  NULL,
        resultat            NVARCHAR(100)  NULL,
        oprettet_tidspunkt  DATETIME2(7)   NOT NULL
            CONSTRAINT DF_Elev_Sprogvurdering_oprettet DEFAULT (SYSDATETIME()),

        CONSTRAINT PK_Elev_Sprogvurdering PRIMARY KEY (sprogvurdering_id),
        CONSTRAINT FK_Elev_Sprogvurdering_Elev FOREIGN KEY (cpr)
            REFERENCES [dsa].[Elev] (cpr)
    );
    PRINT 'Created dsa.Elev_Sprogvurdering.';
END
GO

-- The student page reads one child's rows at a time.
IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_Elev_Sprogvurdering_cpr'
                 AND object_id = OBJECT_ID(N'[dsa].[Elev_Sprogvurdering]'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_Elev_Sprogvurdering_cpr
        ON [dsa].[Elev_Sprogvurdering] (cpr, dato);
    PRINT 'Created IX_Elev_Sprogvurdering_cpr.';
END
GO


SET NOEXEC OFF;
GO


-- Next:
--   (test) seed/seed_test_data.sql — now also fills Elev_Sprogvurdering.
