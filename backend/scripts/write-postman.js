/* eslint-disable */
const fs = require('fs');
const path = require('path');

const OUT = path.join(__dirname, '../postman');

// ── Admin User Management Collection ──────────────────────────────────────────

const adminCollection = {
  info: {
    _postman_id: "f7a3b2c1-8e4d-4f9a-b1c6-2e7f0a3b5d8e",
    name: "Wallpaper Studio — Admin User Management",
    description: "# Admin User Management API\n\nAdmin lifecycle: authentication, account creation, credential updates, deletion.\n\n## Folder Structure\n- **Auth** — Login, refresh, logout\n- **User CRUD** — Register admin, edit credentials, delete user\n\n## Quick Start\n1. Run **Admin Login** → accessToken auto-captured\n2. Run **Register New Admin** → targetUserId auto-captured\n3. Run **Edit My Credentials** to update email or password\n4. Run **Delete Admin** using the captured targetUserId\n\n## Password Policy\nMin 12 chars · 1 uppercase · 1 lowercase · 1 digit · 1 special char",
    schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  variable: [
    { key: "baseUrl", value: "http://localhost:3001", type: "string", description: "API base URL" },
    { key: "accessToken", value: "", type: "string", description: "JWT — auto-populated by Admin Login" },
    { key: "targetUserId", value: "", type: "string", description: "Admin to delete — auto-populated by Register New Admin" }
  ],
  item: [
    {
      name: "Auth",
      description: "Authentication endpoints. Login captures accessToken automatically. Refresh rotates the token pair. Logout revokes the refresh token cookie.",
      item: [
        {
          name: "Admin Login",
          event: [{ listen: "test", script: { type: "text/javascript", exec: [
            "pm.test('Status 200', () => pm.response.to.have.status(200));",
            "pm.test('Has accessToken', () => { const d = pm.response.json().data; pm.expect(d.accessToken).to.be.a('string').and.not.empty; pm.expect(d.user.role).to.equal('ADMIN'); });",
            "pm.collectionVariables.set('accessToken', pm.response.json().data.accessToken);",
            "console.log('Logged in as:', pm.response.json().data.user.email);"
          ]}}],
          request: {
            method: "POST",
            header: [{ key: "Content-Type", value: "application/json" }, { key: "Accept", value: "application/json" }],
            body: { mode: "raw", raw: '{\n  "email": "admin@example.com",\n  "password": "Admin1234!"\n}', options: { raw: { language: "json" } } },
            url: { raw: "{{baseUrl}}/api/v1/auth/login", host: ["{{baseUrl}}"], path: ["api","v1","auth","login"] },
            description: "## Admin Login\n\nAuthenticates an admin and returns a JWT access token. The refresh token is set as an httpOnly cookie.\n\n### No Authentication Required\n\n### Request Body\n| Field | Type | Required | Constraints |\n|-------|------|----------|-------------|\n| email | string | Yes | Valid email |\n| password | string | Yes | 8–128 characters |\n\n### Response\n| Field | Type | Description |\n|-------|------|-------------|\n| accessToken | JWT string | Expires in 15 minutes |\n| user.id | UUID | Admin identifier |\n| user.email | string | Admin email |\n| user.role | string | Always `ADMIN` |\n\n### Cookies Set\n`refreshToken` — httpOnly, Secure, SameSite=Strict, 7-day TTL\n\n### Test Script\nSets `{{accessToken}}` automatically.\n\n### Error Codes\n| Code | Meaning |\n|------|--------|\n| 400 | Invalid fields |\n| 401 | Wrong credentials |\n| 423 | Account locked (5 failed attempts, 15-min cooldown) |"
          },
          response: [
            { name: "200 — Login Success", status: "OK", code: 200, _postman_previewlanguage: "json", header: [{key:"Content-Type",value:"application/json"},{key:"Set-Cookie",value:"refreshToken=<token>; Path=/api/v1/auth; HttpOnly; Secure; SameSite=Strict; Max-Age=604800"}], body: '{\n  "success": true,\n  "data": {\n    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIzZmE4NWY2NC01NzE3LTQ1NjItYjNmYy0yYzk2M2Y2NmFmYTYiLCJyb2xlIjoiQURNSU4iLCJleHAiOjE3MDk1NjQ1MDB9.example",\n    "user": {\n      "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",\n      "email": "admin@example.com",\n      "role": "ADMIN"\n    }\n  },\n  "message": "Login successful"\n}' },
            { name: "401 — Invalid Credentials", status: "Unauthorized", code: 401, _postman_previewlanguage: "json", header: [{key:"Content-Type",value:"application/json"}], body: '{\n  "success": false,\n  "data": null,\n  "message": "Invalid credentials"\n}' },
            { name: "423 — Account Locked", status: "Locked", code: 423, _postman_previewlanguage: "json", header: [{key:"Content-Type",value:"application/json"}], body: '{\n  "success": false,\n  "data": null,\n  "message": "Account locked. Try again after 15 minutes."\n}' }
          ]
        },
        {
          name: "Refresh Access Token",
          event: [{ listen: "test", script: { type: "text/javascript", exec: [
            "pm.test('Status 200', () => pm.response.to.have.status(200));",
            "pm.test('New access token', () => pm.expect(pm.response.json().data.accessToken).to.be.a('string'));",
            "pm.collectionVariables.set('accessToken', pm.response.json().data.accessToken);",
            "console.log('Access token refreshed');"
          ]}}],
          request: {
            method: "POST",
            header: [{ key: "Accept", value: "application/json" }],
            url: { raw: "{{baseUrl}}/api/v1/auth/refresh", host: ["{{baseUrl}}"], path: ["api","v1","auth","refresh"] },
            description: "## Refresh Access Token\n\nExchanges the httpOnly refresh token cookie for a new access token. **Token is rotated on every use** — the old token is revoked and a new one is issued.\n\n### No Body Required\nRefresh token is automatically sent as a cookie.\n\n### Security\nToken rotation prevents replay attacks. Each refresh token can only be used once.\n\n### Test Script\nUpdates `{{accessToken}}` with the new token.\n\n### Error Codes\n| Code | Meaning |\n|------|--------|\n| 401 | Token missing, invalid, or expired |"
          },
          response: [
            { name: "200 — New Access Token", status: "OK", code: 200, _postman_previewlanguage: "json", header: [{key:"Content-Type",value:"application/json"}], body: '{\n  "success": true,\n  "data": {\n    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.new_rotated_token"\n  },\n  "message": "Token refreshed"\n}' }
          ]
        },
        {
          name: "Logout",
          event: [{ listen: "test", script: { type: "text/javascript", exec: [
            "pm.test('Status 200', () => pm.response.to.have.status(200));",
            "pm.collectionVariables.set('accessToken', '');",
            "console.log('Logged out — accessToken cleared');"
          ]}}],
          request: {
            method: "POST",
            header: [{ key: "Authorization", value: "Bearer {{accessToken}}" }, { key: "Accept", value: "application/json" }],
            url: { raw: "{{baseUrl}}/api/v1/auth/logout", host: ["{{baseUrl}}"], path: ["api","v1","auth","logout"] },
            description: "## Logout\n\nRevokes the current refresh token and clears the cookie.\n\n### Authentication\nRequired — Bearer token.\n\n### Effect\n- Refresh token marked as revoked in database\n- `refreshToken` cookie cleared from browser\n- Access token expires naturally (15-min TTL — not blacklisted)\n\n### Test Script\nClears `{{accessToken}}` collection variable."
          },
          response: [
            { name: "200 — Logged Out", status: "OK", code: 200, _postman_previewlanguage: "json", header: [{key:"Content-Type",value:"application/json"}], body: '{\n  "success": true,\n  "data": null,\n  "message": "Logged out successfully"\n}' }
          ]
        }
      ]
    },
    {
      name: "User CRUD",
      description: "Admin user lifecycle management. All endpoints require Bearer token. Register and Delete require admin role.\n\n**Recommended flow**: Login → Register New Admin (captures targetUserId) → Edit My Credentials → Delete Admin (uses targetUserId).",
      item: [
        {
          name: "Register New Admin",
          event: [{ listen: "test", script: { type: "text/javascript", exec: [
            "pm.test('Status 201 Created', () => pm.response.to.have.status(201));",
            "pm.test('User returned without passwordHash', () => { const u = pm.response.json().data.user; pm.expect(u.id).to.be.a('string'); pm.expect(u.role).to.equal('ADMIN'); pm.expect(u).to.not.have.property('passwordHash'); });",
            "const user = pm.response.json().data.user;",
            "pm.collectionVariables.set('targetUserId', user.id);",
            "console.log('Admin created:', user.email, '| id:', user.id, '→ stored as targetUserId');"
          ]}}],
          request: {
            method: "POST",
            header: [{ key: "Authorization", value: "Bearer {{accessToken}}", description: "Admin JWT required" }, { key: "Content-Type", value: "application/json" }, { key: "Accept", value: "application/json" }],
            body: { mode: "raw", raw: '{\n  "name": "New Admin",\n  "email": "newadmin@example.com",\n  "password": "SecurePass1@Demo"\n}', options: { raw: { language: "json" } } },
            url: { raw: "{{baseUrl}}/api/v1/auth/register", host: ["{{baseUrl}}"], path: ["api","v1","auth","register"] },
            description: "## Register New Admin\n\nCreates a new admin account. Only existing admins can call this endpoint — no public registration.\n\n### Authentication\nRequired — Bearer token with **admin role**.\n\n### Request Body\n| Field | Type | Required | Constraints |\n|-------|------|----------|-------------|\n| name | string | Yes | 1–200 characters |\n| email | string | Yes | Valid, unique email |\n| password | string | Yes | See Password Policy below |\n\n### Password Policy\n```\nMinimum 12 characters\nAt least 1 uppercase letter  (A-Z)\nAt least 1 lowercase letter  (a-z)\nAt least 1 digit             (0-9)\nAt least 1 special character (!@#$%^&*...)\n```\n\n### Response\n| Field | Type | Description |\n|-------|------|-------------|\n| user.id | UUID | New admin identifier |\n| user.name | string | Display name |\n| user.email | string | Email address |\n| user.role | string | Always `ADMIN` |\n| user.createdAt | ISO 8601 | Account creation time |\n\n`passwordHash` is **never** returned in any response.\n\n### Test Script\nSets `{{targetUserId}}` to the new user's ID for use in **Delete Admin**.\n\n### Error Codes\n| Code | Meaning |\n|------|--------|\n| 400 | Missing fields or password too weak |\n| 401 | Invalid or missing token |\n| 403 | Token is not admin role |\n| 409 | Email already registered |"
          },
          response: [
            { name: "201 — Admin Created", status: "Created", code: 201, _postman_previewlanguage: "json", header: [{key:"Content-Type",value:"application/json"}], body: '{\n  "success": true,\n  "data": {\n    "user": {\n      "id": "d4e5f6a7-b8c9-0123-defa-456789012345",\n      "name": "New Admin",\n      "email": "newadmin@example.com",\n      "role": "ADMIN",\n      "createdAt": "2026-03-11T12:00:00.000Z"\n    }\n  },\n  "message": "Admin account created"\n}' },
            { name: "409 — Email In Use", status: "Conflict", code: 409, _postman_previewlanguage: "json", header: [{key:"Content-Type",value:"application/json"}], body: '{\n  "success": false,\n  "data": null,\n  "message": "Email already in use"\n}' },
            { name: "400 — Weak Password", status: "Bad Request", code: 400, _postman_previewlanguage: "json", header: [{key:"Content-Type",value:"application/json"}], body: '{\n  "success": false,\n  "data": null,\n  "message": "Password must be at least 12 characters and include uppercase, lowercase, number, and special character"\n}' },
            { name: "403 — Not Admin", status: "Forbidden", code: 403, _postman_previewlanguage: "json", header: [{key:"Content-Type",value:"application/json"}], body: '{\n  "success": false,\n  "data": null,\n  "message": "Access denied"\n}' }
          ]
        },
        {
          name: "Edit My Credentials",
          event: [{ listen: "test", script: { type: "text/javascript", exec: [
            "pm.test('Status 200', () => pm.response.to.have.status(200));",
            "pm.test('Updated user returned', () => { const u = pm.response.json().data.user; pm.expect(u.id).to.be.a('string'); pm.expect(u).to.not.have.property('passwordHash'); });",
            "console.log('Credentials updated for:', pm.response.json().data.user.email);"
          ]}}],
          request: {
            method: "PATCH",
            header: [{ key: "Authorization", value: "Bearer {{accessToken}}", description: "JWT of the admin updating their own account" }, { key: "Content-Type", value: "application/json" }, { key: "Accept", value: "application/json" }],
            body: { mode: "raw", raw: '{\n  "email": "updated@example.com"\n}', options: { raw: { language: "json" } } },
            url: { raw: "{{baseUrl}}/api/v1/auth/me", host: ["{{baseUrl}}"], path: ["api","v1","auth","me"] },
            description: "## Edit My Credentials\n\nUpdates the authenticated admin's own email and/or password. At least one field is required. This endpoint always operates on the **token owner's account**.\n\n### Authentication\nRequired — Bearer token.\n\n### Request Body\n| Field | Type | Required | Constraints |\n|-------|------|----------|-------------|\n| email | string | Optional* | Valid unique email |\n| password | string | Optional* | Min 12 chars + complexity |\n\n*At least one field must be provided.\n\n### Examples\n\n**Change email only:**\n```json\n{ \"email\": \"newemail@example.com\" }\n```\n\n**Change password only:**\n```json\n{ \"password\": \"NewSecurePass99!\" }\n```\n\n**Change both:**\n```json\n{ \"email\": \"newemail@example.com\", \"password\": \"NewSecurePass99!\" }\n```\n\n### Response\n| Field | Type | Description |\n|-------|------|-------------|\n| user.id | UUID | Admin identifier |\n| user.email | string | Current email (updated if changed) |\n| user.role | string | Always `ADMIN` |\n| user.updatedAt | ISO 8601 | Last modification timestamp |\n\n### Error Codes\n| Code | Meaning |\n|------|--------|\n| 400 | No fields provided, or password too weak |\n| 401 | Invalid or missing token |\n| 409 | Email already registered to another account |"
          },
          response: [
            { name: "200 — Credentials Updated", status: "OK", code: 200, _postman_previewlanguage: "json", header: [{key:"Content-Type",value:"application/json"}], body: '{\n  "success": true,\n  "data": {\n    "user": {\n      "id": "3fa85f64-5717-4562-b3fc-2c963f66afa6",\n      "email": "updated@example.com",\n      "role": "ADMIN",\n      "updatedAt": "2026-03-11T13:00:00.000Z"\n    }\n  },\n  "message": "Credentials updated"\n}' },
            { name: "400 — No Fields Provided", status: "Bad Request", code: 400, _postman_previewlanguage: "json", header: [{key:"Content-Type",value:"application/json"}], body: '{\n  "success": false,\n  "data": null,\n  "message": "At least one of email or password must be provided"\n}' },
            { name: "409 — Email Conflict", status: "Conflict", code: 409, _postman_previewlanguage: "json", header: [{key:"Content-Type",value:"application/json"}], body: '{\n  "success": false,\n  "data": null,\n  "message": "Email already in use"\n}' }
          ]
        },
        {
          name: "Delete Admin",
          event: [{ listen: "test", script: { type: "text/javascript", exec: [
            "pm.test('Status 200', () => pm.response.to.have.status(200));",
            "pm.test('Deletion confirmed', () => pm.expect(pm.response.json().success).to.be.true);",
            "pm.collectionVariables.set('targetUserId', '');",
            "console.log('Admin account deleted — targetUserId cleared');"
          ]}}],
          request: {
            method: "DELETE",
            header: [{ key: "Authorization", value: "Bearer {{accessToken}}", description: "Admin JWT required" }, { key: "Accept", value: "application/json" }],
            url: { raw: "{{baseUrl}}/api/v1/auth/users/{{targetUserId}}", host: ["{{baseUrl}}"], path: ["api","v1","auth","users","{{targetUserId}}"] },
            description: "## Delete Admin\n\nPermanently removes an admin account and immediately revokes all its active refresh tokens.\n\n### Authentication\nRequired — Bearer token with **admin role**.\n\n### Path Parameters\n| Parameter | Type | Description |\n|-----------|------|-------------|\n| userId | UUID | ID of the admin to delete (auto-populated from Register New Admin) |\n\n### Self-Deletion Prevention\nIf `userId` equals the requesting admin's own ID, the server returns **409 Conflict**. You cannot delete your own account.\n\n### Cascade Effects\n- All active refresh tokens for the deleted user are immediately revoked\n- Audit logs and content records referencing this user are preserved\n\n### Test Script\nClears `{{targetUserId}}` after successful deletion.\n\n### Error Codes\n| Code | Meaning |\n|------|--------|\n| 401 | Invalid or missing token |\n| 403 | Token is not admin role |\n| 404 | User not found |\n| 409 | Cannot delete your own account |"
          },
          response: [
            { name: "200 — Admin Deleted", status: "OK", code: 200, _postman_previewlanguage: "json", header: [{key:"Content-Type",value:"application/json"}], body: '{\n  "success": true,\n  "data": null,\n  "message": "User deleted"\n}' },
            { name: "409 — Cannot Self-Delete", status: "Conflict", code: 409, _postman_previewlanguage: "json", header: [{key:"Content-Type",value:"application/json"}], body: '{\n  "success": false,\n  "data": null,\n  "message": "Cannot delete your own account"\n}' },
            { name: "404 — User Not Found", status: "Not Found", code: 404, _postman_previewlanguage: "json", header: [{key:"Content-Type",value:"application/json"}], body: '{\n  "success": false,\n  "data": null,\n  "message": "User not found"\n}' },
            { name: "403 — Not Admin", status: "Forbidden", code: 403, _postman_previewlanguage: "json", header: [{key:"Content-Type",value:"application/json"}], body: '{\n  "success": false,\n  "data": null,\n  "message": "Access denied"\n}' }
          ]
        }
      ]
    }
  ]
};

fs.writeFileSync(path.join(OUT, 'admin-user-management.json'), JSON.stringify(adminCollection, null, 2));
console.log('✅ admin-user-management.json written');
console.log('  Folders:', adminCollection.item.map(f => f.name + ' (' + f.item.length + ' requests)').join(', '));
