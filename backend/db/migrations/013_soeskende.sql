-- Migration 013: dsa.Soeskende and dsa.Elev_Soeskende — one source for siblings
-- Run once against the target database (test / prod), after 012.
-- Safe to re-run — every step checks before it changes anything.
--
-- Context (R33, agreed 2026-12-16, Q103-Q107; the tables are R6's, Q73/Q75):
--   DSA had two sources for siblings: children sharing a custody holder in
--   Foraelder (only those with a case of their own in DSA), and the
--   etableringsliste's "søskendes skole" on Skolebegynder
--   (soeskende_skolekode). From now on there is one: borgerdata, delivered by
--   SAS into the two tables below. The etableringsliste only tells DSA that a
--   sibling is to start in 0. klasse — through the sibling's own
--   skolebegynder case, see view_Soeskende.
--
--   Elev_Soeskende   who is whose sibling, with history, like the other
--                    Elev_* tables (migration 006). One row per child, sibling
--                    and grundlag: two children who are half-siblings and live
--                    together have two rows, and moving apart closes only
--                    "Samme adresse". Both directions are stored (A->B and
--                    B->A). gyldig_til 9999-12-31 = current.
--   Soeskende        the sibling as they are now: name, protection, current
--                    school and class, and the school the source has them at
--                    from a later date (kommende_*), e.g. the next school
--                    year. One row for EVERY sibling, also one with a case in
--                    DSA, so the sibling's school always comes from here. SAS
--                    replaces the whole table every night, so it keeps no
--                    history.
--
--   Elev_Soeskende.cpr points to Elev. cpr_soeskende is not a foreign key to
--   Soeskende: SAS empties and refills Soeskende every night, which a
--   foreign key would refuse. view_Soeskende joins them.
--
--   skole_startdato is the first day of the sibling's unbroken stay at the
--   current school, computed by SAS from LIS — R6's søskendegaranti needs it.
--
--   The SAS job's fields are not known yet. If they differ, change this
--   script before it runs against production.

USE [DSA];
GO

IF OBJECT_ID(N'[dsa].[Elev]', N'U') IS NULL
BEGIN
    RAISERROR('STOPPET: dsa.Elev findes ikke. Koer migration 001-012 foerst.', 16, 1);
    SET NOEXEC ON;
END
GO


-- --- 1. dsa.Soeskende ----------------------------------------------------------

IF OBJECT_ID(N'[dsa].[Soeskende]', N'U') IS NULL
BEGIN
    CREATE TABLE [dsa].[Soeskende] (
        cpr                         VARCHAR(10)    NOT NULL,
        adresseringsnavn            NVARCHAR(200)  NULL,
        navne_adresse_beskyttelse   BIT            NULL,
        skolekode                   INT            NULL,
        klassetrin                  NVARCHAR(20)   NULL,
        klassebetegnelse            NVARCHAR(50)   NULL,
        skole_startdato             DATE           NULL,
        kommende_skolekode          INT            NULL,
        kommende_klassetrin         NVARCHAR(20)   NULL,
        kommende_klassebetegnelse   NVARCHAR(50)   NULL,
        kommende_startdato          DATE           NULL,
        opdateret_tidspunkt         DATETIME2(7)   NOT NULL
            CONSTRAINT DF_Soeskende_opdateret DEFAULT (SYSDATETIME()),

        CONSTRAINT PK_Soeskende PRIMARY KEY (cpr)
    );
    PRINT 'Created dsa.Soeskende.';
END
GO


-- --- 2. dsa.Elev_Soeskende -----------------------------------------------------

IF OBJECT_ID(N'[dsa].[Elev_Soeskende]', N'U') IS NULL
BEGIN
    CREATE TABLE [dsa].[Elev_Soeskende] (
        cpr             VARCHAR(10)    NOT NULL,
        cpr_soeskende   VARCHAR(10)    NOT NULL,
        grundlag        NVARCHAR(30)   NOT NULL,
        gyldig_fra      DATE           NOT NULL,
        gyldig_til      DATE           NOT NULL
            CONSTRAINT DF_Elev_Soeskende_gyldig_til DEFAULT ('99991231'),

        CONSTRAINT PK_Elev_Soeskende PRIMARY KEY (cpr, cpr_soeskende, grundlag, gyldig_fra),
        CONSTRAINT FK_Elev_Soeskende_Elev FOREIGN KEY (cpr)
            REFERENCES [dsa].[Elev] (cpr),
        CONSTRAINT CK_Elev_Soeskende_grundlag
            CHECK (grundlag IN (N'Fælles forælder', N'Samme adresse')),
        CONSTRAINT CK_Elev_Soeskende_periode CHECK (gyldig_til >= gyldig_fra),
        CONSTRAINT CK_Elev_Soeskende_ikke_sig_selv CHECK (cpr <> cpr_soeskende)
    );
    PRINT 'Created dsa.Elev_Soeskende.';
END
GO


SET NOEXEC OFF;
GO


-- Next:
--   1. views/view_Soeskende.sql        (new; reads the two tables)
--   2. views/view_Skolebegyndere.sql   (soeskende_skole now from view_Soeskende)
--   3. (test) seed/seed_test_data.sql  (now also fills the two tables)
