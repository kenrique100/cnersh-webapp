import { adminClient, twoFactorClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { ac, roles } from "./permissions";

export const authClient = createAuthClient({
    baseURL: process.env.NEXT_PUBLIC_APP_URL || (typeof window !== "undefined" ? window.location.origin : ""),
    plugins: [
        adminClient({
            ac,
            roles,
        }),
        twoFactorClient({ twoFactorPage: "/two-factor" }),
    ],
});