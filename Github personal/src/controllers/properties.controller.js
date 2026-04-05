const pool = require('../db/pool');
const crmPool = require('../db/crmPool');
const { v4: uuidv4 } = require('uuid');

const ADDRESS_SELECT = `a.line1, a.line2, a.city, a.county, a.postcode, a.country, a.latitude, a.longitude,
  a.door_number, a.company_or_flat, a.area_name`;

const toBool = (v) => (v === true || v === 1 || v === '1' || v === 'true') ? 1 : 0;

/** Load owner contact fields via CRM pool (avoids fragile cross-database JOINs from the property connection). */
async function attachOwnersToProperties(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return;
  const idSet = new Set();
  for (const r of rows) {
    if (r.owner_id != null && String(r.owner_id).trim() !== '') idSet.add(String(r.owner_id).trim());
  }
  const ids = [...idSet];
  if (ids.length === 0) return;
  const ph = ids.map(() => '?').join(',');
  let contacts;
  try {
    [contacts] = await crmPool.query(
      `SELECT c.id,
              c.full_name AS owner_full_name, c.email AS owner_email, c.phone AS owner_phone,
              c.contact_type AS owner_contact_type, c.organization_name AS owner_organization_name,
              c.bank_name AS owner_bank_name,
              ca.line1 AS owner_address_line1, ca.line2 AS owner_address_line2,
              ca.city AS owner_address_city, ca.county AS owner_address_county,
              ca.postcode AS owner_address_postcode, ca.country AS owner_address_country
       FROM contacts c
       LEFT JOIN contact_addresses ca ON ca.contact_id = c.id
       WHERE c.id IN (${ph})`,
      ids
    );
  } catch (e) {
    console.error('attachOwnersToProperties:', e.message);
    return;
  }
  const byId = new Map(contacts.map((c) => [String(c.id), c]));
  for (const row of rows) {
    const oid = row.owner_id != null ? String(row.owner_id).trim() : '';
    const c = byId.get(oid);
    if (!c) continue;
    row.owner_full_name = c.owner_full_name;
    row.owner_email = c.owner_email;
    row.owner_phone = c.owner_phone;
    row.owner_contact_type = c.owner_contact_type;
    row.owner_organization_name = c.owner_organization_name;
    row.owner_bank_name = c.owner_bank_name;
    row.owner_address_line1 = c.owner_address_line1;
    row.owner_address_line2 = c.owner_address_line2;
    row.owner_address_city = c.owner_address_city;
    row.owner_address_county = c.owner_address_county;
    row.owner_address_postcode = c.owner_address_postcode;
    row.owner_address_country = c.owner_address_country;
  }
}

/**
 * Keeps contact_property in sync with properties.owner_id (Owner role).
 * When previousOwnerId is passed and differs from ownerId, drops that contact's Owner row first
 * so the old owner's linked-properties list updates even if ENUM/role matching behaved oddly.
 */
