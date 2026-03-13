# Postman Collection Structure Contracts

**Feature**: 009-postman-collections
**Date**: 2026-03-11

## Overview

This document defines the structure and format for the Postman collections that document the Wallpaper Studio backend API.

---

## Collection Format

**Schema Version**: v2.1.0
**Schema URL**: https://schema.getpostman.com/json/collection/v2.1.0/collection.json

---

## Mobile App Collection

### Collection Metadata

```json
{
  "info": {
    "name": "Wallpaper Studio - Mobile App API",
    "description": "Read-only API for mobile app developers to browse wallpaper apps, categories, and images. All endpoints support pagination and filtering.",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  }
}
```

### Environment Variables

```json
{
  "variable": [
    {
      "key": "baseUrl",
      "value": "http://localhost:3001",
      "type": "string"
    },
    {
      "key": "appId",
      "value": "550e8400-e29b-41d4-a716-446655440001",
      "type": "string"
    },
    {
      "key": "categoryId",
      "value": "660e8400-e29b-41d4-a716-446655440001",
      "type": "string"
    },
    {
      "key": "accessToken",
      "value": "",
      "type": "string"
    }
  ]
}
```

### Folder Structure

```
Mobile App API
├── Apps
│   ├── GET All Apps
│   └── GET Single App
├── Categories
│   ├── GET App Categories
│   └── GET Category Detail
└── Images
    ├── GET Category Images (Paginated)
    └── GET Top Rated Images
```

### Request Template

**Name**: `{{requestName}}`
**Method**: `{{httpMethod}}`
**URL**: `{{baseUrl}}/api/v1/{{endpoint}}`
**Headers**:
```
Content-Type: application/json
Authorization: Bearer {{accessToken}} (if authenticated)
```
**Body**: (if applicable)
```json
{
  "key1": "value1",
  "key2": "value2"
}
```
**Test Script**:
```javascript
// Validate API envelope structure
pm.test("Response has correct envelope structure", function () {
    const response = pm.response.json();

    pm.expect(response).to.have.property('success');
    pm.expect(response).to.have.property('data');
    pm.expect(response).to.have.property('message');

    const isSuccess = pm.response.code >= 200 && pm.response.code < 300;
    pm.expect(response.success).to.eql(isSuccess);
});

// Capture ID if applicable
pm.test("Capture ID from response", function () {
    const response = pm.response.json();
    pm.expect(response.success).to.eql(true);

    if (Array.isArray(response.data) && response.data.length > 0) {
        const id = response.data[0].id;
        pm.environment.set("{{variableName}}", id);
    } else if (response.data && response.data.id) {
        const id = response.data.id;
        pm.environment.set("{{variableName}}", id);
    }
});
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    // Example response data
  },
  "message": "Success message"
}
```

---

### Detailed Request Specs

#### GET All Apps

**URL**: `{{baseUrl}}/api/v1/apps`
**Method**: `GET`
**Query Params**:
- `platform` (optional): `android`, `ios`, `both`
- `page` (optional): `1`
- `limit` (optional): `20`

**Test Script**:
```javascript
pm.test("Capture first appId", function () {
    const response = pm.response.json();
    pm.expect(response.success).to.eql(true);
    pm.expect(response.data).to.be.an('array').that.is.not.empty;

    const appId = response.data[0].id;
    pm.environment.set("appId", appId);
    console.log("Captured appId:", appId);
});
```

---

#### GET Single App

**URL**: `{{baseUrl}}/api/v1/apps/{{appId}}`
**Method**: `GET`

**Test Script**:
```javascript
pm.test("Validate app details", function () {
    const response = pm.response.json();
    pm.expect(response.success).to.eql(true);
    pm.expect(response.data).to.have.property('id');
    pm.expect(response.data).to.have.property('name');
    pm.expect(response.data).to.have.property('platform');
});
```

---

#### GET App Categories

**URL**: `{{baseUrl}}/api/v1/apps/{{appId}}/categories`
**Method**: `GET`
**Query Params**:
- `page` (optional): `1`
- `limit` (optional): `20`

**Test Script**:
```javascript
pm.test("Capture first categoryId", function () {
    const response = pm.response.json();
    pm.expect(response.success).to.eql(true);
    pm.expect(response.data).to.be.an('array').that.is.not.empty;

    const categoryId = response.data[0].id;
    pm.environment.set("categoryId", categoryId);
    console.log("Captured categoryId:", categoryId);
});
```

