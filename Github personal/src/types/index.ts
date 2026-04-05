// ─── Core Types ───────────────────────────────────────────────

export type PropertyStatus =
  | 'Available'
  | 'Completed'
  | 'FallenThrough'
  | 'LetOffMarket'
  | 'LetAgreed'
  | 'UnderOffer'
  | 'Sold'
  | 'Let';

/** Letting / sales type label stored in the database (VARCHAR). */
export type PropertyType =
  | 'Detached'
  | 'End of Terrace'
  | 'Flat'
  | 'Ground Flat'
  | 'House of Multiple Occupation'
  | 'House Share'
  | 'Maisonette'
  | 'Semi-Detached'
  | 'Studio Flat'
  | 'Terraced'
  | 'Factory'
  | 'Garage'
  | 'Land'
  | 'Office'
  | 'Shop'
  | 'Takeaway'
  | 'Warehouse'
  | 'Workshop & Retail Space'
  | 'House'
  | 'Apartment'
  | 'Studio'
  | 'Villa'
  | string;

export interface Address {
  id?: string;
  property_id?: string;
  line1: string;
  line2?: string;
  city: string;
  county?: string;
  postcode: string;
  country: string;
  latitude?: number;
  longitude?: number;
}

export type PriceRentLabel = 'PCM' | 'Weekly' | 'Quarterly' | 'Annually' | 'None';
export type LettingType = 'Managed' | 'LetOnly';
export type LetFeeType = 'percentage' | 'fixed_fee';
export type PropertyKeysLocation = 'Agent' | 'Landlord' | 'Tenant';

export interface Property {
  id: string;
  owner_id: string;
  property_reference: string;
  title: string;
  short_description?: string;
  description?: string;
  property_category?: string;
  property_type: PropertyType;
  tenure: string;
  bedrooms: number;
  bathrooms: number;
  receptions: number;
  internal_area_sqm?: number;
  size_area?: string;
  plot_area_sqm?: number;
  listed_price?: number;
  price_rent_label?: PriceRentLabel | string;
  letting_type?: LettingType | string;
  let_fee_type?: LetFeeType | string;
  let_fee_plus_vat?: number;
  property_keys?: PropertyKeysLocation | string;
  check_meter_location?: boolean | number;
  check_epc?: boolean | number;
  check_shutters?: boolean | number;
  check_electrical?: boolean | number;
  property_feature_1?: string;
  property_feature_2?: string;
  property_feature_3?: string;
  property_feature_4?: string;
  property_feature_5?: string;
  property_feature_6?: string;
  property_feature_7?: string;
  property_feature_8?: string;
  property_feature_9?: string;
  property_feature_10?: string;
  meter_location?: string;
  landlord_requirements?: string;
  status: PropertyStatus;
  available_from?: string;
  notes?: string;
  deleted_at?: string;
  created_at: string;
  updated_at: string;
  // joined address fields
  door_number?: string;
  company_or_flat?: string;
  line1?: string;
  line2?: string;
  area_name?: string;
  city?: string;
  county?: string;
  postcode?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  /** Joined from CRM contacts (owner) when loaded from API */
  owner_full_name?: string;
  owner_email?: string;
  owner_phone?: string;
  owner_contact_type?: string;
  owner_organization_name?: string;
  owner_bank_name?: string;
  owner_address_line1?: string;
  owner_address_line2?: string;
  owner_address_city?: string;
  owner_address_county?: string;
  owner_address_postcode?: string;
  owner_address_country?: string;
}

export type MediaType = 'Photo' | 'Floorplan' | 'Document';

export interface Media {
  id: string;
  property_id: string;
  media_type: MediaType;
  file_name: string;
  file_url: string;
  mime_type?: string;
  file_size_bytes?: number;
  is_primary: boolean;
  display_order: number;
  uploaded_by?: string;
  deleted_at?: string;
  created_at: string;
}

export type ComplianceType = 'EPC' | 'Gas' | 'EICR' | 'Licensing';
export type ComplianceStatus = 'Valid' | 'ExpiringSoon' | 'Expired' | 'Pending';

