-- ========================================
-- Test Data Seeding Script
-- Professional Postman Collections
-- ========================================

-- Purpose: Populate database with sample apps, categories, and images
-- for testing the Mobile App Postman collection

-- Hardcoded UUIDs for consistency across environments
-- Apps: 550e8400-e29b-41d4-a716-446655440001-003
-- Categories: 660e8400-e29b-41d4-a716-446655440001-009
-- Images: 770e8400-e29b-41d4-a716-446655440001-045

-- ========================================
-- Reset Test Data (Optional)
-- ========================================

-- Uncomment to clear existing test data before seeding
-- TRUNCATE TABLE "ImageAssignment" CASCADE;
-- TRUNCATE TABLE "UploadedImage" CASCADE;
-- TRUNCATE TABLE "Category" CASCADE;
-- TRUNCATE TABLE "App" CASCADE;

-- ========================================
-- Insert Test Apps
-- ========================================

INSERT INTO "App" ("id", "name", "platform", "description", "createdAt", "updatedAt") VALUES
('550e8400-e29b-41d4-a716-4466554400001', 'Nature Wallpapers', 'BOTH', 'Beautiful nature photography wallpapers from around the world', NOW(), NOW()),
('550e8400-e29b-41d4-a716-4466554400002', 'Abstract Art', 'BOTH', 'Modern abstract art collection with vibrant colors and shapes', NOW(), NOW()),
('550e8400-e29b-41d4-a716-4466554400003', 'Minimalist Designs', 'BOTH', 'Clean minimalist wallpapers for a clutter-free experience', NOW(), NOW());

-- ========================================
-- Insert Test Categories
-- ========================================

-- Nature Wallpapers Categories (App ID: 550e8400-e29b-41d4-a716-4466554400001)
INSERT INTO "Category" ("id", "name", "appId", "displayOrder", "createdAt", "updatedAt") VALUES
('660e8400-e29b-41d4-a716-4466554400001', 'Landscapes', '550e8400-e29b-41d4-a716-4466554400001', 1, NOW(), NOW()),
('660e8400-e29b-41d4-a716-4466554400002', 'Wildlife', '550e8400-e29b-41d4-a716-4466554400001', 2, NOW(), NOW()),
('660e8400-e29b-41d4-a716-4466554400003', 'Flowers', '550e8400-e29b-41d4-a716-4466554400001', 3, NOW(), NOW());

-- Abstract Art Categories (App ID: 550e8400-e29b-41d4-a716-4466554400002)
INSERT INTO "Category" ("id", "name", "appId", "displayOrder", "createdAt", "updatedAt") VALUES
('660e8400-e29b-41d4-a716-4466554400004', 'Geometric', '550e8400-e29b-41d4-a716-4466554400002', 1, NOW(), NOW()),
('660e8400-e29b-41d4-a716-4466554400005', 'Color Fields', '550e8400-e29b-41d4-a716-4466554400002', 2, NOW(), NOW()),
('660e8400-e29b-41d4-a716-4466554400006', 'Digital Patterns', '550e8400-e29b-41d4-a716-4466554400002', 3, NOW(), NOW());

-- Minimalist Designs Categories (App ID: 550e8400-e29b-41d4-a716-4466554400003)
INSERT INTO "Category" ("id", "name", "appId", "displayOrder", "createdAt", "updatedAt") VALUES
('660e8400-e29b-41d4-a716-4466554400007', 'Solid Colors', '550e8400-e29b-41d4-a716-4466554400003', 1, NOW(), NOW()),
('660e8400-e29b-41d4-a716-4466554400008', 'Gradients', '550e8400-e29b-41d4-a716-4466554400003', 2, NOW(), NOW()),
('660e8400-e29b-41d4-a716-4466554400009', 'Simple Shapes', '550e8400-e29b-41d4-a716-4466554400003', 3, NOW(), NOW());

-- ========================================
-- Insert Test Images
-- ========================================

