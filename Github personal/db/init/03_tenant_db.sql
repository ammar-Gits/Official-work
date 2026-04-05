-- ============================================================
-- Tenants Module Database Schema
-- MySQL 8.0+
-- ============================================================

CREATE DATABASE IF NOT EXISTS tenant_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

ALTER DATABASE tenant_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE tenant_db;

-- ------------------------------------------------------------
-- Table: tenants
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS tenants (
  id CHAR(36) NOT NULL PRIMARY KEY,
  tenant_type ENUM('Private', 'Organization') NOT NULL DEFAULT 'Private',
  title ENUM('Mr', 'Mrs', 'Dr', 'Miss', 'Ms') NULL,
  date_of_birth DATE NULL,
  ni_number VARCHAR(50) NULL,
  contact_name VARCHAR(255) NULL,
  username VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  email_2 VARCHAR(255) NULL,
  email_3 VARCHAR(255) NULL,
  email_4 VARCHAR(255) NULL,
  phone VARCHAR(20) NULL,
  special_instruction_1 TEXT NULL,
  special_instruction_2 TEXT NULL,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_tenants_tenant_type (tenant_type),
  INDEX idx_tenants_username (username),
  INDEX idx_tenants_deleted_at (deleted_at)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: tenant_addresses
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS tenant_addresses (
  id CHAR(36) NOT NULL PRIMARY KEY,
  tenant_id CHAR(36) NOT NULL,
  company_or_flat VARCHAR(255) NULL,
  door_number VARCHAR(50) NULL,
  address_line1 VARCHAR(255) NOT NULL,
  address_line2 VARCHAR(255) NULL,
  area_name VARCHAR(255) NULL,
  city VARCHAR(120) NOT NULL,
  postcode VARCHAR(20) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_tenant_addresses_tenant_id (tenant_id),
  CONSTRAINT fk_tenant_addresses_tenant
    FOREIGN KEY (tenant_id)
    REFERENCES tenants(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: tenant_checks
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS tenant_checks (
  id CHAR(36) NOT NULL PRIMARY KEY,
  tenant_id CHAR(36) NOT NULL,
  check_type ENUM(
    'ID_CHECK',
    'PROOF_OF_ADDRESS',
    'PASSPORT',
    'PROOF_OF_INCOME',
    'BANK_STATEMENT',
    'REFERENCES',
    'CREDIT_CHECK'
  ) NOT NULL,
  status ENUM('Pending', 'Verified', 'Rejected') NOT NULL DEFAULT 'Pending',
  verified_at DATETIME NULL,
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uq_tenant_checks_tenant_type (tenant_id, check_type),
  INDEX idx_tenant_checks_tenant_id (tenant_id),
  INDEX idx_tenant_checks_status (status),
  INDEX idx_tenant_checks_type (check_type),
  CONSTRAINT fk_tenant_checks_tenant
    FOREIGN KEY (tenant_id)
    REFERENCES tenants(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: tenant_bank_details
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS tenant_bank_details (
  id CHAR(36) NOT NULL PRIMARY KEY,
  tenant_id CHAR(36) NOT NULL,
  account_holder_name VARCHAR(255) NOT NULL,
  bank_name VARCHAR(255) NOT NULL,
  sort_code VARCHAR(10) NOT NULL,
  account_number VARCHAR(20) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_tenant_bank_details_tenant_id (tenant_id),
  CONSTRAINT fk_tenant_bank_details_tenant
    FOREIGN KEY (tenant_id)
    REFERENCES tenants(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: tenant_tenancy
-- ------------------------------------------------------------
-- Table: tenant_notes
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS tenant_notes (
  id CHAR(36) NOT NULL PRIMARY KEY,
  tenant_id CHAR(36) NOT NULL,
  note TEXT NOT NULL,
  created_by VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_tenant_notes_tenant_id (tenant_id),
  CONSTRAINT fk_tenant_notes_tenant
    FOREIGN KEY (tenant_id)
    REFERENCES tenants(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;
-- ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS tenant_tenancy (
  id CHAR(36) NOT NULL PRIMARY KEY,
  tenant_id CHAR(36) NOT NULL,
  tenancy_id CHAR(36) NOT NULL COMMENT 'Placeholder FK to future tenancy table',
  role VARCHAR(100) NOT NULL COMMENT 'e.g., Primary Tenant, Co-Tenant, Guarantor',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_tenant_tenancy_tenant_id (tenant_id),
  INDEX idx_tenant_tenancy_tenancy_id (tenancy_id),
  INDEX idx_tenant_tenancy_role (role),
  CONSTRAINT fk_tenant_tenancy_tenant
    FOREIGN KEY (tenant_id)
    REFERENCES tenants(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- Sample Seed Data
-- ============================================================

INSERT INTO tenants (id, tenant_type, title, date_of_birth, ni_number, contact_name, username, email, email_2, email_3, email_4, phone, special_instruction_1, special_instruction_2) VALUES
('ten11111-1111-1111-1111-111111111111', 'Private',      'Mr',  '1985-03-20', 'AB123456C', 'John Smith',    'john.smith',    'john.smith@example.com',    'john.smith+1@example.com', NULL, NULL, '+44 7700 900001', 'Prefers morning calls only',        'Has a cat'),
('ten22222-2222-2222-2222-222222222222', 'Private',      'Mrs', '1990-07-14', 'CD789012E', 'Emma Johnson',  'emma.johnson',  'emma.johnson@example.com',  NULL,                       NULL, NULL, '+44 7700 900002', 'Allergic to pets in property',      NULL),
('ten33333-3333-3333-3333-333333333333', 'Organization', NULL,  NULL,         'EF345678G', 'Michael Brown', 'michael.brown', 'michael.brown@example.com', NULL,                       NULL, NULL, '+44 7700 900003', 'Requires ground floor access only', 'Company lease agreement needed');

INSERT INTO tenant_addresses (id, tenant_id, company_or_flat, door_number, address_line1, address_line2, area_name, city, postcode) VALUES
('tad11111-1111-1111-1111-111111111111', 'ten11111-1111-1111-1111-111111111111', 'Flat 2A', '2A', '123 Main Street',   NULL,      'City Centre', 'London',     'SW1A 1AA'),
('tad22222-2222-2222-2222-222222222222', 'ten22222-2222-2222-2222-222222222222', NULL,      '56', '456 Oak Avenue',    'Floor 3', 'Didsbury',    'Manchester', 'M20 2AA'),
('tad33333-3333-3333-3333-333333333333', 'ten33333-3333-3333-3333-333333333333', 'Unit 5',  '5',  '789 Business Park', 'Block B', 'Digbeth',     'Birmingham', 'B5 5TH');

INSERT INTO tenant_checks (id, tenant_id, check_type, status, verified_at, notes) VALUES
('tck11111-1111-1111-1111-111111111111', 'ten11111-1111-1111-1111-111111111111', 'ID_CHECK',         'Verified', '2026-01-10 09:00:00', 'Passport verified successfully'),
('tck11112-1111-1111-1111-111111111111', 'ten11111-1111-1111-1111-111111111111', 'PROOF_OF_ADDRESS', 'Verified', '2026-01-11 10:00:00', 'Utility bill accepted'),
('tck11113-1111-1111-1111-111111111111', 'ten11111-1111-1111-1111-111111111111', 'CREDIT_CHECK',     'Verified', '2026-01-12 11:00:00', 'Credit score: Excellent'),
('tck22221-2222-2222-2222-222222222222', 'ten22222-2222-2222-2222-222222222222', 'ID_CHECK',         'Verified', '2026-02-05 09:30:00', 'Driving licence verified'),
('tck22222-2222-2222-2222-222222222222', 'ten22222-2222-2222-2222-222222222222', 'BANK_STATEMENT',   'Pending',  NULL,                  'Awaiting 3 months statements'),
('tck33331-3333-3333-3333-333333333333', 'ten33333-3333-3333-3333-333333333333', 'ID_CHECK',         'Verified', '2026-03-01 10:00:00', 'Company registration verified'),
('tck33332-3333-3333-3333-333333333333', 'ten33333-3333-3333-3333-333333333333', 'REFERENCES',       'Rejected', '2026-03-05 14:00:00', 'Previous landlord reference unsatisfactory');

INSERT INTO tenant_bank_details (id, tenant_id, account_holder_name, bank_name, sort_code, account_number) VALUES
('tbd11111-1111-1111-1111-111111111111', 'ten11111-1111-1111-1111-111111111111', 'John Smith',    'Barclays Bank', '20-00-00', '31926819'),
('tbd22222-2222-2222-2222-222222222222', 'ten22222-2222-2222-2222-222222222222', 'Emma Johnson',  'HSBC Bank',     '40-00-00', '12345678'),
('tbd33333-3333-3333-3333-333333333333', 'ten33333-3333-3333-3333-333333333333', 'Michael Brown', 'Lloyds Bank',   '30-00-00', '87654321');

INSERT INTO tenant_tenancy (id, tenant_id, tenancy_id, role) VALUES
('ttl11111-1111-1111-1111-111111111111', 'ten11111-1111-1111-1111-111111111111', 'tny11111-1111-1111-1111-111111111111', 'Primary Tenant'),
('ttl22222-2222-2222-2222-222222222222', 'ten22222-2222-2222-2222-222222222222', 'tny11111-1111-1111-1111-111111111111', 'Co-Tenant'),
('ttl33333-3333-3333-3333-333333333333', 'ten33333-3333-3333-3333-333333333333', 'tny22222-2222-2222-2222-222222222222', 'Guarantor');