# Quickstart Guide: Postman Collections

**Feature**: 009-postman-collections
**Date**: 2026-03-11

## Overview

This guide helps you quickly get started with the Wallpaper Studio Postman collections to explore and test the backend API.

---

## Prerequisites

Before using the Postman collections, ensure you have:

1. **Postman Desktop App** (recommended) or Postman Web
   - Download: https://www.postman.com/downloads/
   - Minimum version: v10.0.0 (for v2.1.0 collection support)

2. **Backend Server Running**
   - Node.js 20 LTS installed
   - PostgreSQL 15+ running
   - Redis 7+ running (for rate limiting)
   - Backend server started on `http://localhost:3001`

3. **Test Data** (optional but recommended)
   - Seed the database with sample apps, categories, and images

---

## Step 1: Start the Backend Server

```bash
# Navigate to backend directory
cd backend

# Install dependencies (first time only)
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your database and Redis credentials

# Run database migrations
npx prisma migrate dev

# Seed test data (recommended)
psql $DATABASE_URL < postman/seed-test-data.sql

# Start the development server
npm run dev
```

**Verify**: Visit `http://localhost:3001/api/v1/health` - should return `200 OK`

---

## Step 2: Import the Postman Collections

### Option A: Import from File

1. Download or navigate to collection files:
   - `backend/postman/mobile-app-collection.json`
   - `backend/postman/admin-user-management.json`

2. Open Postman
3. Click **Import** in the top-left corner
4. Select the JSON files and click **Import**

### Option B: Import from URL (if hosted)

1. Open Postman
2. Click **Import**
3. Select **Link** tab
4. Paste the collection URL and click **Continue**

---

## Step 3: Create or Import Environment

### Option A: Use Default Environment (Quick Start)

Collections come with pre-configured default values:

```json
{
  "baseUrl": "http://localhost:3001",
  "appId": "550e8400-e29b-41d4-a716-446655440001",
  "categoryId": "660e8400-e29b-41d4-a716-446655440001",
  "accessToken": "",
  "refreshToken": "",
  "targetUserId": "770e8400-e29b-41d4-a716-446655440001"
}
```

### Option B: Create Custom Environment

1. In Postman, click the gear icon (Manage Environments) in top-right
2. Click **Add**
3. Name it "Wallpaper Studio Dev"
4. Add variables:
   - `baseUrl`: `http://localhost:3001`
   - `appId`: (leave empty, will be auto-populated)
   - `categoryId`: (leave empty, will be auto-populated)
   - `accessToken`: (leave empty, will be auto-populated)
   - `refreshToken`: (leave empty, will be auto-populated)
   - `targetUserId`: (leave empty, will be auto-populated)
5. Click **Add**
6. Select the environment from the dropdown in top-right

---

## Step 4: Explore the Mobile App Collection

### Quick Test Run (5 minutes)

1. **Expand** the "Mobile App API" collection
2. **Open** "Apps" folder
3. **Select** "GET All Apps"
4. **Click** **Send** to execute the request
5. **Verify**: You should see a list of apps

### Full API Walkthrough

