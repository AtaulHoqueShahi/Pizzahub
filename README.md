# PizzaHub Client

PizzaHub is a modern pizza ordering platform built with Next.js. Customers can explore pizzas, manage their carts, and place orders, while vendors manage their menus and orders and administrators manage the platform.

## Live Project

- **Live Website:** https://pizzahub-tau.vercel.app/
- **Client Repository:** https://github.com/AtaulHoqueShahi/Pizzahub
- **Server Repository:** https://github.com/AtaulHoqueShahi/Pizzahub-server
- **Backend API:** https://pizzahub-server-omega.vercel.app/

## Features

- Responsive home page with featured pizzas and categories.
- Browse pizzas with search, category, location, and price filters.
- Pizza details pages.
- Customer registration and login with Better Auth.
- Google OAuth login and registration.
- Customer shopping cart and Cash on Delivery checkout.
- Customer order history and order tracking.
- Vendor dashboard for menu and order management.
- Admin dashboard for user and menu management.
- Menu approval workflow.
- Vendor Free and Premium subscription interface.
- Admin subscription transaction table.
- Image upload integration with ImgBB.
- Dark and light theme support.

## Technology Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- Better Auth
- Google OAuth
- Lucide React
- Motion
- React Toastify

## Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/AtaulHoqueShahi/Pizzahub.git
   ```

2. Navigate to the project directory:

   ```bash
   cd Pizzahub
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Create a `.env.local` file in the project root.

5. Add the backend API URL:

   ```env
   NEXT_PUBLIC_SERVER_URL=http://localhost:5000
   ```

6. Start the development server:

   ```bash
   npm run dev
   ```

7. Open http://localhost:3000 in your browser.

## Backend Integration

The client communicates with the PizzaHub Express API server for menu data, authentication-related operations, orders, vendor management, and administrative operations.

## User Roles

- **Customer:** Browse pizzas, manage cart, place orders, and track orders.
- **Vendor:** Manage menu items and customer orders.
- **Admin:** Manage users, review menu items, and view subscription transactions.

## Notes

- Never commit `.env.local` or expose private API credentials.
- Configure production environment variables in the deployment platform.
- Customer pizza orders use Cash on Delivery. Stripe is intended for vendor Premium subscriptions.