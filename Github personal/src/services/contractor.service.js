const crmPool = require('../db/crmPool');
const { v4: uuidv4 } = require('uuid');

class ContractorService {
  // Create a new contractor
  async create(contractorData) {
    const {
      first_name,
      last_name,
      email,
      phone,
      organization_name,
      description,
      address_line1,
      address_line2,
      city,
      county,
      postcode,
      country,
      account_holder_name,
      bank_name,
      sort_code,
      account_number,
    } = contractorData;

    const contactId = uuidv4();
    const contractorId = uuidv4();
    const contactNumber = await this.generateContactNumber();

    const connection = await crmPool.getConnection();
    try {
      await connection.beginTransaction();

      // 1. Create the base contact record
      const fullName = `${first_name} ${last_name}`;
      await connection.query(
        `INSERT INTO contacts (
          id, full_name, email, phone, contact_type, organization_name,
          account_holder_name, bank_name, sort_code, account_number
        ) VALUES (?, ?, ?, ?, 'Contractor', ?, ?, ?, ?, ?)`,
        [
          contactId,
          fullName,
          email || null,
          phone || null,
          organization_name || null,
          account_holder_name || null,
          bank_name || null,
          sort_code || null,
          account_number || null,
        ]
      );

      // 2. Create the contractor-specific record
      await connection.query(
        `INSERT INTO contractors (
          id, contact_id, contact_number, first_name, last_name, description,
          account_holder_name, bank_name, sort_code, account_number
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          contractorId,
          contactId,
          contactNumber,
          first_name,
          last_name,
          description || null,
          account_holder_name || null,
          bank_name || null,
          sort_code || null,
          account_number || null,
        ]
      );

      // 3. Create address if provided
      if (address_line1?.trim() && city?.trim() && postcode?.trim()) {
        const addressId = uuidv4();
        await connection.query(
          `INSERT INTO contact_addresses (
            id, contact_id, line1, line2, city, county, postcode, country
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            addressId,
            contactId,
            address_line1,
            address_line2 || null,
            city,
            county || null,
            postcode,
            country || 'United Kingdom'
          ]
        );
      }

      await connection.commit();
      return await this.getById(contractorId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }

  // Generate unique contact number
  async generateContactNumber() {
    const [rows] = await crmPool.query(
      `SELECT contact_number FROM contractors ORDER BY contact_number DESC LIMIT 1`
    );

    let nextNumber = 1;
    if (rows.length > 0) {
      const lastNumber = rows[0].contact_number;
      const match = lastNumber.match(/CON-(\d+)/);
      if (match) {
        nextNumber = parseInt(match[1]) + 1;
      }
    }

    return `CON-${nextNumber.toString().padStart(4, '0')}`;
  }

  // Get all contractors with filters
  async getAll(filters = {}) {
    const { search } = filters;

    let query = `
      SELECT
        con.id,
        con.contact_number,
        con.first_name,
        con.last_name,
        c.email,
        c.phone,
        c.organization_name,
        ca.line1 as address_line1,
        ca.line2 as address_line2,
        ca.city,
        ca.county,
        ca.postcode,
        ca.country,
        con.description,
        con.account_holder_name,
        con.bank_name,
        con.sort_code,
        con.account_number,
        con.created_at,
        con.updated_at
      FROM contractors con
      JOIN contacts c ON c.id = con.contact_id
      LEFT JOIN contact_addresses ca ON ca.contact_id = con.contact_id
      WHERE con.deleted_at IS NULL AND c.deleted_at IS NULL
    `;

    const params = [];

    if (search) {
      query += ` AND (
        con.first_name LIKE ? OR
        con.last_name LIKE ? OR
        c.organization_name LIKE ? OR
        c.email LIKE ? OR
        con.contact_number LIKE ?
      )`;
      const searchTerm = `%${search}%`;
      params.push(searchTerm, searchTerm, searchTerm, searchTerm, searchTerm);
    }

    query += ' ORDER BY con.created_at DESC';

    const [rows] = await crmPool.query(query, params);
    return rows;
  }

  // Get single contractor by ID
  async getById(id) {
    const [rows] = await crmPool.query(
      `
      SELECT
        con.id,
        con.contact_id,
        con.contact_number,
        con.first_name,
        con.last_name,
        c.email,
        c.phone,
        c.organization_name,
        ca.line1 as address_line1,
        ca.line2 as address_line2,
        ca.city,
        ca.county,
        ca.postcode,
        ca.country,
        con.description,
        con.account_holder_name,
        con.bank_name,
        con.sort_code,
        con.account_number,
        con.created_at,
        con.updated_at
      FROM contractors con
      JOIN contacts c ON c.id = con.contact_id
      LEFT JOIN contact_addresses ca ON ca.contact_id = con.contact_id
      WHERE con.id = ? AND con.deleted_at IS NULL AND c.deleted_at IS NULL
      `,
      [id]
    );

    if (rows.length === 0) return null;

    return rows[0];
  }

  // Update contractor
  async update(id, updateData) {
    const {
      first_name,
      last_name,
      email,
      phone,
      organization_name,
      description,
      address_line1,
      address_line2,
      city,
      county,
      postcode,
      country,
      account_holder_name,
      bank_name,
      sort_code,
      account_number,
    } = updateData;

    const connection = await crmPool.getConnection();
    try {
      await connection.beginTransaction();

      // Get current contractor to find contact_id
      const [contractorRows] = await connection.query(
        'SELECT contact_id FROM contractors WHERE id = ?',
        [id]
      );

      if (contractorRows.length === 0) {
        throw new Error('Contractor not found');
      }

      const contactId = contractorRows[0].contact_id;

      // Update contact record
      const fullName = first_name && last_name ? `${first_name} ${last_name}` : undefined;
      await connection.query(
        `UPDATE contacts SET
          full_name = COALESCE(?, full_name),
          email = COALESCE(?, email),
          phone = COALESCE(?, phone),
          organization_name = COALESCE(?, organization_name),
          account_holder_name = COALESCE(?, account_holder_name),
          bank_name = COALESCE(?, bank_name),
          sort_code = COALESCE(?, sort_code),
          account_number = COALESCE(?, account_number),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?`,
        [
          fullName,
          email,
          phone,
          organization_name,
          account_holder_name,
          bank_name,
          sort_code,
          account_number,
          contactId,
        ]
      );

      // Update contractor record
      await connection.query(
        `UPDATE contractors SET
          first_name = COALESCE(?, first_name),
          last_name = COALESCE(?, last_name),
          description = COALESCE(?, description),
          account_holder_name = COALESCE(?, account_holder_name),
          bank_name = COALESCE(?, bank_name),
          sort_code = COALESCE(?, sort_code),
          account_number = COALESCE(?, account_number),
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?`,
        [
          first_name,
          last_name,
          description,
          account_holder_name,
          bank_name,
          sort_code,
          account_number,
          id,
        ]
      );

      // Update or create address
      const [existingAddress] = await connection.query(
        'SELECT id FROM contact_addresses WHERE contact_id = ?',
        [contactId]
      );

      if (existingAddress.length > 0) {
        // Update existing address
        await connection.query(
          `UPDATE contact_addresses SET
            line1 = COALESCE(?, line1),
            line2 = COALESCE(?, line2),
            city = COALESCE(?, city),
            county = COALESCE(?, county),
            postcode = COALESCE(?, postcode),
            country = COALESCE(?, country),
            updated_at = CURRENT_TIMESTAMP
          WHERE contact_id = ?`,
          [
            address_line1,
            address_line2,
            city,
            county,
            postcode,
            country,
            contactId,
          ]
        );
      } else if (address_line1?.trim() && city?.trim() && postcode?.trim()) {
        // Create new address
        const addressId = uuidv4();
        await connection.query(
          `INSERT INTO contact_addresses (
            id, contact_id, line1, line2, city, county, postcode, country
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            addressId,
            contactId,
            address_line1,
            address_line2 || null,
            city,
            county || null,
            postcode,
            country || 'United Kingdom'
          ]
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

  // Soft delete contractor
  async delete(id) {
    const connection = await crmPool.getConnection();
    try {
      await connection.beginTransaction();

      // Get contact_id for the contractor
      const [contractorRows] = await connection.query(
        'SELECT contact_id FROM contractors WHERE id = ?',
        [id]
      );

      if (contractorRows.length === 0) {
        throw new Error('Contractor not found');
      }

      const contactId = contractorRows[0].contact_id;

      // Soft delete contractor
      await connection.query(
        'UPDATE contractors SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?',
        [id]
      );

      // Soft delete contact
      await connection.query(
        'UPDATE contacts SET deleted_at = CURRENT_TIMESTAMP WHERE id = ?',
        [contactId]
      );

      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
}

module.exports = new ContractorService();