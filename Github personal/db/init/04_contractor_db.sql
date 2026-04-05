-- ============================================================
-- Contractors Module — Extension of CRM Contacts
-- MySQL 8.0+
-- Extends: crm_db.contacts, crm_db.contact_addresses
-- ============================================================

USE crm_db;

-- ------------------------------------------------------------
-- Table: contractors
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contractors (
  id                   CHAR(36)      NOT NULL PRIMARY KEY,
  contact_id           CHAR(36)      NOT NULL,
  contact_number       VARCHAR(50)   NOT NULL COMMENT 'Unique contractor reference number e.g. CON-0001',
  first_name           VARCHAR(120)  NOT NULL,
  last_name            VARCHAR(120)  NOT NULL,
  description          TEXT          NULL COMMENT 'Skills, specialisms, or general notes about the contractor',
  account_holder_name  VARCHAR(255)  NULL,
  bank_name            VARCHAR(255)  NULL,
  sort_code            VARCHAR(20)   NULL   COMMENT 'Format: XX-XX-XX',
  account_number       VARCHAR(50)   NULL,
  created_at           TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at           TIMESTAMP     NULL     DEFAULT NULL,

  UNIQUE KEY uq_contractors_contact_id     (contact_id),
  UNIQUE KEY uq_contractors_contact_number (contact_number),
  INDEX idx_contractors_last_name          (last_name),
  INDEX idx_contractors_deleted_at         (deleted_at),

  CONSTRAINT fk_contractors_contact
    FOREIGN KEY (contact_id)
    REFERENCES contacts(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE

) ENGINE=InnoDB COMMENT='Contractor-specific profile data; address stored in contact_addresses';


-- ============================================================
-- Sample Seed Data
-- ============================================================

-- 1. Insert base contact records
INSERT IGNORE INTO contacts (
  id,
  full_name,
  email,
  phone,
  contact_type,
  organization_name,
  account_holder_name,
  bank_name,
  sort_code,
  account_number
) VALUES
(
  'ccon1111-1111-1111-1111-111111111111',
  'James Carter',
  'james.carter@buildright.co.uk',
  '+44-7911-123456',
  'Contractor',
  'BuildRight Ltd',
  'James Carter',
  'Barclays Bank',
  '20-00-00',
  '12345678'
),
(
  'ccon2222-2222-2222-2222-222222222222',
  'Sarah Patel',
  'sarah.patel@spelectrical.co.uk',
  '+44-7922-654321',
  'Contractor',
  'SP Electrical Services',
  'Sarah Patel',
  'HSBC Bank',
  '40-00-00',
  '87654321'
);

-- 2. Insert contractor-specific profile rows
INSERT IGNORE INTO contractors (
  id,
  contact_id,
  contact_number,
  first_name,
  last_name,
  description,
  account_holder_name,
  bank_name,
  sort_code,
  account_number
) VALUES
(
  'con11111-1111-1111-1111-111111111111',
  'ccon1111-1111-1111-1111-111111111111',
  'CON-0001',
  'James',
  'Carter',
  'General builder specialising in kitchen and bathroom renovations. CSCS card holder. Available weekdays.',
  'James Carter',
  'Barclays Bank',
  '20-00-00',
  '12345678'
),
(
  'con22222-2222-2222-2222-222222222222',
  'ccon2222-2222-2222-2222-222222222222',
  'CON-0002',
  'Sarah',
  'Patel',
  'Qualified electrician (Part P registered). Specialises in rewires, consumer unit upgrades, and EICRs.',
  'Sarah Patel',
  'HSBC Bank',
  '40-00-00',
  '87654321'
);

-- 3. Insert addresses
INSERT IGNORE INTO contact_addresses (
  id,
  contact_id,
  line1,
  line2,
  city,
  county,
  postcode,
  country
) VALUES
(
  'acon1111-1111-1111-1111-111111111111',
  'ccon1111-1111-1111-1111-111111111111',
  '12 Victoria Road',
  'BuildRight Ltd',
  'Leeds',
  'West Yorkshire',
  'LS1 4AP',
  'United Kingdom'
),
(
  'acon2222-2222-2222-2222-222222222222',
  'ccon2222-2222-2222-2222-222222222222',
  '7 Elmwood Close',
  'Unit 3, SP Electrical',
  'Bristol',
  'Avon',
  'BS1 5TR',
  'United Kingdom'
);


-- ============================================================
-- Useful Views
-- ============================================================

CREATE OR REPLACE VIEW v_contractor_profiles AS
SELECT
  con.contact_number,
  con.first_name,
  con.last_name,
  c.email,
  c.phone,
  c.organization_name                   AS company,
  CONCAT(ca.line1,
    IFNULL(CONCAT(', ', ca.line2), '')) AS address_line,
  ca.city,
  ca.county                             AS area,
  ca.postcode,
  ca.country,
  con.account_holder_name,
  con.bank_name,
  con.sort_code,
  con.account_number,
  con.description,
  con.created_at,
  con.deleted_at
FROM contractors con
JOIN contacts c            ON c.id         = con.contact_id
LEFT JOIN contact_addresses ca ON ca.contact_id = con.contact_id
WHERE con.deleted_at IS NULL
  AND c.deleted_at   IS NULL;