export interface Compliance {
  id: string;
  property_id: string;
  compliance_type: ComplianceType;
  compliance_status: ComplianceStatus;
  certificate_number?: string;
  issue_date?: string;
  expiry_date?: string;
  document_url?: string;
  issued_by?: string;
  remarks?: string;
  deleted_at?: string;
  created_at: string;
}

export interface Viewing {
  id: string;
  property_id: string;
  scheduled_at: string;
  viewed_at?: string;
  viewer_name: string;
  viewer_contact?: string;
  agent_id?: string;
  outcome?: string;
  feedback?: string;
  deleted_at?: string;
  created_at: string;
}

export type OfferStatus = 'Submitted' | 'UnderReview' | 'Accepted' | 'Rejected' | 'Withdrawn';

export interface Offer {
  id: string;
  property_id: string;
  offered_by_name: string;
  offered_by_contact?: string;
  amount: number;
  currency_code: string;
  offer_date: string;
  status: OfferStatus;
  response_date?: string;
  notes?: string;
  deleted_at?: string;
  created_at: string;
}

export type MaintenanceStatus = 'Open' | 'InProgress' | 'Completed';

export interface Maintenance {
  id: string;
  property_id: string;
  issue_title: string;
  issue_description?: string;
  reported_date: string;
  assigned_vendor?: string;
  cost?: number;
  status: MaintenanceStatus;
  completed_date?: string;
  deleted_at?: string;
  created_at: string;
}

export type ListingStatus = 'Draft' | 'Published' | 'Paused' | 'Removed';

export interface PortalListing {
  id: string;
  property_id: string;
  portal_name: string;
  external_listing_id?: string;
  listing_url?: string;
  listing_status: ListingStatus;
  listed_at?: string;
  delisted_at?: string;
  last_synced_at?: string;
  deleted_at?: string;
  created_at: string;
}

export interface PropertyTenancyAgreement {
  id: string;
  property_id: string;
  agreement_name?: string;
  tenant_names?: string;
  start_date?: string;
  end_date?: string;
  document_url?: string;
  notes?: string;
  deleted_at?: string;
  created_at: string;
  updated_at: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
}

// ─── Contact Types ─────────────────────────────────────────────

export type ContactType = 'Vendor' | 'Buyer' | 'Landlord' | 'Tenant' | 'Contractor' | 'Solicitor';

export interface ContactAddress {
  id?: string;
  contact_id?: string;
  line1: string;
  line2?: string;
  city: string;
  county?: string;
  postcode: string;
  country: string;
}

export interface ContactNote {
  id: string;
  contact_id: string;
  note_text: string;
  created_at: string;
  created_by?: string;
}

export interface ContactDocument {
  id: string;
  contact_id: string;
  document_name: string;
  document_url: string;
  document_type?: string;
  uploaded_at: string;
}

export interface Communication {
  id: string;
  contact_id: string;
  type: 'Call' | 'Email' | 'Meeting' | 'Message';
  subject?: string;
  description?: string;
  date_time: string;
  created_by?: string;
  created_at: string;
}

export interface Contact {
  id: string;
  full_name: string;
  email?: string;
  phone?: string;
  contact_type: ContactType;
  deleted_at?: string;
  created_at: string;
  updated_at: string;
  // joined address fields
  line1?: string;
  line2?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  county?: string;
  postcode?: string;
  country?: string;
  // related data
  notes?: ContactNote[];
  documents?: ContactDocument[];
  communications?: Communication[];
  linked_properties?: Array<{
    property_id: string;
    role: 'Owner' | 'Tenant' | 'Buyer';
    property_reference?: string;
    title?: string;
    status?: PropertyStatus;
    listed_price?: number;
    line1?: string;
    city?: string;
    postcode?: string;
  }>;
  description?: string;

  // Owner user and organization
  organization_name?: string;
  owner_username?: string;

  // Bank details (Owners)
  account_holder_name?: string;
  bank_name?: string;
  sort_code?: string;
  account_number?: string;

  // Special instructions
  special_instruction1?: string;
  special_instruction2?: string;