async function syncCanonicalOwnerLink(propertyId, ownerId, previousOwnerId = null) {
  const pid = propertyId != null ? String(propertyId).trim() : '';
  const oid = ownerId != null ? String(ownerId).trim() : '';
  if (!pid || !oid) return;

  const prev =
    previousOwnerId != null && String(previousOwnerId).trim() !== ''
      ? String(previousOwnerId).trim()
      : null;

  const conn = await crmPool.getConnection();
  try {
    await conn.beginTransaction();
    if (prev && prev !== oid) {
      await conn.query(
        `DELETE FROM contact_property WHERE property_id = ? AND contact_id = ? AND role = 'Owner'`,
        [pid, prev]
      );
    }
    await conn.query(`DELETE FROM contact_property WHERE property_id = ? AND role = 'Owner'`, [pid]);
    await conn.query(
      `INSERT INTO contact_property (contact_id, property_id, role) VALUES (?, ?, 'Owner')
       ON DUPLICATE KEY UPDATE role = VALUES(role)`,
      [oid, pid]
    );
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

// GET /properties — list all (with address join, supports ?status= filter)
exports.getAll = async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = `
      SELECT p.*, ${ADDRESS_SELECT}
      FROM properties p
      LEFT JOIN addresses a ON a.property_id = p.id
      WHERE p.deleted_at IS NULL
    `;
    const params = [];

    if (status) {
      query += ' AND p.status = ?';
      params.push(status);
    }
    if (search) {
      query += ' AND MATCH(p.title, p.description) AGAINST(? IN BOOLEAN MODE)';
      params.push(search + '*');
    }
    query += ' ORDER BY p.created_at DESC';

    const [rows] = await pool.query(query, params);
    await attachOwnersToProperties(rows);
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /properties/:id — single property with full details
exports.getOne = async (req, res) => {
  try {
    const { id } = req.params;
    const [[property]] = await pool.query(
      `SELECT p.*, ${ADDRESS_SELECT}
       FROM properties p
       LEFT JOIN addresses a ON a.property_id = p.id
       WHERE p.id = ? AND p.deleted_at IS NULL`,
      [id]
    );
    if (!property) return res.status(404).json({ success: false, message: 'Property not found' });

    await attachOwnersToProperties([property]);

    res.json({ success: true, data: property });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /properties — create property + address in one transaction
exports.create = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const body = req.body;
    const {
      owner_id, property_reference, title, short_description, description, property_category, property_type, tenure,
      bedrooms, bathrooms, receptions, internal_area_sqm, size_area, plot_area_sqm,
      listed_price, price_rent_label, letting_type, let_fee_type, let_fee_plus_vat, property_keys,
      check_meter_location, check_epc, check_shutters, check_electrical,
      property_feature_1, property_feature_2, property_feature_3, property_feature_4, property_feature_5,
      property_feature_6, property_feature_7, property_feature_8, property_feature_9, property_feature_10,
      meter_location, landlord_requirements,
      status, available_from, notes,
      line1, line2, city, county, postcode, country, latitude, longitude,
      door_number, company_or_flat, area_name,
    } = body;

    const propertyId = uuidv4();
    await conn.query(
      `INSERT INTO properties (id, owner_id, property_reference, title, short_description, description,
        property_category, property_type, tenure, bedrooms, bathrooms, receptions, internal_area_sqm, size_area,
        plot_area_sqm, listed_price, price_rent_label, letting_type, let_fee_type, let_fee_plus_vat, property_keys,
        check_meter_location, check_epc, check_shutters, check_electrical,
        property_feature_1, property_feature_2, property_feature_3, property_feature_4, property_feature_5,
        property_feature_6, property_feature_7, property_feature_8, property_feature_9, property_feature_10,
        meter_location, landlord_requirements, status, available_from, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        propertyId, owner_id, property_reference, title, short_description || null, description || null,
        property_category || 'Letting', property_type, tenure || 'Tenancy',
        bedrooms || 0, bathrooms || 0, receptions || 0, internal_area_sqm || null, size_area || null,
        plot_area_sqm || null, listed_price || null, price_rent_label || null, letting_type || null,
        let_fee_type || null, let_fee_plus_vat || null, property_keys || null,
        toBool(check_meter_location), toBool(check_epc), toBool(check_shutters), toBool(check_electrical),
        property_feature_1 || null, property_feature_2 || null, property_feature_3 || null,
        property_feature_4 || null, property_feature_5 || null, property_feature_6 || null,
        property_feature_7 || null, property_feature_8 || null, property_feature_9 || null,
        property_feature_10 || null, meter_location || null, landlord_requirements || null,
        status || 'Available', available_from || null, notes || null,
      ]
    );

    if (line1?.trim() && city?.trim()) {
      const addressId = uuidv4();
      const postcodeValue = postcode != null && String(postcode).trim() !== '' ? String(postcode).trim() : '';
      await conn.query(
        `INSERT INTO addresses (id, property_id, door_number, company_or_flat, line1, line2, area_name, city, county, postcode, country, latitude, longitude)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          addressId, propertyId, door_number || null, company_or_flat || null, line1.trim(), line2 || null,
          area_name || null, city.trim(), county || null, postcodeValue, country || 'United Kingdom', latitude || null, longitude || null,
        ]
      );
    }

    await conn.commit();

    try {
      await syncCanonicalOwnerLink(propertyId, owner_id, null);
    } catch (syncErr) {
      console.error('syncCanonicalOwnerLink (create):', syncErr.message);
    }

    res.status(201).json({ success: true, data: { id: propertyId } });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

// PUT /properties/:id — update property (and address if provided)
exports.update = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { id } = req.params;
    const b = req.body;

    const [[existingProp]] = await conn.query(
      `SELECT owner_id FROM properties WHERE id = ? AND deleted_at IS NULL FOR UPDATE`,
      [id]
    );
    if (!existingProp) {
      await conn.rollback();
      return res.status(404).json({ success: false, message: 'Property not found' });
    }
    const previousOwnerId =
      existingProp.owner_id != null ? String(existingProp.owner_id).trim() : '';

    const {
      owner_id, title, short_description, description, property_category, property_type, tenure,
      bedrooms, bathrooms, receptions, internal_area_sqm, size_area, plot_area_sqm,
      listed_price, price_rent_label, letting_type, let_fee_type, let_fee_plus_vat, property_keys,
      check_meter_location, check_epc, check_shutters, check_electrical,
      property_feature_1, property_feature_2, property_feature_3, property_feature_4, property_feature_5,
      property_feature_6, property_feature_7, property_feature_8, property_feature_9, property_feature_10,
      meter_location, landlord_requirements,
      status, available_from, notes,
      line1, line2, city, county, postcode, country, latitude, longitude,
      door_number, company_or_flat, area_name,
    } = b;

    await conn.query(
      `UPDATE properties SET
        owner_id = COALESCE(?, owner_id),
        title = COALESCE(?, title), short_description = COALESCE(?, short_description),
        description = COALESCE(?, description), property_category = COALESCE(?, property_category),
        property_type = COALESCE(?, property_type), tenure = COALESCE(?, tenure),
        bedrooms = COALESCE(?, bedrooms), bathrooms = COALESCE(?, bathrooms),
        receptions = COALESCE(?, receptions), internal_area_sqm = COALESCE(?, internal_area_sqm),
        size_area = COALESCE(?, size_area), plot_area_sqm = COALESCE(?, plot_area_sqm),
        listed_price = COALESCE(?, listed_price), price_rent_label = COALESCE(?, price_rent_label),
        letting_type = COALESCE(?, letting_type), let_fee_type = COALESCE(?, let_fee_type),
        let_fee_plus_vat = COALESCE(?, let_fee_plus_vat), property_keys = COALESCE(?, property_keys),
        check_meter_location = COALESCE(?, check_meter_location), check_epc = COALESCE(?, check_epc),
        check_shutters = COALESCE(?, check_shutters), check_electrical = COALESCE(?, check_electrical),
        property_feature_1 = COALESCE(?, property_feature_1), property_feature_2 = COALESCE(?, property_feature_2),
        property_feature_3 = COALESCE(?, property_feature_3), property_feature_4 = COALESCE(?, property_feature_4),
        property_feature_5 = COALESCE(?, property_feature_5), property_feature_6 = COALESCE(?, property_feature_6),
        property_feature_7 = COALESCE(?, property_feature_7), property_feature_8 = COALESCE(?, property_feature_8),
        property_feature_9 = COALESCE(?, property_feature_9), property_feature_10 = COALESCE(?, property_feature_10),
        meter_location = COALESCE(?, meter_location), landlord_requirements = COALESCE(?, landlord_requirements),
        status = COALESCE(?, status), available_from = COALESCE(?, available_from), notes = COALESCE(?, notes)
       WHERE id = ? AND deleted_at IS NULL`,
      [
        owner_id, title, short_description, description, property_category, property_type, tenure,
        bedrooms, bathrooms, receptions, internal_area_sqm, size_area, plot_area_sqm,
        listed_price, price_rent_label, letting_type, let_fee_type, let_fee_plus_vat, property_keys,
        check_meter_location != null ? toBool(check_meter_location) : null,
        check_epc != null ? toBool(check_epc) : null,
        check_shutters != null ? toBool(check_shutters) : null,
        check_electrical != null ? toBool(check_electrical) : null,
        property_feature_1, property_feature_2, property_feature_3, property_feature_4, property_feature_5,
        property_feature_6, property_feature_7, property_feature_8, property_feature_9, property_feature_10,
        meter_location, landlord_requirements, status, available_from, notes, id,
      ]
    );

    if (line1 || city || postcode || door_number !== undefined || company_or_flat !== undefined || area_name !== undefined) {
      await conn.query(
        `UPDATE addresses SET
          line1 = COALESCE(?, line1), line2 = COALESCE(?, line2), city = COALESCE(?, city),
          county = COALESCE(?, county), postcode = COALESCE(?, postcode),
          country = COALESCE(?, country), latitude = COALESCE(?, latitude), longitude = COALESCE(?, longitude),
          door_number = COALESCE(?, door_number), company_or_flat = COALESCE(?, company_or_flat), area_name = COALESCE(?, area_name)
         WHERE property_id = ?`,
        [line1, line2, city, county, postcode, country, latitude, longitude, door_number, company_or_flat, area_name, id]
      );
    }

    await conn.commit();

    const [[row]] = await pool.query(
      `SELECT owner_id FROM properties WHERE id = ? AND deleted_at IS NULL`,
      [id]
    );
    const newOwnerId = row?.owner_id != null ? String(row.owner_id).trim() : '';
    if (newOwnerId) {
      try {
        await syncCanonicalOwnerLink(id, newOwnerId, previousOwnerId);
      } catch (syncErr) {
        console.error('syncCanonicalOwnerLink (update):', syncErr.message);
      }
    }

    res.json({ success: true, message: 'Property updated' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ success: false, message: err.message });
  } finally {
    conn.release();
  }
};

