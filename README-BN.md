# HomeLife Realty — VS Code Project

এই project-এ login ছাড়াই rental application, $9 Stripe Checkout, Supabase database এবং private document storage-এর backend integration প্রস্তুত করা হয়েছে। Applicant-এর optional PDF/JPG/PNG document সর্বোচ্চ ৫ MB করে ৪টি পর্যন্ত upload করা যায়।

## 1. Install ও run
VS Code Terminal-এ project folder থেকে:

```powershell
npm.cmd install
```

তারপর `.env.example` কপি করে একই folder-এ `.env` নামে save করুন।

```powershell
npm.cmd run dev
```

Browser: http://localhost:5173

## 2. Supabase setup — আগে এটি করুন
1. https://supabase.com/dashboard এ account খুলে **New project** চাপুন।
2. Project তৈরি হলে **Project Settings → API** খুলুন।
3. Project URL এবং `service_role` key কপি করুন। `service_role` key কখনো browser/frontend-এ, GitHub-এ বা কাউকে পাঠাবেন না।
4. Supabase-এর **SQL Editor → New query** খুলুন। এই project-এর `supabase/schema.sql` ফাইলের সম্পূর্ণ SQL paste করে **Run** চাপুন।
5. Project root-এর `.env` ফাইলে বসান:

```env
SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
SUPABASE_STORAGE_BUCKET=rental-application-documents
```

6. `.env` save করুন এবং VS Code terminal-এ `Ctrl + C` দিয়ে dev server বন্ধ করে আবার `npm.cmd run dev` চালান।
7. `http://localhost:4242/api/health` খুলে `supabaseConfigured: true` দেখুন।

## 3. Stripe test mode
1. https://dashboard.stripe.com/test/apikeys থেকে **Test secret key** নিন (`sk_test_...`)।
2. `.env`-এ `STRIPE_SECRET_KEY` বসান।
3. প্রথমে `DEMO_MODE=true` রাখুন—এতে application Supabase-এ save হবে, কিন্তু কোনো টাকা নেওয়া হবে না।
4. Stripe payment সত্যি test করতে হলে `DEMO_MODE=false` করুন এবং Stripe webhook configure করুন। Webhook URL হবে deployed backend-এর `https://YOUR-DOMAIN/api/stripe-webhook`; local test-এর জন্য Stripe CLI forwarding ব্যবহার করতে হবে। Event `checkout.session.completed` নির্বাচন করুন এবং signing secret (`whsec_...`) `.env`-এ `STRIPE_WEBHOOK_SECRET` হিসেবে রাখুন।
5. Stripe test card: `4242 4242 4242 4242`, future expiry, যেকোনো CVC/ZIP। এটি শুধু Stripe test mode-এ ব্যবহার করুন।

## 4. Security ও launch সতর্কতা
- Supabase service role key শুধু server `.env`-এ থাকবে। `.env` কখনো share/commit করবেন না।
- Documents private Supabase Storage bucket-এ যায়; public URL তৈরি করা হয় না।
- Admin API-তে `ADMIN_PASSWORD` header লাগে; `.env`-এ শক্তিশালী password দিন। Production-এ proper staff authentication/MFA যোগ করুন।
- `.env` এবং private uploads Git ignore-এ রাখা আছে।
- Live payment চালুর আগে Stripe account verification, refund policy, application-fee disclosure, privacy policy, fair-housing compliance, data retention/deletion, backup, এবং secure admin access যাচাই করুন।
- এই starter background screening/credit report চালায় না। Credit score applicant-এর self-reported estimate মাত্র। SSN বা full government ID number form-এ দেবেন না।
- কোনো বাস্তব Seattle office street address বা business phone যাচাই ছাড়া দাবি করা হয়নি। `(206) 555-0147` public launch-এর আগে যাচাই করুন।
