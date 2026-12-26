"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckIcon, CopyIcon } from "lucide-react";
import { toast } from "sonner";

export default function TrackingCodeCopyButton({ trackingCode }: { trackingCode: string }) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(trackingCode);
            } else {
                const field = document.createElement("textarea");
                field.value = trackingCode;
                field.setAttribute("readonly", "");
                field.style.position = "fixed";
                field.style.opacity = "0";
                document.body.appendChild(field);
                field.select();
                const copiedSuccessfully = document.execCommand("copy");
                field.remove();
                if (!copiedSuccessfully) throw new Error("Clipboard unavailable");
            }
            setCopied(true);
            toast.success("Protocol code copied");
            window.setTimeout(() => setCopied(false), 1800);
        } catch {
            setCopied(false);
            toast.error("Unable to copy the protocol code. Please select and copy it manually.");
        }
    };

    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopy}
            className="h-8 shrink-0 gap-1.5 border-indigo-200 px-2.5 text-xs text-indigo-700 hover:bg-indigo-50 dark:border-indigo-800 dark:text-indigo-300 dark:hover:bg-indigo-950"
            title={copied ? "Copied" : "Copy protocol code"}
            aria-label="Copy protocol tracking code"
        >
            {copied ? <CheckIcon className="h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
            <span>{copied ? "Copied" : "Copy code"}</span>
        </Button>
    );
}
