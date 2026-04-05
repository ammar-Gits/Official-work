-- ============================================================
-- Tenancies Module Database Schema (Estate Agency CRM)
-- MySQL 8.0+
--
-- Depends on:
--   estate_agency_crm.properties  (01_property_db.sql)
--   tenant_db.tenants             (03_tenant_db.sql)
-- ============================================================

CREATE DATABASE IF NOT EXISTS tenancies_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

ALTER DATABASE tenancies_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE tenancies_db;

-- ------------------------------------------------------------
-- Table: tenancies (main entity)
-- One record per tenancy agreement.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tenancies (
  id                          CHAR(36)        NOT NULL PRIMARY KEY,

  -- Reference
  tenancy_reference           VARCHAR(30)     NOT NULL UNIQUE COMMENT 'Auto-generated e.g. TEN-0001',

  -- Classification
  tenancy_type                VARCHAR(30)     NOT NULL DEFAULT 'Managed'
                                              COMMENT 'Managed | Let Only',
  status                      VARCHAR(30)     NOT NULL DEFAULT 'Pending'
                                              COMMENT 'Active | Pending | Terminated',

  -- Linked Records (cross-database references — application layer enforces FK logic)
  property_id                 CHAR(36)        NOT NULL COMMENT 'Ref: estate_agency_crm.properties.id',
  tenant_1_id                 CHAR(36)        NOT NULL COMMENT 'Primary tenant — Ref: tenant_db.tenants.id',
  tenant_2_id                 CHAR(36)        NULL     COMMENT 'Ref: tenant_db.tenants.id',
  tenant_3_id                 CHAR(36)        NULL     COMMENT 'Ref: tenant_db.tenants.id',
  tenant_4_id                 CHAR(36)        NULL     COMMENT 'Ref: tenant_db.tenants.id',

  -- ── Financial ─────────────────────────────────────────────
  rent                        DECIMAL(12,2)   NOT NULL,
  rent_frequency              VARCHAR(20)     NOT NULL DEFAULT 'PCM'
                                              COMMENT 'PCM | Weekly | Quarterly | Annually',

  management_fee              DECIMAL(12,2)   NULL,
  management_fee_type         VARCHAR(20)     NULL     COMMENT 'fixed | percentage',
  management_fee_exclude_vat  TINYINT(1)      NOT NULL DEFAULT 0
                                              COMMENT '1 = exclude VAT from management fee',

  let_fee                     DECIMAL(12,2)   NULL,
  let_fee_type                VARCHAR(20)     NULL     COMMENT 'fixed | percentage',

  -- ── Deposit ───────────────────────────────────────────────
  deposit                     DECIMAL(12,2)   NULL,
  deposit_held_by             VARCHAR(120)    NULL,
  deposit_reference           VARCHAR(100)    NULL,

  -- ── Agreement Dates ───────────────────────────────────────
  agreement_date              DATE            NOT NULL,
  start_date                  DATE            NOT NULL,
  term_months                 TINYINT UNSIGNED NOT NULL
                                              COMMENT '3 | 6 | 12 | 24 | 36 | 48 | 60',
  end_date                    DATE            NOT NULL,
  rent_due_date               TINYINT UNSIGNED NOT NULL
                                              COMMENT 'Day of month on which rent is due (1–28)',

  -- ── Notifying Utilities ───────────────────────────────────
  notified_gas                VARCHAR(20)     NOT NULL DEFAULT 'No'
                                              COMMENT 'Yes | No | Included | No gas supply',
  notified_electric           VARCHAR(20)     NOT NULL DEFAULT 'No'
                                              COMMENT 'Yes | No | Included',
  notified_water              VARCHAR(20)     NOT NULL DEFAULT 'No'
                                              COMMENT 'Yes | No | Included',
  notified_council            VARCHAR(20)     NOT NULL DEFAULT 'No'
                                              COMMENT 'Yes | No | Included',

  -- ── Utility Certificates ──────────────────────────────────
  how_to_rent_guide           VARCHAR(20)     NOT NULL DEFAULT 'No'
                                              COMMENT 'Yes | No',
  gas_certificate             VARCHAR(20)     NOT NULL DEFAULT 'No'
                                              COMMENT 'Yes | No | No gas supply',
  electric_certificate        VARCHAR(20)     NOT NULL DEFAULT 'No'
                                              COMMENT 'Yes | No',
  epc_certificate             VARCHAR(20)     NOT NULL DEFAULT 'No'
                                              COMMENT 'Yes | No',

  -- ── Meter Readings ────────────────────────────────────────
  gas_meter                   VARCHAR(20)     NOT NULL DEFAULT 'No'
                                              COMMENT 'Yes | No | Bills included',
  electric_meter              VARCHAR(20)     NOT NULL DEFAULT 'No'
                                              COMMENT 'Yes | No | Bills included',
  water_meter                 VARCHAR(20)     NOT NULL DEFAULT 'No'
                                              COMMENT 'Yes | No | Bills included',

  -- ── General ───────────────────────────────────────────────
  description                 TEXT            NULL,

  -- ── Audit ─────────────────────────────────────────────────
  deleted_at                  TIMESTAMP       NULL DEFAULT NULL,
  created_at                  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at                  TIMESTAMP       NOT NULL DEFAULT CURRENT_TIMESTAMP
                                                        ON UPDATE CURRENT_TIMESTAMP,

  -- ── Indexes ───────────────────────────────────────────────
  INDEX idx_tenancies_property_id   (property_id),
  INDEX idx_tenancies_tenant_1_id   (tenant_1_id),
  INDEX idx_tenancies_tenant_2_id   (tenant_2_id),
  INDEX idx_tenancies_tenant_3_id   (tenant_3_id),
  INDEX idx_tenancies_tenant_4_id   (tenant_4_id),
  INDEX idx_tenancies_status        (status),
  INDEX idx_tenancies_start_date    (start_date),
  INDEX idx_tenancies_end_date      (end_date),
  INDEX idx_tenancies_deleted_at    (deleted_at),

  -- ── Constraints ───────────────────────────────────────────
  CONSTRAINT chk_tenancies_rent_positive
    CHECK (rent > 0),
  CONSTRAINT chk_tenancies_deposit_nonnegative
    CHECK (deposit IS NULL OR deposit >= 0),
  CONSTRAINT chk_tenancies_management_fee_nonnegative
    CHECK (management_fee IS NULL OR management_fee >= 0),
  CONSTRAINT chk_tenancies_let_fee_nonnegative
    CHECK (let_fee IS NULL OR let_fee >= 0),
  CONSTRAINT chk_tenancies_rent_due_date
    CHECK (rent_due_date BETWEEN 1 AND 28),
  CONSTRAINT chk_tenancies_term_months
    CHECK (term_months IN (3, 6, 12, 24, 36, 48, 60)),
  CONSTRAINT chk_tenancies_end_after_start
    CHECK (end_date >= start_date),
  CONSTRAINT chk_tenancies_type
    CHECK (tenancy_type IN ('Managed', 'Let Only')),
  CONSTRAINT chk_tenancies_status
    CHECK (status IN ('Active', 'Pending', 'Terminated')),
  CONSTRAINT chk_tenancies_rent_frequency
    CHECK (rent_frequency IN ('PCM', 'Weekly', 'Quarterly', 'Annually')),
  CONSTRAINT chk_tenancies_management_fee_type
    CHECK (management_fee_type IS NULL OR management_fee_type IN ('fixed', 'percentage')),
  CONSTRAINT chk_tenancies_let_fee_type
    CHECK (let_fee_type IS NULL OR let_fee_type IN ('fixed', 'percentage')),
  CONSTRAINT chk_tenancies_notified_gas
    CHECK (notified_gas IN ('Yes', 'No', 'Included', 'No gas supply')),
  CONSTRAINT chk_tenancies_notified_electric
    CHECK (notified_electric IN ('Yes', 'No', 'Included')),
  CONSTRAINT chk_tenancies_notified_water
    CHECK (notified_water IN ('Yes', 'No', 'Included')),
  CONSTRAINT chk_tenancies_notified_council
    CHECK (notified_council IN ('Yes', 'No', 'Included')),
  CONSTRAINT chk_tenancies_how_to_rent_guide
    CHECK (how_to_rent_guide IN ('Yes', 'No')),
  CONSTRAINT chk_tenancies_gas_certificate
    CHECK (gas_certificate IN ('Yes', 'No', 'No gas supply')),
  CONSTRAINT chk_tenancies_electric_certificate
    CHECK (electric_certificate IN ('Yes', 'No')),
  CONSTRAINT chk_tenancies_epc_certificate
    CHECK (epc_certificate IN ('Yes', 'No')),
  CONSTRAINT chk_tenancies_gas_meter
    CHECK (gas_meter IN ('Yes', 'No', 'Bills included')),
  CONSTRAINT chk_tenancies_electric_meter
    CHECK (electric_meter IN ('Yes', 'No', 'Bills included')),
  CONSTRAINT chk_tenancies_water_meter
    CHECK (water_meter IN ('Yes', 'No', 'Bills included'))

) ENGINE=InnoDB COMMENT='Tenancy agreements linking properties and tenants';

