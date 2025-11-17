# Gmail Setup for Email Service

## 📧 Quick Setup Guide

### Step 1: Create/Use Gmail Account
1. Go to https://gmail.com
2. Create a new account OR use existing account
3. **Recommended:** Create a fresh account dedicated for this app (e.g., `newememailer2025@gmail.com`)

### Step 2: Enable 2-Step Verification
1. Go to your Google Account: https://myaccount.google.com/
2. Click **Security** in the left menu
3. Under "How you sign in to Google", click **2-Step Verification**
4. Follow the prompts to enable it (you'll need your phone)

### Step 3: Create App Password
1. Go back to **Security** page
2. Under "How you sign in to Google", click **App passwords**
   - If you don't see this option, make sure 2-Step Verification is enabled
3. Click **Select app** → Choose **Mail**
4. Click **Select device** → Choose **Other (Custom name)**
5. Enter a name like "News Emailer App"
6. Click **Generate**
7. **Copy the 16-character password** (looks like: `xxxx xxxx xxxx xxxx`)

### Step 4: Update Backend .env File
```bash
cd src/backend
```

Edit `.env` file:
```env
EMAIL_SERVICE=gmail
EMAIL_USER=your-email@gmail.com          # Your Gmail address
EMAIL_PASSWORD=xxxx xxxx xxxx xxxx       # The 16-char app password (with or without spaces)
FROM_EMAIL=news@yourapp.com              # Optional: custom "from" name
FROM_NAME=News Emailer                   # Display name in emails
FRONTEND_URL=http://localhost:5173
```

### Step 5: Test Email Service
Start the backend server:
```bash
cd src/backend
npm start
```

Test email sending with curl:
```bash
# Verify email service is configured
curl http://localhost:3000/api/email/verify

# Send test email
curl -X POST http://localhost:3000/api/email/test \
  -H "Content-Type: application/json" \
  -d '{"email":"your-email@gmail.com"}'
```

Or use the browser/Postman:
```
POST http://localhost:3000/api/email/test
Body: { "email": "your-email@gmail.com" }
```

### Step 6: Check Your Inbox
- Check the recipient email inbox
- Look in **Spam folder** if you don't see it in Inbox
- First email might take 10-30 seconds

---

## ✅ Success Indicators

You'll know it's working when:
1. `/api/email/verify` returns success
2. Test email arrives in inbox
3. No errors in backend console

---

## ⚠️ Troubleshooting

### "Invalid login" error
- Make sure 2-Step Verification is enabled
- Use the App Password, NOT your regular Gmail password
- Copy the app password exactly (spaces don't matter)

### "Less secure app" error
- You're using regular password instead of App Password
- Follow Step 3 above to create App Password

### Emails going to Spam
- This is normal for new sending addresses
- Mark as "Not Spam" in Gmail
- After a few emails, Gmail will learn it's legitimate

### No error but email doesn't arrive
- Check spam folder
- Wait 1-2 minutes (sometimes delayed)
- Check backend console for errors
- Verify email address is correct

---

## 📊 Gmail Sending Limits

- **Free Gmail Account:** ~500 emails/day
- **Google Workspace:** ~2000 emails/day

For production with many users, consider:
- **SendGrid:** 100 emails/day free, then paid plans
- **AWS SES:** $0.10 per 1000 emails
- **Mailgun:** 5000 emails/month free

---

## 🔒 Security Best Practices

1. ✅ Use a dedicated email account (not your personal Gmail)
2. ✅ Never commit `.env` file to git
3. ✅ Use App Password, never regular password
4. ✅ Rotate App Password periodically
5. ✅ Monitor Gmail account for suspicious activity

---

## 🧪 Testing Commands

### 1. Verify Service
```bash
curl http://localhost:3000/api/email/verify
```

Expected response:
```json
{
  "success": true,
  "message": "Email service is connected and ready",
  "config": {
    "service": "gmail",
    "from": "your-email@gmail.com",
    "configured": true
  }
}
```

### 2. Send Test Email
```bash
curl -X POST http://localhost:3000/api/email/test \
  -H "Content-Type: application/json" \
  -d '{"email":"recipient@example.com"}'
```

Expected response:
```json
{
  "success": true,
  "message": "Test email sent successfully",
  "data": {
    "success": true,
    "messageId": "<unique-id@gmail.com>",
    "recipient": "recipient@example.com"
  }
}
```

---

## 📝 Next Steps

Once email service is working:
1. ✅ Create more email templates (welcome, news digest, etc.)
2. ✅ Test news digest email with real articles
3. ✅ Implement email scheduler
4. ✅ Connect frontend to trigger emails

---

**Need Help?** Check the console logs for detailed error messages!
