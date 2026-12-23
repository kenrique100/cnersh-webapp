import { isTransientDatabaseError, withTransientDatabaseRetry } from "@/lib/db-retry";

describe("database read retry", () => {
  it("recognizes transient PostgreSQL connection timeouts", () => {
    expect(isTransientDatabaseError(new Error("timeout exceeded when trying to connect"))).toBe(true);
    expect(isTransientDatabaseError(new Error("Connection terminated unexpectedly"))).toBe(true);
  });

  it("retries a transient read failure once and returns the recovered result", async () => {
    const operation = jest.fn()
      .mockRejectedValueOnce(new Error("Connection terminated due to connection timeout"))
      .mockResolvedValueOnce(["post"]);

    await expect(withTransientDatabaseRetry(operation, "public feed")).resolves.toEqual(["post"]);
    expect(operation).toHaveBeenCalledTimes(2);
  });

  it("does not retry non-transient application errors", async () => {
    const error = new Error("Invalid query");
    const operation = jest.fn().mockRejectedValue(error);

    await expect(withTransientDatabaseRetry(operation, "public feed")).rejects.toBe(error);
    expect(operation).toHaveBeenCalledTimes(1);
  });

  it("stops after the configured number of attempts", async () => {
    const error = new Error("timeout exceeded when trying to connect");
    const operation = jest.fn().mockRejectedValue(error);

    await expect(withTransientDatabaseRetry(operation, "public feed", 2)).rejects.toBe(error);
    expect(operation).toHaveBeenCalledTimes(2);
  });
});