1. **GET All Apps** → Returns list of apps
   - **Auto-captures**: `appId` (first app's ID)
   - **Response**: Array of apps with id, name, platform, categoryCount

2. **GET Single App** → Get details of specific app
   - Uses `{{appId}}` from previous request
   - **Response**: Full app details including description

3. **GET App Categories** → Get categories for the app
   - Uses `{{appId}}` from previous request
   - **Auto-captures**: `categoryId` (first category's ID)
   - **Response**: Array of categories ordered by displayOrder

4. **GET Category Detail** → Get details of specific category
   - Uses `{{categoryId}}` from previous request
   - **Response**: Full category details including imageCount

5. **GET Category Images** → Get paginated images for category
   - Uses `{{categoryId}}` from previous request
   - **Query params**: `page`, `limit`
   - **Response**: Array of images with urls, thumbUrls, isTopRated flags

6. **GET Top Rated Images** → Get top-rated images only
   - Uses `{{categoryId}}` from previous request
   - **Query params**: `isTopRated=true`
   - **Response**: Array of top-rated images

**Note**: All test scripts automatically capture IDs into environment variables, so you can run them sequentially without manual copy-paste!

---

## Step 5: Explore the Admin User Management Collection

### Authentication Required

All requests in this collection (except login) require authentication.

### Quick Test Run (10 minutes)

1. **Expand** the "Admin User Management" collection
2. **Open** "Auth" folder
3. **Select** "POST Admin Login"
4. **Verify request body** has valid admin credentials:
   ```json
   {
     "email": "admin@example.com",
     "password": "your-admin-password"
   }
   ```
5. **Click** **Send** to execute
6. **Verify**: You receive `accessToken` and `refreshToken`
7. **Auto-captures**: `accessToken` and `refreshToken` into environment

### Full Admin Workflow

#### 1. Login

**Request**: POST Admin Login
- **Body**: Admin email and password
- **Response**: Access token, refresh token, user details
- **Auto-captures**: `accessToken`, `refreshToken`

#### 2. Register New Admin

**Request**: POST Register Admin
- **Headers**: `Authorization: Bearer {{accessToken}}`
- **Body**:
  ```json
  {
    "name": "New Admin User",
    "email": "new-admin@example.com",
    "password": "SecurePass123!"
  }
  ```
- **Password Requirements**:
  - Minimum 12 characters
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one number
  - At least one special character
- **Response**: New admin user details (id, name, email, role, createdAt)
- **Auto-captures**: `targetUserId` (new admin's ID)

#### 3. Edit Credentials

**Request**: PATCH Edit Credentials
- **Headers**: `Authorization: Bearer {{accessToken}}`
- **Body** (at least one field required):
  ```json
  {
    "email": "updated-email@example.com",
    "password": "NewSecurePass123!"
  }
  ```
- **Response**: Updated user details
- **Note**: Updates your own credentials (authenticated user)

#### 4. Delete Admin

**Request**: DELETE Admin
- **Headers**: `Authorization: Bearer {{accessToken}}`
- **URL**: `{{baseUrl}}/api/v1/auth/users/{{targetUserId}}`
- **Response**: 204 No Content (success)
- **Note**: Cannot delete your own account (returns 409 Conflict)

#### 5. Token Refresh

**Request**: POST Token Refresh
- **Body**:
  ```json
  {
    "refreshToken": "{{refreshToken}}"
  }
  ```
- **Response**: New access token and refresh token
- **Auto-updates**: `accessToken`, `refreshToken` in environment

#### 6. Logout

**Request**: POST Logout
- **Headers**: `Authorization: Bearer {{accessToken}}`
- **Response**: 200 OK
- **Note**: Revokes refresh token, access token remains valid until expiry

---

## Step 6: Seed Test Data (Optional)

If the database is empty, run the seed script to populate sample data:

```bash
# From backend directory
cd backend

# Run seed script
psql $DATABASE_URL < postman/seed-test-data.sql

# Or via Prisma (if preferred)
npx prisma db seed --file postman/seed-test-data.sql
```

**Seed Data Includes**:
- 3 apps (Nature Wallpapers, Abstract Art, Minimalist Designs)
- 9 categories (2-3 per app)
- 45 images (10-15 per category)

---

## Common Issues & Solutions

### Issue: "401 Unauthorized" when making requests

**Cause**: Missing or expired access token

**Solution**:
1. Run "POST Admin Login" to get a fresh token
2. Check that `{{accessToken}}` is populated in environment variables
3. Verify Authorization header format: `Bearer {{accessToken}}`

---

### Issue: "403 Forbidden" when registering or deleting admin

**Cause**: Authenticated user doesn't have admin role

**Solution**:
1. Ensure you're logged in with an admin account
2. Check the user's `role` field in the login response
3. Use an existing admin account to create new admins

---

### Issue: "409 Conflict: Cannot delete your own account"

**Cause**: Attempting to delete the currently authenticated user

**Solution**:
1. Log in with a different admin account
2. Use that account to delete the target user

---

### Issue: "400 Bad Request: Password does not meet complexity requirements"

**Cause**: Password doesn't meet minimum requirements

**Solution**:
Ensure password has:
- Minimum 12 characters
- At least one uppercase letter (A-Z)
- At least one lowercase letter (a-z)
- At least one number (0-9)
- At least one special character (!@#$%^&* etc.)

**Example**: `SecurePass123!`

---

### Issue: "400 Bad Request: Validation failed" with email error

**Cause**: Email address is invalid or already exists

**Solution**:
1. Verify email format is correct (e.g., user@example.com)
2. Check if email already exists in database
3. Use a unique email address for registration

---

### Issue: "400 Bad Request: Invalid query parameters"

**Cause**: Pagination parameters are invalid

**Solution**:
- Ensure `page` >= 1
- Ensure `limit` >= 1 and <= 100
- Do not use negative values

---

### Issue: "404 Not Found" for app or category

**Cause**: App or category doesn't exist

**Solution**:
1. Run "GET All Apps" to see available apps
2. Run "GET App Categories" to see available categories
3. Use the IDs returned in those requests

---

## Advanced Usage

### Running Collections with Newman (CLI)

```bash
# Install Newman
npm install -g newman

# Run Mobile App collection
newman run backend/postman/mobile-app-collection.json

# Run Admin User Management collection
newman run backend/postman/admin-user-management.json

# Run with custom environment
newman run backend/postman/admin-user-management.json \
  -e backend/postman/wallpaper-studio.postman_environment.json

# Run specific folder
newman run backend/postman/mobile-app-collection.json \
  --folder "Images"

# Generate HTML report
newman run backend/postman/mobile-app-collection.json \
  --reporters html,cli \
  --reporter-html-export report.html
```

### Configuring for Different Environments

**Development**: `http://localhost:3001`
**Staging**: `https://api-staging.wallpaperstudio.com`
**Production**: `https://api.wallpaperstudio.com`

To switch environments:
1. Create separate Postman environments for each
2. Update `baseUrl` variable in each environment
3. Select the desired environment from the dropdown

### Using Custom Test Data

If you want to use your own test data:
1. Update the `seed-test-data.sql` file with your data
2. Re-run the seed script
3. Update collection example UUIDs if needed

---

## Troubleshooting Test Scripts

### Test Script Failed: "Cannot read property 'id' of undefined"

**Cause**: Response doesn't contain expected data structure

**Solution**:
1. Check the actual response in Postman
2. Verify API endpoint is returning correct format
3. Ensure test data exists in database

### Test Script Failed: "Variable not set"

**Cause**: Environment variable not populated

**Solution**:
1. Check that the previous request executed successfully
2. Verify the test script ran without errors
3. Manually set the variable in the environment if needed

---

## Next Steps

1. **Explore the API**: Use the collections to discover all available endpoints
2. **Test Edge Cases**: Try invalid inputs, missing tokens, etc.
3. **Review Response Codes**: Understand what each code means
4. **Read API Docs**: Refer to `contracts/api.md` for detailed API contract
5. **Generate OpenAPI Spec**: Use collections to generate OpenAPI documentation

---

## Support

If you encounter issues:
1. Check the [API Contracts](contracts/api.md) for endpoint details
2. Review the [Research Document](research.md) for implementation details
3. Check the [Data Model](data-model.md) for entity structures
4. Open an issue on GitHub

---

## Version History

- **v1.0.0** (2026-03-11): Initial release with Mobile App and Admin User Management collections

---

## License

These Postman collections are part of the Wallpaper Studio project. See project LICENSE for details.
