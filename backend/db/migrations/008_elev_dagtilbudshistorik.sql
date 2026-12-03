-- Migration 008: dsa.Elev_Dagtilbudshistorik — the child's dagtilbud over time
-- Run once against the target database (test / prod), after 007.
-- Safe to re-run — every step checks before it changes anything.
--
-- Context (R24, 2026-12-03):
--   The student page's Skolehistorik tab becomes "Institutionshistorik": the
--   child's dagtilbud history on top, the school history under it. Until now
--   DSA knew nothing about dagtilbud over time — only three text fields on
--   the skolebegynder case, from the etableringsliste, with no dates.
--
--   The data comes from KMD I2 via LIS. A SAS job delivers it into this
--   table, as the school history is delivered into Elev_Skolehistorik; the
--   backend only reads it.
--
--   Built like Elev_Skolehistorik: one row per period, gyldig_til NULL marks
--   the current one, and the database allows at most one open period per
--   child. Unlike Elev_Skolehistorik there is no kilde column — the student
--   page does not show where a row came from (Q50).
--
--   dagtilbud    the dagtilbud (the area, e.g. "Dagtilbud Hasle")
--   afdeling     the institution or unit within it
--   dagtilbudstype  Dagpleje, Vuggestue, Børnehave, ...
--
--   If I2 turns out to have other fields, change this script before it runs
--   against production.

USE [DSA];
GO

IF OBJECT_ID(N'[dsa].[Elev]', N'U') IS NULL
   OR OBJECT_ID(N'[dsa].[Elev_Skolehistorik]', N'U') IS NULL
BEGIN
    RAISERROR('STOPPET: dsa.Elev eller dsa.Elev_Skolehistorik findes ikke. Koer migration 001-007 foerst.', 16, 1);
    SET NOEXEC ON;
END
GO


-- --- 1. dsa.Elev_Dagtilbudshistorik -------------------------------------------

IF OBJECT_ID(N'[dsa].[Elev_Dagtilbudshistorik]', N'U') IS NULL
BEGIN
    CREATE TABLE [dsa].[Elev_Dagtilbudshistorik] (
        dagtilbudshistorik_id  INT            IDENTITY(1,1) NOT NULL,
        cpr                    VARCHAR(10)    NOT NULL,
        dagtilbud              NVARCHAR(200)  NULL,
        afdeling               NVARCHAR(200)  NULL,
        dagtilbudstype         NVARCHAR(50)   NULL,
        gyldig_fra             DATE           NOT NULL,
        gyldig_til             DATE           NULL,
        oprettet_tidspunkt     DATETIME2(7)   NOT NULL
            CONSTRAINT DF_Elev_Dagtilbudshistorik_oprettet DEFAULT (SYSDATETIME()),

        CONSTRAINT PK_Elev_Dagtilbudshistorik PRIMARY KEY (dagtilbudshistorik_id),
        CONSTRAINT FK_Elev_Dagtilbudshistorik_Elev FOREIGN KEY (cpr)
            REFERENCES [dsa].[Elev] (cpr),
        CONSTRAINT CK_Elev_Dagtilbudshistorik_periode
            CHECK (gyldig_til IS NULL OR gyldig_til >= gyldig_fra)
    );
    PRINT 'Created dsa.Elev_Dagtilbudshistorik.';
END
GO

-- At most one open period (gyldig_til NULL) per child, as Elev_Skolehistorik.
IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'UX_Elev_Dagtilbudshistorik_aaben'
                 AND object_id = OBJECT_ID(N'[dsa].[Elev_Dagtilbudshistorik]'))
BEGIN
    CREATE UNIQUE NONCLUSTERED INDEX UX_Elev_Dagtilbudshistorik_aaben
        ON [dsa].[Elev_Dagtilbudshistorik] (cpr)
        WHERE gyldig_til IS NULL;
    PRINT 'Created UX_Elev_Dagtilbudshistorik_aaben.';
END
GO

-- The student page reads one child's rows at a time.
IF NOT EXISTS (SELECT 1 FROM sys.indexes
               WHERE name = N'IX_Elev_Dagtilbudshistorik_cpr'
                 AND object_id = OBJECT_ID(N'[dsa].[Elev_Dagtilbudshistorik]'))
BEGIN
    CREATE NONCLUSTERED INDEX IX_Elev_Dagtilbudshistorik_cpr
        ON [dsa].[Elev_Dagtilbudshistorik] (cpr, gyldig_fra);
    PRINT 'Created IX_Elev_Dagtilbudshistorik_cpr.';
END
GO


SET NOEXEC OFF;
GO


-- Next:
--   (test) seed/seed_test_data.sql — now also fills Elev_Dagtilbudshistorik.
