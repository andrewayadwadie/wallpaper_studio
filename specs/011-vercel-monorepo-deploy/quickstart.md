# Quickstart: Vercel Deployment for Monorepo

**Branch**: `011-vercel-monorepo-deploy`
**Date**: 2026-03-12

---

## Prerequisites

Before starting Vercel deployment setup, ensure you have:

- ✅ GitHub repository with Wallpaper Studio code
- ✅ Vercel account (free tier is sufficient)
- ✅ Backend database (PostgreSQL) accessible via connection string
- ✅ Redis instance accessible via connection string
- ✅ Local development environment (Node.js 20+, npm 9+)
- ✅ Git installed and configured

---

## Step 1: Create Serverless Entry Point

**Task**: Create `backend/api/index.ts` that adapts Fastify for Vercel

1. Create directory:
   ```bash
   mkdir -p backend/api
   ```

2. Create serverless entry file:
   ```bash
   touch backend/api/index.ts
   ```

3. Add content (see implementation tasks for full code):
   ```typescript
   // Import Fastify app instance
   // Export Vercel-compatible handler
   // Preserve all middleware (Helmet, rate limiting, CORS)
   ```

4. Verify TypeScript compilation:
   ```bash
   cd backend && npx tsc --noEmit api/index.ts
   ```

**Success Criteria**: TypeScript compiles without errors

---

## Step 2: Configure Prisma Auto-Generation

**Task**: Update `backend/package.json` to generate Prisma client during build

1. Open `backend/package.json`
2. Add or update `postinstall` script:
   ```json
   {
     "scripts": {
       "postinstall": "prisma generate"
     }
   }
   ```

3. Verify Prisma schema exists:
   ```bash
   ls backend/prisma/schema.prisma
   ```

**Success Criteria**: Prisma generates client automatically after `npm install`

---

## Step 3: Create Vercel Configuration

**Task**: Create `vercel.json` at repository root

1. Create configuration file:
   ```bash
   touch vercel.json
   ```

2. Add Vercel configuration (see implementation tasks for full code):
   ```json
   {
     "rewrites": [
       { "source": "/api/(.*)", "destination": "/api/index.ts" },
       { "source": "/(.*)", "destination": "/index.html" }
     ]
   }
   ```

3. Verify JSON format:
   ```bash
   cat vercel.json | jq .
   ```

**Success Criteria**: JSON is valid and contains rewrite rules

---

## Step 4: Configure Environment Variables

**Task**: Add required environment variables to Vercel Dashboard

1. Sign in to Vercel Dashboard (vercel.com)
2. Navigate to your project → Settings → Environment Variables
3. Add each required variable:
   - `DATABASE_URL` - Your PostgreSQL connection string
   - `REDIS_URL` - Your Redis connection string
   - `JWT_SECRET` - Generate with: `openssl rand -base64 32`
   - `CORS_ORIGIN` - Your production domain (e.g., `https://yourdomain.vercel.app`)

4. Set environments:
   - ✅ Production
   - ✅ Preview
   - ✅ Development (if needed)

**Success Criteria**: All 4 variables configured in Vercel Dashboard

---

## Step 5: Connect GitHub Repository

**Task**: Link GitHub repository to Vercel for automatic deployments

1. In Vercel Dashboard, click "Add New Project"
2. Click "Import Git Repository"
3. Authorize Vercel to access your GitHub account
4. Select Wallpaper Studio repository
5. Configure project settings:
   - **Root Directory**: `.` (repository root)
   - **Framework Preset**: None (auto-detect)
   - **Build Command**: Leave empty for auto-detection
6. Click "Deploy"

**Success Criteria**: Vercel successfully clones repository

---

## Step 6: Configure Vercel Build Settings

**Task**: Set build commands and output directories in Vercel Dashboard

1. Navigate to project → Settings → General
2. Configure **Frontend** (if prompted):
   - **Root Directory**: `/` (repository root)
   - **Build Command**: `cd frontend && npm run build`
   - **Output Directory**: `frontend/dist`

3. Configure **Backend** (if prompted separately):
   - **Root Directory**: `/` (repository root)
   - **Build Command**: Leave empty (serverless functions)
   - **Output Directory**: `.` (Vercel handles automatically)

4. Click "Save" to apply changes

