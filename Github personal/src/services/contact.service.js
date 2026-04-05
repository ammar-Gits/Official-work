const crmPool = require('../db/crmPool');
const propertyPool = require('../db/pool');
const { v4: uuidv4 } = require('uuid');

const PROPERTY_DB = process.env.DB_NAME || 'estate_agency_crm';

class ContactService {
  constructor() {
    this.columnsEnsured = false;
  }

  async ensureContactColumns() {
    if (this.columnsEnsured) return;

    const needed = [
      { name: 'organization_name', definition: 'VARCHAR(255) NULL' },
      { name: 'account_holder_name', definition: 'VARCHAR(255) NULL' },
      { name: 'bank_name', definition: 'VARCHAR(255) NULL' },
      { name: 'sort_code', definition: 'VARCHAR(20) NULL' },
      { name: 'account_number', definition: 'VARCHAR(50) NULL' },
      { name: 'special_instruction1', definition: 'VARCHAR(1024) NULL' },
      { name: 'special_instruction2', definition: 'VARCHAR(1024) NULL' },
      { name: 'landlord_id_check', definition: 'TINYINT(1) NOT NULL DEFAULT 0' },
      { name: 'proof_of_address', definition: 'TINYINT(1) NOT NULL DEFAULT 0' },
      { name: 'passport', definition: 'TINYINT(1) NOT NULL DEFAULT 0' },
      { name: 'landlord_agreement', definition: 'TINYINT(1) NOT NULL DEFAULT 0' },
    ];

    try {
      // Determine existing columns to avoid ALTER TABLE failures
      const [rows] = await crmPool.query(
        `SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'contacts' AND COLUMN_NAME IN (?)`,
        [needed.map(c => c.name)]
      );
      const existing = new Set(rows.map(r => r.COLUMN_NAME));
      const missing = needed.filter(c => !existing.has(c.name));

      // Rename full_name to organization_name if it exists
      if (existing.has('full_name') && !existing.has('organization_name')) {
        await crmPool.query(`ALTER TABLE contacts CHANGE COLUMN full_name organization_name VARCHAR(255) NULL`);
      }

      if (missing.length > 0) {
        const alterClauses = missing.map(c => `ADD COLUMN ${c.name} ${c.definition}`).join(', ');
        await crmPool.query(`ALTER TABLE contacts ${alterClauses}`);
      }

      this.columnsEnsured = true;
    } catch (err) {
      console.warn('Could not ensure contact columns exist:', err.message || err);
      // Don't set columnsEnsured = true, so we can retry on the next operation
      this.columnsEnsured = false;
    }
  }

