-- Allow one email address to be used by separate member/admin accounts.
-- Login identifies the account by verifying the supplied password against
-- all active accounts matching that email or phone.
DROP INDEX IF EXISTS "Member_email_key";
CREATE INDEX IF NOT EXISTS "Member_email_idx" ON "Member"("email");
