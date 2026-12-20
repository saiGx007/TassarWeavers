# TassarWeavers — Handloom Tassar Silk Marketplace

A full-stack e-commerce storefront connecting handloom pit-loom weaver clusters in Mahadevpur, Telangana directly with buyers worldwide. Built with React, TypeScript, Vite, Tailwind CSS, Express, and Firebase (Firestore & Google Authentication).

## Key Features

- **Curated Handloom Catalog:** Browse sarees, plain cloth, shawls, and dhoti & pancha with search, category filters, price sorting, wishlist, related items, and recently viewed strips.
- **Craft Storytelling & Loom Videos:** Dedicated Home page and Process page showcasing optimized vertical weaving videos with lazy loading, custom cover images, and full-step artisan documentation.
- **Extended Checkout & Saved Addresses:** Detailed Indian shipping address capture with 6-digit PIN validation, Amazon/Flipkart-style multiple saved addresses per verified Google account, order receipts, and direct WhatsApp confirmation.
- **Order Tracking & Reviews:** Customers can track orders by order code + phone verification and leave verified reviews on products.
- **Mobile-First Admin Suite (`/admin`):** Manage products, image uploads, order status workflow, custom design requests, and Home banner content behind verified admin access.
- **Optional Order Email Relay:** Server-side Express endpoint (`/api/orders/notify`) configured via SMTP environment variables for automated admin order alerts.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS 4, React Router 7
- **Backend & Data:** Firebase Firestore, Firebase Authentication (Google Sign-In), Express 5 + Nodemailer
- **Hosting:** Firebase Hosting (`tassarweavers.web.app`)

## Local Development

```bash
npm install
npm run dev
```

## Build & Deploy to Firebase Hosting

```bash
npm run build
npx firebase login
npx firebase deploy --only hosting
```

Ensure `tassarweavers.web.app` is added under **Firebase Console → Authentication → Settings → Authorized domains** so Google Sign-In works on the live domain.
