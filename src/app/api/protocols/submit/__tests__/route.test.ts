/**
 * @jest-environment node
 */

jest.mock("@/app/actions/project", () => ({
    submitProject: jest.fn(),
}));

import { submitProject } from "@/app/actions/project";
import { POST } from "@/app/api/protocols/submit/route";

const submitMock = submitProject as jest.MockedFunction<typeof submitProject>;

describe("POST /api/protocols/submit", () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it("delegates valid submissions to the authenticated server submission action", async () => {
        const payload = {
            title: "Test protocol",
            description: "A test description",
            category: "Public Health",
            idempotencyKey: "123e4567-e89b-12d3-a456-426614174000",
        };
        const expected = {
            success: true as const,
            isDuplicate: false as const,
            protocol: {
                id: "protocol-1",
                trackingCode: "CNERSH-2026-ABCD",
                title: "Test protocol",
                status: "SUBMITTED" as never,
                createdAt: "2026-12-19T00:00:00.000Z",
                updatedAt: "2026-12-19T00:00:00.000Z",
            },
        };
        submitMock.mockResolvedValue(expected);

        const response = await POST(
            new Request("http://localhost/api/protocols/submit", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            })
        );

        expect(response.status).toBe(200);
        expect(response.headers.get("Cache-Control")).toBe("no-store");
        expect(await response.json()).toEqual(expected);
        expect(submitMock).toHaveBeenCalledWith(payload);
    });

    it("rejects malformed JSON without calling the submission action", async () => {
        const response = await POST(
            new Request("http://localhost/api/protocols/submit", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: "{invalid-json",
            })
        );

        expect(response.status).toBe(400);
        expect(submitMock).not.toHaveBeenCalled();
    });

    it("rejects non-object JSON payloads", async () => {
        const response = await POST(
            new Request("http://localhost/api/protocols/submit", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify([]),
            })
        );

        expect(response.status).toBe(400);
        expect(submitMock).not.toHaveBeenCalled();
    });
});