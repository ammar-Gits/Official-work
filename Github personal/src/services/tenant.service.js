const tenantPool = require('../db/tenantDB');
const { v4: uuidv4 } = require('uuid');

class TenantService {
  // Create a new tenant with optional nested data
  async create(tenantData) {
    const {
      tenant_type = 'Private',
      title,
      date_of_birth,
      ni_number,
      contact_name,
      email,
      email_2,
      email_3,
      email_4,
      phone,
      username,
      special_instruction_1,
      special_instruction_2,
      // Optional nested data
      address,
      bank_details,
      checks,
      tenancy_links,
    } = tenantData;

    const tenantId = uuidv4();
    const connection = await tenantPool.getConnection();

    try {
      await connection.beginTransaction();

      // Insert tenant
      await connection.query(
        `INSERT INTO tenants (id, tenant_type, title, date_of_birth, ni_number, contact_name, email, email_2, email_3, email_4, phone, username, special_instruction_1, special_instruction_2)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          tenantId,
          tenant_type,
          title || null,
          date_of_birth || null,
          ni_number || null,
          contact_name || null,
          email,
          email_2 || null,
          email_3 || null,
          email_4 || null,
          phone || null,
          username,
          special_instruction_1 || null,
          special_instruction_2 || null,
        ]
      );

      // Insert address if provided
      if (address) {
        const addressId = uuidv4();
        await connection.query(
          `INSERT INTO tenant_addresses (id, tenant_id, company_or_flat, door_number, address_line1, address_line2, area_name, city, postcode)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [addressId, tenantId, address.company_or_flat || null, address.door_number || null, address.address_line1, address.address_line2 || null, address.area_name || null, address.city, address.postcode]
        );
      }

      // Insert bank details if provided
      if (bank_details) {
        const bankId = uuidv4();
        await connection.query(
          `INSERT INTO tenant_bank_details (id, tenant_id, account_holder_name, bank_name, sort_code, account_number)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [bankId, tenantId, bank_details.account_holder_name, bank_details.bank_name, bank_details.sort_code, bank_details.account_number]
        );
      }

      // Insert checks if provided
      if (checks && Array.isArray(checks)) {
        for (const check of checks) {
          const checkId = uuidv4();
          await connection.query(
            `INSERT INTO tenant_checks (id, tenant_id, check_type, status, verified_at, notes)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [checkId, tenantId, check.check_type, check.status || 'Pending', check.verified_at || null, check.notes || null]
          );
        }
      }

      // Insert tenancy links if provided
      if (tenancy_links && Array.isArray(tenancy_links)) {
        for (const link of tenancy_links) {
          const linkId = uuidv4();
          await connection.query(
            `INSERT INTO tenant_tenancy (id, tenant_id, tenancy_id, role)
             VALUES (?, ?, ?, ?)`,
            [linkId, tenantId, link.tenancy_id, link.role]
          );
        }
      }

      await connection.commit();
      return { id: tenantId };
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  // Get all tenants with optional filters
  async getAll(filters = {}) {
    const { tenant_type, username } = filters;
    let query = `SELECT * FROM tenants WHERE deleted_at IS NULL`;
    const params = [];

    if (tenant_type) {
      query += ' AND tenant_type = ?';
      params.push(tenant_type);
    }
    if (username) {
      query += ' AND username LIKE ?';
      params.push(`%${username}%`);
    }

    query += ' ORDER BY created_at DESC';

    const [rows] = await tenantPool.query(query, params);
    return rows;
  }

  // Get single tenant with all nested data
  async getOne(id) {
    // Get tenant
    const [[tenant]] = await tenantPool.query(
      `SELECT * FROM tenants WHERE id = ? AND deleted_at IS NULL`,
      [id]
    );
    if (!tenant) return null;

    // Get addresses
    const [addresses] = await tenantPool.query(
      `SELECT * FROM tenant_addresses WHERE tenant_id = ? ORDER BY created_at DESC`,
      [id]
    );

    // Get checks
    const [checks] = await tenantPool.query(
      `SELECT * FROM tenant_checks WHERE tenant_id = ? ORDER BY created_at DESC`,
      [id]
    );

    // Get bank details
    const [bankDetails] = await tenantPool.query(
      `SELECT * FROM tenant_bank_details WHERE tenant_id = ? ORDER BY created_at DESC`,
      [id]
    );

    // Get tenancy links
    const [tenancyLinks] = await tenantPool.query(
      `SELECT * FROM tenant_tenancy WHERE tenant_id = ? ORDER BY created_at DESC`,
      [id]
    );

    return {
      ...tenant,
      addresses,
      checks,
      bank_details: bankDetails,
      tenancy_links: tenancyLinks,
    };
  }

