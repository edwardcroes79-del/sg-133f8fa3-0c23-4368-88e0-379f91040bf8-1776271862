
# Restaurant Service App

A production-ready web application that enables guests to call waiters from their table and allows staff to manage service requests in real-time.

## Features

### Guest Interface
- **QR Code Support**: Scan table QR codes to auto-fill table number
- Select table number manually or via QR code
- Request common services (water, bill, assistance)
- Add optional notes for specific requests
- Real-time status updates (pending → accepted → resolved)
- Mobile-responsive design

### Staff Dashboard
- Live dashboard of all incoming requests
- Accept and resolve requests with one click
- Filter requests by status (all, pending, in progress, resolved)
- Sound and browser notifications for new requests
- Visual urgency indicators for old requests
- Statistics overview (pending, in progress, total)

### QR Code Generator
- **NEW**: Generate QR codes for all restaurant tables
- Customize number of tables (1-100)
- Download individual QR codes as PNG images
- Download all QR codes at once
- Print-friendly layout for easy printing
- Automatic table number detection when guests scan

## Tech Stack

- **Framework**: Next.js 15.2 (Page Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v3
- **UI Components**: shadcn/ui
- **Icons**: Lucide React
- **QR Code Generation**: qrcode library
- **State Management**: React Hooks + localStorage
- **Notifications**: Web Audio API + Browser Notifications API
- **Real-Time**: Pusher (WebSocket-based real-time updates)

## Setup

### Environment Variables

Create a `.env.local` file in the root directory with your Pusher credentials:

```env
PUSHER_APP_ID=your_app_id
NEXT_PUBLIC_PUSHER_KEY=your_pusher_key
PUSHER_SECRET=your_pusher_secret
NEXT_PUBLIC_PUSHER_CLUSTER=your_cluster
```

### Getting Pusher Credentials

1. **Sign up for Pusher**:
   - Go to [pusher.com](https://pusher.com)
   - Create a free account
   - Click "Create App" in the dashboard

2. **Configure Your App**:
   - Name: "Restaurant Service App"
   - Cluster: Choose closest to your location (e.g., us2, eu, ap1)
   - Frontend tech: React
   - Backend tech: Node.js

3. **Get Your Credentials**:
   - Go to "App Keys" in your Pusher dashboard
   - Copy the following values:
     - `app_id` → `PUSHER_APP_ID`
     - `key` → `NEXT_PUBLIC_PUSHER_KEY`
     - `secret` → `PUSHER_SECRET`
     - `cluster` → `NEXT_PUBLIC_PUSHER_CLUSTER`

4. **Add to Environment**:
   - In Softgen: Click settings (top right) → Environment tab → Add variables
   - In Replit: Use the "Secrets" tab (lock icon)
   - In Vercel: Project Settings → Environment Variables

### Why Pusher?

- **Instant Updates**: Staff sees new requests immediately without polling
- **Scalable**: Handles multiple staff members and locations
- **Reliable**: Enterprise-grade WebSocket infrastructure
- **Free Tier**: 200k messages/day, 100 concurrent connections
- **No Server Required**: Works perfectly with serverless Next.js

## Deployment

### Replit Deployment

1. **Import to Replit**:
   - Create a new Repl
   - Import from GitHub or upload the project files
   - Replit will auto-detect it as a Node.js project

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Run the App**:
   ```bash
   npm run dev
   ```
   The app will start on port 3000

4. **Production Build** (optional):
   ```bash
   npm run build
   npm start
   ```

### Vercel Deployment

1. **One-Click Deploy**:
   - Click the "Publish" button in the Softgen interface
   - Or connect your GitHub repo to Vercel
   - Vercel will auto-detect Next.js and deploy

2. **Manual Deploy**:
   ```bash
   npm install -g vercel
   vercel
   ```

### Other Platforms

The app works on any Node.js hosting platform:

1. **Install dependencies**: `npm install`
2. **Build**: `npm run build`
3. **Start**: `npm start`

## Usage

### Setting Up QR Codes

1. Visit the home page
2. Click "Generate QR Codes"
3. Enter the number of tables in your restaurant
4. Click "Generate QR Codes"
5. Download individual codes or print all at once
6. Place QR codes on tables (print on stands or laminate)

### For Guests

**Method 1: QR Code Scan** (Recommended)
1. Scan the QR code on your table with your phone camera
2. Browser opens with table number pre-filled
3. Select a service type (water, bill, or assistance)
4. Optionally add a note
5. Click "Send Request"
6. Wait for staff to accept and fulfill your request

**Method 2: Manual Entry**
1. Visit the home page
2. Click "Enter as Guest"
3. Enter your table number manually
4. Select a service type
5. Optionally add a note
6. Click "Send Request"

### For Staff

1. Visit the home page
2. Click "View Dashboard"
3. See all incoming requests in real-time
4. Click "Accept" on pending requests
5. Click "Resolve" when the request is completed
6. Enable/disable sound notifications as needed
7. Use filters to view specific request types

## Features in Detail

### QR Code System
- **Dynamic Generation**: Create QR codes for any number of tables
- **URL-Based**: QR codes link to `/guest?table=X` for automatic table detection
- **Print Optimization**: Special print CSS ensures high-quality printouts
- **Download Options**: 
  - Individual PNG downloads (300x300px)
  - Batch download all codes at once
  - Print directly from browser
- **Mobile-Friendly**: QR codes work with all phone camera apps

### Real-Time Updates
- Polling mechanism updates every 1 second
- Guest sees status changes immediately
- Staff dashboard refreshes automatically

### Notifications
- **Sound Alerts**: Audio notification when new requests arrive
- **Browser Notifications**: Desktop notifications (requires permission)
- **Toast Messages**: In-app notifications for status changes
- **Visual Indicators**: Urgent badge for requests older than 5 minutes

### Data Persistence
- All requests stored in browser localStorage
- Data persists across page refreshes
- Separate storage utilities for clean code

### Mobile Responsive
- Optimized for all screen sizes
- Touch-friendly buttons and controls
- Responsive grid layouts

## Project Structure

```
src/
├── pages/
│   ├── index.tsx          # Home page with navigation
│   ├── guest.tsx          # Guest request interface
│   ├── staff.tsx          # Staff dashboard
│   └── qr-codes.tsx       # QR code generator (NEW)
├── components/
│   └── ui/                # shadcn/ui components
├── lib/
│   ├── storage.ts         # localStorage utilities
│   ├── notifications.ts   # Sound & notification utilities
│   └── utils.ts           # Helper functions
├── hooks/
│   └── use-toast.ts       # Toast notification hook
└── styles/
    └── globals.css        # Global styles
```

## Customization

### Adding Request Types

Edit `src/pages/guest.tsx`:

```typescript
const requestTypes = [
  { id: "water", label: "Water", icon: Droplets, color: "bg-blue-100..." },
  { id: "bill", label: "Bill", icon: Receipt, color: "bg-green-100..." },
  { id: "yourtype", label: "Your Type", icon: YourIcon, color: "bg-red-100..." },
];
```

### Changing Polling Interval

Edit the interval in `useEffect`:

```typescript
const interval = setInterval(loadRequests, 1000); // Change 1000 to your value (ms)
```

### QR Code Customization

Edit QR code options in `src/pages/qr-codes.tsx`:

```typescript
const dataUrl = await QRCodeLib.toDataURL(url, {
  width: 300,        // Size in pixels
  margin: 2,         // White space around QR code
  color: {
    dark: "#000000", // QR code color
    light: "#FFFFFF", // Background color
  },
});
```

### Styling

- Primary colors are defined in `src/styles/globals.css`
- Tailwind utilities can be customized in `tailwind.config.ts`
- Component styles use Tailwind classes

## Best Practices for QR Code Deployment

1. **Printing**:
   - Print on high-quality paper or cardstock
   - Use a laser printer for best results
   - Minimum size: 2x2 inches for reliable scanning

2. **Placement**:
   - Place QR codes in table stands or holders
   - Laminate codes to protect from spills
   - Ensure good lighting for scanning
   - Keep codes at eye level when seated

3. **Testing**:
   - Test all QR codes before deployment
   - Verify correct table numbers
   - Test with multiple phone types
   - Ensure WiFi is available for guests

4. **Maintenance**:
   - Replace damaged or faded codes
   - Clean regularly to maintain scannability
   - Update codes if URL structure changes

## Browser Support

- Chrome/Edge (recommended)
- Firefox
- Safari
- Mobile browsers (iOS Safari, Chrome Mobile)

## Troubleshooting

### QR Codes Not Scanning
- Ensure adequate lighting
- Check that QR code is not damaged or dirty
- Try different camera apps
- Verify the printed size is adequate (minimum 2x2 inches)

### Table Number Not Auto-Filling
- Check that the URL parameter is correct: `/guest?table=X`
- Verify JavaScript is enabled in the browser
- Clear browser cache and reload

### Notifications Not Working
- Grant browser notification permissions
- Check that sound is not muted
- Ensure browser supports Web Audio API

## License

MIT License - Feel free to use in your restaurant!

## Support

For issues or questions, please contact support or create an issue in the repository.

---

## 🚀 Deployment

This app is ready to deploy to Vercel with zero configuration!

### Quick Deploy (5 minutes)

1. Push your code to GitHub
2. Go to [vercel.com](https://vercel.com) and sign in with GitHub
3. Click "Import Project" and select your repository
4. Add environment variables (Pusher credentials)
5. Click "Deploy"

**📖 Detailed deployment guide**: See [DEPLOYMENT.md](./DEPLOYMENT.md) for complete step-by-step instructions.

### Environment Variables Required

Add these in Vercel dashboard (Settings → Environment Variables):

```
NEXT_PUBLIC_PUSHER_KEY=7d17fee83936259f037a
NEXT_PUBLIC_PUSHER_CLUSTER=eu
PUSHER_APP_ID=1548554
PUSHER_SECRET=4b673f08bf16c837b4cb
```

### Deployment Checklist

- [ ] Push code to GitHub
- [ ] Create Vercel account
- [ ] Import project to Vercel
- [ ] Add environment variables
- [ ] Deploy and test
- [ ] Change default passwords
- [ ] Set up custom domain (optional)

**Your app will be live at**: `https://your-project-name.vercel.app`

---

## 📊 Post-Deployment

After deployment:

1. **Change Default Passwords** (Security!)
   - Admin: admin / admin123 → Change immediately
   - Staff: staff / staff123 → Change immediately

2. **Generate QR Codes**
   - Go to Admin Dashboard → QR Codes
   - Generate codes for each table
   - Print and place on tables

3. **Train Your Staff**
   - Show them the staff dashboard
   - Explain how to accept/resolve requests
   - Test the notification system

4. **Monitor Usage**
   - Check Vercel analytics
   - Monitor Pusher usage in Pusher dashboard
   - Gather feedback from staff

---