**Success Criteria**: Build settings saved in Vercel Dashboard

---

## Step 7: Test Local Development

**Task**: Verify local development still works

1. Run local backend:
   ```bash
   cd backend && npm run dev
   ```

2. Test API endpoint:
   ```bash
   curl http://localhost:3000/api/health
   ```

3. Run local frontend:
   ```bash
   cd frontend && npm run dev
   ```

4. Verify frontend loads:
   ```bash
   open http://localhost:5173
   ```

**Success Criteria**: Both frontend and backend run locally without errors

---

## Step 8: Trigger First Deployment

**Task**: Push code to trigger automatic Vercel deployment

1. Commit all changes:
   ```bash
   git add .
   git commit -m "Add Vercel deployment configuration"
   ```

2. Push to GitHub:
   ```bash
   git push origin 011-vercel-monorepo-deploy
   ```

3. Monitor Vercel Dashboard:
   - Watch build logs
   - Verify build completes successfully
   - Check deployment URL

**Success Criteria**: Vercel deployment completes and application is accessible

---

## Step 9: Verify Production Deployment

**Task**: Test the deployed application

1. Open production URL:
   - Vercel provides deployment URL (e.g., `https://your-project.vercel.app`)
   - Check deployment status in Vercel Dashboard

2. Test API routes:
   ```bash
   curl https://your-project.vercel.app/api/health
   ```

3. Test frontend routes:
   ```bash
   open https://your-project.vercel.app/dashboard
   ```

4. Test database connectivity:
   - Log into application
   - Verify authentication works
   - Check for database errors in Vercel logs

5. Test CORS:
   - Make API request from frontend
   - Verify CORS headers are present

**Success Criteria**: All features work in production

---

## Step 10: Enable Automatic Deployments

**Task**: Configure GitHub webhook for continuous deployment

1. Verify webhook is enabled (Vercel sets this automatically)
2. Test automatic deployment:
   - Make a small code change
   - Commit and push to GitHub
   - Verify Vercel triggers automatically

3. Monitor deployment:
   - Check Vercel Dashboard for deployment status
   - Verify new changes appear on production URL

**Success Criteria**: Code changes deploy automatically on push

---

## Troubleshooting

### Build Fails

**Problem**: Vercel build fails

**Solutions**:
- Check build logs in Vercel Dashboard
- Verify `buildCommand` is correct
- Ensure all dependencies are in `package.json`
- Check for TypeScript errors: `cd backend && npx tsc --noEmit`

### Database Connection Errors

**Problem**: Application cannot connect to database

**Solutions**:
- Verify `DATABASE_URL` is correct in Vercel Dashboard
- Check database is accessible from Vercel (IP allowlist)
- Test connection string locally: `psql $DATABASE_URL`
- Review Prisma schema: Ensure database schema matches

### Environment Variables Missing

**Problem**: Application logs "undefined environment variable"

**Solutions**:
- Check Vercel Dashboard environment variables
- Verify variable names match exactly (case-sensitive)
- Redeploy after adding variables
- Check for typos in variable names

### 404 on API Routes

**Problem**: `/api/*` routes return 404

**Solutions**:
- Verify `vercel.json` rewrite rules are correct
- Check serverless entry point path: `backend/api/index.ts`
- Review Vercel build logs for serverless function errors
- Test route locally: `curl http://localhost:3000/api/health`

### CORS Errors

**Problem**: Frontend cannot call backend API

**Solutions**:
- Verify `CORS_ORIGIN` is correct in Vercel Dashboard
- Check CORS middleware in Fastify app
- Ensure frontend uses correct API base URL
- Review browser console for CORS errors

---

## Next Steps

After completing all steps:

1. Monitor Vercel Dashboard for build and deployment status
2. Set up Vercel Analytics for performance monitoring
3. Configure custom domain (if needed) in Vercel Dashboard
4. Enable Vercel Security Headers (if needed beyond Helmet)
5. Set up Vercel Preview Deployments for testing changes

---

## Support Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Vercel CLI Documentation](https://vercel.com/docs/cli)
- [Vercel Environment Variables](https://vercel.com/docs/projects/environment-variables)
- [Vercel Serverless Functions](https://vercel.com/docs/concepts/functions/serverless-functions)
- [Vercel Monorepo Support](https://vercel.com/docs/concepts/monorepos)
