import * as Sentry from "@sentry/nextjs";

jest.mock("@sentry/nextjs", () => {
    const init = jest.fn();
    const feedbackIntegration = jest.fn(() => ({ name: "Feedback" }));
    const replayIntegration = jest.fn(() => ({ name: "Replay" }));
    const captureRouterTransitionStart = jest.fn();
    const createWidget = jest.fn(() => ({ removeFromDom: jest.fn() }));
    const getFeedback = jest.fn(() => ({ createWidget }));
    return {
        __esModule: true,
        init,
        feedbackIntegration,
        replayIntegration,
        captureRouterTransitionStart,
        getFeedback,
        __createWidget: createWidget,
        __getFeedback: getFeedback,
    };
});

type SentryMock = typeof Sentry & {
    __createWidget: jest.Mock;
    __getFeedback: jest.Mock;
};

const mockedSentry = Sentry as unknown as SentryMock;

let fetchMock: jest.Mock;

async function loadModule(): Promise<void> {
    await jest.isolateModulesAsync(async () => {
        await import("@/instrumentation-client");
    });
}

beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    fetchMock = jest.fn();
    (globalThis as unknown as { fetch: jest.Mock }).fetch = fetchMock;
    Object.defineProperty(document, "readyState", {
        configurable: true,
        get: () => "complete",
    });
});

afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
});

describe("instrumentation-client", () => {
    describe("feedbackIntegration configuration", () => {
        it("disables auto-injection and preserves the original options", async () => {
            await loadModule();
            const calls = (Sentry.feedbackIntegration as jest.Mock).mock.calls;
            expect(calls).toHaveLength(1);
            const options = calls[0][0] as Record<string, unknown>;
            expect(options.autoInject).toBe(false);
            expect(options.placement).toBe("bottom-right");
            expect(options.colorScheme).toBe("system");
            expect(options.showName).toBe(false);
            expect(options.isEmailRequired).toBe(true);
            expect(typeof options.onSubmitSuccess).toBe("function");
        });

        it("onSubmitSuccess POSTs to /api/sentry-feedback with the email and message", async () => {
            await loadModule();
            const options = (Sentry.feedbackIntegration as jest.Mock).mock.calls[0][0] as {
                onSubmitSuccess: (feedback: { email?: string; message?: string }) => void;
            };
            fetchMock.mockResolvedValue({ ok: true, status: 200 });
            options.onSubmitSuccess({ email: "user@example.com", message: "Something went wrong" });
            expect(fetchMock).toHaveBeenCalledTimes(1);
            const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
            expect(url).toBe("/api/sentry-feedback");
            expect(init.method).toBe("POST");
            expect((init.headers as Record<string, string>)["Content-Type"]).toBe("application/json");
            const body = JSON.parse(init.body as string);
            expect(body).toEqual({ email: "user@example.com", message: "Something went wrong" });
        });

        it("onSubmitSuccess swallows network errors without throwing", async () => {
            await loadModule();
            const options = (Sentry.feedbackIntegration as jest.Mock).mock.calls[0][0] as {
                onSubmitSuccess: (feedback: { email?: string; message?: string }) => void;
            };
            fetchMock.mockRejectedValue(new Error("offline"));
            expect(() =>
                options.onSubmitSuccess({ email: "user@example.com", message: "Something went wrong" }),
            ).not.toThrow();
        });
    });

    describe("widget lifetime", () => {
        it("creates the widget on load and does not remove it immediately", async () => {
            await loadModule();
            expect(mockedSentry.__getFeedback).toHaveBeenCalledTimes(1);
            expect(mockedSentry.__createWidget).toHaveBeenCalledTimes(1);
            const { removeFromDom } = mockedSentry.__createWidget.mock.results[0].value as {
                removeFromDom: jest.Mock;
            };
            expect(removeFromDom).not.toHaveBeenCalled();
        });

        it("has not removed the widget at 9,999 ms", async () => {
            await loadModule();
            jest.advanceTimersByTime(9_999);
            const { removeFromDom } = mockedSentry.__createWidget.mock.results[0].value as {
                removeFromDom: jest.Mock;
            };
            expect(removeFromDom).not.toHaveBeenCalled();
        });

        it("removes the widget exactly once at 10,000 ms", async () => {
            await loadModule();
            jest.advanceTimersByTime(10_000);
            const { removeFromDom } = mockedSentry.__createWidget.mock.results[0].value as {
                removeFromDom: jest.Mock;
            };
            expect(removeFromDom).toHaveBeenCalledTimes(1);
        });

        it("does not throw when Sentry has no Feedback instance registered", async () => {
            mockedSentry.__getFeedback.mockReturnValueOnce(null);
            await loadModule();
            jest.advanceTimersByTime(10_000);
        });
    });

    describe("DOMContentLoaded path", () => {
        it("waits for DOMContentLoaded before creating the widget when still loading", async () => {
            Object.defineProperty(document, "readyState", {
                configurable: true,
                get: () => "loading",
            });
            const addEventListenerSpy = jest.spyOn(document, "addEventListener");
            await loadModule();
            expect(mockedSentry.__createWidget).not.toHaveBeenCalled();
            const listener = addEventListenerSpy.mock.calls.find(
                ([event]) => event === "DOMContentLoaded",
            )?.[1] as () => void;
            expect(typeof listener).toBe("function");
            listener();
            expect(mockedSentry.__createWidget).toHaveBeenCalledTimes(1);
            jest.advanceTimersByTime(10_000);
            const { removeFromDom } = mockedSentry.__createWidget.mock.results[0].value as {
                removeFromDom: jest.Mock;
            };
            expect(removeFromDom).toHaveBeenCalledTimes(1);
        });
    });
});