-- ------------------------------------------------------------
-- Table: tenancy_notes
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tenancy_notes (
  id           CHAR(36)       NOT NULL PRIMARY KEY,
  tenancy_id   CHAR(36)       NOT NULL,
  note_type    VARCHAR(20)    NOT NULL DEFAULT 'General' COMMENT 'General | Action',
  title        VARCHAR(255)   NOT NULL DEFAULT '',
  note_text    LONGTEXT       NOT NULL,
  created_by   VARCHAR(120)   NULL,
  deleted_at   TIMESTAMP      NULL DEFAULT NULL,
  created_at   TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP      NULL DEFAULT NULL,
  INDEX idx_tenancy_notes_tenancy_id (tenancy_id)
) ENGINE=InnoDB COMMENT='Rich-text notes per tenancy';

-- Run these ALTER statements on existing databases:
-- ALTER TABLE tenancy_notes ADD COLUMN note_type VARCHAR(20) NOT NULL DEFAULT 'General' AFTER tenancy_id;
-- ALTER TABLE tenancy_notes ADD COLUMN title VARCHAR(255) NOT NULL DEFAULT '' AFTER note_type;
-- ALTER TABLE tenancy_notes MODIFY COLUMN note_text LONGTEXT NOT NULL;

-- ------------------------------------------------------------
-- Table: tenancy_documents
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tenancy_documents (
  id            CHAR(36)       NOT NULL PRIMARY KEY,
  tenancy_id    CHAR(36)       NOT NULL,
  document_name VARCHAR(255)   NOT NULL,
  document_url  TEXT           NOT NULL,
  document_type VARCHAR(100)   NULL,
  deleted_at    TIMESTAMP      NULL DEFAULT NULL,
  uploaded_at   TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tenancy_docs_tenancy_id (tenancy_id)
) ENGINE=InnoDB COMMENT='Documents attached to a tenancy';