  // Create a new contact
  async create(contactData) {
    await this.ensureContactColumns();
    const {
      full_name,
      email,
      phone,
      contact_type,
      address_line1,
      address_line2,
      city,
      county,
      postcode,
      country,
      organization_name,
      account_holder_name,
      bank_name,
      sort_code,
      account_number,
      special_instruction1,
      special_instruction2,
      landlord_id_check,
      proof_of_address,
      passport,
      landlord_agreement,
    } = contactData;
    const id = uuidv4();

    const connection = await crmPool.getConnection();
    try {
      await connection.beginTransaction();

      // Insert contact
      await connection.query(
        `INSERT INTO contacts (id, full_name, email, phone, contact_type, organization_name, account_holder_name, bank_name, sort_code, account_number, special_instruction1, special_instruction2, landlord_id_check, proof_of_address, passport, landlord_agreement) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          full_name,
          email || null,
          phone || null,
          contact_type,
          organization_name || null,
          account_holder_name || null,
          bank_name || null,
          sort_code || null,
          account_number || null,
          special_instruction1 || null,
          special_instruction2 || null,
          landlord_id_check ? 1 : 0,
          proof_of_address ? 1 : 0,
          passport ? 1 : 0,
          landlord_agreement ? 1 : 0,
        ]
      );

      // Insert address only when required fields are present (line1/city/postcode) to satisfy NOT NULL constraints
      if (address_line1?.trim() && city?.trim() && postcode?.trim()) {
        const addressId = uuidv4();
        await connection.query(
          `INSERT INTO contact_addresses (id, contact_id, line1, line2, city, county, postcode, country) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [addressId, id, address_line1, address_line2 || null, city, county || null, postcode, country || 'United Kingdom']
        );
      }

      await connection.commit();
      return { id, ...contactData };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // Get all contacts with filters
  async getAll(filters = {}) {
    await this.ensureContactColumns(); // ← add this
    const { contact_type, search } = filters;
    let query = `
      SELECT c.*, ca.line1, ca.line2, ca.city, ca.county, ca.postcode, ca.country,
            c.full_name as owner_username,
            COALESCE(c.organization_name, c.full_name) as organization_name
      FROM contacts c
      LEFT JOIN contact_addresses ca ON ca.contact_id = c.id
      WHERE 1=1
    `;                              // ← WHERE 1=1 so AND clauses always work
    const params = [];

    if (contact_type) {
      query += ' AND c.contact_type = ?';
      params.push(contact_type);
    }
    if (search) {
      query += ' AND (c.full_name LIKE ? OR c.organization_name LIKE ? OR c.email LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    query += ' ORDER BY c.created_at DESC';

    const [rows] = await crmPool.query(query, params);
    return rows;
}

  // Get single contact with related data
  async getById(id) {
    const [[contact]] = await crmPool.query(
      `SELECT c.*, ca.line1, ca.line2, ca.city, ca.county, ca.postcode, ca.country,
              c.full_name as owner_username,
              COALESCE(c.organization_name, c.full_name) as organization_name
       FROM contacts c
       LEFT JOIN contact_addresses ca ON ca.contact_id = c.id
       WHERE c.id = ?`,
      [id]
    );
    if (!contact) return null;

    // Get notes
    const [notes] = await crmPool.query(
      `SELECT * FROM contact_notes WHERE contact_id = ? ORDER BY created_at DESC`,
      [id]
    );

    // Get documents
    const [documents] = await crmPool.query(
      `SELECT * FROM contact_documents WHERE contact_id = ? ORDER BY uploaded_at DESC`,
      [id]
    );

    // Get communications
    const [communications] = await crmPool.query(
      `SELECT * FROM communications WHERE contact_id = ? ORDER BY date_time DESC`,
      [id]
    );

    // Explicit links (contact_property) — qualify property DB name for non-default deployments
    const [fromLinks] = await crmPool.query(
      `
      SELECT
        cp.property_id,
        cp.role,
        p.property_reference,
        p.title,
        p.status,
        p.listed_price,
        a.line1 AS line1,
        a.city AS city,
        a.postcode AS postcode
      FROM contact_property cp
      LEFT JOIN \`${PROPERTY_DB}\`.properties p
        ON cp.property_id COLLATE utf8mb4_unicode_ci = p.id COLLATE utf8mb4_unicode_ci
        AND p.deleted_at IS NULL
      LEFT JOIN \`${PROPERTY_DB}\`.addresses a
        ON p.id COLLATE utf8mb4_unicode_ci = a.property_id COLLATE utf8mb4_unicode_ci
      WHERE cp.contact_id = ?
      `,
      [id]
    );

    // Canonical ownership (properties.owner_id) — always show these even if contact_property sync failed
    const [fromOwnerId] = await propertyPool.query(
      `SELECT p.id AS property_id, 'Owner' AS role,
              p.property_reference, p.title, p.status, p.listed_price,
              a.line1 AS line1, a.city AS city, a.postcode AS postcode
       FROM properties p
       LEFT JOIN addresses a ON a.property_id = p.id
       WHERE p.owner_id = ? AND p.deleted_at IS NULL`,
      [id]
    );

    const seen = new Set(fromLinks.map((r) => r.property_id));
    const linked_properties = [...fromLinks];
    for (const row of fromOwnerId) {
      if (!seen.has(row.property_id)) {
        linked_properties.push(row);
        seen.add(row.property_id);
      }
    }

    return { ...contact, notes, documents, communications, linked_properties };
  }

  // Update contact
  async update(id, updateData) {
    await this.ensureContactColumns();

    const {
      full_name,
      email,
      phone,
      contact_type,
      address_line1,
      address_line2,
      city,
      county,
      postcode,
      country,
      organization_name,
      account_holder_name,
      bank_name,
      sort_code,
      account_number,
      special_instruction1,
      special_instruction2,
      landlord_id_check,
      proof_of_address,
      passport,
      landlord_agreement,
    } = updateData;

    const connection = await crmPool.getConnection();
    try {
      await connection.beginTransaction();

      // Update contact
      await connection.query(
        `UPDATE contacts SET full_name = ?, email = ?, phone = ?, contact_type = ?, organization_name = ?, account_holder_name = ?, bank_name = ?, sort_code = ?, account_number = ?, special_instruction1 = ?, special_instruction2 = ?, landlord_id_check = ?, proof_of_address = ?, passport = ?, landlord_agreement = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [
          full_name,
          email || null,
          phone || null,
          contact_type,
          organization_name || null,
          account_holder_name || null,
          bank_name || null,
          sort_code || null,
          account_number || null,
          special_instruction1 || null,
          special_instruction2 || null,
          landlord_id_check ? 1 : 0,
          proof_of_address ? 1 : 0,
          passport ? 1 : 0,
          landlord_agreement ? 1 : 0,
          id,
        ]
      );

      // Check if address exists and load current fields
      const [existingAddress] = await connection.query(
        `SELECT line1, line2, city, county, postcode, country FROM contact_addresses WHERE contact_id = ?`,
        [id]
      );

      if (existingAddress.length > 0) {
        const existing = existingAddress[0];

        // Keep existing values when fields are omitted or empty, to avoid NOT NULL constraint failures
        const line1Value = address_line1?.trim() ? address_line1 : existing.line1;
        const line2Value = address_line2?.trim() ? address_line2 : existing.line2;
        const cityValue = city?.trim() ? city : existing.city;
        const countyValue = county?.trim() ? county : existing.county;
        const postcodeValue = postcode?.trim() ? postcode : existing.postcode;
        const countryValue = country?.trim() ? country : existing.country;

        await connection.query(
          `UPDATE contact_addresses SET line1 = ?, line2 = ?, city = ?, county = ?, postcode = ?, country = ?, updated_at = CURRENT_TIMESTAMP WHERE contact_id = ?`,
          [line1Value, line2Value, cityValue, countyValue, postcodeValue, countryValue, id]
        );
      } else if (address_line1?.trim() && city?.trim() && postcode?.trim()) {
        const addressId = uuidv4();
        await connection.query(
          `INSERT INTO contact_addresses (id, contact_id, line1, line2, city, county, postcode, country) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [addressId, id, address_line1, address_line2 || null, city, county || null, postcode, country || 'United Kingdom']
          // ✅ removed || null from required fields (line1, city, postcode) so they never insert as null
        );
      }

      await connection.commit();
      return await this.getById(id);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // Hard delete contact
  async delete(id) {
    await crmPool.query(
      `DELETE FROM contacts WHERE id = ?`,
      [id]
    );
  }

  // Add note
  async addNote(contactId, noteData) {
    const { note_text, created_by } = noteData;
    const id = uuidv4();
    await crmPool.query(
      `INSERT INTO contact_notes (id, contact_id, note_text, created_by) VALUES (?, ?, ?, ?)`,
      [id, contactId, note_text, created_by || null]
    );
    return { id, contact_id: contactId, ...noteData };
  }

  // Add document
  async addDocument(contactId, docData) {
    const { document_name, document_url, document_type } = docData;
    const id = uuidv4();
    await crmPool.query(
      `INSERT INTO contact_documents (id, contact_id, document_name, document_url, document_type) VALUES (?, ?, ?, ?, ?)`,
      [id, contactId, document_name, document_url, document_type || null]
    );
    return { id, contact_id: contactId, ...docData };
  }

  // Add communication
  async addCommunication(contactId, commData) {
    const { type, subject, description, date_time, created_by } = commData;
    const id = uuidv4();
    await crmPool.query(
      `INSERT INTO communications (id, contact_id, type, subject, description, date_time, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, contactId, type, subject || null, description || null, date_time, created_by || null]
    );
    return { id, contact_id: contactId, ...commData };
  }

  // Link contact to property
  async linkToProperty(contactId, propertyData) {
    const { property_id, role } = propertyData;
    const id = uuidv4();
    await crmPool.query(
      `INSERT INTO contact_property (contact_id, property_id, role) VALUES (?, ?, ?) ON DUPLICATE KEY UPDATE role = VALUES(role)`,
      [contactId, property_id, role]
    );
    return { contact_id: contactId, property_id, role };
  }
}

module.exports = new ContactService();