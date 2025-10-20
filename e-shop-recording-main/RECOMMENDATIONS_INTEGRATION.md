Integration notes - Recommendations
----------------------------------

Files added:
- libs/prisma.ts
- prisma/seed.ts
- pages/api/recommendations.ts
- components/Recommendations.tsx
- (prisma/schema.prisma may have been appended with Product/Order/OrderItem models)

What you need to do to enable on product page:
1) Import component in your product page, for example in app/product/[id]/page.tsx or pages/product/[id].tsx:
   import Recommendations from "@/components/Recommendations";

2) Render it where you want (pass product id if available):
   <Recommendations productId={product.id} limit={6} />

3) Run prisma generate:
   npx prisma generate

4) Seed products (optional):
   ts-node prisma/seed.ts
   or compile/convert to JS and run node prisma/seed.js

5) Ensure DATABASE_URL in .env points to your MongoDB. Prisma for Mongo requires the connection string.
   Example .env entries:
     DATABASE_URL="mongodb+srv://user:pass@cluster.mongodb.net/mydb?retryWrites=true&w=majority"
     NEXTAUTH_SECRET="your_secret"

6) Start dev server:
   npm install
   npm run dev

Notes:
- I did NOT automatically change your product page to avoid merge issues. Integration instructions above allow quick insertion.
- If your next-auth authOptions export path differs, update import in pages/api/recommendations.ts accordingly.
- The price division by 100 in component assumes price stored as cents. Adjust display if you store full UAH.