  // Update tenant and nested data
  async update(id, updateData) {
    const {
      tenant_type,
      title,
      date_of_birth,
      ni_number,
      contact_name,
      email,
      email_2,
      email_3,
      email_4,
      phone,
      username,
      special_instruction_1,
      special_instruction_2,
      address,
      bank_details,
      checks,
      tenancy_links,
    } = updateData;

    const connection = await tenantPool.getConnection();

    try {
      await connection.beginTransaction();

      // Update tenant
      await connection.query(
        `UPDATE tenants SET
          tenant_type = COALESCE(?, tenant_type),
          title = COALESCE(?, title),
          date_of_birth = COALESCE(?, date_of_birth),
          ni_number = COALESCE(?, ni_number),
          contact_name = COALESCE(?, contact_name),
          email = COALESCE(?, email),
          email_2 = COALESCE(?, email_2),
          email_3 = COALESCE(?, email_3),
          email_4 = COALESCE(?, email_4),
          phone = COALESCE(?, phone),
          username = COALESCE(?, username),
          special_instruction_1 = COALESCE(?, special_instruction_1),
          special_instruction_2 = COALESCE(?, special_instruction_2),
          updated_at = NOW()
         WHERE id = ? AND deleted_at IS NULL`,
        [tenant_type, title, date_of_birth, ni_number, contact_name, email, email_2 || null, email_3 || null, email_4 || null, phone, username, special_instruction_1, special_instruction_2, id]
      );

      // Update address if provided
      if (address) {
        await connection.query(
          `UPDATE tenant_addresses SET
            company_or_flat = COALESCE(?, company_or_flat),
            door_number = COALESCE(?, door_number),
            address_line1 = COALESCE(?, address_line1),
            address_line2 = COALESCE(?, address_line2),
            area_name = COALESCE(?, area_name),
            city = COALESCE(?, city),
            postcode = COALESCE(?, postcode),
            updated_at = NOW()
           WHERE tenant_id = ?`,
          [address.company_or_flat, address.door_number, address.address_line1, address.address_line2, address.area_name, address.city, address.postcode, id]
        );
      }

      // Update bank details if provided
      if (bank_details) {
        await connection.query(
          `UPDATE tenant_bank_details SET
            account_holder_name = COALESCE(?, account_holder_name),
            bank_name = COALESCE(?, bank_name),
            sort_code = COALESCE(?, sort_code),
            account_number = COALESCE(?, account_number),
            updated_at = NOW()
           WHERE tenant_id = ?`,
          [bank_details.account_holder_name, bank_details.bank_name, bank_details.sort_code, bank_details.account_number, id]
        );
      }

      // Update checks - delete existing and insert new ones
      if (checks && Array.isArray(checks)) {
        // Delete existing checks
        await connection.query(`DELETE FROM tenant_checks WHERE tenant_id = ?`, [id]);
        
        // Insert new checks
        for (const check of checks) {
          const checkId = uuidv4();
          await connection.query(
            `INSERT INTO tenant_checks (id, tenant_id, check_type, status, verified_at, notes)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [checkId, id, check.check_type, check.status || 'Pending', check.verified_at || null, check.notes || null]
          );
        }
      }

      await connection.commit();
      return { success: true };
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  // Soft delete tenant
  async remove(id) {
    await tenantPool.query(
      `UPDATE tenants SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL`,
      [id]
    );
    return { success: true };
  }

  // Add address to tenant
  async addAddress(tenantId, addressData) {
    const addressId = uuidv4();
    await tenantPool.query(
      `INSERT INTO tenant_addresses (id, tenant_id, company_or_flat, door_number, address_line1, address_line2, area_name, city, postcode)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [addressId, tenantId, addressData.company_or_flat || null, addressData.door_number || null, addressData.address_line1, addressData.address_line2 || null, addressData.area_name || null, addressData.city, addressData.postcode]
    );
    return { id: addressId };
  }

  // Add check to tenant
  async addCheck(tenantId, checkData) {
    const checkId = uuidv4();
    await tenantPool.query(
      `INSERT INTO tenant_checks (id, tenant_id, check_type, status, verified_at, notes)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [checkId, tenantId, checkData.check_type, checkData.status || 'Pending', checkData.verified_at || null, checkData.notes || null]
    );
    return { id: checkId };
  }

  // Update check
  async updateCheck(tenantId, checkId, checkData) {
    await tenantPool.query(
      `UPDATE tenant_checks SET
        status = COALESCE(?, status),
        verified_at = COALESCE(?, verified_at),
        notes = COALESCE(?, notes),
        updated_at = NOW()
       WHERE id = ? AND tenant_id = ?`,
      [checkData.status, checkData.verified_at, checkData.notes, checkId, tenantId]
    );
    return { success: true };
  }

  // Add bank details to tenant
  async addBankDetails(tenantId, bankData) {
    const bankId = uuidv4();
    await tenantPool.query(
      `INSERT INTO tenant_bank_details (id, tenant_id, account_holder_name, bank_name, sort_code, account_number)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [bankId, tenantId, bankData.account_holder_name, bankData.bank_name, bankData.sort_code, bankData.account_number]
    );
    return { id: bankId };
  }

  // Link tenant to tenancy
  async linkToTenancy(tenantId, tenancyData) {
    const linkId = uuidv4();
    await tenantPool.query(
      `INSERT INTO tenant_tenancy (id, tenant_id, tenancy_id, role)
       VALUES (?, ?, ?, ?)`,
      [linkId, tenantId, tenancyData.tenancy_id, tenancyData.role]
    );
    return { id: linkId };
  }
}

module.exports = new TenantService();