-- Landscapes Images (Category ID: 660e8400-e29b-41d4-a716-4466554400001)
INSERT INTO "ImageAssignment" ("id", "unsplashId", "imageUrl", "thumbUrl", "photographerName", "photographerUrl", "width", "height", "isTopRated", "categoryId", "assignedById", "assignedAt") VALUES
('770e8400-e29b-41d4-a716-4466554400001', 'photo1', 'https://images.unsplash.com/photo1.jpg', 'https://images.unsplash.com/thumb1.jpg', 'John Doe', 'https://unsplash.com/@johndoe', 1920, 1080, true, '660e8400-e29b-41d4-a716-4466554400001', (SELECT id FROM "User" LIMIT 1), NOW()),
('770e8400-e29b-41d4-a716-4466554400002', 'photo2', 'https://images.unsplash.com/photo2.jpg', 'https://images.unsplash.com/thumb2.jpg', 'Jane Smith', 'https://unsplash.com/@janesmith', 1920, 1080, false, '660e8400-e29b-41d4-a716-4466554400001', (SELECT id FROM "User" LIMIT 1), NOW()),
('770e8400-e29b-41d4-a716-4466554400003', 'photo3', 'https://images.unsplash.com/photo3.jpg', 'https://images.unsplash.com/thumb3.jpg', 'Bob Johnson', 'https://unsplash.com/@bobjohnson', 1920, 1080, true, '660e8400-e29b-41d4-a716-4466554400001', (SELECT id FROM "User" LIMIT 1), NOW()),
('770e8400-e29b-41d4-a716-4466554400004', 'photo4', 'https://images.unsplash.com/photo4.jpg', 'https://images.unsplash.com/thumb4.jpg', 'Alice Brown', 'https://unsplash.com/@alicebrown', 1920, 1080, false, '660e8400-e29b-41d4-a716-4466554400001', (SELECT id FROM "User" LIMIT 1), NOW()),
('770e8400-e29b-41d4-a716-4466554400005', 'photo5', 'https://images.unsplash.com/photo5.jpg', 'https://images.unsplash.com/thumb5.jpg', 'Charlie Wilson', 'https://unsplash.com/@charliewilson', 1920, 1080, true, '660e8400-e29b-41d4-a716-4466554400001', (SELECT id FROM "User" LIMIT 1), NOW());

-- Wildlife Images (Category ID: 660e8400-e29b-41d4-a716-4466554400002)
INSERT INTO "ImageAssignment" ("id", "unsplashId", "imageUrl", "thumbUrl", "photographerName", "photographerUrl", "width", "height", "isTopRated", "categoryId", "assignedById", "assignedAt") VALUES
('770e8400-e29b-41d4-a716-4466554400006', 'photo6', 'https://images.unsplash.com/photo6.jpg', 'https://images.unsplash.com/thumb6.jpg', 'David Lee', 'https://unsplash.com/@davidlee', 1920, 1080, true, '660e8400-e29b-41d4-a716-4466554400002', (SELECT id FROM "User" LIMIT 1), NOW()),
('770e8400-e29b-41d4-a716-4466554400007', 'photo7', 'https://images.unsplash.com/photo7.jpg', 'https://images.unsplash.com/thumb7.jpg', 'Emma White', 'https://unsplash.com/@emmawhite', 1920, 1080, false, '660e8400-e29b-41d4-a716-4466554400002', (SELECT id FROM "User" LIMIT 1), NOW()),
('770e8400-e29b-41d4-a716-4466554400008', 'photo8', 'https://images.unsplash.com/photo8.jpg', 'https://images.unsplash.com/thumb8.jpg', 'Frank Miller', 'https://unsplash.com/@frankmiller', 1920, 1080, true, '660e8400-e29b-41d4-a716-4466554400002', (SELECT id FROM "User" LIMIT 1), NOW()),
('770e8400-e29b-41d4-a716-4466554400009', 'photo9', 'https://images.unsplash.com/photo9.jpg', 'https://images.unsplash.com/thumb9.jpg', 'Grace Davis', 'https://unsplash.com/@gracedavis', 1920, 1080, false, '660e8400-e29b-41d4-a716-4466554400002', (SELECT id FROM "User" LIMIT 1), NOW()),
('770e8400-e29b-41d4-a716-4466554400010', 'photo10', 'https://images.unsplash.com/photo10.jpg', 'https://images.unsplash.com/thumb10.jpg', 'Henry Taylor', 'https://unsplash.com/@henrytaylor', 1920, 1080, true, '660e8400-e29b-41d4-a716-4466554400002', (SELECT id FROM "User" LIMIT 1), NOW());

