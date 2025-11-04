
# Vercel Deployment Guide for Restaurant App

This guide will help you deploy your Restaurant App to Vercel in just a few minutes.

## Prerequisites

- A GitHub account
- A Vercel account (free - sign up at vercel.com)
- Your Pusher credentials (already in the project)

## Step-by-Step Deployment Process

### Step 1: Prepare Your GitHub Repository

If you haven't already pushed your code to GitHub, follow these steps:

#### Option A: Create New Repository on GitHub

1. Go to [github.com](https://github.com) and log in
2. Click the "+" icon in the top right
3. Select "New repository"
4. Name it: `restaurant-app` (or your preferred name)
5. Set to "Public" or "Private" (your choice)
6. **DO NOT** initialize with README (your project already has one)
7. Click "Create repository"

#### Option B: Use GitHub Desktop (Easier for Beginners)

1. Download [GitHub Desktop](https://desktop.github.com/)
2. Install and sign in with your GitHub account
3. Click "Add" → "Add existing repository"
4. Select your project folder
5. Click "Publish repository"

#### Option C: Use Command Line

```bash
# Initialize git if not already done
git init

# Add all files
git add .

# Create first commit
git commit -m "Initial commit - Restaurant App ready for deployment"

# Add your GitHub repository as remote
# Replace YOUR_USERNAME and YOUR_REPO_NAME with your actual values
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git

# Push to GitHub
git branch -M main
git push -u origin main
```

---

### Step 2: Deploy to Vercel

#### 2.1: Sign Up / Log In to Vercel

1. Go to [vercel.com](https://vercel.com)
2. Click "Sign Up" (or "Log In" if you have an account)
3. Choose "Continue with GitHub"
4. Authorize Vercel to access your GitHub account

#### 2.2: Import Your Project

1. On the Vercel dashboard, click "Add New..." → "Project"
2. You'll see a list of your GitHub repositories
3. Find your `restaurant-app` repository
4. Click "Import"

#### 2.3: Configure Your Project

Vercel will automatically detect Next.js settings. You'll see:

- **Framework Preset**: Next.js (auto-detected)
- **Root Directory**: ./ (leave as is)
- **Build Command**: `npm run build` (auto-filled)
- **Output Directory**: .next (auto-filled)
- **Install Command**: `npm install` (auto-filled)

**Important: Add Environment Variables**

Click "Environment Variables" section and add these:

| Name | Value |
|------|-------|
| `NEXT_PUBLIC_PUSHER_KEY` | `7d17fee83936259f037a` |
| `NEXT_PUBLIC_PUSHER_CLUSTER` | `eu` |
| `PUSHER_APP_ID` | `1548554` |
| `PUSHER_SECRET` | `4b673f08bf16c837b4cb` |

**Note**: These are your Pusher credentials. Make sure to add all four.

#### 2.4: Deploy

1. Click "Deploy"
2. Wait 1-2 minutes while Vercel builds and deploys your app
3. Watch the build logs (optional - you can see the deployment progress)
4. Once complete, you'll see: "🎉 Congratulations! Your project has been successfully deployed."

#### 2.5: Access Your Live App

Your app will be available at:
```
https://your-project-name.vercel.app
```

Click "Visit" to see your live restaurant app!

---

### Step 3: Test Your Deployment

1. **Test Guest Flow**:
   - Visit `https://your-app.vercel.app/guest?table=1`
   - Submit a request (water, bill, etc.)

2. **Test Staff Dashboard**:
   - Visit `https://your-app.vercel.app/staff/login`
   - Login with default credentials:
     - Username: `staff`
     - Password: `staff123`
   - Verify you can see and manage requests

3. **Test Admin Dashboard**:
   - Visit `https://your-app.vercel.app/admin/login`
   - Login with default credentials:
     - Username: `admin`
     - Password: `admin123`
   - Check settings, QR codes, and staff management

4. **Test Real-time Notifications**:
   - Open staff dashboard in one browser tab
   - Submit a request from guest page in another tab
   - Verify the staff dashboard updates in real-time

---

### Step 4: Add Custom Domain (Optional)

If you have a custom domain from Hostinger or elsewhere:

1. Go to your Vercel project dashboard
2. Click "Settings" → "Domains"
3. Enter your domain name (e.g., `restaurant.example.com`)
4. Click "Add"
5. Vercel will provide DNS configuration instructions
6. Go to your domain provider (Hostinger) and update DNS records:
   - **Type**: CNAME
   - **Name**: @ (or www)
   - **Value**: cname.vercel-dns.com
7. Wait 5-60 minutes for DNS propagation
8. Vercel will automatically provision SSL certificate

---

## Continuous Deployment

Once deployed, Vercel automatically:
- **Deploys on every push to main branch**
- **Creates preview deployments for branches**
- **Runs builds and tests automatically**

To deploy updates:
```bash
git add .
git commit -m "Your update message"
git push
```

That's it! Vercel deploys automatically.

---

## Common Issues & Solutions

### Issue 1: Build Fails
**Solution**: Check build logs in Vercel dashboard for specific errors.

### Issue 2: Environment Variables Not Working
**Solution**: 
1. Go to Vercel dashboard → Settings → Environment Variables
2. Verify all Pusher credentials are added
3. Redeploy the project (Deployments → ... → Redeploy)

### Issue 3: Real-time Updates Not Working
**Solution**: 
1. Verify Pusher credentials are correct
2. Check browser console for errors
3. Ensure you're using the Vercel URL, not localhost

### Issue 4: 404 on Custom Routes
**Solution**: Already configured in `vercel.json` - should work automatically.

---

## Monitoring Your App

### View Deployment Logs
1. Go to Vercel dashboard
2. Click on your project
3. Click "Deployments"
4. Click on any deployment to see detailed logs

### View Real-time Analytics (Free on Pro plan)
1. Vercel dashboard → Your project
2. Click "Analytics" to see:
   - Page views
   - Response times
   - Error rates

---

## Security Best Practices

### Change Default Passwords

After deployment, immediately change the default passwords:

1. **Admin Login**:
   - Default: admin / admin123
   - Change in: Admin Dashboard → Settings → Staff Management

2. **Staff Login**:
   - Default: staff / staff123
   - Change in: Admin Dashboard → Settings → Staff Management

### Protect Pusher Credentials

Your Pusher credentials are stored as environment variables in Vercel, which is secure. However:
- Never commit `.env.local` to GitHub
- Rotate Pusher secrets periodically
- Monitor Pusher usage in your Pusher dashboard

---

## Scaling & Performance

### Free Tier Limits (More than enough for most restaurants):
- ✅ Unlimited deployments
- ✅ 100 GB bandwidth/month
- ✅ Unlimited custom domains
- ✅ Serverless functions: 100GB-Hrs

### When to Upgrade to Pro ($20/month):
- More than 1,000 concurrent users
- Need team collaboration features
- Want advanced analytics
- Need password-protected deployments

---

## Support & Resources

- **Vercel Documentation**: [vercel.com/docs](https://vercel.com/docs)
- **Next.js Documentation**: [nextjs.org/docs](https://nextjs.org/docs)
- **Pusher Documentation**: [pusher.com/docs](https://pusher.com/docs)
- **Vercel Support**: support@vercel.com

---

## Quick Reference Commands

```bash
# Update and redeploy
git add .
git commit -m "Update message"
git push

# Check deployment status
# Visit: vercel.com/dashboard

# View live logs
# Vercel Dashboard → Project → Deployments → View Logs
```

---

## Next Steps After Deployment

1. ✅ Test all features on live URL
2. ✅ Change default passwords
3. ✅ Set up custom domain (optional)
4. ✅ Print QR codes for tables (Admin → QR Codes)
5. ✅ Train staff on using the system
6. ✅ Monitor Pusher usage in first week

---

## Congratulations! 🎉

Your Restaurant App is now live and ready to serve customers!

**Live URLs:**
- Guest Interface: `https://your-app.vercel.app/guest?table=1`
- Staff Dashboard: `https://your-app.vercel.app/staff`
- Admin Dashboard: `https://your-app.vercel.app/admin`

For any issues or questions, refer to the troubleshooting section above.
