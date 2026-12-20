import { Button, Img, Section, Text } from "@react-email/components";
import * as React from "react";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || process.env.BETTER_AUTH_URL || "https://cameroon-national-ethics-com.net";
const asset = (name: string) => new URL("/" + name, APP_URL).toString();

export function EmailBrandHeader({ appName = "CNERSH" }: { appName?: string }) {
  return (
    <Section style={{ textAlign: "center", padding: "8px 0 22px", backgroundImage: `linear-gradient(rgba(255,255,255,.82), rgba(255,255,255,.82)), url(${asset("background.png")})`, backgroundSize: "cover", backgroundPosition: "center" }}>
      <Img src={asset("logo.png")} alt="CNERSH" width="64" height="64" style={{ display: "block", margin: "0 auto 10px", borderRadius: "50%", objectFit: "contain" }} />
      <Text style={{ color: "#25324b", fontSize: "18px", fontWeight: 700, margin: 0 }}>{appName}</Text>
      <Text style={{ color: "#64748b", fontSize: "12px", margin: "5px 0 0" }}>Ethics • Integrity • Community</Text>
    </Section>
  );
}

export function EmailBrandFooter({ appName = "CNERSH", unsubscribeUrl }: { appName?: string; unsubscribeUrl?: string }) {
  return (
    <Section style={{ textAlign: "center", paddingTop: "18px" }}>
      <Text style={{ color: "#8898aa", fontSize: "12px", margin: "0 0 8px" }}>© {new Date().getFullYear()} {appName}. All rights reserved.</Text>
      {unsubscribeUrl ? <Text style={{ fontSize: "12px", margin: 0 }}><Button href={unsubscribeUrl} style={{ display: "inline-block", backgroundColor: "#eef2ff", color: "#334155", border: "1px solid #cbd5e1", borderRadius: "6px", padding: "9px 16px", fontSize: "12px", textDecoration: "none" }}>Unsubscribe from optional emails</Button></Text> : <Text style={{ color: "#8898aa", fontSize: "11px", margin: 0 }}>This is an essential account or security message. It cannot be unsubscribed from.</Text>}
    </Section>
  );
}
