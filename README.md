# WeTruck Admin & CS Portal

Mobile-responsive React application for WeTruck TechEnable Solutions PLC freight operations management.

## Features

- ✅ Role-based authentication (Admin & CS Team)
- ✅ Role-aware routing with protected routes
- ✅ Mobile-responsive design
- ✅ Brand colors integrated (#0D7C66, #41B3A2, #BDE8CA)
- ✅ Context API for auth state management
- ✅ TanStack Query ready for data fetching
- ✅ Modern UI with Tailwind CSS v4

## Tech Stack

- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS v4
- **State Management**: Context API (Auth), TanStack Query (Data)
- **UI Components**: Radix UI + shadcn/ui
- **Backend**: FastAPI (RESTful API)

## Getting Started

### Prerequisites

- Node.js 20+ installed
- npm or yarn package manager

### Installation

1. Clone the repository and navigate to the project:

```bash
cd back-office
```

2. Install dependencies:

```bash
npm install
```

3. Create environment file:

```bash
cp .env.local.example .env.local
```

4. Update `.env.local` with your backend API URL:

```
NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
```

### Development

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Mock Login Credentials

For testing, use these credentials:

**Admin:**
- Email: `admin@wetruck.com`
- Password: `admin123`

**CS Team:**
- Email: `cs@wetruck.com`
- Password: `cs123`

## Project Structure

```
src/
├── app/                          # Next.js App Router
│   ├── (auth)/                   # Auth group routes
│   │   ├── sign-in/              # Login page
│   │   └── layout.tsx            # Auth layout
│   ├── (dashboard)/              # Dashboard group routes
│   │   ├── dashboard/
│   │   │   ├── admin/            # Admin dashboard
│   │   │   └── cs/               # CS Team dashboard
│   │   └── layout.tsx            # Dashboard layout with sidebar
│   ├── api/                      # API routes (mock for now)
│   │   └── auth/login/           # Mock login endpoint
│   ├── modules/                  # Feature modules
│   │   └── dashboard/
│   │       └── ui/components/    # Dashboard components
│   ├── globals.css               # Global styles + Tailwind
│   ├── layout.tsx                # Root layout with AuthProvider
│   └── page.tsx                  # Root redirect page
├── components/                   # Reusable components
│   ├── auth/                     # Auth-related components
│   │   └── protected-route.tsx   # Protected route wrapper
│   └── ui/                       # UI component library
├── contexts/                     # React contexts
│   └── auth-context.tsx          # Authentication context
├── hooks/                        # Custom hooks
│   └── use-mobile.ts             # Mobile detection hook
└── lib/                          # Utility libraries
    ├── api.ts                    # API service utilities
    └── utils.ts                  # Helper functions
```

## User Roles

### Admin
- Full system access
- User management
- System configuration
- Analytics and reports
- Dispute resolution
- Audit logs

### CS Team
- Order management
- Price review and confirmation
- Transporter assignment
- Payment follow-up
- GPS monitoring
- Transit follow-up

## Routing

The app uses Next.js App Router with role-based access:

- `/` → Redirects to login or dashboard based on auth state
- `/sign-in` → Login page (redirects if authenticated)
- `/dashboard/admin` → Admin dashboard (admin only)
- `/dashboard/cs` → CS Team dashboard (cs_team only)

## Authentication Flow

1. User visits the app → Redirected to `/sign-in`
2. User enters credentials → Context validates and stores user/token
3. Based on role:
   - Admin → `/dashboard/admin`
   - CS Team → `/dashboard/cs`
4. Protected routes check role permissions
5. Unauthorized access → Redirected to appropriate dashboard or login

## Brand Colors

The app uses your brand colors throughout:

- **Primary**: `#0D7C66` (Dark Teal) - Sidebar background, CTAs
- **Secondary**: `#41B3A2` (Medium Teal) - Hover states, active items
- **Accent**: `#BDE8CA` (Light Mint) - Focus rings, highlights
- **Background**: `#F9F8F6` (Warm off-white) - Main background

## API Integration

The app is configured to work with a FastAPI backend. Update `src/lib/api.ts` to add more endpoints as needed.

Current API structure:
- `POST /auth/login` - User authentication
- `POST /auth/logout` - User logout
- `GET /orders` - Fetch orders
- `GET /transporters` - Fetch transporters
- `GET /users` - Fetch users
- And more...

## Next Steps

1. **Remove mock API**: Replace `/api/auth/login/route.ts` with actual backend integration
2. **Implement pages**: Build out the dashboard sub-pages (orders, users, tracking, etc.)
3. **Add TanStack Query**: Set up queries and mutations for data fetching
4. **Add forms**: Create order forms, user management forms, etc.
5. **Add real-time features**: WebSocket integration for GPS tracking
6. **Testing**: Add unit and integration tests

## Support

For issues or questions, contact the development team or refer to the project documentation.

---

**WeTruck TechEnable Solutions PLC** © 2024
