
# Restaurant Service App

A production-ready web application that enables guests to call waiters from their table and allows staff to manage service requests in real-time.

## Features

### Guest Interface
- Select table number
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

## Tech Stack

- **Framework**: Next.js 15.2 (Page Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS v3
- **UI Components**: shadcn/ui
- **Icons**: Lucide React
- **State Management**: React Hooks + localStorage
- **Notifications**: Web Audio API + Browser Notifications API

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

### For Guests

1. Visit the home page
2. Click "Enter as Guest"
3. Enter your table number
4. Select a service type (water, bill, or assistance)
5. Optionally add a note
6. Click "Send Request"
7. Wait for staff to accept and fulfill your request

### For Staff

1. Visit the home page
2. Click "View Dashboard"
3. See all incoming requests in real-time
4. Click "Accept" on pending requests
5. Click "Resolve" when the request is completed
6. Enable/disable sound notifications as needed
7. Use filters to view specific request types

## Features in Detail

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
│   └── staff.tsx          # Staff dashboard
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

### Styling

- Primary colors are defined in `src/styles/globals.css`
- Tailwind utilities can be customized in `tailwind.config.ts`
- Component styles use Tailwind classes

## Browser Support

- Chrome/Edge (recommended)
- Firefox
- Safari
- Mobile browsers (iOS Safari, Chrome Mobile)

## License

MIT License - Feel free to use in your restaurant!

## Support

For issues or questions, please contact support or create an issue in the repository.