---

#### GET Category Detail

**URL**: `{{baseUrl}}/api/v1/categories/{{categoryId}}`
**Method**: `GET`

**Test Script**:
```javascript
pm.test("Validate category details", function () {
    const response = pm.response.json();
    pm.expect(response.success).to.eql(true);
    pm.expect(response.data).to.have.property('id');
    pm.expect(response.data).to.have.property('name');
    pm.expect(response.data).to.have.property('displayOrder');
});
```

---

#### GET Category Images (Paginated)

**URL**: `{{baseUrl}}/api/v1/categories/{{categoryId}}/images`
**Method**: `GET`
**Query Params**:
- `page` (optional): `1`
- `limit` (optional): `20`

**Test Script**:
```javascript
pm.test("Validate images response", function () {
    const response = pm.response.json();
    pm.expect(response.success).to.eql(true);
    pm.expect(response.data).to.be.an('array');
});
```

---

#### GET Top Rated Images

**URL**: `{{baseUrl}}/api/v1/categories/{{categoryId}}/images?isTopRated=true`
**Method**: `GET`

**Test Script**:
```javascript
pm.test("Validate top-rated images", function () {
    const response = pm.response.json();
    pm.expect(response.success).to.eql(true);
    pm.expect(response.data).to.be.an('array');

    // All images should have isTopRated: true
    response.data.forEach(image => {
        pm.expect(image.isTopRated).to.eql(true);
    });
});
```

---

## Admin User Management Collection

### Collection Metadata

```json
{
  "info": {
    "name": "Wallpaper Studio - Admin User Management",
    "description": "Full CRUD operations for managing admin user accounts. Requires authentication and admin role for all operations except login.",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  }
}
```

### Environment Variables

```json
{
  "variable": [
    {
      "key": "baseUrl",
      "value": "http://localhost:3001",
      "type": "string"
    },
    {
      "key": "accessToken",
      "value": "",
      "type": "string"
    },
    {
      "key": "refreshToken",
      "value": "",
      "type": "string"
    },
    {
      "key": "targetUserId",
      "value": "770e8400-e29b-41d4-a716-446655440001",
      "type": "string"
    }
  ]
}
```

### Folder Structure

```
Admin User Management
├── Auth
│   ├── POST Admin Login
│   ├── POST Token Refresh
│   └── POST Logout
└── User CRUD
    ├── POST Register Admin
    ├── PATCH Edit Credentials
    └── DELETE Admin
```

---

### Detailed Request Specs

#### POST Admin Login

**URL**: `{{baseUrl}}/api/v1/auth/login`
**Method**: `POST`
**Headers**:
```
Content-Type: application/json
```
**Body**:
```json
{
  "email": "admin@example.com",
  "password": "SecurePass123!"
}
```

**Test Script**:
```javascript
pm.test("Capture access and refresh tokens", function () {
    const response = pm.response.json();
    pm.expect(response.success).to.eql(true);
    pm.expect(response.data).to.have.property('accessToken');
    pm.expect(response.data).to.have.property('refreshToken');
    pm.expect(response.data).to.have.property('user');

    pm.environment.set("accessToken", response.data.accessToken);
    pm.environment.set("refreshToken", response.data.refreshToken);

    console.log("Tokens captured successfully");
});
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "email": "admin@example.com",
      "role": "ADMIN"
    }
  },
  "message": "Login successful"
}
```

---

#### POST Token Refresh

**URL**: `{{baseUrl}}/api/v1/auth/refresh`
**Method**: `POST`
**Headers**:
```
Content-Type: application/json
```
**Body**:
```json
{
  "refreshToken": "{{refreshToken}}"
}
```

**Test Script**:
```javascript
pm.test("Update tokens after refresh", function () {
    const response = pm.response.json();
    pm.expect(response.success).to.eql(true);
    pm.expect(response.data).to.have.property('accessToken');
    pm.expect(response.data).to.have.property('refreshToken');

    pm.environment.set("accessToken", response.data.accessToken);
    pm.environment.set("refreshToken", response.data.refreshToken);

    console.log("Tokens refreshed successfully");
});
```

---

#### POST Logout

**URL**: `{{baseUrl}}/api/v1/auth/logout`
**Method**: `POST`
**Headers**:
```
Authorization: Bearer {{accessToken}}
Content-Type: application/json
```

