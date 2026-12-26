import { adminClient, twoFactorClient, emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { ac, roles } from "./permissions";

export const authClient = createAuthClient({
    baseURL: typeof window !== "undefined" ? window.location.origin : (process.env.NEXT_PUBLIC_APP_URL || ""),
    plugins: [
        emailOTPClient(),
        adminClient({
            ac,
            roles,
        }),
        twoFactorClient({ twoFactorPage: "/two-factor" }),
    ],
});