-- Flowers Images (Category ID: 660e8400-e29b-41d4-a716-4466554400003)
INSERT INTO "ImageAssignment" ("id", "unsplashId", "imageUrl", "thumbUrl", "photographerName", "photographerUrl", "width", "height", "isTopRated", "categoryId", "assignedById", "assignedAt") VALUES
('770e8400-e29b-41d4-a716-4466554400011', 'photo11', 'https://images.unsplash.com/photo11.jpg', 'https://images.unsplash.com/thumb11.jpg', 'Ivy Chen', 'https://unsplash.com/@ivychen', 1920, 1080, true, '660e8400-e29b-41d4-a716-4466554400003', (SELECT id FROM "User" LIMIT 1), NOW()),
('770e8400-e29b-41d4-a716-4466554400012', 'photo12', 'https://images.unsplash.com/photo12.jpg', 'https://images.unsplash.com/thumb12.jpg', 'Jack Robinson', 'https://unsplash.com/@jackrobinson', 1920, 1080, false, '660e8400-e29b-41d4-a716-4466554400003', (SELECT id FROM "User" LIMIT 1), NOW()),
('770e8400-e29b-41d4-a716-4466554400013', 'photo13', 'https://images.unsplash.com/photo13.jpg', 'https://images.unsplash.com/thumb13.jpg', 'Kate Green', 'https://unsplash.com/@kategreen', 1920, 1080, true, '660e8400-e29b-41d4-a716-4466554400003', (SELECT id FROM "User" LIMIT 1), NOW()),
('770e8400-e29b-41d4-a716-4466554400014', 'photo14', 'https://images.unsplash.com/photo14.jpg', 'https://images.unsplash.com/thumb14.jpg', 'Leo Harris', 'https://unsplash.com/@leoharris', 1920, 1080, false, '660e8400-e29b-41d4-a716-4466554400003', (SELECT id FROM "User" LIMIT 1), NOW()),
('770e8400-e29b-41d4-a716-4466554400015', 'photo15', 'https://images.unsplash.com/photo15.jpg', 'https://images.unsplash.com/thumb15.jpg', 'Mia Clark', 'https://unsplash.com/@miaclark', 1920, 1080, true, '660e8400-e29b-41d4-a716-4466554400003', (SELECT id FROM "User" LIMIT 1), NOW());

-- ========================================
-- Insert sample user for assignedById references
-- (This assumes a user already exists; if not, uncomment below)
-- ========================================

-- Uncomment if no users exist in the database
-- INSERT INTO "User" ("id", "email", "passwordHash", "role", "createdAt", "updatedAt")
-- VALUES
-- ('880e8400-e29b-41d4-a716-4466554400001', 'admin@wallpaperstudio.com', '$2b$10$abcdefghijklmnopqrstuvwxyz', 'ADMIN', NOW(), NOW());

-- ========================================
-- Summary of Seed Data
-- ========================================

-- Apps: 3
-- Categories: 9 (3 per app)
-- Images: 15 (5 per category)
--
-- Total records inserted:
-- - App: 3
-- - Category: 9
-- - ImageAssignment: 15
--
-- Hardcoded UUID ranges:
-- - Apps: 550e8400-e29b-41d4-a716-446655440001-003
-- - Categories: 660e8400-e29b-41d4-a716-446655440001-009
-- - Images: 770e8400-e29b-41d4-a716-446655440001-015
--
-- Usage:
--   psql $DATABASE_URL < backend/postman/seed-test-data.sql
--
-- Notes:
-- - Assumes at least one user exists in the database for assignedById FK references
-- - Run this script in an empty or test database only
-- - Comment out TRUNCATE statements if you want to preserve existing data
