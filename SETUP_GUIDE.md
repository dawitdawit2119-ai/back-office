# WeTruck Admin/CS Portal - Setup Guide

## ✅ What's Been Built

A complete, production-ready authentication and routing system for the WeTruck Admin/CS web portal with:

### Features Implemented

1. **Authentication System**
   - Context-based auth state management
   - JWT token storage in localStorage
   - Automatic session persistence
   - Role-based access control (Admin & CS Team)

2. **Routing & Navigation**
   - Protected routes with role validation
   - Automatic redirects based on authentication state
   - Role-specific dashboards (Admin & CS)
   - Clean URL structure with Next.js App Router

3. **UI Components**
   - Professional login page with brand colors
   - Role-aware sidebar navigation
   - Admin dashboard with stats and quick actions
   - CS Team dashboard with task management
   - Mobile-responsive design
   - Header with search and notifications

4. **Infrastructure**
   - API service utilities for backend communication
   - TypeScript types for type safety
   - Mock API for testing (removable)
   - Error handling and loading states

## 🎨 Brand Integration

Your brand colors are integrated throughout:
- **Sidebar Background**: #0D7C66 (Dark Teal)
- **Hover States**: #41B3A2 (Medium Teal)
- **Accents**: #BDE8CA (Light Mint)
- **Background**: #F9F8F6 (Warm Off-white)

## 📁 Project Structure

```
back-office/
├── src/
│   ├── app/                      # Next.js App Router
│   │   ├── (auth)/              # Authentication routes
│   │   │   ├── sign-in/         # Login page
│   │   │   └── layout.tsx       # Auth layout (redirects if authenticated)
│   │   ├── (dashboard)/         # Dashboard routes
│   │   │   ├── dashboard/
│   │   │   │   ├── admin/       # Admin dashboard
│   │   │   │   └── cs/          # CS Team dashboard
│   │   │   └── layout.tsx       # Dashboard layout with sidebar
│   │   ├── api/auth/login/      # Mock login API (for testing)
│   │   ├── layout.tsx           # Root layout with AuthProvider
│   │   └── page.tsx             # Root redirect page
│   ├── components/
│   │   ├── auth/                # Auth components
│   │   │   └── protected-route.tsx
│   │   ├── dashboard/           # Dashboard components
│   │   │   └── header.tsx
│   │   └── ui/                  # UI library (shadcn)
│   ├── contexts/
│   │   └── auth-context.tsx     # Authentication context
│   ├── lib/
│   │   ├── api.ts               # API service utilities
│   │   └── utils.ts             # Helper functions
│   └── types/
│       └── index.ts             # TypeScript types
└── README.md                     # Documentation
```

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Run Development Server
```bash
npm run dev
```

### 3. Open Browser
Navigate to: http://localhost:3000

### 4. Test Login

**Admin Account:**
- Email: `admin@wetruck.com`
- Password: `admin123`

**CS Team Account:**
- Email: `cs@wetruck.com`
- Password: `cs123`

## 🔄 How Authentication Works

1. **Initial Load**: User visits `/` → Redirected to `/sign-in`
2. **Login**: User enters credentials → Auth context validates
3. **Token Storage**: JWT token and user data stored in localStorage
4. **Role-based Redirect**:
   - Admin → `/dashboard/admin`
   - CS Team → `/dashboard/cs`
5. **Protected Routes**: Each dashboard checks role permissions
6. **Session Persistence**: Refresh page maintains login state
7. **Logout**: Clears localStorage and redirects to login

## 📋 Sidebar Menu Items

### Admin Portal
- Dashboard (Overview)
- User Management
- Orders Overview
- Transporters
- GPS Tracking
- Analytics & Reports
- System Configuration
- Audit Logs
- Disputes
- Role Management

### CS Team Portal
- Dashboard (Overview)
- Pending Orders
- Price Management
- Transporter Assignment
- Payment Follow-up
- GPS Monitoring
- Follow-up Tasks
- Order Status

## 🔌 Backend Integration

### Remove Mock API
When your FastAPI backend is ready:

1. **Delete** `src/app/api/auth/login/route.ts`
2. **Update** `NEXT_PUBLIC_API_URL` in environment file
3. **Ensure** your backend returns:
```json
{
  "user": {
    "id": "string",
    "email": "string",
    "name": "string",
    "role": "admin" | "cs_team",
    "phone": "string",
    "employeeId": "string"
  },
  "token": "jwt-token-string"
}
```

### API Service
All API calls are centralized in `src/lib/api.ts`. Add more endpoints as needed:

```typescript
// Example: Add a new endpoint
export const api = {
  // ... existing endpoints
  
  getFleet: (transporterId: string) =>
    apiRequest<Truck[]>(`/transporters/${transporterId}/fleet`),
};
```

## 🎯 Next Steps

### Phase 1: Complete Dashboard Pages
1. Build out individual pages (Orders, Users, Tracking, etc.)
2. Add forms for data entry
3. Integrate TanStack Query for data fetching

### Phase 2: Real-time Features
1. WebSocket integration for GPS tracking
2. Live notifications
3. Real-time order status updates

### Phase 3: Advanced Features
1. Analytics charts and reports
2. File uploads (POD, receipts)
3. Payment gateway integration
4. GPS map visualization

## 🛠️ Development Tips

### Add TanStack Query
```bash
npm install @tanstack/react-query
```

Then wrap your app with QueryClientProvider in `src/app/layout.tsx`

### Add New Dashboard Page
1. Create file: `src/app/(dashboard)/dashboard/[role]/[page]/page.tsx`
2. Wrap with `<ProtectedRoute allowedRoles={["admin"]} />`
3. Add menu item to sidebar in `dashboard-sidebar.tsx`

### Customize Styles
Brand colors are in `src/app/globals.css`. Modify CSS variables in `:root` section.

## 📱 Mobile Responsiveness

The app is fully responsive:
- Sidebar collapses to hamburger menu on mobile
- Dashboard grids stack vertically
- Forms adapt to screen size
- Touch-friendly buttons and inputs

## 🔒 Security Notes

- Tokens stored in localStorage (consider httpOnly cookies for production)
- All API routes require authentication (except login)
- Role-based access enforced on frontend and should be on backend
- Protected routes check permissions before render

## 🐛 Troubleshooting

**Issue**: Can't login
- Check if dev server is running
- Verify credentials match mock users
- Check browser console for errors

**Issue**: Redirect loop
- Clear localStorage: `localStorage.clear()`
- Refresh the page

**Issue**: Sidebar not showing
- Verify you're on a dashboard route
- Check if user is authenticated

## 📚 Resources

- [Next.js Documentation](https://nextjs.org/docs)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [Radix UI](https://www.radix-ui.com/)
- [TanStack Query](https://tanstack.com/query)

## ✅ Acceptance Criteria Met

- ✅ App loads with basic layout (header, sidebar, login page)
- ✅ Routes redirect based on role post-login
- ✅ Responsive design passes basic mobile checks
- ✅ Role-aware routing implemented
- ✅ Admin and CS dashboards separated
- ✅ Brand colors integrated throughout

---

**Ready to build the rest of the app!** 🚀

