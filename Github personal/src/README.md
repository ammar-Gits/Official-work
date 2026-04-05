# Estate Agency CRM — Node.js / Express API

## Setup

### 1. Install dependencies
```bash
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
# Edit .env and set your MySQL credentials
```

### 3. Run the database schema
```bash
mysql -u root -p < schema.sql
# or paste the SQL into MySQL Workbench / phpMyAdmin
```

### 4. Start the server
```bash
npm run dev     # development (nodemon)
npm start       # production
```

---

## API Reference

Base URL: `http://localhost:5000/api`

All responses follow: `{ success: true/false, data: ..., message: "..." }`

---

### Properties

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/properties` | List all properties. `?status=Available` `?search=keyword` |
| GET | `/properties/:id` | Get single property with address |
| POST | `/properties` | Create property + address |
| PUT | `/properties/:id` | Update property/address |
| DELETE | `/properties/:id` | Soft delete |

**POST body example:**
```json
{
  "owner_id": "uuid",
  "property_reference": "PROP-0010",
  "title": "Modern Flat",
  "property_type": "Flat",
  "tenure": "Leasehold",
  "bedrooms": 2,
  "bathrooms": 1,
  "receptions": 1,
  "listed_price": 250000,
  "status": "Available",
  "line1": "10 High Street",
  "city": "London",
  "postcode": "SW1A 1AA"
}
```

---

### Media `/properties/:propertyId/media`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | List all media for property |
| GET | `/:id` | Get one media record |
| POST | `/` | Add media |
| PUT | `/:id` | Update media |
| DELETE | `/:id` | Soft delete |

---

### Compliance `/properties/:propertyId/compliance`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | List. `?type=EPC` `?status=Valid` |
| GET | `/:id` | Get one |
| POST | `/` | Create |
| PUT | `/:id` | Update |
| DELETE | `/:id` | Soft delete |

---

### Viewings `/properties/:propertyId/viewings`

Standard CRUD, same pattern as above.

---

### Offers `/properties/:propertyId/offers`

Standard CRUD. Note: the DB trigger prevents >1 accepted offer per property — a 409 is returned if violated.

---

### Maintenance `/properties/:propertyId/maintenance`

Standard CRUD. Filter by `?status=Open|InProgress|Completed`

---

### Portal Listings `/properties/:propertyId/portal-listings`

Standard CRUD. Filter by `?listing_status=Draft|Published|Paused|Removed`

---

## Using in React

```js
// Example: fetch all properties
const res = await fetch('http://localhost:5000/api/properties');
const { data } = await res.json();

// Example: create a property
await fetch('http://localhost:5000/api/properties', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ title: 'New Flat', ... })
});

// Example: get viewings for a property
const res = await fetch(`http://localhost:5000/api/properties/${propertyId}/viewings`);
```

> Tip: Create an `api.js` service file in your React project with all fetch calls centralized.