  // Owner verification checks
  landlord_id_check?: boolean;
  proof_of_address?: boolean;
  passport?: boolean;
  landlord_agreement?: boolean;
}

// ─── Contractor Types ──────────────────────────────────────────

export interface Contractor {
  id: string;
  contact_id: string;
  contact_number: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  organization_name?: string;
  address_line1?: string;
  address_line2?: string;
  city?: string;
  county?: string;
  postcode?: string;
  country?: string;
  description?: string;
  account_holder_name?: string;
  bank_name?: string;
  sort_code?: string;
  account_number?: string;
  created_at: string;
  updated_at: string;
}

// ─── Tenant Types ─────────────────────────────────────────────

export type TenantType = 'Private' | 'Organization';
export type TitleType = 'Mr' | 'Mrs' | 'Dr' | 'Miss' | 'Ms';
export type CheckType = 'ID_CHECK' | 'PROOF_OF_ADDRESS' | 'PASSPORT' | 'PROOF_OF_INCOME' | 'BANK_STATEMENT' | 'REFERENCES' | 'CREDIT_CHECK';
export type CheckStatus = 'Pending' | 'Verified' | 'Rejected';

export interface TenantAddress {
  id?: string;
  tenant_id?: string;
  company_or_flat?: string;
  door_number?: string;
  address_line1: string;
  address_line2?: string;
  area_name?: string;
  city: string;
  postcode: string;
  created_at?: string;
  updated_at?: string;
}

export interface TenantCheck {
  id?: string;
  tenant_id?: string;
  check_type: CheckType;
  status: CheckStatus;
  verified_at?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export interface TenantBankDetails {
  id?: string;
  tenant_id?: string;
  account_holder_name: string;
  bank_name: string;
  sort_code: string;
  account_number: string;
  created_at?: string;
  updated_at?: string;
}

export interface TenantTenancy {
  id?: string;
  tenant_id?: string;
  tenancy_id: string;
  role: string;
  created_at?: string;
  updated_at?: string;
}

// ─── Tenancy Types ─────────────────────────────────────────────

export type TenancyType   = 'Managed' | 'Let Only';
export type TenancyStatus = 'Active' | 'Pending' | 'Terminated';
export type RentFrequency = 'PCM' | 'Weekly' | 'Quarterly' | 'Annually';
export type FeeType       = 'fixed' | 'percentage';
export type TermMonths    = 3 | 6 | 12 | 24 | 36 | 48 | 60;

export interface Tenancy {
  id: string;
  tenancy_reference: string;
  tenancy_type: TenancyType;
  status: TenancyStatus;

  property_id: string;
  tenant_1_id: string;
  tenant_2_id?: string;
  tenant_3_id?: string;
  tenant_4_id?: string;

  rent: number;
  rent_frequency: RentFrequency;
  management_fee?: number;
  management_fee_type?: FeeType;
  management_fee_exclude_vat: boolean | number;
  let_fee?: number;
  let_fee_type?: FeeType;

  deposit?: number;
  deposit_held_by?: string;
  deposit_reference?: string;

  agreement_date: string;
  start_date: string;
  term_months: TermMonths | number;
  end_date: string;
  rent_due_date: number;

  notified_gas: string;
  notified_electric: string;
  notified_water: string;
  notified_council: string;

  how_to_rent_guide: string;
  gas_certificate: string;
  electric_certificate: string;
  epc_certificate: string;

  gas_meter: string;
  electric_meter: string;
  water_meter: string;

  description?: string;
  deleted_at?: string;
  created_at: string;
  updated_at: string;
}

export interface Tenant {
  id: string;
  tenant_type: TenantType;
  title?: TitleType;
  date_of_birth?: string;
  ni_number?: string;
  email: string;
  email_2?: string;
  email_3?: string;
  email_4?: string;
  phone?: string;
  username: string;
  special_instruction_1?: string;
  special_instruction_2?: string;
  deleted_at?: string;
  created_at: string;
  updated_at: string;
  // nested data
  addresses?: TenantAddress[];
  checks?: TenantCheck[];
  bank_details?: TenantBankDetails[];
  tenancy_links?: TenantTenancy[];
}