-- ------------------------------------------------------------
-- Table: tenancy_certificates
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tenancy_certificates (
  id           CHAR(36)       NOT NULL PRIMARY KEY,
  tenancy_id   CHAR(36)       NOT NULL,
  cert_name    VARCHAR(255)   NOT NULL,
  cert_type    VARCHAR(100)   NULL,
  cert_url     TEXT           NULL,
  issue_date   DATE           NULL,
  expiry_date  DATE           NULL,
  deleted_at   TIMESTAMP      NULL DEFAULT NULL,
  created_at   TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tenancy_certs_tenancy_id (tenancy_id)
) ENGINE=InnoDB COMMENT='Legal certificates attached to a tenancy';

-- ------------------------------------------------------------
-- Table: tenancy_communications  (email / message log)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS tenancy_communications (
  id           CHAR(36)       NOT NULL PRIMARY KEY,
  tenancy_id   CHAR(36)       NOT NULL,
  from_name    VARCHAR(255)   NOT NULL,
  to_name      VARCHAR(255)   NULL,
  subject      VARCHAR(500)   NULL,
  message      TEXT           NOT NULL,
  date_time    DATETIME       NOT NULL,
  deleted_at   TIMESTAMP      NULL DEFAULT NULL,
  created_at   TIMESTAMP      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tenancy_comms_tenancy_id (tenancy_id)
) ENGINE=InnoDB COMMENT='Email / communication log per tenancy';