**Test Script**:
```javascript
pm.test("Validate logout response", function () {
    const response = pm.response.json();
    pm.expect(response.success).to.eql(true);
});
```

---

#### POST Register Admin

**URL**: `{{baseUrl}}/api/v1/auth/register`
**Method**: `POST`
**Headers**:
```
Authorization: Bearer {{accessToken}}
Content-Type: application/json
```
**Body**:
```json
{
  "name": "New Admin User",
  "email": "new-admin@example.com",
  "password": "SecurePass123!"
}
```

**Password Requirements**:
- Minimum 12 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character

**Test Script**:
```javascript
pm.test("Capture new admin ID", function () {
    const response = pm.response.json();
    pm.expect(response.success).to.eql(true);
    pm.expect(response.data).to.have.property('id');
    pm.expect(response.data).to.have.property('email');
    pm.expect(response.data.email).to.eql("new-admin@example.com");

    pm.environment.set("targetUserId", response.data.id);
    console.log("Captured targetUserId:", response.data.id);
});
```

---

#### PATCH Edit Credentials

**URL**: `{{baseUrl}}/api/v1/auth/me`
**Method**: `PATCH`
**Headers**:
```
Authorization: Bearer {{accessToken}}
Content-Type: application/json
```
**Body**:
```json
{
  "email": "updated-email@example.com",
  "password": "NewSecurePass123!"
}
```

**Validation Rules**:
- Email: Valid format, unique (if provided)
- Password: Same complexity rules as registration (if provided)
- At least one field (email or password) must be provided

**Test Script**:
```javascript
pm.test("Validate credential update", function () {
    const response = pm.response.json();
    pm.expect(response.success).to.eql(true);
    pm.expect(response.data).to.have.property('email');
});
```

---

#### DELETE Admin

**URL**: `{{baseUrl}}/api/v1/auth/users/{{targetUserId}}`
**Method**: `DELETE`
**Headers**:
```
Authorization: Bearer {{accessToken}}
```

**Test Script**:
```javascript
pm.test("Validate deletion response", function () {
    pm.expect(pm.response.code).to.eql(204);
});
```

---

## Collection Best Practices

### 1. Descriptions

Every request MUST include a description with:
- Purpose (one sentence)
- Required parameters (path, query, headers, body)
- Response codes and meanings
- Response shape
- Example response

### 2. Test Scripts

- MUST validate API envelope structure
- MUST capture IDs into environment variables
- SHOULD include console.log for debugging
- MUST handle success/failure cases

### 3. Example Responses

- MUST show actual response format
- MUST include realistic data
- MUST match API envelope structure

### 4. Environment Variables

- MUST have default/example values
- MUST use `{{variableName}}` syntax
- MUST be documented in collection description

### 5. Folder Organization

- Group by functional area (Apps, Categories, Images, Auth, CRUD)
- Use clear, descriptive request names
- Order requests logically (read operations first, then mutations)

### 6. Authentication

- Use `{{accessToken}}` in Authorization header for protected endpoints
- Include auth-related requests (login, refresh, logout) first
- Document which endpoints require authentication

---

## Collection Validation

Collections must pass Postman's schema validation:
- Valid JSON syntax
- Compliant with v2.1.0 schema
- No duplicate request names within folders
- All variables referenced in requests defined in collection

---

## Import Instructions

1. Open Postman
2. Click "Import" in top-left
3. Select the collection JSON file (`mobile-app-collection.json` or `admin-user-management.json`)
4. Collection will appear in left sidebar under "Collections"

---

## Running Collections

### Manual Testing

1. Import collection
2. Select environment (create new if needed)
3. Run requests in order
4. Observe auto-populated environment variables

### Automated Testing (Newman)

```bash
# Install Newman
npm install -g newman

# Run collection
newman run mobile-app-collection.json

# Run with environment file
newman run admin-user-management.json -e environment.json
```

---

## Collection File Naming

- `mobile-app-collection.json` - Mobile App API collection
- `admin-user-management.json` - Admin User Management collection
- `wallpaper-studio.postman_environment.json` - Optional environment file

---

## Versioning

Collections should be versioned in Git:
- Commit changes with descriptive messages
- Tag major version releases (v1.0.0, v2.0.0)
- Document breaking changes in collection description

---

## Next Steps

1. Generate collection JSON files from these contracts
2. Test collections against running backend
3. Validate all test scripts execute successfully
4. Document collection usage in quickstart.md