// DELETE /properties/:id — soft delete
exports.remove = async (req, res) => {
  try {
    const { id } = req.params;
    await pool.query(
      `UPDATE properties SET deleted_at = NOW() WHERE id = ? AND deleted_at IS NULL`,
      [id]
    );
    res.json({ success: true, message: 'Property deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ─── PROPERTY NOTES CRUD ─────────────────────────────────────────────
exports.getPropertyNotes = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT * FROM property_notes WHERE property_id = ? AND deleted_at IS NULL ORDER BY created_at DESC`,
      [req.params.id]
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.addPropertyNote = async (req, res) => {
  try {
    const { note_type, title, note_text, created_by } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'title is required' });
    if (!note_text) return res.status(400).json({ success: false, message: 'note_text is required' });
    const id = uuidv4();
    await pool.query(
      `INSERT INTO property_notes (id, property_id, note_type, title, note_text, created_by) VALUES (?, ?, ?, ?, ?, ?)` ,
      [id, req.params.id, note_type ?? 'General', title ?? '', note_text, created_by ?? null]
    );
    res.status(201).json({ success: true, data: { id } });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.updatePropertyNote = async (req, res) => {
  try {
    const { note_type, title, note_text, created_by } = req.body;
    if (!title) return res.status(400).json({ success: false, message: 'title is required' });
    if (!note_text) return res.status(400).json({ success: false, message: 'note_text is required' });
    await pool.query(
      `UPDATE property_notes SET note_type = ?, title = ?, note_text = ?, created_by = ?, updated_at = NOW() WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [note_type ?? 'General', title ?? '', note_text, created_by ?? null, req.params.noteId, req.params.id]
    );
    res.json({ success: true, message: 'Note updated' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.removePropertyNote = async (req, res) => {
  try {
    await pool.query(
      `UPDATE property_notes SET deleted_at = NOW() WHERE id = ? AND property_id = ? AND deleted_at IS NULL`,
      [req.params.noteId, req.params.id]
    );
    res.json({ success: true, message: 'Note deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
