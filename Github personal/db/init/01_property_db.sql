-- ============================================================
-- Property Module Database Schema (Estate Agency CRM)
-- MySQL 8.0+
--
-- Single schema file: run this for new installs. For databases that
-- still use the older ENUM columns / missing letting fields, see the
-- optional legacy upgrade block at the end of this file (uncomment
-- and run once in the MySQL client).
-- ============================================================

CREATE DATABASE IF NOT EXISTS estate_agency_crm
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

ALTER DATABASE estate_agency_crm CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

USE estate_agency_crm;

-- ------------------------------------------------------------
-- Table: properties (main entity)
-- Stores core property attributes and lifecycle status.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS properties (
  id CHAR(36) NOT NULL PRIMARY KEY,
  owner_id CHAR(36) NOT NULL COMMENT 'FK to contacts (landlord/owner)',
  property_reference VARCHAR(30) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL COMMENT 'Property name (display title for lists and detail)',
  short_description VARCHAR(500) NULL,
  description TEXT NULL,
  property_category VARCHAR(50) NOT NULL DEFAULT 'Letting',
  property_type VARCHAR(80) NOT NULL,
  tenure VARCHAR(30) NOT NULL DEFAULT 'Tenancy' COMMENT 'e.g., Freehold, Leasehold, Tenancy',
  bedrooms TINYINT UNSIGNED NOT NULL DEFAULT 0,
  bathrooms TINYINT UNSIGNED NOT NULL DEFAULT 0,
  receptions TINYINT UNSIGNED NOT NULL DEFAULT 0,
  internal_area_sqm DECIMAL(10,2) NULL,
  size_area VARCHAR(255) NULL,
  plot_area_sqm DECIMAL(10,2) NULL,
  listed_price DECIMAL(14,2) NULL,
  price_rent_label VARCHAR(20) NULL,
  letting_type VARCHAR(30) NULL,
  let_fee_type VARCHAR(30) NULL,
  let_fee_plus_vat DECIMAL(12,2) NULL,
  property_keys VARCHAR(30) NULL,
  check_meter_location TINYINT(1) NOT NULL DEFAULT 0,
  check_epc TINYINT(1) NOT NULL DEFAULT 0,
  check_shutters TINYINT(1) NOT NULL DEFAULT 0,
  check_electrical TINYINT(1) NOT NULL DEFAULT 0,
  property_feature_1 VARCHAR(255) NULL,
  property_feature_2 VARCHAR(255) NULL,
  property_feature_3 VARCHAR(255) NULL,
  property_feature_4 VARCHAR(255) NULL,
  property_feature_5 VARCHAR(255) NULL,
  property_feature_6 VARCHAR(255) NULL,
  property_feature_7 VARCHAR(255) NULL,
  property_feature_8 VARCHAR(255) NULL,
  property_feature_9 VARCHAR(255) NULL,
  property_feature_10 VARCHAR(255) NULL,
  meter_location TEXT NULL,
  landlord_requirements TEXT NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'Available',
  available_from DATE NULL,
  notes TEXT NULL,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_properties_owner_id (owner_id),
  INDEX idx_properties_status (status),
  INDEX idx_properties_owner_status (owner_id, status),
  INDEX idx_properties_deleted_at (deleted_at),
  FULLTEXT INDEX ftx_properties_title_description (title, description),
  CONSTRAINT chk_properties_internal_area_nonnegative CHECK (internal_area_sqm IS NULL OR internal_area_sqm >= 0),
  CONSTRAINT chk_properties_plot_area_nonnegative CHECK (plot_area_sqm IS NULL OR plot_area_sqm >= 0),
  CONSTRAINT chk_properties_listed_price_nonnegative CHECK (listed_price IS NULL OR listed_price >= 0)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: addresses
-- One-to-one with properties (linked, not embedded).
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS addresses (
  id CHAR(36) NOT NULL PRIMARY KEY,
  property_id CHAR(36) NOT NULL,
  door_number VARCHAR(50) NULL,
  company_or_flat VARCHAR(255) NULL,
  line1 VARCHAR(255) NOT NULL,
  line2 VARCHAR(255) NULL,
  area_name VARCHAR(120) NULL,
  city VARCHAR(120) NOT NULL,
  county VARCHAR(120) NULL,
  postcode VARCHAR(20) NOT NULL,
  country VARCHAR(100) NOT NULL DEFAULT 'United Kingdom',
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  UNIQUE KEY uq_addresses_property_id (property_id),
  INDEX idx_addresses_property_id (property_id),
  CONSTRAINT fk_addresses_property
    FOREIGN KEY (property_id)
    REFERENCES properties(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: media
-- Stores photos, floorplans, and documents linked to properties.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS media (
  id CHAR(36) NOT NULL PRIMARY KEY,
  property_id CHAR(36) NOT NULL,
  media_type ENUM('Photo', 'Floorplan', 'Document') NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_url VARCHAR(1024) NOT NULL,
  mime_type VARCHAR(100) NULL,
  file_size_bytes BIGINT UNSIGNED NULL,
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INT UNSIGNED NOT NULL DEFAULT 0,
  uploaded_by CHAR(36) NULL COMMENT 'FK placeholder to users module',
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_media_property_id (property_id),
  INDEX idx_media_type (media_type),
  INDEX idx_media_property_type (property_id, media_type),
  INDEX idx_media_deleted_at (deleted_at),
  CONSTRAINT fk_media_property
    FOREIGN KEY (property_id)
    REFERENCES properties(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: compliance
-- Tracks EPC, Gas, EICR, Licensing and related documents.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS compliance (
  id CHAR(36) NOT NULL PRIMARY KEY,
  property_id CHAR(36) NOT NULL,
  compliance_type ENUM('EPC', 'Gas', 'EICR', 'Licensing') NOT NULL,
  compliance_status ENUM('Valid', 'ExpiringSoon', 'Expired', 'Pending') NOT NULL DEFAULT 'Pending',
  certificate_number VARCHAR(100) NULL,
  issue_date DATE NULL,
  expiry_date DATE NULL,
  document_url VARCHAR(1024) NULL,
  issued_by VARCHAR(255) NULL,
  remarks TEXT NULL,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_compliance_property_id (property_id),
  INDEX idx_compliance_type_status (compliance_type, compliance_status),
  INDEX idx_compliance_property_type_status (property_id, compliance_type, compliance_status),
  INDEX idx_compliance_deleted_at (deleted_at),
  CONSTRAINT chk_compliance_date_order CHECK (expiry_date IS NULL OR issue_date IS NULL OR expiry_date >= issue_date),
  CONSTRAINT fk_compliance_property
    FOREIGN KEY (property_id)
    REFERENCES properties(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: viewings
-- Stores viewing logs/history per property.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS viewings (
  id CHAR(36) NOT NULL PRIMARY KEY,
  property_id CHAR(36) NOT NULL,
  scheduled_at DATETIME NOT NULL,
  viewed_at DATETIME NULL,
  viewer_name VARCHAR(255) NOT NULL,
  viewer_contact VARCHAR(100) NULL,
  agent_id CHAR(36) NULL COMMENT 'FK placeholder to users module',
  outcome VARCHAR(100) NULL COMMENT 'e.g., Interested, Not Interested, Follow-up',
  feedback TEXT NULL,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_viewings_property_id (property_id),
  INDEX idx_viewings_scheduled_at (scheduled_at),
  INDEX idx_viewings_property_scheduled (property_id, scheduled_at),
  INDEX idx_viewings_deleted_at (deleted_at),
  CONSTRAINT fk_viewings_property
    FOREIGN KEY (property_id)
    REFERENCES properties(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: offers
-- Stores offer logs/history per property.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS offers (
  id CHAR(36) NOT NULL PRIMARY KEY,
  property_id CHAR(36) NOT NULL,
  offered_by_name VARCHAR(255) NOT NULL,
  offered_by_contact VARCHAR(100) NULL,
  amount DECIMAL(14,2) NOT NULL,
  currency_code CHAR(3) NOT NULL DEFAULT 'GBP',
  offer_date DATE NOT NULL,
  status ENUM('Submitted', 'UnderReview', 'Accepted', 'Rejected', 'Withdrawn') NOT NULL DEFAULT 'Submitted',
  response_date DATE NULL,
  notes TEXT NULL,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_offers_property_id (property_id),
  INDEX idx_offers_status (status),
  INDEX idx_offers_property_status (property_id, status),
  INDEX idx_offers_deleted_at (deleted_at),
  CONSTRAINT chk_offers_amount_positive CHECK (amount > 0),
  CONSTRAINT fk_offers_property
    FOREIGN KEY (property_id)
    REFERENCES properties(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: maintenance
-- Stores maintenance history per property.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS maintenance (
  id CHAR(36) NOT NULL PRIMARY KEY,
  property_id CHAR(36) NOT NULL,
  issue_title VARCHAR(255) NOT NULL,
  issue_description TEXT NULL,
  reported_date DATE NOT NULL,
  assigned_vendor VARCHAR(255) NULL,
  cost DECIMAL(12,2) NULL,
  status ENUM('Open', 'InProgress', 'Completed') NOT NULL DEFAULT 'Open',
  completed_date DATE NULL,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_maintenance_property_id (property_id),
  INDEX idx_maintenance_status (status),
  INDEX idx_maintenance_property_status (property_id, status),
  INDEX idx_maintenance_deleted_at (deleted_at),
  CONSTRAINT chk_maintenance_cost_nonnegative CHECK (cost IS NULL OR cost >= 0),
  CONSTRAINT chk_maintenance_completed_date CHECK (completed_date IS NULL OR completed_date >= reported_date),
  CONSTRAINT fk_maintenance_property
    FOREIGN KEY (property_id)
    REFERENCES properties(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: portal_listings
-- Tracks portal listing history and status changes.
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS portal_listings (
  id CHAR(36) NOT NULL PRIMARY KEY,
  property_id CHAR(36) NOT NULL,
  portal_name VARCHAR(100) NOT NULL COMMENT 'e.g., Rightmove, Zoopla, OnTheMarket',
  external_listing_id VARCHAR(150) NULL,
  listing_url VARCHAR(1024) NULL,
  listing_status ENUM('Draft', 'Published', 'Paused', 'Removed') NOT NULL DEFAULT 'Draft',
  listed_at DATETIME NULL,
  delisted_at DATETIME NULL,
  last_synced_at DATETIME NULL,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_portal_listings_property_id (property_id),
  INDEX idx_portal_listings_status (listing_status),
  INDEX idx_portal_listings_property_status (property_id, listing_status),
  INDEX idx_portal_listings_deleted_at (deleted_at),
  CONSTRAINT chk_portal_listing_dates CHECK (delisted_at IS NULL OR listed_at IS NULL OR delisted_at >= listed_at),
  CONSTRAINT fk_portal_listings_property
    FOREIGN KEY (property_id)
    REFERENCES properties(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Table: property_tenancy_agreements
-- Tenancy agreement records linked to a property (lettings).
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS property_tenancy_agreements (
  id CHAR(36) NOT NULL PRIMARY KEY,
  property_id CHAR(36) NOT NULL,
  agreement_name VARCHAR(255) NULL,
  tenant_names VARCHAR(500) NULL,
  start_date DATE NULL,
  end_date DATE NULL,
  document_url VARCHAR(1024) NULL,
  notes TEXT NULL,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_property_tenancy_agreements_property_id (property_id),
  INDEX idx_property_tenancy_agreements_deleted_at (deleted_at),
  CONSTRAINT chk_property_tenancy_agreement_dates CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date),
  CONSTRAINT fk_property_tenancy_agreements_property
    FOREIGN KEY (property_id)
    REFERENCES properties(id)
    ON DELETE CASCADE
    ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Trigger: only one accepted offer per property
-- Blocks inserts/updates that would create multiple accepted offers.
-- ------------------------------------------------------------
DROP TRIGGER IF EXISTS trg_offers_one_accepted_insert;
DROP TRIGGER IF EXISTS trg_offers_one_accepted_update;

DELIMITER $$

CREATE TRIGGER trg_offers_one_accepted_insert
BEFORE INSERT ON offers
FOR EACH ROW
BEGIN
  IF NEW.status = 'Accepted' THEN
    IF EXISTS (
      SELECT 1
      FROM offers o
      WHERE o.property_id = NEW.property_id
        AND o.status = 'Accepted'
        AND o.deleted_at IS NULL
    ) THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Only one accepted offer is allowed per property.';
    END IF;
  END IF;
END$$

CREATE TRIGGER trg_offers_one_accepted_update
BEFORE UPDATE ON offers
FOR EACH ROW
BEGIN
  IF NEW.status = 'Accepted' THEN
    IF EXISTS (
      SELECT 1
      FROM offers o
      WHERE o.property_id = NEW.property_id
        AND o.status = 'Accepted'
        AND o.id <> NEW.id
        AND o.deleted_at IS NULL
    ) THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Only one accepted offer is allowed per property.';
    END IF;
  END IF;
END$$

DELIMITER ;

-- ============================================================
-- Sample Seed Data (2-3 records per table)
-- ============================================================

-- Properties
INSERT INTO properties (
  id, owner_id, property_reference, title, description, property_type, tenure,
  bedrooms, bathrooms, receptions, internal_area_sqm, plot_area_sqm, listed_price,
  status, available_from, notes
) VALUES
('11111111-1111-1111-1111-111111111111', 'c1111111-1111-1111-1111-111111111111', 'PROP-0001', 'Modern 2-Bed Apartment', 'City center apartment with balcony', 'Apartment', 'Leasehold', 2, 1, 1, 78.50, NULL, 285000.00, 'Available', '2026-04-15', 'Ready for viewings'),
('22222222-2222-2222-2222-222222222222', 'c2222222-2222-2222-2222-222222222222', 'PROP-0002', 'Family 4-Bed House', 'Detached home with garden', 'House', 'Freehold', 4, 2, 2, 162.00, 420.00, 525000.00, 'UnderOffer', NULL, 'Offer accepted subject to checks'),
('33333333-3333-3333-3333-333333333333', 'c3333333-3333-3333-3333-333333333333', 'PROP-0003', '1-Bed Letting Flat', 'Ideal for professionals', 'Flat', 'Tenancy', 1, 1, 1, 52.00, NULL, 1200.00, 'Let', '2026-03-01', 'Let agreed');

-- Addresses (1:1 with properties)
INSERT INTO addresses (
  id, property_id, door_number, company_or_flat, line1, line2, area_name, city, county, postcode, country, latitude, longitude
) VALUES
('44444444-4444-4444-4444-444444444441', '11111111-1111-1111-1111-111111111111', '12', NULL, 'Baker Street', 'Apt 4B', 'Marylebone', 'London', 'Greater London', 'NW1 6XE', 'United Kingdom', 51.5237670, -0.1585557),
('44444444-4444-4444-4444-444444444442', '22222222-2222-2222-2222-222222222222', '9', NULL, 'Willow Close', NULL, NULL, 'Manchester', 'Greater Manchester', 'M14 6AB', 'United Kingdom', 53.4512330, -2.2214450),
('44444444-4444-4444-4444-444444444443', '33333333-3333-3333-3333-333333333333', '77', NULL, 'Riverside Road', 'Flat 2', NULL, 'Birmingham', 'West Midlands', 'B1 1AA', 'United Kingdom', 52.4796992, -1.9026911);

-- Media
INSERT INTO media (
  id, property_id, media_type, file_name, file_url, mime_type, file_size_bytes,
  is_primary, display_order, uploaded_by
) VALUES
('55555555-5555-5555-5555-555555555551', '11111111-1111-1111-1111-111111111111', 'Photo', 'front-elevation.jpg', 'https://cdn.example.com/properties/PROP-0001/front-elevation.jpg', 'image/jpeg', 356712, TRUE, 1, 'bbbbbbb1-bbbb-bbbb-bbbb-bbbbbbbbbbb1'),
('55555555-5555-5555-5555-555555555552', '11111111-1111-1111-1111-111111111111', 'Floorplan', 'floorplan.pdf', 'https://cdn.example.com/properties/PROP-0001/floorplan.pdf', 'application/pdf', 125893, FALSE, 2, 'bbbbbbb1-bbbb-bbbb-bbbb-bbbbbbbbbbb1'),
('55555555-5555-5555-5555-555555555553', '22222222-2222-2222-2222-222222222222', 'Document', 'title-deed.pdf', 'https://cdn.example.com/properties/PROP-0002/title-deed.pdf', 'application/pdf', 89413, FALSE, 1, 'bbbbbbb2-bbbb-bbbb-bbbb-bbbbbbbbbbb2');

-- Compliance
INSERT INTO compliance (
  id, property_id, compliance_type, compliance_status, certificate_number,
  issue_date, expiry_date, document_url, issued_by, remarks
) VALUES
('66666666-6666-6666-6666-666666666661', '11111111-1111-1111-1111-111111111111', 'EPC', 'Valid', 'EPC-12345', '2025-01-10', '2035-01-09', 'https://cdn.example.com/compliance/epc-12345.pdf', 'National EPC Registry', 'Rating: B'),
('66666666-6666-6666-6666-666666666662', '22222222-2222-2222-2222-222222222222', 'Gas', 'ExpiringSoon', 'GAS-77881', '2025-05-01', '2026-05-01', 'https://cdn.example.com/compliance/gas-77881.pdf', 'SafeHeat Inspections Ltd', 'Renew before listing completion'),
('66666666-6666-6666-6666-666666666663', '33333333-3333-3333-3333-333333333333', 'EICR', 'Valid', 'EICR-44331', '2024-09-15', '2029-09-14', 'https://cdn.example.com/compliance/eicr-44331.pdf', 'Urban Electrical Services', NULL);

-- Viewings
INSERT INTO viewings (
  id, property_id, scheduled_at, viewed_at, viewer_name, viewer_contact, agent_id, outcome, feedback
) VALUES
('77777777-7777-7777-7777-777777777771', '11111111-1111-1111-1111-111111111111', '2026-04-20 11:00:00', '2026-04-20 11:05:00', 'Olivia Carter', '+44-7700-900111', 'ccccccc1-cccc-cccc-cccc-ccccccccccc1', 'Interested', 'Requested second viewing'),
('77777777-7777-7777-7777-777777777772', '11111111-1111-1111-1111-111111111111', '2026-04-22 14:30:00', NULL, 'James Brooks', '+44-7700-900222', 'ccccccc1-cccc-cccc-cccc-ccccccccccc1', 'Follow-up', 'Pending visit'),
('77777777-7777-7777-7777-777777777773', '22222222-2222-2222-2222-222222222222', '2026-04-18 10:00:00', '2026-04-18 10:02:00', 'Sofia Khan', '+44-7700-900333', 'ccccccc2-cccc-cccc-cccc-ccccccccccc2', 'Interested', 'Considering offer');

-- Offers
INSERT INTO offers (
  id, property_id, offered_by_name, offered_by_contact, amount, currency_code,
  offer_date, status, response_date, notes
) VALUES
('88888888-8888-8888-8888-888888888881', '22222222-2222-2222-2222-222222222222', 'Sofia Khan', '+44-7700-900333', 510000.00, 'GBP', '2026-04-19', 'Accepted', '2026-04-20', 'Accepted subject to mortgage approval'),
('88888888-8888-8888-8888-888888888882', '11111111-1111-1111-1111-111111111111', 'Olivia Carter', '+44-7700-900111', 279500.00, 'GBP', '2026-04-21', 'UnderReview', NULL, 'Client requests appliances included'),
('88888888-8888-8888-8888-888888888883', '11111111-1111-1111-1111-111111111111', 'Nathan Price', '+44-7700-900444', 270000.00, 'GBP', '2026-04-21', 'Rejected', '2026-04-22', 'Below vendor expectation');

-- Maintenance
INSERT INTO maintenance (
  id, property_id, issue_title, issue_description, reported_date, assigned_vendor, cost, status, completed_date
) VALUES
('99999999-9999-9999-9999-999999999991', '11111111-1111-1111-1111-111111111111', 'Boiler pressure drop', 'Pressure keeps dropping every two days', '2026-03-01', 'HeatFix Services', 165.00, 'Completed', '2026-03-03'),
('99999999-9999-9999-9999-999999999992', '22222222-2222-2222-2222-222222222222', 'Fence repair', 'Rear garden fence damaged by wind', '2026-02-15', 'SafeBuild Contractors', 480.00, 'InProgress', NULL),
('99999999-9999-9999-9999-999999999993', '33333333-3333-3333-3333-333333333333', 'Kitchen tap leak', 'Continuous dripping from mixer tap', '2026-03-22', NULL, NULL, 'Open', NULL);

-- Portal Listings (history)
INSERT INTO portal_listings (
  id, property_id, portal_name, external_listing_id, listing_url, listing_status,
  listed_at, delisted_at, last_synced_at
) VALUES
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '11111111-1111-1111-1111-111111111111', 'Rightmove', 'RM-0001-XYZ', 'https://www.rightmove.co.uk/properties/rm-0001-xyz', 'Published', '2026-04-10 09:00:00', NULL, '2026-04-22 07:45:00'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', '22222222-2222-2222-2222-222222222222', 'Zoopla', 'ZP-0002-ABC', 'https://www.zoopla.co.uk/for-sale/details/zp-0002-abc', 'Paused', '2026-03-28 08:30:00', NULL, '2026-04-21 19:30:00'),
('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', '33333333-3333-3333-3333-333333333333', 'OnTheMarket', 'OTM-0003-QWE', 'https://www.onthemarket.com/details/otm-0003-qwe', 'Removed', '2026-02-01 12:00:00', '2026-03-01 12:15:00', '2026-03-01 12:15:00');

-- ============================================================
-- Legacy upgrade (optional — not executed; copy out if needed)
-- For an existing estate_agency_crm DB built from the old ENUM schema.
-- Remove the opening/closing comment delimiters, run once, then discard.
-- Do not run on databases already created from the CREATE TABLE above.
-- ============================================================
/*
USE estate_agency_crm;

ALTER TABLE properties
  MODIFY COLUMN property_type VARCHAR(80) NOT NULL,
  MODIFY COLUMN status VARCHAR(40) NOT NULL DEFAULT 'Available';

ALTER TABLE properties
  ADD COLUMN short_description VARCHAR(500) NULL,
  ADD COLUMN property_category VARCHAR(50) NOT NULL DEFAULT 'Letting',
  ADD COLUMN size_area VARCHAR(255) NULL,
  ADD COLUMN price_rent_label VARCHAR(20) NULL,
  ADD COLUMN letting_type VARCHAR(30) NULL,
  ADD COLUMN let_fee_type VARCHAR(30) NULL,
  ADD COLUMN let_fee_plus_vat DECIMAL(12,2) NULL,
  ADD COLUMN property_keys VARCHAR(30) NULL,
  ADD COLUMN check_meter_location TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN check_epc TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN check_shutters TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN check_electrical TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN property_feature_1 VARCHAR(255) NULL,
  ADD COLUMN property_feature_2 VARCHAR(255) NULL,
  ADD COLUMN property_feature_3 VARCHAR(255) NULL,
  ADD COLUMN property_feature_4 VARCHAR(255) NULL,
  ADD COLUMN property_feature_5 VARCHAR(255) NULL,
  ADD COLUMN property_feature_6 VARCHAR(255) NULL,
  ADD COLUMN property_feature_7 VARCHAR(255) NULL,
  ADD COLUMN property_feature_8 VARCHAR(255) NULL,
  ADD COLUMN property_feature_9 VARCHAR(255) NULL,
  ADD COLUMN property_feature_10 VARCHAR(255) NULL,
  ADD COLUMN meter_location TEXT NULL,
  ADD COLUMN landlord_requirements TEXT NULL;

ALTER TABLE addresses
  ADD COLUMN door_number VARCHAR(50) NULL,
  ADD COLUMN company_or_flat VARCHAR(255) NULL,
  ADD COLUMN area_name VARCHAR(120) NULL;
*/
