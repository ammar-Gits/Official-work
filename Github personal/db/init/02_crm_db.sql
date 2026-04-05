-- ============================================================
-- CRM / Contacts Module Database Schema
-- MySQL 8.0+
-- Integrates with existing Property Module (estate_agency_crm.properties)
-- ============================================================

CREATE DATABASE IF NOT EXISTS crm_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

ALTER DATABASE crm_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE crm_db;

-- ------------------------------------------------------------

-- Table: contacts (core contact entity)
-- Stores all contact information with type classification.
-- Address normalized to separate table for better structure.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contacts (
  id CHAR(36) NOT NULL PRIMARY KEY,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NULL,
  phone VARCHAR(20) NULL,
  contact_type ENUM('Vendor', 'Buyer', 'Landlord', 'Tenant', 'Contractor', 'Solicitor') NOT NULL,
  organization_name VARCHAR(255) NULL,
  account_holder_name VARCHAR(255) NULL,
  bank_name VARCHAR(255) NULL,
  sort_code VARCHAR(20) NULL,
  account_number VARCHAR(50) NULL,
  special_instruction1 VARCHAR(1024) NULL,
  special_instruction2 VARCHAR(1024) NULL,
  landlord_id_check TINYINT(1) NOT NULL DEFAULT 0,
  proof_of_address TINYINT(1) NOT NULL DEFAULT 0,
  passport TINYINT(1) NOT NULL DEFAULT 0,
  landlord_agreement TINYINT(1) NOT NULL DEFAULT 0,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uq_contacts_email (email),
  INDEX idx_contacts_type (contact_type),
  INDEX idx_contacts_created_at (created_at),
  INDEX idx_contacts_deleted_at (deleted_at)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: contact_addresses
-- Normalized address storage for contacts (1:1 relationship).
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contact_addresses (
  id CHAR(36) NOT NULL PRIMARY KEY,
  contact_id CHAR(36) NOT NULL,
  line1 VARCHAR(255) NOT NULL,
  line2 VARCHAR(255) NULL,
  city VARCHAR(120) NOT NULL,
  county VARCHAR(120) NULL,
  postcode VARCHAR(20) NOT NULL,
  country VARCHAR(100) NOT NULL DEFAULT 'United Kingdom',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uq_contact_addresses_contact_id (contact_id),
  INDEX idx_contact_addresses_contact_id (contact_id),
  CONSTRAINT fk_contact_addresses_contact
    FOREIGN KEY (contact_id)
    REFERENCES contacts(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: contact_notes
-- Stores multiple notes per contact for history tracking.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contact_notes (
  id CHAR(36) NOT NULL PRIMARY KEY,
  contact_id CHAR(36) NOT NULL,
  note_text TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by CHAR(36) NULL COMMENT 'FK placeholder to users module',
  deleted_at TIMESTAMP NULL DEFAULT NULL,

  INDEX idx_contact_notes_contact_id (contact_id),
  INDEX idx_contact_notes_created_at (created_at),
  INDEX idx_contact_notes_deleted_at (deleted_at),
  CONSTRAINT fk_contact_notes_contact
    FOREIGN KEY (contact_id)
    REFERENCES contacts(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: contact_documents
-- Stores document attachments linked to contacts.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contact_documents (
  id CHAR(36) NOT NULL PRIMARY KEY,
  contact_id CHAR(36) NOT NULL,
  document_name VARCHAR(255) NOT NULL,
  document_url VARCHAR(1024) NOT NULL,
  document_type VARCHAR(100) NULL COMMENT 'e.g., PDF, DOCX, JPG',
  uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,

  INDEX idx_contact_documents_contact_id (contact_id),
  INDEX idx_contact_documents_uploaded_at (uploaded_at),
  INDEX idx_contact_documents_deleted_at (deleted_at),
  CONSTRAINT fk_contact_documents_contact
    FOREIGN KEY (contact_id)
    REFERENCES contacts(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: communications
-- Tracks all interactions with contacts (calls, emails, meetings).
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS communications (
  id CHAR(36) NOT NULL PRIMARY KEY,
  contact_id CHAR(36) NOT NULL,
  type ENUM('Call', 'Email', 'Meeting', 'Message') NOT NULL,
  subject VARCHAR(255) NULL,
  description TEXT NULL,
  date_time DATETIME NOT NULL,
  created_by CHAR(36) NULL COMMENT 'FK placeholder to users module',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP NULL DEFAULT NULL,

  INDEX idx_communications_contact_id (contact_id),
  INDEX idx_communications_type (type),
  INDEX idx_communications_date_time (date_time),
  INDEX idx_communications_deleted_at (deleted_at),
  CONSTRAINT fk_communications_contact
    FOREIGN KEY (contact_id)
    REFERENCES contacts(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: contact_property (many-to-many relationship)
-- Links contacts to properties with specific roles.
-- Note: property_id references estate_agency_crm.properties.id (cross-database relation, FK optional depending on deployment)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contact_property (
  contact_id CHAR(36) NOT NULL,
  property_id CHAR(36) NOT NULL COMMENT 'References estate_agency_crm.properties.id (cross-database relation, FK optional depending on deployment)',
  role ENUM('Owner', 'Tenant', 'Buyer') NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  PRIMARY KEY (contact_id, property_id),
  INDEX idx_contact_property_contact_id (contact_id),
  INDEX idx_contact_property_property_id (property_id),
  INDEX idx_contact_property_role (role),
  CONSTRAINT fk_contact_property_contact
    FOREIGN KEY (contact_id)
    REFERENCES contacts(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
  -- Note: No FK to property_id due to cross-database constraint
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: contact_tenancy (future-ready many-to-many relationship)
-- Placeholder for tenancy module integration.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contact_tenancy (
  id CHAR(36) NOT NULL PRIMARY KEY,
  tenancy_id CHAR(36) NOT NULL COMMENT 'Placeholder FK to future tenancy table',
  contact_id CHAR(36) NOT NULL,
  role VARCHAR(100) NULL COMMENT 'e.g., Primary Tenant, Guarantor',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_contact_tenancy_tenancy_id (tenancy_id),
  INDEX idx_contact_tenancy_contact_id (contact_id),
  CONSTRAINT fk_contact_tenancy_contact
    FOREIGN KEY (contact_id)
    REFERENCES contacts(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: contact_activities
-- Tracks all activities and interactions with contacts for audit trail.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS contact_activities (
  id CHAR(36) NOT NULL PRIMARY KEY,
  contact_id CHAR(36) NOT NULL,
  activity_type ENUM('Call', 'Email', 'Meeting', 'Task', 'Note') NOT NULL,
  description TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_contact_activities_contact_id (contact_id),
  INDEX idx_contact_activities_type (activity_type),
  INDEX idx_contact_activities_created_at (created_at),
  CONSTRAINT fk_contact_activities_contact
    FOREIGN KEY (contact_id)
    REFERENCES contacts(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- Sample Seed Data (2-3 records per table)
-- ============================================================

-- Contacts
INSERT INTO contacts (
  id, full_name, email, phone, contact_type, organization_name
) VALUES
('c1111111-1111-1111-1111-111111111111', 'John Smith', 'john.smith@example.com', '+44-7700-900001', 'Landlord', 'Smith Properties'),
('c2222222-2222-2222-2222-222222222222', 'Emma Johnson', 'emma.johnson@example.com', '+44-7700-900002', 'Buyer', 'Johnson Real Estate'),
('c3333333-3333-3333-3333-333333333333', 'Michael Brown', 'michael.brown@example.com', '+44-7700-900003', 'Contractor', 'Brown Construction');

-- Contact Addresses
INSERT INTO contact_addresses (
  id, contact_id, line1, line2, city, county, postcode, country
) VALUES
('a1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', '123 Main Street', NULL, 'London', 'Greater London', 'SW1A 1AA', 'United Kingdom'),
('a2222222-2222-2222-2222-222222222222', 'c2222222-2222-2222-2222-222222222222', '456 Oak Avenue', 'Flat 5', 'Manchester', 'Greater Manchester', 'M1 1AA', 'United Kingdom'),
('a3333333-3333-3333-3333-333333333333', 'c3333333-3333-3333-3333-333333333333', '789 Pine Road', NULL, 'Birmingham', 'West Midlands', 'B2 2BB', 'United Kingdom');

-- Contact Notes
INSERT INTO contact_notes (
  id, contact_id, note_text, created_by
) VALUES
('n1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'Landlord prefers email communication. Property in good condition.', 'u1111111-1111-1111-1111-111111111111'),
('n2222222-2222-2222-2222-222222222222', 'c2222222-2222-2222-2222-222222222222', 'Buyer interested in 3-bed properties under £400k. First-time buyer.', 'u1111111-1111-1111-1111-111111111111'),
('n3333333-3333-3333-3333-333333333333', 'c3333333-3333-3333-3333-333333333333', 'Reliable contractor for plumbing work. Competitive rates.', 'u2222222-2222-2222-2222-222222222222');

-- Contact Documents
INSERT INTO contact_documents (
  id, contact_id, document_name, document_url, document_type
) VALUES
('d1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'ID_Document.pdf', 'https://cdn.example.com/contacts/john-smith/id.pdf', 'PDF'),
('d2222222-2222-2222-2222-222222222222', 'c2222222-2222-2222-2222-222222222222', 'Proof_of_Funds.pdf', 'https://cdn.example.com/contacts/emma-johnson/proof-funds.pdf', 'PDF'),
('d3333333-3333-3333-3333-333333333333', 'c3333333-3333-3333-3333-333333333333', 'Qualification_Certificate.pdf', 'https://cdn.example.com/contacts/michael-brown/cert.pdf', 'PDF');

-- Communications
INSERT INTO communications (
  id, contact_id, type, subject, description, date_time, created_by
) VALUES
('m1111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'Email', 'Property Maintenance Update', 'Discussed upcoming repairs and maintenance schedule.', '2026-04-01 10:00:00', 'u1111111-1111-1111-1111-111111111111'),
('m2222222-2222-2222-2222-222222222222', 'c2222222-2222-2222-2222-222222222222', 'Call', 'Viewing Confirmation', 'Confirmed viewing for PROP-0001 on April 15th.', '2026-04-02 14:30:00', 'u1111111-1111-1111-1111-111111111111'),
('m3333333-3333-3333-3333-333333333333', 'c3333333-3333-3333-3333-333333333333', 'Meeting', 'Contract Discussion', 'Met to discuss terms for bathroom renovation project.', '2026-04-03 11:00:00', 'u2222222-2222-2222-2222-222222222222');

-- Contact Property Relationships
INSERT INTO contact_property (
  contact_id, property_id, role
) VALUES
('c1111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111', 'Owner'),
('c2222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 'Buyer'),
('c3333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 'Buyer');

-- Contact Tenancy Relationships (placeholders)
INSERT INTO contact_tenancy (
  id, tenancy_id, contact_id, role
) VALUES
('t1111111-1111-1111-1111-111111111111', 'ten11111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'Landlord'),
('t2222222-2222-2222-2222-222222222222', 'ten22222-2222-2222-2222-222222222222', 'c2222222-2222-2222-2222-222222222222', 'Tenant'),
('t3333333-3333-3333-3333-333333333333', 'ten33333-3333-3333-3333-333333333333', 'c3333333-3333-3333-3333-333333333333', 'Guarantor');

-- Contact Activities
INSERT INTO contact_activities (
  id, contact_id, activity_type, description
) VALUES
('act11111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'Call', 'Initial contact call to discuss property management'),
('act22222-2222-2222-2222-222222222222', 'c2222222-2222-2222-2222-222222222222', 'Email', 'Sent property details and viewing request'),
('act33333-3333-3333-3333-333333333333', 'c3333333-3333-3333-3333-333333333333', 'Meeting', 'Site visit for maintenance assessment');
