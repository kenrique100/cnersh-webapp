import type { ReactNode } from "react";

/**
 * Shared document typography for protocol submission, review, evaluation,
 * COI, appeal and adverse-event workflows.
 */
export default function ProtocolsLayout({ children }: { children: ReactNode }) {
    return <div className="protocol-document">{children}</div>;
}
