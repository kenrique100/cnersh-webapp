import { cookies } from "next/headers";
import { isLocale, LOCALE_COOKIE, type Locale } from "./locale-constants";

export {
    LOCALE_COOKIE,
    LOCALES,
    isLocale,
    type Locale,
} from "./locale-constants";

export async function getLocaleFromCookie(): Promise<Locale> {
    const store = await cookies();
    const value = store.get(LOCALE_COOKIE)?.value;
    return isLocale(value) ? value : "en";
}